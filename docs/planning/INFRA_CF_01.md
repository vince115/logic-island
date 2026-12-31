# INFRA-CF-01：把部署移到 Cloudflare

- 日期：2026-12-12。分支：`infra/cloudflare-migration`，以 main `1ecb2b2d`（396 課）為基準。負責：Coordinator。
- 狀態：使用者 2026-12-12 批准採用 Workers Static Assets；#216 已合併（`1ab7df2d`）。正式站 2026-12-14 上線（`98f9041c`），網址不公開（repository 變數 `PRODUCTION_ORIGIN`）。沒有修改 DNS、沒有刪除 Vercel 專案、沒有開通付費服務。
- 測試站：網址在 repository 變數 `STAGING_ORIGIN`（回應帶 `X-Robots-Tag: noindex`）。
- **2026-12-28 起 `deploy.yml` 改為部署到 Cloudflare Pages**，正式站等使用者批准後切換；Token、變數、切換與回滾以 [INFRA_CF_04](INFRA_CF_04.md) 為準，下文第 4、5、10 節是 Workers 時期的做法。

## 1. 為什麼

2026-12-12 16:35（台北）起，Vercel 拒絕新部署（commit status「Account is blocked.」）；16:59 確認正式站回 402 `DEPLOYMENT_DISABLED`。最後一次成功部署是 `2ac1bc60`（16:10）。

**停用原因未確認。** 沒有取得 Vercel 的通知或用量數據。以下是本機與 GitHub 的推算，只能說明哪些上限值得先查：

| 可能的上限（Hobby，官方文件 2026-12-12） | 推算 | 依據 |
|---|---|---|
| CDN 請求每月 100 萬 | 當天四條線約 1.3 萬次頁面載入，約 60–70 萬個請求 | 各 Session 的掃描紀錄 × 本機量的每頁請求數 |
| Deployment Storage 10 GB | 靜態輸出每次約 450 MB；30 天約 519 次部署 | 本機輸出大小 × GitHub 的合併與 CI 次數。Vercel 如何計算重複檔案未知 |
| 每日 100 次部署 | 停用前 24 小時約 87 次 | 同上 |
| Fast Data Transfer 100 GB | 當天約十多 GB | 同上 |

## 2. 量測（main `1ecb2b2d`）

四種大小是不同的東西，不要混用：repository 約 62 MB（GitHub 顯示）；`public/` 7 個檔 1.0 MB；一般建置 `.next` 744 MB（含快取 195 MB）；靜態輸出見下表。

| 靜態輸出 | 396 課 | 520 課（線性推估） | 免費上限 |
|---|---|---|---|
| 檔案數 | 2,656 | 約 3,400 | 20,000 |
| 總大小 | 453.6 MB | 約 600 MB | 文件未列總量；儲存不另計費 |
| 最大檔案 | 3.31 MiB（JS） | – | 25 MiB |

大小分布（整理前）：`.txt`（換頁用的 RSC 資料）270 MB、HTML 169 MB、JS 14 MB，其餘（wasm、CSS、GLB、圖片）共不到 2 MB。課程頁 HTML 平均 419 KB，壓縮後約 82–88 KB。

## 3. 相容性

| 項目 | 現況 | 靜態輸出 |
|---|---|---|
| Next.js 16.4.5 App Router、Server Components | 全部路由在建置時產生，沒有 SSR、ISR | 可 |
| API Routes、Middleware、Server Actions | main 上沒有 | 不需要伺服器 |
| `generateStaticParams` | 五個受開關控制的動態路由在關閉時是空清單，靜態輸出會建置失敗 | `src/lib/deploy/static-export.ts` 給替代參數，完成步驟再刪除該頁 |
| 沒開放的頁面 | 伺服器回 404 | 刪除頁面，由主機回 404（`404.html`） |
| redirects（`/visualize` 308） | `next.config.ts` | 同一份清單寫成 `_redirects`（`src/lib/deploy/redirects.ts`），查詢字串保留 |
| next/image | 全部 `unoptimized` | 可 |
| GLB、wasm、worker | 靜態檔 | 可；Content-Type 正確 |
| 功能開關 | 建置時讀取；未審閱功能靠 `VERCEL_ENV=production` 封鎖 | Cloudflare 沒有這個變數，改由 `src/lib/deploy/env.ts` 統一判斷，`LOGIC_ISLAND_DEPLOY_ENV=production` 等效 |
| 私有題庫 | 不在公開 repo 與 CI | 不在輸出；上傳前 leak-scan 乾淨 |
| SEO | 沒有 canonical、sitemap、robots.txt | 正式站建置時加入（第 5 節）。沒有自己的 `robots.txt` 時，Cloudflare 會提供一份內容信號宣告 |
| 標頭 | Vercel 預設 | HSTS、nosniff、Referrer-Policy；雜湊檔案每次重新確認（2026-12-15 起，原為快取一年：主機把同一個標頭放在 404 上，瀏覽器會記住一年） |
| 在線人口（Draft PR #44） | 不在 main；需要 API 與 Redis | **現有設定不支援**，啟用時要另加一個 Worker，並重新評估免費額度 |

