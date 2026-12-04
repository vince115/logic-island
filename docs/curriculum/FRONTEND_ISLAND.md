# 前端開發島（Frontend Island）

> 2026-11-23 開始分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `frontendFromBlueprint` 讀入。能力的設計與分階段計畫見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md)。

教學方式是 `web-code` 能力（[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md)），和網頁基礎島、響應式設計島、行動應用島相同：範例是可以修改再執行的小頁面，練習以瀏覽器建立的結果檢查。這座島從引擎階段 W11 起多了 TypeScript 頁面：

- **script.ts**：頁面的指令稿可以是 TypeScript。它先由專案安裝的 TypeScript 編譯器以 `strict` 檢查，再轉譯成 script.js，頁面載入的是 script.js。有型別錯誤時頁面照樣執行，預覽列出編譯器的診斷（行、欄、`TS` 代碼與英文原文）。
- **`types` 檢查**：由編譯器回答，不看頁面：`clean`（沒有任何診斷）、`error`（有某個代碼的診斷，可指定行）、`accepts`／`rejects`（把一段程式接在學習者的檔案後面檢查，用來確認型別寫得夠緊，`any` 混不過去）。
- **編譯器只在需要時載入**：只有帶 TypeScript 檔案的課程頁，在學習者第一次執行範例或按「檢查」時，才啟動 Worker 並載入編譯器（本站 build 產生的同源 chunk，不靠第三方 CDN，也沒有伺服器端的編譯 API）；其他頁面不下載編譯器、也不啟動 Worker。

