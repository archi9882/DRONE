#!/bin/sh
# 從 v0.40 原檔一路疊到最新版：輸出 build/out/drone-latest.html（與根目錄 index.html 相同）
set -e
cd "$(dirname "$0")"; mkdir -p out
python3 mk.py   src/v040.html src/gest.js out/t41.html   # +手勢層（gest.js 是全部手勢、鏡頭測試、接光纖、編隊、敵我標示的程式）
python3 mk42.py out/t41.html src/menu.js out/t42.html    # +首頁縱向分類
python3 mk43.py out/t42.html out/t43.html                # +首頁半透明動畫遮罩
python3 mk45.py out/t43.html out/t45.html                # +光纖機「接光纖」
python3 mk46.py out/t45.html out/t46.html                # +鏡頭測試（標題、按鈕、CSS）
python3 mk47.py out/t46.html out/t47.html                # +雙手分群示範（標題）
python3 mk48.py out/t47.html out/t48.html       # +全螢幕、敵我標示、編隊（標題、按鈕、CSS）
python3 mk49.py out/t48.html src/ring.js out/drone-latest.html          # +環形選單、起手式輔助（ring.js）
cp out/drone-latest.html ../index.html && echo "已更新 ../index.html（v0.49）"
