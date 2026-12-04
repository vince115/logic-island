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
| W12（**已完成**，2026-12-04，設計與限制見 §8） | React 執行環境（框架裡的 React、`tsx` 檔案與 JSX 轉譯、`import` 由框架裡的模組登錄表回答）、多檔案的 ES 模組（FE04）、TSX 的型別檢查（`@types/react` 的宣告延遲載入到 Worker）；React 的工作在每次檢查前做完（含 Effect、`fetch` 與虛擬時鐘上的計時器） | FE-2：FE04–FE07；FE08、FE09、FE13 也建立在它上面 |
| W13（**已完成**，2026-12-04，設計、子集與限制見 §9） | 框架裡的小型測試執行器：`*.test.ts(x)` 測試檔，以 `vitest`、`@testing-library/react`、`@testing-library/user-event` 的名稱匯入本站的教學子集（`describe`／`it`／`expect`／`vi`、`render`／`screen`／`within`／`waitFor`、依角色與名稱查詢沿用 W5 的規則、user-event），手寫的型別宣告、`tests` 檢查與預覽旁的測試結果面板 | FE-3：FE08、FE09、FE12、FE13；FE15 的綜合專題 |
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

## 8. W12：ES 模組、TSX 與 React（2026-12-04 完成）

### 設計

- **資料**：`files.modules`（模組名稱 → 文字，平鋪、最多 8 個），和 `js`／`ts` 二選一；HTML 以 `<script type="module" src="main.tsx"></script>` 指定唯一的進入點（[WEB0](WEB0_WEB_CODE_CAPABILITY.md) §3）。練習的固定與可編輯檔案以模組名稱區分，變體逐一替換固定的模組。
- **檢查與轉譯（`typescript-modules-check.ts` 的 `checkModules`，Worker／Node 同一個函式）**：所有模組在 `/src/` 成為一個程式，旁邊是檢查器自己的 `/node_modules/`：`@types/react`（index、global、jsx-runtime）、`@types/react-dom`（index、client）與它們需要的 `csstype`。每個套件的 `package.json` 由程式產生、只宣告課程可以匯入的進入點（`react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`），所以其他子路徑（`react/jsx-dev-runtime`、`react-dom/server`）和其他套件一樣是 TS2307，和框架的行為一致。選項：`strict`、ES2020＋DOM＋DOM.Iterable、`module: ESNext`、`moduleResolution: Bundler`、`jsx: react-jsx`、`allowJs`＋`checkJs: false`、`isolatedModules`、`esModuleInterop`、`moduleDetection: force`（每個檔案都是模組）、`allowImportingTsExtensions`（`./cart.ts` 也可以，和 Vite 專案的 tsconfig 相同）、`noUncheckedSideEffectImports`（`import './App.css'` 也會被找不到）、`noEmit`、`skipLibCheck`。探針是模組旁邊的另一個 `.tsx` 模組（`/src/__probe-0.tsx`），可以匯入頁面的模組。每個模組另以 `transpileModule` 轉成 CommonJS，並從 source map 算出「JavaScript 的每一行來自原始檔的哪一行」，錯誤因此標在學習者的行。`script.ts` 頁面的 `checkTypeScript` 與它的選項、函式庫、解析後的快取都沒有改變（模組頁面的快取另外放在 `moduleCache`）。
- **延遲載入**：模組的檢查器（`typescript-modules-check.ts`）與它需要的 DOM 宣告、React 的宣告（`typescript-modules-libs.ts`）是另外的模組，Worker 第一次被問到模組頁面時才以 dynamic import 載入；`script.ts` 頁面的 Worker 與其他頁面不會載入（`script.ts` 頁面的 Worker chunk 只多了把模組問題轉交出去的 0.9 KB）。課程頁上，模組頁面需要的其他程式都在 `modules-frame.ts`（模組的檢查與轉譯的流程、`types` 檢查的回答與訊息、框架的模組部分、文件裡的模組登錄），課程頁第一次遇到有模組的頁面時才以 dynamic import 載入；React 的五個 production 檔（`react-runtime.ts`，以 `?raw` 從 `node_modules` 讀成文字）由它在模組用到 React 時再載入。沒有模組的頁面一開始就載入的程式只多了接上這些的幾行（見驗證紀錄）。`scheduler` 與 `csstype` 不是本站的直接相依套件，從 pnpm 的 `node_modules/.pnpm/node_modules` 讀取；測試確認它們就是 `react-dom` 與 `@types/react` 自己解析到的那一份。宣告套件（MIT）的授權文字隨 Worker 帶上（`DECLARATIONS_LICENSE`），React 檔案的授權檔頭原樣保留在框架的文件裡。
- **框架**：harness.ts 沒有改變；有模組的頁面由 `modules-frame.ts` 把模組部分插在 harness 自己的錯誤監聽器之前（沒有模組的頁面，文件與 W12 之前逐字相同，以雜湊比對確認）：CommonJS 模組登錄表、啟動進入點、錯誤的模組與行號、React 的工作計數。每個模組前面有一個一定能解析的小 script（`__liModuleAt`），以在那一行建立的 `Error` 的 stack 告訴登錄表它的程式從文件的哪一行開始，所以文件組好之後不需要再回填行號，語法錯誤也標得出模組與行。React 的 scheduler 在瀏覽器裡以 `MessageChannel`（真實時間）執行渲染與 Effect；登錄表在 `react-dom` 載入前包住 scheduler 的 `unstable_scheduleCallback`／`unstable_cancelCallback`，harness 的每次停頓（操作之後、虛擬時鐘的每個計時器之後、ready 之前、結果之前）都等到 React 沒有待做的工作（最多 1 秒）。只等「一個 macrotask 和一個畫格」不夠：Effect 依 state 重新排 `setTimeout` 的寫法，在虛擬時鐘往前走時 React 還沒渲染，下一個計時器就不存在（探針：未修改的 harness 五次都只走到 1，改後走到 3）。
- **頁面**：每個模組以檔名顯示與編輯（頁面的其他檔案在前，模組依課程寫的順序在後），`.tsx` 以 TSX 文法上色；診斷面板列出檔名、行、欄、代碼與訊息。模組頁面需要的程式載不下來時，面板顯示 W11 的「無法載入 TypeScript 編譯器（第一次使用需要網路連線）」（模組頁面本來就需要編譯器，補救的方法相同；這樣不必在每一頁多帶一則訊息）。

