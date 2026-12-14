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
| W14（**已完成**，2026-12-04，設計、規則與限制見 §10） | Next.js 的三堂課不可能在框架裡執行：以**明說的模型**教（由檔案樹推出路由與版面、Server／Client 邊界、靜態／動態／串流的渲染、建置報告與送到瀏覽器的程式）；串流 UI 以模擬伺服器的分段回應示範（`setup.api` 的 `stream`） | FE-4：FE10、FE11、FE14、FE15 |
| W14b（**已完成**，2026-12-04，見 §10 的 W14b） | async Client Component 的模型錯誤、站內普通 `<a>` 的整頁載入、每次呼叫不同的回答 `responses`、模組頁面的 `for await`、`request` 檢查的串流狀態 `state` | FE-5：FE14、FE15（FE10 的練習隨之調整）；前端開發島 15 堂全部完成 |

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
- **限制時間**：每個測試（含它的 `beforeEach`／`afterEach`）最多 5000 ms 虛擬時間（和 Vitest 預設的 testTimeout 相同）與 2000 ms 真實時間；時鐘上沒有任何可等的東西（沒有計時器、沒有 `waitFor`）時，每隔 10 ms 看一次，連續 50 次都沒有動靜就以「等不到的東西」逾時（兩次之間有程式用 `MessagePort` 送出訊息就算有動靜：把工作切成小段的程式是這樣接力的；React 自己排的工作本來就會等）。全部測試共用 4000 ms 真實時間，之後還沒開始的測試是「沒有執行」（檢查框架本身 6 秒逾時）。用完真實時間的測試不算失敗也不算抓到錯誤：檢查是「沒有檢查完」（WEB0 §3，2026-12-12）。`waitFor`／`findBy*` 預設最多 1000 ms、每 50 ms 重試（虛擬時間，和 Testing Library 的預設相同）。不會結束的同步迴圈由迴圈保護（WEB0 §5）停止，那個測試失敗。
- **React：act 的替代**：production 版 React 沒有 `act`。`render`、`rerender`、`unmount` 與每個測試後的清除，在呼叫期間攔下 React scheduler 的工作與 React 以 `queueMicrotask` 排的根排程（測試部分在 React 載入前包住這兩者），回傳前同步做完：Effect 與 Effect 造成的更新在 `render` 回傳時都已經在畫面上，和 Testing Library 的 `render` 一樣可以馬上斷言。元件丟出的錯誤（React 交給 `reportError` 的未捕捉錯誤）改由 `render` 丟出，`expect(() => render(<Boom />)).toThrow('boom')` 成立。user-event 的每個操作之後等 React 做完（W12 的 `reactDone`）。
- **user-event 是非同步的**（FE12 回報後修正，2026-12-04）：每個操作（`click`、`type`、`clear`、`keyboard`、`selectOptions`、`tab`）被呼叫時不做任何事，等測試自己的同步程式結束（下一個 microtask）才開始，和真的 user-event 一樣要 `await`：忘了 `await` 就馬上斷言的測試看到的是操作之前的畫面而失敗；`await` 的寫法和之前完全相同。虛擬時鐘從呼叫的那一刻起等它做完；它之後丟出的錯誤標在測試呼叫它的那一行。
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
| `:focus` | 2026-12-12 起（FIX-FOCUS）：焦點留在框架裡，頁面的 `:focus*` 規則照著套用，不受視窗在不在前景影響（WEB0 §8）。驗證仍拒絕以 `:focus*` 選元素的步驟，「焦點在哪裡」用 `focus` 檢查 |
| 數字欄位的 `type` | 照瀏覽器記住打到一半的文字：`-5`、`1.5`、`1e3` 得到 -5、1.5、1000，每個按鍵之後讀到的值與 Chromium 實際逐鍵輸入相同；React 的受控欄位只在值改變時收到 onChange（與瀏覽器相同） |
| 既有課程 | 所有 WEB／RWD／MOB／FE 課在 Chromium（兩種捲軸）照常通過；32 個 `name` 檢查（WEB13、WEB15、RWD11、MOB02、MOB03、MOB11、MOB13）沒有一個依賴舊的空白 |
| 完整測試（JDK 在 PATH） | 175 個測試檔、5286 項：5277 通過、9 項略過（需要私有題庫），0 失敗；tsc、ESLint 0 個錯誤；production build 成功 |
| 大小 | harness 在每一頁的文件裡，課程頁的初始 JavaScript 多 2,187 bytes（brotli 668；harness 以文字帶著註解）；首頁與 `/curriculum` 不變（那裡的 web-code 介面本來就延遲載入）。測試 chunk 56,577 → 57,638 bytes（數字欄位） |

### FE12 回報：沒有 await 的 user-event（2026-12-04）

| 項目 | 做法與驗證 |
|---|---|
| 問題 | 之前的子集在呼叫 `user.click(el)` 時就把點擊做完，所以忘了 `await` 的測試也會通過，真實的 user-event 卻會失敗（它的操作是非同步的） |
| 修正 | `tests-frame.ts` 的 `userAction`：操作從下一個 microtask 才開始；呼叫時就讓虛擬時鐘等它（`busy`），並記下呼叫的位置給之後的錯誤訊息。`await` 的操作行為不變 |
| 驗證 | `tests/webcode-runner.test.ts`「user-event actions are asynchronous, as in the library (FE12)」（三次）：沒有 `await` 的 `click` 之後馬上斷言失敗（`Unable to find an element with the text: 目前是 1`，標在測試的行）、有 `await` 的通過、沒有 `await` 的 `type` 失敗（`expected <input value=""> to have value '小安'`）。W13 的 17 項與 W14 的 19 項連續跑三次都通過；所有 web-code 課與完整測試見報告。這份副本沒有 FE12；FE12 的草稿每個操作都有 `await`，行為不受影響 |

## 10. W14：Next.js App Router 的明說模型與串流回應（2026-12-04 完成）

