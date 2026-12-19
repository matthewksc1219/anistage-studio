# 逐幀工坊 AniStage Studio

公開免費 AI 動畫製作平台，無需帳號，AI 功能用你自己嘅 Agent API Key（BYOK，Key 只存你裝置、無後端）：先以引導問卷問清影片時長、格式、風格、受眾、聲音字幕與 AI 路線，再逐步完成劇本、資產庫、分鏡、關鍵幀、免費本機樣片、配音字幕與輸出。

[简体中文](README.zh-CN.md) · [English](README.en.md)

預定網址：https://matthewksc1219.github.io/anistage-studio/ （部署後實測為準）

商標／域名／社交帳號未查，正式推廣前要查。公開網站唔等於開源授權，見 LICENSE。

## 特點
- 引導問卷一次一問：受眾、用途、故事、時長（即時估鏡數）、格式、風格大卡、基調、角色、對白語言、字幕、音樂、AI 路線 → 製作計劃確認頁逐項改先開工。
- 資產庫：角色／場景／道具定一次全劇復用，分鏡用 `@名稱` 引用，改一次全鏡同步。
- 先樣片後成片：免費本機 animatic 確認風格／角色／節奏，先至用 Key／外部平台出高清；邊步開始花錢明示。
- 劇本本機生成＋貼上／匯入 txt/md/csv 自動拆鏡；有 Key 可 AI 編劇（傳送前預覽、失敗保留本機版）。
- 關鍵幀本機 Canvas 生成（插圖風，誠實標示）、上載替換、AI 生圖、局部重拍、A/B 版本比較、逐鏡評審。
- 自然語言改稿：「主角換紅色外套」「第3鏡慢啲」「全片改水彩風」本機真執行。
- 輸出：影片（MediaRecorder）、SRT、分鏡 CSV、提示詞交接包、項目 JSON（剔除 Key）、封面、PNG 序列 ZIP、製作簡報 HTML、評審包。
- AI Key 中心預設 5 槽、最多 10 槽，推薦次序：本地 Agent（私隱優先）→免費雲端 Key→付費可選；Key 只存裝置、匯出剔除、額度用完降級本機。
- **本地 AI Agent（正式路線）**：完全本機唔上傳、唔使 Key 唔使綁卡。文字 Ollama(11434)／LM Studio(1234)／Jan(1337)／GPT4All(4891)／llama.cpp(8080)／LocalAI／KoboldCpp(5001)／text-generation-webui(5000)；生圖 ComfyUI(8188)／AUTOMATIC1111·Forge(7860)；轉寫 Whisper。平台內有硬件分級、模型大小、安裝／開啟服務／測試連線同 CORS 排錯引導；手機可連同一 Wi-Fi 電腦內部 IP（唔好暴露互聯網）。
- 一般／進階雙模式；繁中（香港，預設）／簡中／英文即時切換；大字體、高對比、減少動畫、SEN 專注、朗讀、鍵盤與螢幕閱讀器標籤。
- 純前端 PWA，零 CDN 零外部依賴，可離線開啟 `index.html`。免費版有可關閉廣告示範位（兒童／長者／SEN／專注／教會模式自動隱藏，唔載真廣告）；付費去廣告只係示範唔收錢。預算守門＋用量紀錄只存你裝置。
- 私隱／條款／內容安全：見 `docs/PRIVACY.md`、`docs/TERMS.md`。

## 使用
直接開 `index.html`，或 `python3 -m http.server` 後開 localhost。首次開啟需要網絡載入，之後可離線。

## 測試
`node tests/run-tests.js` 或 `python3 scripts/automate.py --package`

## 誠實界線
外部影片平台以逐鏡交接包配合，未聲稱已接通 API；本機關鍵幀非相片級 AI 圖；價格／額度以供應商官網為準。詳見 `docs/PRODUCT_COMPARISON.md`。

版本 v1.1.0（2026-12-19）
