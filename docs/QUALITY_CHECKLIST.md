# 質素驗收清單（v2.2.1，停加功能後）

## 真 Key / 真機驗收（待 Kenny 或用戶實測，唔扮已驗）
- [ ] 免費 Groq Key：AI 編劇、改寫、多語翻譯真呼叫
- [ ] 本地 Ollama / LM Studio 連線（CORS 設定）
- [ ] 本地 ComfyUI 連線、體檢、逐鏡生成、QC 重拍
- [ ] fal / Replicate 影片 API 直連（自己 Key，花錢警告後送出）
- [ ] iPhone / iPad 真機：廣東話朗讀、錄旁白咪高峰、加入主畫面、MV 連音樂輸出格式
- [ ] Android 真機：MediaRecorder MP4/WebM、檔案上載
- [ ] 商標／域名／社交帳號查核（公開推廣前）

## 版面走查（每批硬指標）
- 首頁唔變卡片牆；入口按「我想做咩」分組，新功能收喺製作間分頁內摺疊分組
- 頂部唔太高，首屏見內容；大字大掣、呼吸空間
- 手機 390 / 平板 768 / 桌面 1280 截圖檢查逼、遮擋、溢出
- 大字體、高對比、減少動畫、專注模式
- 截圖證據：docs/screenshots/（本地，PNG 未經 connector 上載）

## 效能
- 純前端零 CDN，JS+CSS+HTML 約 513KB（未壓縮），GitHub Pages 直接派送
- PWA service worker 快取，首次開啟需要網絡，之後可離線開
- 大項目（多集／多相）存 localStorage，匯出備份提醒

## 無障礙
- focus-visible 框、skip link、aria 標籤、鍵盤可達
- prefers-reduced-motion 自動停動畫；大字／特大字、高對比、朗讀
- 口述影像版、逐字卡拉OK字幕、SEN 專注低刺激