開發限制：不新增 API route、middleware、server action、ISR 或需要最佳化的圖片；要加時先提案，因為部署架構要跟著改。

## 4. 架構

採用「靜態輸出＋Workers Static Assets」，也就是方案 A 的內容，換成 Pages 的後繼產品。

| 方案 | 結論 |
|---|---|
| A. Pages 靜態 | 內容相同；官方文件建議新的靜態網站用 Workers Static Assets，Wrangler 4.173.1 建立 Pages 專案時也會轉向它並失敗 |
| **A′. Workers Static Assets** | **採用**。沒有 `main`，不執行程式，靜態請求免費且不限量 |
| B. 加 Worker API | 目前沒有 API，不需要 |
| C. OpenNext | 沒有 SSR 需求，不需要 |
| D. R2 | 沒有檔案接近 25 MiB，不需要 |

- `wrangler.jsonc`：測試站 `logic-island-staging` 與正式站 `logic-island` 是兩個 Worker，測試部署碰不到正式站。
- `pnpm site:build` → `pnpm site:finish --commit <sha> [--production]`：整理輸出並檢查檔案數、檔案大小與不該出現的檔案，有問題就失敗。
- `tools/deploy`：Wrangler 有自己的 lockfile，不進入網站相依套件與其他 CI 工作。
- `version.json`：線上版本的 commit 與環境。

## 5. 部署流程

`.github/workflows/deploy.yml`：

1. PR 不部署，只跑 `trials-ci`。`main-protection` 與 `gates` 不變。
2. main 的 `trials-ci` 整個成功後才考慮部署正式站。`scripts/deploy/decide.mjs` 和線上的 `version.json` 比對：比線上舊的 commit 失敗；同一個 commit，或只改 `docs/`、`tests/`、`e2e/`、`perf/` 與根目錄文件的 commit 不重新建置，`version.json` 仍指向線上網站實際的來源 commit。
3. 測試站只能手動執行（workflow_dispatch），可以選擇演練：兩步都做、第一步後停止、兩步後回到第一步。
4. `site:finish` 是部署前的最後檢查，有任何一項就失敗：檔案數或大小超限、私有檔案、常見格式的金鑰或 Token、建置機器的路徑、含原始碼的 source map、未公開功能的頁面或 RSC 資料、正式站的 canonical 不正確。
5. 建置的工作沒有 Secrets；Token 只出現在 Wrangler 的步驟，那個工作只安裝鎖定的 Wrangler。
6. 分兩步部署，讓訪客在新舊交替時不缺檔；理由、等待時間與「立即移除內容」的方法見 [INFRA_CF_02](INFRA_CF_02.md) 第 4 節。第一步的 version id 寫進執行摘要，供回滾使用。
7. 部署後連續造訪 90 秒，再跑 `scripts/deploy/smoke.mjs`：版本、頁面、404（含 RSC 資料）、轉址、快取、標頭、GLB、canonical、sitemap、robots。任何一項不符就讓 workflow 失敗；不會自動回滾，由 Coordinator 判斷。

**Leak scan 的分工。** CI 沒有私有題庫，建出來的網站也就不含未公開題目，CI 只能檢查第 4 點。與 380 題未公開題目的逐字比對（`pnpm trials:leak-scan`）需要私有題庫，只在使用者的電腦上跑：每個 PR 的 git 歷史由各線掃描，正式站的產物由 Coordinator 在切換與里程碑時掃描。私有題庫不放進 GitHub Actions。

**開關**：repository 變數 `CLOUDFLARE_PRODUCTION` 不是 `on` 時，main 不部署。

| 位置 | 名稱 | 內容 | 由誰設定 |
|---|---|---|---|
| Repository variable | `STAGING_ORIGIN`、`PRODUCTION_ORIGIN` | 兩個網站的網址，不含結尾斜線 | Coordinator |
| Repository variable | `CLOUDFLARE_ACCOUNT_ID` | 帳號 ID（不是秘密） | Coordinator |
| Environment `cloudflare-staging`、`cloudflare-production` 的 secret | `CLOUDFLARE_API_TOKEN` | 只有 Workers Scripts 編輯、只限這個帳號 | 使用者 |
| Repository variable | `CLOUDFLARE_PRODUCTION` | `on` | Coordinator，測試站部署成功後 |