### 已知限制（課程作者要避開的事）

- **只有這四個進入點**：`react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`。其他 npm 套件（`react-router`、`zustand`、`axios`…）、`react-dom/server`、`react/jsx-dev-runtime` 都是 TS2307，框架裡是 `Cannot find module`。狀態管理那一課（FE09）要用 `useReducer`／Context 或自己寫的 store 教，不能 `import` 函式庫。
- **不支援**：資料夾（`./components/Button`）、`../`、CSS 檔或 CSS Modules 的 `import`（樣式寫在 `style.css`）、JSON／圖片的 `import`、dynamic `import()`、top-level `await`、`import.meta`、行內 `<script type="module">` 裡的 `import`。模組之間是 CommonJS 的語意：匯入的綁定在轉譯後讀取的是 `exports` 的屬性（大多數情況和 ES 模組相同；循環匯入依 CommonJS 的規則，未初始化的值是 `undefined` 而不是 TDZ 錯誤）。
- **JavaScript 模組不檢查型別**（`checkJs: false`）：`.js`／`.jsx` 模組裡匯入不存在的檔案，編譯器不會回報（只有執行時的錯誤），語法錯誤仍會回報。要讓 `types` 檢查有意義，模組要寫成 `.ts`／`.tsx`。
- **React 是 production 版**：React 自己丟出的錯誤是縮短的訊息（`Minified React error #…`，附 react.dev 的網址）；沒有 StrictMode 的雙重呼叫、沒有開發版的警告（缺少 `key` 不會在主控台出現警告，要用檢查驗證畫面）。測試涵蓋的是 `useState`、`useEffect`、事件、受控元件、清單與條件渲染；`useId`、Suspense、`use()`、transition、portal 沒有驗證，課程要用之前先寫檢查確認。
- **時間模型**：每次停頓最多等 React 1 秒（真實時間）。一直有新工作的頁面（例如沒有相依陣列又 `setState` 的 Effect）每個步驟都會等滿 1 秒，步驟多時整次檢查會逾時（6 秒）而全部不通過。`Date.now()` 與 `performance.now()` 不是虛擬的（和 W2 相同）。
- **錯誤的行號**：取自錯誤的 stack 裡第一個在頁面模組中的位置；錯誤發生在 React 自己的程式裡（例如回傳了物件當子元素）時沒有行號。一個模組有語法錯誤時整頁的模組都不執行（和瀏覽器的模組圖相同），主控台只有那個 SyntaxError。
- **大小**：第一個模組頁面的 Worker 多下載約 3.07 MB 的宣告（brotli 約 268 KB，DOM 宣告佔大多數）與 3.2 KB 的模組檢查器（brotli 1.4 KB），課程頁多下載模組支援 9.3 KB（brotli 3.5 KB），用到 React 時再多約 682 KB（brotli 約 96 KB）；之後的檢查重用解析過的宣告。

### 驗證紀錄（2026-12-04）

