# DSY-0：設計系統島的逐課稽核與能力規劃（DSY01–DSY12）

> 日期 2026-12-09。負責人已核准 DSY 工作流（2026-12-09 指示〈DSY Curriculum Preparation and Parallel Production〉）。核准的前提是 MD2 Session 沒有重疊的實作範圍；MD2 Session 已在同日確認。
>
> 分工：
> - 本 Session：DSY 教材與它需要的 web-code 實作。
> - MD2 Session：MD2／process-model（含 DSY11 需要的 BPMN）。
> - AI Session：CLD。
>
> 本文件是 DSY-0：一份逐課稽核，加上依稽核提出的能力規劃。它沒有寫課，也沒有改程式。
>
> **整座島不算準備好**：每一課各自標示能不能寫。

## 1. 依據

**藍圖**
- `src/content/world/planning-data.json`：島嶼 `design-systems` 的說明在 121–127 行，DSY01–DSY12 的列在 9663–9984 行，來源是 `docs/planning/data/curriculum-blueprint.json` 10891–11236 行。
- 每一列都有 `learningObjectives`、`concepts`、`outcome`、`difficulty`、`activity`、`exerciseType`、`prerequisites`、`recommended`。

**登錄**
- `src/content/world/islands.ts:92`：`fromPlan('design-systems','DSY',4,12,'#6d4c41')`。
- `docs/curriculum/data/island-capabilities.json`：`"design-systems": { "capability": "design-token board", "status": "missing" }`。
- `schema.ts`：
  - `ISLAND_IDS` 沒有 DSY，`ISLAND_IDS` 前的註解寫明設計區的順序是 UI、UX、IXD、DSY；
  - `PREPARED_ISLAND_IDS` 是空的；
  - `LessonPrefixWritten` 與 `ISLAND_PREFIX` 沒有 DSY。

**引擎**
- web-code：
  - `src/lib/webcode/lesson.ts`：W18 的型別在 255–310 行；
  - `src/lib/webcode/controls.ts`：`CONTROL_PROPERTIES` 在 36–43 行，`keywordAllowed` 在 70–74 行，`cssValue` 在 95–103 行，`designCss` 在 147–161 行；
  - `src/components/curriculum/webcode-controls.tsx`：`ChoiceField`，140–150 行。
- 已建的階段：
  - `lessons.ts:588`：`CASE_STAGES_BUILT = ['CA1', 'CA2', 'CA3', 'CA4', 'CA7', 'CA8', 'CA9']`；
  - `WEB_STAGES_BUILT`：W1–W5、W7–W18，含 W18b 關鍵字控制項、W18c HTML 片段。

**課程規則**
- `validateCurriculum`（`schema.ts:646-660`）規定一座島的課是它「依 ID 順序的前 n 堂」（01..n）。§4 G4 說明它對 DSY11、DSY12 的影響。

**前例**
- [IXD0_READINESS_AUDIT](IXD0_READINESS_AUDIT.md)：本稽核的格式。
- [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)：
  - §3.9 寫好的 DSY 對應：「W18 的 `variable` 控制項就是 token 面板」「DSY04 的主題沿用 UI13 的 `data-theme`」；
  - W18、W18b、W18c 的紀錄。
- UI09（`content/UI09.ts:13-14`）的註解：「No control writes a token reference (var(--x))」。這證實了 G1。

## 2. 本島教什麼，和相鄰的島怎麼分

各島的分工：

| 島 | 教什麼 |
|---|---|
| UI | 單一畫面的視覺設計：層級、間距、字體、色彩、對比、單一元件的狀態外觀 |
| IXD | 互動行為：可供性、回饋、錯誤、表單、導覽、鍵盤、動效、原型測試 |
| UX | 研究：訪談、可用性測試、資訊架構（本 Session 不負責） |
| **DSY** | **可重複使用的基礎**：token 與分層、跨元件的一致、可擴充（主題、多品牌）、規格、文件、版本與治理 |

