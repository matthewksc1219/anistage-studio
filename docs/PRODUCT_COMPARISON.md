# 產品比較 — 逐幀工坊 AniStage Studio

日期：2026-12-19。價格／額度以各官網為準，本文不抄不可靠數字。借鑑模式，不抄襲介面、素材或文案；開源項目留意授權。

## 定位一句
公開免費平台（無需帳號）：廣東話引導問卷先問清時長／格式／風格，資產庫鎖定角色，先免費本機樣片確認、後用用戶自己 Agent Key（全 BYOK，最多 10 槽）或本地 Agent 出高清，無積分無平台鎖定，預算守門，照顧兒童陪同／長者／SEN 易讀；免費版廣告示範位，敏感模式自動隱藏。

## 商業生成平台
| 產品 | 強項（借鑑模式） | 缺口 | 我哋點做 |
|---|---|---|---|
| Runway | 全工作室、角色參考、運鏡控制 | 按秒點數貴、新手門檻 | 逐鏡交接包＋運鏡選項，樣片先行慳額度 |
| Kling | 角色動作穩、原生對白性價比、Element Library | 平台鎖定、廣東話弱 | 資產庫 @引用、對口型標記交接 |
| Pika | 快速社交特效、多鏡頭 | 長故事一致性弱 | 社交模板＋分鏡管理 |
| Luma | 自然運動、Master Reference | 同上 | 參考圖鎖定說明 |
| Google Veo | 原生聲音對白 | 地區／價格 | 對白語言先問清，交接標記 |
| Frameloop | 長故事同角色 | 生態較新 | 劇本→分鏡長流程 |
| 即夢AI（剪映團隊） | 智能畫布（多圖融合／分圖層／擴圖／局部重繪）、故事創作（分鏡／鏡頭管理／時間軌／一鍵導出）、首尾幀、對口型、運鏡／速度控制；短劇工作室：劇本→角色/場景資產庫定一次全劇復用→分鏡綁定資產→先低畫質樣片確認先花積分出高清→多軌後期／局部重拍 | 需登入功能未驗；積分制成本不透明；廣東話／香港用字弱 | 資產庫、製作計劃確認、先樣片後成片、局部重拍、首尾幀／運鏡速度／對口型交接全部真加入；成本明示邊步開始花錢 |
| Pavo AI（公開介面唯讀核實 2026-12-19 21:40–21:47 HKT，未登入） | 實際見到：左側圖示欄 Inspiration/Skill/Short Drama/Canvas/Project/Assets/3D-BOX/Pavo CLI/Mobile/Settings；中央 prompt-first 輸入框＋模式切換 Agent/Short Drama/Image/Video Generation＋Upload reference/Model/Skill；影片 Duration 滑桿 4–12 秒、比例 Auto/9:16/3:4/1:1/4:3/16:9/21:9、只見 720P；短劇頁 Generate Script with AI＋Style Library 視覺卡＋比例＋集數（5 集標 Free）；Skills 市集分類卡；Model 面板 Auto＋Images/Videos/Audio/Inference 分頁；Infinite Canvas 入口 | 未見／未驗：登入後工作區、角色一致性實際效果、分鏡編輯器、配音字幕流程、Canvas 節點編輯、付費價格（登入前無定價頁）。反面缺口：未登入閃現跳登入、純圖示導覽難發現、登入前推廣窗、模型停用無說明、中英混雜、時長上限 12 秒 | 公開版對應：prompt-first 大輸入框＋模式切換、Skills 改用戶「製作配方」卡、Style Library 視覺卡、Model Auto（自動揀用戶邊個 Key）＋進階手動、成本喺選擇當下標示、導覽圖示加文字、無推廣彈窗、時長唔限 12 秒 |

來源：https://frameloop.ai/blog/best-ai-animation-tools 、http://goodlisticle.com/blog/ai-video-animation-tools 、https://jimeng.jianying.com/ai-tool/home/ 、https://baike.baidu.com/item/%E5%8D%B3%E6%A2%A6AI/64609531 、https://www.cnblogs.com/ji-yi-ke/p/23849655 （推廣文，講法保守核實，不當官方承諾）、https://aibookmarks.net/tools/pavo 、https://app.pavo-ai.work

