# WEB-0：網頁基礎島的 `web-code` 課程能力

> 2026-11-23。目標：讓網頁基礎島（WEB）的課可以撰寫、驗證、發布；本階段不寫 WEB 課程內容。之後的進度與下一批由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。前端開發島（FE）、響應式設計島（RWD）與行動應用島（MOB）之後也建立在這個能力上。

## 1. 為什麼是新的能力

網頁課的範例與練習是「一個頁面」：HTML，加上選用的 CSS 與 JavaScript。它的結果不是標準輸出，而是瀏覽器建立的文件：DOM、計算後的樣式、盒子的大小、事件之後的狀態。既有能力都不適用：

| 既有能力 | 不適用的原因 |
|---|---|
| `program-code`、`python-code` | 以標準輸入／輸出比對；網頁沒有標準輸出，三種語言的要求也不成立 |
| `terminal`、`network-protocol` | 模擬的機器與固定的情境；網頁課要執行學習者自己寫的 HTML、CSS、JavaScript |

所以新增 `web-code` 能力與 `dom-explorer` 活動，其他能力與已發布的 169 堂課不變（`tests/webcode-capability.test.ts`）。

## 2. 執行環境：瀏覽器裡的沙盒框架

頁面在學習者自己的瀏覽器裡執行，放在 `<iframe sandbox="allow-scripts allow-forms" srcdoc="…">`：

（2026-12-15，WEBKIT-PREVIEW）WebKit 會隱藏 `srcdoc` 頁面的錯誤，只說「Script error.」。所以在會隱藏錯誤的瀏覽器裡，同一份文件改用 `data:` 網址放進框架（`src/lib/webcode/frame-page.ts`）；沙盒、不透明來源與文件自己的 CSP 都不變。用哪一種由實際試出來的結果決定，不看瀏覽器名稱；Chromium 與 Firefox 仍然用 `srcdoc`。

（2026-12-22，PREVIEW-START）**框架先以空的樣子放進課程頁，排好版，才給它內容**，預覽與檢查都一樣。Chrome 把沙盒框架放在另一個程序裡執行；如果帶著頁面一起放進來，頁面開始執行時框架還是 0×0，一開始就量自己大小的程式會量到 0（KNOWN_ISSUES P1-58）。順序固定是：設好 `sandbox` → 放進頁面 → 排版 → 給內容。空的框架一樣是不透明來源，課程頁也碰不到它。改這段程式時，要用完整的 Chromium 或安裝的 Chrome 跑 `e2e/preview-start.spec.ts`，headless shell 看不出差別。

兩種頁面的隔離由同一組測試確認（`tests/support/webcode-isolation.ts`）：程式真的去讀課程頁、Cookie 與儲存，真的用每一種方式連線、換掉上層頁面、開視窗、送表單、冒充訊息，判斷的標準是測試伺服器收到什麼。CI 用 Chromium 跑（`webcode-runner.test.ts`），WebKit 與 Firefox 用 `e2e/preview-isolation.spec.ts`。**`data:` 頁面會沿用課程頁的 CSP**（三種瀏覽器都是）。有網頁預覽的課程頁有一條 `frame-src data:`（2026-12-16，P1-44，`lesson-page.tsx` 的 `<meta>`）；網站沒有 CSP 標頭。以後要加的話，`frame-src` 沒有 `data:` 時，WebKit 會退回 `srcdoc`，又看不到錯誤訊息。

| 限制 | 做法 |
|---|---|
| 不能讀寫本站的資料 | 沒有 `allow-same-origin`：框架是不透明來源，讀不到父頁面、Cookie、`localStorage` |
| 不能連線到網路 | 文件開頭的 CSP：`default-src 'none'`，只允許行內樣式、文件自己的指令稿（逐段列出雜湊）與 `data:` 的圖片、媒體、字型；`form-action 'none'`、`base-uri 'none'`。它寫在文件裡任何會執行或載入的東西之前（`pageFront`）；頁面自己做出來的文件（子框架、`document.write`、`data:`）沿用同一條。WebRTC 不受 CSP 管，所以每段指令稿先把它移除（`script-policy.ts`，2026-12-16）。**不是完全不能連線**：預先連線擋不住，見 KNOWN_ISSUES P1-44 |
| 只執行檔案裡的程式 | 頁面後來自己加進去的 `<script>` 不執行，主控台會說明。`onclick` 這類屬性，寫在 HTML 或整段寫在程式字串裡的照常執行（FE01、FE05 的注入），分段拼出來的不執行。新課不要依賴動態加入的 `<script>` |
| 點連結、送表單不會離開頁面 | 點擊連結不會導覽（記錄 `href`；`#片段` 在同一頁捲動）；送出表單只記錄資料（原生驗證與 `submit` 事件照常發生），不會真的送出。程式自己寫 `location = …`，由課程頁的 `frame-src data:` 擋下：外面的網址不會載入，課程頁留在原處。Chromium 的預覽這時變成空白，再按「執行」或「重設」就恢復 |
| 不能開新視窗、不能導覽上層頁面 | sandbox 未開放 `allow-popups`、`allow-top-navigation` |
| 不會結束的迴圈不凍結分頁 | 迴圈保護（§5） |

網站不上傳、不儲存學習者的檔案；練習不計入學習進度（和其他能力相同）。

## 3. 課程資料（`src/lib/webcode/lesson.ts`，`LessonContent.webCode`）

```ts
webCode: {
  examples: [{ id, title, description, files: { html, css?, js?, ts?, sw?, modules? }, observe: WebStep[], height?, expectErrors?, viewport?, widths? }],
  exercises: [{ id, title, statement, hints, explanation,
    fixed?: { html?, css?, js? },      // 學習者不能改的檔案
    starter: { html?, css?, js? },     // 學習者要完成的檔案（一開始看到的內容）
    solution: { … },                   // 和 starter 相同的檔案
    steps: WebStep[],                  // 操作與檢查，依序在一份全新的頁面上執行
    mistakes: [{ files, why }],        // 常見錯誤：必須有一項檢查不通過
    variants?: [{ title, fixed, steps }],  // 換一份固定檔案再檢查一次（只顯示通過與否）
    viewport?, widths?, height? }],   // widths：預覽可切換的寬度（RWD-0）；height：預覽的高度（MOB-2，給「和視窗一樣高」的頁面）
}
```

- **檔案**：`html` 可以是完整文件（有 `<!DOCTYPE>`、`html`、`head` 或 `body` 任一標籤），也可以是 body 的片段（會包進標準模式的文件）。完整文件照原樣保留，沒有 doctype 就不會補上（`doctype` 檢查看的就是它）。注意 `srcdoc` 框架裡的文件依 HTML 標準一律是標準模式，所以預覽無法重現相容模式（quirks mode）：DOM 樹下方只會提示「直接開啟這樣的檔案時會以相容模式顯示」。`css` 與 `js` 是 `style.css` 與 `script.js`：HTML 裡有 `<link rel="stylesheet" href="style.css">`、`<script src="script.js"></script>` 時放在那個位置，否則樣式表放在 `head` 開頭、指令稿放在 `body` 結尾。
- **範例的 `observe`**：這個頁面在瀏覽器裡成立的事實（至少一項檢查）。它們列在課程頁上，並由測試在 Chromium 裡逐項驗證，所以範例說的事不會和瀏覽器的行為脫節。範例若刻意示範錯誤，標 `expectErrors`；否則主控台出現未捕捉的錯誤就算失敗。
- **練習**：`starter` 的檔案是可編輯的，`fixed` 是唯讀的；`solution` 與每個 `mistakes[].files` 取代 `starter`。答案只看結果：不同的正確寫法都會通過。
- **模組檔案（W12，FE-2）**：`modules` 是頁面的 ES 模組，`{ 'main.tsx': …, 'App.tsx': …, 'cart.ts': … }`：檔名平鋪（沒有資料夾），符合 `/^[A-Za-z][\w-]*\.(ts|tsx|js|jsx)$/`，每頁最多 8 個，每個最多 20000 字。有 `modules` 的頁面不能再有 `js`／`ts`（`sw` 不受影響）。HTML 像 Vite 專案的 `index.html` 一樣指定進入點：`<script type="module" src="main.tsx"></script>`（`src` 可以以 `./` 或 `/` 開頭），恰好一個，而且是頁面的模組之一（範例、練習的參考解答頁面與每個變體都會檢查；起始內容與常見錯誤可以故意少了它）。模組之間以相對路徑匯入（`./cart`、`./cart.ts`、`./App`，副檔名可省略，依 `.ts .tsx .js .jsx` 的順序找；`./cart.js` 在頁面沒有 `cart.js` 時找 `cart.ts`、`cart.tsx`，`./App.jsx` 找 `App.tsx`，和 TypeScript 的 bundler 解析與 Vite 相同（FE-3 修正：之前編譯器接受、框架卻找不到））；套件只有 `react`、`react-dom`、`react-dom/client`、`react/jsx-runtime`。其他套件、`../`、子資料夾或不存在的檔案：編譯器回報 TS2307，框架裡是未捕捉的錯誤 `Cannot find module './x' from 'main.tsx'`。練習的 `fixed`、`starter`、`solution`、`mistakes[i].files` 都可以有 `modules`，同一個模組名稱只能是固定的或可編輯的其中之一；變體可以替換固定的模組（逐一替換，只能替換練習已固定的模組）與固定的 HTML。編輯器與檔案顯示的順序：頁面的其他檔案（HTML、CSS…）在前，然後依課程寫的順序列出模組。
- **測試檔（W13，FE-3）**：名稱是 `*.test.ts`／`*.test.tsx`（模組名稱的規則加上 `.test`：`sum.test.ts`、`Counter.test.tsx`）的模組是測試檔，頁面的進入點不匯入它們，由框架的測試執行器在頁面載入後執行（§3「測試怎麼執行」）。測試檔以 `vitest`、`@testing-library/react`、`@testing-library/user-event` 這三個名稱匯入測試 API（本站自己的教學子集，不是那些套件；子集與限制見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §9），以相對路徑匯入要測試的模組。有測試檔的頁面可以沒有進入點，HTML 可以是空的或只有一個容器（範例與練習「需要 HTML」「需要進入點」的規則對它不適用）；有進入點時它不能是測試檔。每頁最多 8 個一般模組（W12 的上限不變），另外最多 4 個測試檔。練習的測試檔可以是可編輯的（學習者寫測試）或固定的（學習者修改被測試的程式）；變體照常替換固定的模組，例如換上一份有錯的實作。
- **Next app 頁面（W14，FE-4）**：模組放在資料夾裡的模組頁面：`app/`（路由：`app/layout.tsx`、`app/page.tsx`、`app/books/[id]/page.tsx`、`app/books/[id]/not-found.tsx`、`app/loading.tsx`…）、`components/`、`lib/`。有一個模組在 `app/` 底下就是 Next app 頁面；它沒有進入點、HTML 是空的（根 layout 決定文件），最多 16 個模組，資料夾是一般名稱、`[id]`、`[...slug]`、`(group)` 或 `_private`，檔案慣例只有 `page`、`layout`、`loading`、`not-found`。模組之間以相對路徑（可以 `../`）或 `@/`（頁面的根）匯入，套件多了 `next`（型別 `Metadata`）、`next/link`、`next/navigation`、`next/headers`。框架執行的是本站依 Next.js 文件寫的 **App Router 模型**（不是 Next.js：它需要 Node 伺服器與建置），規則、依據的文件與限制見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §10。W12／W13 的頁面名稱照舊平鋪。