同一個概念在兩座島都會出現。DSY 換一個角度教，不重教：

| 概念 | 已發布的課 | DSY 的角度 |
|---|---|---|
| 色票與語意色 | UI09（色階、語意色、對比） | DSY02、DSY03：命名、分層、別名，「改一處、處處跟著變」。不重教配色與對比的計算 |
| 深色主題 | UI13（`data-theme`，越高的表面越亮） | DSY04：同一組語意 token 在多個主題、多個品牌之間覆寫。主題的視覺判準引用 UI13 |
| 元件狀態 | UI12（懸停、焦點、停用、錯誤的外觀） | DSY05：變體 × 尺寸 × 狀態的組合與數量控制，元件規格的結構 |
| 無障礙原則 | IXD08、IXD09（POUR、鍵盤與螢幕閱讀器） | DSY07：把要求寫進元件規格，讓用到它的頁面自動符合 |

教學方式：
- 沿用 web-code 與 case-analysis。
- 優先用視覺控制項與產生的 CSS（W18 的漸進式模式）。

不做：
- 新的通用設計編輯器；
- Storybook 的替代品；
- 類似 Figma 的畫布；
- 新的課程活動（`design-token-board`、`case-study-board`、`a11y-checker`、`pipeline-diagram`、`process-model` 都不登錄成課程活動，同 UI、IXD 的做法）。

## 3. 逐課稽核

**欄位與標記**
- 「需要」是達成藍圖目標所需的能力，「已有」是 `origin/main` 8278a5b 上已建的。
- 「設定列」是建議的 `DSY_SHAPES`，格式同 `UI_SHAPES`、`IXD_SHAPES`：`{ blueprint, activity, capabilities, stages, modes }`。
- 「推定」表示沒有實際探針；分鐘數依 UI 45–55、IXD 50–60 的前例，也是推定。

**模式的規則**（同 UI-0c §3）
- 入門課：`['beginner']`。
- 中級課：`['beginner', 'intermediate']`。
- 進階課：依課決定；W18c 的 HTML 片段需要 `advanced`。

