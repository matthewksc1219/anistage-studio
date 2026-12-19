# AniStage Studio 逐幀工坊

A free public AI animation platform. No account needed; AI features use your own Agent API Key (BYOK — Keys stay on your device, no backend): a guided wizard first asks duration, format, style, audience, voice/subtitles and AI route, then walks you through script, asset library, storyboard, keyframes, a free on-device animatic, voice/subtitles and export.

[繁體中文](README.md) · [简体中文](README.zh-CN.md)

## Name candidates (working name)
- **Recommended: 逐幀工坊 AniStage Studio**; alternatives: FrameHeart Studio, ShotCraft HK. Trademark/domain/social handles not yet checked — check before public adoption.

## Features
One-question-at-a-time wizard → editable production-plan confirmation; asset library with `@name` references reused across the film; free preview before spending Key credits on HD; script import (txt/md/csv) with auto shot breakdown; on-device keyframes / AI images / per-shot retakes / A-B compare / review states; natural-language edits; export video, SRT, storyboard CSV, prompt handoff pack, project JSON (Keys stripped), PNG sequence ZIP, printable pitch deck; 5 AI Key slots by default, up to 10 (local → free cloud → paid), Keys stay on device; simple/pro modes; Traditional Chinese (HK, default) / Simplified / English; accessibility options; pure front-end PWA, zero CDN, works offline.

## Use & test
Open `index.html` directly. Tests: `node tests/run-tests.js`.

## Honest limits
External video platforms are supported via per-shot handoff packs, not claimed as connected APIs; on-device keyframes are illustration-style, not photo-grade AI images; prices/quotas per provider websites. See `docs/PRODUCT_COMPARISON.md`. Version v1.0.0 (2026-12-19)

Privacy / terms / content safety: see `docs/PRIVACY.md` and `docs/TERMS.md`. Planned URL: https://matthewksc1219.github.io/anistage-studio/ (verify after deployment). Version v1.1.0 (2026-12-19)