| 項目 | 結果 |
|---|---|
| 檢查器（Node） | `tests/webcode-typescript.test.ts`「checking a page's modules」與「the module pages' declarations and the worker」：選項、帶檔名的診斷、React 宣告、DOM 只在模組頁面（`script.ts` 頁面仍是 TS2584）、探針、轉譯與行號對照、快取分開且 `script.ts` 的答案不變、Worker 協定與第一次模組問題才載入宣告 |
| Chromium | `tests/webcode-runner.test.ts`「modules, TSX and React (FE-2: W12)」14 項：多模組與各種匯出、找不到的模組（TS2307＋執行時錯誤）、錯誤行號、語法錯誤停止模組圖、計數器、受控輸入（原生 value setter）、有 key 的清單、條件渲染、表單驗證（submit／Enter／按鈕）、Effect 與 `fetch` 的載入／成功／失敗、虛擬時鐘上的 `setInterval` 與「Effect 重排計時器」、TSX 型別錯誤（TS2741、TS2322、事件處理函式）、渲染錯誤的行號、模組練習與變體、瀏覽器 Worker 與 Node 的答案相同。React 的案例每次測試各跑三次，整組連續跑五次都通過 |
| 頁面元件 | `tests/webcode-lesson-dom.test.tsx`：每個模組的編輯區與檔名、只在用到 React 時載入 React、診斷面板的檔名、React 載入失敗的說明、練習送出編輯過的模組 |
| 正式建置的載入範圍（Playwright，`next start`） | `/`、`/curriculum`、WEB01、RWD01：JavaScript 請求數與 W12 之前相同（25、18、18、18），沒有 Worker，沒有其他網站的請求，沒有 W12 新增的 chunk。模組支援移到延遲載入的 `modules-frame.ts` 之後，這些頁面的 JavaScript 合計多 1,784 bytes（brotli 587、gzip 844；移動之前是 8,780 bytes）：課程元件約 1.3 KB（模組的程式碼區塊與編輯區、預覽向模組支援要求建頁、診斷面板的檔名）、`lesson.ts` 約 0.4 KB（練習合併模組、`webDocument` 接上模組部分、`withTypeScript` 把模組頁面交給模組支援、模組頁面的檢查訊息、`diagnosticLine` 的檔名），dynamic import 的對照表約 0.1 KB（多一個延遲載入的 chunk）。FE02（`script.ts` 頁面）另外多 1.2 KB：Worker 轉交模組問題 0.9 KB、編譯器 client 0.1 KB、Worker 的 dynamic import 對照表 0.2 KB；模組檢查器、宣告與 React 都不下載。在暫時加上的模組範例頁面上：預覽裡 React 渲染、Effect 的 `fetch` 由模擬伺服器回答、點擊更新 state、診斷「沒有型別錯誤。」、練習的參考解答全部通過 |

## 9. W13：框架裡的測試執行器（單元測試與元件測試，2026-12-04 完成）

FE12「前端測試：單元與元件測試」與之後的綜合專題（FE15）要讓學習者**寫測試並看到它們通過或失敗**：替純函式寫單元測試、以使用者看到的角色與名稱測試元件、決定哪些情境值得測試、用測試替身取代網路與注入的函式。測試在學習者的瀏覽器裡、在頁面的沙盒框架中執行；沒有伺服器、沒有 CDN、沒有 `eval`，也沒有加任何套件。

### 設計