FE10「Next.js App Router：路由與版面」、FE11「Server／Client Components 與渲染策略」、FE14「串流 UI 與 AI 介面」與綜合專題 FE15 要讓學習者在課程頁裡寫一個 Next.js 的 app 並看到結果。Next.js 需要 Node 伺服器與建置，不能在沙盒框架裡執行（§5 的決定）：框架執行的是**本站自己寫的模型**，依照專案安裝的 Next.js（16.4.5）附的文件 `node_modules/next/dist/docs` 的規則，用頁面自己的 React 畫出 Client Component 的部分。面板標題與課文都明說它是模型（「本站依 Next.js 文件寫的教學模型，不是 Next.js 本身」）。

模型依「**沒有 Cache Components**」的規則：本專案的 `next.config.ts` 沒有開 `cacheComponents`，`dynamic`、`dynamicParams`、`revalidate` 這些區段設定也只在這個模式存在（`03-api-reference/03-file-conventions/02-route-segment-config/index.md` 的版本紀錄）。用 `create-next-app` 新建的專案預設會開 Cache Components（`01-getting-started/08-caching.md`），那時建置表多一個 ◐、`<Suspense>` 外讀取請求資料會是建置錯誤，模型不涵蓋；課文要說明這一點。

### 設計

- **Next app 頁面**：模組頁面（W12）的模組放在資料夾裡：`app/`（路由）、`components/`、`lib/`，例如 `app/layout.tsx`、`app/books/[id]/page.tsx`、`components/AddToCart.tsx`、`lib/books.ts`。**偵測**：有一個模組在 `app/` 底下就是 Next app 頁面（`isNextApp`；只有 Next app 頁面的模組名稱可以有資料夾，所以兩者一致）。**驗證**（`next-model.ts` 的 `nextPageProblems`、`nextNameProblems`，`webContentProblems` 呼叫）：每個模組都在這三個資料夾裡；資料夾名稱是一般名稱、`[id]`、`[...slug]`、`(group)` 或 `_private`；有根 layout `app/layout.(tsx|ts|jsx|js)` 與至少一個 page；兩個 page 不能是同一個路由；不能有模型不執行的檔案慣例（`error`、`template`、`route`、`default`、`global-error`、`middleware`／`proxy` 等）、測試檔、`script.js`／`script.ts`、進入點標籤；HTML 是空的（根 layout 決定文件）；最多 16 個模組（`NEXT_MODULE_LIMIT`；W12 頁面仍是 8 個）。W12／W13 的頁面名稱照舊平鋪，有資料夾的名稱在它們那裡仍是錯的。
- **型別檢查**：檢查器（`checkModules`）對 Next app 頁面多給三樣東西：`next` 套件的手寫宣告（`typescript-next-libs.ts`：`next` 的 `Metadata`、`next/link`、`next/navigation`、`next/headers`，恰好是模型實作的子集），`@/` 別名（`paths: { '@/*': ['/src/*'] }`，等於 Next 專案 tsconfig 的 `"@/*": ["./*"]`），以及 Next.js 依路由產生的 `PageProps<'/books/[id]'>`、`LayoutProps<'/books'>`（依頁面的 page 與 layout 檔產生的全域型別，`params` 是 Promise）。Worker 第一次被問到 Next app 頁面時才以 dynamic import 載入這些宣告；其他頁面匯入 `next/link` 或 `@/x` 仍是 TS2307，和框架一致。
- **框架裡的模型**（`next-frame.ts` 的 `HARNESS_NEXT`，插在 harness 的模組部分之後；寫法規則與 harness 相同）：
  - **兩個模組圖**：每個模組最多載入兩次，一次給伺服器的模組圖、一次給瀏覽器的模組圖（Next.js 為每個用到它的模組圖各編譯一次）。伺服器的模組圖匯入 `'use client'` 模組時拿到的是 client reference：渲染它就是在瀏覽器畫那個 Client Component，在伺服器呼叫它是 React 的錯誤。伺服器端的 `react` 是 react-server 版的 API（只有 Client Component 能用的 API 會丟出 Next.js 的建置錯誤），模組的 `fetch` 是伺服器的（見下），`console` 在請求時寫到頁面的主控台、每一行前面標「[伺服器]」，在建置時則是建置的輸出（只列在建置報告裡）。瀏覽器的模組圖裡一切都是瀏覽器的。Next app 頁面的模組因此以 `require, module, exports, process, fetch, console` 為參數（`modules-frame.ts` 的 `NEXT_PARAMS`）。
  - **伺服器端的渲染**：模型自己呼叫 Server Component（`async` 的就 await），Client Component 保留成 React 元素：它的 props 先依 React 的序列化規則檢查並複製（`Date`、`Map`、`Set`、陣列、一般物件、元素、Promise 可以；函式、class 的實例、不是 `Symbol.for` 的 symbol 是 React 的錯誤）；Server Component 畫出的元素若有函式 prop（`onClick`）是 React 的「Event handlers cannot be passed to Client Component props.」。之後由頁面的 React 把 Client 的部分畫進框架的 body：根 layout 的 `<html>` 與 `<body>` 的屬性（`lang`、`className`…）設到框架的文件上，`<body>` 的子元素（與 `<head>` 的，React 19 會把 `<title>` 等提升到 head）由 React 畫進 `document.body`。所以 DOM 樹是 app 自己的樣子：`body > nav, main…`。
  - **版面與導覽**：layout 拿到的 `children` 是一個佔位元件（區段的 slot，相當於 Next.js 傳給 layout 的 layout router），slot 的內容由模型的路由器 store 提供。用戶端導覽（`<Link>`、`router.push`、`navigate` 操作）保留兩個路由共用的 layout：它們不再渲染，狀態保留；從第一個不同的區段往下，新路由的 slot 取代舊的。slot 的 key 是它底下各區段（含 params 的值）：`/books/1` 到 `/books/2` 時 `[id]` 那一段重新掛載（state 從頭開始），search params 不會。網址列的「重新載入」是瀏覽器網址列的重新載入：整個 app 重新掛載。
  - **串流**：`loading.tsx` 包住它那一段的內容（在那一段的 layout 之下、not-found 之上），Server Component 裡的 `<Suspense>` 包住它的 children，各成一個區域。回應在「任何未完成區域之外的部分」都好了時提交，而且是在時鐘的這一輪結束時（只等 microtask 的內容那時已經好了，不會閃一下 fallback）：內容還沒好的區域先顯示 fallback，內容一好就換上（頁面的時鐘：檢查裡是 `wait` 讓伺服器的請求得到回應的時候）。這個替換由模型自己做；React 自己的 Suspense（會把顯示延後 300 ms，見限制）留給 Client Component。
  - **not-found**：`notFound()` 丟出錯誤，最近的 `not-found.tsx`（丟出處以上；同一段的 layout 在它外面）取代那一段；都沒有時是 Next.js 預設的 404 畫面（`<h1>404</h1>` 與「This page could not be found.」，在根 layout 裡；文字取自安裝的 `next/dist/client/components/builtin/not-found.js`）。還沒串流時回應是 404；已經顯示過 fallback 之後維持 200。網址沒有符合的路由、或 `dynamicParams = false` 不接受的參數，是根 not-found（404）。
  - **建置**（在頁面載入前做完，不佔頁面的時鐘）：讀每個路由各段的區段設定；動態路由向它的 page 要 `generateStaticParams`；每個靜態路由與每組列出的參數都完整渲染一次，伺服器的請求立刻得到回應（建置的請求列在報告裡，不算頁面的請求）。建置時讀取 `cookies()`、`headers()`、`searchParams`，或 `fetch` 帶 `{ cache: 'no-store' }`（或 `next: { revalidate: 0 }`），路由就是 ƒ；`dynamic = 'force-dynamic'` 與 `revalidate = 0` 也是；`dynamic = 'force-static'` 讓 `cookies()`、`headers()`、`searchParams` 在建置時是空的。動態區段沒有 `generateStaticParams` 的路由在請求時才產生。預先產生的路徑造訪時立刻顯示（不再發請求）。
  - **伺服器的 `fetch`**：請求時是模擬伺服器的一個請求（請求清單標「伺服器」）；同一次渲染裡相同 URL 與選項的 GET（沒有 signal）只發一次，每個呼叫拿到一份 clone；相對網址會失敗（`TypeError: Failed to parse URL from /api/books`，Node 的行為：Server Component 在 Node 裡執行）。
  - **報告**：建置報告、模型找到的錯誤、每次回應的網址與狀態、目前的網址、送到瀏覽器的模組，隨 harness 的每則訊息送出（`next`）；`route`、`client`、`model-error` 檢查的原始結果帶著那一步當下的報告副本，由 Next 支援在框架外回答（`next-model.ts` 的 `nextResult`）。
