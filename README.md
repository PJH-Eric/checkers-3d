# 3D 跳棋

Windows 雙擊「啟動遊戲.bat」。首次安裝需要 npm 與網路。建議 Node 26，本機驗證環境為 Node 22.23.2。也可用 npm ci 後執行 node launch.mjs。前端 http://localhost:3110，WebSocket 3111。關閉時在終端按 Ctrl+C。

## 玩法

單人可點擊人數、難度與主題按鈕循環選擇。難度依序為幼幼班、簡單、普通、困難、神話。神話會預測其他玩家的回應，評估下一輪跳板，收尾時優先靠近目標營尚未填滿的位置。線上房主也可為每個電腦席位指定神話。選取一顆己方棋子後，黃色為單步或單跳，綠色為多跳。可經過任意營區，先將 15 顆移至對角營即完成。無步時跳過，全部無步或達 400 回合，以到目標頂點的總距離由小到大排列剩餘玩家，同距離按座位順序。

方向鍵切換、Enter 確認、Esc 取消、U 悔棋、R 回正。棋盤為固定斜俯視的 2.5D 畫面，滾輪或雙指縮放，放大後拖曳平移。輪到自己時，可走的棋子會亮黃圈。單機不限時。紀錄保存在本機，首勝與四連跳可獲得星章。

線上房間公開。座滿且全員準備後倒數三秒。逾時由簡單電腦代走。房主可在等待室補電腦，複製玩家或觀戰連結，連結一小時有效。撤銷不會隱藏公開房。重新整理用 sessionStorage 回座。中斷 60 秒後有其他真人在場時，對局中由普通電腦接手。伺服器重啟會清空房間。

## 陣地與道具卡

雙人使用 0、2 號起始營，目標分別為 3、5 號。三人加上 4 號起始營，目標為 1 號。每人每局可在自己的回合選一張卡。兔子卡移動自己的棋子，烏龜卡移動尚未完賽的對手棋子。只能放在中央、無主營或該棋子自己的起始營空格。目標營沒有起始玩家，因此也可選。選取落點後可以更換或取消，確認才會用掉本局出卡機會並結束回合。出卡不算跳躍，不可悔回任何人出卡前的狀態。開新局時重新發卡。

## 建置與測試

- npm run dev 僅啟動 Vite。npm run server 啟動 WebSocket。遠端可用 .env 設定 GAME_SERVER_URL 為 wss 位址。npm run build 輸出 dist，可供靜態主機使用。正式前端由 GitHub Pages Actions 自動部署至 https://pjh-eric.github.io/checkers-3d/。連線優先使用 Render（新加坡免費方案）。WebSocket 建立失敗或等待 15 秒逾時時會自動切換 Cloudflare Workers 備援。邀請連結包含後端識別，重連優先使用原後端。兩個後端各自保有房間狀態，跨後端切換後需重新開房。Render 自動跟隨 main 更新，Cloudflare 後端更新需執行 wrangler deploy。
- node duel.ts 以固定種子交替先手進行 100 局神話對困難。
- npm test、node league.ts、node online.test.mjs 分別測規則、固定種子 100 局與多人同步。
- node online.test.mjs --grace 另會實際等待 60 秒驗證託管和回座。
- npx tsc 檢查型別。建置後以 Chrome 依序跑 node audit.mjs、node matrix.mjs、node room.mjs、node flow.mjs。測試前釋放 3110–3116 埠。qa 為暫存，screens 是交付截圖。
- node cards.test.ts 驗證兩種卡與陣地。建置後 node cards-ui.mjs、node cards-online.mjs、node layout.mjs、node view.mjs 分別驗證單機出卡、線上三端同步、版面，以及 2.5D 視角的縮放、平移與點選。
- 以 Three.js 生成棋盤，音效以 Web Audio 合成。共用大廳聊天與分享元件置於 public 與 lobby.cjs。