- **測試檔**：模組頁面上名為 `*.test.ts`／`*.test.tsx` 的模組（`WEB_TEST_NAME`：模組名稱的規則加上 `.test`）。頁面的進入點不匯入它們；有測試檔的頁面可以沒有進入點，HTML 可以是空的或只有一個容器，模組就是被測試的程式與它的測試。進入點不能是測試檔。每頁最多 8 個一般模組（W12 的上限不變），另外最多 4 個測試檔（`TEST_FILE_LIMIT`）：FE15 的小型專案加上三、四個測試檔也放得下，W12 的頁面與測試都不受影響。
- **名稱與子集**：測試檔以 `vitest`、`@testing-library/react`、`@testing-library/user-event` 這三個名稱匯入，學習者寫的就是真實專案的寫法；執行的是本站自己寫的**教學子集**（`src/lib/webcode/tests-frame.ts`），沒有使用、也沒有複製 Vitest 或 Testing Library 的程式碼。課文與面板都要明說這一點（面板標題：「Vitest 與 Testing Library 寫法的教學子集，由本站在預覽的框架裡執行」）。
- **型別宣告**：`typescript-tests-libs.ts` 是手寫的宣告文字，宣告的恰好是這個子集：測試以 TypeScript 讀出宣告裡 `Matchers`、`Queries`、`UserEvent` 的成員，和框架實作的 matcher、查詢與 user-event 方法逐一比對。Worker 第一次被問到有測試檔的頁面時才以 dynamic import 載入它們（`script.ts` 頁面與沒有測試檔的模組頁面不載入）；檢查器只對有測試檔的頁面把它們放進自己的 `node_modules`，其他頁面匯入 `vitest` 仍是 TS2307，和框架的登錄表一致。子集以外的 matcher、查詢、選項或方法是型別錯誤（TS2339、TS2551、TS2353），不會變成默默通過的測試。
- **延遲載入**：框架的測試部分、`tests` 檢查的判定與預覽旁的面板是一個 chunk（`components/curriculum/webcode-tests.tsx`，它引用 `tests-frame.ts`），模組支援（`modules-frame.ts`）第一次遇到有測試檔的頁面時才以 dynamic import 載入；`prepare` 把它交給課程頁（面板），`run` 用它回答 `tests` 檢查。沒有測試檔的頁面（包括 W12 的模組頁面）不載入它。課程頁一開始就載入的程式只多了接上面板的幾行（見驗證紀錄）。
- **框架裡的執行**：有測試檔的頁面，模組支援把測試部分（`HARNESS_TESTS`，一行，和 harness 相同的寫法規則）插在模組部分之後。頁面載入完成、回報 ready 之前：頁面自己的 body 內容先移開，依課程列出的順序載入每個測試檔，依宣告順序執行測試；每個測試之後卸載並移除 `render` 的元件；每個檔案之後還原 `vi.spyOn`、清空 body；每個檔案拿到頁面模組的新實例（像 Vitest 的檔案隔離；React 共用一份）。最後把頁面放回，頁面原本的模組實例也放回，頁面照常可以操作。之後的步驟照常執行。
- **時間（不需要 `vi.useFakeTimers`）**：測試在頁面的虛擬時鐘上執行；預覽的頁面用真實時鐘，測試期間換成虛擬計時器，結束後還原。測試在等待、而且沒有其他事在進行（沒有進行中的 user-event 操作、React 沒有待做的工作）時，時鐘直接走到下一個計時器或下一次 `waitFor` 重試的時間：`await new Promise(r => setTimeout(r, 3000))`、模擬伺服器的延遲與 `findBy*` 都不用真實時間。所以不需要、也沒有 `vi.useFakeTimers`／`vi.advanceTimersByTime`。
- **限制時間**：每個測試（含它的 `beforeEach`／`afterEach`）最多 5000 ms 虛擬時間（和 Vitest 預設的 testTimeout 相同）與 2000 ms 真實時間；時鐘上沒有任何可等的東西（沒有計時器、沒有 `waitFor`）時，再等 500 ms 真實時間就以「等不到的東西」逾時。全部測試共用 4000 ms 真實時間，之後還沒開始的測試以「沒有執行」失敗（檢查框架本身 6 秒逾時）。`waitFor`／`findBy*` 預設最多 1000 ms、每 50 ms 重試（虛擬時間，和 Testing Library 的預設相同）。不會結束的同步迴圈由迴圈保護（WEB0 §5）停止，那個測試失敗。
- **React：act 的替代**：production 版 React 沒有 `act`。`render`、`rerender`、`unmount` 與每個測試後的清除，在呼叫期間攔下 React scheduler 的工作與 React 以 `queueMicrotask` 排的根排程（測試部分在 React 載入前包住這兩者），回傳前同步做完：Effect 與 Effect 造成的更新在 `render` 回傳時都已經在畫面上，和 Testing Library 的 `render` 一樣可以馬上斷言。元件丟出的錯誤（React 交給 `reportError` 的未捕捉錯誤）改由 `render` 丟出，`expect(() => render(<Boom />)).toThrow('boom')` 成立。user-event 的每個操作之後等 React 做完（W12 的 `reactDone`）。
- **user-event 重用 harness**：`click` 送出 pointerdown／mousedown、移動焦點、pointerup／mouseup 與 `click()`（停用的控制項什麼都不收到）；`type` 先點擊、把游標移到尾端，再逐字：keydown、keypress、以原生的 value setter 改值、`input` 事件（React 的 onChange）、keyup，遵守 `maxLength`、`readOnly`、`disabled`；`{Enter}`、`{Backspace}`、`{Delete}`、`{Tab}`、`{Escape}`、`{ArrowDown}`… 以 `{名稱}` 表示，`{{`、`[[` 是括號本身。`keyboard` 作用在目前有焦點的元素；Enter／Space 的預設動作（啟動按鈕、隱式送出表單、勾選核取方塊）、`clear`、`selectOptions`（單選）與 `tab` 由 harness 既有的 `key`、`input`、`select`、`tab`（W5）操作執行（測試部分把 harness 找元素的函式指向那個元素）。
- **查詢**：角色與無障礙名稱就是 W5 的 `roleOf`／`accessibleName`（沒有第二份實作）；和 Testing Library 一樣略過 `hidden`、`aria-hidden="true"`、`display: none` 與 `visibility: hidden` 的元素。`getByText` 比對元素**自己的**文字節點（空白合併後完全相等，或 RegExp）；`getByLabelText` 看 `<label>`（`for` 或包住控制項）、`aria-labelledby` 與 `aria-label`；`getByPlaceholderText`、`getByTestId` 看屬性。`getBy*` 找不到時列出頁面上的角色與名稱（角色查詢）或 DOM 大綱，找到多個時建議 `getAllBy*`。
- **失敗訊息**：英文，模仿 Vitest 與 Testing Library 的寫法（`expected 5 to be 4 // Object.is equality`、`expected "spy" to be called 1 times, but got 0 times`、`Unable to find an accessible element with the role "button" and name "送出"`），但不是它們的原文，課文不要說成「Vitest 會顯示」。每則訊息附上測試檔與行號（「（sum.test.ts 第 6 行）」，由 W12 的行號對照換算；`findBy*`／`waitFor` 逾時標在呼叫它的那一行）。
- **`tests` 檢查**：`{ check: 'tests', pass: true | false, min?, name?, label }`（WEB0 §3）。模組支援執行頁面時多帶一個步驟取回框架的報告，再以 `testsResult` 回答每個 `tests` 檢查；執行結果也帶著報告（`WebRun.tests`）。`pass: false` 讓「學習者的測試抓得到錯誤」可以檢查：變體換上有錯的模組，步驟寫 `{ check: 'tests', pass: false, label: '你的測試抓得到「…」這個錯誤' }`。
- **面板**：預覽旁的「測試結果」（`role="status"`，名稱「標題：測試結果」），內容來自預覽框架自己執行的那一次（WEB0 §6）。

