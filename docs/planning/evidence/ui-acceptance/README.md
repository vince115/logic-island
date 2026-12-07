# UI 設計島最終驗收（Production）證據索引

> 2026-12-07，Asia/Taipei。對象：Production `https://logic-island-psi.vercel.app`，部署的 commit 是 main `4907974`（UI-5 #126 合併；含 #125 的測驗修正）。Vercel 狀態 success、Production 部署 `dpl_4ZnBGc29b37kPgTufr4CfTxPw7mV`（READY，`githubCommitSha` 等於 `4907974`）之後才開始；19:09–19:22（UTC 11:09–11:22）一次跑完，九個步驟的結束碼都是 0（`data/run.txt`）。
> 全部是 headless Chromium（桌機 1440×1000、iPhone 13 模擬）的結果，**不是真機**；Firefox、WebKit 未檢查。

## 結果摘要

| 項目 | 範圍 | 結果 | 紀錄 |
|---|---|---|---|
| 渲染矩陣 | UI01–UI15 × 桌機／手機 × 淺色／深色 = 60 次 | 60 次都是 200；console 與 page error 0；字面的 Markdown（反引號、`**`、`](`）0；水平溢出 0；每頁的頁面範例／練習／個案區塊數與課程資料相同 | `data/render-matrix.txt`、`data/render-matrix.json` |
| UI15 五個關卡 | 桌機、手機各一次 | 2 passed：每一關的標題、目標、說明、課程標籤等於資料、沒有反引號；起始內容不通過（5／3／4／4／3 項）；24 個常見錯誤各自失敗在它指定的檢查；參考解答全部通過；重設回到起始值；最後一關「下一步」停用、「重來」回到第一關；測驗通過、已完成在重新整理後保留，關卡與練習結果不保存 | `data/ui15-stages.txt` |
| 測驗的結論列（#125） | 跨群島 8 堂＋UI01–UI15，桌機與手機 | 46 passed：全錯時每一題的結論列與選項清單的 HTML 相同、沒有反引號，0 分；全對時通過 | `data/quiz-verdict.txt` |
| repository 的 E2E：UI 的 web-code | `webcode-lessons.spec.ts -g "UI"`，桌機＋手機 | 58 passed：以鍵盤走過每個面板練習（產生的 CSS 等於 `designCss`）、進階手寫 CSS、狀態切換器、主題按鈕、預覽寬度、375px、深色主題下面板文字 4.5:1、進度 | `data/e2e-webcode-ui.txt` |
| repository 的 E2E：個案、課綱、導覽 | `case-analysis`、`curriculum`、`case-board-hydration`、`navigation` | 171 passed／3 skipped（三項都是只在桌機跑的測試在手機專案略過：程式碼複製、六個實驗與所有課綱頁、規劃中的群島不能點），0 failed | `data/e2e-case-curriculum-nav.txt` |
| 依序完成 15 堂 | 同一個瀏覽器設定檔，桌機與手機各一次 | 兩次都 15／15：每堂先全選第一個選項（每堂 6 題答錯，結論列沒有反引號，UI07、UI12、UI13、UI15 的結論列含 `<code>`），再全對「答對 8／8 題，通過！」；「我已讀完本課內容」後重新整理仍是已完成；課綱 15／15 標示已完成，「UI 設計島全部完成！」出現 2 次（島嶼卡片與島嶼段落，依 `catalog.tsx` 的設計）；錯誤 0 | `data/complete-desktop.txt`、`data/complete-mobile.txt` |
| 截圖 | 12 組元素截圖（桌機／手機）＋入口、課綱、UI15 首頁、測驗結論列（淺色／深色） | 每一張截圖時 console 沒有錯誤 | `data/shots.txt`、`data/pages.txt` |

「看過的頁面」合計：渲染矩陣 60 次，加上依序完成 15 堂的 60 次載入（每堂載入與重新整理，桌機與手機），以及 E2E 與截圖的頁面。

## 截圖（`shots/`）

圖檔是 JPEG（手機縮成寬 480px、桌機寬 900px 以內，品質 62）；原始 PNG 與視窗截圖沒有提交。`data/shots.txt`、`data/pages.txt` 列的是原始的 `.png` 名稱。

