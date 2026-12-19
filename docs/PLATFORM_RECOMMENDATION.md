# 平台建議 — 逐幀工坊 AniStage Studio

日期：2026-12-19（v1.1.0 公開版）。

## 定案
- 公開平台：GitHub **公開倉庫** `matthewksc1219/anistage-studio` + GitHub Pages。
- 預定網址：https://matthewksc1219.github.io/anistage-studio/ （部署後實測為準，唔好未實測就當已上線）。
- 只上 GitHub，唔放 Cloudflare（平台定案：只有港里知放 Cloudflare）。
- 本項目以 MIT License 開源，見 LICENSE：免費、任何人可用。

## 點解揀 GitHub Pages
| 平台 | 受眾 | 費用 | 審核 | 地區 | 變現 | 私隱 |
|---|---|---|---|---|---|---|
| GitHub Pages | 公開用戶 | 免費 | 無 | 全球 | 廣告需另接審核 | 純靜態、無後端、Key 只存用戶裝置 |
| Cloudflare Pages | 一般用戶、速度佳 | 免費層 | 無 | 全球 | 同上 | 同上（但違反現行定案，需例外批准） |
| 應用商店（Capacitor 打包） | 手機用戶 | 開發者年費 | 有審核 | 各區 | 內購／訂閱 | 需私隱標籤 |

建議：先 GitHub Pages 公開版驗證真用戶同真 Key，商店版等 PWA 驗證後再考慮。名稱商標／域名／社交未查，正式推廣前要查。