| 課 | 目標（藍圖 `learningObjectives`） | 互動（建議） | 需要的能力 | 已有的能力 | 設定列（建議） | 撰寫準備度 | 阻擋 |
|---|---|---|---|---|---|---|---|
| DSY01 什麼是設計系統（入門，45 分推定） | 區分風格指南、元件庫與設計系統；說明效益與成本；評估團隊是否需要 | 個案板：把十幾份團隊產出（色票 PDF、按鈕元件、使用規範……）歸成三類（CA1 `classify`）；以決策表判斷三個虛構團隊是否需要設計系統（CA2）；以簡單的工時表算導入與維護的成本（CA3，可選）。範例頁：同一個「加入書單」按鈕在三個頁面各做一次，`observe` 三者不一致（W16 `same` 的反例） | case-analysis CA1、CA2（CA3 可選）；web-code 範例（W16） | 全部已建 | `{ blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], stages: ['CA1', 'CA2', 'W16'], modes: [] }`（web-code 只放範例，同 IXD03） | **可寫** | 無 |
| DSY02 Design Tokens：色彩、字體、間距（入門，50 分推定） | 把設計決策寫成具名的 token；為色彩、字體與間距建立 token；找出寫死而應改用 token 的地方 | 面板：以 `variable` 控制項（顏色、尺度、字體堆疊）建立一組 token，頁面元件已經用 `var()` 引用，檢查元件的實際外觀（W15 對比、W16 `scale`、`same`）。個案：命名規則（`classify`），以及從一段 CSS 指出寫死的值（CA1 `select`） | web-code W15、W16、W18；case-analysis CA1 | 全部已建 | `{ blueprint: 'design-token-board', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W15', 'W16', 'W18', 'CA1'], modes: ['beginner'] }` | **可寫**。「把寫死的值換成 token」今天只能做成個案的選取。W18d（§4 G1）之後可以做成面板練習（選單選 token 名稱），屬加強，不是前提 | 無 |
| DSY03 Token 分層：基礎、語意、元件（中級，55 分推定） | 區分三層 token；**用別名讓語意 token 指向基礎 token**；判斷一個值應該放在哪一層 | 面板：語意 token 與元件 token 以選單選擇指向哪一個 token（`--color-action: var(--blue-700)`）。檢查分兩步：先 `click` 頁面自己的「調整品牌色階」按鈕（頁面的 `script.js` 改一個基礎 token），再以 `style` 確認元件跟著變（W1 加 W15）。寫死色碼的答案在改色前外觀相同，改色後不跟著變，所以會失敗。個案：值歸到哪一層（CA1 `classify`） | web-code W1、W15、W16、W18 **加 W18d 的 token 參照控制項**；case-analysis CA1 | 缺 W18d：沒有控制項會寫 `var(--x)`（`keywordAllowed` 對 token 只收字體堆疊或單一關鍵字，UI09 註解證實） | `{ blueprint: 'design-token-board', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W1', 'W15', 'W16', 'W18', 'W18d', 'CA1'], modes: ['beginner', 'intermediate'] }` | **不可寫**（W18d 之後可寫）。核心目標是別名本身，不能只放課文 | G1（W18d） |
| DSY04 主題與多品牌（中級，55 分推定） | 用語意 token 支援淺色與深色主題；以覆寫支援多個品牌；檢查每個主題的對比 | 面板：在 `[data-theme="dark"]`、`[data-brand="…"]` 的規則裡覆寫語意 token（選單選基礎 token）。檢查：`click` 頁面的主題、品牌切換鈕（UI13 的做法），每個主題各跑一次 W15 對比（`every: true`）。個案：哪些 token 該隨主題變、哪些不該（CA1）；主題 × 語意 token 的矩陣（CA1 `matrix`）；CA4 對比表可選 | web-code W1、W15、W16、W18 **加 W18d 的選擇器範圍自訂屬性**；case-analysis CA1（CA4 可選） | 缺 W18d：`variable` 目標只寫在 `:root`，選擇器目標的屬性限於 `CONTROL_PROPERTIES`，沒有「某個選擇器裡的 `--x`」。檢查框架固定 `color-scheme: light`（`frame.ts:50`），沒有 `prefers-color-scheme` 模擬，所以沿用 `data-theme`（UI0 §3.9 已寫） | `{ blueprint: 'design-token-board', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W1', 'W15', 'W16', 'W18', 'W18d', 'CA1'], modes: ['beginner', 'intermediate'] }` | **不可寫**（W18d 之後可寫） | G1、G2（W18d）；G4（排在 DSY03 之後） |
| DSY05 元件解剖：結構、變體、狀態（中級，55 分推定） | 拆解元件的組成部分；定義變體、尺寸與狀態的組合；避免變體數量失控 | 面板：按鈕元件的變體（`.btn--primary`、`.btn--quiet`）與尺寸（`.btn--sm`）規則，強制狀態檢查懸停、焦點、按下（W17）。不同變體的狀態要分得出來，且不只靠顏色（W16 `distinct` 的 `nonColor`）；同一個狀態在每個變體一致（`same`）。個案：變體 × 尺寸 × 狀態的矩陣（CA1 `matrix`），以及組合數的計算與刪減（CA3） | web-code W15、W16、W17、W18；case-analysis CA1、CA3 | 全部已建 | `{ blueprint: 'case-study-board', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W15', 'W16', 'W17', 'W18', 'CA1', 'CA3'], modes: ['beginner', 'intermediate'] }` | **可寫**（技術上）。發布受 G4 限制：要等 DSY03、DSY04 | G4 |
| DSY06 元件 API 規格：屬性與組合（中級，50 分推定） | 為元件設計清楚的屬性與預設值；以組合取代大量布林設定；寫出設計與工程共用的規格 | 個案為主：對話框元件的屬性表（名稱 × 型別 × 預設值 × 必填，CA1 `matrix`）；七個布林屬性改成組合與插槽（`classify`）；預設值的決策表（CA2）。範例頁：以插槽組成的對話框（W5 `role`、`name` 的 `observe`） | case-analysis CA1、CA2；web-code 範例（W5） | 全部已建 | `{ blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], stages: ['CA1', 'CA2', 'W5'], modes: [] }` | **可寫**（技術上）；發布受 G4 限制 | G4 |
| DSY07 把無障礙內建到元件（中級，55 分推定） | 為元件寫出鍵盤與朗讀行為規格；把對比與焦點要求寫進元件；用檢查清單驗收 | 面板：焦點外框（W17 的 `focus-visible`，`outline-width`／`outline-color` 控制項）與對比（W15）。HTML 片段：切換按鈕的 `aria-pressed`、展開鈕的 `aria-expanded`（W18c，進階）；`click` 之後讀屬性（W1 `attr`），以及名稱、角色、Tab 順序（W5）。個案：驗收清單（CA1 `matrix`，元件 × 準則） | web-code W1、W5、W15、W17、W18、W18c；case-analysis CA1 | 全部已建 | `{ blueprint: 'a11y-checker', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W1', 'W5', 'W15', 'W17', 'W18', 'CA1'], modes: ['beginner', 'intermediate', 'advanced'] }` | **可寫**（技術上）；發布受 G4 限制。只能依自動檢查說「這些檢查通過」，不能宣稱完整符合 WCAG（課文與測驗也要這樣寫） | G4 |
| DSY08 設計系統文件（中級，45 分推定） | 撰寫元件的用途、使用時機與禁忌；提供可複製的範例；組織容易查找的文件結構 | 個案：把十幾條規範歸到「可以／不可以」與文件的哪一節（CA1 `classify`）；文件章節的排序（`order`）；判斷一段範例程式能不能直接複製使用（`select`）。範例頁：一頁元件文件（W5 `headings` 的 `observe`：標題層級可供查找） | case-analysis CA1；web-code 範例（W5） | 全部已建 | `{ blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'], stages: ['CA1', 'W5'], modes: [] }` | **可寫**（技術上）；發布受 G4 限制 | G4 |
| DSY09 版本、變更紀錄與廢棄（進階，50 分推定） | 用語意化版本標示影響；撰寫看得懂的變更紀錄；規劃廢棄與遷移 | 個案：十二項變更歸成 major／minor／patch（CA1 `classify`）；從 2.3.1 加上一組變更算出下一版（`choice`）；變更紀錄的好壞（`select`）；廢棄流程排序（`order`），以及何時可以移除的決策表（CA2） | case-analysis CA1、CA2 | 全部已建 | `{ blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis'], stages: ['CA1', 'CA2'] }` | **可寫**（技術上）；發布受 G4 限制 | G4 |
| DSY10 設計到程式：Token 輸出管線（進階，60 分推定） | 說明 token 從設計工具到程式的流程；把同一組 token 輸出成 CSS 變數與其他格式；確保只有一個來源 | 建議：token 的來源是頁面 `index.html` 裡的一段 `<script type="application/json">`，頁面自己的 `script.js` 由它產生 CSS 變數，並在 `<pre>` 顯示另一種格式。學習者以 W18c 的 HTML 片段只改那段 JSON。檢查：元件的 `style`（CSS 輸出）與 `<pre>` 的 `text`（其他格式）都跟著變。個案：管線步驟排序（CA1 `order`），token × 平台輸出的對應（`matrix`）。備案：只有個案加上可觀察的範例頁 | web-code W1、W18c；case-analysis CA1 | 全部已建（推定）。W18c 原本用於標籤、名稱、狀態與文字；「改資料區塊、由頁面腳本產生輸出」是新的用法，沒有改引擎，**需要探針** | `{ blueprint: 'pipeline-diagram', activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], stages: ['W1', 'W18', 'CA1'], modes: ['advanced'] }`（推定，探針後定） | **可寫（推定）**：W18c 用法的探針通過才算；備案不需要探針。發布受 G4 限制 | G4；探針 |
| DSY11 治理與貢獻流程（進階，50 分推定） | 比較集中式與聯邦式治理；設計新元件的提案與審查流程；用指標追蹤採用率 | 藍圖活動是 process-model：貢獻流程畫成有泳道的流程圖（BPMN，MD2）。採用率可用 CA7 衍生欄與 CA8 圖表 | model-diagram MD2（BPMN 泳道）；case-analysis CA1、CA7、CA8 | MD2 **缺**：在 #144（`model: MD2 flow core…`，2026-12-09 為 CONFLICTING，未合併）。CA 部分已建 | 等 MD2 合併並驗證後再定 | **不可寫** | MD2（指示：DSY11 等 MD2 的 BPMN 整合並驗證之後） |
| DSY12 綜合專題：一個迷你設計系統（進階，100 分推定） | 建立三層 token 與兩個主題；完成三個元件的規格與無障礙要求；撰寫文件與版本計畫 | 分關（推定）：三層 token 與兩個主題（面板加 W18d、主題切換、對比）→ 三個元件的變體與狀態（W17）→ 無障礙驗收（W5、W15）→ 文件與版本計畫（CA1） | web-code W1、W5、W15、W16、W17、W18、W18d；case-analysis CA1、CA2；visualization | 缺 W18d | `{ blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['web-code', 'case-analysis', 'visualization'], stages: [...], modes: ['intermediate', 'advanced'] }`（推定） | **可以撰寫但不能發布**：W18d 之後可以寫與驗證，但 01..n 規則（G4）讓它要等 DSY11 發布 | G1；G4（等 DSY11，間接等 MD2） |

