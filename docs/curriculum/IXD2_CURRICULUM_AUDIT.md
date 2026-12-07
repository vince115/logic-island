# IXD-1b 準備：D1、D2 已核准、W18c 與全島稽核（IXD01–IXD14）

> 2026-12-08。產品負責人核准了 D1 與 D2。本文件記錄核准的內容、它們在既有引擎上怎麼落實（W18c：進階模式的 HTML 片段；IXD11 的減少動態模型），以及互動設計島 14 堂課逐課的能力、設定、實作狀態與剩下的阻礙。依據：[IXD0_READINESS_AUDIT](IXD0_READINESS_AUDIT.md)（稽核）、[IXD0_INTERACTION_DESIGN_CAPABILITY](IXD0_INTERACTION_DESIGN_CAPABILITY.md)（IXD-0 紀錄）、[IXD1_LESSON_MATRIX](IXD1_LESSON_MATRIX.md)（IXD-1 規劃；D1、D2 原本的選項與取捨），以及 `src/content/curriculum/lessons.ts` 的 `IXD_SHAPES`。
>
> D1、D2 不再是待決定的事項；之前文件中「等 D1」「等 D2」的敘述，以本文件為準。

## 1. 已核准的負責人決定

### D1（已核准）：IXD 的學習者可以在漸進的模式下修改 HTML

核准的內容（負責人的要求，整理成條列）：

- 互動設計島仍以互動設計為主，不變成另一座前端程式島。
- 漸進揭露：
  - 入門：視覺控制項，不必修改 HTML；
  - 中階：視覺控制項，頁面的 HTML 可以閱讀；
  - 進階：修改相關的 HTML 片段；
  - 挑戰：在適合的地方，依互動需求獨立完成。
- HTML 修改適合教：語意 HTML、原生的互動元素、無障礙名稱與標籤、鍵盤操作、焦點管理、元件狀態、ARIA 屬性、表單互動與錯誤回饋。原生 HTML 的語意優先於不必要的 ARIA。
- 不要求學習者從零寫完整的 HTML 文件（除非核准的課程明確需要）；不把 HTML 語法的熟練度當成無關的完成條件。
- 重用既有的 web-code 基礎與已核准的沙箱限制；不引入任意指令稿的執行，不削弱既有的安全邊界。
- IXD04、IXD05 解除阻礙。

在既有引擎上的對應：

| 等級 | 實作 | 學習者看到的 | 學習者能改的 |
|---|---|---|---|
| 入門 | W18 面板的 `beginner`（既有） | 控制項；產生的 CSS（唯讀、可收合）；「頁面的 HTML（固定，不用修改）」可以展開閱讀 | 只有控制項 |
| 中階 | W18 面板的 `intermediate`（既有） | 同上；CSS 的每一條宣告上方標出它來自哪一個控制項 | 只有控制項 |
| 進階（標記） | **W18c**：`design: { mode: 'advanced', edit: 'html' }`（本批新增，§2） | 編輯器裡的 `index.html`（一個小頁面的片段）；頁面的 `style.css`、`script.js` 以「固定，不能修改」顯示 | 只有 `index.html` |
| 進階（樣式） | W18 面板的 `advanced`（既有，UI12 起） | 控制項，也可以直接改產生的 CSS | `style.css` |
| 挑戰 | `challenge`（既有）；起始檔案有 HTML 時，說明改為「依互動需求自己完成頁面」（§2） | 練習自己的編輯器 | 起始檔案（HTML，也可能有 CSS） |

稽核原本的選項 B（「屬性或文字的選項控制項」：從課程列出的值裡選一個寫進 HTML）**沒有建**：負責人核准的是直接修改相關的 HTML 片段，既有的編輯器與檢查就做得到，不需要改變「面板只產生 CSS」的模型。

### D2（已核准）：IXD11 可以提供頁面層級的減少動態模擬

核准的內容：