### 步驟（`WebStep`）

| 操作 `do` | 做什麼 |
|---|---|
| `click` | 聚焦並點擊（連結、送出按鈕、核取方塊的預設行為都會發生） |
| `input`、`select` | 設定欄位的值，觸發 `input` 與 `change` |
| `check` | 讓核取方塊或選項按鈕成為指定狀態（需要時點擊） |
| `key` | 在元素上觸發 `keydown`、`keyup`；指令稿產生的鍵盤事件沒有預設行為，所以模擬最常用的兩種：Enter／Space 啟動按鈕；欄位裡的 Enter 依瀏覽器的隱式送出規則送出表單（WEB-1：表單有送出按鈕時經由第一個送出按鈕，按鈕停用就不送出；沒有送出按鈕時，只有單一單行欄位的表單會送出）。FE-3（FE13）：Escape 在 `keydown` 沒有被取消時，請最上層的強制回應對話框（以 `showModal()` 開啟的 `dialog`）關閉：先對它送出可取消的 `cancel` 事件，沒有被取消就呼叫 `close()`（接著有 `close` 事件）；以 `open` 屬性開啟的對話框不受影響。「最上層」是包含焦點的那一個，沒有的話是文件裡最後一個開著的強制回應對話框 |
| `submit` | 和送出按鈕相同的 `requestSubmit`（先原生驗證，再 `submit` 事件） |
| `tab` | 按下 Tab（`shift: true` 是 Shift+Tab）（W5）：先把 `keydown` 送給目前有焦點的元素（頁面取消它就不移動，可用來做焦點陷阱），再把焦點移到 Tab 順序的下一個：正數 `tabindex` 在前，其餘依文件順序；停用、隱藏與 `tabindex="-1"` 的元素略過，一組選項按鈕只停一次。FE-3（FE13）：有強制回應對話框開著時，對話框外的一切都是 inert，Tab 與 Shift+Tab 只在對話框裡移動，到頭就繞回另一頭（真的瀏覽器在對話框的最後一個元素之後會先到瀏覽器自己的網址列等介面，再回到對話框；這裡沒有那一站） |
| `scroll` | 把頁面（`selector: ':page'`）或可捲動的元素捲到指定的垂直位置（WEB-2） |
| `resize` | 把檢查頁面的視窗改成另一個寬度（240–1600，可同時指定高度 200–1200）（RWD-0）：同一份頁面在新的寬度重新排版，媒體查詢、百分比、`vw`、flex 換行、grid 的 `auto-fit` 與容器查詢都會跟著變，頁面自己的指令稿也看得到新的 `innerWidth` 與 `resize` 事件 |
| `pointer` | 一支指標在元素上按下、移動、放開或被取消（`type: 'down' \| 'move' \| 'up' \| 'cancel'`，W9，MOB-1）：送出真正的 `PointerEvent`（`pointerId` 1、`isPrimary`、按著時 `buttons` 1），位置是元素的中心或距離左上角 `x`、`y`，`pointerType` 是 `mouse`（預設）、`touch` 或 `pen`。指標捕捉依規格模擬：按著時 `setPointerCapture` 之後的 `move`／`up`／`cancel` 都送到捕捉的元素，並觸發 `gotpointercapture`／`lostpointercapture`；手指或觸控筆已離開時呼叫會丟出 `NotFoundError`，滑鼠沒按著時呼叫沒有效果。不模擬瀏覽器接著做的事：沒有 `click`、相容用的滑鼠事件、捲動、`touch-action` 的效果，只有一支指標 |
| `dispatch` | 在元素上觸發任何型別的事件（`mouseover`、`dblclick`、自訂事件；會冒泡，本來就不冒泡的 `mouseenter`、`focus` 等除外）（WEB-3） |
| `network` | 拿走或還回頁面的網路（`online: false \| true`，W10，MOB-3）：離線時每個請求都失敗（`fetch` 被拒絕），不論路由怎麼寫；由 Service Worker 從快取回答的請求不受影響 |
| `wait` | 讓頁面的計時器執行這麼久（每步最多 10000 ms，全部最多 60000 ms）；時鐘推進之後再等一個真的畫格，頁面交給 `requestAnimationFrame` 的工作會在下一項檢查之前完成（MOB-2）。檢查用的是虛擬時鐘（W2，WEB-3）：不會真的等待，計時器依時間先後、同時間依設定的先後執行，Promise 的回呼在計時器之間照常執行；第一步之前，延遲 0 的計時器已經執行過。預覽裡的計時器是真的。`Date.now()` 不是虛擬的 |
| `navigate` | Next app 頁面（W14）：用戶端導覽到 `path`，和 `router.push(path)`、點擊 `<Link>` 相同（W14b：點擊站內的普通 `<a>` 則是整頁載入，所有 layout 從頭掛載、捲到頁首）：兩個路由共用的 layout 保留（不再渲染、狀態不變），下面不同的區段換成新路由的；靜態與預先產生的路由立刻顯示，動態路由等伺服器的資料（有 `loading.tsx` 時先顯示它） |