### 子集（宣告與實作逐一相同）

| 模組 | 內容 |
|---|---|
| `vitest` | `describe`（可巢狀；callback 在載入檔案時同步執行，不能是 async）、`it`／`test`（同步或 async）、`.skip`、`.only`（只在同一個檔案裡作用）、`beforeEach`、`afterEach`（依 suite 由外到內、由內到外）、`expect`、`vi` |
| `expect` 的 matcher | `toBe`（`Object.is`）、`toEqual`（深層，忽略值為 `undefined` 的屬性）、`toStrictEqual`、`toBeTruthy`、`toBeFalsy`、`toBeNull`、`toBeUndefined`、`toBeDefined`、`toContain`（陣列以 `===`、字串為子字串）、`toHaveLength`、`toBeGreaterThan`、`toBeLessThan`、`toThrow`（不帶參數、訊息包含的文字或 RegExp；搭配 `.rejects` 時看拒絕的原因）、`toMatch`、`toHaveBeenCalled`、`toHaveBeenCalledTimes`、`toHaveBeenCalledWith`（以 `toEqual` 比對任一次呼叫）；`.not`、`.resolves`、`.rejects`（要 `await`） |
| DOM matcher（jest-dom 的名稱） | `toBeInTheDocument`（`null` 搭配 `.not` 成立）、`toHaveTextContent`（空白合併後包含，或 RegExp）、`toBeDisabled`、`toBeEnabled`（`:disabled`，含停用的 `fieldset`）、`toHaveAttribute`、`toHaveValue`（`type="number"` 是數字、多選的 `select` 是陣列）、`toBeChecked`（核取方塊、選項按鈕與 `role` 為 checkbox／radio／switch 的 `aria-checked`）、`toHaveFocus`、`toBeVisible`（在文件裡，自己與祖先都不是 `hidden`、`display: none`、`visibility: hidden`、`opacity: 0`，不在關閉的 `details` 裡） |
| `vi` | `vi.fn(實作?)`：`mockReturnValue`、`mockResolvedValue`、`mockImplementation`（後設定的生效）、`.mock.calls`、`mockRestore`；`vi.spyOn(物件, 方法)`：預設呼叫原本的方法，`mockRestore` 放回原本的方法，測試檔結束時自動還原 |
| `@testing-library/react` | `render(<C />)`（在 `document.body` 加一個新的 `div`，回傳 `{ container, unmount, rerender }`，每個測試後自動清除）、`screen`、`within(元素)`、`cleanup`、`waitFor(callback, { timeout?, interval? })`；查詢 `getBy`／`getAllBy`／`queryBy`／`queryAllBy`／`findBy`／`findAllBy` × `Role(role, { name? })`、`Text`、`LabelText`、`PlaceholderText`、`TestId`（文字是完全相等的字串或 RegExp） |
| `@testing-library/user-event` | 預設匯出 `userEvent.setup()`，回傳的物件有 `click`、`type`、`clear`、`keyboard`、`selectOptions`、`tab({ shift? })`，都回傳 Promise（要 `await`） |
| 網路 | 頁面的模擬伺服器（`setup.api`）在測試裡照常回答 `fetch`；延遲走虛擬時鐘 |

### 已知限制（課程作者要避開的事）

