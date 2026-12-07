# 互動設計島最終驗收（Production）證據索引

> 2026-12-08，Asia/Taipei。對象：Production `https://logic-island-psi.vercel.app`，部署 `dpl_D3SusqowYTWnB7JUwAKLShXr8VSz`（Vercel 的 `githubCommitSha` 等於 main `486d3a7`，IXD-4 #135 合併）。Vercel 的 commit status 是 success 之後才開始；06:59–07:08 一次跑完七個步驟，每個步驟的結束碼都是 0（各紀錄檔的最後一行，時間見 `data/run.txt`）。
> 同一個 commit 先跑過一次：工具資料夾少了 `tsconfig.json`，規格檔的 `@/*` 別名解析不到，兩個 E2E 步驟找不到測試（結束碼 1），其他五個步驟通過。腳本改為一併取出 `tsconfig.json` 之後整個重跑，這裡的數據與截圖都是第二次的。
> 全部是 headless Chromium（桌機 1440×1000、iPhone 13 模擬）的結果，**不是真機**；Firefox、WebKit 未檢查；沒有螢幕閱讀器的人工測試。工具改寫自 [UI 設計島的驗收](../ui-acceptance/README.md)。

## 結果摘要

| 項目 | 範圍 | 結果 | 紀錄 |
|---|---|---|---|
| 渲染矩陣 | IXD01–IXD14 × 桌機／手機 × 淺色／深色 = 56 次 | 56 次都是 200；網站的 console 與 page error、字面 Markdown、水平溢出都是 0。IXD04 的 4 次各有 1 則預覽框架的訊息（見下），其他 52 次沒有 | `data/render-matrix.txt`、`data/render-matrix.json` |
| repository 的 E2E：IXD 的 web-code | `webcode-lessons.spec.ts -g "IXD\|互動設計島\|減少動態"`，桌機＋手機 | **44 passed**／0 failed（含 IXD11 在系統沒有要求減少動態時的測試） | `data/e2e-webcode-ixd.txt` |
| repository 的 E2E：個案、課綱、導覽 | `case-analysis`、`curriculum`、`case-board-hydration`、`navigation`、`island-interactions` | **207 passed**／9 skipped／0 failed（略過的是測試自己的條件：只在桌機跑的項目在手機略過，以及要開旗標的世界地圖測試，Production 沒有開） | `data/e2e-case-curriculum-nav.txt` |
| 依序完成 14 堂 | 同一個瀏覽器設定檔，桌機與手機各一次 | 桌機、手機都是 **14／14**：每堂的測驗先答錯 6 題看結論列（沒有反引號、沒有程式碼），再答對 8／8；「已完成」在重新整理後保留；課綱 14 堂都標「已完成」，「互動設計島全部完成！」出現（2 處）；網站錯誤 0，預覽框架的訊息 2 則（IXD04） | `data/complete-desktop.txt`、`data/complete-mobile.txt` |
| 截圖 | 20 張元素截圖（另有 6 張手機的視窗截圖）與 12 張頁面截圖 | 都產生。19 張元素截圖與 12 張頁面截圖沒有網站錯誤；IXD04 HTML 片段的桌機那一張記到 4 則 `Failed to load resource: net::ERR_TIMED_OUT`（見下） | `data/shots.txt`、`data/pages.txt` |

## 預覽框架的訊息（不是網站的錯誤）

課程的預覽是 `sandbox` 的 `srcdoc` iframe（不同源）。IXD04 的「取消訂單」範例在對話框裡的「保留訂單」按鈕寫了 `autofocus`，Chromium 在頁面載入時對不同源的子框架記錄一則 console 訊息：「Blocked autofocusing on a <button> element in a cross-origin subframe.」（位置 `about:srcdoc`）。這是瀏覽器對預覽框架的訊息：

- 對話框以 `showModal()` 打開時，焦點仍然移到「保留訂單」：範例的事實清單有這一項（「對話框打開時，焦點在「保留訂單」」），CI 的 Chromium 頁面測試（`tests/curriculum-webcode.test.ts`，每個範例的事實都要成立）在 #135 通過。
- repository 的 E2E 的 console 檢查本來就不計 `about:srcdoc` 的訊息；這次的工具把它們另外記錄（`frameErr`、`preview-frame`），不算在網站的錯誤裡。

## IXD04 桌機截圖時的網路逾時

第二次執行時，IXD04 HTML 片段的桌機截圖記到 4 則 `Failed to load resource: net::ERR_TIMED_OUT`。工具只記 console 的文字，沒有記下是哪些網址。判斷是那一次的網路逾時，不是頁面的問題，根據是：

- 同一個 commit 的第一次執行，這一張沒有錯誤。
- 之後用同樣的步驟（開頁面、等待、按「檢查」）在桌機另外跑 6 次，也記錄每個失敗的請求：0 個失敗的請求，只有上面那則預覽框架的訊息。
- 同一次執行裡，渲染矩陣與依序完成都打開過 IXD04，網站錯誤都是 0；IXD 的 E2E 也都通過。

截圖本身完整（起始內容檢查的結果是 3 項未通過）。

## 範圍之外的觀察

- 部分開放的島嶼：學習者完成某座島所有**已開放**的課之後，課綱的島嶼卡片顯示「〇〇島全部完成！」（`IslandProgress` 只計已發布的課），同一段另寫「已開放 n／m 堂」。互動設計島在 IXD-4 之後 14 堂全部開放，所以這句話對它是正確的；其他部分開放的島（系統分析、資訊管理、大型語言模型、生成式 AI）仍是這樣。記在 `KNOWN_ISSUES.md`，沒有在本階段修改共用元件。

## 截圖（`shots/`）