`cloudflare-production` 只允許 main 使用；`cloudflare-staging` 只允許 main 與 `infra/*`。

SEO：正式站的建置知道自己的網址（`LOGIC_ISLAND_SITE_ORIGIN`），每頁有 canonical，並產生 `sitemap.xml` 與 `robots.txt`。測試站沒有 canonical 與 sitemap，所有回應帶 `X-Robots-Tag: noindex`；它的 `robots.txt` 不禁止抓取，因為搜尋引擎要讀得到頁面才看得到 noindex。

## 6. 驗收成本政策

| 時機 | 內容 | 在哪裡跑 |
|---|---|---|
| 每個 PR | `trials-ci`（不變） | GitHub |
| 每次合併 | 完整 E2E（不變） | GitHub |
| 交付新課 | 新課與共用引擎的掃描 | 各線的本機建置 |
| 每次部署 | smoke（36 個請求）＋受影響課程 | 正式站，Coordinator |
| 里程碑或共用元件大改 | 全站掃描 | 先在本機建置；正式站最多一次，Coordinator |

三條線不自行掃描線上網站。每次驗收記錄請求數、傳輸量與時間。測試涵蓋範圍沒有減少，只是改在不計費的地方跑。

## 7. 成本

| | Vercel Hobby | Cloudflare Workers 免費方案 |
|---|---|---|
| 靜態請求 | 每月 100 萬 | 免費、不限量 |
| 傳輸 | 100 GB | 文件未列靜態檔上限 |
| 儲存 | 10 GB | 不另計費；每版 20,000 檔、每檔 25 MiB |
| 建置 | Vercel 上，每日 100 次部署 | GitHub Actions（公開 repo） |
| 執行程式 | 不使用 | 不使用 |
| 預估月費 | 0（Pro 需付費，未評估升級） | 0 |

## 8. 驗收結果

測試站，Chromium 桌機與手機各 433 個網址、396 課全部：

- 420 頁 200；13 個受開關控制的路由 404（預期）。
- 沒有水平溢出，沒有課程頁自行捲動。
- Console 錯誤只有 TESTING_STATUS 已登錄的 4 課（WEB03、MOB08、MOB13、IXD04）。
- WebKit 桌機、手機與 Firefox 各抽 64 頁：沒有失敗。

Leak scan：上傳前對 `out/` 2,648 個文字檔比對 380 題未公開題目，乾淨；另外比對常見金鑰格式、本機路徑與信箱，沒有真實資料（出現的 PEM 私鑰是課程模擬器產生的教材）。

完整 E2E（同一份靜態輸出，本機以 Wrangler 提供）：1,488 項，1,182 通過、3 失敗、303 略過（25.8 分鐘）。main 在 `1ecb2b2d` 的 GitHub E2E 是 1,179 通過、6 失敗、303 略過。

3 項失敗都是 `candidate-integration.spec.ts`（桌機）：

| 測試 | 失敗 | 與 main 的關係 |
|---|---|---|
| `:179` | 返回全景後的截圖比對 | main 的 GitHub E2E 同樣失敗 |
| `:209` | 30 秒逾時 | main 的 GitHub E2E 同樣失敗 |
| `:264` | 切回中午的截圖比對 | GitHub 上通過；issue #36 的調查在同一台 Mac 的**一般建置**上也重現，原因是截圖含到控制列圓角的 29–38 個像素 |

沒有只在靜態輸出出現的失敗。測試沒有修改、沒有 retry。

互動測試直接對測試站（SQL、ML、webcode、題解、觀念測驗、建模圖、導覽等 11 個檔案，558 項）：539 通過、8 失敗、11 略過。8 項是同 4 個「程式載入很慢」測試的桌機與手機版。它們用 `route.fetch` 攔截並重抓每個 chunk，經過網際網路時目標檔案 6.4 秒才到（瀏覽器自己載入是 1.5 秒），超過測試 5 秒的等待，還沒檢查到網站就停了。只把等待放寬到 30 秒（臨時設定，未提交），8 項全部通過；對本機靜態輸出，原本的設定就通過。這類會攔截網路的測試只在本機或 GitHub 上跑，不對線上網站跑。

更新與回滾演練：增量部署約 9 秒、回滾約 2 秒，前後以 `version.json` 確認。