| 檢查 `check` | 看什麼 |
|---|---|
| `count` | 符合選擇器的元素個數（等於、至少、至多） |
| `text` | 第一個符合元素的文字（空白合併後相等或包含） |
| `attr` | 屬性存在、等於、包含或不存在 |
| `style` | `getComputedStyle` 的值；期望值可以用瀏覽器會解析成同一個值的任何寫法（`red`、`#f00`、`bold`／`700`），支援 `::before`、`::after` |
| `box` | `getBoundingClientRect` 的寬、高或邊的位置（CSS 像素，預設容許 1px；`op: 'min'` 是「至少」、`op: 'max'` 是「至多」，W9）：預設從頁面的角落量（捲動不影響），`from: ':viewport'` 從視窗的角落量（WEB-2，捲動後檢查 fixed 與 sticky），`from: '<選擇器>'` 從另一個元素的角落量 |
| `hit` | 元素中心點上畫在最上面的是哪一個元素（WEB-2，`document.elementFromPoint`）：檢查重疊與 z-index |
| `value` | 表單控制項的值，或是否勾選 |
| `name` | 元素的無障礙名稱（W5，規則的簡化版）：`aria-labelledby`、`aria-label`、元素自己提供的（圖片的 `alt`、控制項的 `<label>`、`legend`、`caption`、按鈕／連結／標題等的文字），最後是 `title`。由內容組成名稱時照 Chromium 的做法接起來（FE-3，FE13；以 Chromium 自己的無障礙樹逐例比對）：文字節點與行內元素直接相連（React 把 `減少《{title}》` 畫成三個文字節點，名稱是「減少《潮汐的故事》」），區塊層級的部分（block、flex／grid 的項目、清單項目、表格儲存格…）、換行 `<br>`、以 `aria-label` 命名的部分前後各一個空白，有文字的 inline-block 與圖片（或其他替換元素）也是；沒有畫出來的（`display: none`、`visibility: hidden` 的文字）不算；最後合併空白並去掉頭尾 |
| `role` | 元素的角色（W5）：`role` 屬性，或標籤隱含的角色（`button`、有 `href` 的 `link`、`heading`、`navigation`、`textbox`、`checkbox`…；沒有角色是 `generic`） |
| `tests` | 頁面的測試檔在框架裡執行的結果（W13，FE-3；有測試檔的頁面才能用）：`pass: true` 是每個測試都執行並通過（被 `.skip`／`.only` 略過的也不算）、至少 `min` 個（預設 1）、沒有無法載入的測試檔；`pass: false` 是至少一個測試失敗或有測試檔無法載入（這次測試執行失敗）：練習在變體換上有錯的模組，以此確認學習者的測試抓得到錯誤（「你的測試抓得到「…」這個錯誤」）。`name` 只看名稱（`describe > it`）包含這段文字的測試。測試沒有執行或執行器出錯時兩種都不通過；失敗時顯示摘要與第一個失敗的測試和它的訊息 |
| `request` | 頁面用 `fetch` 送出的請求（W3）：對某個方法與路徑至少一次（或剛好 `count` 次）；`body` 比對最後一次送出的 JSON；`state`（W14b，setup 有串流的頁面）：最後一次那個請求的串流狀態是 `open`、`done`、`error` 或 `cancelled` |
| `types` | TypeScript 編譯器對 `script.ts` 的回答（W11，FE-0；在框架外回答）：`clean`（沒有任何診斷）、`error`（有這個代碼的診斷，可指定行）、`accepts`（把一段程式接在檔案後面檢查，沒有診斷）、`rejects`（那段程式有診斷，可指定代碼）。每項只問一件事；失敗時顯示編譯器的原文訊息。W12：模組頁面的 `clean` 是所有模組都沒有診斷，`error` 可以用 `file: 'App.tsx'` 指定在哪個模組（必須是頁面的 TypeScript 模組），`accepts`／`rejects` 的程式是放在頁面模組旁邊的另一個模組，可以 `import { total } from './cart'` |
| `route` | Next app 頁面（W14）：模型建置的路由（在框架外回答，用那一步當下的報告）：`kind` 是 `static`（○）、`ssg`（●）或 `dynamic`（ƒ）；`params` 是 SSG 預先產生的路徑（`['/books/1', '/books/2']`，順序不拘；問它也就是問 ●）；`status` 是網址的回應狀態（200、404、500），模型回應過的網址看最後一次，沒去過的網址只有建置時就知道的（預先產生的路徑、沒有路由、`dynamicParams = false` 不接受的參數）才回答。`path` 是路由的樣式（`/books/[id]`）或網址。失敗時說出模型判斷的種類與理由 |
| `client` | Next app 頁面（W14）：這個模組（`components/AddToCart.tsx`）是否送到瀏覽器（在 `'use client'` 的模組圖裡）；失敗時列出送到瀏覽器的模組 |
| `model-error` | Next app 頁面（W14）：模型回報了這個規則（`rule`）在這個模組（`file`）的錯誤，或（`match: 'absent'`）沒有回報；規則：`hook-in-server`、`server-only-in-client`、`event-handler`、`function-prop`、`not-serializable`、`client-call-on-server`、`segment-config-in-client`、`root-layout`、`async-client`（W14b）、`not-modelled`、`render-error` |
| `storage`、`cookie` | localStorage／sessionStorage 的項目、頁面讀得到的 Cookie（W4）：存在、等於某值或不存在 |
| `worker` | 模擬的 Service Worker 目前的狀態（W10）：`state` 是 `none`（沒有註冊）、`installing`、`waiting`（新版本已安裝、等舊版本放手）或 `active`；`controlling` 另外檢查頁面是否由某個 worker 控制（第一次造訪時 worker 已啟用但頁面還不歸它） |
| `cache` | 快取裡有（或 `match: 'absent'`：沒有）某個路徑的回應（W10）；`name` 指定哪一個快取，不寫就是任何一個 |
| `label` | 表單控制項的標籤文字，依輔助科技讀取的順序：`aria-labelledby`、`aria-label`、對應的 `<label>`（`for` 或包住控制項） |
| `headings` | 標題形成大綱：只有一個 `h1` 且在最前面，之後每個標題最多比前一個深一層 |
| `focus` | 目前取得焦點的元素（`document.activeElement`）。要問「焦點在哪裡」一律用它：選擇器裡的 `:focus`、`:focus-visible`、`:focus-within` 在檢查裡選不到元素（§8），驗證不接受步驟以它們選元素 |
| `console` | 主控台輸出（完全相等，或依序包含） |
| `submitted` | 表單送出的次數、最後一次送出的資料 |
| `navigated` | 最後點擊的連結的 `href` |
| `doctype` | 文件有 `<!DOCTYPE html>` |

每個檢查都有 `label`（用學習者的話說明檢查什麼），在按「檢查」之前就列在練習裡；失敗時顯示瀏覽器裡實際看到的值，不直接給答案。

### 頁面周圍的東西（`setup`，WEB-4）

範例、練習與每個變體都可以帶 `setup: { api?, storage?, cookies? }`：