- **純函式的部分**（`next-model.ts`，Node 測試直接呼叫）：`routesOf`（檔案樹 → 路由與各層的 layout、loading、not-found）、`matchRoute`、`pathOf`、`usesClientDirective`、`requiresOf`、`resolveImport`、`nextPlan`（伺服器與瀏覽器的模組圖、送到瀏覽器的模組與大小、只看模組就知道的建置錯誤）。模組圖由編譯器的輸出決定：轉譯成 CommonJS 後的 `require(…)` 就是有值的匯入（只當型別用的匯入被 TypeScript 拿掉，和 bundler 一樣）。
- **操作與檢查**（[WEB0](WEB0_WEB_CODE_CAPABILITY.md) §3）：`{ do: 'navigate', path }`（用戶端導覽，同 `router.push`）；`{ check: 'route', path, kind?, status?, params? }`（`path` 是路由的樣式或網址；`params` 是 SSG 預先產生的路徑，順序不拘，問它也就是問 ● SSG）；`{ check: 'client', module, shipped }`；`{ check: 'model-error', rule?, file?, match?: 'absent' }`（規則：`hook-in-server`、`server-only-in-client`、`event-handler`、`function-prop`、`not-serializable`、`client-call-on-server`、`segment-config-in-client`、`root-layout`、`async-client`（W14b）、`not-modelled`、`render-error`）。`setup.url` 是一開始的網址。狀態碼：模型回應過的網址看最後一次回應；沒去過的網址只有建置時就知道的（預先產生的路徑、沒有路由、`dynamicParams = false` 不接受的參數）才回答，其他要先 `navigate` 過去。
- **面板**（`components/curriculum/webcode-next.tsx`，預覽旁的 `role="status"`，名稱「標題：Next.js 模型」）：網址列（目前的網址、最後一次回應的狀態碼、輸入網址後「重新載入」）、建置報告（像 `next build` 的路由表：○／●／ƒ 與文字、模型的理由、SSG 預先產生的路徑與各自的狀態、建置時的請求、建置時伺服器的輸出、建置失敗的原因）、送到瀏覽器的模組（每個模組的原始碼大小與合計；註明這是模型的量測）、模型找到的錯誤。符號只是裝飾，文字說明種類。
- **串流回應**（`stream-frame.ts` 的 `HARNESS_STREAM`）：`setup.api` 的路由可以給 `stream: [{ text | bytes | error, delay? }, …]`（取代 `body`；`delay` 是和前一段之間的毫秒數，預設 100，第一段從請求開始算）。回應和第一段一起到；`response.body` 是框架自己真正的 `ReadableStream`，每一段以 UTF-8 位元組在它的時間點 enqueue（檢查裡是虛擬時鐘），所以 `getReader()`、`for await…of`、`pipeThrough(new TextDecoderStream())`、`tee()` 都是瀏覽器本身的。`bytes` 讓一個中文字的位元組分在兩段（`TextDecoder` 要 `{ stream: true }` 才不會變成 U+FFFD）。`{ error: true }`（最後一段）是連線中斷：等待中與之後的 `read()` 以 `TypeError: network error`（Chromium 的用語）拒絕；它是第一段時 `fetch` 本身失敗（`TypeError: Failed to fetch`，狀態 -1）。`AbortSignal`：回應之前中止，`fetch` 以 signal 的 reason 拒絕（W13 已是如此）；之後中止，等待中與之後的 `read()` 以 reason 拒絕、不再送出任何一段；`reader.cancel()` 同樣停止。`text()`、`json()` 讀到串流結束（中斷時拒絕）；和 `getReader()` 一樣只能取用一次。請求清單顯示每個串流已送出的段數與狀態（傳送中、已完成、中斷、已取消）。串流沒有排任何 React 的工作，所以 harness 的停頓（等 React 做完）不會等開著的串流；`wait` 之後的檢查看到的正好是那時已送出的段。只有模組頁面（React 或 Next app）能有串流的路由。
- **延遲載入**：Next 支援（面板、`next-frame.ts`、`next-model.ts`）是一個 chunk，模組支援第一次遇到 Next app 頁面時才以 dynamic import 載入；串流部分是另一個 chunk，第一次遇到 setup 有串流路由的模組頁面時才載入；`next` 宣告只在 Worker 第一次被問到 Next app 頁面時載入。課程頁一開始就載入的程式只多了接上這些的幾行（見驗證紀錄）。驗證（`webContentProblems`）引用 `next-model.ts`，但它只在伺服器端執行，課程頁的 bundle 沒有它（以 build 的輸出確認）。

