# 多集故事／小說分集模式 Series Mode（v1.2.0）

## 繁體中文

### 點用
1. 首頁撳「多集系列」，或問卷第一步揀「多集系列／小說分集」。
2. 揀故事來源：原創構思／貼上小說或匯入 `.txt`／`.md`／逐集大綱（一行一集）。
3. 設定集數（0＝系統按原文長度同每集時長建議）、每集時長、更新節奏（可選）、分集方法。
4. 分集方法：
   - **按章節分集**：本機辨識「第X章／節／回」、「Chapter X」、數字標題。
   - **按時長平均分集**：按每分鐘約改編 350 字原文估算，喺段落／句子邊界切，唔切斷一句。
   - **手動調整**：先平均分，之後喺分集表拖拉／↑↓ 調序、合併、拆分、加刪集數。
5. 「系列聖經」寫全劇梗概、世界觀、時間線、伏筆清單（埋下／回收集數）；角色／場景／道具喺資產庫定一次，`@名稱` 跨集引用鎖定外貌、服裝、聲線。改角色時系統提示影響邊幾集。
6. 分集表逐集改集名、梗概、開場鈎子、結尾懸念、上集回顧、下集預告、製作狀態；撳「開呢集製作」入返劇本→分鏡→關鍵幀→樣片→輸出流程。
7. 逐集劇本：本機由該集原文拆場景骨架（免費），或用自己 AI Key／本地 Agent 改編（傳送前預覽，失敗保留本機版）。
8. 系列儀表板睇總集數、完成進度、總時長、連續性檢查（伏筆未回收、資產未登記等）；批量匯出全系列劇本包、分集表 CSV、系列 JSON（剔除 Key）、逐集提示詞包；系列 JSON 可匯入還原。

### 版權同私隱提醒
- 只改編你自己有權使用嘅作品：自己寫、已取得授權、或公版作品。
- 小說匯入同分集全部喺你部裝置本機處理，唔上傳我哋伺服器（我哋冇後端）。
- 唔好將未授權小說上載去雲端 AI。要 AI 改編，優先用本地 Agent（Ollama／LM Studio 等，完全本機唔上傳）；用雲端 Key 前介面會俾你預覽將傳送嘅原文範圍，確認先傳。
- 發布改編作品前，自己核查原作授權、供應商條款同平台政策，並按需要披露 AI 生成。

### 誠實界線
- 集數建議係按字數估算（每分鐘約 350 字），實際視乎改編密度，唔係精確承諾。
- 本機拆場景係骨架（場景／動作／對白佔位），唔係完整文學改編；要高質劇本請逐集改或用自己 Agent。
- 連續性檢查係本機規則提示，唔代替人工審稿。

## 简体中文

### 怎样用
1. 首页按「多集系列」，或问卷第一步选「多集系列／小说分集」。
2. 选故事来源：原创构思／贴上小说或导入 `.txt`／`.md`／逐集大纲（一行一集）。
3. 设定集数（0＝系统按原文长度和每集时长建议）、每集时长、更新节奏（可选）、分集方法。
4. 分集方法：按章节分集（本机识别「第X章」、「Chapter X」、数字标题）；按时长平均分集（每分钟约改编 350 字原文，在段落／句子边界切，不断句）；手动调整（分集表拖拉／调序／合并／拆分）。
5. 「系列圣经」写全剧梗概、世界观、时间线、伏笔清单（埋下／回收集数）；角色／场景／道具在资产库定一次，`@名称` 跨集引用锁定外貌、服装、声线；改角色时提示影响哪几集。
6. 分集表逐集改集名、梗概、开场钩子、结尾悬念、上集回顾、下集预告、制作状态；按「开这集制作」进入剧本→分镜→关键帧→样片→输出流程。
7. 逐集剧本：本机由该集原文拆场景骨架（免费），或用自己 AI Key／本地 Agent 改编（传送前预览，失败保留本机版）。
8. 系列仪表板看总集数、完成进度、总时长、连续性检查；批量导出全系列剧本包、分集表 CSV、系列 JSON（剔除 Key）、逐集提示词包；系列 JSON 可导入还原。

### 版权和私隐提醒
只改编你自己有权使用的作品（自己写、已授权或公版）。小说导入和分集全部在本机处理，不上传。不要将未授权小说上传去云端 AI；AI 改编优先用本地 Agent，传云端前会预览确认。发布前核查原作授权、供应商条款和平台政策，并按需要披露 AI 生成。集数建议按字数估算，本机拆场景只是骨架，连续性检查是规则提示，不代替人工审稿。

## English

