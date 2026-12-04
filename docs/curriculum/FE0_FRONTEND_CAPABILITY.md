# FE-0：前端開發島的課程能力（`web-code` 的 TypeScript 與 React 階段）

> 2026-11-23 起草（自主課程生產）。目標：讓前端開發島（FE01–FE15）的課可以撰寫、驗證、發布。本文件是設計與分階段計畫；每個階段完成時在這裡補上「已完成」與測試位置。進度由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。

## 1. 為什麼不另立能力

前端開發島的課要讓學習者**寫程式並看到真的結果**：TypeScript 的型別錯誤、React 元件畫出來的畫面、事件之後的狀態。`web-code`（[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md)）已經有這條路：學習者的檔案放進沙盒框架，由瀏覽器執行，檢查看瀏覽器建立的結果。FE 需要的是在「放進框架」之前多兩件事：

1. **型別檢查與轉譯**：TypeScript（之後是 TSX）先由真正的 TypeScript 編譯器檢查，再轉成 JavaScript。
2. **React 執行環境**：框架裡先放好 React，學習者的元件才有東西可以用。

所以 FE 沿用 `web-code`，以引擎階段 W11 起擴充，課程資料、課程頁、發布閘門與測試方式都不變。藍圖裡 FE 的活動（`type-checker`、`react-state-flow`、`pipeline-diagram`、`architecture-diagram`、`a11y-checker`、`tool-call-trace`、`case-study-board`）尚未建立，和 WEB／RWD／MOB 一樣一律以頁面教（`dom-explorer`），由 `frontendFromBlueprint` 對應；綜合專題用 `challenge-stages`。

## 2. 可行性（2026-11-23 的三個探針，headless Chromium）

| 探針 | 結果 |
|---|---|
| TypeScript 編譯器在瀏覽器裡 | 專案已安裝的 `typescript` 5.9.3（devDependency，不加套件）整份當成指令稿放進頁面或 Worker 都能執行：9.1 MB，brotli 1.15 MB。以記憶體中的檔案做 strict 型別檢查，第一次約 60 ms、之後約 25 ms；診斷的行、欄、代碼正確。需要的 `lib.es5`–`lib.es2020.*` 共 50 個檔（JSON 0.45 MB，gzip 0.05 MB）；不載入 `lib.dom`。同一份編譯器可以轉譯 JSX。 |
| React 在課程的沙盒框架裡 | 安裝的 React 19.3.1 的四個 CommonJS production 檔（`react`、`react-dom`、`react-dom/client`、`scheduler`）包成一段行內指令稿（661 kB，gzip 119 kB），在和 `web-code` 相同的 `sandbox` 與 CSP 之下載入約 12 ms，渲染與更新正常，沒有主控台錯誤。 |
| React 在檢查引擎與虛擬時鐘之下 | 以**未修改**的檢查引擎執行一個 TSX 元件：第一次渲染、點擊後的 state、Effect 的順序、Effect 裡經過模擬伺服器的 `fetch`、Effect 裡的 `setInterval` 在虛擬時鐘上走三次、請求次數，七項檢查連續五次全部通過，每次約 67 ms。 |

探針的原始檔不進 repository（Session 筆記資料夾的 `web-curriculum-fe/`）。

## 3. 這個能力第一次把編譯器送到學習者的瀏覽器

`program-code` 與 `python-code` 的課不在瀏覽器裡執行學習者的程式；`web-code` 執行，但用的是瀏覽器本來就有的 HTML／CSS／JavaScript。TypeScript 需要編譯器：

- **只在需要時載入**：只有帶 TypeScript 檔案的課程頁、而且在學習者第一次執行範例或按「檢查」時，才由 Worker 載入編譯器；其他頁面與其他島不下載編譯器、也不啟動 Worker。載入中、載入失敗（離線）與編譯器停止回應都有文字狀態，失敗時範例的程式碼與課文照常可讀。
- **本站自己的 build，不靠第三方 CDN，也沒有伺服器端的編譯 API**（2026-12-04 使用者批准的方案：Self-hosted＋Lazy Loading＋Web Worker）：Worker 以 bundler 支援的寫法啟動（`new Worker(new URL('./typescript.worker.ts', import.meta.url))`，Turbopack 產生同源的 Worker 進入點），Worker 再以 dynamic import 載入 lockfile 鎖定的 `typescript` 套件與它的 ES2020 標準函式庫宣告（`next.config.ts` 的 `?raw` 規則把 `.d.ts` 當文字）。repository 裡沒有任何 vendor 副本，站台也沒有 route handler。
- **授權**：TypeScript 是 Apache-2.0。編譯器檔案自己的版權橫幅會被 minifier 拿掉，所以 Worker 把套件附的 `LICENSE.txt` 與 `ThirdPartyNoticeText.txt` 一起帶上（Worker 的 `TYPESCRIPT_LICENSE`）；標準函式庫宣告的檔案本身保留 Microsoft 的版權標頭。
- **失敗與復原**：載入編譯器逾時（45 秒）或失敗 → `TS_UNAVAILABLE`；單次檢查逾時（20 秒）、Worker 在就緒後出錯或被終止 → `TS_STOPPED`。兩者都結束這個 Worker，下一次執行或檢查重新啟動一個。練習在沒有編譯器時每一項檢查都不算通過（不會把「沒檢查」當成「型別正確」）。
- **不在主執行緒**：型別檢查在 Worker 裡做，頁面不會卡住（行動效能那一課教的事）。
- **發布閘門與 Vitest 不需要瀏覽器**：同一個檢查函式在 Node 直接用安裝的 `typescript` 執行；瀏覽器裡的 Worker 另有測試確認兩邊結果相同。

