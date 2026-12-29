import json
import os
import re
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

import cv2
import firebase_admin
import numpy as np
import torch
import torch.nn as nn
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from firebase_admin import auth as fb_auth
from rapidocr_onnxruntime import RapidOCR
from torchvision import models
from ultralytics import YOLO

MODELS_DIR = Path(os.environ.get("MODELS_DIR", "models"))
PIECE_MODEL_PATH = MODELS_DIR / "piece_cls.pt"
CORNER_MODEL_PATH = MODELS_DIR / "corner_model.pt"
REFINE_MODEL_PATH = MODELS_DIR / "refine_model.pt"
HAND_YOLO_PATH = MODELS_DIR / "hand_yolo.pt"

IMG = 192
LONG = 640
P = 96
FRAC = 0.30
S = 96
N = S * 9
MEAN = np.float32([0.485, 0.456, 0.406])
STD = np.float32([0.229, 0.224, 0.225])
HAND_ORDER = "RBGSNLP"
MAX_COUNT = {"R": 2, "B": 2, "G": 4, "S": 4, "N": 4, "L": 4, "P": 18}

STATE: dict = {}


def init_firebase() -> None:
    if firebase_admin._apps:
        return
    project_id = os.environ.get("FIREBASE_PROJECT_ID")
    options = {"projectId": project_id} if project_id else None
    firebase_admin.initialize_app(options=options)