### How to use
1. Tap “Multi-episode series” on the home page, or choose it in step 1 of the wizard.
2. Pick a source: original idea / paste or import a novel (`.txt` / `.md`) / episode outlines (one per line).
3. Set episode count (0 = suggested from source length and per-episode duration), per-episode duration, optional release cadence, and split method.
4. Split methods: by chapter (on-device detection of 第X章, “Chapter X”, numbered headings); even split by duration (about 350 source characters per minute, cut only at paragraph/sentence boundaries); or manual adjustment afterwards (drag / reorder / merge / split in the episode plan).
5. The Series Bible holds the logline, world, timeline and foreshadowing list (planted / payoff episode). Characters, scenes and props are defined once in the asset library and referenced with `@name` across episodes, locking appearance, outfit and voice; editing a character warns which episodes are affected.
6. Edit each episode's title, synopsis, hook, cliffhanger, recap, next-episode preview and status; “Produce this episode” enters the same script → storyboard → keyframes → animatic → export flow.
7. Per-episode script: free on-device scene skeleton from that episode's source text, or adapt with your own AI Key / local agent (preview before sending; on failure the on-device version is kept).
8. The series dashboard shows totals, progress, total runtime and continuity checks; batch-export the full script pack, episode CSV, series JSON (Keys removed) and per-episode prompt pack. Series JSON can be re-imported.

### Copyright & privacy
Only adapt work you have rights to use (your own, licensed, or public domain). Novel import and splitting happen entirely on your device. Do not upload unauthorised novels to cloud AI; prefer a local agent for AI adaptation, and preview exactly what would be sent before any cloud call. Before publishing, check the original work's licence, provider terms and platform policies, and disclose AI generation where required. Episode suggestions are character-count estimates, the on-device skeleton is not a full literary adaptation, and continuity checks are rule-based hints, not a substitute for human review.

---

## 劇本改寫中心（v1.2.0，單集同逐集共用）

製作間「改寫中心」頁：21 種模式——對白潤飾（廣東話口語／書面繁／普通話／英文）、縮短至目標時長、擴寫加戲、轉基調（搞笑／感人／懸疑／熱血／溫馨）、轉受眾（兒童簡化／青少年／長者大白話／SEN 低刺激）、加強開場鈎子、加強結尾懸念、加潛台詞、刪冗長旁白改畫面講故事、翻譯改寫、續寫下一場／下一集大綱。

- **鎖定**：保留劇情走向、角色名／性格、伏筆、經文／原句；逐段可勾「鎖定呢段」，改寫唔准郁，AI 改動會自動還原並提示；角色／伏筆消失會有檢查警告。
- **逐段對照 diff**：原文 vs 改寫版並排，逐段接受／拒絕／再改一次，唔係成篇一鍵覆蓋；改寫前自動備份，版本歷史可回復（回復前亦自動備份）。
- **本機規則改寫**（無 Key 都用到）：廣東話／書面／普通話詞表、縮句刪冗詞、時長估算（對白每秒約 4 字）刪減、基調／受眾提示模板；翻譯類誠實標示需要 AI，唔扮識譯。
- **AI 改寫**：用用戶自己免費 Key／本地 Agent（本地優先），傳送前預覽鎖定要求同原文，失敗保留原文。
- 改寫後即時重估時長／鏡數，套用後同步分鏡秒數同提示詞。
- **版權界線**：只改寫自己或有權使用嘅劇本；唔提供規避版權偵測、洗稿冒充原創功能。

Script Rewrite Centre (EN): 21 modes (dialogue polish in Cantonese/written/Mandarin/English, shorten to target duration, expand, tone and audience shifts, stronger hook/cliffhanger, subtext, visual storytelling, translation, continuation). Locks for plot, characters, foreshadowing and verbatim/scripture segments are enforced with warnings and auto-restore. Segment-by-segment diff with accept/reject/redo, auto-backup and version restore. On-device rule-based rewriting works without a Key; AI rewriting uses your own Key/local agent with preview. Only rewrite work you have rights to use — no plagiarism-detection evasion or spin-to-pass-as-original features.

剧本改写中心（简体）：21 种模式（对白润饰、缩短至目标时长、扩写、转基调、转受众、加强钩子／悬念、加潜台词、画面讲故事、翻译、续写）；锁定剧情／角色／伏笔／经文原句，逐段对照接受／拒绝／再改，改写前自动备份可回复；本机规则改写无 Key 可用，AI 改写用自己 Key／本地 Agent 并预览。只改写自己或有权使用的剧本，不提供规避版权检测或洗稿冒充原创功能。

---

