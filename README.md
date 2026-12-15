# DRONE 原型・無人機即時戰略

瀏覽器裡的無人機 RTS 原型：指揮蜂群採集、建造、交戰，也能用演算法、積木或程式碼規劃蜂群；有戰役關卡、對電腦 1v1、非同步對戰與回放，以及用手印（鏡頭、觸控或滑鼠鍵盤）施放蜂群戰術的手勢層。

目前版本：**v0.46・鏡頭測試**（`index.html`）

## 在電腦上執行

整個遊戲是單一 HTML 檔，不需要安裝或建置。

**方法一：直接開啟**
用 Chrome 直接打開 `index.html`（雙擊即可）。

**方法二：本機伺服器（建議，鏡頭手勢較穩定）**

```bash
python3 -m http.server 8000
```

指令要在**有 `index.html` 的這個資料夾裡**執行（先 `cd` 進 clone 下來的 `DRONE` 資料夾）。成功時終端機會出現類似這一行，而且會停在那裡不動（這是正常的，伺服器正在執行）：

```
Serving HTTP on :: port 8000 (http://[::]:8000/) ...
```

這時候遊戲**不會自己跳出來**，要自己在 Chrome 開 <http://localhost:8000/>。開了之後終端機會多一行 `"GET / HTTP/1.1" 200 -`。在遊戲裡按「鏡頭」並允許使用攝影機。
Windows 也可以直接雙擊 `start.bat`，macOS / Linux 執行 `./start.sh`，兩者都會順便幫你打開瀏覽器。

### 雙擊 start.bat 出現「拒絕」？
- **瀏覽器顯示「localhost 拒絕連線」**：代表伺服器沒啟動起來。看 start.bat 那個黑色視窗的訊息：如果寫 Python was not found，請先安裝 Python（見下方），或直接用 Chrome 打開 `index.html`。黑色視窗要一直開著，關掉伺服器就停了。
- **藍色視窗「Windows 已保護您的電腦」**：點「其他資訊」→「仍要執行」。
- **檔案被封鎖**：在 start.bat 上按右鍵 →「內容」→ 最下面勾選「解除封鎖」→ 確定，再雙擊一次。
- **都不想處理**：直接雙擊 `index.html` 用 Chrome 開，一樣可以玩，也能按「鏡頭」。

### 終端機什麼都沒出現？
- **Windows**：`python3` 常常只是微軟商店的空捷徑，執行後什麼都不印就結束。改用 `py -m http.server 8000` 或 `python -m http.server 8000`；如果都說找不到，先到 <https://www.python.org/downloads/> 安裝 Python（安裝時勾選 Add python.exe to PATH）。
- **沒有 Python 也沒關係**：直接用 Chrome 打開 `index.html` 一樣能玩，只是鏡頭權限每次可能要重新允許。
- 出現 `Address already in use`：8000 被佔用了，換成 `python3 -m http.server 8080`，再開 <http://localhost:8080/>。

> claude.ai 內的頁面不能開鏡頭，所以手勢追蹤要在本機用 Chrome 測試。

### 需要網路
頁面會從 CDN 載入：Three.js（jsdelivr）、MediaPipe Tasks Vision 與手部模型（jsdelivr / storage.googleapis.com）、Google Fonts。第一次開啟需要連網。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 最新版 v0.46・鏡頭測試 |
| `versions/drone-v041.html` | v0.41・手勢層與組合技 |
| `versions/drone-v042.html` | v0.42・首頁分類 |
| `versions/drone-v043.html` | v0.43・首頁遮罩 |
| `versions/drone-v044.html` | v0.44・接電纜 |
| `versions/drone-v045.html` | v0.45・光纖機 |
| `versions/drone-v046.html` | v0.46・鏡頭測試（與 index.html 相同） |
| `start.sh` / `start.bat` | 啟動本機伺服器的捷徑 |

## 相關文件
- 規劃書（設計文件）：https://claude.ai/artifact/EjwdTnginGBWmvDq88qcK5
- 手勢原型：https://claude.ai/artifact/AKvgSkUQ7JznCitryZYLpn
- 線上版 v0.46：https://claude.ai/artifact/Cnur3Zxwp6B4z9phGijXeP