### 模型的規則與依據的文件

路徑都在 `node_modules/next/dist/docs/01-app/` 底下（專案安裝的 16.4.5）。

| 規則 | 模型的做法 | 依據 |
|---|---|---|
| 路由來自檔案樹 | 有 `page` 檔的資料夾就是路由；巢狀資料夾是巢狀區段；資料夾裡的其他檔案可以放著（colocation），不會變成路由 | `01-getting-started/02-project-structure.md`（Routing Files、Nested routes、Colocation）、`01-getting-started/03-layouts-and-pages.md` |
| 動態區段 | `[id]` 對一段、`[...slug]` 對一段以上（陣列），參數值已解碼；`params` 是 Promise，要 `await`，Client Component 的 page 用 `use()` | `03-api-reference/03-file-conventions/dynamic-routes.md`（Convention、Catch-all Segments、Behavior、In Client Components）、`page.md` |
| route group 與 private folder | `(group)` 不出現在網址，裡面的 layout 照常作用；`_folder` 和它底下都不是路由 | `02-project-structure.md`（Route groups and private folders）、`03-file-conventions/route-groups.md` |
| 多個路由都符合 | 逐段比較：靜態優先於動態、動態優先於 catch-all | App Router 的文件沒有明寫；`02-pages/.../07-api-routes.md` 寫了同一條規則（Caveats），App Router 的路由器也這樣排序 |
| layout | `children` 是那一段與它底下的內容，由根往下巢狀；根 layout 必須有 `<html>` 與 `<body>`，否則是模型錯誤 `root-layout` | `03-layouts-and-pages.md`（Creating a layout、Nesting layouts）、`03-file-conventions/layout.md`（Root layout） |
| 導覽時 layout 保留狀態 | 共用的 layout 不再渲染、Client Component 的 state 與 DOM 都保留，只換掉下面不同的區段 | `03-layouts-and-pages.md`（"On navigation, layouts preserve state, remain interactive, and do not rerender."）、`04-linking-and-navigating.md`（Client-side transitions） |
| 區段改變時重新掛載 | 區段（含 params 的值）不同就是新的 key；search params 不算 | `03-file-conventions/template.md`（Behavior：區段的 key、search params 不會讓它重新掛載） |
| 元件的層次 | layout ＞ loading（Suspense）＞ not-found ＞ page 或下一層 layout；`template`、`error` 不模擬 | `02-project-structure.md`（Component hierarchy）、`03-file-conventions/loading.md`、`not-found.md` |
| `notFound()` | 最近的 `not-found.tsx` 取代丟出的那一段；沒有就是根的或預設的 404 畫面；只在 Server Component 有作用 | `04-functions/not-found.md`、`03-file-conventions/not-found.md`；預設畫面：安裝的 `next/dist/client/components/builtin/not-found.js` |
| 沒有符合的網址 | 根 not-found（或預設 404），狀態 404 | `03-file-conventions/not-found.md`（"the root app/not-found.js … handle any unmatched URLs"） |
| 404 或 200 | 串流開始（顯示過 fallback）之前呼叫 `notFound()` 是 404，之後維持 200 | `03-file-conventions/loading.md`（Status codes）、`not-found.md` |
| `generateStaticParams` | 寫在動態路由的 page；回傳陣列的每一組參數在建置時產生（● SSG）；不是陣列就是動態路由 | `04-functions/generate-static-params.md`（"Otherwise, the route will be dynamically rendered."） |
| `dynamicParams` | `true`（預設）：沒列出的參數在請求時產生；`false`：沒列出的參數是 404 | `02-route-segment-config/dynamicParams.md` |
| Server／Client Component | layout、page 預設是 Server Component；`'use client'` 是模組的第一個敘述；它匯入的一切與它直接畫的元件都在瀏覽器的模組圖 | `01-getting-started/05-server-and-client-components.md`、`02-guides/server-and-client-boundary.md`、`03-api-reference/01-directives/use-client.md` |
| 傳給 Client Component 的 props | 要能被 React 序列化：函式（`onX` 是 event handler 的訊息）、class 的實例、未註冊的 symbol 是錯誤；`Date`、`Map`、`Set`、`Error`、陣列、一般物件、元素、Promise 可以 | `server-and-client-boundary.md`（Crossing the boundary）、`use-client.md`；可以與不可以的型別與訊息原文取自安裝的 `next/dist/compiled/react-server-dom-turbopack`（production）的序列化程式 |
| Server Component 不能用 hooks | 伺服器模組圖裡用到 react-server 版 React 沒有的 API（`useState`、`useEffect`、`createContext`…，清單由安裝的 React 比對而來）或 `useRouter`、`usePathname`、`useParams` 是建置錯誤 | `05-server-and-client-components.md`（When to use）、`server-and-client-boundary.md`（State and interactivity）；訊息原文取自安裝的 `@next/swc` |
| `next/headers` 只在伺服器 | 瀏覽器模組圖裡匯入它是建置錯誤；區段設定（`dynamic`、`generateStaticParams`、`metadata`…）寫在 `'use client'` 的路由檔也是 | `04-functions/cookies.md`、`headers.md`；訊息原文取自安裝的 `@next/swc` |
| 靜態與動態（沒有 Cache Components） | 見上方「建置」；建置表的符號 ○、●、ƒ | `02-guides/caching-without-cache-components.md`、`04-functions/fetch.md`（options.cache）、`04-glossary.md`（Request-time APIs、Dynamic rendering、Prerendering）、`03-layouts-and-pages.md`（searchParams）、`02-guides/building.md`（Without Cache Components） |
| fetch 的 memoization | 同一次渲染裡相同 URL 與選項的 GET 只執行一次；帶 signal 的不 memoize | `04-functions/fetch.md`（Memoization） |
| 串流 | `loading.tsx` 與 `<Suspense>` 先送 fallback，內容好了再換上 | `01-getting-started/06-fetching-data.md`（Streaming）、`03-file-conventions/loading.md` |
| `React.cache`、`use` | 在 Server Component 裡，`cache` 在一次渲染裡依參數記住結果，`use(promise)` 等到 Promise 完成 | `06-fetching-data.md`（Reusing data with React.cache） |
| metadata | `export const metadata = { title }`：最深一段有 title 的成為分頁標題 | `04-functions/generate-metadata.md` |
| `@/` 別名 | `@/*` 對到頁面的根 | `01-getting-started/01-installation.md`（Set up Absolute Imports and Module Path Aliases） |
| 路由的 props 型別 | `PageProps<'/books/[id]'>`、`LayoutProps<'/books'>`：全域、依路由產生 | `03-layouts-and-pages.md`（Route Props Helpers） |