藍圖裡的 `case-study-board`、`type-checker`、`react-state-flow` 等尚未建立的互動，在這座島一律以頁面教（`dom-explorer`）。這座島延續的範例網站是「島嶼書店」（書、購物車、訂單、書評）。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 內容 | 狀態 |
|---|---|---|---|---|---|---|
| FE01 | 為什麼需要框架與元件<br>`why-frameworks-and-components` | 入門 | 45 分 | WEB09 | 5 段、5 個範例（移除之後數字對不上的命令式購物車、一個 state 一個 render 的宣告式購物車、整塊重畫弄丟焦點與沒存起來的文字、以回呼回報事件並用 textContent 防止注入的書評元件、判斷五個頁面需不需要框架的規則表）、4 個練習（讓購物車的每個數字對得上、把篩選頁面改寫成 render(state)、抽出 BookRow 元件用在兩份清單、把規則表寫成函式並說出理由）、8 題 | **完整 v1.0.0** |
| FE02 | TypeScript 基礎型別<br>`typescript-basic-types` | 入門 | 55 分 | WEB08 | 6 段、6 個範例（同一個錯誤編譯器先說了、型別註記、型別推論、一次三個錯誤、找不到的書與 unknown、型別乾淨結果卻是 NaN）、4 個練習（加上型別抓出運費的錯、修好三種不同的型別錯誤、處理找不到書的 undefined、把 any 換成真正的型別）、8 題 | **完整 v1.0.0** |
| FE03 | TypeScript 介面、聯集與泛型<br>`typescript-interfaces-unions-generics` | 中級 | 60 分 | FE02 | 5 段、5 個範例（替書的資料取名字、聯集與四種窄化、一袋可選屬性與判別聯集、泛型函式與約束、從 API 回應的型別到畫面）、4 個練習（用介面描述書的資料、把訂單查詢改成判別聯集、以 never 窮舉檢查補上新的狀態、泛型的 findById）、8 題 | **完整 v1.0.0** |
| FE04 | 模組與建置工具<br>`modules-and-build-tools` | 中級 | 55 分 | FE02 | 6 段、6 個範例（把購物車拆成模組、匯入沒有匯出的名稱、預設／改名／`import * as`、模組只執行一次、版本號當文字比與一段一段比、內容雜湊讓只改過的檔案換名字）、4 個練習（把購物車拆成 cart.ts、修好三個匯入匯出的錯誤、`allowedBy` 判斷 `^`／`~` 範圍、`buildOrder` 算出打包順序與沒用到的模組）、8 題 | **完整 v1.0.0** |
| FE05 | React 元件與 JSX<br>`react-components-and-jsx` | 入門 | 55 分 | FE01 | 6 段、6 個範例（createRoot 與第一個元件、JSX 的規則與文字跳脫、三個 JSX 錯誤、有型別 props 的書評元件、索引 key 與 id key 在重排時的差別、四種條件渲染與 `0 &&`）、4 個練習（把設計稿的 HTML 改成資料驅動的 BookCard、有穩定 key 與空清單訊息的清單、不漏出 0 的徽章、有型別的 BookList 與本數標題）、8 題 | **完整 v1.0.0** |
| FE06 | Props 與 State<br>`props-and-state` | 中級 | 60 分 | FE05 | 5 段、5 個範例（有型別、預設值與 children 的 props、普通變數與 useState 及 state 的快照、兩次更新的值與更新函式、修改物件與展開新物件、提升到 App 的篩選狀態）、4 個練習（有型別與預設值的 Rating、有上下限的本數與更新函式、不可變的購物車更新、把購物車狀態提升到 App）、8 題 | **完整 v1.0.0** |
| FE07 | 事件、表單與受控元件<br>`events-forms-and-controlled-components` | 中級 | 60 分 | FE06 | 5 段、5 個範例（交出函式與 `onClick={f()}`、事件型別與 preventDefault、五種受控欄位、送出時驗證與焦點、對模擬伺服器的送出流程）、4 個練習（受控的搜尋欄位、數字／下拉選單／核取方塊的訂單列、驗證與 aria 屬性的結帳表單、不重複送出並顯示伺服器錯誤的書評送出）、8 題 | **完整 v1.0.0** |
| FE08 | Effect 與資料取得<br>`effects-and-data-fetching` | 中級 | 60 分 | FE07、WEB11 | 6 段、5 個範例（渲染、Effect 與清除的順序、可以不用 Effect 的衍生值、四種畫面的書單、沒有清除／忽略／取消三個書架的競態、過時閉包與沒有清除的計時器）、4 個練習（掛載時載入書單的四種狀態、依賴物件造成的重複請求、以 ignore 旗標或 AbortController 修正分類的競態、會停下來的限時優惠倒數）、8 題 | **完整 v1.0.0** |
| FE09 | 狀態管理與資料流<br>`state-management-and-data-flow` | 進階 | 60 分 | FE08 | 6 段、5 個範例（區域與上層 state 的重新渲染、當成純函式呼叫的 reducer、Context 加 reducer 的購物車、共用伺服器狀態的 Provider、useSyncExternalStore 的小 store）、4 個練習（判別聯集動作的購物車 reducer、以 Context 與會丟錯的 useCart 取代逐層傳遞、依規則表的 placeState、一次請求共用的書單與更新）、8 題 | **完整 v1.0.0** |
| FE10 | Next.js App Router：路由與版面<br>`nextjs-app-router-routing-and-layouts` | 中級 | 60 分 | FE06 | 6 段、5 個範例（檔案樹、路由群組與私有的同層檔案、保留狀態的巢狀 layout、await params 的動態路由、generateStaticParams 與 dynamicParams、最近的 not-found）、4 個練習（填好檔案樹與書架導覽、把搜尋欄移到 layout、靜態參數與 404、notFound 與書目區的 not-found）、8 題；以本站的 App Router 模型教 | **完整 v1.0.0** |
| FE11 | Server／Client Components 與渲染策略<br>`server-and-client-components` | 進階 | 60 分 | FE10 | 6 段、5 個範例（只有加入購物車是 Client 的書頁、Server Component 用 useState 的建置錯誤、以 children 傳入的 Server 內容、○／●／ƒ 的建置報告、loading 與 Suspense 的串流）、4 個練習（把 use client 推到葉子、修正兩個跨越邊界的錯誤、為每條路由選渲染方式、串流慢的推薦）、8 題 | **完整 v1.0.0** |
| FE12 | 前端測試：單元與元件測試<br>`frontend-testing` | 中級 | 60 分 | FE07 | 6 段、5 個範例（邊界上的運費錯誤、單元測試與 matcher、依角色與名稱的表單元件測試、依 class 與依角色的分頁測試、以 vi.fn 與模擬伺服器當替身）、4 個練習（cartTotal 的單元測試要抓到兩個錯誤版本、BookCard 的元件測試、改寫脆弱的測試、依規則表的 worthTesting）、8 題；以本站的 Vitest 與 Testing Library 教學子集執行 | **完整 v1.0.0** |
| FE13 | 可存取的元件實作<br>`accessible-component-implementation` | 中級 | 60 分 | FE07、WEB13 | 6 段、5 個範例（由 state 算出的 aria 狀態、原生 dialog 與 onClose、自製的 div 對話框、roving tabindex 的分頁、移除項目後焦點遺失）、4 個練習（替圖示按鈕命名並換成真的按鈕、完成分頁模式、確認對話框與焦點回到開啟的按鈕、移除後的焦點）、8 題 | **完整 v1.0.0** |
| FE14 | 串流 UI 與 AI 介面<br>`streaming-ui-and-ai-interfaces` | 進階 | 60 分 | FE08 | 6 段、5 個範例（等整份回答與邊收邊顯示、被切在兩段之間的中文字、書店助理的對話、停止／中斷與重試、說清楚來源的回答卡片）、4 個練習（以 getReader 與 `{ stream: true }` 逐段讀出回答、以 AbortController 真的停下來的停止按鈕、中斷後保留文字並在同一個網址重試、標示 AI 產生的回答）、8 題 | **完整 v1.0.0** |
| FE15 | 前端開發島綜合專題：Next.js 應用<br>`frontend-capstone` | 進階 | 120 分 | FE11、FE12、FE13 | 7 段（專題說明、五關、渲染策略與驗收）、6 個範例（每一關的成果與最後的建置報告與串流）、5 個練習（書目／書頁與 404、書頁留在伺服器而購物車共用、書評的型別與四種畫面、寫書評的表單與刪除前的確認、替購物車與書評表單寫測試）、8 題 | **完整 v1.0.0** |