圖檔是 JPEG（手機縮成寬 480px、桌機寬 900px 以內，品質 62）；原始 PNG 與桌機的視窗截圖沒有提交。`data/shots.txt`、`data/pages.txt` 列的是原始的 `.png` 名稱。

| 檔案 | 內容 |
|---|---|
| `entry-regions-design-{desktop,mobile}{,-dark}.jpg` | 島嶼入口：`/regions/design`，數位設計群島 4 座主題島、56 堂、29 堂已開放；UI 設計島「已開放、15 堂已開放」，互動設計島「已開放、14 堂已開放」，UX、DSY 規劃中 |
| `curriculum-ixd-island-{desktop,mobile}{,-dark}.jpg` | 課綱導覽：`/curriculum` 的互動設計島段落，入門 3、中級 9、進階 2，14 堂都是完整教材（新的瀏覽器設定檔，所以是 0／14） |
| `ixd14-top-{desktop,mobile}{,-dark}.jpg` | IXD14 課程頁頂端：麵包屑、摘要、難度、時間 |
| `ixd01-panel-checked-{desktop,mobile}.jpg` | IXD01 第一個練習：入門面板，按下「檢查」後的 A／B／C 回饋 |
| `ixd04-html-checked-{desktop,mobile}.jpg` | IXD04 進階的 HTML 片段（W18c，`ixd04-x-message-markup`）：只改 `index.html`，`style.css` 與 `script.js` 標明固定；起始內容檢查 3 項未通過 |
| `ixd06-html-checked-desktop.jpg` | IXD06 進階的 HTML 片段（`ixd06-x-export`）按下「檢查」後 |
| `ixd08-case-pour-checked-{desktop,mobile}.jpg` | IXD08 個案：把走查的十個問題歸到 POUR，空白作答時的檢查 |
| `ixd09-focus-checked-desktop.jpg` | IXD09 進階的 HTML 片段（`ixd09-x-focus`）按下「檢查」後 |
| `ixd10-target-checked-{desktop,mobile}.jpg` | IXD10 第一個練習：目標尺寸的面板，360px 預覽 |
| `ixd11-motion-example-{desktop,mobile}.jpg` | IXD11 範例 `ixd11-shelf`：D2 的「動態」選單（「跟隨系統（預設）」）、「重設為跟隨系統」與「模擬只影響這個預覽，不會改變作業系統的設定。」 |
| `ixd12-charts-desktop.jpg` | IXD12 練習「兩張圖：差距與看起來的倍數」的作答表 |
| `ixd13-matrix-desktop.jpg` | IXD13 第二個個案練習（照用語表改寫的矩陣） |
| `ixd14-stages-{desktop,mobile}.jpg` | IXD14 的五個關卡：第一關「互動規格」、用到的課程、階段 1／5 |
| `ixd14-stage3-html-checked-{desktop,mobile}.jpg` | IXD14 第三關（W18c，`ixd14-x-keyboard`）起始片段的檢查 |
| `ixd14-challenge-checked-{desktop,mobile}.jpg` | IXD14 第五關，本島唯一的挑戰（`ixd14-x-confirm`）：起始的 HTML 片段只有摘要與「回上一步修改」，`script.js` 固定；起始內容檢查 6 項未通過 |
| `*-mobile-view.jpg`（6 張） | IXD01、IXD04、IXD10、IXD11、IXD14 第三關與第五關在手機上的視窗截圖。手機的元素截圖比視窗高，Chromium 不會畫出視窗外的預覽框架，所以那 6 張元素截圖的「瀏覽器裡的結果」是空白的；視窗截圖是學習者在手機上看到的預覽 |

## 數據（`data/`）與工具（`tools/`）

| 檔案 | 內容 |
|---|---|
| `run.txt` | 執行的 commit 與每個步驟的開始時間（UTC） |
| `render-matrix.txt`、`render-matrix.json` | 渲染矩陣：每頁的狀態碼、網站錯誤（`err`）、預覽框架的訊息（`frameErr`）、字面 Markdown（`md`）、溢出、範例與練習數、關卡、背景色 |
| `e2e-webcode-ixd.txt` | repository 的 `webcode-lessons.spec.ts`（IXD）對 Production |
| `e2e-case-curriculum-nav.txt` | repository 的個案、課綱、導覽與島嶼互動的 E2E 對 Production |
| `complete-desktop.txt`、`complete-mobile.txt` | 依序完成 14 堂：測驗、結論列、重新整理後的狀態、島嶼進度 |
| `shots.txt`、`pages.txt` | 截圖的檔名與錯誤 |

工具：`final-accept.sh`（依序執行七個步驟）、`accept-scan.mjs`、`accept-complete.mjs`、`accept-shots.mjs`（規格在 `shots-final.json`）、`accept-pages.mjs` 與 `playwright.prod.config.ts`（repository 的 E2E 對 Production，不啟動本機伺服器）。它們不在 `e2e/`，不會被 CI 的 Playwright 執行。

重做的方式：把 `tools/` 的檔案放進一個有 `node_modules`（含 `@playwright/test` 與 Chromium）的資料夾，設定 `LOGIC_ISLAND_REPO` 為 repository 的 checkout，執行 `final-accept.sh <commit> <輸出資料夾>`。腳本以 `git archive <commit> src e2e tests tsconfig.json` 取出那個 commit 的程式、測試與路徑別名；只在那個 commit 的 Vercel 狀態是 success 之後執行。

## 沒有提交的資料

原始 PNG（含視窗截圖）、Playwright 的追蹤與 `test-results`。沒有任何帳號、Token 或私有題庫的資料：驗收只讀公開頁面，學習進度只存在無痕的瀏覽器設定檔裡。