### 簡化與不模擬的部分（課程作者要避開的事）

- **不是 Next.js**：沒有 HTML 的預先產生與 hydration（Client Component 只在瀏覽器渲染）、沒有 RSC payload、沒有預先載入（prefetch）、沒有 Proxy／middleware、Route Handler、Server Action（`'use server'`）、`redirect`、`useSearchParams`、`template`、`error`、`global-error`、平行與攔截路由、`[[...slug]]`、ISR 的重新產生（`revalidate` 的秒數只顯示、不執行）、`fetchCache`、`dynamic = 'error'`、第二個根 layout、Cache Components 與 `'use cache'`。寫了這些檔案慣例的頁面驗證不通過；子集以外的 API 是型別錯誤。
- **伺服器在同一個框架裡**：Server Component 和頁面在同一個 `window` 執行，`window`、`document`、`localStorage` 在 Server Component 裡讀得到（真實的伺服器沒有）：課程不要依賴「讀不到」。`network` 操作也會讓伺服器的請求失敗。`cookies()` 讀的是框架的 Cookie（W4 的記憶體替代品），`headers()` 只有 `host`、`user-agent` 與 `cookie`。
- **時間**：建置不推進時鐘，在建置時等計時器（`await new Promise(r => setTimeout(r, 1000))`）的 Server Component 會讓那個路由建置失敗；資料延遲請用 `setup.api` 的 `delay`。`dynamicParams = true` 時沒列出的參數每次造訪都重新產生（Next.js 第一次產生後會保存）。
- **狀態碼要去過才知道**：`route` 檢查的 `status` 只回答模型回應過的網址與建置就知道的網址；動態路由的網址要先 `navigate` 過去（例：`{ do: 'navigate', path: '/books/9' }, { do: 'wait', ms: 100 }, { check: 'route', path: '/books/9', status: 404 }`）。有 `loading.tsx` 的路由，`notFound()` 之後狀態仍是 200（照文件）。
- **Client Component 的 `<Suspense>` 與 `use()`**：那是 React 自己的行為：fallback 之後的內容 React 會延後約 300 ms 才顯示（在檢查的虛擬時鐘上也是：資料在 100 ms 到，內容在 400 ms 才出現，探針實測）。Server Component 的串流由模型處理，沒有這個延遲。
- **序列化的細節**：伺服器傳給 Client Component 的 props 是複本；`'use client'` 模組匯出的常數在 Server Component 裡讀到的是值本身（Next.js 是 client reference）；`Error` 原樣傳過去（Next.js 的 production 版會隱藏訊息）。`'use client'` 的 page 的 `searchParams` 不影響靜態或動態的判斷。
- **送到瀏覽器的模組**是整個 app 的 client 模組圖（不是每個路由各自的），大小是原始碼的 UTF-8 位元組，不含 React 與 Next.js 自己的程式。
- **重新載入**：網址列的「重新載入」只在預覽裡；檢查裡的整頁載入用站內的普通 `<a>`（W14b），用戶端導覽用 `navigate` 或 `Link`（layout 的狀態保留）。
- **例子**：`fetch('/api/books')` 在 Server Component 裡失敗，要寫 `fetch('https://library.example/api/books')`（模擬伺服器依路徑回答，任何主機都一樣）；`'use client'` 的 page 不能匯出 `generateStaticParams`（建置錯誤 `segment-config-in-client`）；在 layout 寫 `generateStaticParams` 是 `not-modelled`；把 `onClick` 寫在 Server Component 的 `<button>` 上是 `event-handler`；`import { useRouter } from 'next/router'` 是 TS2307。