## 第一梯隊（最值得參考）
| 產品 | 借鑑咩 | 唔借鑑／我哋做法 |
|---|---|---|
| LTX Studio | 劇本拆場景／鏡頭、角色物件地點抽做可重用 Elements、逐鏡 retake、pitch deck | 已做：資產庫、局部重拍、製作簡報匯出（可列印 HTML） |
| Katalist | 貼劇本／匯入 CSV·Word·PPT 自動拆鏡識別角色場景、animatic | 已做：txt/md/csv 貼上匯入自動拆鏡識別角色場景（Word/PPT 未支援，列 roadmap） |
| Boords | 逐格評語、版本、審批 sign-off、animatic、匯出 PDF／試算表／剪接時間軸 | 無後端：改為用戶自己逐鏡 QC 檢查清單（待檢／通過／要改＋備註＋版本）＋評審包匯出匯入；唔假裝有多人即時審批連結 |
| Flora／Krea Nodes／Figma Weave | 節點畫布分支、A/B 版本、可重用流程模板、批量運行 | 已做：流程節點圖、逐鏡 A/B 比較、流程模板保存、進階批量提示（逐張確認防燒額度） |
| 逐鏡模型路由（Kling 大動作／Vidu 多主體首尾幀／PixVerse 快速社交／海螺表情產品／萬相 Wan 本地長片段） | 按鏡頭特性揀模型 | 已做：逐鏡推薦平台＋理由＋交接提示詞，不綁死單一模型，商用授權／水印警示 |

來源：https://diyai.io/ai-tools/video-generation/ai-storyboard-generator/ 、https://boords.com/about 、https://www.krea.ai/blog/top-node-based-ai-workflow-apps 、https://yiha.ai/blogs/best-chinese-ai-video-generator-in-2026-kling-3-0-pixverse-v5-6-hailuo-2-3-and-v

## 第二梯隊（借鑑局部）
| 產品 | 借鑑咩 | 我哋做法 |
|---|---|---|
| Animaker／Vyond | 模板角色、場景模板、白板講解、培訓新手流程 | 原創模板庫（兒童故事／教學／產品／教會青年）＋預設動作標籤（行路／揮手／講嘢）；不抄模板素材 |
| Toon Boom Harmony／Cartoon Animator／Adobe Character Animator | rig、嘴形 lip-sync、表情表、webcam puppet | v1：嘴形表（A/E/I/O/U/閉口）＋表情標籤＋分層交接說明；webcam puppet 列 roadmap |
| OpenToonz／Synfig／Pencil2D／Krita／FlipaClip | 手繪逐幀、onion skin、xsheet、PNG 序列 | v1：PNG 序列 ZIP 匯出接力；簡易手繪塗鴉層列 roadmap |
| InVideo Agent | 項目記憶（角色服裝地點自動復用） | 資產庫已覆蓋 |

來源：https://www.solutionhow.com/en-us/technology/free-2d-animation-software-for-beginners/

## 開源／GitHub
| 項目 | 用途 | 授權／警示 |
|---|---|---|
| ComfyUI | 節點流程本地生成 | GPL-3.0 |
| AnimateDiff／ComfyUI-AnimateDiff-Evolved | 動畫插幀 | Apache-2.0 |
| ToonCrafter | 兩幀卡通插幀 | 程式碼 Apache-2.0，公開 checkpoint 有非商業限制，商用前查清 |
| Wan（通義萬相） | 本地圖生影片／首尾幀 | Apache-2.0，硬件要求高 |

來源：https://github.com/Kosinkadink/ComfyUI-AnimateDiff-Evolved 、https://toprepo.dev/en/repo/Doubiiu/ToonCrafter 、https://www.jrdevhub.com/2026/11/12-open-source-ai-tools-for-video-voice.html

