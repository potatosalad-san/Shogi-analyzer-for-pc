# SENRI Board Analyzer API (Cloud Run)

写真から将棋盤・持ち駒を解析して SFEN を返す FastAPI サーバーです（Firebase Auth 必須）。

## デプロイ手順（Windows PowerShell）

1. `C:\shogi\` にある4つのモデルファイルを `board-api\models\` にコピー：
   ```powershell
   mkdir board-api\models -Force
   copy C:\shogi\piece_cls.pt, C:\shogi\corner_model.pt, C:\shogi\refine_model.pt, C:\shogi\hand_yolo.pt board-api\models\
   ```

2. Google Cloud CLI (`gcloud`) でログインし、Firebase と同じプロジェクトを設定：
   ```powershell
   gcloud auth login
   gcloud config set project <あなたのFirebaseプロジェクトID>
   ```

3. Cloud Run にデプロイ（東京リージョン `asia-northeast1`）：
   ```powershell
   gcloud run deploy senri-board-api `
     --source ./board-api `
     --region asia-northeast1 `
     --memory 4Gi `
     --cpu 2 `
     --timeout 120 `
     --allow-unauthenticated
   ```
   ※ `--allow-unauthenticated` は Cloud Run の入口を公開する設定です。実際の `/predict` エンドポイントは `app.py` 側で Firebase ID トークンを検証します。
