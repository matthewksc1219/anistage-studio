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