## 一片多語輸出（v1.2.0）

製作間「多語輸出」頁：主語言劇本一份，衍生廣東話 yue-HK、普通話簡體 zh-CN、台灣繁體 zh-TW、英文 en（進階自訂語言代碼）。畫面／分鏡共用，每版獨立對白／旁白稿、字幕、封面標題、集名、發布文案。

- 本地化唔係直譯：本機詞表調整廣東話口語／台灣用語／簡體用語，AI 本地化用自己 Key／本地 Agent；逐句對照主版，未翻譯、字幕過長、朗讀過長會標記警告。
- 配音：每版按語言篩選瀏覽器本機 TTS 聲線逐句試聽；本機無聲線誠實標示要外接自己 Key／本地 TTS；對口型只做交接提示。
- 字幕：每版 SRT／VTT、雙語字幕（主＋副）、燒入字幕樣片按語言版渲染；時間軸逐版按旁白長度計算。
- 命名打包：`EP01_yue-HK.mp4`、`EP01_zh-CN-subtitles.srt`、`EP01_zh-TW-cover.png`、`EP01_en-publish.txt`；多集可全系列按語言批量匯出 ZIP＋MANIFEST。
- 語言 QC：逐版聽清語言、字幕同步、用字地區化打勾先標完成，唔信檔名標示。

Multi-language (EN): one master script derives yue-HK / zh-CN / zh-TW / en versions (custom codes in pro use), shared picture, independent dialogue/subtitles/cover/publish copy, localisation not literal translation, untranslated and length warnings, per-version SRT/VTT/bilingual/burned-in preview, EP01_<lang> naming, batch export, QC checklist gate.

一片多语（简体）：主语言一份衍生粤语／普通话简体／台湾繁体／英文版，画面共用、每版独立对白字幕封面文案，本地化不是直译，未翻译和过长句标记，逐版 SRT／VTT／双语／烧入字幕，EP01_语言 命名批量导出，QC 打勾才完成。

## 分鏡安排＋角色設計＋一致性守門（v1.2.0）

- **分鏡安排設計中心**：格仔圖板／列表／時間軸三檢視、拖拉調序、逐鏡景別＋機位角度＋焦段感＋構圖法則＋光線色調（color script 全集色彩節奏）＋運鏡速度曲線；連續性規則檢查（180 度軸線、視線、左右位置、道具狀態、服裝場景銜接）；節奏圖（時長／情緒曲線，標記太悶太急）；animatic 逐鏡計時微調；安排建議（建立鏡／反應鏡／插入特寫／轉場鏡）一鍵加入；匯出列印版 HTML（存 PDF）／CSV／圖板 PNG。
- **角色設計中心**：規格先確認後生成（年齡／身形／髮型髮色／瞳色／標誌特徵／服裝層次／配色板／剪影辨識度檢查）、三視 turnaround＋表情表＋姿勢表＋服裝變體提示詞包同參考圖槽、角色關係圖、聲線檔案（語速／口音／口頭禪）、逐鏡一致性清單、角色設計匯出包；兒童角色安全指引（年齡合適、唔性感化）。同系列聖經／資產庫打通，改設計提示影響集數。
- **一致性守門系統**：誠實唔承諾生成模型 100% 唔漂移，做到預防＋偵測＋重拍閉環。畫風聖經凍結（線條／上色／比例／光影／配色／負面提示詞／seed／模型版本，改動開新版本提示影響集數，每鏡自動注入）；角色身份錨點 3–5 個逐鏡自動帶入；轉模型警告＋對照測試鏡；黃金參考集（第一集代表鏡基準並排對照）；逐鏡漂移 QC 評分（臉型／髮型／服裝／配色／畫風／比例），低分自動入重拍佇列附修正提示詞；全系列一致性儀表板；生成策略（先關鍵幀、首尾幀、大特寫減少、拆鏡、同批生成、ComfyUI LoRA／IP-Adapter／ControlNet 引導）。

Storyboard/character/consistency (EN): three storyboard views, shot design fields, color script, rhythm chart, continuity rules, shot suggestions, print/CSV/board PNG export; character spec-first design with turnaround/expression/pose packs, silhouette check, relationships, voice profile, child-safety guidance; consistency guard with frozen style bible injected into every prompt, identity anchors, model-switch warning, golden reference set, per-shot drift QC, retake queue and dashboard — prevention, detection and retake loop, no promise of zero drift.