小計：
- 今天的引擎就能寫：DSY01、DSY02、DSY05–DSY09。DSY10 是推定，要探針。
- W18d 之後可寫：DSY03、DSY04；DSY12 可寫。
- 不能寫：DSY11（MD2）。
- 依 01..n 規則，**不等任何東西就能連續發布的只有 DSY01、DSY02**。DSY03 等 W18d；DSY03 發布後 DSY04–DSY10 可以連續發布；DSY12 要等 DSY11。

## 4. 缺口

### G1. token 參照控制項（W18d，缺）

**缺什麼**
- 控制項的值不能是 `var(--x)`。
- `keywordAllowed` 對 token 目標只收字體堆疊或單一關鍵字（`/^[a-z][a-z-]*$/`）。
- `cssValue` 只會寫出列出的關鍵字。
- UI09 的註解寫明「No control writes a token reference」，所以「元件跟著語意 token」只能做成觀察兩個版本的範例。

DSY03 的核心目標（別名）因此不能成為練習。

**建議的新控制項**：`{ input: 'token'; values: readonly `--${string}`[]; names?: readonly string[] }`
- 值是 token 名稱，寫出的 CSS 是 `var(--名稱)`。
- 面板沿用 `ChoiceField` 的下拉選單：顯示 token 名稱與可選的中文名，不顯示任意輸入。
- 驗證規則：
  - 2–12 個不同的值，每個都符合 `VARIABLE`；
  - 目標是 token 時，清單裡不能有它自己；
  - 每個列出的 token 都要在該頁的檔案裡宣告過（文字裡有 `--名稱:`），這是推定的必要條件，實作時確認；
  - 目標是選擇器時，屬性限於顏色（`color`、`background-color`、`outline-color`）、長度與 `font-weight`、`font-family`。

