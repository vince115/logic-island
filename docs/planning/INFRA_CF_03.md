# INFRA-CF-03：第二個網址與長期部署評估

- 日期：2026-12-27。狀態：**過渡用的轉接程式已上線；長期方案只是評估，尚未批准，沒有執行任何遷移。**
- 前文：[INFRA_CF_01](INFRA_CF_01.md)（Workers Static Assets）、[INFRA_CF_02](INFRA_CF_02.md)（分兩步部署）。
- 網址不寫在這個公開的 repository。下文的「舊網址」是 repository 變數 `PRODUCTION_ORIGIN`（workers.dev），「新網址」是使用者 2026-12-27 決定的 pages.dev 網址。

## 1. 現況

| | 舊網址 | 新網址 |
|---|---|---|
| Cloudflare 產品 | Worker `logic-island`，只有靜態檔，沒有程式 | Pages 專案，只有一支轉接程式（`tools/deploy/entry`） |
| 內容來源 | main 的 deploy workflow | 透過 service binding 取自同一個 Worker，所以永遠同一版 |
| 部署流程與 Token | 不變 | 不參與；只有轉接程式改變時才手動部署 |
| canonical、sitemap、robots.txt | 指向自己 | **指向舊網址** |

實測（2026-12-27，線上版本 `00c1c701`）：`scripts/deploy/smoke.mjs` 對新網址的 36 個請求中，頁面、404、轉址、快取、標頭、GLB 都相同；不符的只有 canonical 與 robots.txt 兩項，因為它們指向舊網址，這是預期結果。轉址會留在訪客使用的網址。

## 2. 相依性

正式站沒有伺服器端相依，直接部署到 Pages 專案在技術上可行。

| 項目 | 現況 | 遷移影響 |
|---|---|---|
| Workers 程式 | 沒有 `main`，不執行程式 | 無 |
| Static Assets | 2,656 檔、453.6 MB、最大 3.31 MiB（2026-12-12 量測；之後課程增加，遷移前要重量） | Pages 免費方案同樣是每站 20,000 檔、每檔 25 MiB |
| 資料庫、KV、R2、Durable Objects | 沒有 | 無 |
| API | `src/app/api` 不存在；靜態輸出也不能有 | 無 |
| `_headers`、`_redirects` | 兩個產品語法相同 | Pages 上限：100 條標頭規則、2,100 條轉址 |
| 在線人口（#44，Draft） | 需要 API 與第三方儲存 | 啟用後就不再是純靜態。**遷移前先決定 #44**，否則可能要再搬一次 |
| 試煉（旗標關閉） | 資料存在瀏覽器 | 無 |

## 3. 代理架構的額度與成本

Pages 轉接程式對**每一個**請求執行，包括圖片與 JS；直接提供靜態檔則免費且不限量。service binding 不另外計費，所以一個請求算一次，不是兩次。

| 項目 | 數字 | 來源 |
|---|---|---|
| 免費額度 | 每日 100,000 次，**整個 Cloudflare 帳號共用**，UTC 0 時重置 | 官方文件 |
| 首頁 | 63 次請求 | 實測，Chromium，載入後 6 秒，無快取 |
| 課程頁 | 91 次請求（含預先載入） | 同上，一頁 |
| 換算 | 每日約 1,100–1,600 次頁面瀏覽 | 100,000 ÷ 91、÷ 63 |
| 付費方案 | 每月至少 5 美元，含 1,000 萬次；之後每百萬次 0.30 美元 | 官方文件 |
| 換算 | 1,000 萬次約 11–16 萬次頁面瀏覽 | 同上 |

- 雜湊檔案設為每次重新確認（INFRA_CF_02），所以回訪的瀏覽器仍會送出請求，快取不會明顯減少次數。
- 爬蟲也計入。sitemap 列出 541 頁，完整抓一次只算 HTML 就是 541 次。
- 額度用完後，Pages 的「fail open」是改送專案內的靜態檔；這個專案沒有網站檔案，所以**新網址會無法使用**，直到隔天重置。舊網址不經過程式，不受影響。
- 帳號內其他用到 Workers 的網站會一起受影響，包括需要登入的網站。

結論：流量小時可用，不適合作為對外宣傳的長期網址。帳號用量達到每日 50,000 次時就應該開始遷移。

## 4. 長期方案

| 方案 | 優點 | 代價 |
|---|---|---|
| A. 維持轉接 | 不用改流程 | 有每日上限，影響其他網站 |
| **B. 靜態檔直接部署到新的 Pages 專案（建議）** | 請求免費且不限量；網址不變 | 改 deploy workflow 與 Token；分兩步部署與回滾要重新驗證 |
| C. 自訂網域接在現有 Worker | 部署流程不變；以後換平台不必再換網址 | 要有網域；與使用者決定的網址不同 |

使用者已決定網址，所以建議 B。Cloudflare 把新功能放在 Workers，但本站是純靜態，用不到。