- 模擬不能取代對使用者系統無障礙偏好的真正支援。
- 預設跟隨系統的偏好；提供一個標示清楚的減少動態模擬；說明模擬不會改變作業系統的設定。
- 實作真正的 `prefers-reduced-motion` 支援；尊重真正的系統偏好；系統要求減少動態時，不強加不必要的動畫。
- 重設要回到預設的「跟隨系統」。
- 必要的互動回饋不能只靠動畫。
- 同時測試課程層級的模擬與瀏覽器真正的媒體偏好；適當時使用 Playwright 的 `reducedMotion` 模擬。

落實的模型（不需要新的引擎階段，在 IXD11 的固定頁面與測試完成）：

- 頁面的 CSS 把減少動態的宣告同時寫在 `@media (prefers-reduced-motion: reduce)` 與 `:root[data-motion="reduce"]` 之下（UI13 以 `data-theme` 代替 `prefers-color-scheme` 的前例）。系統要求減少時，不論模擬開或關，頁面都是減少的版本：模擬只能「加上」減少，沒有「強制播放動畫」的狀態。
- 固定頁面上有一個有標籤的原生控制項，例如「動態：跟隨系統（預設）」與「模擬減少動態」兩個選項，旁邊寫明「模擬只影響這個預覽，不會改變作業系統的設定」；「重設」移除 `data-motion`，回到跟隨系統。
- 狀態的改變另有不靠動畫的訊號（文字、圖示、外框），減少動態時一樣看得到。
- 檢查：課內的頁面練習以 W1 的 `click` 打開模擬，再以 W16 的 `style` 量結果（例如 `animation-name`、`transition-property`）；E2E 以 Playwright 的 `page.emulateMedia({ reducedMotion: 'reduce' })` 與 `'no-preference'` 確認預覽框裡真正的媒體查詢：系統要求減少時不打開模擬也是減少的版本，沒有要求時動畫存在，打開模擬後減少，重設後回到跟隨系統。（專案的 `playwright.config.ts` 預設 `reducedMotion: 'reduce'`，測試 `no-preference` 時要在測試裡改。）
- 網站本身已尊重系統偏好（`src/app/globals.css` 的 `@media (prefers-reduced-motion: reduce)`）；預覽框是另一份文件，所以 IXD11 的頁面要有自己的規則。
- 稽核 §6 第 7 點仍適用：模擬證明的是頁面上那一條規則，不證明作業系統的設定會生效；2.3.3 是 AAA，不能說成違反 AA。
- 稽核 G2（時間值的檢查：`scale` 接受 `ms`）沒有做，也不需要：時長與緩動放在個案與測驗，標明是設計指引（C）。

## 2. W18c：進階模式的 HTML 片段（實作紀錄）

- **型別**（`src/lib/webcode/lesson.ts`）：`WebExerciseDesign` 多一種 `WebHtmlFragmentDesign = { mode: 'advanced'; edit: 'html' }`。它不是面板，沒有控制項與狀態；練習的常見錯誤是檔案（和一般 web-code 練習一樣），各自以 `fails` 指出不通過的檢查。
- **驗證**（`src/lib/webcode/controls.ts` 的 `designContentProblems`、`htmlFragmentProblems`）：
  - 只能是 `{ mode: 'advanced', edit: 'html' }`，沒有 `controls`、`initial`、`solution` 的狀態；
  - 起始檔案、參考解答與每個常見錯誤都只有 `index.html`；固定檔案只有 `style.css`、`script.js`，沒有 HTML、`script.ts`、模組或 `sw.js`；
  - 課程寫的片段（起始、解答、常見錯誤）沒有 `<script>`、`<style>`、`<link>`、行內 `style=` 或事件處理屬性（`onclick=` 這類）：頁面的指令稿與樣式是固定檔案，片段只有標記；
  - 參考解答不等於起始檔案；常見錯誤不等於參考解答，沒有狀態，一定指出 `fails`；
  - 課程的 `webCode.modes` 要列出 `advanced`（和其他設計模式一樣）。
  - 在瀏覽器裡（`webBehaviourProblems`）：參考解答通過所有檢查，起始檔案與每個常見錯誤不通過，常見錯誤不通過的正是它指出的那一項。面板的控制目標檢查（`controlTargetProblems`）不套用在它身上。
