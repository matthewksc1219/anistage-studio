# 開源資源中心（GitHub 適合用嘅資源）

原則：**連接用戶自己安裝，唔捆綁程式碼入我哋網站**，避 GPL／AGPL 傳染；借鑑模式唔抄碼。授權同 VRAM 以官方項目最新說明為準，商用前逐個查清。

## 引擎

| 資源 | 用途 | 授權 | VRAM | 難度 | 對應功能 | 官方連結 |
|---|---|---|---|---|---|---|
| ComfyUI | 節點式生圖／影片引擎，本平台傻瓜模式背後就係連佢 | GPL-3.0 | 6GB+（視乎模型） | 傻瓜（用本平台）／進階（自己砌節點） | ComfyUI 中心、關鍵幀、重拍 | https://github.com/comfyanonymous/ComfyUI |
| Wan2.1 / Wan2.2 | 圖生影片／文生影片，開源影片主力 | Apache-2.0 | 12GB+（量化版較低） | 進階 | 圖生影片、逐鏡交接包 | https://github.com/Wan-Video/Wan2.2 |
| LTX-Video | 快速影片生成，較輕量 | Apache-2.0 | 8GB+ | 進階 | 圖生影片後備路線 | https://github.com/Lightricks/LTX-Video |
| CogVideoX | 文生影片研究模型 | Apache-2.0 | 12GB+ | 進階 | 影片交接包 | https://github.com/THUDM/CogVideo |
| AnimateDiff | 令 SD 圖動起嚟、插幀動畫 | Apache-2.0 | 8GB+ | 進階 | 動畫插幀、補幀 | https://github.com/guoyww/AnimateDiff |
| Open-Sora | 開源文生影片訓練／推理 | Apache-2.0 | 24GB+（推理視乎版本） | 進階 | 影片路線參考 | https://github.com/hpcaitech/Open-Sora |

## 一致性

| 資源 | 用途 | 授權 | VRAM | 難度 | 對應功能 | 官方連結 |
|---|---|---|---|---|---|---|
| StoryDiffusion | 長序列角色一致，啱多集故事 | Apache-2.0 | 12GB+ | 進階 | 一致性守門、多集角色鎖定 | https://github.com/HVision-NKU/StoryDiffusion |
| InstantID | 一張相鎖臉，角色唔變樣 | Apache-2.0 | 8GB+ | 進階 | 角色錨點、黃金參考集 | https://github.com/InstantID/InstantID |
| IP-Adapter | 用參考圖鎖角色／畫風 | 以原項目為準 | 8GB+ | 傻瓜（經 ComfyUI 配方） | 角色一致生圖配方 | https://github.com/tencent-ailab/IP-Adapter |
| ControlNet | 姿勢／構圖控制（OpenPose 等） | Apache-2.0 | 8GB+ | 傻瓜（經 ComfyUI 配方） | 指定動作姿勢配方 | https://github.com/lllyasviel/ControlNet |

## 低 VRAM

| 資源 | 用途 | 授權 | VRAM | 難度 | 對應功能 | 官方連結 |
|---|---|---|---|---|---|---|
| WanGP | 低顯示記憶體跑 Wan 等影片模型 | 以原項目為準 | 約 6–8GB 可試（視乎量化） | 進階 | 冇大卡用戶影片路線 | https://github.com/deepbeepmeep/WanGP |
| ComfyUI-WanVideoWrapper | ComfyUI 入面跑 Wan，慳記憶體選項多 | Apache-2.0 | 約 8GB+（視乎量化） | 進階 | ComfyUI 圖生影片 | https://github.com/kijai/ComfyUI-WanVideoWrapper |
| ComfyUI-LTXVideo | ComfyUI 入面跑 LTX-Video | 以原項目為準 | 8GB+ | 進階 | ComfyUI 快速影片 | https://github.com/Lightricks/ComfyUI-LTXVideo |

## 工具

| 資源 | 用途 | 授權 | VRAM | 難度 | 對應功能 | 官方連結 |
|---|---|---|---|---|---|---|
| FFmpeg | 剪接、合成、轉格式、燒字幕 | LGPL／GPL（視乎編譯） | CPU 即可 | 傻瓜（交接指令）／進階 | 輸出、字幕燒入、合成 | https://ffmpeg.org |
| Whisper | 語音轉文字、字幕時間軸 | MIT | CPU 可行／GPU 更快 | 進階 | 多語字幕、配音 QC | https://github.com/openai/whisper |
| manga-image-translator | 漫畫翻譯同排版 | GPL-3.0 | 6GB+／CPU 慢 | 進階 | 漫畫版多語輸出參考 | https://github.com/zyddnys/manga-image-translator |
| edge-tts | 免費 TTS 聲線交接 | 以原項目為準（查） | CPU 即可 | 進階 | 多語配音交接 | https://github.com/rany2/edge-tts |

| MoneyPrinterTurbo | 一鍵短片流水線模式參考（主題→劇本→素材→配音→字幕） | MIT | — | 入門 | 一鍵成片（借鑑模式唔抄碼） | https://github.com/harry0703/MoneyPrinterTurbo |

## 授權警示

| 資源 | 用途 | 授權 | VRAM | 難度 | 對應功能 | 官方連結 |
|---|---|---|---|---|---|---|
| ToonCrafter | 插幀動畫效果好，但 checkpoint 非商業 | ⚠️ checkpoint 非商業 | 12GB+ | 進階 | 只作研究參考 | https://github.com/Doubiiu/ToonCrafter |
| HunyuanVideo | 騰訊影片模型，效果強 | ⚠️ 授權條款要查 | 24GB+ | 進階 | 只作參考 | https://github.com/Tencent/HunyuanVideo |
| FLUX.1 dev | 生圖質素高 | ⚠️ dev 版非商業授權要查 | 12GB+（量化較低） | 進階 | 生圖參考 | https://github.com/black-forest-labs/flux |
| MoneyPrinterTurboEasy | 免安裝／預設／黃金鏈路模式參考 | ⚠️ 無明確授權、exe 派發、共用內置 Key、廣告圖 | — | — | 只借鑑模式，唔抄碼唔下載唔叫用戶下載 | https://github.com/yl365/MoneyPrinterTurboEasy |
| AGPL 項目（一般原則） | 網絡服務都要開源嘅強 copyleft | ⚠️ AGPL | — | — | 全站原則 | https://www.gnu.org/licenses/agpl-3.0.html |

## 整合方式

- 引擎／一致性／低 VRAM：用戶自己安裝（多數經 ComfyUI），本平台傻瓜模式連接佢嘅服務或匯出交接包／工作流 JSON。
- 工具：FFmpeg／Whisper 等用戶自己安裝，本平台俾指令同交接檔。
- 警示類：ToonCrafter checkpoint 非商業、Hunyuan 授權要查、FLUX dev 非商業要查、AGPL 唔抄碼入站。

EN: connect the user's own installation; never bundle code into this site (avoid GPL/AGPL contagion); borrow patterns, not code. Check licences before commercial use.

简体：连接用户自己安装，不捆绑代码入网站，避 GPL／AGPL 传染；借鉴模式不抄码。商用前逐个查授权。