### 動工前的三個探針（headless Chromium，丟棄式測試）

| 探針 | 結果 |
|---|---|
| 先在 Server Component 那邊 await，再讓 React 畫 Client 的部分 | 自己 await 完 async 元件、再把結果放進 store 讓 React 畫：在虛擬時鐘上，資料到之前什麼都沒有、到了之後整頁出現，三次相同 |
| layout 的狀態在導覽後保留 | 以有 key 的 slot（`useSyncExternalStore` 讀路由器 store）放頁面：layout 裡未受控的 `input` 的文字與 Client Component 的 state 都保留，換 key 的頁面 state 從頭開始，三次相同 |
| 虛擬時鐘上的串流與 React 的停頓 | 由虛擬計時器 enqueue 的真正 `ReadableStream`：每次 `wait` 之後正好多一段，`TextDecoder` 的 `{ stream: true }`、`tee()`、`for await` 都正確，開著的串流不讓 harness 等待，三次相同。React 自己的 `<Suspense>`＋`use()` 則在資料到（100 ms）之後 300 ms 才顯示內容（400 ms，兩次相同），所以 Server Component 的串流由模型自己換上內容，不用 React 的 Suspense |

### 驗證紀錄（2026-12-04）

| 項目 | 結果 |
|---|---|
| Chromium（`tests/webcode-runner.test.ts`） | 「a Next.js App Router model (FE-4: W14)」14 項：檔案樹的路由（page、巢狀、`[id]`、`[...slug]`、route group、private folder、根 not-found 的 404、根 layout 的 `<html>`／`<body>` 屬性）、巢狀 layout 在 Link 導覽後保留狀態（根 layout 的 Client Component 與它自己的 `input`、書目 layout 的計數器；換 id 的頁面從頭開始）、Promise 的 `params`（`await` 與 Client page 的 `use()`；不 await 是 TS2339、`PageProps` 認得路由）、`notFound()` 與最近的 not-found（404；只有根的、沒有任何一個的預設 404 與它的 `<title>`；有 `loading.tsx` 時維持 200）、`generateStaticParams`＋`dynamicParams = false` 的 404 與 `true` 時請求時產生、async Server Component 的 fetch（靜態：建置時、頁面沒有請求；動態：100 ms 時整頁出現、兩個元件一個請求；相對網址的錯誤與行號；建置與請求時的 console）、Server Layout 下有 state 的 Client Component（`Date` 仍是 `Date`、Effect、事件）、Server Component 裡的 hooks（`useState`、`usePathname`）與 Client 模組的 `next/headers` 的建置錯誤（訊息原文、什麼都不畫、加上 `'use client'` 就好）、不能傳的 props（event handler、函式、class 的實例、Server 元素上的 `onClick`、含函式的 JSX、在伺服器呼叫 client 函式；可以傳的值與元素）、`loading.tsx` 與兩個 `<Suspense>` 的順序（0 ms loading、100 ms 頁面與書評的 fallback、只等 microtask 的內容沒有 fallback、399 ms 仍沒有、400 ms 書評）、建置報告（○、●、ƒ 的七種理由與 `force-static`；請求時 `cookies()` 與 `searchParams` 的值；錯的種類的失敗訊息）、送到瀏覽器的模組（`'use client'` 從 page 移到葉子：四個模組 → 一個，大小不到一半；失敗訊息）、`router.push`／`back`、`usePathname`、`useParams`、Next 練習（參考解答通過、起始內容與常見錯誤不通過）、預覽（真實計時器、隨每次更新的報告、網址列的重新載入）。「streamed answers from the pretend server (FE-4: W14)」5 項：逐段由 React 畫出（`wait` 之後正好是那時的段、差 1 ms 也看得出來、請求清單的段數與狀態）、拆開的中文字（`{ stream: true }`、不加時的五個 U+FFFD、`text()` 等到結束、`TextDecoderStream`、`for await`）、以 `AbortController` 中止（`AbortError`、之後不再有段、回應之前中止是 -2、`reader.cancel()`、鎖住的 body）、中斷與重試（`TypeError: network error`、保留已收到的文字、重試拿到完整回答、第一段就中斷時 `fetch` 失敗）、沒有串流的頁面文件不變。React 與 Next 的案例每次測試各跑三次；這 19 項單獨連續跑四次與完整測試一次，都通過 |
| Node | `tests/webcode-next.test.ts` 21 項：檔案樹的路由與各層的檔案、網址的比對與優先順序、`pathOf`、`'use client'` 的判斷、匯入的解析（`../`、`@/`、資料夾的 index、`.js` → `.ts`）、兩個模組圖與送到瀏覽器的模組、只看模組就知道的建置錯誤、只有 Client Component 能用的 React API 清單與安裝的 React 一致、`route`／`client`／`model-error` 的判定與訊息、Next part 在文件的位置與一行的寫法、模組支援只在需要時載入 Next 支援與串流部分、Next app 頁面與串流路由與 Next 檢查的驗證、`next/*` 子集的宣告（子集裡的一切型別正確；子集以外是 TS2322、TS2339、TS2305、TS2307；只有 Next app 頁面拿到；宣告與框架實作的名稱一致）、延遲載入（沒有靜態匯入；`next-model.ts` 只被 Next 支援、`next-frame.ts` 與 `lesson.ts` 的驗證引用）。`tests/webcode-lesson-dom.test.tsx` 3 項：Next 面板（網址列、建置報告的每一列、送到瀏覽器的模組、錯誤；重新載入只送給自己的框架，不是 `/` 開頭的網址不送）、串流與伺服器請求在請求清單的寫法、`prepare` 拿到 setup、`navigate` 的說明。`tests/webcode-capability.test.ts` 3 項：有 Next app 頁面與串流路由的課通過驗證與發布閘門、問題帶課號、既有的課都沒有這些 |
| 完整測試（JDK 在 PATH） | 176 個測試檔、5340 項：5331 通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`），0 失敗。tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在既有的檔案，W14 的檔案沒有）；production build 成功（298 個靜態頁面）。同一天較早的一次完整測試裡 `tests/world-review.test.tsx` 有一項在機器忙碌時逾時（5 秒），單獨重跑與最後這次完整測試都通過 |
| 文件不變 | 所有既有課程的範例、練習、起始內容、常見錯誤與變體的文件（檢查與預覽兩種，共 2522 份，含 FE04–FE07 的模組頁面）：sha256 和 W13 完全相同。串流部分只在 setup 有串流路由的模組頁面、Next 部分只在 Next app 頁面 |
| 初始 JavaScript（production build，頁面的 HTML 載入的 script，和 W13 的 build 比） | `/` 698,638 bytes 與 `/curriculum` 661,848 bytes：+0（每個 chunk 的名稱、大小與 sha256 都相同）。課程頁（WEB01、FE01、FE02、FE05、FE07，同一個路由，W12 的模組頁面與 W13 的測試頁面也是這個路由；這份副本沒有有測試檔的課）：+414 bytes（gzip +189、brotli +163），script 的數量不變（15）：課程元件 +298（`prepare` 帶 setup、接上 Next 面板與 `send`、請求清單的「伺服器」與串流的段數與狀態）、`lesson.ts` +116（`navigate` 的說明、新檢查的失敗訊息分支），另一個 10,529 bytes 的 chunk 大小不變、只是換了延遲載入的 chunk 編號。驗證的程式（含 `next-model.ts`）不在任何頁面的 bundle 裡 |
| 新增的延遲載入 chunk（raw／brotli） | Next 支援（面板、`next-frame.ts`、`next-model.ts`）62,555／17,013 bytes 與它的 CSS 1,106／408：只有 Next app 頁面載入。串流部分 6,380／2,038：只有 setup 有串流路由的模組頁面載入。`next` 的宣告 3,500／1,153：Worker 第一次被問到 Next app 頁面時才載入 |
| 既有延遲載入 chunk 的變化（raw／brotli） | 模組支援 10,196 → 11,395（3,768 → 4,136：Next 與串流的接點、兩個延遲載入的對照、Next 的參數）、模組檢查器 3,301 → 4,395（1,405 → 1,834：`@/` 與路由的 props 型別）、Worker 進入點 51,625 → 52,028（12,954 → 13,059：第一次 Next app 頁面才載入宣告）：W12／W13 的模組頁面多下載 2,293 bytes（模組支援＋模組檢查器；brotli 797），`script.ts` 頁面的 Worker 多 403 bytes（brotli 105） |

### W14b：FE14 與 FE15 之前的補充（2026-12-04，課程寫手回報）

| 項目 | 做法 | 依據 |
|---|---|---|
| async 的 Client Component | 從 Server Component 傳過去（路由不渲染，500）或在 client 模組的 JSX 裡畫出（那個元素什麼都不畫，其他照常）時，是模型錯誤 `async-client`，訊息是 React 的原文：「Price is an async Client Component. Only Server Components can be async at the moment. This error is often caused by accidentally adding `'use client'` to a module that was originally written for the server.」（名稱是函式的名稱，沒有名稱時是 An unknown Component）。只認得 `async` 函式（React 對其他回傳 Promise 的寫法另有行為，模型不判斷） | 安裝的 `react-dom` 與 `next/dist/compiled/react-dom` 的 development 版；`01-getting-started/05-server-and-client-components.md`、`06-fetching-data.md`（Client Component 以 `use` 讀資料） |
| 普通的 `<a>` | Next app 頁面裡點站內路徑的 `<a href>`（沒有 `target`、`download`、修飾鍵，頁面自己也沒有 `preventDefault`），就像瀏覽器：整頁載入那個網址，所有 layout 從頭掛載（state 清空）、捲到頁首、網址列跟著變；`navigated` 照常記錄。`Link` 仍是用戶端導覽。連到別的網站、有 `target` 或修飾鍵的連結、`#片段` 只被記錄（預覽不開新分頁、不離開課程頁） | `03-api-reference/02-components/link.md`（Link 攔下點擊改成用戶端導覽）、`04-linking-and-navigating.md`（Client-side transitions：傳統的換頁是整頁載入） |
| 每次呼叫不同的回答 | `setup.api` 的路由可以給 `responses: [{ status?, body?, stream?, delay?, fail? }, …]`：第一次呼叫得到第一個、第 n 次第 n 個，最後一個一直重複；每一個是一般的回答或串流。路由本身這時不能有 `status`、`body`、`stream`、`delay`、`fail`（`headers` 套用到每一個）。次數記在路由上，Next 模型建置時的呼叫也算一次（建置也是一次呼叫）。只有模組頁面可以用 | 模擬伺服器的設計（WEB0 §3） |
| `for await` 與 `response.body` | 模組頁面的型別檢查多了 `lib.dom.asynciterable.d.ts`（安裝的 TypeScript 附的），`for await (const chunk of response.body!)` 不再是 TS2504；`script.ts` 頁面不變（仍然沒有 DOM） | 安裝的 `typescript/lib/lib.dom.asynciterable.d.ts` |
| `request` 檢查的 `state` | `{ check: 'request', path, state: 'open' \| 'done' \| 'error' \| 'cancelled' }`：最後一個符合的請求的串流狀態（和 `count`、`body` 可以一起用，先檢查它們）。不是串流的回答不通過，訊息說「…的回應不是串流」。只在 setup 有串流的頁面可以用 | 串流部分記錄的狀態（W14） |