## 單元

| 單元 | 課程 |
|---|---|
| 為什麼需要框架與元件 | FE01 |
| TypeScript | FE02–FE03 |
| 模組與建置工具 | FE04 |
| React 元件、狀態與表單 | FE05–FE07 |
| 資料取得與狀態管理 | FE08–FE09 |
| Next.js：路由與渲染 | FE10–FE11 |
| 測試與無障礙 | FE12–FE13 |
| 串流介面與綜合專題 | FE14–FE15 |

## 預覽、檢查與真實專案的差異（課文已說明或避開）

- script.ts 的型別檢查只有 ES2020 的語言函式庫加上 `console`，沒有 DOM 的型別：script.ts 放資料與邏輯，畫面由固定的 index.html 裡一小段 JavaScript 呼叫它來畫。真實專案通常也載入 DOM 的型別，這是課程頁面的簡化。
- script.ts 是指令稿不是模組（沒有 `import`／`export`），不用 `enum`、`namespace`、裝飾器與 JSX；模組在 FE04 才教。
- 診斷訊息是編譯器的英文原文，課文只照實際輸出引用並以中文解釋；不寫 TypeScript 的版本號，strict 模式只說明最重要的兩件事（不允許隱含的 `any`、檢查 `null`／`undefined`）。
- 檢查看不到「學習者有沒有寫出回傳型別」：推論出的型別相同時也接受（FE02 的練習敘述要求寫，檢查不強制）；FE03 的 `never` 窮舉練習也無法檢查函式內部是否保留了 `never` 檢查（敘述要求保留）。
- 檢查裡的輸入一次設定整個值，不是一個字一個字打：FE01「打完第一個字就失去焦點」以課文與預覽說明，檢查以頁面自己的主控台紀錄與 `focus` 判定。
- 串流回應（FE14）由模擬伺服器依課程寫好的分段送出，時間走虛擬時鐘；每一次呼叫可以給不同的回答（`responses`），所以「第一次中斷、重試成功」在同一個網址重現。課文的 AI 回答是固定的文字，頁面不連到任何模型。
- 綜合專題（FE15）的 Next 頁面與測試頁面是兩種頁面：模型的 Next app 頁面不能放測試檔，所以第五關用同一批模組的平面複本（以 `./` 匯入而不是 `@/`），課文已說明。
- 預覽的 `click` 動作在關閉的 `<dialog>` 裡的按鈕上仍會觸發 React 的處理函式（真實的使用者點不到）：FE15 第四關「沒有接 `onClose`」的錯誤因此由變體的「Escape 後再開一次」檢查抓到，而不是主要步驟。
- FE01 的「何時需要框架」規則表是本課程的教學模型（和行動應用島 MOB07 的路線規則表相同的做法），不是業界標準；框架的成本只以性質描述，不提任何框架的大小、版本或市占。