## 不照抄
社區作品流（版權／兒童安全風險）、積分黑箱不知每鏡幾錢、單一模型鎖定、把桌面專業軟件複雜度塞入一般模式、免費版水印先講商用限制。

## 共通缺口與我哋強項
角色跨鏡漂移→資產庫鎖定＋@引用；按秒點數貴→先免費樣片；廣東話弱→廣東話預設＋香港用字；新手不知揀時長格式風格→引導問卷一次一問；平台鎖定→BYOK＋本地＋交接包。

## Roadmap（未做到，不扮做到）
Word/PPT 劇本匯入、webcam puppet、手繪塗鴉層＋onion skin、多人即時審批（需後端，另行批准）、fal/Replicate 直連影片 adapter（實驗性，需真 Key 驗證）、專業 TTS 直連。

---

## 2026-12 平台比對更新（v1.2.0）

價格／額度／功能以各官網為準，本文唔抄不可靠數字；借鑑模式，唔抄襲介面、素材或文案。

| 平台類別 | 代表 | 強項 | 缺口／我哋唔跟 |
|---|---|---|---|
| 影片生成旗艦 | Runway、Google Veo、Kling、即夢 Seedance、海螺 Hailuo、Vidu、PixVerse、Luma、Pika | 畫質、運鏡、原生聲音／對口型、多參考一致性、首尾幀 | 積分黑箱、平台鎖定、廣東話／香港用字弱、長故事／多集管理弱、新手唔知每鏡幾錢 |
| 數字人／口播 | HeyGen 類 | 真人感口播、多語言配音、模板快 | 動畫故事弱、肖像授權風險、訂閱貴 |
| 剪輯一站式 | CapCut／剪映、Descript 類 | 時間軸剪輯、字幕、模板、發布快 | 劇本／分鏡／角色一致性唔係核心；雲端素材私隱 |
| 語音 | ElevenLabs 類 | 聲線質素、情緒、克隆（需授權） | 廣東話聲線選擇、費用、克隆授權同冒充風險 |
| 劇本／分鏡專業 | LTX Studio、Katalist、Boords、Flora／Krea Nodes | 拆鏡、Elements、審批、節點分支 | 英文為主、付費、本地／BYOK 彈性低 |

### 我哋強項（v1.2.0）
- **BYOK＋本地**：用戶自己 Agent Key（預設 5 槽最多 10）或本地 Agent（Ollama／LM Studio／ComfyUI 等），Key 只存裝置、無後端、無積分黑箱、唔綁單一模型，逐鏡模型路由交接。
- **免費引導**：免費唔綁卡 Key 引導（Groq／Cloudflare／OpenRouter）、先免費本機樣片後出高清、成本估算器（免費路線顯示 0，付費按用戶自填單價區間，唔填假價）。
- **多集小說**：小說匯入本機分集、系列聖經、伏筆追蹤、分集表、逐集製作、連續性檢查。
- **改寫中心**：21 種模式、鎖定劇情／角色／伏筆／經文原句、逐段 diff 接受拒絕、版本回復。
- **一片多語**：廣東話／普通話簡體／台灣繁體／英文版獨立對白字幕封面文案、本地化唔直譯、逐版時間軸、語言 QC 打勾。
- **共融**：一般／進階雙模式、三語、兒童陪同、長者大字、SEN 低刺激、教會模式永不賣廣告。
- **分鏡／角色設計**：分鏡安排中心（景別機位構圖光線節奏連續性）＋角色設計中心（規格、turnaround／表情表提示詞、剪影辨識、一致性清單），同系列聖經／資產庫打通。