## 4. 資料模型（W11，向下相容）

```ts
files: { html, css?, js?, sw?, ts? }   // ts：script.ts，和 js 二選一
```

- 有 `ts` 的頁面：先型別檢查（`strict`、目標 ES2020、lib 只有 ES2020 加上一行 `console` 的宣告與頁面需要的 DOM 最小宣告），再轉譯成 JavaScript 放進框架，其餘和 `js` 相同。**有型別錯誤仍然會執行**（和多數建置工具一樣：轉譯與型別檢查是兩件事），範例與練習都把診斷列出來：行、欄、`TS` 代碼與編譯器原文的訊息（英文，課文教怎麼讀）。
- 新的檢查 `types`（在框架外、由編譯器回答）：
  - `{ check: 'types', clean: true }`：學習者的檔案沒有任何診斷。
  - `{ check: 'types', accepts: '<程式片段>' }`：把片段接在學習者的檔案後面（另一個全域指令稿檔，看得到學習者宣告的名稱），片段本身沒有診斷。
  - `{ check: 'types', rejects: '<程式片段>', code? }`：片段裡至少有一個診斷（可指定代碼）。用來檢查「型別寫對了，錯的用法才會被擋下來」，答案因此不能用 `any` 混過去。
- 執行結果（`WebRun`／預覽的回報）多一個 `diagnostics`。
- 驗證（`validateContent`、發布閘門的行為檢查）：參考解答通過每一項檢查（含 `types`）、起始內容至少一項不通過、每個常見錯誤至少一項不通過，規則不變。

## 5. 階段與批次

| 階段 | 內容 | 批次與課 |
|---|---|---|
| W11 | `ts` 檔案：型別檢查（Worker／Node 同一個函式）、轉譯、`types` 檢查、診斷面板、TypeScript 語法上色、bundler 產生的延遲載入 Worker | FE-1：FE01（以既有的 `web-code` 教：同一個互動頁面的命令式與宣告式寫法）、FE02、FE03 |
| W12 | React 執行環境（框架裡的 React、`tsx` 檔案與 JSX 轉譯、`import` 由框架裡的模組登錄表回答）、多檔案的 ES 模組（FE04）、TSX 的型別檢查（需要 `@types/react` 的宣告，另行評估大小） | FE-2：FE04–FE07 |
| W13 | 框架裡的小型測試執行器（`describe`／`it`／`expect` 與依角色、名稱查詢，沿用 W5 的規則）；非離散更新之後等 React 做完的規則 | FE-3：FE08、FE09、FE12、FE13 |
| W14 | Next.js 的三堂課不可能在框架裡執行：以**明說的模型**教（由檔案樹推出路由與版面、Server／Client 邊界與送到瀏覽器的程式），模型的規則在動工前另寫設計；串流 UI 以模擬伺服器的分段回應示範 | FE-4：FE10、FE11、FE14、FE15 |

每個階段先在 scratch 以探針確認，再進 repository；每批照既有流程（寫手一人一課、逐題校對、整批驗證、PR、Production 驗證）。

## 6. 已知限制（隨階段補充）

- 型別檢查的 lib 不含完整的 DOM 宣告：TypeScript 的兩堂課（FE02、FE03）以純邏輯與主控台輸出為主，頁面需要的 DOM 操作放在固定的 `index.html` 行內指令稿裡。
- 診斷訊息是編譯器的英文原文，不翻譯（翻譯會和學習者在自己的編輯器裡看到的不一樣）；課文與提示用中文解釋。
- 編譯器版本跟著專案安裝的 `typescript`；課文不寫版本號，測試會在升級後指出行為改變的地方。

## 7. 驗證紀錄（2026-12-04，FE-0 改為 bundler 的 Worker 之後）

| 項目 | 結果 |
|---|---|
| 型別檢查 | 正確與錯誤的程式、型別錯誤與語法錯誤（TS1109）、strict（TS7006、TS18048、TS2454）、interface、判別聯集與 `never`、泛型、ES2020 標準函式庫（之後的 API 回報 TS2550）：`tests/webcode-typescript.test.ts`；Worker 的就緒與回答協定以真實的 Worker 模組測試 |
| 載入範圍（Playwright，`/`、`/curriculum`、WEB01、FE02） | 沒有 TypeScript 的頁面沒有 Worker、沒有下載編譯器；FE02 啟動一個同源 Worker，編譯器來自 `/_next/static/`；沒有任何其他網站的請求 |
| 資產大小（production build） | 編譯器 3.4 MB（brotli 約 844 KB）、標準函式庫宣告 446 KB（約 37 KB）、Worker 進入點含授權 49 KB（約 14 KB），都只在 TypeScript 頁面下載 |
| 其他頁面的初始 JavaScript | 和 main 比，首頁多 3.7 KB（gzip 1.7 KB）：W11 的執行器、診斷面板與兩則失敗訊息，位在 main 本來就送到每一頁的 web-code 課程元件裡（首頁本來就載入整個 web-code 課程介面，這是既有的結構）；編譯器、檢查函式、函式庫宣告與 Worker 都是 0 |
| 失敗與復原 | 封鎖編譯器的下載：範例顯示無法載入、練習以參考解答檢查也一項都不通過；恢復後再執行即由新的 Worker 回答。Worker 被終止：該次回報已重新啟動，下一次執行正常 |
| CSP | 在 `worker-src 'self'; script-src 'self' 'unsafe-inline'`（不准 eval、不准 blob:）下編譯器正常，沒有違規事件 |
| 手機與桌面 | 以上 E2E 在 desktop-chromium 與 mobile-chromium 都通過 |
