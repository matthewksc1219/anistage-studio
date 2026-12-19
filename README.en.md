# AniStage Studio 逐幀工坊

A free public AI animation platform. No account needed; AI features use your own Agent API Key (BYOK — Keys stay on your device, no backend): a guided wizard first asks duration, format, style, audience, voice/subtitles and AI route, then walks you through script, asset library, storyboard, keyframes, a free on-device animatic, voice/subtitles and export.

[繁體中文](README.md) · [简体中文](README.zh-CN.md)

## Name candidates (working name)
- **One-Click Video (v2.5.0)**: topic → script → keyword material matching → voice → subtitles → music → local preview, plain-language step progress, every step editable; batch variants + task history, subtitle style library with word highlight, TTS `[pause]` tags, one-tap parameter presets, golden copy-chain template, settings import/export (keys stripped) and API/CLI handoff pack. Patterns inspired by MoneyPrinterTurbo (MIT), no code copied; no shared keys, no unknown exe downloads. See `docs/ONE_CLICK.md`.
- **Recommended: 逐幀工坊 AniStage Studio**; alternatives: FrameHeart Studio, ShotCraft HK. Trademark/domain/social handles not yet checked — check before public adoption.

## Features
One-question-at-a-time wizard → editable production-plan confirmation; asset library with `@name` references reused across the film; free preview before spending Key credits on HD; script import (txt/md/csv) with auto shot breakdown; on-device keyframes / AI images / per-shot retakes / A-B compare / review states; natural-language edits; export video, SRT, storyboard CSV, prompt handoff pack, project JSON (Keys stripped), PNG sequence ZIP, printable pitch deck; 5 AI Key slots by default, up to 10 (local → free cloud → paid), Keys stay on device; simple/pro modes; Traditional Chinese (HK, default) / Simplified / English; accessibility options; pure front-end PWA, zero CDN, works offline.

- **專業時間軸（v2.4.0）**：特效預覽、關鍵幀曲線、多軌、本地 AI 模型引導、Agent 匯出、4K 分級。詳見 `docs/TIMELINE_PRO.md`。
- **iPad 優化（v2.3.1）**：直橫雙欄、Split View、Apple Pencil、安全區、鍵盤快捷鍵、PWA 引導。詳見 `docs/IPAD.md`。
- **Key 槽位擴充（v2.3.0）**：預設 5、最多 20，按用途分組後備自動切換，免費優先路由。詳見 `docs/KEY_SLOTS.md`。
- **質素批次（v2.2.1）**：停加功能，真 Key／真機驗收清單、版面三尺寸走查、無障礙同效能。詳見 `docs/QUALITY_CHECKLIST.md`。
- **素材庫中心（v2.2.0）**：音效音樂影片圖片疊加來源清單、自己素材庫、授權清單。詳見 `docs/MATERIALS.md`。
- **趣味模式（v2.1.0）**：長片精華輕量、兒童創作、寵物配音。詳見 `docs/FUN_MODES.md`。
- **生活範本（v2.0.0）**：婚禮壽宴畢業、旅遊、招聘宣傳、字幕翻譯配音、舊相修復引導。詳見 `docs/LIFE_TEMPLATES.md`。
- **發佈工具（v1.9.0）**：追更包、內容安全檢查、數據動畫、虛擬主播、雲端備份引導。詳見 `docs/PUBLISH_TOOLS.md`。
- **聲音範本（v1.8.0）**：音效庫、多人配音、口述影像、標題標籤、範本庫。詳見 `docs/AUDIO_TEMPLATES.md`。
- **故事模式（v1.7.0）**：文件變動畫、繪本朗讀、聖經故事、互動分支、回憶相簿。詳見 `docs/STORY_MODES.md`。
- **特效工具（v1.6.0）**：塗鴉變動畫、綠幕去背、超解像補幀交接、批量佇列、發佈提醒。詳見 `docs/FX_TOOLS.md`。
- **剪輯分享（v1.5.0）**：時間軸剪輯、封面 A/B/C、教學白板、產品廣告、協作分享。詳見 `docs/EDIT_SHARE.md`。
- **創作工具（v1.4.0）**：相片變動畫、自己錄旁白、生日節日賀卡、漫畫模式、影片 API 直連（fal/Replicate 自己 Key）。詳見 `docs/CREATE_TOOLS.md`。
- **Music MV mode (v1.3.0)**: upload your own music (mp3/wav/m4a, processed on-device, never uploaded) → lyrics or instrumental → story background / character identity card / style / platform size → on-device BPM and section-energy estimate (honestly labelled) → auto storyboard by intro/verse/chorus/bridge/outro on the beat, lyric subtitles line by line with adjustable timing → preview and export MV with music (format per browser support). Copyright warning: only music you own or have licensed; no song downloading or vocal-removal piracy. Free licensed music sources listed. See `docs/MUSIC_MV.md`.
## Use & test
Open `index.html` directly. Tests: `node tests/run-tests.js`.

## Honest limits
External video platforms are supported via per-shot handoff packs, not claimed as connected APIs; on-device keyframes are illustration-style, not photo-grade AI images; prices/quotas per provider websites. See `docs/PRODUCT_COMPARISON.md`.

Privacy / terms / content safety: see `docs/PRIVACY.md` and `docs/TERMS.md`. Planned URL: https://matthewksc1219.github.io/anistage-studio/ (verify after deployment).

- **Multi-episode series / novel adaptation (v1.2.0)**: single vs series choice; paste or import a novel (.txt/.md) with on-device chapter detection, split by chapter or evenly by duration (never mid-sentence), manual merge/split/reorder; Series Bible, episode plan, per-episode script skeleton or adaptation with your own Key / local agent, continuity checks, batch exports. Only adapt work you have rights to use — see `docs/SERIES_MODE.md`.
- **Script Rewrite Centre (v1.2.0)**: 21 modes, locks for plot/characters/foreshadowing/verbatim lines, segment-by-segment diff with accept/reject/redo, version backup & restore, on-device rule rewriting plus AI rewriting with your own Key/local agent, duration/shot re-estimation. Only rewrite work you have rights to use.
- **Multi-language + storyboard/character design + consistency guard (v1.2.0)**: yue-HK/zh-CN/zh-TW/en versions with language QC; storyboard views, color script, rhythm chart, continuity rules; character spec, turnaround/expression packs, silhouette check; frozen style bible injection, identity anchors, golden references, drift QC retake queue. See `docs/SERIES_MODE.md`.

Version v1.2.0 (2026-12-19)
- **ComfyUI easy mode + open-source resource centre (v1.2.0)**: describe what you want and the system picks the workflow, fills parameters and sizes to your VRAM; preset recipe cards, one-click health check, inspectable installer scripts, plain-language error fixes, free cloud-Key fallback without a GPU; resources listed with use/licence/VRAM/difficulty, connecting your own installation without bundling code. See `docs/GITHUB_RESOURCES.md`.
- **Step-by-step guide + episode-count question (v1.2.0)**: nine-step wizard with progress map, special guides, novice missions, resumable guidance; series mode actively asks how many episodes with estimate cards and reasoned suggestions, resizable anytime.
- **Platform sizing (v1.2.0)**: pick posting platforms (multi-select) to auto-set size/safe areas/subtitles/cover/duration with multi-size versions and storyboard safe-area overlays; 52 stackable camera presets, slot input, template remake, cost on the generate button.
- **Novice-first (core principle)**: a complete beginner is the default user — zero jargon in simple mode, choose-for-me recommendations, 60-second three-tap demo, plain-language help and errors, recycle bin, 32 camera presets, film-body looks and character identity cards.