分镜／角色／一致性（简体）：三检视分镜、景别机位构图光线色彩节奏、连续性规则、节奏图、安排建议、列印／CSV／图板 PNG；角色规格先确认、turnaround／表情／姿势包、剪影检查、关系图、声线档案、儿童安全；一致性守门含画风冻结注入、身份锚点、转模型警告、黄金参考、逐镜 QC、重拍队列和仪表板，不承诺零漂移。

## ComfyUI 深度整合＋傻瓜模式＋開源資源（v1.2.0）

- **誠實架構**：網站唔可以內嵌 ComfyUI 本體；連接用戶自己部機嘅 ComfyUI 服務（localhost:8188 或同一 Wi-Fi 電腦），生成喺用戶部機做，唔上傳第三方。真連線未驗，要用戶部機實測。
- **傻瓜模式**：用戶只講要求（例如「呢鏡角色要同上一集一樣，行路動作」），系統自動揀工作流、填參數、按 VRAM 調解像度／步數／模型大小；一般模式唔顯示節點名同 CFG／sampler 術語，進階模式先顯示。預設配方卡：一鍵關鍵幀、角色一致生圖、指定動作姿勢、圖生影片、補幀超解像。
- **一鍵體檢**：偵測 ComfyUI 有冇開、GPU／VRAM、缺邊啲節點，逐項白話清單＋模型放邊個資料夾；一鍵安裝助手腳本（Windows .bat／macOS .command，內容公開可檢視，只下載官方 ComfyUI＋啟動參數，唔靜默執行）。誠實講：瀏覽器唔可以代用戶安裝軟件，呢步要用戶撳一次。
- **錯誤翻譯**：英文錯誤譯成廣東話白話＋修法（VRAM 不足→一鍵降尺寸重試；缺模型→下載清單；連唔到→檢查清單）。進度白話顯示：排隊中／生成中／完成。
- **工作流模板庫**：關鍵幀、IP-Adapter 角色一致、ControlNet 姿勢、LoRA 畫風、Wan 圖生影片、AnimateDiff、補幀、超解像、inpaint、去背；逐個標節點／模型／VRAM／授權，唔捆綁模型檔。部分模板係參數骨架，節點名視乎用戶版本同自訂節點包。
- **送出生成**：逐鏡自動填提示詞／錨點／種子／參考圖（上載到用戶自己 ComfyUI），入佇列、輪詢、取回入關鍵幀庫；批量逐集、QC 低分一鍵重拍；連唔到誠實報錯保留交接包。
- **安全**：只連用戶填嘅位址、唔上傳第三方、工作流 JSON 匯入前檢查可疑節點／外部連線、唔執行任意程式碼、唔好暴露互聯網。
- **冇 GPU 路線**：自動建議免費雲端 Key（Groq／Cloudflare／OpenRouter 免費層），唔卡死喺 ComfyUI。
- **開源資源中心**：引擎（ComfyUI／Wan／LTX-Video／CogVideoX／AnimateDiff／Open-Sora）、一致性（StoryDiffusion／InstantID／IP-Adapter／ControlNet）、低 VRAM（WanGP／WanVideoWrapper／LTXVideo）、工具（FFmpeg／Whisper／manga-image-translator／edge-tts）、授權警示（ToonCrafter 非商業、Hunyuan／FLUX dev 要查、AGPL 唔抄碼）。詳見 `docs/GITHUB_RESOURCES.md`。

ComfyUI easy mode (EN): tell it what you want in plain words; the system picks the workflow, fills parameters and sizes output to your VRAM. One-click health check, inspectable installer scripts (you press once — a browser cannot install software for you), plain-language error translation with fixes, preset recipe cards, and a free cloud-Key fallback if you have no GPU. Connects only to your own ComfyUI; real connection not yet verified on a user machine.

ComfyUI 傻瓜模式（简体）：用户只讲要求，系统自动选工作流、填参数、按 VRAM 调尺寸；一键体检、可检视的安装助手脚本（要用户自己按一次）、错误白话翻译加修法、预设配方卡、无 GPU 自动建议免费云端 Key。只连接用户自己的 ComfyUI，真连接未验。

## 零基礎優先（核心原則）

總之是一名不懂的人使用本系統：完全唔識嘅人係預設用戶。
- 一般模式零術語：API／節點／CFG／seed／LoRA 等改白話（AI 通行證／功能組件／畫面編號／畫風配方），進階模式先顯示術語；每個選擇有圖例＋一句「揀呢個會點」；唔識揀有「幫我揀推薦」大掣，系統自動決定並講理由。
- 一次一問引導、進度白話（第幾步共幾步）、每步範例一撳套用（範例故事／角色／小說章節）、語音輸入講故事、隨時返轉頭、刪除入回收站可還原。
- 首次開啟 60 秒互動示範：跟住撳三下出到樣片，唔係長篇說明；每個畫面有「唔明？」小幫手白話解釋＋朗讀。
- 錯誤永遠講人話＋俾下一步，唔彈英文錯誤碼；花錢步驟大字警告。
- Higgsfield 借鑑：32 個運鏡預設卡、機身質感預設、角色身份卡；唔學積分過期。
- 驗收：零基礎走查清單（開站→樣片唔使睇說明、唔使識術語），見 core `NOVICE_CHECKLIST`。