- **介面**（`src/components/curriculum/webcode-controls.tsx`）：和挑戰一樣用練習自己的編輯器（`WebFilesExerciseBox`），外框是 `data-design-mode="advanced"`、`data-design-edit="html"`，模式說明是「進階：修改頁面的 HTML 片段：只改和這個互動有關的標記，例如標籤、名稱、狀態、順序與文字。頁面的樣式與指令稿固定，不需要寫完整的文件；『檢查』只看結果，不看寫法。」設計檢查（W15／W16）照常標出 A／B／C；W5 的檢查沒有分類。參考解答以檔案顯示（`database-lesson.tsx` 不把它當成面板）。
- **挑戰的說明**：挑戰的起始檔案有 HTML 時，模式說明改為「依互動需求自己完成頁面…」；起始檔案只有 CSS 的挑戰說明不變。已發布的課都沒有挑戰練習，UI 的課不受影響。
- **安全邊界不變**：頁面在同一個沙箱框架裡執行（`WEB_SANDBOX = 'allow-scripts allow-forms'`，不同源、沒有彈出視窗與頂層導覽）與同一份內容安全政策（沒有任何網路）；沒有新的權限、新的執行方式或新的 API。學習者在編輯器裡打的內容和其他 web-code 練習一樣只在這個沙箱裡執行；課程自己寫的片段由驗證器保證只有標記。
- **沒有改的**：面板（W18、W18b）、W17、設計檢查、UI 的建構器輸出、`WEB_STAGES_BUILT`（W18c 和 W18b 一樣擴充 W18，沒有自己的階段編號）。
- **測試**：`tests/webcode-controls.test.ts`（驗證規則）、`tests/webcode-controls-dom.test.tsx`（介面：一個 HTML 編輯器、固定的 `style.css` 與 `script.js`、模式說明、沒有面板；挑戰的新說明）、`tests/webcode-runner.test.ts`（Chromium：參考解答通過、起始檔案與常見錯誤不通過它們指出的檢查）。固定的範例是 `tests/support/webcode-design-fixture.ts` 的 `htmlFragmentExercise`（註冊表單：替欄位加上 `<label for>`、以 `aria-describedby` 關聯錯誤訊息；送出空白後頁面的指令稿標上 `aria-invalid`）。
- **限制**：
  - 片段是整個 `index.html`；所以頁面要小，只放和這個互動有關的元素，不是在大文件裡框出一塊。
  - 檢查只看結果，不看寫法；W5 的名稱、角色與標籤是本站簡化的規則，不是螢幕閱讀器的輸出（稽核 §6 第 3 點）。

## 3. 全島稽核（IXD01–IXD14）

「能力」是課需要的引擎階段（`IXD_SHAPES` 的 `stages`）；「設定」是逐課的 `IXD_SHAPES` 列、`ixdFromBlueprint` 與撰寫工具；「阻礙」只列真正的阻礙（負責人決定、缺少的引擎、未合併的依賴）。