- **不是 Vitest**：沒有 snapshot、`vi.mock`（模組替換）、`vi.useFakeTimers`／`vi.advanceTimersByTime`（不需要：時間自己前進）、`beforeAll`／`afterAll`、`it.each`、`it.todo`、測試的逾時參數、`expect.any`／`expect.objectContaining`、`toBeCloseTo`、`toBeGreaterThanOrEqual`、`toHaveBeenLastCalledWith`、`toHaveProperty`、`mockReturnValueOnce`、`mockClear`／`mockReset`、全域的 `describe`／`it`（一定要從 `vitest` 匯入）。寫了是型別錯誤；`describe` 的 async callback 在執行時報錯。
- **不是 Testing Library**：沒有 `fireEvent`、`render` 回傳的查詢（要用 `screen`；`const { getByText } = render(…)` 是型別錯誤）、`getByAltText`／`getByTitle`／`getByDisplayValue`、查詢的 `exact`、`level`、`hidden` 等選項與函式 matcher、`screen.debug`、`act`、`renderHook`。字串比對完全相等：要比對一部分就用 RegExp（`getByText(/目前是/)`）。角色與名稱是 W5 的簡化規則：例如 `heading` 沒有 `level`，`section`／`form` 要有名稱才是 region／form。
- **元素自己的文字**：`<p>目前是 <b>{n}</b></p>` 的 `p` 自己的文字只有「目前是」，`getByText('目前是 0')` 找不到（Testing Library 也是如此）；用 `toHaveTextContent` 檢查整段文字，或把數字放在自己的元素上查詢。
- **user-event**：沒有 `hover`、`dblClick`、`pointer`、`upload`、`paste`、修飾鍵（`{Shift>}`）與 `[KeyA]` 這種按鍵代碼（執行時丟出錯誤，說明它不在子集裡）、`delay` 等 `setup` 選項；`contenteditable` 不能 `type`；`{ArrowDown}` 這類鍵只送出 keydown／keyup（移動游標、改變 `select` 的選項不會發生；選項用 `selectOptions`），`{Escape}` 和 harness 的 `key` 操作一樣會請強制回應的對話框關閉（WEB0 §3）；`type`／`keyboard` 從游標的位置插入（`type` 先移到尾端）。`type="number"` 欄位照瀏覽器的做法記住目前打的文字（FE13 回報後修正，2026-12-04）：`type(el, '-5')`、`'1.5'`、`'1e3'` 得到 -5、1.5、1000，每個按鍵之後頁面讀到的值也和 Chromium 實際逐鍵輸入相同（`-` 時是空字串、`1.` 時是 1、`1e` 時是空字串）；React 只在讀到的值改變時呼叫 onChange，和瀏覽器一樣。
- **同一個框架**：測試和頁面在同一個 `window`：`localStorage`、Cookie 與模擬伺服器的請求紀錄（`request` 檢查）在測試檔之間不重設；測試留下的計時器在之後的測試繼續走；`Date.now()` 不是虛擬的（不要用它斷言經過的時間，W2 的限制）；`requestAnimationFrame` 是真的。測試的 `console` 輸出出現在頁面的主控台；範例的「沒有未捕捉錯誤」規則照常適用（失敗的斷言不寫主控台，未處理的 rejection 會）。
- **`pass: false` 一定要搭配 `pass: true`**：無法載入的測試檔或空的測試檔也會讓 `pass: false` 成立（測試執行失敗），所以練習的主要步驟要有 `{ check: 'tests', pass: true, min: … }`，`pass: false` 只放在換上有錯模組的變體裡。`min` 擋住「只寫一個什麼都不斷言的測試」的答案。
- **測試替身**：`vi.fn()` 不能替換模組；要替換的函式以參數或 props 注入（`<Books load={vi.fn().mockResolvedValue([...])} />`），網路用 `setup.api`（變體可以換一份伺服器資料或壞掉的伺服器）。
- **例子**：`await new Promise(r => setTimeout(r, 6000))` 逾時（超過 5000 ms 虛擬時間）；`await new Promise(() => {})` 約 0.5 秒後逾時；`findByText` 等一個延遲 1500 ms 的回應會失敗（預設只等 1000 ms，用 `waitFor(…, { timeout: 2000 })`）；測試裡呼叫頁面的進入點模組（`import './main'`）會因為 body 是空的（沒有 `#root`）而無法載入，和真實的測試環境一樣。

### 同一批的兩個引擎修正（課程寫手回報）