**檢查不需要新階段**
- 一個寫死色碼的答案和一個別名的答案，計算後的外觀相同。
- 所以練習的檢查先 `click` 頁面自己的按鈕：`script.js` 以 `document.documentElement.style.setProperty` 改一個基礎 token，行內樣式勝過樣式表的 `:root`。
- 接著再檢查元件的 `style`。
- 這只用到 W1 與既有的 `style`、`contrast`。

### G2. 選擇器範圍的自訂屬性（W18d 的同一階段，缺）

- **缺什麼**：`variable` 目標只寫在 `:root`；`{ selector, property }` 的屬性限於 `CONTROL_PROPERTIES`。DSY04 需要的 `[data-theme="dark"] { --color-surface: var(--gray-900); }` 寫不出來。
- **建議**：允許 `{ selector, property }` 的 `property` 是自訂屬性名稱（`VARIABLE`），任何種類的控制項都可以；`designCss` 照常把它放進該選擇器的規則。
- **撰寫者注意的層疊順序**：
  - `:root` 與 `[data-theme="dark"]` 的特異度相同（0,1,0），後寫的勝。
  - `designCss` 先寫 `:root`，再依控制項順序寫選擇器的規則，所以面板裡的主題覆寫會勝過面板的 `:root`。
  - 但頁面自己 `<style>` 裡的主題規則會輸給 `style.css` 的 `:root`。主題覆寫應該都在面板裡，或都在頁面裡，不要拆在兩邊。