### 正式站（2026-12-14，`98f9041c`）

由 GitHub Actions 部署（run 49230203668，version `c0266c8d-2461-43e1-a7e2-4e8ebd790aff`）；同一個 workflow 先部署測試站通過。

- smoke：35 個請求、4.5 MB，全部通過。
- 全站掃描：sitemap 的 417 頁加 13 個未公開路由，Chromium 桌機亮色與手機深色各一次。417 頁 200（含 396 課全部）、13 個 404；沒有水平溢出或自行捲動；深色模式每頁生效；課程頁的 console 錯誤只有已登錄的 4 課。
- 互動測試（18 個檔案、958 項）：929 通過、18 失敗、11 略過。失敗都不是網站問題：8 項是上面說的攔截網路測試，等待放寬到 30 秒（臨時設定，未提交）後全部通過；10 項是 `device-tool.spec.ts`，它測的是本機量測用的 proxy，只支援 http，不該對線上網站執行。
- 未公開題庫比對：同一個 commit 的建置輸出 2,649 個文字檔，乾淨。
- 未測：Safari 與手機真機、正式站的 WebKit 與 Firefox（測試站抽查過）。

### 結案核對（2026-12-14，`05c3c617`）

| 條件 | 結果 |
|---|---|
| 線上版本等於 main 的 commit | `/version.json` 是 `05c3c617`，environment `production`；deploy run 49251067228，version `0d2715f0-cf28-492d-84bb-3e9c6854dc76` |
| 部署後檢查 | 35 個請求全部通過（canonical、sitemap、robots、安全標頭、未公開頁面與其資料的 404） |
| 測試站 | `X-Robots-Tag: noindex` |
| 私有題庫比對對得上部署版本 | 下載該次執行上傳的產物（不是重新建置）比對 380 題：2,665 個文字檔，乾淨。產物的檔案雜湊清單之 SHA-256：`85954bbdb5e4c0d0b8d2e81d5528aecc46f1bc291e342e3c2765927b2ee6ea9a`。隨機 40 個線上檔案與產物逐位元相同 |
| main 的保護 | Ruleset 啟用，必要檢查只有 `gates`，沒有 bypass；Vercel 的狀態不是必要檢查 |
| Vercel | 專案保留；`vercel.json` 停止自動部署。帳號封鎖期間每個 commit 仍有「Account is blocked」的失敗狀態，**所以設定是否生效還無法實測**。中斷原因未確認 |

題庫比對的做法（產物保留 1 天，要在期限內做）：`gh run download <deploy run> -n site -D <空目錄>`，再以 `LOGIC_ISLAND_PRIVATE_BANK` 執行 `pnpm trials:leak-scan --dir <空目錄>`，記下 run、commit 與結果。共用程式、試煉或部署流程有改動，以及每個里程碑都要做。

## 9. 切換步驟

1. 使用者確認測試站。
2. 合併本分支（`gates` 通過）。此時仍不會部署。
3. 使用者設定第 5 節的環境與 Token；手動部署測試站，確認 workflow 可用。
4. 開啟 `CLOUDFLARE_PRODUCTION`，下一次 main 的 `trials-ci` 成功後部署 `logic-island`；跑 smoke 與一次全站掃描。
5. 使用者決定對外網址：workers.dev 或自訂網域（DNS 由使用者操作或另行批准）。
6. 停止 Vercel 自動部署：根目錄的 `vercel.json`（`git.deploymentEnabled: false`）。專案、部署與設定都保留。
   若舊網址恢復服務，它會是 2026-12-12 的舊內容而且沒有 canonical，可能與正式站重複索引；屆時在 Vercel 專案設定轉址到正式站，或加密碼保護，由使用者操作。
7. 依序恢復合併：#215 → #214 → FE15 修正、批次 112。

網址不同等於不同來源：學習者存在瀏覽器裡的進度不會從 vercel.app 帶到新網址。

## 10. 回滾

- 內容有問題：`wrangler rollback <version-id> --env production`，或 Cloudflare 後台的 Deployments；再用 revert PR 修正 main。version id 用**同一次部署的執行摘要**裡第一步的那一個：它是舊頁面加兩版的檔案，回滾時不會缺檔。回到更早的版本也可以，但交替期間可能短暫缺檔。
- 流程有問題：把 `CLOUDFLARE_PRODUCTION` 改掉，部署立即停止，線上版本不變。
- 回到 Vercel：網站程式仍可用 `pnpm build` 在 Vercel 部署，但要等 Vercel 帳號恢復，所以目前**不是**可用的備援。
