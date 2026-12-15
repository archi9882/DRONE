#!/usr/bin/env sh
# 在本資料夾啟動本機伺服器，然後用 Chrome 開 http://localhost:8000/
cd "$(dirname "$0")"
echo "開啟 http://localhost:8000/ （Ctrl+C 結束）"
( sleep 1; (command -v open >/dev/null && open http://localhost:8000/) || (command -v xdg-open >/dev/null && xdg-open http://localhost:8000/) ) >/dev/null 2>&1 &
python3 -m http.server 8000