### G3. DSY11 的 process-model（MD2，缺）

- MD2（BPMN 泳道）在 #144，未合併。
- 依指示 DSY11 等 MD2 整合並驗證，不以 case-analysis 代替（SA01 以 case-analysis 對應 process-model 是 SA 的前例，不套用到這裡）。
- 本 Session 不碰 model-diagram 的程式。

### G4. 01..n 規則造成的連鎖

- `validateCurriculum` 只接受每座島「依 ID 順序的前 n 堂」。
- 影響一：DSY03（等 W18d）擋住 DSY04–DSY12 的發布。
- 影響二：DSY11（等 MD2）擋住 DSY12 的發布，雖然 DSY12 的先修是 DSY04、DSY07、DSY10，DSY11 只是建議課。

所以：
- W18d 在關鍵路徑上，排在 DSY-1 之前或同時。
- DSY12 可以先寫、先在分支驗證，但要等 DSY11 才能發布。

這不是新的決定，只是現行規則的結果。如果要讓 DSY12 不等 DSY11，需要負責人決定改藍圖的順序或規則，本 Session 不提議改。

### G5. 不需要的

- `prefers-color-scheme` 模擬：沿用 `data-theme`（UI13 的做法，UI0 §3.9）。真正的系統偏好由課文說明。
- 新活動：藍圖的 `design-token-board` 對到 `dom-explorer`；`case-study-board` 對到 `case-analysis` 或 `dom-explorer`；`a11y-checker`、`pipeline-diagram` 對到 `dom-explorer`。沒有新的 `LESSON_ACTIVITIES`。
- 新的配對規則：`['web-code', 'case-analysis']` 與 `['case-analysis', 'web-code']` 都是 UI-0c 核准的組合。

## 5. 批次（建議）

| 批次 | 內容 | 前提 |
|---|---|---|
| DSY-0 | 本文件 | — |
| W18d | token 參照控制項、選擇器範圍的自訂屬性；面板 UI、驗證、單元測試、Chromium 的行為測試；UI01–UI15、IXD01–IXD14 的產生 CSS 不變（產生的 CSS 是純函式，既有課的快照與行為測試要全部照舊通過） | — |
| DSY-1 | 登錄（`ISLAND_IDS` 加在 `interaction-design` 之後、`PREFIX` DSY、`DSY_SHAPES`、`dsyFromBlueprint`、單元）與 DSY01–DSY03 | W18d 合併 |
| DSY-2 | DSY04–DSY06 | DSY-1 |
| DSY-3 | DSY07–DSY10（DSY10 先探針） | DSY-2 |
| DSY-4 | DSY11、DSY12 | MD2 合併並驗證；DSY12 可以在這之前寫好 |

