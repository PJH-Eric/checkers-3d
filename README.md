# 3D 跳棋

Windows 雙擊「啟動遊戲.bat」。首次安裝需要 npm 與網路。建議 Node 26，本機驗證環境為 Node 22.23.2。也可用 npm ci 後執行 node launch.mjs。前端 http://localhost:3110，WebSocket 3111。關閉時在終端按 Ctrl+C。

## 玩法

單人可點擊人數、難度與主題按鈕循環選擇。難度依序為幼幼班、簡單、普通、困難、神話。神話會預測其他玩家的回應，評估下一輪跳板，收尾時優先靠近目標營尚未填滿的位置。線上房主也可為每個電腦席位指定神話。選取一顆己方棋子後，黃色為單步或單跳，綠色為多跳。可經過任意營區，先將 15 顆移至對角營即完成。無步時跳過，全部無步或達 400 回合，以到目標頂點的總距離由小到大排列剩餘玩家，同距離按座位順序。

方向鍵切換、Enter 確認、Esc 取消、U 悔棋、R 回正。滑鼠拖曳旋轉、滾輪或雙指縮放。單機不限時。紀錄保存在本機，首勝與四連跳可獲得星章。

線上房間公開。座滿且全員準備後倒數三秒。逾時由簡單電腦代走。房主可在等待室補電腦，複製玩家或觀戰連結，連結一小時有效。撤銷不會隱藏公開房。重新整理用 sessionStorage 回座。中斷 60 秒後有其他真人在場時，對局中由普通電腦接手。伺服器重啟會清空房間。

## 建置與測試

- npm run dev 僅啟動 Vite。npm run server 啟動 WebSocket。遠端可用 .env 設定 GAME_SERVER_URL 為 wss 位址。npm run build 輸出 dist，可供靜態主機使用。Render 設定見 render.yaml，尚未部署。
- node duel.ts 以固定種子交替先手進行 100 局神話對困難。
- npm test、node league.ts、node online.test.mjs 分別測規則、固定種子 100 局與多人同步。
- node online.test.mjs --grace 另會實際等待 60 秒驗證託管和回座。
- npx tsc 檢查型別。建置後以 Chrome 依序跑 node audit.mjs、node matrix.mjs、node room.mjs、node flow.mjs。測試前釋放 3110–3113 埠。qa 為暫存，screens 是交付截圖。
- 以 Three.js 生成棋盤，音效以 Web Audio 合成。共用大廳聊天與分享元件置於 public 與 lobby.cjs。