| 檔案 | 內容 |
|---|---|
| `entry-regions-design-{desktop,mobile}.jpg` | 島嶼入口：`/regions/design`，UI 設計島「已開放、15 堂已開放」，UX、IXD、DSY 規劃中 |
| `curriculum-ui-island-{desktop,mobile}.jpg` | 課綱導覽：`/curriculum` 的 UI 設計島段落，入門 6、中級 6、進階 3，15 堂都是完整教材（新的瀏覽器設定檔，所以是 0／15） |
| `ui15-top-{desktop,mobile}.jpg` | UI15 課程頁頂端：麵包屑、摘要、難度、時間 |
| `ui02-panel-checked-{desktop,mobile}.jpg` | 設計控制面板（入門）與產生的 CSS，按下「檢查」後的 A／B／C 回饋 |
| `ui09-panel-dark-desktop-dark.jpg` | 站台深色主題下的中階面板 |
| `ui10-case-contrast-checked-{desktop,mobile}.jpg` | 對比分析：CA4 的相對亮度與對比率題，空白作答時的檢查結果 |
| `ui05-grid-widths-{desktop,mobile}.jpg` | 格線與響應式：三種預覽寬度的格線練習 |
| `ui15-stage2-grid-360-{desktop,mobile}.jpg` | UI15 第二關切到 360px 預覽 |
| `ui12-forced-hover-{desktop,mobile}.jpg` | 元件狀態：狀態切換器強制「滑過」，中階面板與產生的 CSS（`:hover`、`:active` 規則） |
| `ui12-focus-checked-desktop.jpg` | 強制鍵盤焦點後量外框寬度與兩種背景的對比 |
| `ui13-dark-checked-{desktop,mobile}-dark.jpg` | 深色主題：先按頁面的「深色模式」再量對比與層級 |
| `ui15-stages-{desktop,mobile}.jpg` | UI15 的五個關卡（第一關：目標、說明、用到的課程） |
| `ui15-stage1-audit-checked-{desktop,mobile}.jpg` | UI15 第一關起始內容的檢查：五項未通過，各自標 A／B／C |
| `ui15-stage4-color-checked-desktop.jpg` | UI15 第四關（進階：可直接改 CSS）起始內容的檢查：淺色、深色主題的對比與層級 |
| `ui15-matrix-desktop.jpg` | UI15 的設計說明矩陣（改動 × 原則，12 × 7） |
| `quiz-verdict-code-{desktop,mobile}[-dark].jpg` | UI07 答錯時，結論列的正確答案與選項清單一樣以 `<code>` 呈現 |

## 數據（`data/`）

| 檔案 | 內容 |
|---|---|
| `run.txt` | 部署的 commit 與每一步的開始時間 |
| `render-matrix.json`、`render-matrix.txt` | 60 次渲染的逐筆資料：狀態碼、錯誤、字面 Markdown、溢出、頁面範例／練習／個案區塊數、背景色、標題 |
| `ui15-stages.txt`、`quiz-verdict.txt` | 兩個驗收 spec 的輸出（每一關、每一堂一行摘要） |
| `e2e-webcode-ui.txt`、`e2e-case-curriculum-nav.txt` | repository 的 E2E 對 Production 的完整輸出 |
| `complete-desktop.txt`、`complete-mobile.txt` | 依序完成 15 堂：每堂的答錯數、結論列、通過、重新整理後的狀態與島嶼進度 |
| `shots.txt`、`pages.txt` | 每張截圖與當時的 console 錯誤 |

## 工具（`tools/`）

取證用的腳本，放在這裡是為了讓結果可以重做；不屬於產品，也不在任何 npm script 或 CI 內。

| 檔案 | 用途 |
|---|---|
| `accept-scan.mjs` | 每堂課 × 桌機／手機 × 淺色／深色：狀態碼、console 與 page error、字面的 Markdown（反引號、`**`、`](`）、水平溢出、範例／練習／個案數、背景色 |
| `accept-complete.mjs` | 同一個瀏覽器設定檔依序完成每堂課：測驗先全選第一個選項、記錄答錯的結論列、再全對；按「我已讀完本課內容」、重新整理後仍是已完成；最後課綱的標示與「UI 設計島全部完成！」 |
| `zz-ui15-accept.spec.ts` | UI15 的五個關卡：階段卡的標題、目標、說明、課程標籤等於資料且沒有反引號；每一關練習的起始內容、每個常見錯誤都不通過且失敗在它指定的檢查，參考解答全部通過，重設；階段前進、最後一關、重來；完成與重新整理後保留 |
| `zz-quiz-verdict.spec.ts` | #125 的修正：跨群島的 8 堂與 UI01–UI15，全錯時每一題的結論列與選項清單的 HTML 相同、沒有反引號，0 分；全對時通過 |
| `accept-shots.mjs`、`shots-final.json`、`accept-pages.mjs` | 元素與頁面截圖 |
| `final-accept.sh` | 依序執行以上全部與 repository 的 E2E（`webcode-lessons` 的 UI 測試、`case-analysis`、`curriculum`、`case-board-hydration`、`navigation`），以 `playwright.prod.config.ts` 對 Production |

重做的方式：把 `tools/` 的檔案放進一個有 `node_modules`（含 `@playwright/test` 與 Chromium）的資料夾，設定 `LOGIC_ISLAND_REPO` 為 repository 的 checkout，執行 `final-accept.sh <commit> <輸出資料夾>`。腳本會以 `git archive <commit> src e2e tests` 取出那個 commit 的程式與測試，並把兩個 `zz-*.spec.ts` 複製到 `e2e/`；只在那個 commit 的 Vercel 狀態是 success 之後執行。

## 沒有提交的資料

原始 PNG（含視窗截圖）、Playwright 的追蹤與 `test-results`。沒有任何帳號、Token 或私有題庫的資料：驗收只讀公開頁面，學習進度只存在無痕的瀏覽器設定檔裡。