- **`./cart.js` 找得到 `cart.ts`**：TypeScript 的 bundler 解析與 Vite 都把相對路徑的 `.js` 對到 `.ts`／`.tsx`（`.jsx` 對到 `.tsx`），編譯器因此接受 `import { total } from './cart.js'`，框架的模組登錄表之前卻找不到。登錄表現在先找名稱本身（頁面真的有 `cart.js` 就用它，和 Vite 相同），找不到時再試 `.ts`、`.tsx`；都沒有的仍是 `Cannot find module './carts.js' from 'main.ts'`。測試：`tests/webcode-runner.test.ts`「an import of ./cart.js finds cart.ts …」。
- **模擬伺服器的 `fetch` 認得 `AbortSignal`**：FE08 以 `AbortController` 在 Effect 的 cleanup 中止上一個請求，是真實瀏覽器裡正確的解法，之前卻因為被中止的請求仍然回答而檢查不通過。行為與限制見 WEB0 §3 的 `api` 與 §8；被中止的請求在預覽的請求清單顯示「已取消」（狀態 -2）。沒有傳 signal 的頁面行為不變：把這段程式換回原本的，每一份文件都和 W12 逐字相同。測試：`tests/webcode-runner.test.ts`「an AbortSignal on the pretend server (FE-3)」：已中止的 signal、延遲中中止、`sw.js` 轉送的請求、React Effect 裡以 cleanup 解決的競態（三次；沒有 cleanup 的版本慢的回應會蓋掉快的）、請求的次數。

### 驗證紀錄（2026-12-04）