- `api`（W3）：頁面的模擬伺服器。框架沒有網路，`fetch` 由這些路由回答：`{ method?, path, status?, body?, delay?, fail?, headers? }`。沒有查詢字串的路徑符合任何查詢字串；沒有路由的位址回 404；`fail` 是網路錯誤（`fetch` 被拒絕）；`delay` 走頁面的時鐘（檢查裡是虛擬的）。回應是只有常用成員的物件（`status`、`ok`、`headers`、`json()`、`text()`），不是真的 `Response`：真的回應本文是串流，讀取需要真實時間，虛擬時鐘無法計入。GET／HEAD 帶本文會像瀏覽器一樣被拒絕。`AbortSignal`（`fetch(url, { signal })`，FE-3 加入，給 FE08 以 `AbortController` 解決請求的競態）照瀏覽器的行為：已經中止的 signal 立刻以它的 `reason`（`controller.abort()` 是名為 `AbortError` 的 `DOMException`）拒絕，請求不送出；回應還在延遲中時中止，`fetch` 立刻以同樣的錯誤拒絕、回應永遠不會到，請求已經送出所以仍算在 `request` 檢查裡；回應到了之後才中止則沒有作用（讀取本文不受影響，這是簡化：真正的瀏覽器會讓還沒讀完的本文失敗）。`sw.js` 裡的 `fetch(event.request)` 與 `fetch(url, { signal })` 也一樣。沒有傳 signal 的頁面行為不變（文件除了這段程式逐字相同，以雜湊比對確認）。預覽下方列出每個請求與它得到的狀態碼（被中止的請求顯示「已取消」）。
- 串流的回應（W14，FE-4，給 FE14 的串流 UI）：路由可以給 `stream: [{ text: '…' } | { bytes: [0xe4, 0xbd] } | { error: true }, …]`（每一段可以有 `delay`，和前一段之間的毫秒數，預設 100；第一段從請求開始算），不寫 `body`、`delay`、`fail`。回應和第一段一起到，`response.body` 是框架真正的 `ReadableStream`，每一段以 UTF-8 位元組在它的時間點送出（檢查裡是虛擬時鐘）：`getReader()`、`for await…of`、`TextDecoder` 的 `{ stream: true }`、`TextDecoderStream`、`text()`（讀到結束）都和瀏覽器相同。`bytes` 讓一個字的位元組分在兩段；`{ error: true }`（最後一段）是連線中斷，`read()` 以 `TypeError: network error` 拒絕，它是第一段時 `fetch` 本身失敗；回應之後中止 `AbortSignal` 或 `reader.cancel()` 會讓等待中與之後的 `read()` 拒絕、不再送出任何一段。只有模組頁面能有串流的路由。預覽的請求清單顯示每個串流已送出幾段與它的狀態（傳送中、已完成、中斷、已取消）。設計見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §10。
- `url`（W14）：Next app 頁面一開始的網址（預設 `/`），像在網址列輸入它。
- 每次呼叫不同的回答（W14b）：路由可以給 `responses: [{ status?, body?, stream?, delay?, fail? }, …]`，第 n 次呼叫得到第 n 個，最後一個一直重複（「第一次中斷、重試成功」可以在同一個網址示範）；路由本身這時不寫 `status`、`body`、`stream`、`delay`、`fail`。只有模組頁面可以用。
- `storage`、`cookies`（W4）：頁面有自己在記憶體裡的 `localStorage`、`sessionStorage` 與 `document.cookie`（不透明來源讀不到真的），開始時是 `setup` 所說「上次造訪留下的」內容。預覽重新執行時保留 localStorage 與 Cookie（像重新整理），可以按鈕清除；檢查每次都從 `setup` 開始。
- `offline`、`caches`、`worker`（W10，MOB-3）：有第四個檔案 `sw.js` 的頁面得到一個**模擬的** Service Worker 與 Cache API（沙盒框架的來源不透明，註冊不了真的，也沒有 `caches`）。`navigator.serviceWorker.register('sw.js')` 由 harness 接手：`sw.js` 在自己的範圍執行（`self`、`caches`、`fetch`、`clients.claim()`、`skipWaiting()`），依規格的順序走 `install`（`waitUntil` 的 Promise 失敗就安裝失敗）→ 等待（有舊版本在啟用時）→ `activate` → 控制頁面；頁面的 `fetch` 先交給控制它的 worker 的 `fetch` 監聽器，`respondWith` 的回應就是頁面拿到的回應，沒有回答的請求照常送到模擬伺服器。`setup.offline: true` 是一開始就沒有網路；`setup.caches` 是上次造訪留下的快取內容（`{ 快取名: { 路徑: 內容 } }`）；`setup.worker: true` 是回訪（同一份 `sw.js` 已啟用並從一開始就控制頁面），`setup.worker: { previous: '舊的 sw.js' }` 是部署了新版本（舊版本在控制頁面，新的安裝後等待）。`sw.js` 的原始碼以函式的形式寫進文件（頁面的內容安全政策不允許 `eval`）。預覽多一個「Service Worker 與快取」面板：狀態、是否控制頁面、每個快取的路徑、「切斷網路連線」與「移除 Service Worker 與快取並重新載入」；重新執行等於再造訪一次（帶著上次的 worker 與快取；改過 `sw.js` 就是新版本）。
- `script.ts`（W11，FE-0）：頁面的指令稿可以用 TypeScript 寫（`files.ts`，和 `js` 二選一）。建頁之前先由真正的 TypeScript 編譯器檢查（`strict`、目標 ES2020、只有 ES2020 的語言函式庫與 `console`，沒有 DOM 宣告）並轉譯成 JavaScript，框架執行的是轉譯結果，頁面照真實專案的寫法載入 `script.js`。有型別錯誤仍然會執行（轉譯不等型別檢查），預覽列出診斷。學習者的瀏覽器在第一次需要時才啟動編譯器的 Worker（本站 build 產生的同源 chunk，Worker 再以 dynamic import 載入 lockfile 鎖定的 `typescript` 與 ES2020 標準函式庫宣告）；測試與發布閘門在 Node 用同一個函式。設計與後續階段見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md)。
- 模組與 React（W12，FE-2）：有 `modules` 的頁面在建頁之前，所有模組一起由 TypeScript 編譯器檢查（同一個程式：`strict`、ES2020 加 DOM、`moduleResolution: Bundler`、`jsx: react-jsx`、JavaScript 模組參與解析但不檢查型別），每個模組各自轉譯成 CommonJS（JSX 變成 `require("react/jsx-runtime")`）。文件裡每個模組是交給框架模組登錄表的函式（不用 eval），HTML 裡的進入點換成在原位的行內 module script，文件解析完才啟動進入點；每個模組只執行一次，循環匯入依 CommonJS 的規則。任何模組匯入 `react`／`react-dom` 或用了 JSX 時，文件另外帶上 React 自己的 production CommonJS 檔（`react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`scheduler`，檔頭授權原樣保留）；模組頁面需要的一切（模組的檢查與轉譯、React 的檔案、框架的模組部分）都在課程頁第一次遇到有模組的頁面時才以 dynamic import 載入（`modules-frame.ts`，React 的檔案另一個 chunk），沒有模組的頁面初始載入的 JavaScript 不含這些程式。未捕捉的錯誤標出模組與原始檔的行（「…（App.tsx 第 5 行）」，由編譯器的 source map 換算）。檢查的時序見下方「React 與虛擬時鐘」。設計與限制見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §8。
- 變體可以帶自己的 `setup`（另一份伺服器資料、壞掉的伺服器、回訪的使用者），不一定要換固定檔案。

### 檢查怎麼執行

「檢查」不看預覽，而是把目前的檔案載入一份**全新、固定大小**的頁面（預設 600 × 400 CSS 像素，練習可指定 `viewport`），放在畫面外，依序執行步驟後移除。因此結果和螢幕大小、和學習者在預覽裡點過什麼都無關；響應式課程用 `resize` 步驟在同一次檢查裡換寬度（見下）。有 `variants` 的練習會再用另一份固定檔案（頁面裡不同的資料）執行一次，確認答案不是寫死的；這一部分只顯示通過與否。

未捕捉的錯誤若發生在 `script.js`，主控台會附上行號（「…（script.js 第 3 行）」）。

**在多個寬度檢查同一份答案（RWD-0）。** 框架不能改變自己的大小，所以 `resize` 步驟由框架向父頁要求：父頁（`runFrameJob`）改變畫面外那個框架的寬高，框架等到自己的視窗真的變成要求的大小才繼續下一步。差 1px 的大小，只有在它和原來的大小不同時才算數（頁面縮放時，瀏覽器會四捨五入）；否則從 599px 換到 600px 時，還沒換就已經「只差 1px」，會量到舊的寬度（KNOWN_ISSUES P1-56）。一直沒有變的大小不算換好；只有要的大小和上一次要的一樣時（只改高度），才不必等它變。檢查用的框架不能是 `opacity: 0`：完整的 Chromium 會把它降到大約每秒畫兩次，等畫面更新的檢查會量到舊的圖片尺寸。新的大小可能晚一點才到：站台在「減少動態」時把每個元素的轉場縮成極短（`globals.css`），框架元素的寬度因此晚一個畫格才生效，所以檢查框架自己關掉轉場，而且不靠父頁的回覆、只看自己的視窗。步驟寫成「在第一個寬度檢查 → `resize` → 在下一個寬度檢查…」，每一步都列在課程頁上（「把頁面的寬度改成 1024px」）。`resize` 若沒有成功（2 秒內視窗沒有變成要求的大小），之後的檢查一律不通過並說明原因，直到下一次 `resize` 成功為止：在錯的寬度量到的結果不算數。變體仍然各自從練習的 `viewport` 開始。

**捲軸不佔寬度（RWD-1）。** 檢查用的框架剛好是視窗的大小。在捲軸會佔位置的系統上，比檢查視窗高的頁面原本會窄約 15px（360px 的視窗只剩 345px），寫對的答案會在寬度檢查失敗。所以檢查框架不畫自己的捲軸（harness 以文件採用的樣式表設定 `scrollbar-width: none`，不在頁面上加任何元素或屬性；頁面仍然可以捲動），媒體查詢看到的寬度和排版的寬度一致。頁面裡自己會捲動的元素不受影響。預覽不做這件事。

**會隨視窗改變的圖片（W8，RWD-3）。** 瀏覽器不替看不見的框架更新畫面，而 `<picture>` 的 `media`、`srcset` 與 `sizes` 選哪個來源是在畫面更新時才重新決定的；檢查框架放在畫面外的時候，這些圖片在載入與 `resize` 之後都停在舊的來源。所以檢查框架改放在視窗裡（`position: fixed; left: 0; top: 0; z-index: -1; opacity: 0; pointer-events: none`，仍然看不見、點不到），而且頁面有 `picture`、`img[srcset]` 或 `img[sizes]` 時，harness 在回報 ready 之前與每次 `resize` 之後等待「兩個 animation frame → 所有圖片載入 → 再兩個 animation frame」（每一段都有時限，分頁在背景時只是比較慢）。沒有這類圖片的頁面不等待。只有寬度改變時，瀏覽器可以不重新選圖（HTML 標準允許）：WebKit 只在 `sizes` 裡某個媒體條件的結果改變時才重選，沒有 CSS 寬度的圖片就停在舊的寬度。所以在 WebKit（Safari 與 iOS 上的瀏覽器），`resize` 之後與預覽換寬度之後，harness 把這些圖片的 `sizes` 重寫一次，再放回原樣（KNOWN_ISSUES P1-51）；代價是圖片可能多一次 `load` 事件，和 Firefox 本來的行為相同。Chromium 與 Firefox 自己會重選，不做這一步。`srcset` 裡的 `data:` 網址不能有空白（空白會結束一個候選），要寫成 `%20`。

**對話框與按鍵（W9，MOB-1）。** 頁面有 `<dialog>` 時，每個操作之後多等一個畫格：瀏覽器在下一個畫格才送出 `close` 事件，等過之後，`close` 監聽器寫下的結果下一項檢查就看得到。`method="dialog"` 的表單（或 `formmethod="dialog"` 的按鈕）不再被當成送出攔下，由瀏覽器關閉對話框並設定 `returnValue`。`key` 操作的事件除了 `key` 也帶 `code`（`ArrowRight`、`Enter`、`Space`、`KeyA`、`Digit7`…）。Escape 關閉強制回應的對話框由 `key` 操作模擬（FE-3，見上表）；不模擬的是瀏覽器以真的按鍵防止濫用的細節（例如沒有使用者啟用時 `cancel` 不能取消）。

**React 與虛擬時鐘（W12）。** React 把渲染與 Effect 排成自己的 scheduler 的工作，在瀏覽器裡經由 `MessageChannel` 執行，用的是真實時間，不是檢查的虛擬時鐘。框架的模組登錄表在 `react-dom` 載入前包住 scheduler 的 `unstable_scheduleCallback`／`unstable_cancelCallback`，數著「已排定、還沒做完」的工作；harness 的每一次停頓（每個操作之後、虛擬時鐘每執行一個計時器之後、回報 ready 之前、送出結果之前）都多等到這個數字歸零（最多 1 秒）。所以：第一項檢查看得到 `createRoot().render()` 的第一次渲染；`click`、`input`、`key`、`submit` 之後的 state 下一項檢查就看得到；Effect 裡經過模擬伺服器的 `fetch` 由 `wait` 推進；Effect 裡的 `setInterval`／`setTimeout` 走虛擬時鐘，而且計時器造成的更新、渲染與新的 Effect 都在那個計時器的時間點完成，時鐘才往下走（「每次 state 改變就排下一個 `setTimeout`」的寫法因此正確）。沒有 React 的頁面不受影響。

**測試怎麼執行（W13，FE-3）。** 有測試檔的頁面，框架在頁面載入後、回報 ready 之前執行全部測試：頁面自己的內容先移開（測試看到空的 body），依課程列出的順序載入每個測試檔（每個檔案拿到頁面模組的新實例），依宣告順序執行測試，每個測試之後卸載 `render` 的元件，最後把頁面放回；之後的步驟照常執行，`tests` 檢查由這份報告回答。測試在虛擬時鐘上執行：測試在等待而沒有其他事在進行時，時鐘直接走到下一個計時器或下一次 `waitFor` 的重試，所以 `findBy*`、模擬伺服器的延遲與計時器都不用真實時間。每個測試最多 5000 ms 虛擬時間、2000 ms 真實時間；時鐘上沒有任何可等的東西時，每隔 10 ms 看一次，連續 50 次都沒有動靜才算不會結束（以次數計，所以執行緒正忙的頁面不會被誤判）；全部測試共用 4000 ms 真實時間。**用完真實時間的測試標成 `late`，說的是裝置也可能是程式，所以不算失敗，也不算抓到錯誤**：結果取決於它的 `tests` 檢查是「沒有檢查完」，面板寫「沒有跑完」（FIX-CHECK-TURNS，2026-12-12；之前一律算失敗）。預覽也執行同一套測試（測試期間換成虛擬計時器，結束後還原真實的），結果顯示在「測試結果」面板。

載入或檢查超過 6 秒視為逾時：那一次的每一項都寫「沒有檢查完」並說明原因，**不算通過，也不寫成未通過**（FIX-CHECK-TURNS，2026-12-12；之前寫成未通過）。編譯器載入失敗時相同。結果寫「沒有檢查完：N 項還沒有結果，不算通過。」；同時有未通過的項目時寫「還沒通過：N 項未通過，M 項沒有檢查完。」。不會結束的迴圈仍由迴圈保護在 1.5 秒停下（§5），那是有結果的檢查，不是逾時。

**誰等誰（`src/lib/webcode/turns.ts`，FIX-CHECK-TURNS）。** 一頁上的所有框架和課程頁共用一條執行緒，而 6 秒是牆上的時間，所以慢的裝置在檢查時如果還有好幾個預覽在載入，或正在準備，答案正確也會逾時。規則：

- 檢查獨佔這一頁，按下就開始（一次只有一個，後面的等前面的結束）。**正在載入**的預覽停下來，框架移除；檢查（含隱藏的版本）結束後重新載入，還沒開始的接在後面。已經載入完的預覽不動。檢查不等預覽：慢的裝置上九個預覽的載入比任何一輪都久，等到上限之後它們仍在載入，檢查還是會和它們同時進行。
- 預覽在自己的框架開始之前要做的事（收下編譯器的結果、組出整份文件、重畫課程頁）也等檢查結束（`outsideChecks`）：在同樣的裝置上，這些事佔掉第一輪 6 秒裡的 1 秒以上。編譯本身在 Worker 裡進行，不用等。
- 會跑測試的預覽一次一個（FE-5）。其他的預覽彼此不等，沒有檢查時立刻開始，和以前一樣。
- 每一輪都有自己的上限，時間到就讓出：預覽 10 秒（`TURN_MS`，只影響排在後面的測試預覽）；檢查是每次 6 秒 ×（1 + 隱藏的版本數）再加 10 秒。所以檢查卡住時，預覽也一定會繼續。離開這一課時立刻讓出。
- 被停下或還不能開始的預覽，在框架的位置寫「正在檢查答案，這個預覽先暫停，檢查完會自動載入。」，高度和框架相同，所以頁面不會跳動。
- 檢查進行時，已經載入的預覽維持原本的畫面，檢查完才換成檢查過的檔案；學習者在這段時間按過「執行」時，以學習者的為準。
- **學習者先往下走，檢查就結束**（`useCheckInTurn` 的 `cancel`）：改了答案、按「重設」或離開這一課時，檢查的框架立刻移除，後面的版本不再執行，晚到的結果丟棄，預覽立刻恢復。所以畫面上的結果一定屬於目前的答案，新的檢查不用等舊的。檢查進行中再按一次沒有作用，同時來的兩次按下也只檢查一次。

## 4. 框架裡的 harness（`src/lib/webcode/harness.ts`）

文件由 `webDocument(files, nonce)` 組成：CSP 與 harness 指令稿放在 `head` 的最前面。頁面在 `<head>` 之前寫了別的東西時（`pageFront` 只跳過空白、單純的 doctype、註解與 `<html>`），就放在那些東西之前，由瀏覽器提早開始 `head`。執行後把自己和 CSP 的 `<meta>` 從 DOM 移除，所以 DOM 樹就是頁面自己的樣子（`script` 的個數、`head` 的子元素都不受影響）。它負責：

- 記錄 `console.log／info／warn／error`、未捕捉的錯誤與被拒絕的 Promise；值的顯示方式固定（字串原樣、物件與陣列以 JSON、元素以 `<tag#id.class>`）。未捕捉的錯誤與被拒絕的 Promise 會標成已處理（WEB-1）：它們是頁面自己的事，只顯示在頁面的主控台，不會算在承載框架的課程頁上（`console.log`、`console.error` 仍會出現在瀏覽器的開發者工具）。
- 攔截連結與表單送出（§2）。
- 回報 DOM 的大綱（標籤、id、class、其他屬性、自己的文字；最多 200 個元素），預覽中 DOM 或主控台改變時再回報一次。
- 執行父頁面送來的步驟，回傳每一步的原始結果；訊息文字由 `judge()` 在父頁面產生。
- W12：有模組的頁面才多一段模組部分（`modules-frame.ts` 的 `HARNESS_MODULES`，插在 harness 自己的錯誤監聽器之前；harness.ts 沒有改變，沒有模組的頁面文件和 W12 之前逐字相同）：模組登錄表（`__liModuleAt` 先說明每個模組在文件的哪一行與它的行號對照，`__liModule` 交出程式，`__liBoot` 啟動進入點）、計算 React scheduler 的工作、標出模組與行號的錯誤回報。
- W13：有測試檔的頁面再多一段測試部分（`tests-frame.ts` 的 `HARNESS_TESTS`，緊接在模組部分之後，自己一個 IIFE。沒有測試檔的頁面，文件和 W13 之前的差別只有同一批的兩個修正：每一頁 harness 的 `fetch` 多了 `AbortSignal` 的處理，模組頁面的登錄表多了 `./cart.js` → `cart.ts` 的解析；把這兩段換回原本的程式，每一份文件都和 W12 逐字相同（以雜湊比對確認）：測試執行器、`expect` 與 `vi`、Testing Library 的 `render` 與查詢、user-event，以及 React 的 act 替代（攔下 scheduler 的工作與 React 的 microtask，在 `render` 回傳前做完）。它包住 harness 與模組部分的幾個函式：`start`（ready 之前先執行測試）、`post`（每則訊息附上報告 `tests`）、`check`（`tests` 檢查的原始結果帶著報告）、`load`（沒有解析成功的模組以它的 SyntaxError 回答）、`record`（測試執行中的未捕捉錯誤讓那個測試失敗）、`one`（user-event 以 harness 自己的操作作用在元素上）、`counted`（scheduler 的攔截）。
- W14：setup 有串流路由的模組頁面多一段串流部分（`stream-frame.ts` 的 `HARNESS_STREAM`，在模組部分之後）：包住 harness 的網路函式 `netFetch` 與 `post`（請求清單帶每個串流的段數與狀態）。Next app 頁面多一段 Next 部分（`next-frame.ts` 的 `HARNESS_NEXT`，在模組部分與串流部分之後，帶著 app 的計畫）：兩個模組圖、伺服器端的渲染、路由器、建置與串流；它包住 `start`（ready 之前先建置並顯示第一個網址）、`tick`／`framed`／`settled`（時鐘每一輪結束時提交已準備好的回應）、`act`（`navigate` 操作）、`check`（`route`、`client`、`model-error` 的原始結果帶著報告）、`post`（每則訊息附上報告 `next`）。其他頁面的文件和 W13 逐字相同（所有既有課程的 2522 份文件以雜湊比對確認）。