**受影響的課**：FE10 的兩處依賴「普通的 `<a>` 只被記錄」。練習「找不到這本書」的常見錯誤（「回到書目」寫成 `<a>`）在新規則下會通過檢查，所以這個練習的書目區 layout 改成多一個「購書筆記」欄位的版本，步驟在點「回到書目」前打字、之後確認字還在（`Link` 通過，`<a>` 整頁重新載入而不通過），說明一併更新；另外兩段常見錯誤的說明與一段課文裡「預覽不會前往」的句子改成新的行為。FE11–FE13 不受影響。

| 驗證 | 結果 |
|---|---|
| Chromium | `tests/webcode-runner.test.ts` 新增 5 項（都各跑三次）：async 的 Client Component（從 Server 傳過去、client 模組裡畫出）、普通 `<a>` 與 `Link`（筆記欄與 Client Component 的 state、捲動回到頁首、`target`／外站／`preventDefault` 只被記錄）、建置也算一次呼叫、`responses`（串流中斷再重試、最後一個重複、503／網路錯誤／延遲）、`request` 的 `state`（open、cancelled、錯的狀態與次數的訊息、不是串流的回答） |
| Node | `tests/webcode-next.test.ts` 新增 4 項：`responses` 與 `state` 的驗證、模組頁面的 `for await` 沒有診斷而 `script.ts` 頁面仍沒有 DOM、規則與訊息在 Next 部分裡；`tests/webcode-typescript.test.ts` 的函式庫清單多了 `lib.dom.asynciterable.d.ts` |
| 課程 | `tests/curriculum-webcode.test.ts`：所有 web-code 課（含 FE10–FE13）在兩種捲軸下都通過 |
| 完整測試（JDK 在 PATH）、tsc、ESLint、build | 176 個測試檔、5362 項：5353 通過、9 項略過（需要私有題庫），0 失敗。前一次完整測試在機器忙碌時有 11 項 5 秒逾時（KUB 的終端機課、AIF06 的 Python、world-review，都不是 web-code），單獨重跑與這一次都通過。tsc 0 個錯誤、ESLint 0 個錯誤（12 個既有的警告）、production build 成功（304 個靜態頁面） |
| 大小（production build，和 W14b 開始前的 build 比） | `/`、`/curriculum`：+0（每個 chunk 相同）。課程頁（WEB01、FE02、FE05、FE10、FE12）：raw 與 gzip +0、brotli +16（只有一個 10,529 bytes 的 chunk 換了延遲載入的 chunk 編號；`lesson.ts` 多的只有型別與驗證，不在 bundle 裡）。延遲載入（raw／brotli）：Next 支援 62,555 → 66,180（17,013 → 17,956）、串流部分 6,380 → 9,143（2,038 → 2,775）、模組支援 11,395 → 11,417（4,143 → 4,146）、模組頁面的 DOM 宣告 3,074,063 → 3,076,026（267,687 → 267,773：`lib.dom.asynciterable.d.ts` 1,887 bytes）；Worker 進入點與 `next` 宣告不變 |

