# 禱告信箱 · Prayer Mailbox

[pray.cingaryee.com](https://pray.cingaryee.com)

[廣東話](https://pray.cingaryee.com/hk/) · [繁體中文](https://pray.cingaryee.com/zh-hant/) · [简体中文](https://pray.cingaryee.com/zh-hans/) · [English](https://pray.cingaryee.com/en/) · [한국어](https://pray.cingaryee.com/ko/) · [日本語](https://pray.cingaryee.com/jp/) · [ไทย](https://pray.cingaryee.com/th/)

禱告和自訂提醒文字只保存在裝置上。更換網址或裝置前，請先在原有信箱匯出備份，並在新信箱匯入。每日提醒需在新網址重新開啟。

## 維護
每次發佈前執行 `node build-routes.mjs`，把 `version.json`、首頁和七個語言入口與程式改動一併提交。版本由首頁、根目錄的 JS、CSS 和 webmanifest 內容計算。更新靜態資源時，請同步更新引用網址的版本參數。

GitHub Pages 從 main 的根目錄發佈。用 Node.js 24 修改後重新產生語言入口並測試。

```sh
node build-routes.mjs
node tests/language.mjs
node tests/english-names.mjs
node tests/reminders.mjs
```

Cloudflare Worker `pray-reminders` 使用 `worker/index.mjs`，綁定獨立 D1 資料庫 `pray-reminders` 為 `DB`，Cron 為 `* * * * *`。Worker 和 Pages 分開部署。首次排程會自動建立資料表和推送金鑰。更新時保留原有資料庫及金鑰，切勿把資料庫、訂閱、私人備份或金鑰提交到儲存庫。
