# INFRA-CF-04：正式站改為直接部署到 Cloudflare Pages

- 日期：2026-12-28。分支：`infra/pages-direct`，以 main `fcb5104b` 為基準。
- 狀態：**流程已改好，只在預覽環境驗證過；正式站還沒有切換。** repository 變數 `CLOUDFLARE_PAGES_PROJECT` 沒有設定時，`deploy.yml` 不部署任何東西。
- 前文：[INFRA_CF_01](INFRA_CF_01.md)（靜態輸出與部署流程）、[INFRA_CF_02](INFRA_CF_02.md)（分兩步部署）。vince115/logic-island#381 的評估文件把這件事稱為方案 B。
- 網址與 Pages 專案名稱（等於網址）不寫在這個公開的 repository。
- **使用者決定（2026-12-28）**：對外的正式網址是自訂網域；Pages 專案自己的網址（`<專案>.pages.dev`）的部署同樣重要，兩個都要正常。

## 1. 為什麼

Pages 專案原本只有一支轉接程式，每個請求都要執行它，計入整個帳號共用的每日 100,000 次免費額度，約 1,100–1,600 次頁面瀏覽。直接放靜態檔時，請求[免費且不限次數](https://developers.cloudflare.com/pages/functions/pricing/)。其他幾個網站也用同樣的方式部署。

## 2. 量測（`00c1c701`，520 課）

| 項目 | 數字 | [免費上限](https://developers.cloudflare.com/pages/platform/limits/) |
|---|---|---|
| 檔案數 | 3,504；兩步部署時 3,510 | 20,000 |
| 最大檔案 | 3.31 MiB | 25 MiB |
| 總大小 | 約 610 MB | 文件沒有列總量 |
| `_headers`／`_redirects` | 3 條／2 條 | 100／2,100 |
| 上傳 | 第一次 3,502 檔 32 秒；內容都上傳過時不到 1 秒 | – |

## 3. Pages 與 Workers 的差別

都在預覽環境實測（2026-12-28，節點都是 TPE）。頁面、308 轉址（含查詢字串）、`.html` 與結尾斜線的轉址、404、標頭、GLB 都符合預期。

| 項目 | Workers | Pages | 處理 |
|---|---|---|---|
| 404 的快取標頭 | 套用 `_headers` 的規則 | 一律 `no-store` | 更安全。`smoke.mjs` 兩種都接受 |
| 自訂網域上 JS、CSS 的快取 | `max-age=0` | **網域的 Browser Cache TTL 會改成 4 小時**（`max-age=14400`）。在另一個已接上 Pages 的網站看到，本站切換後才會發生 | 對雜湊檔無害，內容不會變；404 不受影響。`smoke.mjs` 只對存在的 JS、CSS 接受 |
| 舊部署 | 沒有公開網址 | **每次部署都有自己的公開網址**，保留 30 天；最近 100 次一直保留 | 立即移除內容時要另外刪除，見第 6 節 |
| 被取代的檔案 | 立即 404 | 先前快取過的可能還讀得到，官方文件說[最長一週](https://developers.cloudflare.com/pages/configuration/serving-pages/#asset-retention) | 同上 |
| 回滾 | `wrangler rollback` | 後台或 API，只能用在正式環境的部署 | 第 5 節 |
| 測試站 | 另一個 Worker | 同一個專案的 `staging` 分支 | 隔離比較弱：workflow 只有跟隨 main 的執行會用 `main` 分支，測試會檢查 |

Pages 只要看到 `_worker.js`、`_routes.json` 或 `functions/` 就會執行程式並開始計次，所以 `site:finish` 遇到就拒絕。

## 4. 分兩步部署仍然需要

在 `staging` 分支用 `af0e4ecc` 與 `00c1c701` 的建置量測，兩版各有 6 個自己的檔案。每次造訪都是新連線。

| 部署 | 結果 |
|---|---|
| 一步（舊 → 新） | 切換後，舊版的 6 個檔案有 5 個是 404；剩下 1 個之前剛被讀過，還在快取裡。**開著舊頁面的訪客會缺檔** |
| 第一步（舊頁面＋兩版檔案） | 74 次造訪，沒有看到新舊來回，也沒有缺檔 |
| 第二步，用 workflow 的腳本 | 等待 122 秒、缺檔 0 次；之後 48 次造訪、缺檔 0，版本最後一次變換在第 7 秒；smoke 通過 |
| 再來回切換 4 次 | 有 2 次切換時新舊來回，約 1–4 秒。整段 461 次造訪，兩版的檔案都讀得到 |

所以照用 INFRA_CF_02 的兩步，等待 120 秒與造訪 90 秒也不改。Pages 看到的交替比 Workers 短（Workers 最久 37 秒），但只在一個地點、一天之內量過，不足以縮短等待。

**沒有驗證**：正式環境的切換、GitHub Actions 裡的執行（要先有 Token 權限）、其他地區的節點、自訂網域接到 Pages 之後的行為。

## 兩個網址

兩個網址來自同一次部署，內容一定相同。canonical、sitemap 與 robots.txt 在兩邊都指向自訂網域（`PRODUCTION_ORIGIN`），搜尋引擎因此只收錄一個。專案自己的網址不轉址，自訂網域出問題時仍然打得開。正式部署後，workflow 對兩個網址各跑一次 `smoke.mjs`；第二次用 `--official` 指定頁面應該指向的正式網址。學習進度存在瀏覽器裡，兩個網址各自獨立，所以對外只給自訂網域。

## 5. 切換步驟

每一步都要使用者核准。1–5 不影響訪客。

1. ~~先合併 vince115/logic-island#382~~：2026-12-31 已合併並上線（`53cb79e8`），canonical、sitemap 與 robots.txt 都已指向正式網址。切換後 Worker 停在當時的最後一版。
2. 合併本分支。變數還沒設定，所以不部署。**從這時起到第 7 步完成，main 的變更不會上線。**
3. 使用者在 Cloudflare 讓部署 Token 多一項「Cloudflare Pages：編輯」，更新 GitHub 環境 `cloudflare-staging` 與 `cloudflare-production` 的 `CLOUDFLARE_API_TOKEN`。這項權限涵蓋帳號內所有 Pages 專案，無法只限一個。
4. 設定變數 `CLOUDFLARE_PAGES_PROJECT`（專案名稱）；`STAGING_ORIGIN` 改為 `https://staging.<專案>.pages.dev`。設好專案名稱後，main 的下一次網站變更就會部署到 Pages，所以第 4–7 步要連續做完，期間不合併其他 PR。
5. 手動執行 `deploy` 的三種演練，都要通過。
6. 自訂網域從 Worker 移除，加到 Pages 專案。此時專案仍是轉接程式，內容不變，只換路徑；可能有短暫無法連線。確認 HTTPS、`/version.json` 與 smoke。
7. 重跑 main 最近一次 `trials-ci`，或合併下一個 PR，讓 workflow 把正式站部署到 Pages。執行摘要應該是「Two steps」，兩個網址的 smoke 都通過。
8. 確認不再執行程式：Pages 專案的 Functions 用量不再增加。之後轉接程式只存在舊部署裡。

第 6 步一定在第 7 步之前：workflow 檢查的是 `PRODUCTION_ORIGIN`，網域還在 Worker 時，等待步驟找不到新檔案，會停下來。

## 6. 復原

| 情況 | 做法 | 結果 |
|---|---|---|
| 新內容有問題 | Pages 專案 → Deployments → 執行摘要寫的那個部署 → Rollback to this deployment；再用 revert PR 修正 main | 回到舊頁面，兩版檔案都在 |
| 直接部署有問題（剛切換後） | 同樣的操作，選切換前最後一個部署，也就是轉接程式 | 內容又來自 Worker。每日上限也會回來，只能暫用 |
| Pages 或網域有問題 | 自訂網域從 Pages 移除，接回 Worker `logic-island` | 回到切換前的狀態，內容是 Worker 的最後一版 |
| 流程有問題 | 清空 `CLOUDFLARE_PAGES_PROJECT`，部署立即停止；要回到舊流程就 revert 本分支的合併 | 線上版本不變 |

Worker `logic-island` 與 `wrangler.jsonc` 都保留，舊網址照常可用：學習進度存在瀏覽器裡，不會跨網址。

**立即移除內容**：[TAKEN_DOWN.md](../../scripts/deploy/TAKEN_DOWN.md) 加一列之外，部署後還要刪除專案裡含有該內容的舊部署（`wrangler pages deployment delete <id> --project-name <專案>`），否則它們自己的網址仍然打得開；停在舊版的 Worker 也要處理。快取裡的檔案可能再留一段時間。

## 7. 需要使用者決定

1. ~~正式網址~~：已決定用自訂網域，變數 `PRODUCTION_ORIGIN` 已是這個值，不用改。
2. Worker 的舊網址停在最後一版（建議），或另外維持更新。
3. vince115/logic-island#381：切換後轉接程式就用不到了。建議關閉，或只留下評估文件。