| 項目 | 結果 |
|---|---|
| Chromium | `tests/webcode-runner.test.ts`「a test runner in the frame (FE-3: W13)」15 項：純函式的測試在正確與有錯的實作上（訊息標出測試檔與行）、每個 matcher 與 `.not`／`.resolves`／`.rejects`、失敗訊息（26 種）、DOM matcher、依角色與名稱、文字、標籤、placeholder、test id 查詢與找不到／找到多個的訊息、受控表單上的 `click`／`type`（逐字經過 onChange、`maxLength`）／`keyboard`／`selectOptions`／`clear`／`tab`、`fetch` 之後的 `findBy*` 與 `waitFor`（虛擬時鐘，太慢的伺服器讓 `findBy` 失敗）、`vi.fn`／`vi.spyOn`（檔案結束時還原）、`render` 的 act 替代（Effect 連鎖更新、元件丟出的錯誤）、測試之間與檔案之間的隔離（頁面自己的內容移開又放回、照常可操作）、無法載入的測試檔（找不到的模組、語法錯誤、`describe` 裡的錯誤、async 的 `describe`、沒有測試）、逾時（永遠等不到、虛擬時間太長、不停的 interval、迴圈保護）、`.skip`／`.only` 與 `name`／`min`、預覽裡的測試（之後真實計時器回來）、兩種練習的參考解答、起始內容、常見錯誤與有錯的變體（替函式寫測試；替元件寫測試：沒有名稱的按鈕、壞掉的點擊，以及順序不同、行為相同的版本仍然通過）。React 的案例每次各跑三次；這一組單獨連續跑四次、在兩次完整測試裡各一次，都通過 |
| Node | `tests/webcode-typescript.test.ts`「test files and the test API's declarations (FE-3: W13)」：子集裡的一切型別正確、子集以外是 TS2339／TS2551／TS2353／TS2345、只有測試頁面拿到宣告（其他頁面 TS2307）、宣告與實作逐一相同（26 個 matcher、5 種 × 6 個查詢、6 個 user-event 方法、三個模組的匯出）、Worker 才以 dynamic import 載入宣告；`tests/webcode-lesson.test.ts`：測試部分只在有測試檔的頁面、緊接在模組部分之後；模組支援載入測試支援、多帶取回報告的步驟、以報告回答；`tests` 的判定（含沒有報告與執行器出錯兩種都不通過）；驗證規則；`tests/webcode-lesson-dom.test.tsx`：面板（狀態區域的名稱、每個測試、訊息、摘要、無法執行的檔案、執行與檢查後更新）、沒有測試檔的模組頁面不載入測試支援、被中止的請求顯示「已取消」；`tests/webcode-capability.test.ts`：有測試頁面的課通過驗證與發布閘門，既有課程沒有測試檔 |
| 完整測試（JDK 在 PATH） | 175 個測試檔、5279 項：5270 通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`），0 失敗。tsc 0 個錯誤、ESLint 0 個錯誤、production build 成功（294 個靜態頁面） |
| 文件不變 | 所有既有課程的範例、練習、起始內容、常見錯誤與變體的文件（檢查與預覽兩種，共 2306 份）與兩個 W12 模組頁面：把同一批的兩個修正（`fetch` 的 `AbortSignal`、登錄表的 `.js` 解析）換回原本的程式後，sha256 和 W12 完全相同；沒有測試檔的頁面文件裡沒有測試部分 |
| 新增的延遲載入 chunk（raw／brotli） | 測試支援（面板、框架的測試部分、判定）56,577／14,127 bytes，面板的 CSS 968／346：只有有測試檔的頁面載入。測試 API 的宣告 8,832／2,337：Worker 第一次被問到有測試檔的頁面時才載入。測試部分的原始碼以文字放在 chunk 裡（和 harness 一樣，註解在執行時才去掉），所以比壓縮後的程式大 |
| 既有延遲載入 chunk 的變化 | 模組支援 9,285 → 10,196（brotli 3,462 → 3,766；`.js` 解析、測試頁面的接點與測試支援的載入對照）：W12 的模組頁面多下載 911 bytes；模組檢查器 3,218 → 3,301（認得測試檔）；Worker 進入點 51,214 → 51,625 與它的 dynamic import 對照 550 → 651（第一次測試頁面才載入宣告）：TypeScript 頁面多下載約 0.5 KB |
| 初始 JavaScript（Playwright，`next start`，和 W12 的 build 比） | `/` 586,044 與 `/curriculum` 549,254 bytes：+0。WEB01、FE02 與 FE03（同一個課程頁路由，W12 的模組頁面、W13 的測試頁面也是）：+995 bytes（brotli +280、gzip +289），其中 W13 本身 +98（課程元件接上面板 +67、`lesson.ts` 的 `tests` 失敗訊息 +31），其餘是 `AbortSignal` 修正（harness 的 `fetch` +871，含它的註解；請求清單的「已取消」+20）。另外有兩個既有模組（`shownText` 與課程元件的 CSS 類別對照）因為測試 chunk 也用到，被打包工具移到另一個初始 chunk，這幾頁仍然載入它們，大小不變。沒有任何頁面多一個 Worker，也沒有其他網站的請求 |
| 載入範圍（暫時加上範例的 build） | FE03 加上暫時的 W12 模組範例：載入模組支援、檢查器、宣告與 React，不載入測試 chunk、測試宣告與面板。FE01 加上暫時的測試範例：載入測試 chunk、它的 CSS 與測試宣告，面板顯示「1 個測試：1 個通過、0 個失敗 ✓ 通過：sum > adds」。兩個暫時範例在量測後移除，FE01、FE03 與原本的檔案逐位元組相同 |

### FE13 回報的四項與數字欄位（2026-12-04）

| 項目 | 做法與驗證 |
|---|---|
| Escape 與強制回應的對話框 | `key` 操作的 Escape（`keydown` 沒被取消時）對最上層的強制回應對話框送出可取消的 `cancel`，沒被取消就 `close()`；`open` 屬性開的對話框不受影響（WEB0 §3）。測試：純 DOM（`cancel` 被取消時保持開著、`keydown` 被取消時什麼都不問、關閉後焦點回到開啟它的按鈕）與 React 的 `onCancel`／`onClose`（有無 `preventDefault`，三次） |
| 由內容組成的名稱 | 依 Chromium 的接法：文字與行內元素直接相連，區塊層級、`<br>`、`aria-label` 的部分，以及有文字的 inline-block 與圖片前後加空白，沒畫出來的不算（WEB0 §3 `name`）。以 Chromium 自己的無障礙樹（CDP `Accessibility.getPartialAXTree`）逐例比對 38 個案例，37 個相同，唯一的差異是 W5 的角色規則（清單項目由內容命名），不是接法 |
| 強制回應對話框裡的 Tab | 對話框外 inert：Tab 與 Shift+Tab 只在對話框裡移動並繞回，略過 `tabindex="-1"` 與停用的元素；關閉後回到頁面的順序（不模擬瀏覽器自己介面的那一站，WEB0 §3） |
| `:focus` | 不改：在有焦點的視窗裡框架真的取得焦點，`:focus`／`:focus-visible` 與 `activeElement` 一致（測試）；視窗在背景時框架沒有系統焦點，`:focus` 不成立（有畫面的 Chromium 實測），頁面無法替視窗取得焦點。驗證拒絕以 `:focus*` 選元素的步驟，「焦點在哪裡」用 `focus` 檢查（WEB0 §8） |
| 數字欄位的 `type` | 照瀏覽器記住打到一半的文字：`-5`、`1.5`、`1e3` 得到 -5、1.5、1000，每個按鍵之後讀到的值與 Chromium 實際逐鍵輸入相同；React 的受控欄位只在值改變時收到 onChange（與瀏覽器相同） |
| 既有課程 | 所有 WEB／RWD／MOB／FE 課在 Chromium（兩種捲軸）照常通過；32 個 `name` 檢查（WEB13、WEB15、RWD11、MOB02、MOB03、MOB11、MOB13）沒有一個依賴舊的空白 |
| 完整測試（JDK 在 PATH） | 175 個測試檔、5286 項：5277 通過、9 項略過（需要私有題庫），0 失敗；tsc、ESLint 0 個錯誤；production build 成功 |
| 大小 | harness 在每一頁的文件裡，課程頁的初始 JavaScript 多 2,187 bytes（brotli 668；harness 以文字帶著註解）；首頁與 `/curriculum` 不變（那裡的 web-code 介面本來就延遲載入）。測試 chunk 56,577 → 57,638 bytes（數字欄位） |