def verify_firebase_token(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Empty Bearer token")
    try:
        return fb_auth.verify_id_token(token)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid Firebase token: {e}")


def to_tensor(img: np.ndarray) -> torch.Tensor:
    x = (img[:, :, ::-1].astype(np.float32) / 255.0 - MEAN) / STD
    return torch.from_numpy(np.ascontiguousarray(x.transpose(2, 0, 1)))


def load_corner_model(path: Path) -> nn.Module:
    m = models.resnet18(weights=None)
    m.fc = nn.Linear(m.fc.in_features, 8)
    m.load_state_dict(torch.load(path, map_location="cpu", weights_only=False))
    m.eval()
    return m


def detect_corners(model: nn.Module, img: np.ndarray) -> np.ndarray:
    h, w = img.shape[:2]
    small = cv2.resize(img, (IMG, IMG), interpolation=cv2.INTER_AREA)
    with torch.no_grad():
        out = model(to_tensor(small).unsqueeze(0))[0].numpy().reshape(4, 2) * IMG
    return (out * np.float32([w / IMG, h / IMG])).astype(np.float32)


def get_patch(img: np.ndarray, c: np.ndarray, L: float) -> np.ndarray:
    k = P / L
    M = np.float32([[k, 0, -c[0] * k + P / 2], [0, k, -c[1] * k + P / 2]])
    return cv2.warpAffine(img, M, (P, P), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def load_refine_model(path: Path) -> nn.Module:
    m = models.resnet18(weights=None)
    m.fc = nn.Linear(m.fc.in_features, 8)
    m.load_state_dict(torch.load(path, map_location="cpu", weights_only=False))
    m.eval()
    return m


def refine(m: nn.Module, small: np.ndarray, pts: np.ndarray, iters: int = 3) -> np.ndarray:
    short = min(small.shape[:2])
    L = FRAC * short
    cur = np.float32(pts).copy()
    for _ in range(iters):
        x = torch.stack([to_tensor(get_patch(small, cur[k], L)) for k in range(4)])
        with torch.no_grad():
            out = m(x).view(4, 4, 2)
        idx = torch.arange(4)
        cur = cur + out[idx, idx].numpy() * L
    return cur.astype(np.float32)


def refine_tta(m: nn.Module, small: np.ndarray, pts: np.ndarray, n: int = 8, iters: int = 3) -> np.ndarray:
    short = min(small.shape[:2])
    rng = np.random.RandomState(0)
    outs = [refine(m, small, pts, iters)]
    for _ in range(n - 1):
        j = rng.uniform(-0.02, 0.02, (4, 2)).astype(np.float32) * short
        outs.append(refine(m, small, np.float32(pts) + j, iters))
    return np.median(np.stack(outs), axis=0).astype(np.float32)


def auto_corners(img: np.ndarray, cm: Optional[nn.Module], rm: Optional[nn.Module]) -> np.ndarray:
    h, w = img.shape[:2]
    if cm is not None:
        c0 = detect_corners(cm, img)
        if rm is not None:
            s = LONG / max(h, w)
            small = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
            c1 = refine_tta(rm, small, c0 * s)
            return (c1 / s).astype(np.float32)
        return c0.astype(np.float32)
    return np.float32([[0.1 * w, 0.1 * h], [0.9 * w, 0.1 * h], [0.9 * w, 0.9 * h], [0.1 * w, 0.9 * h]])


def load_piece_model(path: Path) -> tuple[nn.Module, list[str]]:
    ck = torch.load(path, map_location="cpu", weights_only=False)
    classes = ck["classes"]
    state = ck.get("model", ck.get("state_dict", ck))
    m = models.resnet18(weights=None)
    m.fc = nn.Linear(m.fc.in_features, len(classes))
    m.load_state_dict(state)
    m.eval()
    return m, classes


def warp_board(img: np.ndarray, pts: np.ndarray) -> np.ndarray:
    dst = np.float32([[0, 0], [N, 0], [N, N], [0, N]])
    M = cv2.getPerspectiveTransform(pts, dst)
    return cv2.warpPerspective(img, M, (N, N))


def classify_board(m: nn.Module, classes: list[str], warped: np.ndarray) -> list[tuple[Optional[str], str, float]]:
    cells = []
    for r in range(9):
        for c in range(9):
            cell = warped[r * S:(r + 1) * S, c * S:(c + 1) * S]
            cell = cv2.cvtColor(cell, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
            cells.append((cell - 0.5) / 0.5)
    x = torch.from_numpy(np.stack(cells)).permute(0, 3, 1, 2)
    with torch.no_grad():
        prob = torch.softmax(m(x), dim=1)
        conf, idx = prob.max(dim=1)
    result = []
    for i in range(81):
        name, side = classes[idx[i]].rsplit("_", 1)
        if name == "empty":
            base = None
        elif name.startswith("p"):
            base = "+" + name[1:]
        else:
            base = name
        result.append((base, side, float(conf[i])))
    return result


def guess_side(cx: float, cy: float, pts: np.ndarray) -> str:
    dst = np.float32([[0, 0], [1, 0], [1, 1], [0, 1]])
    M = cv2.getPerspectiveTransform(np.float32(pts), dst)
    p = cv2.perspectiveTransform(np.float32([[[cx, cy]]]), M)[0, 0]
    ux, uy = float(p[0]), float(p[1])
    if abs(uy - 0.5) >= abs(ux - 0.5):
        return "b" if uy > 0.5 else "w"
    return "b" if ux > 0.5 else "w"


def classify_hand_crop(
    m: nn.Module, classes: list[str], img: np.ndarray, cx: float, cy: float, side_len: float, side: str
) -> tuple[str, float]:
    scale = S / max(side_len, 1.0)
    angles = (-20, -10, 0, 10, 20) if side == "b" else (160, 170, 180, 190, 200)
    patches = []
    for ang in angles:
        R = cv2.getRotationMatrix2D((cx, cy), ang, scale)
        R[0, 2] += S / 2.0 - cx
        R[1, 2] += S / 2.0 - cy
        p = cv2.warpAffine(img, R, (S, S), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        p = cv2.cvtColor(p, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        patches.append((p - 0.5) / 0.5)
    x = torch.from_numpy(np.stack(patches)).permute(0, 3, 1, 2)
    with torch.no_grad():
        prob = torch.softmax(m(x), dim=1).mean(dim=0).numpy()
    score = {p: 0.0 for p in HAND_ORDER}
    for i, c in enumerate(classes):
        name = c.rsplit("_", 1)[0]
        if name in score:
            score[name] += float(prob[i])
    tot = sum(score.values()) + 1e-9
    best = max(score, key=score.get)
    return best, float(score[best] / tot)


def read_hand_count(
    ocr: Optional[RapidOCR], img: np.ndarray, x1: float, y1: float, x2: float, y2: float, piece: str
) -> int:
    if ocr is None:
        return 1
    max_n = MAX_COUNT.get(piece, 4)
    h, w = img.shape[:2]
    bw, bh = x2 - x1, y2 - y1
    rx1 = max(0, int(x2 - bw * 0.15))
    rx2 = min(w, int(x2 + bw * 0.75))
    ry1 = max(0, int(y1 - bh * 0.15))
    ry2 = min(h, int(y2 + bh * 0.15))
    if rx2 - rx1 < 8 or ry2 - ry1 < 8:
        return 1
    crop = img[ry1:ry2, rx1:rx2]

    big = cv2.resize(crop, None, fx=3.0, fy=3.0, interpolation=cv2.INTER_CUBIC)
    padded = cv2.copyMakeBorder(big, 24, 24, 24, 24, cv2.BORDER_REPLICATE)
    res, _ = ocr(padded)
    if res:
        for _, text, conf in res:
            t = text.strip()
            if re.fullmatch(r"\d{1,2}", t) and float(conf) >= 0.70:
                n = int(t)
                if 2 <= n <= max_n:
                    return n

    for wf in (0.45, 0.75):
        nx2 = min(w, int(x2 + bw * wf))
        ny2 = min(h, int(y1 + bh * 0.60))
        if nx2 - rx1 < 6 or ny2 - ry1 < 6:
            continue
        sub = cv2.resize(img[ry1:ny2, rx1:nx2], None, fx=3.0, fy=3.0, interpolation=cv2.INTER_CUBIC)
        res2, _ = ocr(sub, use_det=False, use_cls=False, use_rec=True)
        if res2:
            for text, conf in res2:
                t = text.strip()
                if re.fullmatch(r"\d{1,2}", t) and float(conf) >= 0.85:
                    n = int(t)
                    if 2 <= n <= max_n:
                        return n
    return 1


def detect_hand_yolo(
    yolo: Optional[YOLO],
    ocr: Optional[RapidOCR],
    m: nn.Module,
    classes: list[str],
    img: np.ndarray,
    pts: np.ndarray,
    conf_thr: float = 0.35,
) -> tuple[list, dict]:
    info: dict = {"yolo_loaded": yolo is not None, "image": [int(img.shape[1]), int(img.shape[0])], "boxes": 0, "confs": [], "items": 0}
    if yolo is None:
        return [], info
    masked = img.copy()
    cv2.fillPoly(masked, [np.int32(pts).reshape(-1, 1, 2)], (0, 0, 0))
    res = yolo.predict(masked, imgsz=1024, conf=conf_thr, iou=0.45, verbose=False)[0]
    info["boxes"] = len(res.boxes)
    info["confs"] = [round(float(b.conf[0]), 2) for b in res.boxes]
    try:
        info["names"] = {int(k): str(v) for k, v in dict(res.names).items()}
    except Exception:
        pass
    items = []
    for box in res.boxes:
        x1, y1, x2, y2 = map(float, box.xyxy[0].tolist())
        cx, cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0
        side_len = max(x2 - x1, y2 - y1) * 1.25
        side = guess_side(cx, cy, pts)
        piece, cls_conf = classify_hand_crop(m, classes, masked, cx, cy, side_len, side)
        cnt = read_hand_count(ocr, masked, x1, y1, x2, y2, piece)
        for _ in range(cnt):
            items.append([cx, cy, piece, cls_conf, side, side_len])
    info["items"] = len(items)
    return items, info


def hand_sfen(items: list) -> str:
    cnt = {"b": {}, "w": {}}
    for it in items:
        cnt[it[4]][it[2]] = cnt[it[4]].get(it[2], 0) + 1
    s = ""
    for side in ("b", "w"):
        for p in HAND_ORDER:
            n = cnt[side].get(p, 0)
            if n:
                s += (str(n) if n > 1 else "") + (p if side == "b" else p.lower())
    return s or "-"


def to_sfen(result: list[tuple[Optional[str], str, float]], hand: str = "-") -> str:
    rows = []
    for r in range(9):
        s, empty = "", 0
        for c in range(9):
            base, side, _ = result[r * 9 + c]
            if base is None:
                empty += 1
                continue
            if empty:
                s += str(empty)
                empty = 0
            s += base if side == "b" else base.lower()
        if empty:
            s += str(empty)
        rows.append(s)
    return "/".join(rows) + f" b {hand} 1"


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_firebase()
    m, classes = load_piece_model(PIECE_MODEL_PATH)
    cm = load_corner_model(CORNER_MODEL_PATH) if CORNER_MODEL_PATH.exists() else None
    rm = load_refine_model(REFINE_MODEL_PATH) if cm is not None and REFINE_MODEL_PATH.exists() else None
    yolo = YOLO(str(HAND_YOLO_PATH)) if HAND_YOLO_PATH.exists() else None
    ocr = RapidOCR()
    STATE.update({"m": m, "classes": classes, "cm": cm, "rm": rm, "yolo": yolo, "ocr": ocr})
    print(f"[startup] corner={cm is not None} refine={rm is not None} yolo={yolo is not None}", flush=True)
    yield
    STATE.clear()


app = FastAPI(title="SENRI Board Analyzer API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": "m" in STATE,
        "corner_loaded": STATE.get("cm") is not None,
        "refine_loaded": STATE.get("rm") is not None,
        "yolo_loaded": STATE.get("yolo") is not None,
    }


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    corners: Optional[str] = Form(default=None),
    use_hand: bool = Form(default=True),
    user: dict = Depends(verify_firebase_token),
):
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file")
    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Unsupported or corrupted image")

    if corners:
        try:
            pts = np.float32(json.loads(corners))
            if pts.shape != (4, 2):
                raise ValueError("corners must have shape (4, 2)")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid corners: {e}")
    else:
        pts = auto_corners(img, STATE["cm"], STATE["rm"])

    warped = warp_board(img, pts)
    result = classify_board(STATE["m"], STATE["classes"], warped)

    hand = "-"
    hand_debug: dict = {"use_hand": bool(use_hand)}
    if use_hand:
        items, info = detect_hand_yolo(STATE["yolo"], STATE["ocr"], STATE["m"], STATE["classes"], img, pts)
        hand = hand_sfen(items)
        hand_debug.update(info)
    print(f"[hand] {hand_debug} -> {hand}", flush=True)

    sfen = to_sfen(result, hand)
    low = [
        {"row": i // 9 + 1, "col": i % 9 + 1, "conf": round(result[i][2], 3)}
        for i in range(81)
        if result[i][2] < 0.9
    ]
    return {
        "sfen": sfen,
        "hand": hand,
        "hand_debug": hand_debug,
        "corners": [[round(float(x), 1), round(float(y), 1)] for x, y in pts],
        "low_confidence": low,
        "uid": user.get("uid"),
    }