- DSY-1 直接登錄並發布，不經過「prepared」的步驟（OPS-0＋OPS-1 的前例）。原因：prepared 會改 `PREPARED_ISLAND_IDS`，八個其他島的能力測試斷言它是空的（`toEqual([])`），其中 MIS、SA、OPS 屬於其他 Session 的開著的工作流，改它們只會造成無謂的衝突。
- 如果 W18d 比預期久，DSY-1 改成只發 DSY01、DSY02（它們不需要 W18d），DSY03 移到下一批。

## 6. 每批的驗證（同 UI、IXD 的批次）

- tsc、ESLint、Vitest（含 Chromium 的 web-code 行為測試：解答通過、起始與錯誤答案失敗）。
- 兩個 `--check` 產生器；route 快照只多出新課的頁面。
- E2E：桌機與手機，淺色與深色，鍵盤操作，重設，回饋與完成紀錄的保存，320／375／390 px 不水平溢出。
- 洩漏掃描；合併後對 Production 驗收。
- 無障礙只報告自動檢查的結果，不宣稱完整符合 WCAG。
- 不改的範圍：
  - UI01–UI15、IXD01–IXD14 的行為；
  - 既有的產生 CSS；
  - sandbox 的安全限制；
  - 延遲載入與初始 JS 預算；
  - 課程與路由契約。

## 7. 風險

- **W18d 改到共用的控制項程式**。緩解：新種類只加分支，不改既有種類的路徑；以既有課程的快照與 Chromium 行為測試確認產生的 CSS 一字不變。
- **與 UI09、UI13 重疊**。緩解：§2 的分工；DSY 的範例用另一個情境，課文引用 UI09、UI13 而不重教。
- **DSY10 的 W18c 新用法不成立**。緩解：走備案（個案加上範例頁），目標「同一組 token 輸出成多種格式」改以觀察與排序達成，並在課程說明誠實標示。
- **01..n 讓 DSY12 長時間等 MD2**。緩解：DSY12 寫好放在分支，DSY11 一發布就接著發。

## 8. 撰寫之後的核對（2026-12-11，DSY-3）

稽核表（§3）是 2026-12-09 的推定，保留原文。實際撰寫時的差異：

- **DSY10 的探針成立，做法不同**。W18c 的 HTML 片段不收任何 `<script>`，所以 §3 寫的 `<script type="application/json">` 不能用。改成畫面上 `<pre id="source">` 裡的 JSON 文字，由固定的 `script.js` 讀取、解析別名、輸出兩個平台的檔案。讀不懂的 JSON 由指令稿說明原因，不會變成主控台錯誤。在 Chromium 驗證：參考解答通過，起始內容與每一個錯誤答案都在指定的檢查失敗。引擎沒有改，§7 的備案不需要。
- **DSY08、DSY10 的個案題型**。DSY08 判斷範例能不能複製改用 `classify`，DSY10 的輸出對應改用 `classify`。
- **DSY11 不再等 MD2**。`process-model` 已由 #144（MD2）、#154（SA07）與 #162（MIS04、MIS08 的 BPMN）整合並驗證。DSY11 與 DSY12 排在 DSY-4。
- **DSY-4（2026-12-11）**。DSY11、DSY12 照 §3 的列撰寫：DSY11 另外用到 CA7、CA8（採用率是推導欄位，同一張表畫長條圖）；DSY12 的第四關是挑戰模式（W1、W17），規格用 matrix，文件用決策表，版本計畫用 classify。§4 的缺口 G3、G4 因此結束，本島 12 堂全部發布。