### 缺口排優先次序（roadmap，唔扮做到）
1. 影片 API 直連（fal／Replicate 等 BYOK，需真 Key 驗證、CORS 同費用守門）
2. 時間軸剪輯（修剪／分割／轉場／變速）
3. 延長鏡頭／局部重繪交接、運鏡路徑視覺編輯
4. 參考聲線同聲線一致（授權聲線檔案、逐集聲線鎖定）
5. 逐字卡拉 OK 字幕、音樂音效授權庫清單
6. 封面 A/B、批量佇列（逐張確認防燒額度）
7. 超解像／補幀交接、綠幕透明輸出
8. 角色表情表／turnaround 本機生成引導深化（而家係提示詞包＋參考圖槽）
9. Word／PPT 劇本匯入、webcam puppet、手繪塗鴉層＋onion skin
10. 多人即時審批（需後端，另行批准）

### v1.2.0 quick wins（已做）
逐鏡參考包匯出（多角度／服裝／場景／道具清單＋每模型參數建議）、成本估算器（逐鏡按模型／時長／解像度估區間，免費 0）、發布包（逐平台標題／描述／標籤／封面尺寸／字幕檔對應，唔自動上載）。

### Higgsfield 借鑑（v1.2.0 已做）
借鑑模式唔抄系統：運鏡預設卡庫 32 個（推軌／環繞／急推／FPV／子彈時間／升降／手持紀錄片等，圖示＋白話名＋「揀呢個會點」適用場景，逐鏡一撳套用自動寫提示詞）、機身質感預設（現代／35mm 菲林／8mm／DV）、角色身份卡（多角度參考整理成身份包逐鏡自動帶入，借鑑 Soul ID 概念）。**唔學積分過期模式**：本平台 BYOK＋本地，無積分、無過期。

### Higgsfield 公開頁唯讀核實（2026-12-19，登入後功能未驗）
借鑑要點（已入 v1.2.0）：運鏡預設 50+ 可疊加按次序執行（佢用 hashtag 式，我哋用白話卡，52 個預設最多疊 4 個）、槽位式輸入（角色／場景／道具／動作分格代替長 prompt）、範本重製（睇範例一撳換角色場景重製）、成本貼住生成按鈕顯示（本機免費／免費額度／付費警告）、角色資產化多處重用（身份卡＋資產庫 @引用）。避免：模型動物園命名混亂、無標籤預設格、折扣橫額、積分換算唔透明——我哋白話命名、每卡有標籤同「揀呢個會點」、無折扣橫額、BYOK 無積分。**登入後功能未驗**，只核實公開頁。

## Concat（jub0t/Concat，AGPL-3.0，開源 CapCut 替代）

借鑑模式唔抄碼（AGPL 唔入站）：特效／轉場卡即時預覽先揀、關鍵幀曲線編輯、本地 AI 字幕／去背／人聲分離模型下載一次離線用、多軌時間軸、MCP/Agent 可編輯項目格式、4K 無水印輸出分級。唔學：桌面專業複雜度塞入一般模式——我哋收喺進階分組摺疊。已落實 v2.4.0。

## MoneyPrinterTurbo（harry0703/MoneyPrinterTurbo，MIT）

值得參考，已落實 v2.5.0（借鑑模式唔抄碼）：一鍵流水線（主題→劇本→關鍵詞配素材→配音→字幕→配樂→成片）、批量變體＋任務歷史、字幕樣式庫（字體／描邊／逐字高亮）、TTS 停頓標籤 `[pause]`、逐段素材關鍵詞匹配（隨機／順序、片段時長速度轉場、裁切填滿／留邊）、設定匯入匯出、API／CLI 交接。唔學：通用短片模式照搬——我哋保留故事／角色一致性主線，素材授權逐項記錄，唔自動上載社交。

## MoneyPrinterTurboEasy（yl365，無明確授權）⚠️ 風險

只借鑑三點模式：免安裝即用、參數預設一鍵套用（語速／音色／尺寸／字幕）、文案黃金鏈路（吸引注意→建立信任→引導行動）作產品廣告範本。**唔抄碼、唔下載、唔叫用戶下載**：來源不明 exe 可能夾帶廣告／惡意程式；共用內置 Key 有限速、封號同安全風險，Key 唔屬於用戶隨時失效。我哋堅持開連結即用、用戶自己 Key 只存自己裝置。