父頁面與框架之間只用 `postMessage`，每個框架有自己的亂數 nonce：父頁面只相信來自那個框架、帶著那個 nonce 的訊息。

## 5. 迴圈保護（`src/lib/webcode/loop-guard.ts`）

沙盒框架不一定在另一個行程：`while (true) {}` 會凍結整個分頁。指令稿放進框架之前，`while`、`do…while` 與傳統 `for` 的條件會被包起來：`while (cond)` 變成 `while (__liLoop()&&(cond))`。同一個工作（task）裡的迴圈共用 1.5 秒的額度（以瀏覽器自己的時鐘計算，頁面換掉 `Date.now` 也一樣），用完就丟出錯誤「迴圈執行太久，已被停止（可能是不會結束的迴圈）」，指令稿結束、頁面繼續可用。

- 只在原位插入，不增減行，錯誤的行號不變；`for…of`、`for…in`、`for await` 不處理。
- 處理 `script.js` 與 HTML 裡的行內 `<script>`（傳統與 module）；`onclick="…"` 這類行內事件屬性裡的迴圈不處理。
- 這是 tokenizer，不是 parser：看不懂的原始碼（未結束的字串、括號不成對，本來就是語法錯誤）原樣交給瀏覽器回報。

## 6. 頁面（`src/components/curriculum/webcode-lesson.tsx`）

