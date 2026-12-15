# DRONE 原型・無人機即時戰略

瀏覽器裡的無人機 RTS 原型：指揮蜂群採集、建造、交戰，也能用演算法、積木或程式碼規劃蜂群；有戰役關卡、對電腦 1v1、非同步對戰與回放，以及用手印（鏡頭、觸控或滑鼠鍵盤）施放蜂群戰術的手勢層。

目前版本：**v0.48・混編與敵我標示**（`index.html`）

## 在電腦上執行

整個遊戲是單一 HTML 檔，不需要安裝或建置。

**方法一：直接開啟**
用 Chrome 直接打開 `index.html`（雙擊即可）。

**方法二：本機伺服器（建議，鏡頭手勢較穩定）**

1. 先執行:

```bash
py -m http.server 8000
```

2. 在 Chrome 開 <http://localhost:8000/>，在遊戲裡按「鏡頭」並允許使用攝影機。
3. 也可以在Windows 直接進入 `start.bat`，macOS / Linux 執行 `./start.sh`。

> claude.ai 內的頁面不能開鏡頭，所以手勢追蹤要在本機用 Chrome 測試。

### 需要網路
頁面會從 CDN 載入：Three.js（jsdelivr）、MediaPipe Tasks Vision 與手部模型（jsdelivr / storage.googleapis.com）、Google Fonts。第一次開啟需要連網。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 最新版 v0.48・混編與敵我標示 |
| `versions/drone-v041.html` | v0.41・手勢層與組合技 |
| `versions/drone-v042.html` | v0.42・首頁分類 |
| `versions/drone-v043.html` | v0.43・首頁遮罩 |
| `versions/drone-v044.html` | v0.44・接電纜 |
| `versions/drone-v045.html` | v0.45・光纖機 |
| `versions/drone-v046.html` | v0.46・鏡頭測試 |
| `versions/drone-v047.html` | v0.47・雙手分群示範 |
| `versions/drone-v048.html` | v0.48・混編與敵我標示（與 index.html 相同） |
| `start.sh` / `start.bat` | 啟動本機伺服器的捷徑 |

## 相關文件
- 規劃書（設計文件）：https://claude.ai/artifact/EjwdTnginGBWmvDq88qcK5
- 手勢原型：https://claude.ai/artifact/AKvgSkUQ7JznCitryZYLpn
- 線上版 v0.48：https://claude.ai/artifact/RAUZcDaysrcbfpgy8D7BBe

## 交接
- 開發筆記：`NOTES.md`；交接文件（含所有連結）：`docs/HANDOFF.md`
- 建置來源與腳本：`build/`（`build/build.sh` 從 v0.40 原檔重建出 index.html）