| 課 | 需要的能力（主要） | 能力已有嗎 | 設定 | 實作狀態 | 剩下的阻礙 |
|---|---|---|---|---|---|
| IXD01 可供性、訊號與回饋 | W1、W5、W15、W16、W17、W18（入門）、CA1 | 已建 | 列已有 | 已發布（#129，main `b14d434`） | 無 |
| IXD02 心智模型與一致性 | W1、W5、W15、W16、W18（入門）、CA1 | 已建 | 列已有 | 已發布（#129） | 無 |
| IXD03 原型：低擬真與高擬真 | CA1、CA2、W1（固定頁面） | 已建 | 列已有 | 已發布（#129） | 無 |
| IXD04 錯誤預防與錯誤訊息 | W1、W5、W15、W16、W17、W18（入門、中階、**進階 HTML**）、CA1、CA2 | 已建；W18c 在本批 | 列已有（加上 `advanced`） | 已發布（IXD-1b，批次 74，#132 → main `c224d1e`） | 無（D1 已核准） |
| IXD05 表單設計 | W1、W5、W7、W9、W15、W16、W18（入門、中階、**進階 HTML**）、CA1、CA2 | 已建；W18c 在本批 | 列已有（加上 W1、`advanced`） | 已發布（IXD-1b，批次 74，#132 → main `c224d1e`） | 無（D1 已核准） |
| IXD06 載入、空狀態與進度 | W1、W2、W3、W5、W9、W15、W16、W18（入門、中階、進階 HTML）、CA1、CA2 | 已建 | 本批新增 | 已發布（IXD-2，批次 75，#133 → main `583512c`） | 無 |
| IXD07 導覽模式 | W1、W5、W7、W9、W15、W16、W18（入門、中階、進階 HTML）、CA1、CA2 | 已建 | 本批新增（藍圖 `mobile-nav-sim` 對到 `dom-explorer`） | 已發布（IXD-2，批次 75，#133 → main `583512c`） | 無 |
| IXD08 無障礙原則：POUR 與 WCAG | CA1、CA2（以個案為主）、W1、W5、W15、W16、W18（入門、進階 HTML） | 已建 | 本批新增（藍圖 `a11y-checker` 對到 `case-analysis`） | 已發布（IXD-2，批次 75，#133 → main `583512c`） | 無 |
| IXD09 鍵盤與螢幕閱讀器的使用情境 | W1、W5、W15、W16、W17、W18（入門、中階、進階 HTML）、CA1 | 已建（W17 自 UI-4） | 本批新增（`a11y-checker` 對到 `dom-explorer`） | 已發布（IXD-2，批次 75，#133 → main `583512c`） | 無 |
| IXD10 目標尺寸、Fitts 定律與手勢設計 | W1、W5、W7、W9、W16、W18（入門、中階）、CA1、CA7 | 已建（Fitts 的 ID 不在引擎算，稽核 G5） | 本批新增 | 已發布（IXD-2，批次 75，#133 → main `583512c`） | 無 |
| IXD11 動效：時間、緩動與減少動態 | W1、W16、W17、W18（入門、中階）、CA1、CA2；D2 的頁面模型 | 已建（不需要新階段；G2 不做） | 本批新增 | 已發布（IXD-3，批次 76，#134 → main `aac0777`） | 無（D2 已核准） |
| IXD12 原型測試與迭代 | CA1、CA7、CA8（以個案為主）、W1（固定頁面） | 已建 | 本批新增 | 已發布（IXD-3，批次 76，#134 → main `aac0777`） | 無 |
| IXD13 介面文案與微文案 | CA1、CA2（以個案為主）、W5、W18（進階 HTML） | 已建；W18c 在本批 | 本批新增 | 已發布（IXD-3，批次 76，#134 → main `aac0777`） | 無 |
| IXD14 綜合專題：可存取的互動原型 | W1、W2、W3、W5、W7、W9、W15、W16、W17、W18（中階、進階、挑戰）、CA1、CA2、challenge-stages | 已建；挑戰的說明在本批 | 本批新增 | 已發布（IXD-4，批次 77，#135 → main `486d3a7`） | 無 |

小計：14 堂都已發布（IXD01–IXD14，IXD-1a 到 IXD-4，#129–#135；最後是 main `486d3a7`），互動設計島 14／14。Production 最終驗收見 [ixd-acceptance](../planning/evidence/ixd-acceptance/README.md)。