- **範例**：檔案以程式碼顯示（伺服器端上色，新增 HTML 與 CSS 的語法上色），旁邊是在沙盒框架裡執行的頁面；下方是分頁標題、主控台輸出、連結與表單的去向，以及「瀏覽器建立的 DOM 樹」（瀏覽器補上的 `tbody`、自動結束的 `p` 都看得到）。「動手改這個範例」可以修改檔案並重新執行。
- **練習**：固定的檔案唯讀顯示；可編輯的檔案各有一個有標籤的編輯區；「執行」更新預覽，「檢查」執行步驟，「重設」回到起始內容。步驟清單在檢查前就看得到，結果（通過、未通過、沒有檢查完）寫在同一份清單與 `aria-live="polite"` 的區域。
- **Next.js 模型（W14）**：Next app 頁面的預覽旁多一個面板（`role="status"`，名稱「標題：Next.js 模型」，標題明說是「本站依 Next.js 文件寫的教學模型，不是 Next.js 本身」）：網址列（目前的網址、最後一次回應的狀態碼，輸入網址按「重新載入」像在瀏覽器的網址列重新載入）、建置報告（像 `next build` 的路由表：○／●／ƒ 加上文字與模型的理由、SSG 預先產生的路徑、建置時的請求）、送到瀏覽器的模組（原始碼大小與合計）、模型找到的錯誤。請求清單在伺服器發出的請求前標「伺服器」，串流的請求後面有「（串流 3 段，已完成）」。
- **測試結果（W13）**：有測試檔的頁面，預覽旁多一個「測試結果」面板（`role="status"`，無障礙名稱「標題：測試結果」）：每個測試檔、每個測試的 ✓／✗／○ 與「通過／失敗／略過」（符號只是裝飾，文字說明結果）、失敗訊息（保留換行、在面板裡換行，手機不會橫向捲動）與摘要（「3 個測試：2 個通過、1 個失敗」，另列略過的測試與無法執行的測試檔）。內容來自預覽框架自己執行的測試；按「執行」或「檢查」都會重新執行預覽，面板跟著更新（新的結果出來之前顯示「正在執行測試…」）。測試檔和其他模組一樣以檔名顯示與編輯。
- **模組（W12）**：每個模組以檔名顯示（`.tsx` 用 TSX 的語法上色，TypeScript 的文法會把 JSX 標籤當成型別；`.jsx`／`.js` 用 JavaScript 的），每個可編輯的模組有自己的編輯區，標籤是檔名與種類（`App.tsx TSX`），無障礙名稱是「標題：App.tsx」。型別檢查面板列出每個診斷的檔名、行、欄、代碼與訊息（「App.tsx 第 6 行第 5 個字：TS2741 …」）；模組頁面需要的程式（編譯器、React 的檔案、模組部分）載入失敗時，面板顯示和 W11 相同的「無法載入 TypeScript 編譯器（第一次使用需要網路連線）」，頁面不執行。
- **設計控制面板（W18）**：有 `design` 的範例或練習由延遲載入的設計檢視顯示：說明模式（入門、中階、進階、挑戰）的一行字、與預覽並排的控制項（`<fieldset>`「設計控制項」裡有標籤的原生欄位：色彩選擇器加十六進位欄、滑桿加數字欄、選單；超出範圍時 `aria-invalid` 並說明範圍、不套用）、唯讀可收合可複製的「控制項產生的 CSS」（進階模式是編輯區，直接修改後控制項停用並說明）、「檢查」與「重設」；每項檢查前面有分類標籤（A 標準、B 本課規範、C 設計指引）。挑戰模式是既有的編輯區加上分類標籤。參考解答列出每個控制項的值與產生的 `style.css`。詳見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈W18 實作紀錄〉。
- **預覽寬度（RWD-0）**：範例或練習有 `widths`（1–5 個 240–1600 的整數）時，預覽上方有一組按鈕（`role="group"`，目前的選項以 `aria-pressed` 標示）：每個寬度一顆，加上「填滿欄位」。選了寬度，框架就真的是那麼寬（裡面的頁面依那個寬度排版，媒體查詢看得到），選定的寬度是頁面視窗的寬度（框線畫在外面），欄位比較窄時用 `transform: scale()` 縮小顯示，並寫出「頁面寬 1024px，縮小成 40% 顯示」；切換寬度不會重新載入頁面，頁面變高時框架跟著長高。一開始顯示第一個寬度。
- **預留的高度（CLICK-LOST-B，2026-12-15）**：每個預覽區塊（畫面與下面的測試結果、主控台等）從伺服器送出時就有載入完成後的高度，載入時下面的內容不會移動。高度由 `pnpm preview-heights` 在 Chromium 與 WebKit 量、取較高的，存在 `src/content/curriculum/preview-heights.json`（只在伺服器讀）；樣式依區塊自己的寬度（容器查詢）從 18 個量過的寬度選最寬但不超過的那一個，寫在預覽旁邊（同一格裡）的空白元素上，區塊因此至少有那麼高。**尺寸容器不能包住預覽的 iframe**：WebKit 有時會先用零寬排版框裡的頁面，格線的列高就停在那時的高度（`e2e/preview-heights.spec.ts` 會檢查）。學習者把頁面改短再執行時保留原來的高度，按鈕不會移走；改長時照樣長高。沒有 JavaScript 時不留空白。做法與量測見 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md)。
- **無障礙**：編輯區是原生 `textarea`，Tab 鍵照常移動焦點（沒有鍵盤陷阱）；檢查進行中按鈕用 `aria-disabled` 而不是 `disabled`，焦點留在按鈕上；框架有 `title`；通過與否除了顏色還有文字與圖示。沒有動畫，不需要為 `prefers-reduced-motion` 另外處理（頁面自己的 CSS 看得到讀者的設定）。
- **手機**：程式碼與預覽在 760px 以下改為上下排列；長行在自己的區塊內捲動，頁面不會橫向捲動；觸控裝置的編輯區字級為 16px（避免聚焦時縮放）。

## 7. 驗證

| 測試 | 內容 |
|---|---|
| `tests/webcode-lesson.test.ts` | 文件的組成（harness、CSP、樣式表與指令稿的位置、跳脫）、檔案合併、DOM 大綱、失敗訊息、內容的靜態檢查（`webContentProblems`） |
| `tests/webcode-loop-guard.test.ts` | 迴圈保護的轉換：包住哪些條件、不誤判字串／樣板／註解／正規表示式／屬性名稱、轉換後的程式意義不變 |
| `tests/webcode-runner.test.ts`（Chromium） | 每一種檢查與操作、主控台、連結與表單的紀錄、瀏覽器實際建立的 DOM、隔離（不能連網、讀不到父頁面與儲存空間）、無窮迴圈被停止、逾時、練習的判定與隱藏檢查 |
| `tests/webcode-lesson-dom.test.tsx` | 範例與練習元件：沙盒屬性、只相信自己框架的訊息、編輯與重新執行、結果的宣告、焦點、重設 |
| `tests/webcode-turns.test.ts`、`e2e/check-turns.spec.ts` | 檢查與預覽誰等誰、每一輪的上限、檢查之後預覽一定繼續；瀏覽器裡檢查期間沒有別的預覽在載入或準備；逾時寫「沒有檢查完」 |
| `tests/webcode-capability.test.ts` | 由藍圖建立的課通過驗證與發布閘門；`web-code` 內容與能力互相綁定；其他能力與已發布課程不變；網頁基礎島尚未發布 |
| `tests/curriculum-webcode.test.ts`（Chromium） | **每一堂** `web-code` 課：範例的 `observe` 全部成立且沒有未捕捉的錯誤；參考解答通過所有檢查與變體；起始內容與每個常見錯誤不通過 |
| `tests/webcode-runner.test.ts`「a test runner in the frame (FE-3: W13)」、`tests/webcode-typescript.test.ts`「test files and the test API's declarations (FE-3: W13)」、`tests/webcode-lesson.test.ts`、`tests/webcode-lesson-dom.test.tsx`、`tests/webcode-capability.test.ts` 的「(FE-3: W13)」 | W13：Chromium 裡的純函式測試（正確與有錯的實作）、每個 matcher 與它的失敗訊息、DOM matcher、依角色與名稱查詢、受控表單上的 user-event、`fetch` 之後的 `findBy`、`vi.fn`／`vi.spyOn`、render 的 act 替代、測試之間與檔案之間的隔離、無法載入的測試檔、逾時、`.skip`／`.only` 與 `name`／`min`、預覽裡的測試、兩種練習（替函式寫測試、替元件寫測試）的參考解答、起始內容、常見錯誤與有錯的變體；宣告與實作一致、子集以外是型別錯誤、只有測試頁面拿到宣告、Worker 延遲載入；驗證、判定、面板（React 的案例每次測試各跑三次） |
| `tests/webcode-typescript.test.ts`、`tests/webcode-runner.test.ts`「modules, TSX and React (FE-2: W12)」 | W12：模組檢查器（選項、帶檔名的診斷、React 宣告、DOM 只在模組頁面、探針、轉譯與行號對照、Worker 協定與延遲載入）；Chromium 裡的多模組頁面、找不到的模組、React 的計數器、受控輸入、清單、條件渲染、表單驗證、Effect 與 `fetch`、虛擬時鐘上的 `setInterval`、TSX 型別錯誤、模組練習（React 的案例每次測試各跑三次） |
| `tests/webcode-runner.test.ts`「a Next.js App Router model (FE-4: W14)」與「streamed answers from the pretend server (FE-4: W14)」、`tests/webcode-next.test.ts`、`tests/webcode-lesson-dom.test.tsx`、`tests/webcode-capability.test.ts` 的「(FE-4: W14)」 | W14：Chromium 裡的路由、版面的狀態、Promise 的 params、not-found、`generateStaticParams` 與 `dynamicParams`、async Server Component 的 fetch、Client Component、hooks 與不能序列化的 props 的模型錯誤、loading 與 Suspense 的串流順序、建置報告、送到瀏覽器的模組、`router`／`usePathname`／`useParams`、Next 練習、預覽的重新載入；串流的回應（逐段、拆開的中文字、中止、中斷與重試）。Node：路由、模組圖、建置錯誤、檢查的判定、驗證、`next/*` 子集的宣告、延遲載入。React 與 Next 的案例每次各跑三次 |
| `tests/preview-heights.test.ts`、`e2e/preview-heights.spec.ts` | CLICK-LOST-B：每個預覽都有量過的高度，量的時候預覽與畫出預覽的共用程式和現在一樣（指紋，不開瀏覽器）；瀏覽器裡第一次繪製就有預留的高度，改短、改長、重設、視窗改寬與轉向後按鈕的位置，留白不會被讀出來，沒有 JavaScript 時不留空白；每一課載入時，預覽推開下面的內容累計不超過 22 px（用執行測試的那台機器的字型；Firefox 只記錄） |

**新增或修改網頁預覽之後**（範例或練習的檔案、起始內容、`widths`、`height`、`setup`）：執行 `pnpm preview-heights <課號>`（要在 Mac 上執行：第三次量測用 macOS 內建的字型代替 Linux 的；需要 `pnpm exec playwright install chromium webkit`，會先建置），提交 `preview-heights.json`。沒有重產時 `tests/preview-heights.test.ts` 會失敗並寫明要執行的指令。只改說明文字、`observe` 或練習的解答與步驟不必重產。改了畫出預覽的共用程式（`marks.ts` 的 `DRAWING_FILES`）時執行 `pnpm preview-heights --all`：先在三個寬度量全部課程（約 6 分鐘），高度都沒變就只更新指紋，有變才全部重量（18 個寬度、三種量法，這台 Mac 約 36 分鐘）。只改註解不會改變指紋。

Chromium 是 Playwright 的 headless Chromium，頁面的載入方式和課程頁完全相同：同一個 `webDocument`、同一個 sandbox 屬性、同一個父頁面函式（`runFrameJob`，以原始碼在瀏覽器裡執行）。CI（`trials-ci`）在 Vitest 之前安裝它，沒有瀏覽器就失敗；本機沒有安裝時這些測試略過並標示 Not Executed（和沒有 JDK 時的 Java 測試相同），安裝方式：`pnpm exec playwright install chromium`。

## 8. 已知限制