## 批次

FE-0＋FE-1（2026-11-23）帶入引擎階段 W11（TypeScript 頁面、`types` 檢查、Worker 裡的編譯器與診斷面板、TypeScript 語法上色），發布 FE01–FE03，前端開發島從規劃中變成部分開放。

FE-2（2026-12-04）帶入引擎階段 W12（ES 模組、TSX 與 React：頁面的 `modules` 檔案與 HTML 的進入點、框架裡的模組登錄表、所有模組一起型別檢查、只在需要時載入的 React production 版），發布 FE04–FE07。這幾課的頁面是模組頁面；預覽用 React 的 production 版，所以 key 之類的開發版警告不會出現，課程以畫面的行為檢查。

FE-3（2026-12-04）帶入引擎階段 W13（框架裡的測試執行器：Vitest 與 Testing Library 的教學子集、`tests` 檢查與測試結果面板）與瀏覽器一致性的修正（可取消的 fetch、強制回應對話框的 Escape、無障礙名稱的組合、對話框裡的 Tab），發布 FE08–FE09。FE12（前端測試）與 FE13（可存取的元件實作）已寫好並驗證，課程編號依序登錄，所以和 FE10、FE11 一起發布。

FE-4（2026-12-04）帶入引擎階段 W14（以本站的模型明說 Next.js App Router 的規則：檔案式路由、版面、動態路由與靜態參數、not-found、Server／Client Components 的邊界、靜態／SSG／動態渲染與串流、建置報告與送到瀏覽器的模組；模擬伺服器的串流回應；user-event 改為非同步），發布 FE10–FE13。模型的每一條規則都引用安裝版本的 Next.js 文件，課程在一開始就說明頁面執行的是本站的模型、不是 Next.js；它依照本專案沒有啟用 Cache Components 的設定。

FE-5（2026-12-04）帶入引擎階段 W14b（async Client Component 是模型錯誤、Next 頁面裡站內的普通 `<a>` 會整頁重新載入、模擬伺服器每一次呼叫給不同的回答 `responses`、模組頁面的 `for await` 讀取回應本文、`request` 檢查的串流狀態 `state`），發布 FE14（串流 UI 與 AI 介面）與 FE15（綜合專題），FE10 的練習改用版面裡的欄位分辨 `Link` 與普通的 `<a>`；課程頁上執行測試的框架改為輪流執行（兩個框架同時打字會互相搶走焦點，見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §10 的 FE-5 紀錄）。**前端開發島 15 堂全部完成**，網頁與應用開發群島的四座島（WEB、RWD、MOB、FE）都已全部開放，前端工程路線（G）62 堂全部開放。

課程狀態與 3D 地景分離：前端開發島的 `mapState` 仍是 `'planned'`。
