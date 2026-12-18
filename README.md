# Work

## workstation/

`workstation/index.html`：亞灣工作站入口頁（現況統計表／事項排程／參考備註，並連結待辦看板、施工進度板、工作期限總表）。
已發佈為 claude.ai artifact，資料存於 artifact db（collections: `stats`, `sched`, `notes`, `links`, doc `cfg/main`）。

## web/

Vercel 版工作站（靜態網站，無後端）：Google 登入（scope `drive.file`），資料存在使用者 Google 雲端硬碟的「亞灣工作站資料」試算表（分頁：現況統計、事項排程、參考備註、入口連結、設定）。
- `web/config.js`：填入 Google OAuth 用戶端 ID（公開值，非密鑰）
- `web/vercel.json`：CSP 與安全標頭
- 部署：Vercel 專案 `r1-workstation` → https://r1-workstation.vercel.app （以檔案直接部署，尚未連 GitHub 自動部署）