- 自動測試只在 Chromium 驗證。課程只使用各瀏覽器行為一致的功能；`box` 檢查只量明確指定大小的盒子（不依賴字型的文字寬度），未捕捉錯誤的訊息文字各瀏覽器不同，檢查不比對錯誤訊息。
- 圖片、字型與媒體只能用 `data:` URI；頁面不能載入外部資源。`fetch` 只會得到課程宣告的模擬回應（W3）：伺服器不解析查詢字串與請求本文，請求的標頭不記錄，沒有 CORS 與快取；`AbortSignal` 只作用在等待回應的時候（回應到了之後中止，讀取本文不受影響），而且頁面由 Service Worker 以 `respondWith` 回答的請求（例如從快取回答），中止不會讓頁面的 `fetch` 失敗（worker 自己轉送到網路的 `fetch(event.request)` 則會）。
- 儲存空間是記憶體中的替代品（W4）：只支援方法（不支援 `localStorage.name`），沒有 `storage` 事件與容量限制；Cookie 的 `path`、`Secure`、`SameSite` 不模擬，`HttpOnly` 的寫入會被忽略。
- 無障礙的 `name` 與 `role` 是規則的簡化版（W5），不是完整的稽核；即時區域的朗讀、焦點外框與真正的螢幕閱讀器行為無法檢查。
- 迴圈保護不涵蓋行內事件屬性、無窮遞迴的 Promise 與 `for…of` 無限的產生器；這些情況仍可能讓分頁沒有回應，重新整理即可。
- 鍵盤操作是指令稿產生的事件，只模擬 §3 列出的預設行為（Enter／Space、隱式送出、Tab 的焦點順序、Escape 關閉強制回應的對話框）；方向鍵不移動游標或選項。
- 焦點與 `:focus*`（FIX-FOCUS，2026-12-12；取代 FE-3 的說明）：框架和課程頁共用同一個鍵盤焦點。以前頁面的 `focus()` 會把整個視窗的焦點移進檢查框架或預覽（Chromium 還會捲動課程頁），WebKit 則多半不移動。現在**學習者不在這個框架裡的時候，焦點只留在框架裡**（`focus-frame.ts`）：`document.activeElement`、`document.hasFocus()`、`focus`／`blur`／`focusin`／`focusout` 事件和瀏覽器一致，學習者的焦點不動；學習者自己進入預覽之後，用的是瀏覽器自己的焦點。`showModal`、`show`、關閉對話框、不合格的表單、點標籤、`select()` 都一樣。
  - 頁面有 `:focus`、`:focus-visible`、`:focus-within` 規則時，焦點第一次移動時把這些規則在原處放寬（`widen-frame.ts`，和 W17 同一個改寫），以屬性 `data-li-focus`、`data-li-focus-within` 標記，所以樣式照著套用；`:focus-visible` 和 `:focus` 同時成立（和沒有人按過任何東西的框架一樣）。沒有這種規則的頁面不加任何屬性；DOM 大綱不顯示這些屬性。
  - 不再受視窗在不在前景影響：每一位學習者、每一種瀏覽器的結果相同。
  - 限制：不畫瀏覽器預設的焦點外框；`querySelector(':focus')`、`matches(':focus')` 找不到（讀 `document.activeElement`），所以驗證仍不接受步驟的選擇器用 `:focus*`；shadow DOM 與 `adoptedStyleSheets` 的規則不放寬；有焦點的元素被拿出頁面時不送 `blur`（和 WebKit 相同，Chromium 會送）；`popover` 的 `autofocus`、網址片段、頁面裡的框架、`delegatesFocus` 仍用瀏覽器的焦點（檢查結束時還給課程頁）。
- 強制狀態（W17，UI-0，2026-12-06）：上一條的焦點外框，以及指令稿做不出來的 `:hover`、`:active`，現在用動作 `{ do: 'state', selector, state: 'hover' | 'focus-visible' | 'active', on?: boolean }` 強制，和開發者工具的「強制元素狀態」相同：第一次強制時，文件裡含 `:hover`、`:focus-visible`、`:focus`、`:active` 的選擇器在原處放寬成 `:is(:hover, [data-li-state~="hover"])`（特異性與疊層位置不變），元素加上 `data-li-state` 記號，之後的 `style`、`contrast`、`distinct`、`scale` 都看得到這個狀態。焦點不移動（`document.activeElement` 不變），所以結果和學習者的視窗有沒有系統焦點無關，`focus` 檢查也照舊。沒有 `state` 步驟的頁面不載入這段程式，樣式表與 DOM 都不變。驗證照舊不接受步驟的選擇器用 `:focus*`（訊息不變），也不接受 `:hover`、`:active`（訊息指向 `state`）；`:focus-within` 不強制。範例與練習可以列出 `states`，預覽上方就有狀態切換器。形狀、改寫規則與限制見 [UI0_DESIGN_LAB_CAPABILITY.md](UI0_DESIGN_LAB_CAPABILITY.md)〈W17 強制狀態（2026-12-06）〉。
- 無障礙名稱與 Chromium 的已知差異：W5 的規則對清單項目（`li`）也由內容組成名稱，Chromium 沒有；CSS 產生的內容（`::before`／`::after` 的 `content`）不算進名稱；`aria-labelledby` 指到的元素本身是 `hidden` 時，這裡得到空字串（瀏覽器會用它的文字）。
- `input` 操作以程式設定欄位的值：瀏覽器只對使用者親手輸入的文字套用 `minlength`／`maxlength` 的驗證，所以這兩個屬性無法用檢查重現。
- 響應式課程（RWD-0）：檢查與預覽改變的只有視窗的寬高。裝置像素比不由檢查控制（`srcset` 選了哪一個檔案取決於它，不檢查；`sizes` 的顯示寬度與 `picture` 的來源可以量測，W8）、使用者縮放、`prefers-color-scheme` 與 `prefers-reduced-motion` 不能在檢查裡切換、沒有觸控事件與螢幕方向；手機瀏覽器在沒有 viewport meta 時的虛擬視窗也無法重現（預覽一律是 `width=device-width` 的行為）。
- Service Worker 與快取是模擬的（W10）：只攔截頁面的 `fetch()` 呼叫，不攔截頁面本身的載入（導覽）、圖片、樣式表與指令稿；沒有推播、背景同步與真正的持久化（只在預覽的「重新執行」之間保留）；`Cache` 的比對只看路徑與查詢字串（不看方法、`Vary` 與標頭），回應與 W3 一樣是只有常用成員的物件（有 `clone()`）；範圍只有一個（整個頁面），`registration.update()` 不做事，`unregister()` 回報 `false`；`sw.js` 和頁面在同一條執行緒上，事件之間不會被停止，沒有 `self.registration`、`clients.matchAll` 與 `importScripts`，`event.request` 不是真的 `Request`。課文在 MOB09 一開始就說明這些差別，並指向真實網站的開發者工具。
- 瀏覽器會強制的規則，模擬的版本同樣強制（`tests/webcode-runner.test.ts`「what a browser enforces holds here too」）：回應的本文只能讀一次，`cache.put` 會取走本文，沒有 `clone()` 就存進快取再交給頁面，頁面的 `fetch` 會失敗；快取只收 GET 的回應；`respondWith` 只能在監聽器自己的那一輪呼叫一次（`await` 之後才呼叫會丟出錯誤，請求改走網路）；`fetch(event.request)` 帶著頁面的方法、標頭與本文；只有啟用中的 worker 能 `clients.claim()`；沒有網路時註冊不了新的 `sw.js`（已有 worker 的回訪維持原狀）；文字相同的 `sw.js` 不算新版本；`sw.js` 裡沒有 `window`、`document`、頁面的儲存空間、`parent`、`top` 與 `alert`，`globalThis` 與 `location` 是 worker 自己的；`new Response()`、`Response.json()` 與 `Response.error()` 可以在 `sw.js` 裡使用。
- `navigated` 比對的是連結上寫的 `href`，不解析相對路徑；捲動位置沒有檢查。
- Next.js 的 App Router（W14）是本站依文件寫的模型，不是 Next.js：沒有 HTML 的預先產生與 hydration、RSC payload、預先載入、Route Handler、Server Action、`redirect`、`useSearchParams`、`template`／`error`、Cache Components；Server Component 和頁面在同一個 `window`。規則、依據與課程作者要避開的事見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §10。
- 串流的回應（W14）只在模組頁面；每一段是一個 chunk（不模擬背壓與網路自己的切分）。
- 測試執行器（W13）是本站的教學子集，不是 Vitest 或 Testing Library：沒有的 API 是型別錯誤，執行環境與真實專案的差別（同一個 `window`、共用的儲存空間與請求紀錄、自動前進的虛擬時鐘）與課程作者要避開的寫法見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §9。

## 9. 之後的引擎階段（依課程需要，向下相容）

