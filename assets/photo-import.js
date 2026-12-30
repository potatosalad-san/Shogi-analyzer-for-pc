/* SENRI Photo Import */
(function () {
  const API_URL = 'https://senri-board-api-492335758380.asia-northeast1.run.app/predict';
  const PIECE_MAP = {
    P: '歩', L: '香', N: '桂', S: '銀', G: '金', B: '角', R: '飛', K: '玉',
    '+P': 'と', '+L': '杏', '+N': '圭', '+S': '全', '+B': '馬', '+R': '龍',
  };
  const HORDER = 'RBGSNLP';
  let dbg = [];
  let unlockTimer = null;

  (function injectPhotoStyles() {
    if (document.getElementById('senri-photo-style')) return;
    const st = document.createElement('style');
    st.id = 'senri-photo-style';
    st.textContent = [
      'body.senri-modal-open > *:not(#kl-plan-ov):not(#senri-photo-ov):not(#senri-photo-loading):not(#senri-piece-ov):not(#toast),' +
      'body.senri-modal-open > *:not(#kl-plan-ov):not(#senri-photo-ov):not(#senri-photo-loading):not(#senri-piece-ov):not(#toast) *,' +
      'body.senri-modal-open #fab,body.senri-modal-open #fabwrap,body.senri-modal-open #fabwrap *{pointer-events:none!important;user-select:none!important}',
      'body.senri-modal-open #fabwrap{visibility:hidden!important}',
      'body.senri-fullscreen-modal > header,body.senri-fullscreen-modal > main{visibility:hidden!important}',
      '@keyframes senriSpin{to{transform:rotate(360deg)}}',
      '@keyframes senriSpinRev{to{transform:rotate(-360deg)}}',
      '@keyframes senriBar{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}',
      '@keyframes senriPulse{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.06);opacity:1}}',
      '#senri-photo-loading{position:fixed;inset:0;z-index:20090;background:rgba(10,22,30,.52);backdrop-filter:blur(16px) saturate(180%);-webkit-backdrop-filter:blur(16px) saturate(180%);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}',
      '#senri-photo-loading .spl-card{width:100%;max-width:340px;border-radius:28px;padding:26px 22px;box-sizing:border-box;background:var(--lg-surface-strong,rgba(255,255,255,.9));border:1px solid var(--lg-border,rgba(255,255,255,.78));box-shadow:0 20px 50px rgba(0,0,0,.28);display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;color:var(--fg,#132229)}',
      '#senri-photo-loading .spl-orb{position:relative;width:72px;height:72px;display:flex;align-items:center;justify-content:center}',
      '#senri-photo-loading .spl-ring1{position:absolute;inset:0;border-radius:50%;border:3px solid transparent;border-top-color:var(--ac,#0e7c86);border-right-color:rgba(var(--ac-rgb,14,124,134),.35);animation:senriSpin 1.1s linear infinite}',
      '#senri-photo-loading .spl-ring2{position:absolute;inset:8px;border-radius:50%;border:2.5px solid transparent;border-bottom-color:var(--ac,#0e7c86);border-left-color:rgba(var(--ac-rgb,14,124,134),.25);animation:senriSpinRev 1.6s linear infinite}',
      '#senri-photo-loading .spl-koma{width:32px;height:36px;display:flex;align-items:center;justify-content:center;background:var(--ac,#0e7c86);color:#fff;font-weight:800;font-size:15px;clip-path:polygon(50% 0,92% 18%,100% 100%,0 100%,8% 18%);animation:senriPulse 1.8s ease-in-out infinite}',
      '#senri-photo-loading .spl-title{font-size:16px;font-weight:800;letter-spacing:.02em}',
      '#senri-photo-loading .spl-sub{font-size:12.5px;color:var(--sub,#536872);line-height:1.55}',
      '#senri-photo-loading .spl-track{width:100%;height:5px;border-radius:999px;background:rgba(var(--ac-rgb,14,124,134),.16);overflow:hidden}',
      '#senri-photo-loading .spl-bar{width:42%;height:100%;border-radius:999px;background:linear-gradient(90deg,transparent,var(--ac,#0e7c86),transparent);animation:senriBar 1.35s ease-in-out infinite}',
    ].join('');
    document.head.appendChild(st);
  })();

  function setBackdropInert(on) {
    ['body > header', 'body > main'].forEach((sel) => {
      const n = document.querySelector(sel);
      if (n) n.inert = !!on;
    });
  }

  function lockBackdrop() {
    if (unlockTimer) { clearTimeout(unlockTimer); unlockTimer = null; }
    document.body.classList.add('senri-modal-open');
    setBackdropInert(true);
  }

  function unlockBackdrop() {
    if (unlockTimer) clearTimeout(unlockTimer);
    unlockTimer = setTimeout(() => {
      unlockTimer = null;
      const hasPlan = !!document.getElementById('kl-plan-ov');
      if (!hasPlan) document.body.classList.remove('senri-fullscreen-modal');
      const hasOther = hasPlan
        || !!document.getElementById('senri-photo-ov')
        || !!document.getElementById('senri-photo-loading')
        || !!document.getElementById('senri-piece-ov');
      if (!hasOther) {
        document.body.classList.remove('senri-modal-open');
        setBackdropInert(false);
      }
    }, 320);
  }

  function stopEvents(node) {
    ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach((ev) => {
      node.addEventListener(ev, (e) => e.stopPropagation());
    });
  }

  function showLoading(title, sub) {
    hideLoading();
    lockBackdrop();
    const ov = document.createElement('div');
    ov.id = 'senri-photo-loading';
    stopEvents(ov);
    ov.innerHTML =
      '<div class="spl-card">' +
      '<div class="spl-orb"><div class="spl-ring1"></div><div class="spl-ring2"></div><div class="spl-koma">将</div></div>' +
      '<div class="spl-title">' + (title || '盤面をAI解析中…') + '</div>' +
      '<div class="spl-sub">' + (sub || '駒の位置と持ち駒を読み取っています。<br>初回は数秒かかります。') + '</div>' +
      '<div class="spl-track"><div class="spl-bar"></div></div>' +
      '</div>';
    document.body.appendChild(ov);
  }

  function hideLoading() {
    const ov = document.getElementById('senri-photo-loading');
    if (ov) ov.remove();
    unlockBackdrop();
  }

  function fromSfen(sfen) {
    const parts = String(sfen || '').trim().split(/\s+/);
    const rows = (parts[0] || '').split('/');
    const b = Array.from({ length: 10 }, () => Array(10).fill(null));
    for (let y = 1; y <= 9 && y - 1 < rows.length; y++) {
      const row = rows[y - 1];
      let x = 9;
      for (let i = 0; i < row.length && x >= 1; i++) {
        const ch = row[i];
        if (ch >= '1' && ch <= '9') {
          x -= parseInt(ch, 10);
          continue;
        }
        let key = ch;
        let promoted = false;
        if (ch === '+' && i + 1 < row.length) {
          promoted = true;
          key = row[++i];
        }
        const side = key === key.toLowerCase() ? 1 : 0;
        const p = PIECE_MAP[(promoted ? '+' : '') + key.toUpperCase()];
        if (p) b[y][x] = { p, s: side };
        x--;
      }
    }
    const h = [{}, {}];
    const handStr = parts[2] || '-';
    if (handStr && handStr !== '-') {
      let num = '';
      for (let i = 0; i < handStr.length; i++) {
        const ch = handStr[i];
        if (ch >= '0' && ch <= '9') {
          num += ch;
          continue;
        }
        const side = ch === ch.toLowerCase() ? 1 : 0;
        const p = PIECE_MAP[ch.toUpperCase()];
        if (p) h[side][p] = (h[side][p] || 0) + (num ? parseInt(num, 10) : 1);
        num = '';
      }
    }
    const side = parts[1] === 'w' ? 1 : 0;
    return { b, h, side, last: null };
  }

  window.fromSfen = fromSfen;

  const origOpenGame = window.openGame;
  if (typeof origOpenGame === 'function') {
    window.openGame = function (o) {
      origOpenGame(o);
      if (o && o.root && o.root.sfen) {
        o.root.st = fromSfen(o.root.sfen);
        if (typeof window.rGame === 'function') window.rGame();
      }
    };
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function say(msg) {
    if (typeof window.toast === 'function') window.toast(msg);
  }

  async function readTokenOnce() {
    try {
      const fb = window.firebase;
      const u = fb && fb.auth && fb.auth().currentUser;
      if (u && u.uid) {
        const t = await u.getIdToken();
        if (t) return t;
      }
      dbg.push('sdk:' + (fb ? 'nouser' : 'none'));
    } catch (_) {
      dbg.push('sdk:err');
    }

    try {
      if (typeof indexedDB !== 'undefined') {
        const rec = await new Promise((resolve) => {
          let done = false;
          const finish = (v) => { if (!done) { done = true; resolve(v); } };
          try {
            const req = indexedDB.open('firebaseLocalStorageDb');
            req.onupgradeneeded = () => {
              try { req.transaction.abort(); } catch (_) {}
              finish(null);
            };
            req.onerror = () => finish(null);
            req.onsuccess = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains('firebaseLocalStorage')) {
                db.close();
                dbg.push('idb:nostore');
                finish(null);
                return;
              }
              const tx = db.transaction('firebaseLocalStorage', 'readonly');
              const g = tx.objectStore('firebaseLocalStorage').getAll();
              g.onerror = () => { db.close(); finish(null); };
              g.onsuccess = () => {
                const rows = g.result || [];
                db.close();
                const hit = rows.find((r) => r && r.value && r.value.uid);
                if (!hit) dbg.push('idb:rows' + rows.length);
                finish(hit ? hit.value : null);
              };
            };
          } catch (_) {
            finish(null);
          }
          setTimeout(() => finish(null), 2000);
        });
        const t = rec && rec.stsTokenManager && rec.stsTokenManager.accessToken;
        if (t) return t;
      } else {
        dbg.push('idb:none');
      }
    } catch (_) {
      dbg.push('idb:err');
    }

    try {
      let found = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('firebase:authUser:') === 0) {
          found++;
          const v = JSON.parse(localStorage.getItem(k) || 'null');
          const t = v && v.stsTokenManager && v.stsTokenManager.accessToken;
          if (t) return t;
        }
      }
      dbg.push('ls:' + found);
    } catch (_) {
      dbg.push('ls:err');
    }

    return null;
  }

  async function getIdToken() {
    dbg = [];
    for (let i = 0; i < 8; i++) {
      const t = await readTokenOnce();
      if (t) return t;
      if (i < 7) await sleep(500);
    }
    return null;
  }

  function parseState(sfen) {
    const parts = String(sfen || '').trim().split(/\s+/);
    const rows = (parts[0] || '').split('/');
    const board = Array.from({ length: 9 }, () => Array(9).fill(null));
    for (let r = 0; r < 9 && r < rows.length; r++) {
      let c = 0;
      let prom = false;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '9') { c += parseInt(ch, 10); continue; }
        if (ch === '+') { prom = true; continue; }
        if (c < 9) board[r][c] = { k: (prom ? '+' : '') + ch.toUpperCase(), w: ch !== ch.toUpperCase() };
        c++;
        prom = false;
      }
    }
    const hand = { b: {}, w: {} };
    const hs = parts[2] || '-';
    if (hs !== '-') {
      let num = '';
      for (const ch of hs) {
        if (ch >= '0' && ch <= '9') { num += ch; continue; }
        const w = ch !== ch.toUpperCase();
        const k = ch.toUpperCase();
        if (HORDER.indexOf(k) >= 0) {
          const m = hand[w ? 'w' : 'b'];
          m[k] = (m[k] || 0) + (num ? parseInt(num, 10) : 1);
        }
        num = '';
      }
    }
    return { board, hand };
  }

  function buildSfen(st) {
    const rows = [];
    for (let r = 0; r < 9; r++) {
      let s = '';
      let e = 0;
      for (let c = 0; c < 9; c++) {
        const cell = st.board[r][c];
        if (!cell) { e++; continue; }
        if (e) { s += e; e = 0; }
        const base = cell.k.replace('+', '');
        s += (cell.k[0] === '+' ? '+' : '') + (cell.w ? base.toLowerCase() : base);
      }
      if (e) s += e;
      rows.push(s);
    }
    let hs = '';
    for (const side of ['b', 'w']) {
      for (const p of HORDER) {
        const n = st.hand[side][p] || 0;
        if (n > 0) hs += (n > 1 ? n : '') + (side === 'b' ? p : p.toLowerCase());
      }
    }
    return rows.join('/') + ' b ' + (hs || '-') + ' 1';
  }

  async function callApi(file, token, corners) {
    const fd = new FormData();
    fd.append('file', file, file.name || 'board.jpg');
    fd.append('use_hand', 'true');
    if (corners) fd.append('corners', JSON.stringify(corners));
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.sfen) throw new Error(data.detail || 'HTTP ' + res.status);
    return data;
  }

  function el(tag, css, txt) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (txt != null) e.textContent = txt;
    return e;
  }

  const BTN = 'padding:9px 14px;border-radius:999px;border:1px solid var(--lg-border,rgba(18,42,52,.2));background:var(--lg-surface-strong,#fff);color:var(--fg,#111);font-size:13px;font-weight:600;cursor:pointer';
  const BTN_MAIN = 'padding:11px 16px;border-radius:999px;border:0;background:var(--ac,#1e3a5f);color:#fff;font-size:14px;font-weight:700;cursor:pointer';
  const PALETTE = ['P', 'L', 'N', 'S', 'G', 'B', 'R', 'K', '+P', '+L', '+N', '+S', '+B', '+R'];

  function pickPiece(current, cb) {
    const ov = el('div', 'position:fixed;inset:0;z-index:20080;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box');
    ov.id = 'senri-piece-ov';
    stopEvents(ov);
    const box = el('div', 'width:100%;max-width:360px;border-radius:20px;padding:14px;box-sizing:border-box;background:var(--bg,#fff);color:var(--fg,#111);display:flex;flex-direction:column;gap:10px');
    let gote = current ? current.w : false;
    box.appendChild(el('div', 'font-weight:800;font-size:15px', '駒を選択'));
    const sideRow = el('div', 'display:flex;gap:8px');
    const bSente = el('button', BTN, '▲ 先手');
    const bGote = el('button', BTN, '▽ 後手');
    bSente.type = 'button';
    bGote.type = 'button';
    function paintSide() {
      bSente.style.outline = gote ? 'none' : '2px solid var(--ac,#1e3a5f)';
      bGote.style.outline = gote ? '2px solid var(--ac,#1e3a5f)' : 'none';
    }
    bSente.onclick = () => { gote = false; paintSide(); };
    bGote.onclick = () => { gote = true; paintSide(); };
    sideRow.appendChild(bSente);
    sideRow.appendChild(bGote);
    box.appendChild(sideRow);
    paintSide();
    const grid = el('div', 'display:grid;grid-template-columns:repeat(7,1fr);gap:6px');
    PALETTE.forEach((k) => {
      const b = el('button', BTN + ';padding:10px 0;font-size:18px;' + (k[0] === '+' ? 'color:#c62828;' : ''), PIECE_MAP[k]);
      b.type = 'button';
      b.onclick = () => { ov.remove(); cb({ k, w: gote }); };
      grid.appendChild(b);
    });
    box.appendChild(grid);
    const row = el('div', 'display:flex;gap:8px;justify-content:space-between');
    const bEmpty = el('button', BTN, '空にする');
    const bClose = el('button', BTN, '閉じる');
    bEmpty.type = 'button';
    bClose.type = 'button';
    bEmpty.onclick = () => { ov.remove(); cb(null); };
    bClose.onclick = () => ov.remove();
    row.appendChild(bEmpty);
    row.appendChild(bClose);
    box.appendChild(row);
    ov.appendChild(box);
    document.body.appendChild(ov);
  }

  function openReview(file, data) {
    const oldOv = document.getElementById('senri-photo-ov');
    if (oldOv) oldOv.remove();
    lockBackdrop();

    let st = parseState(data.sfen);
    let corners = (data.corners || []).map((p) => [p[0], p[1]]);
    let low = new Set((data.low_confidence || []).map((x) => (x.row - 1) + ',' + (x.col - 1)));

    const ov = el('div', 'position:fixed;inset:0;z-index:20060;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:8px;box-sizing:border-box');
    ov.id = 'senri-photo-ov';
    stopEvents(ov);
    const box = el('div', 'width:100%;max-width:520px;max-height:94dvh;overflow-y:auto;border-radius:22px;padding:14px;box-sizing:border-box;background:var(--bg,#fff);color:var(--fg,#111);display:flex;flex-direction:column;gap:12px');
    ov.appendChild(box);

    box.appendChild(el('div', 'font-weight:800;font-size:16px', '読み取り結果の確認'));
    box.appendChild(el('div', 'font-size:12px;color:var(--sub,#666);line-height:1.5', '① 写真の四隅がずれていたらドラッグで直して「再解析」。② 盤面のマスをタップして駒を修正（赤枠は自信が低いマス）。③ 持ち駒を修正して「読み込む」。'));

    const canvas = el('canvas', 'width:100%;border-radius:12px;touch-action:none;background:#222');
    box.appendChild(canvas);
    const status = el('div', 'font-size:12px;color:var(--sub,#666);min-height:16px');
    const reBtn = el('button', BTN, 'この四隅で再解析');
    reBtn.type = 'button';
    box.appendChild(reBtn);
    box.appendChild(status);

    const img = new Image();
    const url = URL.createObjectURL(file);
    let scale = 1;
    let k = 1;
    let drag = -1;
    function draw() {
      if (!img.naturalWidth) return;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2 * k;
      ctx.strokeStyle = '#00e676';
      ctx.beginPath();
      corners.forEach((p, i) => {
        const x = p[0] * scale;
        const y = p[1] * scale;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      const names = ['左上', '右上', '右下', '左下'];
      corners.forEach((p, i) => {
        const x = p[0] * scale;
        const y = p[1] * scale;
        ctx.beginPath();
        ctx.arc(x, y, 9 * k, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,23,68,.55)';
        ctx.fill();
        ctx.lineWidth = 1.5 * k;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold ' + Math.round(12 * k) + 'px sans-serif';
        ctx.fillText(names[i], x + 13 * k, y - 8 * k);
      });
      if (drag >= 0) {
        const p = corners[drag];
        const L = 110 * k;
        const zoom = 3;
        const src = L / (zoom * scale);
        const px = p[0] * scale;
        const py = p[1] * scale;
        const lx = (px < L + 24 * k && py < L + 24 * k) ? canvas.width - L - 8 * k : 8 * k;
        const ly = 8 * k;
        ctx.save();
        ctx.beginPath();
        ctx.rect(lx, ly, L, L);
        ctx.clip();
        ctx.fillStyle = '#000';
        ctx.fillRect(lx, ly, L, L);
        ctx.drawImage(img, p[0] - src / 2, p[1] - src / 2, src, src, lx, ly, L, L);
        ctx.lineWidth = 1 * k;
        ctx.strokeStyle = '#ff1744';
        ctx.beginPath();
        ctx.moveTo(lx + L / 2, ly);
        ctx.lineTo(lx + L / 2, ly + L);
        ctx.moveTo(lx, ly + L / 2);
        ctx.lineTo(lx + L, ly + L / 2);
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 2 * k;
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(lx, ly, L, L);
      }
    }
    img.onload = () => {
      const cssW = Math.round(canvas.getBoundingClientRect().width) || Math.min(480, window.innerWidth - 40);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const targetW = Math.max(1, Math.min(img.naturalWidth, Math.round(cssW * dpr)));
      scale = targetW / img.naturalWidth;
      canvas.width = targetW;
      canvas.height = Math.round(img.naturalHeight * scale);
      k = targetW / cssW;
      draw();
    };
    img.src = url;
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * (canvas.width / r.width) / scale, (e.clientY - r.top) * (canvas.height / r.height) / scale];
    }
    canvas.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      let best = -1;
      let bd = 1e9;
      corners.forEach((c, i) => {
        const d = Math.hypot(c[0] - p[0], c[1] - p[1]) * scale;
        if (d < bd) { bd = d; best = i; }
      });
      if (bd < 40 * k) {
        drag = best;
        corners[best] = p;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        draw();
      }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (drag < 0) return;
      corners[drag] = pos(e);
      draw();
      e.preventDefault();
    });
    const endDrag = () => { drag = -1; draw(); };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    box.appendChild(el('div', 'font-weight:700;font-size:13px', '盤面（マスをタップして修正）'));
    const boardEl = el('div', 'display:grid;grid-template-columns:repeat(9,1fr);width:100%;max-width:380px;margin:0 auto;background:#edd69e;border:2px solid #6b4b1f;border-radius:6px;overflow:hidden');
    box.appendChild(boardEl);
    function renderBoard() {
      boardEl.innerHTML = '';
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const cell = st.board[r][c];
          const isLow = low.has(r + ',' + c);
          const d = el('div', 'aspect-ratio:1;display:flex;align-items:center;justify-content:center;border:1px solid rgba(60,38,10,.55);cursor:pointer;box-sizing:border-box;color:#1c1006;font-weight:700;font-size:clamp(14px,5vw,22px);' + (isLow ? 'outline:2px solid #e53935;outline-offset:-2px;background:rgba(229,57,53,.18);' : ''));
          if (cell) {
            const s = el('span', 'display:inline-block;' + (cell.w ? 'transform:rotate(180deg);' : '') + (cell.k[0] === '+' ? 'color:#c62828;' : ''), PIECE_MAP[cell.k] || '?');
            d.appendChild(s);
          }
          d.onclick = () => {
            pickPiece(cell, (v) => {
              st.board[r][c] = v;
              low.delete(r + ',' + c);
              renderBoard();
            });
          };
          boardEl.appendChild(d);
        }
      }
    }
    renderBoard();

    box.appendChild(el('div', 'font-weight:700;font-size:13px', '持ち駒'));
    const handEl = el('div', 'display:flex;flex-direction:column;gap:8px');
    box.appendChild(handEl);
    function renderHands() {
      handEl.innerHTML = '';
      [['b', '▲ 先手'], ['w', '▽ 後手']].forEach(([side, label]) => {
        const wrap = el('div', 'display:flex;flex-direction:column;gap:4px');
        wrap.appendChild(el('div', 'font-size:12px;color:var(--sub,#666)', label));
        const row = el('div', 'display:grid;grid-template-columns:repeat(7,1fr);gap:4px');
        for (const p of HORDER) {
          const n = st.hand[side][p] || 0;
          const cellBox = el('div', 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0;border-radius:10px;border:1px solid var(--lg-border,rgba(18,42,52,.2));' + (n > 0 ? 'background:rgba(30,58,95,.12);' : ''));
          cellBox.appendChild(el('div', 'font-size:16px;font-weight:700', PIECE_MAP[p]));
          const cnt = el('div', 'font-size:14px;font-weight:700', String(n));
          const ctrl = el('div', 'display:flex;gap:4px');
          const minus = el('button', 'width:26px;height:26px;border-radius:999px;border:1px solid var(--lg-border,rgba(18,42,52,.25));background:transparent;color:inherit;font-size:15px;cursor:pointer;padding:0', '−');
          const plus = el('button', 'width:26px;height:26px;border-radius:999px;border:1px solid var(--lg-border,rgba(18,42,52,.25));background:transparent;color:inherit;font-size:15px;cursor:pointer;padding:0', '+');
          minus.type = 'button';
          plus.type = 'button';
          minus.onclick = () => { st.hand[side][p] = Math.max(0, (st.hand[side][p] || 0) - 1); renderHands(); };
          plus.onclick = () => { st.hand[side][p] = (st.hand[side][p] || 0) + 1; renderHands(); };
          ctrl.appendChild(minus);
          ctrl.appendChild(plus);
          cellBox.appendChild(cnt);
          cellBox.appendChild(ctrl);
          row.appendChild(cellBox);
        }
        wrap.appendChild(row);
        handEl.appendChild(wrap);
      });
    }
    renderHands();

    reBtn.onclick = async () => {
      reBtn.disabled = true;
      status.textContent = '再解析中…';
      showLoading('四隅に合わせて再解析中…', '指定された四隅で盤面と持ち駒を変換しています。');
      try {
        const token = await getIdToken();
        if (!token) throw new Error('ログインが必要です');
        const d = await callApi(file, token, corners);
        st = parseState(d.sfen);
        low = new Set((d.low_confidence || []).map((x) => (x.row - 1) + ',' + (x.col - 1)));
        corners = (d.corners || corners).map((p) => [p[0], p[1]]);
        draw();
        renderBoard();
        renderHands();
        status.textContent = '再解析しました。盤面を確認してください。';
      } catch (e) {
        status.textContent = '再解析に失敗しました: ' + (e.message || e);
      } finally {
        hideLoading();
        reBtn.disabled = false;
      }
    };

    function closeReview() {
      URL.revokeObjectURL(url);
      ov.remove();
      unlockBackdrop();
    }

    const actions = el('div', 'display:flex;gap:8px;justify-content:space-between;position:sticky;bottom:0;padding-top:6px;background:var(--bg,#fff)');
    const cancel = el('button', BTN, 'キャンセル');
    const ok = el('button', BTN_MAIN + ';flex:1', 'この内容で読み込む');
    cancel.type = 'button';
    ok.type = 'button';
    cancel.onclick = (e) => { e.preventDefault(); e.stopPropagation(); closeReview(); };
    ok.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const sfen = buildSfen(st);
      const now = new Date();
      const stamp = (now.getMonth() + 1) + '/' + now.getDate() + ' ' +
        String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const o = window.mkGame('写真から読込 ' + stamp, { ch: [], c: '', sfen });
      closeReview();
      window.openGame(o);
      if (typeof window.save === 'function') window.save();
      say('盤面を読み込みました！');
    };
    actions.appendChild(cancel);
    actions.appendChild(ok);
    box.appendChild(actions);

    document.body.appendChild(ov);
  }

  async function importFromPhoto(ev) {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    say('ログイン状態を確認中…');
    const token = await getIdToken();
    if (!token) {
      say('写真からの盤面読込にはログインが必要です [v5 ' + dbg.slice(-4).join(',') + ']');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      showLoading('盤面をAI変換中…', '写真から駒の配置と持ち駒を読み取っています。<br>しばらくお待ちください。');
      try {
        const data = await callApi(file, token, null);
        hideLoading();
        openReview(file, data);
      } catch (e) {
        hideLoading();
        say('写真解析に失敗しました: ' + (e.message || e));
      }
    };
    input.click();
  }

  window.importFromPhoto = importFromPhoto;

  function mountButton() {
    if (document.getElementById('senri-photo-btn')) return;
    const hbar = document.querySelector('#home .hbar');
    const btn = document.createElement('button');
    btn.id = 'senri-photo-btn';
    btn.type = 'button';
    btn.title = '写真から将棋盤を読み込む';
    btn.innerHTML =
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round">' +
      '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>' +
      '<circle cx="12" cy="13" r="3"/>' +
      '</svg><span>写真読込</span>';
    btn.onclick = importFromPhoto;

    if (hbar) {
      btn.style.cssText = [
        'display:inline-flex',
        'align-items:center',
        'gap:5px',
        'flex:none',
        'white-space:nowrap',
        'padding:10px 12px',
        'border-radius:999px',
        'border:1px solid var(--lg-border,rgba(255,255,255,.78))',
        'background:var(--lg-surface-thin,rgba(255,255,255,.45))',
        'backdrop-filter:var(--lg-blur,blur(24px))',
        '-webkit-backdrop-filter:var(--lg-blur,blur(24px))',
        'box-shadow:var(--lg-shadow-sm,0 4px 12px rgba(0,0,0,.09))',
        'color:var(--fg,#132229)',
        'font-size:13px',
        'font-weight:600',
        'cursor:pointer',
      ].join(';');
      hbar.appendChild(btn);
    } else {
      btn.style.cssText = [
        'position:fixed',
        'right:14px',
        'bottom:14px',
        'z-index:900',
        'display:inline-flex',
        'align-items:center',
        'gap:5px',
        'padding:10px 14px',
        'border-radius:999px',
        'border:1px solid var(--lg-border,rgba(18,42,52,.18))',
        'background:var(--ac,#1e3a5f)',
        'color:#fff',
        'font-size:13px',
        'font-weight:600',
        'box-shadow:0 4px 14px rgba(0,0,0,.22)',
        'cursor:pointer',
      ].join(';');
      document.body.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
