# IXD-0：互動設計島的準備（登錄與 IXD01–IXD05 的形狀）

> 2026-12-07。**IXD-0 已實作**：互動設計島（`interaction-design`，前綴 IXD，14 堂）準備撰寫。沒有發布任何課，沒有新的能力、活動、配對規則、引擎階段、元件或頁面；世界地圖上仍是規劃中。**D1、D2 是尚未決定的產品負責人決定**（§2）：登錄是可以撤回的基礎設施；IXD01–IXD05 的列與撰寫工具以 D1 的建議預設為前提，在負責人決定之前都是暫定的，**D1 決定之前不寫任何 IXD 課**。依據是 [IXD0_READINESS_AUDIT](IXD0_READINESS_AUDIT.md)（以下稱「稽核」）與 UI-0c 建好的配對（[UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈UI-0c 實作紀錄〉）。之後的進度仍由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。
>
> 2026-12-07 更新（IXD-1 規劃）：IXD01–IXD03 不需要 HTML 層級的修改（稽核 G4 的受影響清單不含它們），在 D1 的兩個選項下內容都成立，所以改為不等 D1 先寫（IXD-1a）；IXD04、IXD05 仍等 D1（IXD-1b）。原本「D1 決定之前不寫任何 IXD 課」是本紀錄自己的保守排程，不是負責人的決定。D1、D2 仍未決定，取捨、影響、可逆性與成本見 [IXD1_LESSON_MATRIX](IXD1_LESSON_MATRIX.md) §1。

> 2026-12-08 更新（IXD-1b 準備）：**負責人已核准 D1 與 D2**（[IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md) §1）。D1：IXD 的學習者可以在漸進的模式下修改 HTML，進階模式修改 HTML 片段（W18c）；D2：IXD11 跟隨系統偏好並提供頁面層級的模擬。IXD04–IXD14 都有了 `IXD_SHAPES` 的列，`island-capabilities.json` 改為 `ready`。下面 §2 是核准之前的紀錄；§6、§7 以 IXD2 §4、§6 為準。

## 1. 目的

讓 IXD-1（IXD01–IXD05）在 D1 決定之後可以直接撰寫：島嶼登錄為 prepared、逐課的 `IXD_SHAPES` 與 `ixdFromBlueprint`，以及稽核 §5 要求的兩個 Chromium 探針（G8、G4）。島嶼宣告的能力是「case-analysis ＋ a11y checks」，也就是 UI-0c 為 IXD 建好的組合：學習者用 W18 面板修頁面，W5 的無障礙檢查與 W15／W16 的設計檢查判斷，旁邊配 `case-analysis`（CA1、CA2）的個案練習，判斷頁面檢查不到的部分。

## 2. 負責人決定（D1、D2；2026-12-08 已核准，以下是核准之前的紀錄）

兩項都**還沒有決定**，本文件與程式裡都不把它們當成已決定或已核准。IXD-0 的登錄（`PREPARED_ISLAND_IDS`、`ISLAND_PREFIX`、`units.ts` 的空清單、`IXD_SHAPES`、`island-capabilities.json`）是可以撤回的基礎設施：沒有發布任何課，撤回只要刪掉這幾處與 `tests/ixd-capability.test.ts`，並把六個測試的 `PREPARED_ISLAND_IDS` 斷言改回 `[]`（共用的 `designFromBlueprint` 不改變 UI 的輸出，可以留著）。

### D1（稽核 G4、§3）：IXD 的學習者要不要親手修改 HTML

- 問題：IXD 是否沿用 UI 的學習定位（入門與中階的練習只用控制項作答、不手寫 HTML 或 CSS；HTML 的語意與文案以固定頁面的觀察、個案與測驗教），還是要讓學習者在練習裡改 HTML（標籤、無障礙名稱、`aria-*`、DOM 順序、按鈕與錯誤訊息的文字）？
- 選項 A（稽核建議的預設）：沿用 UI。只用控制項；HTML 的事實在固定頁面上以範例的 `observe`（W5 的 `name`、`role`、`label`、`tab`、`focus`、`headings`）呈現，判斷放在個案（`classify`、`order`、`choice`、`matrix`）與測驗；能以 CSS 表達的修正（對比、不只靠顏色、焦點外觀、目標尺寸、版面順序）才用面板。實作：不需要新引擎，IXD-0 的列與撰寫工具就是照這個選項寫的。
- 選項 B：學習者親手修 HTML。實作：需要新的 W18 擴充，「屬性或文字的選項控制項」（從課程列出的值裡選一個寫進 HTML），會改變「設計狀態只產生 CSS」的模型（UI0〈W18 實作紀錄〉§3），要另寫設計並經負責人核准；之後各課的列（`modes`、階段）與撰寫工具都要跟著改。
- 影響的課：所有 IXD 課的寫法都以這個決定為前提（撰寫工具、`modes`）；HTML 層級的修改直接出現在 IXD04（訊息文字、`aria-describedby`）、IXD05（標籤、欄位）、IXD08（名稱）、IXD09（焦點順序、跳至主要內容）、IXD13（文案）、IXD14（稽核 G4）。IXD-1 就有 IXD04、IXD05，所以 IXD-1 等 D1。
- 可逆嗎：在任何 IXD 課寫成之前完全可逆（IXD-0 只登錄、沒有課）。選 A 之後再改 B：W18 擴充是加上去的，但已發布的課要改練習；選 B 之後再改 A：擴充一旦被已發布的課使用，拿掉就要重寫那些課。

### D2（稽核 G3）：IXD11 的減少動態怎麼檢查

- 問題：IXD11（動效：時間、緩動與減少動態）是否接受以頁面固定的 `data-motion` 開關代替 `prefers-reduced-motion`，加上課文說明真正的偏好，還是要求新的引擎階段在檢查裡模擬這個偏好？
- 選項 A（稽核建議的預設）：接受代替。固定頁面有一個按鈕把 `<html>` 設成 `data-motion="reduce"`，同一組宣告同時寫在 `@media (prefers-reduced-motion: reduce)` 與 `[data-motion="reduce"]` 下，檢查走後者（UI13 以 `data-theme` 代替 `prefers-color-scheme` 的前例）。實作：不需要新引擎，在 IXD11 的課文與頁面裡完成。
- 選項 B：新的引擎階段，在檢查裡讓那個媒體查詢成立（例如以 W17 改寫樣式表的手法），要另寫設計。
- 影響的課：只有 IXD11（IXD-3）；因為課程編號要連續，IXD11 也擋 IXD12、IXD13 的發布。
- 可逆嗎：可逆。選 A 之後再建 B，只要改 IXD11 的頁面與檢查；IXD-0 不需要任何改動。

## 3. IXD01–IXD05 的形狀（`IXD_SHAPES`）

以下各列以 D1 的選項 A 為前提，在負責人決定之前是暫定的。形狀與 UI 相同（`{ blueprint, activity, capabilities, visualization, stages, modes }`），建構器是 UI 的（`lessons.ts` 的 `designFromBlueprint`，`uiFromBlueprint` 與 `ixdFromBlueprint` 共用；UI 的 934 個輸出與訊息逐字相同）。與 UI 不同：`case-analysis` 是主要能力，不是 † 的 `optional`，所以沒有一列有可選部分（`withOptional` 為 true 會丟錯）。`modes` 依藍圖難度：Beginner `['beginner']`、Intermediate `['beginner', 'intermediate']`；稽核與藍圖對 IXD01–IXD05 的難度一致，若不一致以藍圖為準。

| 課 | 難度 | 能力、活動 | 階段 | `modes` | 為什麼 |
|---|---|---|---|---|---|
| IXD01 可供性、訊號與回饋 | Beginner | `['web-code', 'case-analysis']`，`dom-explorer` | W1 W5 W15 W16 W17 W18 CA1 | `beginner` | `click` 後頁面自己的回饋（W1）、`role`（W5）、連結不只靠顏色與對比（W15、W16 `distinct`）、訊號以 token 設定（W18，§4 G8）、按下狀態（W17）；「看起來可操作 × 實際可操作」（CA1） |
| IXD02 心智模型與一致性 | Beginner | 同上 | W1 W5 W15 W16 W18 CA1 | `beginner` | 同一動作的元件一致（W16 `same`）；內部／外部一致性的分類（CA1）。撰寫時加上 W1、W5、W15：`click` 之後頁面自己的指令稿（W1）、觀察連結與按鈕的 `role`（W5）、文字對比（W15） |
| IXD03 原型：低擬真與高擬真 | Beginner | `['case-analysis', 'web-code']`，`case-analysis` | CA1 CA2 W1 | 無 | 以個案為主：依要驗證的問題選擬真度（CA2 決策表）、熱點 × 目標畫面與畫面順序（CA1）；可點擊原型是固定的範例頁（W1），沒有面板，所以不宣告 `webCode.modes`（稽核 §2：只有範例用到面板才宣告；`webContentProblems` 拒絕沒有範例或練習用到的模式） |
| IXD04 錯誤預防與錯誤訊息 | Intermediate | `['web-code', 'case-analysis']`，`dom-explorer` | W1 W5 W15 W16 W17 W18 CA1 CA2 | `beginner`、`intermediate` | 錯誤狀態不只靠顏色、文字與邊框對比（W15、W16）；`aria-invalid`、`aria-describedby` 在固定頁 `observe`（W5）；錯誤欄位的焦點（W17）；確認或復原依可逆性 × 代價（CA2），訊息說出原因與解法（CA1） |
| IXD05 表單設計 | Intermediate | 同上 | W5 W7 W9 W15 W16 W18 CA1 CA2 | `beginner`、`intermediate` | 標籤（W5 `label`）、預覽寬度（W7）、錯誤訊息與欄位的距離（W9 `box` 的 `from`、`op`）、`::placeholder` 對比與必填不只靠顏色（W15、W16）、標籤對齊與單欄（W16）；欄位取捨與驗證時機（CA1、CA2） |

IXD06–IXD14 沒有列，`ixdFromBlueprint` 對它們丟出「no interaction-design lesson shape」。藍圖活動 `case-study-board` 不登錄，對到 `dom-explorer` 或 `case-analysis`（同 UI、MIS）。

## 4. 探針結果（Chromium，暫時的測試檔，跑完已刪除）

- **G8：可以**。關鍵字控制項設在 token 上（`target: { variable: '--link-line' }`，值 `none`／`underline`；`--chip-cursor`，值 `default`／`pointer`），固定頁面寫 `text-decoration-line: var(--link-line)`、`cursor: var(--chip-cursor)`。`webContentProblems` 沒有問題；產生的 CSS 是 `:root { --link-line: underline; --chip-cursor: pointer; }`；`webBehaviourProblems` 沒有問題（範例成立、解答通過、起始狀態與兩個典型錯誤各自失敗在它指定的檢查）。起始狀態的結果：`distinct`（`nonColor`，A）回報「只有顏色不同（color）…（WCAG 1.4.1…）」，`style` 讀到 `text-decoration-line` 是 none、兩個 `.chip` 的 `cursor` 是 default（`every`），`same`（B，`cursor` 與 `border-top-color`）通過。對照：關鍵字控制項直接設 `{ selector: '.chip', property: 'cursor' }` 會被拒絕（「sets cursor, which a keyword control does not set」），所以這些屬性一定要走 token。只探了 `cursor` 與 `text-decoration-line`；稽核 G8 列的其他屬性（`display`、`min-height` 等）走同一條路，仍是推定。
- **G4：可以**。`designExercise` 收到的 `setup` 經 `...rest` 留在練習上（`setup.api`：`/api/books` 回空陣列、延遲 1500 ms），固定頁面帶 `script.js` 用 `fetch` 讀書單。`webBehaviourProblems` 沒有問題；解答的檢查依序是：一開始「載入中…」、`wait` 1600 ms 後顯示空狀態、`request` 一次、狀態文字對比 AA，全部通過（`wait` 在虛擬時鐘上，W2）。對照：同一個練習不給 `setup` 時，頁面顯示「載入失敗，請重新整理。」，空狀態的檢查失敗、其他通過。所以 IXD06 的載入與空狀態可以用面板練習加 W2、W3 寫。

## 5. 登錄改了什麼

- `schema.ts`：`PREPARED_ISLAND_IDS = ['interaction-design']`，`ISLAND_PREFIX` 加 `IXD`；`validateCurriculum` 照舊拒絕 prepared 島嶼的課（「move it to ISLAND_IDS with its first written lesson」）。
- `units.ts`：`'interaction-design': []`，單元在 IXD-1 跟第一批課一起加。
- `lessons.ts`：`designFromBlueprint`（UI 與 IXD 共用）、`IXD_SHAPES`、`ixdFromBlueprint`；`UI_STAGE_FAMILIES` 與 `WEB_STAGES_BUILT`、`CASE_STAGES_BUILT` 不變。
- `island-capabilities.json`：`interaction-design` 改為 `prepared`。
- 測試：新的 `tests/ixd-capability.test.ts`（登錄、每一列、建構器的錯誤、合成的 IXD01 與 IXD03 通過驗證與發布閘門、prepared 島嶼被拒絕的訊息、其他課不變）；六個列出 prepared 島嶼的測試改成 `['interaction-design']`。
- 產生的進度文件（`AUTONOMOUS_CURRICULUM_PROGRESS.md`、`COURSE_PRODUCTION_PROGRESS.md`）重新產生：佇列把 IXD01–IXD05 列為下一批，能力欄標「已備妥（可開始撰寫）」，這是產生器對 `prepared` 的固定標籤；D1 決定之前不寫課，以本文件 §2 為準。

## 6. 批次

| 批次 | 課 | 先建或先等 |
|---|---|---|
| IXD-1a | IXD01–IXD03 | **已撰寫並整合（2026-12-07，批次 73）**：島嶼移到 `ISLAND_IDS`（`ui-design` 之後），`PREPARED_ISLAND_IDS` 改回 `[]`，加單元「可供性、心智模型與原型」（IXD01–IXD03）；IXD02 的列撰寫時加上 W1、W5、W15（§3），IXD01、IXD03 的列沒有改。不等 D1（不需要 HTML 修改，兩個選項下都成立；2026-12-07 更新） |
| IXD-1b | IXD04–IXD05 | **已撰寫並整合（2026-12-08，批次 74）**：加單元「錯誤預防與表單」（IXD04–IXD05）；兩堂的列沒有改。D1 已核准（2026-12-08）：W18c（進階的 HTML 片段）與列的 `advanced` 在 IXD-1b 準備完成 |
| IXD-2 | IXD06–IXD10 | **已撰寫並整合（2026-12-08，批次 75）**：加單元「載入、空狀態與導覽」（IXD06–IXD07）與「無障礙、鍵盤與觸控」（IXD08–IXD10）；五堂的列沒有改。各課的列（W2、W3 與面板的 `setup` 已由 G4 確認；IXD09 的焦點外觀用 W17，已建） |
| IXD-3 | IXD11–IXD13 | **已撰寫並整合（2026-12-08，批次 76）**：加單元「動效、原型測試與介面文案」（IXD11–IXD13）；三堂的列沒有改。D2 已核准（2026-12-08）：IXD11 跟隨系統偏好，加上頁面層級的 `data-motion` 模擬，不需要新階段；G2 不做 |
| IXD-4 | IXD14 | **已撰寫並整合（2026-12-08，批次 77）**：綜合專題單獨一批；加單元「綜合專題」（IXD14），IXD-3 的單元不改名；列沒有改。D1 的挑戰（依互動需求獨立完成，學習者修改 HTML 與 CSS，頁面的指令稿固定）只在這一堂；互動設計島 14 堂全部開放 |

## 7. 給 IXD 撰寫者

- 2026-12-08：D1、D2 已核准。進階的 HTML 片段練習（W18c）與 IXD11 的寫法見 [IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md) §6；以下各點對入門與中階的面板練習仍然適用。
- 大綱用 `ixdFromBlueprint('IXDnn', SUMMARY, MINUTES)`，不要傳 `withOptional`：兩種能力都是課自己的，`web-code` 與 `cases` 都要有內容。
- 面板練習用 `designExercise`，模式是該列的 `modes`；列有 `advanced` 的課另有一個進階的 HTML 片段練習（W18c，IXD2 §6）。標籤、名稱、`aria-*`、文案在固定頁上 `observe`，判斷放在個案。有 `webCode.modes` 的課，每個頁面練習都要有 `design`。
- 沒有控制項的屬性（`cursor`、`text-decoration-line` 等）用 token：控制項設 `:root` 的自訂屬性，固定頁面的 `<style>` 寫 `屬性: var(--x)`，再連結 `style.css`。
- 檢查的分類照 UI：A 標準（只寫檢查到的成功準則，例如「WCAG 1.4.3 的 AA」）、B 本課規範、C 設計指引。不要說一頁或一個產品「符合 WCAG」：檢查只量這幾頁的特定項目。W5 的檢查沒有分類（稽核 G7），在 `label` 與解說寫清楚它是本站簡化的規則。
- IXD03 以個案為主：至少三個個案練習，頁面只是一到兩個固定範例，不宣告 `webCode.modes`、沒有頁面練習。
- 只用該列的階段；需要列上沒有的階段（例如 W2 的 `wait`）時先改列，不要直接寫。