| 階段 | 內容 | 需要的課 |
|---|---|---|
| W1（WEB-1、WEB-3 完成） | 框架內的錯誤只算在頁面自己的主控台、Enter 的隱式送出；`script.js` 在頁面載入它的位置執行（`<head>` 裡先於 body、`defer` 以「body 結尾執行」模擬、`type="module"` 由瀏覽器延後）；未捕捉的錯誤附上 script.js 的行號；harness 壓成一行，不佔文件的行數 | WEB03–WEB04、WEB08 |
| W2（WEB-3 完成） | 虛擬時鐘：檢查裡的 `setTimeout`／`setInterval` 排在虛擬時鐘上，由 `wait` 推進 | WEB10 |
| W3（WEB-4 完成） | 框架裡固定回應的 `fetch`（路由、狀態碼、延遲、失敗）、`request` 檢查與預覽的請求清單 | WEB11 |
| W4（WEB-4 完成） | 記憶體中的 `localStorage`、`sessionStorage` 與 Cookie、`storage`／`cookie` 檢查、預覽保留儲存的資料 | WEB12 |
| W5（WEB-4 完成） | 無障礙檢查：`name`、`role`，以及 `tab` 操作的 Tab 順序 | WEB13 |
| W7（RWD-0、RWD-1 完成） | `resize` 操作（同一份答案在多個寬度檢查）、預覽寬度切換 `widths`、切換後回報頁面高度；檢查框架不畫自己的捲軸 | RWD01– |
| W8（RWD-3 完成） | 檢查框架放在視窗內並做畫面更新：`picture` 的來源與 `sizes` 的顯示寬度在載入與 `resize` 之後都能以盒子量測 | RWD10 |
| W9（MOB-1 完成） | `pointer` 操作與模擬的指標捕捉、`box` 的 `op: 'min' \| 'max'`（觸控目標）、按鍵的 `code`、對話框的 `close` 事件與 `method="dialog"` | MOB01– |
| W10（MOB-3 完成） | 模擬的 Service Worker 與 Cache API：第四個檔案 `sw.js`、生命週期（install／waiting／activate／控制）、頁面的 `fetch` 經過 worker、`setup.offline`／`caches`／`worker`、`network` 操作、`worker` 與 `cache` 檢查、預覽的 Service Worker 面板 | MOB09、MOB13 |
| W11（FE-0） | TypeScript 頁面：`script.ts` 由真正的編譯器檢查與轉譯（Worker／Node 同一個函式）、`types` 檢查、預覽的診斷面板、TypeScript 上色與測驗片段 | FE02– |
| W12（FE-2） | ES 模組與 React：`modules` 檔案與 HTML 的進入點、框架裡的 CommonJS 模組登錄表、所有模組一起型別檢查（React 的宣告在檢查器的 `node_modules`，與 DOM 宣告一起延遲載入到 Worker）、`types` 的 `file` 與模組旁的探針、React 的 production 檔延遲載入並放進框架、React 的工作在每次檢查前做完、錯誤標出模組與行、編輯器與診斷面板列出每個模組、TSX 上色 | FE04–FE09、FE13 |
| W13（FE-3） | 框架裡的測試執行器：`*.test.ts(x)` 測試檔、`vitest`／`@testing-library/react`／`@testing-library/user-event` 名稱下的教學子集與它的手寫宣告（延遲載入到 Worker）、虛擬時鐘上的 `waitFor`／`findBy`、React 的 act 替代、`tests` 檢查、預覽旁的測試結果面板 | FE08、FE09、FE12、FE13、FE15 |
| W14（FE-4；W14b 補上 `async-client`、普通 `<a>` 的整頁載入、`responses`、`request` 的 `state` 與模組頁面的 DOM async iterables） | Next.js App Router 的明說模型：資料夾裡的模組（`app/`、`components/`、`lib/`）、由檔案樹產生路由、巢狀 layout 與用戶端導覽、動態區段與 Promise 的 `params`、`generateStaticParams`／`dynamicParams`、`notFound()` 與 not-found、Server／Client Component 的兩個模組圖與序列化規則、靜態／SSG／動態的建置與理由、`loading.tsx` 與 `<Suspense>` 的串流、`next/*` 子集的手寫宣告與 `PageProps`／`LayoutProps`、`navigate` 操作與 `route`／`client`／`model-error` 檢查、預覽旁的模型面板；模擬伺服器的串流回應（`stream`） | FE10、FE11、FE14、FE15 |
| W15（UI-0，2026-12-06） | 顏色與逐一檢查：既有 `text`、`attr`、`style`、`box`、`name`、`role` 的 `every: true`（每個畫出來的符合元素都要通過，失敗時說出第幾個、是誰）、`style` 的 `match: 'includes'`、`contrast`（文字與非文字、AA／AAA、大型文字、沿 DOM 往上的 alpha 合成；背景圖片、漸層、透明度、濾鏡、遮罩、重疊元素、非 sRGB 的顏色一律「無法判定」而不通過）、`color`（HSL 範圍）。新檢查都在課程資料寫出分類 `category`（A 標準、B 本課規範、C 設計指引），結果與失敗訊息帶著它。框架只量測（`design-frame.ts`，只在有設計步驟的檢查文件裡），父頁面以純函式判定（`design.ts`，對比只用 `src/lib/contrast.ts`）；兩者是延遲載入的 chunk，沒有設計步驟的頁面文件與初始 JavaScript 不變。細節見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈W15／W16 實作紀錄〉 | UI02–UI15（UI 設計島） |
| W16（UI-0，2026-12-06） | 版面與層級：`scale`（間距、字級、行高、行長、尺寸在尺度、倍數或範圍上；`per: 'em'`）、`rank`（主次的排序）、`grouping`（組間與組內的間距比）、`align`（彼此對齊，或落在容器內容框的欄線上，每次 `resize` 後重新量）、`same`（一致）、`distinct`（看得出差別，`nonColor` 要求不只靠顏色）。同 W15 的分類、延遲載入與判定方式 | UI02–UI15 |
| W17（UI-0，2026-12-06） | 強制元素狀態：動作 `{ do: 'state', selector, state: 'hover' \| 'focus-visible' \| 'active', on?: boolean }`，像開發者工具的「強制元素狀態」。第一次強制時，文件的樣式表（遞迴進入群組規則與巢狀規則）裡含 `:hover`、`:focus-visible`、`:focus`、`:active` 的選擇器在原處放寬成 `:is(:hover, [data-li-state~="hover"])`，特異性與疊層位置不變；記號寫在元素的 `data-li-state`（`hover`、`active` 也寫在祖先，`focus-visible` 帶著 `focus`），焦點不移動，檢查框架讓強制引起的轉場立刻結束，DOM 大綱略過這個屬性。驗證拒絕步驟與設計檢查的選擇器用 `:hover`、`:active`。範例與練習的 `states`（1–4 個元素）讓預覽上方出現狀態切換器（每個元素一組 `role="radiogroup"` 的原生選項按鈕：預設、滑過、鍵盤焦點、按下），只改變預覽。程式在兩個延遲載入的 chunk（檢查用的 `states-frame.ts`、預覽的切換器），沒有 `state` 步驟或 `states` 的頁面不載入，文件與 DOM 不變。細節見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈W17 強制狀態（2026-12-06）〉 | UI12（UI 設計島） |
| W18（UI-0，2026-12-06） | 設計控制面板與漸進式的 CSS 學習模式：課程宣告 `webCode.modes`，範例與練習以 `design` 宣告自己的模式（`beginner` 只用控制項、`intermediate` 加上帶控制項名稱註解的 CSS、`advanced` 也可以直接改 CSS、`challenge` 用既有的編輯區）；控制項（顏色與背景、長度、沒有單位的數字、尺度、字重，目標是選擇器加屬性或 `:root` 的自訂屬性）的狀態是唯一的來源，`style.css` 由純函式 `designCss` 算出，面板練習以 `designExercise` 從起始、解答與錯誤的狀態建出（錯誤以 `fails` 指名它不通過的檢查，在 Chromium 驗證）；預覽以 harness 的即時樣式表部分換掉 `style.css`，不重新載入；進階模式手寫 CSS 後控制項停用、不反向解析；每項檢查顯示 A／B／C 分類。設計檢視是延遲載入的 chunk，沒有 `design` 的頁面與初始 JavaScript 除了課程頁的載入分支以外不變。細節見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈W18 實作紀錄〉 | UI01–UI15（UI 設計島）、DSY 的 token 面板 |
| W6（未建立） | 載入時間軸與指標的模型（不是量測）。WEB14 改以頁面呈現順序與版面位移，量測交給真實的開發者工具；模型留在 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md) 的 `metric-explorer` | — |

## 10. 藍圖活動的對應（`webFromBlueprint`）

| 藍圖活動 | 課 | 本島的做法 |
|---|---|---|
| `dom-explorer` | WEB02–WEB09 | `dom-explorer`，`['web-code']` |
| `pipeline-diagram`、`concurrency-timeline`、`memory-inspector`、`a11y-checker`、`metric-explorer` | WEB01、WEB10、WEB12、WEB13、WEB14 | 這些互動尚未建立（見 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md)）；課改用頁面（`dom-explorer`），不放替身 |
| `protocol-sequence` | WEB11 | `dom-explorer`，`['web-code']`（WEB-4 決定）：頁面向模擬伺服器送出請求，預覽列出每個請求與回應的狀態碼，這份清單就是請求與回應的順序，不另外加 `network-protocol` 情境 |
| `challenge-stages` | WEB15 | `['web-code', 'visualization']` |

### 響應式設計島（`responsiveFromBlueprint`，RWD-0）

響應式設計島（RWD）是第二座以 `web-code` 撰寫的島。藍圖的 `responsive-sim`、`flexbox-playground`、`grid-playground`、`mobile-nav-sim` 是 `/learn` 底下既有的獨立實驗（課文以「互動實驗島」提到它們，作為延伸練習）；課程頁裡的活動一律是 `dom-explorer`、`['web-code']`：可切換寬度的預覽，加上在多個寬度檢查的練習。綜合專題（`challenge-stages`）是 `['web-code', 'visualization']`。各課的範圍與批次見 [RESPONSIVE_DESIGN_ISLAND](RESPONSIVE_DESIGN_ISLAND.md)。

## 11. 批次規劃（依編號連續發布）

| 批次 | 課 | 引擎 |
|---|---|---|
| WEB-1 | WEB01–WEB04 | W1（需要的部分） |
| WEB-2 | WEB05–WEB07 | `hit`、`scroll`、相對於視窗的 `box` |
| WEB-3 | WEB08–WEB10 | W1（錯誤行號、`defer`）、W2（虛擬時鐘）、`dispatch` |
| WEB-4 | WEB11–WEB13 | W3（模擬伺服器）、W4（儲存空間）、W5（名稱、角色、Tab） |
| WEB-5 | WEB14–WEB15 | 沒有新增引擎；綜合專題（challenge-stages） |

WEB01 發布時（WEB-1），網頁基礎島從 `PREPARED_ISLAND_IDS` 移到 `ISLAND_IDS`，網頁與應用開發群島第一次有已開放的課；WEB-5 發布後全島 15 堂完成。