B 需要的改動（**未實作**）：

1. Token 增加「Cloudflare Pages 編輯」權限，由使用者操作。這個權限可以建立與刪除帳號內**所有** Pages 專案，無法只限一個專案，風險比現在的 Token 大。
2. `wrangler deploy --env …` 改為 `wrangler pages deploy --project-name … --branch …`。測試站可用同一專案的預覽分支，Cloudflare 會自動加上 noindex；但測試與正式就在同一個專案內，隔離比現在弱，也可以改用第二個專案。
3. INFRA_CF_02 的「分兩步」是針對 Workers 各節點版本交替設計的。Pages 的交替行為**沒有量過**，要在測試專案重做同樣的量測。
4. 回滾由 `wrangler rollback` 改為 Pages 的 Rollback。最近 100 次部署可以回去。
5. `smoke.mjs`、`decide.mjs`、`visitors.mjs` 只依賴網址，預期可沿用。

## 5. SEO

現在兩個網址內容相同，canonical 都指向舊網址，搜尋引擎會把它們視為同一站，不需要立刻處理。**本次沒有改變收錄政策。**

遷移時的順序：

1. 新網址直接提供靜態檔，並通過 smoke 與一次全站掃描。
2. 把 `PRODUCTION_ORIGIN` 改為新網址並重新建置：canonical、sitemap、robots.txt 會一起改變。decide 會拿新網址的 `version.json` 比對，所以第 1 步必須先完成。
3. 舊網址的頁面同時改為指向新網址的 canonical，仍可瀏覽。兩邊用同一份建置就會自然如此。
4. 進度搬移功能（第 6 節）上線並經過一段時間後，舊網址才對一般頁面回 301，路徑與查詢字串不變；搬移用的頁面不轉址。
5. 舊的 sitemap 保留到搜尋引擎重新抓取完成。

不要先做 301：訪客會直接離開舊網址，存在那裡的進度就沒有機會帶走。`workers.dev` 是否能在 Search Console 使用「變更網址」工具，尚未確認。

## 6. 學習進度

進度存在 localStorage，依網址分開。主要的鍵：`logic-island.progress`（版本 1）、`logic-island.trials`（旗標關閉）、`logic-island.language`、`logic-island.nav`、`logic-island.time`。轉接程式讀不到它們。

| 做法 | 評估 |
|---|---|
| 隱藏 iframe 讀舊網址的資料 | 不可行：瀏覽器會把第三方 iframe 的儲存空間分開，讀到的是空的 |
| Cookie | 不可行：兩個網址沒有共同的可用上層網域 |
| **舊網址的搬移頁，帶著資料前往新網址（建議）** | 使用者在舊網址按「帶著進度到新網址」，資料放在網址的 `#` 之後。這一段不會送到伺服器，也不進記錄 |
| 匯出與匯入檔案 | 當作備援，也能換裝置；多幾個步驟 |
| 帳號與雲端同步 | 能根本解決，但需要會員、資料庫與隱私說明，超出範圍 |

建議做法的要求：

- 匯入前顯示筆數並由使用者確認；別人傳來的連結不能悄悄覆寫進度。
- 用既有的 `parse()` 檢查資料，拒絕較新的版本；先備份新網址原有的資料。
- 合併而不是取代：每課保留較早的 `startedAt`、較早的 `completedAt` 與較高的測驗分數。同一份資料匯入兩次，結果要相同。
- 讀完立刻用 `history.replaceState` 清掉網址上的資料。
- 資料量：520 課全部完成的紀錄要實際產生並量測，再決定是否壓縮。各瀏覽器能接受的網址長度**尚未測試**。
- 搬移後不刪除舊網址的資料。

## 7. 建議順序

1. 現在：維持轉接，舊網址是正式網址，不對外宣傳新網址。
2. 決定 #44 是否會啟用。
3. 實作並測試進度搬移（兩個網址是同一份程式，一次部署兩邊都有）。
4. 在測試專案演練方案 B，重做 INFRA_CF_02 的量測。
5. 使用者批准後切換，再依第 5 節處理 canonical 與轉址。

## 8. 來源

2026-12-27 查閱 Cloudflare 官方文件：[Pages 限制](https://developers.cloudflare.com/pages/platform/limits/)、[Pages Functions 計價](https://developers.cloudflare.com/pages/functions/pricing/)、[Functions 路由與 fail open](https://developers.cloudflare.com/pages/functions/routing/)、[Workers 計價](https://developers.cloudflare.com/workers/platform/pricing/)、[Static Assets 計費](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)、[Pages 回滾](https://developers.cloudflare.com/pages/configuration/rollbacks/)、[預覽部署的 noindex](https://developers.cloudflare.com/pages/configuration/preview-deployments/)、[API Token 權限](https://developers.cloudflare.com/fundamentals/api/reference/permissions/)。