### FE14、FE15 寫完後的紀錄（2026-12-04，FE-5）

- **FE10 的審查**：W14b 之後，練習一（書目區導覽）的普通 `<a>` 也會通過，所以根 layout 多了一個搜尋欄，步驟在 `/books` 打字、點導覽的「新書」，再確認字還在；探針確認三個有連結的練習都是 `Link` 通過、`<a>` 不通過。
- **FE14**：拿掉以 `?attempt=n` 區分重試的權宜做法，改用同一個網址的 `responses`；停止與重試的練習加上 `request` 的 `state` 檢查（停止是 `'cancelled'`，第一次 `'error'`、重試 `'done'`）。用旗標而不呼叫 `abort()` 的停止不通過；呼叫 `reader.cancel()` 也真的取消了串流，所以接受。
- **還沒模擬（課程作者要避開或改用變體檢查）**：`click` 動作在關閉的 `<dialog>` 裡的按鈕上仍會觸發 React 的處理函式，真實的使用者點不到它。FE15 第四關「沒有接 `onClose`」的錯誤因此由變體的「Escape 後再開一次」檢查抓到。修正方向：`click` 對沒有被渲染的元素（關閉的 dialog、`display: none` 的祖先）回報「看不到這個元素」，需要先確認既有課程沒有依賴目前的行為。
- **測試頁面一次只讓一個框架執行測試（E2E 找到的錯誤）**：FE15 第五關的參考解答在建置版的「檢查」裡失敗：`user.type` 只打進兩個字。原因是同一頁有兩個框架同時執行會點擊與打字的測試（檢查的框架，和按下「檢查」時才拿到編譯器、同時開始執行的範例預覽），兩個框架互相搶走鍵盤焦點，後面的按鍵送到了 `body`。寫手的 Chromium 檢查沒有其他框架，所以通過。修正（`src/components/curriculum/webcode-lesson.tsx`）：課程頁上執行測試的框架輪流（`takeTestTurn`）：有測試檔的預覽等輪到自己才建立框架，測試跑完（第一次回報）就讓出；有測試檔的練習按「檢查」時也先拿到這一輪，預覽在檢查之後再跑。預覽的測試跑完時，焦點若在那個框架裡，就回到學習者最後使用的控制項（檢查的框架原本就會還回焦點）。`e2e/webcode-lessons.spec.ts` 新增「測試頁面（FE15 第五關）」：用鍵盤檢查參考解答全部通過、檢查與執行之後焦點留在按鈕上；以修正前的元件重新建置時，這一項與 FE15 的練習迴圈都失敗，修正後都通過。（2026-12-12 起由 `src/lib/webcode/turns.ts` 安排，檢查也不再和沒有測試檔的預覽同時進行，見 [WEB0](WEB0_WEB_CODE_CAPABILITY.md) §3〈檢查怎麼執行〉。）
- **強制回應的對話框開著時**，頁面其他部分是 inert：在處理函式裡對背後的標題呼叫 `focus()` 不會成功（和 Chromium 相同），FE15 改由對話框自己的關閉 Effect 之後執行的父層 Effect 移動焦點。