Novice-first (EN): a complete beginner is the default user — zero jargon in simple mode, "choose for me" recommendations with reasons, one question at a time with examples and voice input, 60-second three-tap demo, "I don't understand" helper with read-aloud, plain-language errors with next steps, big spend warnings, recycle bin, 32 camera preset cards and character identity cards.

## 逐步引導精靈＋主動問集數（v1.2.0）

- 全流程逐步精靈（唔係得問卷）：①講故事想法 ②揀時長格式風格 ③定角色 ④劇本 ⑤分鏡 ⑥關鍵幀 ⑦樣片 ⑧配音字幕 ⑨輸出；製作間頂部進度地圖顯示去到邊，每步大字講「而家做咩、點解要做、撳邊度」＋範例，完成檢查自動打勾，可跳過／返轉，卡住撳「跟住我做」去啱畫面，唔得空白畫面。
- 每步有範例示範、幫我揀推薦、唔明小幫手（白話＋朗讀）。
- 專項引導精靈：申請免費通行證、連接本地 Agent、連接 ComfyUI、小說分集、改寫劇本、多語輸出，逐步清單逐項打勾（記住進度），唔一頁塞晒。
- 新手任務清單：出樣片、定角色、匯出三個小任務，完成有鼓勵，唔排名唔扣分。
- 引導可隨時關閉／重開，記住去到邊步，中途離開返嚟接續（存裝置）。
- 主動問集數：先問單集定多集，多集再問「分多少集？」大卡選項（3 集短篇／6 集／12 集一季／24 集／自訂數字／唔知幫我建議），每卡講適合故事長度同製作量（總時長／總鏡數／大約幾耐）；有小說原文按字數＋每集時長俾建議連理由；集數之後隨時加減，系統自動重排分集表唔使重做（減集會先確認）。

Step-by-step guide (EN): nine-step production wizard with progress map, plain "what/why/where to press", examples, choose-for-me, help with read-aloud, auto checklists, special guides, novice missions, resumable and closable; the questionnaire actively asks episode count with estimate cards and a reasoned suggestion from source length, and episode count can change anytime with automatic re-planning.

## 平台決定畫面尺寸（v1.2.0）

問卷問「打算放邊個平台？」大卡多選，唔使用戶識比例術語：YouTube 長片 16:9 1920×1080；Shorts／Reels／TikTok 9:16 1080×1920 連上下安全區（避開平台按鈕字幕位）＋時長提示；小紅書 3:4 或 9:16；Bilibili 16:9；Facebook 4:5／1:1；WhatsApp 細檔；課室／教會投影 16:9 特大字幕；唔知幫我揀預設 9:16＋16:9 雙版。揀完自動定尺寸／安全區／字幕大小／封面尺寸／時長建議；多選自動生成多尺寸版本；分鏡格仔圖顯示平台安全區虛線框，構圖提示邊啲鏡要留安全邊距。

Platform sizing (EN): pick where it will be posted (multi-select cards) and size, safe areas, subtitle size, cover size and duration hints are set automatically; multiple platforms produce multiple size versions with safe-area overlays on the storyboard.

## 故事背景創意訪談（v1.2.0）

引導問卷主動問故事背景（一次一問、可跳過、有範例卡／幫我諗、語音輸入）：故事發生喺邊度／咩年代／咩世界（現代香港／古代／未來／奇幻／校園／職場／聖經時代等卡）、主角係邊個想要咩、遇到咩困難／對手、邊個幫佢、想觀眾睇完咩感受、結局方向（圓滿／反轉／開放／每集懸念）、主題訊息、禁忌唔想出現咩。答完整理故事背景卡，入系列聖經（世界觀），之後劇本／角色／場景自動沿用。用戶已有完整故事／小說唔使逐條答：貼入後自動抽取背景資料俾用戶確認，唔啱就改。

Story background interview (EN): one question at a time, skippable, with example cards, choose-for-me and voice input; answers become a background card in the Series Bible reused by script/characters/scenes; paste a full story/novel to auto-extract background for confirmation instead.
