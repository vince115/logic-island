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
| W13 | 框架裡的小型測試執行器（`describe`／`it`／`expect` 與依角色、名稱查詢，沿用 W5 的規則） | FE-3：FE08、FE09、FE12、FE13 |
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