## 4. 批次

| 批次 | 課 | 內容 |
|---|---|---|
| IXD-1b 準備 | 無 | 本文件；W18c；IXD04–IXD14 的 `IXD_SHAPES` 列；`island-capabilities.json` 改為 `ready`；進度文件重新產生 |
| IXD-1b | IXD04–IXD05 | 第一批用到進階 HTML 片段的課 |
| IXD-2 | IXD06–IXD10 | 載入與空狀態、導覽、POUR、鍵盤與焦點、目標尺寸 |
| IXD-3 | IXD11–IXD13 | IXD11 依 D2 的模型；IXD12、IXD13 以個案為主 |
| IXD-4 | IXD14 | 綜合專題單獨一批（同 UI-5） |

## 5. 課程能力的狀態與佇列（限制）

- `island-capabilities.json` 的 `status` 只有 `ready`、`prepared`、`missing` 三種，`scripts/curriculum-queue.ts` 依它與課的先修排出下一批。這三種只描述「能力」：**它分不出缺少的是引擎能力、還沒做的逐課設定，還是負責人的決定。**所以 IXD-0 到 IXD-1a 期間，互動設計島雖然有能力，仍記為 `missing`（和 UI 設計島在 UI-1 到 UI-4 一樣），以免佇列提出 IXD04。
- 本批之後，D1、D2 已核准，每一課都有列，能力都已建，所以記為 `ready`。佇列依課的先修排出的下一批是 IXD04–IXD08（IXD04 的先修 IXD02、IXD06 的 IXD01、IXD07 的 IXD02、IXD08 的 IXD01 都已發布，IXD05 的先修 IXD04 在同一批之前），沒有任何一課的實際前提未滿足。
- 依負責人的指示，本批不重構佇列的資料模型；這個限制記在這裡，之後若需要區分「待設定」「待決定」，另案處理。

## 6. 給撰寫者（D1、D2 之後）

- `webCode.modes` 等於該課 `IXD_SHAPES` 列的 `modes`；有 `advanced` 的課要有一個進階的 HTML 片段練習（W18c）。
- 進階的 HTML 片段練習：
  - 用 `design: { mode: 'advanced', edit: 'html' }`；起始檔案只有 `index.html`，是一個小頁面，只放和這個互動有關的元素；頁面的樣式與指令稿放在 `fixed` 的 `style.css`、`script.js`。
  - 只修和互動有關的標記：標籤（`<label for>`）、名稱、原生元素（`<button>` 代替可點的 `<div>`）、狀態屬性（`aria-expanded`、`aria-invalid`、`aria-current`）、關聯（`aria-describedby`）、順序、文字。原生 HTML 優先，不加不必要的 ARIA；題目與解說說明為什麼。
  - 不要求寫完整的文件；提示要給出需要的語法（例如屬性的寫法），讓 HTML 語法不成為無關的門檻。說明解釋互動的理由，不是教 HTML 語法。
  - 檢查用 W5（`label`、`name`、`role`、`tab`、`focus`）、`attr`、`text`，必要時先 `click`、`submit` 或 `key`；W5 的檢查沒有分類，`label` 與說明寫明是本站簡化的規則。片段裡不能有 `<script>`、`<style>`、`<link>`、行內 `style=` 或事件處理屬性（驗證器會擋）。
  - 至少兩個常見錯誤，各自真的不通過它指出的檢查。
- 入門與中階的面板練習、個案、分類 A／B／C、不誇大無障礙的規則，照 [IXD0_INTERACTION_DESIGN_CAPABILITY](IXD0_INTERACTION_DESIGN_CAPABILITY.md) §7 與 UI 設計島。
- IXD11 依 §1 D2 的模型寫頁面；挑戰（IXD14）依互動需求寫，起始檔案可以有 HTML 與 CSS，至少一個有分類的設計檢查。
