# UI-0：UI 設計島的教學方式（`web-code` 的設計量測與 `case-analysis`，設計）

> **設計文件，尚未實作**：本階段只有這份文件，沒有程式、課程、套件、旗標、3D 或 `mapState` 的改動，也沒有執行任何測試。依據是任務提供的檔案副本（目前分支的純檔案複本，沒有 `node_modules`），文中的路徑都是實際讀過的檔案。目標：讓 UI 設計島（`ui-design`，前綴 UI，15 堂，數位設計群島）可以撰寫、驗證、發布，盡量重用已建好的 `web-code`（[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md)）與 `case-analysis`（[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §17、[MIS0_CASE_ANALYSIS_CAPABILITY](MIS0_CASE_ANALYSIS_CAPABILITY.md)），只補 UI 真正需要、而且 UX、IXD、DSY 之後可以重用的最小擴充。之後的進度與下一批仍由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。
>
> **W15、W16 已實作（2026-12-06）**：見文末〈W15／W16 實作紀錄〉。實作依產品負責人核准的分類（A 標準、B 本課規範、C 設計指引）調整了用語與資料，並在幾處偏離本文件的原設計（判定改在 runner 的包裝層、框架端的量測改為延遲載入的 harness 部分、重疊元素判為無法判定）；以實作紀錄為準。
>
> **W18 已實作（2026-12-06）**：設計控制面板與漸進式的 CSS 學習模式（入門、中階、進階、挑戰，§6.2a 第 2 項），見文末〈W18 實作紀錄〉；資料形狀與 §3.5 的草案不同（以狀態取代檔案、課程宣告模式），以實作紀錄為準。
>
> **UI-0c 已實作（2026-12-06）**：島嶼登錄為預備（`PREPARED_ISLAND_IDS`、前綴 UI）、`visual-hierarchy` 活動（綁 web-code）、`web-code` 與 `case-analysis` 的配對（§6.2a 第 1 項，UI 與 IXD 共用）、`UI_SHAPES` 的 UI01–UI07 與 `uiFromBlueprint`，見文末〈UI-0c 實作紀錄〉。W17、CA4 與 UI 課程尚未實作；島嶼還不在 `ISLAND_IDS`（UI-1）。
>
> **UI-1 已發布（2026-12-06，批次 67）**：島嶼移入 `ISLAND_IDS`（在 `generative-ai` 之後），發布 UI01–UI04（UI01–UI03 加 †），見文末〈UI-1 紀錄〉與 [UI_DESIGN_ISLAND](UI_DESIGN_ISLAND.md)。
>
> **W17 已實作（2026-12-06）**：強制元素狀態（`state` 步驟）與預覽的狀態切換器（§3.4），見文末〈W17 強制狀態（2026-12-06）〉；改寫在原處放寬選擇器，不插入複本，以該節為準。UI12 的列（UI-4 才加）寫 W17 不再被擋；UI12 還沒有寫。
>
> **CA4 已實作（UI-3，2026-12-06）**：`case-analysis` 的 `contrast` 查詢（`ratio`、`luminance-text`、`luminance-background`、`level`、`fix`）與 `CaseTable.colors` 的色塊，見文末〈CA4 對比查詢（2026-12-06）〉。只有引擎與測試：UI08–UI11 的課與 `UI_SHAPES` 的列都還沒有。

## 0. 摘要

- **不新增課程能力**。`island-capabilities.json` 寫的「design-lab」就是 `web-code` 的頁面加上一組**設計量測**：學習者改一個真實頁面的 CSS 值，檢查量瀏覽器算出的結果（對比、尺度、層級、分組、對齊、一致與差異、互動狀態）。15 堂裡 14 堂以 `web-code` 為主；UI10（對比的計算）以 `case-analysis` 為主。理由同 FE-0 的「為什麼不另立能力」（[FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) §1）。
- 逐課對應 `UI_SHAPES`（§2），同 SA、MIS 的逐課表格：藍圖的 `case-study-board` 在 UI 有時是修頁面、有時是分類，同一個活動要不同工具。
- 新的引擎階段（§3），全部是既有能力的向下相容擴充：
  - **W15 顏色與逐一檢查**：既有檢查的 `every`（每一個符合的元素都要通過）、`style` 的 `match: 'includes'`、`contrast`（文字與非文字對比，公式用 `src/lib/contrast.ts`）、`color`（HSL 的範圍）。
  - **W16 版面與層級**：`scale`（間距、字級、行高、行長、尺寸落在尺度上）、`rank`（主次的排序）、`grouping`（接近性）、`align`（彼此對齊或落在欄線上）、`same`（一致）、`distinct`（看得出差別，可要求不只靠顏色）。
  - **W17 強制狀態**：`state` 操作讓元素進入滑過、鍵盤焦點或按下的狀態（樣式表裡的這些虛擬類別在檢查裡可以成立），預覽也能切換。
  - **W18 設計控制面板**（建議）：練習可以用有標籤的欄位（數字、顏色、選項）作答，由純函式產生 `style.css`，CSS 以唯讀方式顯示；檢查完全相同。
  - **CA4 對比**：SA0 §7 保留的 `case-analysis` 階段（`contrast` 查詢），UI10 先建，SA14 之後沿用。
- 原則：**框架只量測，父頁面判定**。W15、W16 的檢查由 harness 回傳量到的數值與顏色，`judge()` 在父頁面用純函式判定（同 WEB0 §4「訊息文字由 `judge()` 在父頁面產生」），所以對比只有 `contrast.ts` 一份公式，判定規則可以在 Node 測試，不必開瀏覽器。
- 批次（§4）：UI-0（登錄、W15、W16、W18）→ UI-1 UI01–UI04 → UI-2 UI05–UI07 → UI-3 UI08–UI11（CA4）→ UI-4 UI12–UI14（W17）→ UI-5 UI15。
- **現在、不需任何新引擎就能寫的：1 堂（UI01）**；**不需要任何負責人決定的：全部 15 堂的主要形狀**（依批次先建 W15–W17 與 CA4）。等負責人決定的只有標 † 的部分（`web-code` 與 `case-analysis` 同課，8 堂）。
- 不依賴 SA0 §14.1 第 2 項（畫圖的編輯方式）：UI 沒有一堂需要畫圖或畫布。
- 不新增執行期套件；沒有亂數；需要產品負責人決定的在 §6.2（三項，另有一項只需知悉）。

## 1. 目的與範圍

### 1.1 學完這座島要能做到

藍圖（`src/content/world/planning-data.json` 的 `plannedLessons`，`islandId: "ui-design"`）的島嶼說明：用視覺層級、間距、格線、字體與色彩做出清楚一致的介面，並以 WCAG 對比確認可讀性；涵蓋元件狀態、深色模式與資料密集介面；CSS 的實作交給網頁與應用開發群島。

| 領域 | 能做到的事 | 課 |
|---|---|---|
| 判準 | 用清楚、一致、效率的詞彙說出一個畫面的問題，比較兩個介面 | UI01 |
| 層級與分組 | 用大小、粗細、對比、位置建立主次；只靠間距與對齊讓欄位分組 | UI02、UI03 |
| 間距與格線 | 定義並套用間距尺度；規劃 4／8／12 欄的格線，讓元素對齊欄線 | UI04、UI05 |
| 字體 | 字級尺度、行高、行長；中文字體、後備字體、中英混排與換行 | UI06、UI07 |
| 色彩 | 用 HSL 調色；主色、中性色、色階與語意色；計算對比率並修正到 AA | UI08–UI10 |
| 元件 | 圖示的一致與替代文字；滑過、焦點、停用、唯讀、錯誤狀態 | UI11、UI12 |
| 主題與密度 | 深色模式維持對比與層級；表格與儀表板的掃讀與比較 | UI13、UI14 |
| 整合 | 評估並重新設計一個畫面，附上可檢查的設計說明 | UI15 |

### 1.2 為什麼測驗不夠

- 藍圖 15 堂的題型：design 11、analysis 2、calculation 2（同一份 `planning-data.json`）。目標動詞是「建立」「調整」「定義」「設計」「規劃」「修正」：這是**做**的技能，選擇題只測得到「認得」。
- 很多視覺設計的要求可以在瀏覽器畫好的頁面上**確定地**量出來：兩色的對比率、所有間距是否落在尺度上、字級是否來自字級尺度、元素是否落在欄線上、觸控目標的大小、同一種元件是否用同一組值、主要元素的字級與對比是否高於次要元素、組內間距是否明顯小於組間。量到的是學習者自己那一頁的結果，不同的正確寫法都會通過。
- 本站的規則是不放假的互動、新學科要有自動驗證（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §1、§3、§4）。

### 1.3 能確定檢查的，與留在課文的

| 可以確定檢查（本文件的檢查） | 留在課文、範例與解說（不評分） |
|---|---|
| 文字與背景、元件邊界與背景、焦點外框與相鄰背景的對比率（WCAG 的定義） | 配色好不好看、品牌個性、色彩和諧的取捨 |
| 間距、字級、行高、行長、尺寸是否落在課程宣告的尺度或範圍上 | 留白「感覺」夠不夠、節奏是否舒服 |
| 主次的順序（字級、字重、對比、面積、位置） | 一個綜合的「視覺權重」分數（沒有公認、確定的公式，見 §3.7） |
| 組內與組間間距的比例、邊緣是否對齊或落在欄線上 | 版面的平衡、對稱或不對稱的美感 |
| 同一種元件是否一致、不同狀態是否看得出差別、是否不只靠顏色 | 圖示的隱喻是否清楚（依文化與使用者而定）、圖像的調性 |
| 無障礙名稱、`alt`、`lang`、換行相關的屬性 | 字型的選擇與搭配、中英混排的基線與字距（依作業系統的字型而定） |

課文要明說：**通過檢查是好介面的必要條件，不是證明**。每堂課的解說附一份參考解答與設計理由；需要「判斷」的部分以 † 的分類練習（§2）或測驗處理，不評分自由文字（SA0 §1.5 的一致政策）。

### 1.4 既有能力與為什麼不另立一個

| 既有 | 位置 | UI 怎麼用 | 不夠的地方 |
|---|---|---|---|
| `web-code` | `src/lib/webcode/lesson.ts`、`harness.ts`、`frame.ts`；`src/components/curriculum/webcode-lesson.tsx` | 沙盒框架裡的真實頁面、預覽寬度（`widths`）與 `resize`（W7）、變體（換一份固定檔案再檢查）、`style`、`box`（含至少／至多，W9）、`hit`、`name`、`role`、`label`、`focus`、`tab`（W5）、每一堂課在 Chromium 驗證（`tests/curriculum-webcode.test.ts`） | 每個檢查只看**第一個**符合的元素（harness 的 `one()` 是 `document.querySelector`）；`style` 只比「等於」；沒有對比、尺度、排序、分組、對齊；`:hover`、`:focus-visible` 的樣式不能檢查（WEB0 §8）；`prefers-color-scheme` 不能切換（WEB0 §8） |
| `case-analysis` | `src/lib/case/`（CA1–CA3） | 分類、排序、矩陣、由資料算出的數值 | 沒有對比的計算（CA4 只在 SA0 §7 保留，未建）；情境只有文字與表格，看不到頁面 |
| 色彩與無障礙實驗室 | `/learn/color-contrast`（`src/content/world/labs.ts` 的 `color-contrast`，`src/components/labs/contrast-lab.tsx`）；公式在 `src/lib/contrast.ts`，測試 `tests/contrast.test.ts` | 公式與門檻是唯一來源：相對亮度、`contrastRatio`、`isLargeText`、`THRESHOLDS`（一般 4.5／7、大型 3／4.5、非文字 3）、`formatRatio`（無條件捨去兩位，未通過不會顯示成通過）；課文以「互動實驗島」連過去當延伸練習 | 只是兩個顏色，不在頁面上；不評分 |
| CSS Grid Playground | `/learn/css-grid-playground`（`labs.ts`，`src/lib/grid.ts`） | UI05 的延伸練習 | 只設定預備的盒子，不檢查學習者的頁面 |
| 規劃中的活動 | `src/content/world/activities.ts` 的 `PLANNED`：`visual-hierarchy`（T1，`parameters`）、`color-contrast`（T1，`custom-values`）、`design-token-board`（T1，`parameters`） | 輸入方式就是「調整參數」：W18 的面板正好對上 | — |

**為什麼不另立 `design-lab` 能力**：設計練習的成品就是一個畫面，畫面在本站就是 `web-code` 的頁面。另立能力要重做沙盒、預覽寬度、變體、檢查清單的頁面、Chromium 驗證與 E2E；而 RWD（預覽寬度）、MOB（觸控目標）、FE（TypeScript 與 React）都是在同一個能力上加階段（W7–W14），UI 照同樣的做法加 W15–W18。`island-capabilities.json` 的 UI 一列改寫為實際內容（§2.4），[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §2 表格中 UI／UX 一列的「需要新增 capability」也一併更新。

`INTERACTIVE_ACTIVITY_ARCHITECTURE.md` §3 為 SA 規劃的「圖形編輯器」與 UI 無關：UI 沒有要畫的圖，版面由 CSS 算出，學習者不拖曳任何東西（§6.2 第 3 項）。

### 1.5 先修與解鎖

```mermaid
graph LR
  UI01 --> UI02 --> UI03 --> UI04 --> UI05
  UI02 --> UI06 --> UI07
  UI01 --> UI08 --> UI09 --> UI12
  UI08 --> UI10
  UI03 --> UI11
  UI09 --> UI13
  UI10 --> UI13
  UI05 --> UI14
  UI12 --> UI14
  UI05 --> UI15
  UI07 --> UI15
  UI12 --> UI15
  SA14 -.-> UI01
  UI04 -.-> UX13
  UI12 -.-> IXD04
  UI10 -.-> IXD08
  UI01 -.-> DSY01
  UI09 -.-> DSY02
  UI13 -.-> DSY04
  UI12 -.-> DSY05
  UI05 -.-> RWD05
  UI06 -.-> RWD09
  UI14 -.-> RWD11
```

- 實線是先修（全部來自 `planning-data.json`），每堂的先修編號都比自己小，依編號就是拓樸順序。**沒有島外的必要先修**；UI01 只有建議讀 SA14（大綱課，未發布；`validateCurriculum` 以 `outlinedLessonIds` 接受，`lessons.ts`）。所以佇列算出「可依序撰寫」是 UI01–UI15 全部 15 堂，擋住的是能力（AUTONOMOUS_CURRICULUM_PROGRESS 的能力缺口表：UI 可依序 15、解鎖其他島 0）。
- 虛線是其他島以 UI 為**建議**的課（都不是必要先修）：UX13、IXD04、IXD08、DSY01、DSY02（UI04、UI09）、DSY04、DSY05，以及已發布的 RWD05、RWD09、RWD11（藍圖寫在它們的 `recommended`）。學習路線「產品設計」（`H-product-design`）包含 UI、UX、IXD、DSY 全部 56 堂，目前 0／56。
- 跨島引用是單向的（`cs` → `ai` → `design` → `web`，`docs/planning/MULTI_ARCHIPELAGO_IA_V2.md` §9 第 1 項）：**UI 不能以任何 WEB、RWD、FE 課為先修或建議**。所以 UI 的學習者不一定會 CSS，練習不能假設會寫選擇器或版面系統（§3.5、§6.2 第 2 項）。
- 佇列目前把機器學習島排在能力缺口第一；本文件依任務處理 UI，先後不在本文件範圍（同 MIS0 §1.4 的說法）。

### 1.6 不在範圍

- 畫布、拖曳與手動擺放；匯入或匯出設計工具的檔案；圖片的上傳與編輯。
- 評分自由文字（設計說明、評論）：以分類與排序（†）或測驗處理，參考答案寫在解說。
- 量測字形（字寬、基線、斷行的位置、字距）：依學習者作業系統的字型而定，WEB0 §8 也規定 `box` 只量明確指定大小的盒子。
- `prefers-color-scheme`、`prefers-contrast`、裝置像素比與使用者縮放的切換（WEB0 §8 與 RESPONSIVE_DESIGN_ISLAND 已說明檢查裡不能切換）。
- 真實產品、品牌或設計工具的個案、市占、版本與日期：頁面全部是虛構的示意介面，不以任何設計工具為必要條件。

## 2. 逐課對應（`UI_SHAPES`）

### 2.1 對應表

和 SA、MIS、KUB 一樣用**逐課的表格**（`lessons.ts` 新增 `uiFromBlueprint` 讀它，15 列，測試逐列斷言）；標題、目標、概念、難度與先修取自藍圖。課需要的階段沒有全部建好時，`uiFromBlueprint` 拋出哪個階段還沒做好（同 `saFromBlueprint`）。粗體是第一次用到、要在那一批先建的階段。**†** 是負責人同意 `web-code` 與 `case-analysis` 同課（§6.2 第 1 項）後才以 `withOptional` 加上的部分；不同意時照沒有 † 的形狀發布。

| 課 | 藍圖活動（題型） | 課程活動 | 能力（† 可選） | 重用 | 新階段 | 練習檢查什麼（詳見 §2.2） |
|---|---|---|---|---|---|---|
| UI01 判準 | case-study-board（analysis） | `dom-explorer` | web-code（†case-analysis） | `style`、`text`、`click`、`submitted`；†CA1 | —（UI-1 時改用 W16 的 `same`） | 同一動作的按鈕一致、按鈕文字說出結果、送出只要一步；†問題歸到判準 |
| UI02 視覺層級 | visual-hierarchy（design） | `visual-hierarchy`（新登錄，綁 web-code） | web-code（†case-analysis） | `box`、`widths`；†CA1 | **W15** `contrast`、**W16** `rank` | 標題、價格、說明的主次；主要按鈕比次要明顯且在動線前面；按鈕文字達 AA；†第一眼的順序 |
| UI03 格式塔與分組 | visual-hierarchy（design） | `visual-hierarchy` | web-code（†case-analysis） | †CA1 | W16 `grouping`、`align`、`same`、`distinct` | 只靠間距分成三組；標籤與欄位對齊；同功能同外觀、不同功能不同外觀；†辨認原則 |
| UI04 間距與節奏 | case-study-board（design） | `dom-explorer` | web-code | — | W16 `scale`、`grouping` | 間距只用尺度的值；卡片內小於卡片間；行高與段距在 4 的倍數上 |
| UI05 格線與對齊 | grid-playground（design） | `dom-explorer`（`/learn/css-grid-playground` 為延伸練習） | web-code | `resize`（W7）、`widths` | W16 `align` 的欄線 | 1280、768、360 寬時 12、8、4 欄，元素兩緣落在欄線；彼此對齊 |
| UI06 字體排印 | case-study-board（design） | `dom-explorer` | web-code | — | W16 `scale`、`rank`、`same` | 字級來自尺度；行高與行長在範圍內；層級靠字級與字重、不靠顏色 |
| UI07 中文與多語排版 | case-study-board（design） | `dom-explorer` | web-code | `attr`、`box` | W15 `style` 的 `includes`、`every` | 字體堆疊有泛用字族；`lang`；數字與單位不拆行；長網址不撐破欄；換行屬性 |
| UI08 色彩基礎 | color-contrast（calculation） | `dom-explorer`（`/learn/color-contrast` 為延伸練習） | web-code（†case-analysis） | †CA1 | W15 `color`、`contrast`；†**CA4** | 用 HSL 調到指定的色相與明度範圍；以明度差而非色相分出前景與背景；†相對亮度與對比率 |
| UI09 色彩系統與語意色 | color-contrast（design） | `dom-explorer` | web-code | 變體 | W15、W16 `rank`、`distinct` | 色階明度單調、色相一致；語意色達 AA；狀態不只靠顏色；元件用的是語意 token |
| UI10 對比與可讀性 | color-contrast（calculation） | `case-analysis` | case-analysis（†web-code） | CA1 | **CA4**；†W15 | 對比率、相對亮度、一般與大型文字的 AA／AAA、改動最小的合格修正色；†把頁面修到 AA |
| UI11 圖示與圖像 | case-study-board（analysis） | `dom-explorer` | web-code（†case-analysis） | `name`、`attr`、`text`；†CA1 | W15 `every`、W16 `scale`、`same` | 圖示大小與筆畫一致；只有圖示的按鈕有名稱；不常見的圖示有可見文字；`alt`；†需不需要文字 |
| UI12 元件狀態 | case-study-board（design） | `dom-explorer` | web-code | `attr`、`text` | **W17** `state`；W16 `distinct`、`scale`；W15 `contrast` | 滑過與按下看得出差別；焦點外框夠粗且對比夠；停用、唯讀、錯誤三者不同且錯誤不只靠顏色 |
| UI13 深色模式與主題 | color-contrast（design） | `dom-explorer` | web-code | `click`、變體 | W15 `contrast`、`color`；W16 `rank` | 切到深色主題每段文字達 AA；越高的表面越亮；兩個主題層級相同 |
| UI14 資料密集介面 | case-study-board（design） | `dom-explorer` | web-code（†case-analysis） | †CA1 | W15 `every`；W16 `scale`、`rank`、`grouping` | 數字欄靠右、等寬數字；列高範圍；表頭可分；主要 KPI 最大最前；小字也達 AA；†問題對應表格或圖 |
| UI15 綜合專題 | challenge-stages（design） | `challenge-stages` | web-code、visualization（†case-analysis） | 全部 | — | 五關：評估與修正 → 格線與間距 → 字體 → 色彩、對比與深色 → 狀態；†設計說明 |

示意（不是最終程式），形狀同 `MisShape`：

```ts
type UiShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[];
  visualization: VisualizationType; stages: readonly string[]; optionalStages?: readonly string[] };
const page = (blueprint: string, stages: string[], activity = 'dom-explorer'): UiShape =>
  ({ blueprint, activity, capabilities: ['web-code'], visualization: 'none', stages });
const withCase = (s: UiShape): UiShape => ({ ...s, optional: ['case-analysis'], optionalStages: ['CA1'] });
export const UI_SHAPES: Readonly<Record<string, UiShape>> = {
  UI01: withCase(page('case-study-board', [])),
  UI02: withCase(page('visual-hierarchy', ['W15', 'W16'], 'visual-hierarchy')),
  UI08: { ...page('color-contrast', ['W15']), optional: ['case-analysis'], optionalStages: ['CA1', 'CA4'] },
  UI10: { blueprint: 'color-contrast', activity: 'case-analysis', capabilities: ['case-analysis'], optional: ['web-code'],
    visualization: 'none', stages: ['CA1', 'CA4'], optionalStages: ['W15'] },
  UI12: page('case-study-board', ['W15', 'W16', 'W17']),
  UI15: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['web-code', 'visualization'],
    visualization: 'challenge-stages', stages: ['W15', 'W16', 'W17'], optional: ['case-analysis'], optionalStages: ['CA1'] },
  // …其餘 9 列同 §2.1
};
/** W1–W14 已建；UI 只閘控 W15 起的階段（同 KUBE_STAGES_BUILT）。 */
export const WEB_STAGES_BUILT: readonly string[] = [];
const UI_STAGE_FAMILIES = [
  { pattern: /^W\d+$/, capability: 'web-code', built: ['W1', /* …W14 */ ...WEB_STAGES_BUILT] },
  { pattern: /^CA\d+$/, capability: 'case-analysis', built: CASE_STAGES_BUILT },
];
```

每堂沿用 RWD、MOB 的份量（約 6 段、5 個範例、4 個練習、8 題測驗）；下限照 `validateDatabaseContent`（範例至少 3 個、練習至少 1 個、測驗至少 4 題）與發布閘門（`src/lib/curriculum/publish-gate.ts`，不放寬）。

### 2.2 練習檢查什麼

每個練習的參考解答必須通過、起始內容與每個常見錯誤必須不通過（`tests/curriculum-webcode.test.ts`、`tests/case-analysis.test.ts` 的既有規則）；檢查的期望值一律是**範圍、尺度或相對關係**，不寫死一個顏色或像素，所以不同的正確設計都會通過；需要防止寫死的地方用變體（換一份頁面資料再檢查一次）。

- **UI01**：範例是同一份報名表單的兩個版本（按鈕三種樣式、含糊的「確定」、主要動作藏在最後；以及修好的版本）。練習：同一個動作的三個按鈕外觀一致（UI-1 用 `same`；只用已建檢查時是三個 `style`）；按鈕文字說出結果、錯誤訊息說出怎麼修（`text` 的 `includes`）；把要確認兩次才送出的流程改成一次（`click` 之後 `submitted` 的次數）。判準的詞彙在測驗。†：問題陳述歸到清楚、一致、效率（`classify`），兩個版本在三個判準上的比較陳述（`classify`）。
- **UI02**：範例有「眯眼測試」（頁面自己的按鈕把整頁模糊，固定的指令稿，不需要引擎）。練習：商品卡的標題、價格、說明的主次（`rank` 依字級，另一項依字重）；主要按鈕比次要按鈕明顯（`rank` 依背景對比；面積只用在寬高不依文字而定的盒子，§6.1）；主要行動在閱讀動線的前面（`rank` 依 `top`）；主要按鈕的文字達 AA（`contrast`）。†：依課文明說的教學模型排出第一眼的順序（`order`，模型是加權的表格，標明是模型）；沒有 † 時以測驗處理。
- **UI03**：範例分別示範接近性、相似性、共同區域、連續性。練習：只改間距把表單分成三組（`grouping`，組間至少是組內的 2 倍）；標籤與欄位左緣對齊（`align` 彼此對齊）；相同功能的連結外觀相同、不同功能不同（`same`、`distinct`）；讓刪除按鈕靠近它作用的那一列（`grouping`）。†：介面片段歸到四個原則（`classify`）。
- **UI04**：練習：把零亂的間距改成只用尺度（4、8、12、16、24、32、48）的值（`scale`，`margin-*`、`padding-*`、`row-gap`、`column-gap`）；卡片內元素的間距小於卡片之間（`grouping`）；內文行高與段距在 4 的倍數上（`scale` 的 `step`）。失敗訊息列出不在尺度上的元素與值，「找出不一致的間距」就是讀這份清單。
- **UI05**：頁面裡固定的「顯示格線」按鈕畫出欄線（頁面自己的 CSS，不需要引擎）。練習：卡片在 1280、768、360 寬時分別落在 12、8、4 欄的欄線上（`resize` 之後各一個 `align`，兩緣都要對齊）；標題、圖片、按鈕對齊同一條線（`align` 彼此對齊）；側欄佔 3 欄、內容佔 9 欄。RWD05 教 CSS Grid 的寫法，UI05 教版面的決定；`/learn/css-grid-playground` 是延伸練習。
- **UI06**：練習：字級只用尺度（`scale` 的 `values`）；內文行高 1.5–1.8 倍、標題 1.2–1.4 倍（`scale`，`per: 'em'`，範圍是本課程的規則）；內文行長以字級為單位在範圍內（`scale` 的 `:width`，`per: 'em'`；中文一個字約一個字級寬，課文說明這是近似）；層級靠字級與字重（`rank`），標題與內文同一個顏色（`same`）。
- **UI07**：練習：字體堆疊最後是泛用字族（`style` 的 `includes`，例如 `sans-serif`）、頁面宣告 `lang="zh-Hant"`（`attr`）；價格的數字與單位不拆成兩行（`box` 的高度至多一行；盒子刻意窄到任何字型都會斷行，起始內容才確定不通過）；長網址不撐破文章欄（`box` 的右緣以文章欄為準至多 0）；`line-break`、`word-break`、`overflow-wrap`、`white-space` 的計算值（`style`）。斷行結果、標點擠壓、中英間距與基線只在課文與範例（依字型而定，不檢查）。
- **UI08**：練習：把按鈕調成品牌的色相範圍、明度範圍（`color`）；前景與背景同明度不同色相的提示改成以明度區分（`contrast` 不通過 → 通過）；同一個色相做出三個明度不同的層次（`rank` 依亮度）。色彩模型的差異在課文與測驗。†：給定兩色的相對亮度與對比率（CA4 的 `number`、`table`）。
- **UI09**：練習：主色的色階（例如 100–900）明度單調遞減（`rank` 依亮度）、色相在範圍內（`color` 的 `every`）；成功、警告、錯誤的文字在各自底色上達 AA（`contrast` 的 `every`）；三種狀態不只靠顏色（`distinct` 的 `nonColor`：圖示、文字或線型）；元件用的是語意 token：變體把固定 HTML 裡 `--color-error` 的值換掉，檢查錯誤訊息的顏色跟著變（不需要新檢查，§3.7）。
- **UI10**：情境是色彩組合的表格（前景、背景、字級、是否粗體；顏色欄旁有色塊與十六進位文字，CA4）。練習：對比率（`number`，兩位小數）、相對亮度（`table`）、一般或大型文字與 AA／AAA（`choice`，由資料算出）、哪個候選修正色達 AA 且明度改動最小（`choice`）。†：把頁面的配色修到 AA（`contrast` 的 `every`）。調色的手感由 `/learn/color-contrast` 補。
- **UI11**：練習：工具列的圖示大小一致、筆畫一致（`scale` 的 `:width`、`:height`、`stroke-width`）；只有圖示的按鈕有無障礙名稱（`name`）；不常見的圖示加上可見文字（`text`）；裝飾圖 `alt=""`、資訊圖的名稱說出內容（`attr`、`name` 的 `includes`）。†：圖示歸到「通用，可只放圖示」與「需要文字」，圖片歸到替代文字的種類（`classify`）。
- **UI12**：練習（W17）：按鈕滑過、按下與預設看得出差別（`state` 之後 `distinct`）；鍵盤焦點的外框至少 2px（`scale` 的 `outline-width`）、與相鄰背景至少 3:1（`contrast` 的 `part: 'outline'`）；停用、唯讀、錯誤三種輸入框彼此不同，錯誤不只靠紅色（`distinct` 的 `nonColor`）；錯誤訊息以 `aria-describedby` 與欄位關聯（`attr`、`text`）。停用元件不要求對比（課文說明）。
- **UI13**：主題切換是頁面固定的按鈕，把 `<html>` 的 `data-theme` 設為 `dark`。練習：深色主題的每段文字達 AA（`click` 之後 `contrast` 的 `every`）；表面越高越亮（`rank` 依背景亮度：對話框、卡片、頁面，本課程的規則）；品牌色在深色主題降低彩度（`color`，本課程的規則）；兩個主題的文字層級相同（各一個 `rank` 依對比）。`prefers-color-scheme` 的寫法在課文，檢查走 `data-theme`（檢查裡不能切換偏好，WEB0 §8）。
- **UI14**：練習：數字欄靠右、等寬數字（`style` 的 `every`：`text-align`、`font-variant-numeric`）；密集表格的列高在範圍內（`scale` 的 `:height`）；表頭與內容分得出（`rank` 依字重或 `distinct`）；主要 KPI 字級最大、位置最前（`rank`）；相關指標靠近（`grouping`）；灰色小字也達 AA（`contrast` 的 `every`）。†：問題歸到表格、圖或單一 KPI（`classify`）。
- **UI15**：五關（`challenge-stages`），每關一個練習，後面的關卡把前面的參考成果當固定檔案（同 MOB13、MIS20 的做法）：評估與修正（沒有 † 時是「找出並修好五個問題」的頁面）→ 格線與間距 → 字體 → 色彩、對比與深色 → 狀態。†：評估的問題分類、「改動 × 原則」的矩陣（`matrix`，每個改動至少對應一個原則）就是「可檢查的設計說明」；沒有 † 時設計說明是解說裡的參考與測驗。

### 2.3 活動與能力的配對

| 藍圖活動 | UI 的課 | 課程活動 | 理由 |
|---|---|---|---|
| `case-study-board` | UI01、04、06、07、11、12、14 | `dom-explorer` | 同 MOB-1（`lessons.ts` 的 `WEB_SHAPES` 註解：分析課是學習者修的頁面）；不登錄 `case-study-board`（55 堂分在多座島，SA0 §4.3） |
| `visual-hierarchy` | UI02、UI03 | **`visual-hierarchy`（新登錄，綁 web-code）** | 藍圖只有這兩堂用它（R7_DESIGN_WEB_PLAN §2.2：沒有獨立實驗、只在課內使用），意義一致，同 SA 保留 `requirements-board` 的做法。不登錄的話，這個活動在 UI02、UI03 寫好後從活動清單消失 |
| `grid-playground` | UI05 | `dom-explorer` | 已有實作的獨立實驗，活動與島嶼清單由 `activities.ts` 的 `LAB_ACTIVITIES` 保留（RWD-1 的做法） |
| `color-contrast` | UI08、09、13（`dom-explorer`）、UI10（`case-analysis`） | 同左 | 已有實作的獨立實驗，同上；不把課綁到這個 id，因為它的 `IMPLEMENTED_TEXT` 描述的是實驗室，不是課程頁 |
| `challenge-stages` | UI15 | `challenge-stages` | `['web-code', 'visualization']`，同 WEB15、RWD12 |

| 組合 | UI 的用法 | 是否改規則 |
|---|---|---|
| web-code | 14 堂的主要形狀 | 否 |
| web-code ＋ visualization | UI15 | 否（WEB15 已用） |
| case-analysis | UI10 的主要形狀 | 否 |
| web-code ＋ case-analysis | † 的 8 堂 | **是**：`schema.ts` 的 `CASE_COMPANIONS` 加 `web-code`，「case-analysis 的課的活動」規則多接受 `dom-explorer` 與 `visual-hierarchy`（有 web-code 時）。課程頁不用改：`database-lesson.tsx` 的 `DatabaseLessonBody` 本來就分別讀 `content.webCode` 與 `content.cases`。→ §6.2 第 1 項 |

### 2.4 島嶼的登錄（UI-0）

- `src/content/curriculum/schema.ts`：`PREPARED_ISLAND_IDS = ['ui-design']`、`LessonPrefixWritten` 加 `'UI'`、`ISLAND_PREFIX['ui-design'] = 'UI'`；`LESSON_ACTIVITIES` 加 `'visual-hierarchy'`、`CAPABILITY_ACTIVITY['visual-hierarchy'] = 'web-code'`。能力不變。
- `src/content/curriculum/units.ts`：`'ui-design': []`；單元隨課加入（建議：判準與層級 UI01–03、間距格線與字體 UI04–07、色彩與對比 UI08–10、圖示狀態與主題 UI11–13、資料密集與綜合 UI14–15）。
- `src/content/curriculum/lessons.ts`：`uiFromBlueprint`、`UI_SHAPES`（15 列）、`WEB_STAGES_BUILT`、`UI_STAGE_FAMILIES`。
- `src/content/world/activities.ts`：`visual-hierarchy` 的 `IMPLEMENTED_TEXT`（第一堂完整課發布時才採用，§5.2）。
- UI-1 把島嶼移入 `ISLAND_IDS`，放在 `generative-ai` 之後、`web-foundations` 之前（`src/content/world/islands.ts` 的區域順序：ai、design、web）。
- `docs/curriculum/data/island-capabilities.json`：UI 的 capability 改寫為「web-code with design measures (W15–W18) and case-analysis CA4; a per-lesson mapping (UI_SHAPES)」，status 改為 `prepared`；以 `scripts/curriculum-queue.ts` 重新產生進度檔。發布到某一批後，下一批缺的階段寫在 note，status 依 SA、MIS 的做法調整。
- 3D 地景、GLB、`mapState` 與旗標都不改（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §5）。

## 3. 新的檢查與階段

### 3.1 一個原則：框架量測，父頁面判定

| | 現在（W1–W14） | W15、W16 |
|---|---|---|
| harness（框架裡） | 執行步驟，回傳每步的原始結果與 `ok` | 執行步驟，回傳**量到的東西**（計算後的顏色、像素、盒子、元素的描述），`ok` 留給父頁面 |
| `judge()`（父頁面，`lesson.ts`） | 依原始結果產生訊息 | 先以純函式 `designResult(step, measured)`（新模組 `src/lib/webcode/design.ts`）判定，再產生訊息 |

- 對比只有一份公式：`design.ts` 匯入 `src/lib/contrast.ts`（`contrastRatio`、`isLargeText`、`THRESHOLDS`、`formatRatio`、`toHex`），和實驗室、CA4 相同。harness 是行內的字串（`HARNESS_SOURCE`），不能匯入模組；若在裡面再寫一份公式，兩份會漂移。
- 判定規則可以在 Node 以手寫的量測資料測試（§7），Chromium 只需要驗證「量得對」。
- 預覽、檢查、變體與發布閘門的瀏覽器都走 `judge()`，所以都一致。`WebRawResult` 多一個欄位 `measured?: unknown`。
- 只量**畫出來的**元素（`getClientRects().length > 0`）；選擇器沒有符合或都沒畫出來時不通過並說明。

### 3.2 W15 顏色與逐一檢查（UI-0）

```ts
// 既有檢查的修飾：text、attr、style、box、name、role 都可以加 every
type Every = { every?: true };   // 每一個符合的元素都通過（至少一個）；失敗時說出第幾個、是誰
| { check: 'style'; …; match?: 'equals' | 'includes'; every?: true }   // includes：計算值包含這段文字（font-family 的堆疊）
| { check: 'contrast'; selector: string;
    part?: 'text' | 'background' | 'border' | 'outline';               // 預設 text
    pseudo?: '::before' | '::after' | '::placeholder';
    level?: 'AA' | 'AAA'; min?: number;                                 // 預設 AA；min 直接給門檻（1–21）
    against?: string;                                                   // 非文字：和這個元素的背景比，不和身後的背景比
    every?: true }
| { check: 'color'; selector: string; property?: string;               // 預設 color；也可以 background-color、border-top-color…
    pseudo?: '::before' | '::after';
    hue?: [number, number]; saturation?: [number, number]; lightness?: [number, number];   // 度、百分比；hue 可跨 0（[350, 10]）
    every?: true }
```

**`contrast` 怎麼算（確定、不讀畫面的像素）**

1. 前景：`part: 'text'` 是計算後的 `color`；`border` 是 `border-top-color`（`border-top-style` 不是 `none`、寬度大於 0）；`outline` 是 `outline-color`（`outline-style` 不是 `none`）；`background` 是元素自己的 `background-color`。
2. 背景：從元素（`text` 包含元素自己；`background`、`border`、`outline` 從父元素開始；`outline-offset` 小於 0 時包含元素自己）沿 DOM 往上，收集每一層的 `background-color`，遇到第一個不透明的就停；都沒有時是白色（檢查框架的 `background:#fff;color-scheme:light`，`frame.ts`）。由外往內以 sRGB 的 alpha 合成，最後把前景合成上去。`against` 直接用那個元素的合成背景。
3. 無法判定、不通過並說明原因：路上任何一層有 `background-image`（圖片或漸層）、`opacity` 小於 1、`filter`、`mix-blend-mode` 不是 `normal`、文字有 `-webkit-text-fill-color`；根元素宣告了深色的 `color-scheme` 卻沒有背景色；顏色的計算值不是 `rgb()`／`rgba()` 形式（十六進位、色名、`rgb()`、`hsl()`、`hwb()` 都會算成這種形式；其他色彩空間請課程避開）。
4. 門檻：`min`，否則 `level` 與大小（`text` 依計算後的 `font-size` 與 `font-weight` ≥ 700，用 `isLargeText`）；`part` 不是 `text` 時預設是非文字的 3:1。比較用精確值（4.499 不是 4.5），顯示用 `formatRatio`。
5. 已知的近似：背景取自 DOM 的祖先，不是實際畫在後面的東西（絕對定位疊在別的元素上、負的外距）。課程頁面避開這種結構；課文說明真實網站要用開發者工具或實驗室驗證。

**`color`**：計算值轉成 HSL（`contrast.ts` 新增純函式 `rgbToHsl`，實驗室不受影響），色相以度、彩度與明度以百分比；範圍含端點、容許 0.5 的誤差（`hsl()` 寫的值經過 8 位元的 `rgb()` 會有小數誤差）；`hue` 的下限大於上限時跨過 0°。灰色（彩度 0）的色相不算數，指定了 `hue` 就不通過並說明。

**失敗訊息**（範例；值都是瀏覽器量到的，不直接給答案）

- 「`.hint` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（14px、字重 400），AA 需要至少 4.5:1。」
- 「12 個 `td` 裡有 3 個不到 4.5:1，第一個是第 4 個 <td.muted>：#9e9e9e 在 #fafafa 上是 2.56:1。」
- 「無法計算 `.hero h1` 的對比：它後面的 <section.hero> 有背景圖片或漸層。這個檢查只計算純色背景。」
- 「`.tag` 的 color 計算後是 oklch(…)：這個檢查只讀 rgb()／rgba() 的計算值，請用十六進位、rgb() 或 hsl() 寫顏色。」
- 「`.btn-primary` 的 background-color 是 #1e88e5（色相 208°、彩度 79%、明度 51%）；明度要在 30%–40% 之間。」
- `every` 的其他檢查：「6 個 `.toolbar svg` 裡第 3 個的寬度是 20px（要 24px）。」

### 3.3 W16 版面與層級（UI-0）

```ts
| { check: 'scale'; selector: string; properties: string[];   // CSS 的長屬性，或量測的 ':width'、':height'（border box）
    values?: number[]; step?: number; min?: number; max?: number;  // 至少一項
    per?: 'px' | 'em' }                                          // em：除以元素自己的計算 font-size（行高倍數、以字計的行長）
| { check: 'rank'; selectors: string[];                          // 2–6 組，由主到次
    by: 'font-size' | 'font-weight' | 'area' | 'contrast' | 'luminance' | 'top' | 'left';
    part?: 'text' | 'background';                                // contrast、luminance 量文字還是表面
    ties?: true }                                                // 允許相等
| { check: 'grouping'; selector: string; groups: number[];       // 依文件順序，每組幾個（合計等於符合的數量）
    factor: number; axis?: 'y' | 'x' }                           // 組間最小的間距 ≥ factor × 組內最大的間距
| { check: 'align'; selector: string; edge: 'left' | 'right' | 'center' | 'top' | 'bottom' | 'both';
    grid?: { container: string; columns: number; gutter: number; margin?: number };  // 沒有 grid：彼此對齊（both 不可用）
    tolerance?: number }                                         // 預設 1px
| { check: 'same'; selector: string; properties: string[] }      // 每個符合的元素，這些屬性的計算值都相同
| { check: 'distinct'; selectors: string[];                      // 2–6 個，各取第一個畫出來的元素，兩兩比較
    properties?: string[]; nonColor?: true }
```

> 2026-12-08（IXD-4）：`scale` 量外框（`outline-width`）或邊框一側（`border-*-width`）的寬度時，框架同時量它的樣式；樣式是 `none` 或 `hidden` 時，這個寬度「沒有畫出來」，不在任何尺度上（訊息寫出樣式）。原本只讀寬度的計算值，而沒有外框時 Chromium 的 `outline-width` 仍是 `medium`（3px），所以「外框至少 2px」在沒有外框的元素上也通過；旁邊的 `contrast`（`part: 'outline'`）一直會說外框沒有畫出來，所以沒有錯誤的解答曾經通過整個練習。這和 `distinct` 已有的「畫出來的值」（`drawnValue`）一致。測試：`tests/webcode-design.test.ts`、`tests/webcode-runner.test.ts`（Chromium）。

| 檢查 | 怎麼確定地判定 |
|---|---|
| `scale` | 每個元素、每個屬性：計算值必須是 `px` 的長度（`:width`、`:height` 量 `getBoundingClientRect`），否則不通過（例如 `line-height: normal`）；`per: 'em'` 除以字級。`values`：與某個值相差 ≤ 0.5px（em 為 0.02）；`step`：是它的整數倍（同樣容許）；`min`、`max` 含端點。0 一律算在尺度上 |
| `rank` | 每組取所有畫出來的元素：`font-size`、`font-weight`、`area`（寬 × 高）、`contrast`、`luminance` 越大越主要，`top`、`left` 越小越主要。第 i 組的**每一個**都要嚴格勝過第 i + 1 組的**每一個**（`ties` 時可以相等）。`contrast`、`luminance` 用 §3.2 的合成 |
| `grouping` | 相鄰兩個元素沿 `axis` 的間距＝後一個的上緣 − 前一個的下緣（x 軸：左緣 − 右緣，可以是負的）。分成組內與組間兩組間距；通過條件是 min(組間) ≥ `factor` × max(組內)。`factor` 必填（≥ 1），是課程的規則（例如 2），不給預設值 |
| `align` | 彼此對齊：每個元素的那條邊與第一個相差 ≤ `tolerance`。欄線：在 `container` 的內容框裡，欄寬 = (寬 − 2 × margin − (columns − 1) × gutter) ÷ columns，第 k 欄的起點 = margin + k × (欄寬 + gutter)、終點 = 起點 + 欄寬；`left` 要落在某個起點、`right` 在某個終點、`both` 兩者都要。寬度在每次 `resize` 後重新量，所以一份答案可以在 4、8、12 欄各檢查一次 |
| `same` | 每個屬性的計算值逐字相同（顏色以 `rgb()` 形式比） |
| `distinct` | 預設比較一組固定的屬性：`color`、`background-color`、四邊的 `border-*-color`／`-width`／`-style`、`outline-color`／`-width`／`-style`、`box-shadow`、`text-decoration-line`、`font-weight`、`font-style`、`opacity`，以及三個量測：`:text`（合併空白後的文字）、`:before`／`:after`（`content`）、`:icons`（裡面的 `svg`、`img` 個數）。每一對至少差一項；`nonColor` 時至少差一項**不是顏色**的（寬度、線型、裝飾線、字重、字型樣式、文字、圖示；`opacity` 與 `box-shadow` 算顏色） |

**失敗訊息**（範例）

- 「有 3 處不在尺度上（4、8、12、16、24、32、48）：<p.note> 的 margin-bottom 10px、<h3> 的 margin-top 13px、<ul> 的 padding-left 20px。」
- 「<p> 的 line-height 是字級的 1.25 倍（20px／16px），要在 1.5–1.8 倍之間。」／「<p> 的 line-height 計算後是 normal，不是長度：請寫出行高。」
- 「依字級排，`.price` 裡最小的是 16px，沒有大於 `.desc` 裡最大的 16px：主次要分得出來。」
- 「組內最大的間距是 24px（<label#l-phone> 與 <input#phone> 之間），組間最小的是 24px（<input#email> 與 <label#l-phone> 之間）；組間至少要是組內的 2 倍。」
- 「`.form > *` 目前有 8 個，題目分成 2、3、2 個（共 7 個）。」
- 「第 2 個 <div.card> 的左緣在 312px，最近的欄線是 304px（第 4 欄的起點），差 8px。」（位置從容器的內容框算）
- 「`.btn-primary` 的 background-color 不一致：第 1 個是 #1e88e5，第 3 個是 #1976d2。」
- 「<p.msg-error> 與 <p.msg-success> 只有顏色不同（color、border-left-color）：加上圖示、文字或線型這類不靠顏色的差別。」

### 3.4 W17 強制狀態（UI-4；已實作 2026-12-06）

> **已實作（2026-12-06）**：見文末〈W17 強制狀態（2026-12-06）〉，與本節不同的地方以它為準。最大的差別：改寫是**在原處把虛擬類別放寬**成 `:is(:hover, [data-li-state~="hover"])`，不在規則後面插入複本（複本會讓 `:not(:hover)` 對強制的元素仍然成立）；檢查框架會讓強制引起的轉場立刻結束；驗證也擋設計檢查其他選擇器裡的 `:hover`、`:active`；`states` 有 1–4 個元素與 label 的規則。

WEB0 §8 已說明：`:focus-visible` 只在學習者的視窗有系統焦點時成立，依它套用的樣式不能用 `style` 檢查；指令稿也做不出真的 `:hover`。所以 UI12 的核心（設計看得見的焦點樣式）在現有引擎裡檢查不到。W17 做的事和開發者工具的「強制元素狀態」相同：

```ts
| { do: 'state'; selector: string; state: 'hover' | 'focus-visible' | 'active'; on?: boolean }   // on 預設 true
```

- 第一次執行 `state` 時，harness 走過文件的每個樣式表（本站把 `style.css` 與頁面的 `<style>` 都放在文件裡，`webDocument`，所以都讀得到），遞迴進入 `@media`、`@supports`、`@layer`、`@container` 與巢狀規則；選擇器含 `:hover`、`:focus-visible`、`:focus`、`:active` 的規則，在**緊接著它的位置**插入一份複本，把這些虛擬類別換成屬性選擇器（`[data-li-state~="hover"]`…）。屬性選擇器與虛擬類別的特異性相同，複本緊跟在原規則後面，所以疊層的結果和真的狀態一樣。
- `state` 把記號加在元素上：`hover`、`active` 也加在它的祖先（真的 `:hover` 對祖先也成立）；`focus-visible` 同時加 `focus`。`document.activeElement` 不變，`focus` 檢查不受影響。之後的 `style`、`contrast`、`distinct`、`scale` 都看得到這個狀態。
- 只有步驟裡有 `state` 的檢查才改寫樣式表；沒有的頁面行為不變。harness 回報 DOM 大綱時略過 `data-li-state`。
- 預覽：練習可以列出 `states: [{ selector, label }]`，預覽上方多一組選項按鈕（`role="radiogroup"`：預設、滑過、鍵盤焦點、按下），讓沒有滑鼠的手機也看得到每種狀態。
- 驗證多一條規則：步驟的選擇器不能用 `:hover`、`:active`（同既有的 `:focus` 規則，`stepProblems`）；要用 `state`。
- 已知的限制（課文與作者守則）：文字取代不處理寫在屬性值或字串裡的 `:hover`；`state` 之後才加入的樣式表不改寫；Shadow DOM 不處理。停用（`disabled`）、唯讀（`readonly`）與錯誤（`aria-invalid="true"`）是屬性，不需要強制。

沒有 W17 時的退路（不建議）：把狀態畫成並排的規格板（`.btn.is-hover`），課程要學習者同時寫 `:hover` 與 `.is-hover`。這是假的狀態，只在 W17 不能如期建好時考慮。

### 3.5 W18 設計控制面板（UI-0，建議）

UI 的學習者不一定會 CSS（§1.5），島嶼說明也把 CSS 的實作交給網頁群島；但設計決定最後就是一組 CSS 值。W18 讓練習以欄位作答，CSS 由程式產生並顯示：

```ts
interface WebControl {
  id: string; label: string;
  target: { selector: string; property: string } | { variable: `--${string}` };   // 一條宣告，或 :root 上的一個自訂屬性（token）
  input: 'length' | 'number' | 'color' | 'select';
  unit?: 'px' | 'rem' | 'em' | '%' | ''; min?: number; max?: number; step?: number;
  options?: { value: string; label: string }[];   // select：例如 var(--color-error)、var(--color-warning)
}
// 練習：controls?: WebControl[]。有 controls 時，starter、solution 與每個 mistakes 改寫成 values（id → 值），
// style.css = controlsCss(controls, values)（純函式），之後的步驟、變體與驗證完全相同。
```

- 產生的 CSS 依控制項的順序分組（同一個選擇器合在一起、自訂屬性放在 `:root`），逐字確定；固定的 HTML 必須在自己的樣式之後有 `<link rel="stylesheet" href="style.css">`（驗證），所以學習者的值在最後套用。
- 頁面：每個控制項是有標籤的原生欄位（`input type="number"` 加單位、`select`；顏色是色彩選擇器加十六進位文字欄，同 `contrast-lab.tsx` 的 `ColorField`）；超出範圍時 `aria-invalid` 並說明範圍，不執行；旁邊是唯讀的「產生的 CSS」；「執行」「檢查」「重設」照舊。版面沿用 `src/components/labs/playground.module.css` 的控制面板。
- 一個練習可以只用面板、只用可編輯的 `style.css`（現有方式），不混用；UI12 以後的練習可以選後者給會 CSS 的學習者。
- 面板與 token 是 DSY 的 `design-token-board` 需要的同一件事（§3.8）。

不建 W18 時（§6.2 第 2 項的另一個選擇）：課照樣能寫，起始的 `style.css` 已寫好，只請學習者改標了註解的值；檢查不變。

> 實作（§6.2a 第 2 項核准漸進模式之後）與上面的草案不同：見〈W18 實作紀錄〉。

### 3.6 CA4 對比（UI-3）

> **已實作（2026-12-06）**：見文末〈CA4 對比查詢（2026-12-06）〉。與本節的差別以該節為準：多了 `fix` 量測（候選修正題要先依算出的對比篩選，既有查詢表達不了）；驗證器除了門檻附近，也擋下「先把亮度捨入到四位再手算」會得到不同答案的配色；字級欄是數字欄（px），粗體欄寫 `是`／`否`；只量 `#rrggbb` 純色，非文字對比（1.4.11）不涵蓋。

SA0 §7 保留的階段，範圍照原定：`contrast` 查詢呼叫 `src/lib/contrast.ts`，值與 `tests/contrast.test.ts` 一致。UI10 需要的細節：

```ts
| { query: 'contrast'; table: string; text: string; background: string;   // 兩個顏色欄（#rrggbb）
    row?: number; where?: CaseFilter[];
    measure: 'ratio' | 'luminance-text' | 'luminance-background' | 'level';
    size?: string; bold?: string }                                        // level 用：字級（px）與是否粗體的欄
// CaseTable 多一個 colors?: string[]：這些欄的格子在文字旁畫色塊（色塊 aria-hidden，十六進位文字照常）
```

- `ratio`：精確值；`number` 的空格接受兩位小數的**無條件捨去**（實驗室的顯示）或**四捨五入**（手算的習慣）兩種寫法，解說寫明兩者的差別與「未通過不會顯示成通過」。`luminance-*`：四位小數，同樣接受兩種捨入。`level`：`AAA`、`AA`、`未達 AA`（大型文字的門檻由 `isLargeText`），比較用精確值。
- 驗證：顏色欄的每格是合法的 `#rrggbb`；`level` 的資料不能剛好落在門檻上（題目不靠捨入決定答案）。
- `src/lib/case/` 同一時間只由一個 Session 修改（MIS0 §4.5）；UI-3 動手前先確認沒有 SA、MIS 的批次正在改它。CA4 建好後 SA14 直接沿用。

### 3.7 刻意不做的

- **「用了同一個 token」不另設檢查**：計算後的樣式看不到 `var(--x)`。改用既有的變體：固定 HTML 在 `<style>` 裡定義 token，變體換一組 token 值，檢查改用變體的期望值；寫死顏色的答案在變體不通過。面板的 `select` 可以直接提供 token 的選項。
- **不做綜合的「視覺權重」分數**：大小、對比、位置、留白的加權沒有公認、確定的公式，算出一個數字等於把本站的假設當成事實。`rank` 只在一個課程明說的維度上排序；需要「第一眼的順序」時，† 的 `order` 用標明為教學模型的加權表格。
- **不量字形**：基線、字寬、斷行位置、標點擠壓都依字型而定（WEB0 §8）。行長以字級為單位（`:width` 除以字級）量盒子，不數字數。
- **不模擬 `prefers-color-scheme`**：UI13 走 `data-theme`。之後若 DSY04 或 IXD 需要，可以用同 W17 的手法改寫媒體查詢，另案評估。

### 3.8 驗證器的新規則（`webContentProblems`）

`contrast`：`min` 在 1–21、`level` 是 AA／AAA、`against` 只給非文字；`color`：至少一個範圍、色相 0–360、其他 0–100；`scale`：`properties` 不空、至少一個 `values`／`step`／`min`／`max`、`per` 合法；`rank`、`distinct`：2–6 個選擇器；`grouping`：至少兩組、至少一組有兩個以上、`factor` ≥ 1；`align`：`both` 只與 `grid`、`columns` 1–24、`gutter`、`margin` ≥ 0；`every` 只加在允許的檢查；`state` 的狀態合法、選擇器不用 `:hover`／`:active`／`:focus`；`controls`：id 不重複、範圍合法、`select` 的值在選項裡、`starter`／`solution`／`mistakes` 的值合法、固定 HTML 有 `style.css` 的連結。

### 3.9 給 UX、IXD、DSY 的共用部分（不在本文件設計）

| 島 | 宣告需要 | 可以直接用的 |
|---|---|---|
| IXD（14 堂） | case-analysis ＋ a11y checks | a11y checks 就是 `web-code` 的 `name`、`role`、`label`、`focus`、`tab`（W5）加上 W15 的非文字對比、W17 的焦點與錯誤狀態、`distinct` 的 `nonColor`（只靠顏色）、`scale` 的 `:width`／`:height`（目標尺寸）；與 case-analysis 同課要 §6.2 第 1 項 |
| DSY（12 堂） | design-token board | W18 的 `variable` 控制項就是 token 面板；變體檢查「用了 token」；`scale`（間距與字級尺度）、`contrast`（token 組合）、`same`／`distinct`（元件變體）、W17（元件狀態）；DSY04 的主題沿用 UI13 的 `data-theme` |
| UX（15 堂） | case-analysis ＋ model-diagram | UX13 的線框圖可以是 `web-code` 頁面，以 `grouping`、`align` 檢查結構；流程、旅程與資訊架構要 model-diagram（SA0 §14.1），與 UI 無關。case-analysis 的新階段從 CA12 起（MIS0 §4.5），UI 只用 SA 保留的 CA4 |

## 4. 批次

課程編號即位置：一座島已寫的課必須是 01..n 連續（`validateCurriculum`），所以批次只能是連續的編號；每一批先建好它的階段再寫課。

| 批次 | 課 | 先建 | 先修是否在本批之前或之內 |
|---|---|---|---|
| UI-0 | 無 | 登錄（§2.4）、`UI_SHAPES`、**W15**、**W16**、**W18**（建議） | — |
| UI-1 | UI01–UI04 | 島嶼移入 `ISLAND_IDS`（`generative-ai` 之後），島嶼開放 | 是（島內：UI02 要 UI01，UI03 要 UI02，UI04 要 UI03） |
| UI-2 | UI05–UI07 | 無（`resize` 是 W7） | 是（UI05 要 UI04，UI06 要 UI02，UI07 要 UI06） |
| UI-3 | UI08–UI11 | **CA4** | 是（UI08 要 UI01，UI09、UI10 要 UI08，UI11 要 UI03） |
| UI-4 | UI12–UI14 | **W17** | 是（UI12 要 UI09；UI13 要 UI09、UI10；UI14 要 UI05、UI12，同批在前） |
| UI-5 | UI15 | 無（綜合專題單獨一批，同 RWD12、MOB13、SA20） | 是（UI05、UI07、UI12） |

- UI-0 太大時在階段的邊界拆成 UI-0a（登錄、W15、W16）與 UI-0b（W18）；W18 若要建，在 UI-1 之前完成，課才不必寫兩次。
- † 的部分若配對獲准，在那一批一起寫；之後才獲准時，為已發布的課補上練習（版本 1.1.0，同 SA0 §8）。

**現在能寫幾堂**

| 條件 | 課 |
|---|---|
| 只用已建的檢查（只差 UI-0 的登錄，沒有引擎工作） | **UI01（1 堂）**；UI02 起要 W15、W16，而編號即位置 |
| 不需要任何負責人決定 | **UI01–UI15 全部 15 堂**的主要形狀：依批次先建 W15–W17、CA4（W18 建議但不擋課） |
| 等負責人決定（§6.2 第 1 項） | 只有 † 的部分：UI01、UI02、UI03、UI08、UI10、UI11、UI14、UI15（8 堂），不擋這些課發布 |
| 被未發布的先修擋住 | 沒有（§1.5） |
| 依賴 SA0 §14.1 | 沒有 |

## 5. 載入、無障礙與手機

### 5.1 載入

- **框架裡**：W15–W17 的量測加在 `harness.ts` 的 `check`／`act`（每份文件都多這段程式，同 W5、W7、W9 的做法），以 `tests/curriculum-webcode.test.ts` 重跑所有既有 web-code 課，確認結果不變。W17 的樣式表改寫只在有 `state` 時執行。
- **站台的 JavaScript**：`design.ts` 與 `contrast.ts` 是沒有副作用的純函式，只由 `lesson.ts` 的 `judge()` 匯入，進的是既有的 web-code 課程頁 chunk；W18 的面板（`webcode-controls.tsx`）以 `next/dynamic` 載入，只有有 `controls` 的練習才下載；CA4 在既有的 case chunk（`case-lazy.tsx`）。不新增執行期套件。
- **其他頁面不載入任何新東西**：首頁、3D 地圖、區域頁、`/curriculum`、`/learn` 與其他島的課。E2E 以 FE-0 檢查編譯器的方式驗證（`e2e/webcode-lessons.spec.ts` 的 `watchCompiler`）：記錄每個 JS 回應，`design.ts` 裡獨有的訊息文字（例如「組間至少要是組內的」）只在 web-code 課程頁出現。

### 5.2 無障礙

- 檢查結果沿用既有的清單與 `aria-live="polite"`；失敗訊息一律寫出數值（十六進位、對比率、像素、色相），不只靠顏色或色塊。CA4 的色塊 `aria-hidden`，十六進位文字照常顯示。
- 面板（W18）是有標籤的原生欄位，單位寫在標籤裡，色彩選擇器一定配十六進位文字欄；Tab 順序自然、沒有鍵盤陷阱；產生的 CSS 是唯讀的程式碼區塊，不放在 `aria-live`。
- 強制狀態的預覽是有名稱的選項按鈕群組；選擇只改預覽，不移動焦點。
- 課程頁自己的配色要通過它教的檢查（站台的設計 token）；E2E 在課程頁以既有的方式檢查沒有水平溢出與主控台錯誤。
- `visual-hierarchy` 的 `IMPLEMENTED_TEXT`：「頁面在沙盒框架裡；每個控制項是有標籤的表單欄位，產生的 CSS 以文字顯示；檢查逐項寫出量到的值（字級、字重、對比率、間距、欄線的位置）並以 aria-live 宣告」。

### 5.3 手機

- 預覽與面板在 760px 以下上下排列（既有規則）；輸入欄位字級 16px；360 與 390px 寬時頁面沒有水平捲動。
- 練習以 `widths`（例如 360、768、1280）讓學習者切換預覽寬度；檢查的視窗由練習指定，UI05 以 `resize` 在三個寬度各檢查一次。
- 手機沒有滑過：W17 的狀態按鈕讓學習者看到每種狀態；檢查本來就不依賴學習者的裝置（MOB 的原則：沒有檢查依賴真的觸控或 `(hover: …)`）。
- 原生色彩選擇器在各手機上長得不同，十六進位文字欄是可靠的輸入。

## 6. 風險與決定

### 6.1 風險

- **字型造成的差異**：寬度依文字而定的盒子，在不同作業系統量到的面積不同（`rank` 的 `area`、`box`）。對策：作者守則只量寬高明確或填滿容器的盒子；「一定會斷行」的起始內容用刻意窄的盒子；每堂 UI 課在 CI 的 Chromium 與撰寫者本機的 Chromium（字型不同）都要通過，同 RWD 在傳統捲軸的 Chromium 再跑一遍的做法。
- **把教學規則當成標準**：4／8 尺度、分組倍數、行高與行長範圍、深色表面越高越亮、深色主題降彩度都是常見做法，不是規範。對策：課文寫明「本課程的規則」；只有 WCAG 的對比門檻寫成標準（不寫版本）。
- **多種正確設計**：寫死數值會拒絕正確的設計。對策：檢查只寫範圍、尺度與相對關係；常見錯誤逐一確認失敗在哪一項；變體防止寫死。
- **品味**：頁面可以通過所有檢查仍然不好看。對策：§1.3 的分工寫在每一堂的開頭；參考解答附理由。
- **對比的近似**：背景取自祖先而不是畫面（§3.2 第 5 點）；不支援的色彩空間與背景圖片會「無法計算」。對策：訊息說明原因；課程避開；課文教學習者在真實網站用工具驗證。
- **W17 的改寫**：文字取代可能遇到少見的選擇器寫法。對策：只在有 `state` 時改寫；Chromium 測試涵蓋 `@media`、巢狀、`:not(:hover)`、`:has()`、`@layer`；作者守則。
- **harness 變大、每份文件都改變**：對策：所有既有 web-code 課重跑，結果不變；新程式只在新的檢查與操作裡執行。
- **配對不獲准**：† 的 8 堂少了分類與設計說明的練習，改由測驗承擔；UI10 少了「修頁面」，由實驗室補。
- **共用模組**：`src/lib/case/`（CA4）與 `src/lib/webcode/`（W15–W18）各自同一時間只由一個 Session 修改；動手前確認。

### 6.2 需要產品負責人決定

1. **`web-code` 與 `case-analysis` 是否可以同課**（§2.3）。影響 UI01、UI02、UI03、UI08、UI10、UI11、UI14、UI15 的 †，也會是 IXD「case-analysis ＋ a11y checks」的基礎；改的是 `CASE_COMPANIONS` 與 case-analysis 課的活動規則（`tests/sa-capability.test.ts` 有「case-analysis is combined with visualization only」的斷言）。建議：同意。不同意時這些課照沒有 † 的形狀發布，判斷類的內容改在測驗。這和 MIS0 §9.1 第 2 項（sql 配對）、SA0 §14.1 第 1 項（program-code 配對）是同一類決定。
2. **UI 島要不要讓學習者面對 CSS**。本文件的解讀：島嶼說明「CSS 的實作交給網頁與應用開發群島」指的是選擇器、版面系統、元件的實作；UI 的練習只改**值**（間距、字級、顏色、欄數），預設以 W18 的面板作答並顯示產生的 CSS，不要求寫選擇器，也不以任何網頁群島的課為先修（單向引用）。可選：(a) 照本文件；(b) 不建 W18，學習者直接改標了註解的 `style.css`；(c) 面板但不顯示 CSS。三者都不改檢查，課都能寫；只差在 UI-1 之前決定，課才不必寫兩次。
3. **UI 不用畫布**。UI 沒有任何一堂依賴 SA0 §14.1 第 2 項（畫圖的編輯方式）；版面由 CSS 算出，學習者不拖曳。若負責人希望 UI02、UI03、UI05、UI15 有「拖曳排版」的設計畫布，那是另一個能力，屬同一類決定，本文件不建議。

另外（只需知悉）：AUTONOMOUS_CURRICULUM_PROGRESS 依規則把機器學習島排在 UI 之前（§1.5），先做 UI 的取捨不屬於本文件。

### 6.2a 產品負責人的決定（2026-12-06）

1. **同意** web-code 與 case-analysis 同課（`CASE_COMPANIONS` 與 case-analysis 的活動規則放寬），並做成 UI 與 IXD 共用的支援。
2. **同意** 設計控制面板（W18），採**漸進式的 CSS 學習模式**：
   - 入門：只有視覺控制項，不需要寫 CSS；
   - 中階：視覺控制項，加上看得懂的產生出來的 CSS；
   - 進階：適合時直接編輯 CSS；
   - 挑戰：依設計需求自己完成。

   入門課的預設是視覺控制項優先，產生的 CSS 看得到但可以收合；每堂課宣告自己適用的模式，不要求每堂課支援四種。可編輯的設計狀態只有一個來源，避免同步迴圈、重複的 CSS 狀態與不一致的重設。控制項只做目前課程用得到的（顏色與背景、字體與字重、行高、間距與內距、圓角、格線與對齊、Flex 版面、元件尺寸、預覽寬度、元件狀態，依課程需要逐步加入）。
3. **同意** 這個階段不做畫布式的版面編輯器。

**學習定位**：UI 設計島屬於數位設計群島，不是另一座前端程式島；主要目標是視覺設計、介面設計、無障礙、設計系統與設計推理，CSS 是實作與學習的輔助，不是入門課的先修。

**檢查的三種性質**（W15／W16 已實作，見文末「W15／W16 實作紀錄」）：A 客觀標準與可量測的要求（WCAG 對比、版面溢出、可量測的無障礙要求）；B 本課的設計限制（格線、間距尺度、字級尺度、token 一致、必要的元件狀態）；C 設計指引（層級、分組、平衡、強調）。指引的結果不得說成普遍正確的設計；8px 間距或某一種字級尺度都不是業界一律的強制標準。

### 6.2b 課綱涵蓋對照（2026-12-06，依負責人要求先對照再決定是否補課）

| 負責人列出的主題 | 既有課程（藍圖） | 判斷 |
|---|---|---|
| 視覺設計基礎 | UI01、UI02 | 已涵蓋 |
| 色彩理論 | UI08、UI09 | 已涵蓋 |
| 字體排印 | UI06、UI07 | 已涵蓋 |
| 間距與版面 | UI04、UI05 | 已涵蓋 |
| 對齊與視覺層級 | UI02、UI03、UI05 | 已涵蓋 |
| 格線系統 | UI05 | 已涵蓋 |
| 響應式介面設計 | UI05（三種寬度的格線）、UI14（資訊密度）；實作在網頁群島 RWD 島 | **部分**：UI 沒有專門一課；以 UI05 與 UI15 的手機版面處理，並交叉參照 RWD，不另加課 |
| 行動介面設計 | IXD10（目標尺寸與手勢）；實作在網頁群島 MOB 島 | **部分**：同上，UI15 的綜合專題含一個手機寬度的關卡，並交叉參照 IXD10 與 MOB |
| 無障礙 | UI10、UI12、IXD08、IXD09 | 已涵蓋 |
| 元件狀態 | UI12、DSY05 | 已涵蓋 |
| Design tokens | DSY02、DSY03；UI09（以變體檢查 token） | 已涵蓋（DSY 島） |
| 設計系統 | DSY01–DSY12 | 已涵蓋（DSY 島） |
| 實務介面設計挑戰 | UI14、UI15 | 已涵蓋 |

結論：沒有需要新增的課；響應式與行動介面在 UI 島以 UI05、UI15 的手機寬度處理並交叉參照 RWD、MOB、IXD10，UI、UX、IXD 與前端工程的學習目標維持各自分明。

### 6.3 本文件已做的工程決定

- 不新增能力；`web-code` 加 W15–W18，`case-analysis` 建 SA 保留的 CA4。UI10 以 `case-analysis` 為主，其他 14 堂以 `web-code` 為主。
- 框架量測、父頁面判定；對比只有 `contrast.ts` 一份公式；HSL 轉換放進 `contrast.ts`。
- 檢查只寫範圍、尺度與相對關係；`grouping` 的倍數必填，不給預設值；不做綜合的視覺權重分數；不量字形；不模擬 `prefers-color-scheme`。
- 「用了 token」用變體檢查，不另設檢查。
- 登錄 `visual-hierarchy`（綁 web-code）；不登錄 `case-study-board`；`color-contrast`、`grid-playground` 維持實驗室的活動。
- W17 用樣式表改寫模擬強制狀態，不用規格板的假狀態。
- 數字一律確定；沒有亂數；練習不保存、不計入進度（同所有練習）。

## 7. 驗證計畫

依 [TESTING_STATUS](../handoff/TESTING_STATUS.md) 區分各層；本文件沒有執行任何測試。會寫入 cache 或 build 輸出的檢查在隔離副本執行，不在主要工作目錄。

| 層級 | 測試 | 內容 |
|---|---|---|
| Vitest（Node） | `tests/webcode-design.test.ts`（新） | `designResult` 對手寫量測資料的判定：對比的門檻與 4.499 的邊界、大型文字的兩種條件、半透明多層合成、各種「無法計算」；HSL 轉換、跨 0° 的色相、灰色；`scale` 的 values／step／min／max 與 em 的容許；`rank` 的組與 `ties`；`grouping` 的倍數與數量不符；欄線公式（手算）；`same`、`distinct` 的 `nonColor`；`controlsCss` 的輸出逐字確定與值的驗證；每種失敗訊息 |
| Vitest（Node） | `tests/contrast.test.ts`、`tests/case-analysis.test.ts`、`tests/case-contrast.test.ts`（新，CA4） | `rgbToHsl` 的參考值；CA4 與實驗室的值一致、兩種捨入都接受、門檻邊界被驗證器拒絕；既有測試不變 |
| Vitest（Node） | `tests/ui-capability.test.ts`（新）、`tests/webcode-capability.test.ts` | `UI_SHAPES` 15 列逐列斷言（活動、能力、階段、† 的 `withOptional`）；未建的階段讓 `uiFromBlueprint` 拒絕；預備島嶼（沒有單元與頁面、被 `validateCurriculum` 拒絕）；`visual-hierarchy` 的登錄；驗證器的新規則（§3.8）；配對規則（獲准前拒絕、獲准後允許）；`validateCurriculum(curriculum)` 是 `[]` |
| Vitest（DOM） | `tests/webcode-controls-dom.test.tsx`（新）、`tests/webcode-lesson-dom.test.tsx` | 面板的標籤、範圍錯誤與 `aria-invalid`、色彩欄的十六進位、產生的 CSS、重設；狀態按鈕群組；檢查結果的宣告 |
| Chromium | `tests/webcode-runner.test.ts` 新的區段「design measures (UI-0: W15, W16)」與「forced states (UI-4: W17)」 | 真實頁面上每種量測：十六進位、色名、`hsl()` 的計算值、`oklch()` 的訊息、背景圖片與 `opacity`、巢狀的半透明背景、偽元素與 `::placeholder`、`every`、`resize` 之後的欄線；強制狀態與 `@media`、巢狀規則、`:not(:hover)`、`:has()`、`@layer`；沒有 `state` 的頁面樣式表不變 |
| Chromium | `tests/curriculum-webcode.test.ts` | **每一堂** UI 課：範例的 `observe` 成立、參考解答與變體通過、起始內容與每個常見錯誤不通過；所有既有 web-code 課結果不變。CI 的「Web-code pages in Chromium」步驟照舊（`--maxWorkers=1`） |
| Vitest（Node） | `validateCurriculum` 經由 `caseContentProblems`（`src/lib/case/validate.ts`）、`tests/ui-capability.test.ts` | UI10 與 † 的 case-analysis 練習：參考答案通過、常見錯誤失敗在宣告的規則上、每個查詢算得出值（SA、MIS 課的既有做法） |
| E2E（桌機與模擬手機） | `e2e/webcode-lessons.spec.ts`、`e2e/case-analysis.spec.ts`、`e2e/curriculum.spec.ts` | 每個練習：起始內容不通過、以鍵盤填入參考解答（面板或文字）後通過、重設；狀態按鈕；360、390px 沒有水平捲動；§5.1 的載入檢查；主控台守門 |
| 發布閘門 | `src/lib/curriculum/publish-gate.ts` | 不修改、不放寬 |
| 佇列 | `scripts/curriculum-queue.ts --check`、`scripts/course-progress.ts --check` | 每次改 `island-capabilities.json` 或發布後 |
| 真機 | 手動 | 面板的數字與色彩欄、狀態按鈕、預覽的寬度切換；預覽裡真的滑過與 Tab 的焦點樣式；深色主題的實際觀感。模擬手機的 E2E 不能取代 |

撰寫單一課程時的自我檢查沿用 web-code 的做法：私人副本裡的暫時測試（`LESSON=UIxx`），內容同上加上發布閘門與份量檢查，不提交；整合者重跑全部驗證並逐題校對測驗。

## 8. 沒有把握的地方

- Chromium 對 `line-height` 的計算值：寫成無單位數字時是否回傳像素值、`normal` 是否回傳 `normal`；`scale` 的 `per: 'em'` 依賴它，UI-0 的 Chromium 測試要先確認。→ 已探針確認（〈W15／W16 實作紀錄〉的探針表）。
- `color-mix()`、`currentColor` 與 `light-dark()` 的計算值是否都是 `rgb()` 形式；不是的話照「無法計算」處理，課程避開。→ 已探針確認：`color-mix(in srgb, …)` 是 `color(srgb …)`（實作接受），其他空間不是（無法判定）。
- 以字級為單位的行長對中文是近似（全形字約一個字級寬），範圍的數字要在寫 UI06 時以真實頁面再看一次。→ 已探針：本機 headless Chromium 每個全形字約 1.02 個字級寬，35em 的段落每行 33–34 字（見探針表）。
- W17 的文字取代在 CSS 巢狀規則上的行為（巢狀規則的 `selectorText` 與 `insertRule`）要以探針確認，同 FE-0 先做探針的做法。
- 面板（W18）對進階的課是否太受限；UI12 以後允許改用 `style.css`，寫課時再看學習者需要哪一種。
- `rank` 的 `area` 在實際課程裡能否完全避開文字寬度；若常常需要，改成只比較高度或要求固定寬度。

## 9. 實作時會改動的既有規則與測試（預告）

- `schema.ts`：預備島嶼與前綴、`visual-hierarchy` 活動；（§6.2 第 1 項獲准後）`CASE_COMPANIONS` 與 case-analysis 課的活動規則。
- `lessons.ts`：`uiFromBlueprint`、`UI_SHAPES`、`WEB_STAGES_BUILT`；`CASE_STAGES_BUILT` 加 `CA4`（UI-3）。`units.ts`：`'ui-design': []`。
- `src/lib/webcode/lesson.ts`：`WebCheck` 的新檢查與 `every`、`WebAction` 的 `state`、`WebRawResult.measured`、`judge()` 先呼叫 `designResult`、`stepProblems` 的新規則、練習的 `controls` 與 `states`；新模組 `design.ts`；`harness.ts` 的量測、`state` 與預覽的狀態訊息；`src/lib/contrast.ts` 的 `rgbToHsl`；`webcode-lesson.tsx` 接上面板與狀態按鈕，新元件 `webcode-controls.tsx`。
- `src/lib/case/`：CA4 的 `contrast` 查詢與 `CaseTable.colors`；`case-tables.tsx` 畫色塊。
- `activities.ts`：`visual-hierarchy` 的 `IMPLEMENTED_TEXT`（規劃中時不採用）。
- 測試：`tests/devops-capability.test.ts`、`tests/kube-capability.test.ts`、`tests/llm-capability.test.ts`、`tests/sa-capability.test.ts`、`tests/mis-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 斷言由 `[]` 改為 `['ui-design']`（同樣嚴格，KUB-0、SA-0 的前例），UI-1 移入 `ISLAND_IDS` 後改回；配對獲准時更新 `tests/sa-capability.test.ts` 的配對斷言（拒絕 sql ＋ case-analysis 的部分不變）。
- 文件：`docs/curriculum/data/island-capabilities.json`、AUTONOMOUS_CURRICULUM_PROGRESS.md（重新產生）、[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md) 的檢查表與 §9 階段表（W15–W18）、[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §7 註明 CA4 由 UI-3 建、[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §2 的 UI／UX 一列、[LESSON_CONTENT_SCHEMA](LESSON_CONTENT_SCHEMA.md) 的 web-code 段落、新的島嶼文件 `UI_DESIGN_ISLAND.md`（UI-1 起，同 RESPONSIVE_DESIGN_ISLAND 的格式，含「預覽、檢查與真實裝置的差異」）。

## W15／W16 實作紀錄（2026-12-06）

本節記錄 UI-0 的 W15、W16 實際做了什麼；與前面設計不同的地方以本節為準。W17（強制狀態）、W18（設計控制面板，已核准、排在之後）、CA4、UI 島的登錄與 `UI_SHAPES`、任何課程都**沒有**在這一批做。W15、W16 不依賴 W18：W18 之後產生的 `style.css` 照樣用這些檢查。

### 1. 檢查的三個分類（產品負責人 2026-12-06 核准）

| 分類 | 意思 | 失敗訊息的開頭 | 失敗訊息的結尾（違反規則時） |
|---|---|---|---|
| A 標準 | 客觀標準與可量測的要求：WCAG 的對比、不只靠顏色（WCAG 1.4.1）、可量測的最小尺寸 | 【標準】 | 引用 WCAG 的門檻（例如「WCAG AA 需要至少 4.5:1」「依 WCAG 1.4.11 需要至少 3:1」），不加其他說明 |
| B 本課規範 | 這一課設定的設計限制：格線、間距尺度、字級尺度、色彩範圍、token 與元件的一致、必要的元件狀態 | 【本課規範】 | 「這是本課設定的設計限制，不是業界一律的標準。」 |
| C 設計指引 | 經驗法則：視覺層級、視覺分組（平衡、強調） | 【設計指引】 | 「這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。」 |

- **資料裡看得到**：每個新檢查在課程資料寫 `category`（必填，型別只允許該檢查可用的分類，驗證器再檢查一次）；`designResult` 回傳的原始結果也帶 `category`（`WebRawResult.category`）。
- **訊息裡看得到**：失敗訊息一律以分類開頭；B、C 在「規則被違反」時加上結尾的說明；找不到元素、沒有畫出來、無法判定、選擇器無法使用只加開頭，不加結尾（那不是規則被違反）。
- 間距 4／8、某一套字級尺度、分組倍數、行長範圍都只能是 B 或 C，不會寫成標準。`contrast` 加了 `min` 就是本課自己的門檻，分類必須是 B，訊息寫「本課要求至少 3:1」，不寫 WCAG。
- `every` 與 `style` 的 `includes` 是既有檢查的修飾，沿用既有檢查的訊息，沒有分類。

| 檢查 | 允許的分類 | 預設的理由 |
|---|---|---|
| `contrast` | 沒有 `min`：A；有 `min`：B | WCAG 1.4.3／1.4.6（文字）、1.4.11（非文字） |
| `color` | B | 色相、彩度、明度範圍是本課的色彩規範 |
| `scale` | B；只量 `:width`／`:height` 且只有 `min` 時也可 A | 間距與字級尺度是本課規範；最小目標尺寸可以是可量測的要求（例如 WCAG 2.5.8 的 24px） |
| `rank` | C 或 B | 視覺層級是指引；把字級尺度的順序（h1 > h2 > h3）當本課規範時用 B |
| `grouping` | C | 視覺分組是指引 |
| `align` | B | 格線與對齊是本課規範 |
| `same` | B | token 與元件的一致是本課規範 |
| `distinct` | 有 `nonColor`：A 或 B；沒有：B 或 C | 不只靠顏色是 WCAG 1.4.1（A）；必要的狀態看得出差別是本課規範（B）；主次按鈕的強調是指引（C） |

### 2. 做了什麼（檔案）

| 檔案 | 內容 |
|---|---|
| `src/lib/webcode/design.ts`（新） | 父頁面的純函式判定：`designResult`、`designResults`、`categoryOf`、分類的開頭與結尾、合成（`backdrop`）、對比（`contrastOf`、`contrastNeed`，公式只用 `src/lib/contrast.ts`）、`rgbToHsl` 與色相範圍、尺度（`onScale`、`scaleRule`）、排序、間距（`gaps`）、欄線（`gridLines`）、`same`、`distinct` 與所有失敗訊息 |
| `src/lib/webcode/design-frame.ts`（新） | 框架端的量測（`HARNESS_DESIGN`，harness 的一個部分，寫法規則同 `harness.ts`）、`withDesignPart`（插在 harness 的錯誤監聽之前，同模組部分的位置）、`withDesign`（runner 的包裝：帶著量測部分執行，再以 `designResults` 判定） |
| `src/lib/webcode/lesson.ts` | 型別：`every`、`style` 的 `match`、八個新檢查與 `category`、`WebRawResult.measured`／`category`、runner 的 `design`；`webDocument` 第 6 個參數（有設計步驟才插入量測部分）；`isDesignStep`、`withDesignChecks`；`DESIGN_UNAVAILABLE` 與它的訊息；`failure()` 的 `switch` 以 `default` 收尾（新檢查的訊息由 `design.ts` 給）；驗證器 `designProblems`（只在 `webContentProblems` 裡用，不進瀏覽器的 bundle） |
| `src/lib/webcode/frame.ts` | `runInFrame = withDesignChecks(withTypeScript(…), loadDesignLazily)`；`loadDesignLazily` 以 dynamic import 載入 `design-frame.ts` |
| `src/lib/contrast.ts` | **不變**（原設計要把 `rgbToHsl` 放這裡；實測會讓色彩實驗室多載入它，改放 `design.ts`） |
| `tests/support/webcode-browser.ts` | 測試的 runner 走同一條路：`withDesignChecks(withTypeScript(inFrame, …), …)`，`inFrame` 把 `design` 交給 `webDocument` |

**與原設計不同的三個決定**

1. **判定在 runner 的包裝層，不在 `judge()` 裡**：`judge()` 是同步的，又在每個 web-code 課程頁的初始 bundle；改在 `withDesignChecks` 包裝 runner（與 W11–W13 在框架外回答 `types`、`tests` 的位置相同），設計步驟的原始結果先由 `designResult` 變成 `{ ok, category, detail }`，`judge()` 只是照常顯示 `detail`。預覽、檢查、變體與發布閘門的瀏覽器都走同一個 runner，所以一致。
2. **量測是延遲載入的 harness 部分，不是每份文件都有**：只有檢查的步驟裡有設計步驟時，才載入 `design-frame.ts`（含 `design.ts`）並把量測部分插進那一份檢查文件。沒有設計步驟的文件與原來逐字相同（`tests/webcode-design.test.ts` 斷言 `webDocument` 不帶 `design` 時的輸出不含它、插入後移除它就回到原文件），所有既有課程的行為因此不可能改變；`tests/webcode-capability.test.ts` 也斷言既有課程沒有任何設計步驟。
3. **重疊元素判為無法判定**（核准的要求）：背景從 DOM 祖先合成，所以另外找「畫了方框、和這個部分重疊、又不是它祖先」的元素；有就不通過並說明。

### 3. 檢查的形狀與最小範例

所有新檢查都有 `label` 與 `category`。只量**畫出來的**元素（`getClientRects()` 不是空的）；沒有符合或都沒畫出來時不通過並說明。

```ts
// W15：既有檢查的 every（text、attr、style、box、name、role；contrast、color 也可以）：每個畫出來的符合元素都要通過
{ check: 'box', selector: '.toolbar svg', measure: 'width', value: 24, every: true, label: '工具列的圖示都是 24px 寬' }
// W15：style 的 includes：計算值包含這段文字（不分大小寫、純子字串）
{ check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: '字體堆疊以泛用字族結尾' }
// W15：contrast（A；有 min 時 B）。part: text（預設）| background | border（上邊框）| outline；pseudo: ::before | ::after | ::placeholder
{ check: 'contrast', category: 'A', selector: '.hint', label: '提示文字達到 AA' }
{ check: 'contrast', category: 'A', selector: 'td', level: 'AAA', every: true, label: '每一格都達到 AAA' }
{ check: 'contrast', category: 'A', selector: '.field', part: 'border', label: '欄位邊框與背景至少 3:1' }
{ check: 'contrast', category: 'A', selector: '.knob', part: 'border', against: '.track', label: '開關的圓鈕與軌道至少 3:1' }
{ check: 'contrast', category: 'B', selector: '.caption', min: 3.5, label: '圖說至少 3.5:1（本課的要求）' }
// W15：color（B）：HSL 範圍，色相可以跨過 0°
{ check: 'color', category: 'B', selector: '.btn-primary', property: 'background-color', hue: [200, 215], lightness: [30, 45], label: '主要按鈕是品牌藍' }
// W16：scale（B；只量 :width／:height 的 min 也可 A）
{ check: 'scale', category: 'B', selector: '.card > *', properties: ['margin-top', 'margin-bottom'], values: [4, 8, 12, 16, 24, 32, 48], label: '間距只用尺度上的值' }
{ check: 'scale', category: 'B', selector: 'p', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文行高 1.5–1.8 倍' }
{ check: 'scale', category: 'A', selector: '.toolbar button', properties: [':width', ':height'], min: 24, label: '按鈕至少 24×24' }
// W16：rank（C 或 B）：由主到次 2–6 組；by: font-size | font-weight | area | contrast | luminance | top | left
{ check: 'rank', category: 'C', selectors: ['.title', '.price', '.desc'], by: 'font-size', label: '標題、價格、說明的主次' }
{ check: 'rank', category: 'C', selectors: ['.dialog', '.card', '.page'], by: 'luminance', part: 'background', label: '越高的表面越亮' }
// W16：grouping（C）：依文件順序每組幾個；組間最小的間距至少 factor 倍的組內最大間距，而且明顯大於它
{ check: 'grouping', category: 'C', selector: '.form > *', groups: [2, 2, 2], factor: 2, label: '只靠間距分成三組' }
// W16：align（B）：彼此對齊（left | right | center | top | bottom），或落在欄線上（left | right | both）
{ check: 'align', category: 'B', selector: 'label', edge: 'left', label: '標籤左緣對齊' }
{ check: 'align', category: 'B', selector: '.card', edge: 'both', grid: { container: '.grid', columns: 12, gutter: 24 }, label: '卡片落在 12 欄的欄線上' }
// W16：same（B）與 distinct（有 nonColor：A 或 B；沒有：B 或 C）
{ check: 'same', category: 'B', selector: '.btn-primary', properties: ['background-color', 'border-radius'], label: '同一個動作的按鈕一致' }
{ check: 'distinct', category: 'A', selectors: ['.msg-error', '.msg-success'], nonColor: true, label: '錯誤與成功不只靠顏色區分' }
```

**判定的細節**

| 檢查 | 判定 |
|---|---|
| `every` | 每個畫出來的符合元素各跑一次原來的檢查（框架裡把該元素當成「第一個符合的」）；失敗訊息是「N 個 `選擇器` 裡有 k 個沒有通過，第一個是第 n 個：」加上原檢查對那個元素的訊息（以 `<tag#id.class>` 指名）。n 是在所有符合元素裡的位置 |
| `contrast` | 前景：文字的 `color`、自己的 `background-color`、`border-top-color` 或 `outline-color`。背景：從元素（文字、向內畫的外框）或父元素（其他部分）沿 DOM 往上收集 `background-color` 到第一個不透明的為止，沒有就是檢查框架的白色；由外往內以 sRGB 的 alpha 合成，再把前景合成上去。門檻：`min`；或文字依計算後的字級與字重（`isLargeText`：24px 以上，或 18.66px 以上且字重 700 以上）取 AA 4.5／AAA 7、大型 AA 3／AAA 4.5；非文字一律 3（WCAG 1.4.11 沒有 AAA，所以非文字不接受 `level`）。比較用精確值，顯示用 `formatRatio`（無條件捨去兩位，4.478 顯示 4.47、不通過）。`against`：和那個元素自己的合成背景比，前景仍先合成在自己後面的顏色上 |
| `contrast` 的無法判定 | 下列任一種都**不通過**，訊息是「【標準】無法判定 … 的對比：原因。無法判定時不算通過。」：路上（從元素到根）任何一層的 `opacity` 小於 1、`filter`、`backdrop-filter`、`mix-blend-mode` 不是 `normal`、`mask-image`；到不透明那一層為止有背景圖片或漸層；文字有不同的 `-webkit-text-fill-color`；顏色不是 sRGB 的計算值；邊框或外框沒有畫出來；外框是 `outline-style: auto`；`against` 找不到；根元素只宣告深色的 `color-scheme` 卻沒有不透明的背景；有其他元素和這個部分重疊（見下） |
| 重疊的判定 | 框架列出每個畫出來、畫了自己的方框的元素（背景色、背景圖、邊框、陰影、外框，或 img、svg、video、canvas、iframe、表單控制項），不看 `pointer-events`。這個部分的範圍：文字是它自己的文字節點（沒有自己的文字時用全部文字）的每一行矩形，裁到它自己的 border box 裡（行高小於字形高度時不會誤判上下相鄰的區塊）；其他部分是 border box（外框再往外加 `outline-offset + outline-width`）。任何不是它自己、也不是它祖先的元素（文字時連它的子孫也算，例如疊在文字上的徽章）的矩形和範圍在兩個方向都重疊超過 0.5px，就無法判定。只看幾何、不看疊放順序，所以是保守的：疊在後面被蓋住的裝飾也會被當成重疊 |
| `color` | 計算值轉成 HSL；範圍含端點，容許 0.5（度或百分點）；色相下限大於上限時跨過 0°；彩度小於 0.5% 是灰色，指定了色相就不通過 |
| `scale` | 計算值必須是 px 長度（`:width`、`:height` 是 border box），否則不通過（例如 `line-height: normal`、簡寫的兩個值）；`per: 'em'` 除以元素自己的計算字級。`values` 與 `step`：容許 0.5px（em 為 0.02），0 一律算在尺度與倍數上；`min`、`max`：含端點，只容許計算的捨入（0.01px，em 為 0.001），0 不例外 |
| `rank` | 每組取所有畫出來的元素；越大越主要（字級、字重、面積、對比、亮度），`top`、`left` 越小越主要。第 i 組最弱的必須勝過第 i+1 組最強的；容許的「相同」只有量測本身的捨入：字級 0.01px、字重 0、面積 1px²、對比 0.001、亮度 0.0001、位置 0.5px（排版以 1/64px 為單位）。`ties` 時可以相等 |
| `grouping` | 相鄰兩個的間距（y：後者上緣 − 前者下緣；x：左緣 − 右緣，可以是負的）分成組內與組間；通過條件：組間最小 ≥ `factor` × max(組內最大, 0) − 0.5，**而且**組間最小 > 組內最大 + 0.5。第二個條件是實作時找到的漏洞：所有間距都是 0 時原設計的式子 0 ≥ 2 × 0 會通過，但頁面上看不出任何分組 |
| `align` | 彼此對齊：每個元素的那條邊與第一個相差 ≤ `tolerance`（預設 1px），至少兩個元素。欄線：`container` 的內容框（border box 減去左右的邊框與內距），欄寬 = (寬 − 2 × margin − (columns − 1) × gutter) ÷ columns；左緣落在某欄的起點、右緣在某欄的終點；每次 `resize` 後重新量 |
| `same` | 計算值逐字相同（顏色以 `rgb()` 形式比、訊息顯示成十六進位），至少兩個元素 |
| `distinct` | 各取第一個畫出來的元素兩兩比較；預設比較的屬性同 §3.3。**邊或外框的 style 是 none 時，它的顏色與寬度視為沒有畫出來**（否則改一個看不見的 `border-color` 就算不同）。`nonColor`：至少差一項不是顏色的（名稱以 color 結尾、`box-shadow`、`opacity`、`fill`、`stroke` 算顏色） |

### 4. 探針（動工前，headless Chromium 156.0.8078.4，與檢查框架相同的沙盒 srcdoc 框架）

| 探針 | 結果 | 實作的處理 |
|---|---|---|
| 無單位的 `line-height` | `1.5` 在 16px 是 `24px`；`150%` 是 `24px`；`2em` 是 `32px`；`normal` 是 `normal`；13.3333px × 1.5 是 `20px`；15px × 1.5 是 `22.5px`；`0.8333em`（13.3328px）× 1.6 是 `21.3325px` | `scale` 的 `per: 'em'` 可用；`normal` 不通過並請學習者寫出值；min／max 只容許 0.001 的捨入（20／13.3333 = 1.500004） |
| `color-mix()` | `in srgb` 是 `color(srgb 0.5 0 0.5)`（不是 `rgb()`）；`in oklch` 是 `oklch(…)` | 接受 `color(srgb …)`（同一個色彩空間，只是寫法不同；超出 0–1 的不接受），其他空間無法判定 |
| `light-dark()`、`currentColor`、`hsl()`、`hwb()`、`#0000`、小數的 `rgb()` | 都是 `rgb()`／`rgba()`；`light-dark()` 依元素的 color-scheme（一般是 light，`color-scheme: dark` 的元素取深色值）；小數四捨五入成整數 | 直接讀 |
| `oklch()`、`lab()`、`color(srgb …)` 的計算值 | 保持原本的空間 | 除 `color(srgb …)` 外無法判定 |
| `outline: 3px none` | `outline-width` 仍是 `3px`（邊框的 `border: 2px none` 則是 `0px`） | `distinct` 與 `contrast` 都另外看 style |
| `outline: 2px auto` | `outline-color` 是 currentColor 算出的顏色，不是瀏覽器實際畫的焦點顏色 | 無法判定 |
| `-webkit-text-fill-color` | 沒設時等於 `color`；設了就不同 | 不同時無法判定 |
| `::placeholder`、`::before` | 讀得到顏色；沒有 `content` 時是 `none` | 可用 |
| 深色 `color-scheme` 沒有背景的畫布 | 框架元素是 light、文件只宣告 `dark`：畫布是不透明的 rgb(18, 18, 18)；`light dark` 與 `normal` 是白色 | 只宣告 dark 且沒有不透明背景時無法判定 |
| `gap`、`padding` 簡寫 | `gap: 8px; row-gap: 12px` 的 `gap` 是 `12px 8px`；`padding` 是 `4px 8px` | 驗證器拒絕 `scale`、`same` 用常見的簡寫 |
| 中文的行長 | 本機（macOS 的 sans-serif 後備字型）16px 時 10 個全形字寬 10.2em、30 個 30.6em（每字約 1.02em）；含標點的 15 字 15.3em；`width: 35em` 的段落三行分別 33、34、26 字（避頭尾讓每行少一兩字）；中英混排 `Hello 世界 abc 123` 約 8.9em | 以字級為單位的行長是近似：寫 UI06 時範圍留 10% 以上的餘裕，課文說明「約略的字數」；CI 的 Linux 字型不同，每堂課在兩種 Chromium 都要通過 |

### 5. 給課程作者：已知的限制與例子

- **背景只從 DOM 祖先算**：絕對定位疊在別的元素上、負外距、`z-index` 造成的疊放，只要有畫方框的元素和那個部分重疊，就是「無法判定」（不會誤判為通過）；疊在後面被不透明祖先蓋住的裝飾也會被當成重疊。**別的元素的 `::before`／`::after`** 畫出來的方框看不到（不是元素）；`against` 那個元素本身被別人疊到也不檢查。課程頁面避開這些結構。例：價格旁用 `position: absolute` 疊上「特價」徽章，價格的對比就是無法判定；把徽章放在價格旁邊（不重疊）即可。
- **只計算純色**：背景圖片、漸層、半透明的祖先（`opacity`）、濾鏡、遮罩、混合模式都無法判定；請以純色示範，漸層與圖片上的文字在課文以開發者工具或 `/learn/color-contrast` 驗證。
- **只讀 sRGB**：用十六進位、`rgb()`、`hsl()`、`hwb()`、`color-mix(in srgb, …)` 寫顏色；`oklch()`、`lab()`、`color-mix(in oklch, …)`、`display-p3` 都無法判定。
- **文字對比量的是元素自己的 `color`**：子元素有自己的顏色或背景時，直接檢查子元素（`<p>價格 <strong class="sale">…</strong></p>` 檢查 `.sale`）。
- **`every` 只看畫出來的**：`display: none`、`<head>` 裡的元素、收起來的 `<select>` 的 `<option>` 不算；全部都沒畫出來時不通過。
- **SVG 的描述沒有 class**：harness 以 `className` 字串描述元素，SVG 元素的 `className` 不是字串，訊息裡只會寫 `<svg>`；需要區分時給 SVG 一個 `id`。
- **`style` 的 `includes` 是子字串**：`'serif'` 也會符合 `sans-serif`；要確認泛用字族時寫完整的 `'sans-serif'`。
- **`scale` 只量長度**：簡寫（`margin`、`gap`、`padding`…）請寫各邊的長屬性；百分比、`auto`、`normal` 不通過。
- **`rank` 的 `area` 與字型**：寬度依文字而定的盒子在各作業系統面積不同，只用寬高明確的盒子。
- **欄線從容器的內容框算**：`grid` 的 `margin` 是內容框裡兩側的邊距（不是容器的 `padding`）；改用 `padding` 做外側留白時，`margin` 寫 0。
- **分類由檢查決定可用的範圍**：例如想把「間距用 8 的倍數」寫成 A 會被驗證器拒絕；`contrast` 加了 `min` 一定是 B。

### 6. 載入（production build 的初始 JavaScript，與未修改副本的 build 比）

| 頁面 | 結果 |
|---|---|
| `/`（698,638 bytes）、`/curriculum`（661,848）、`/world`、`/regions/design`、`/islands`、`/learn`、`/trials` | **+0**：每個 script 的名稱、大小與 sha256 都相同 |
| 課程頁（F01、WEB01、FE02、RWD01、FE10，同一個路由） | +575 bytes（gzip +228、brotli +286），script 數量不變（15）：`lesson.ts` +394（`isDesignStep`、`withDesignChecks`、無法載入的訊息、`webDocument` 的參數）、`frame.ts` +80（`design` 傳給 `webDocument`、包裝 runner）、Turbopack 的延遲載入 stub +101（指向新 chunk 的路徑）。沒有設計步驟的頁面不會發出新的請求 |
| 新的延遲載入 chunk | 設計支援（`design-frame.ts`、`design.ts` 與一份 `contrast.ts`）32,741 bytes（gzip 12,864、brotli 11,212）：只在第一次執行含設計步驟的檢查時載入。`design.ts` 獨有的訊息文字（「組間至少要是組內的」「【本課規範】」）只出現在這個 chunk |
| `/learn/color-contrast`（色彩實驗室） | +353 bytes（gzip +91、brotli +172），script 數量不變（13），**程式相同**：`contrast.ts` 現在同時被設計 chunk 使用，Turbopack 不再把它併進實驗室的頁面模組，而是保留成一個有匯出表的獨立模組放進實驗室的一個小 chunk；函式逐字相同、沒有 `rgbToHsl`（`rgbToHsl` 因此放在 `design.ts`）。這是「對比只有一份公式」的代價 |

### 7. 驗證紀錄（2026-12-06，隔離副本）

| 項目 | 結果 |
|---|---|
| Node（`tests/webcode-design.test.ts`，新） | 38 項：sRGB 的解析（`rgb()`、`rgba()`、`color(srgb …)`，其他空間不接受）、由外往內的合成（90% 白卡片疊在 #1e3a5f 上是 #e9ebef、兩層半透明疊在白色上是 #bf4040，都是手算）、遇到第一個不透明就停、各種無法判定（背景圖片、透明度、濾鏡、backdrop-filter、混合模式、遮罩、重疊、非 sRGB、深色 color-scheme、text-fill、沒有畫出來的邊框與外框、`outline: auto`、`against` 找不到）；對比的精確比較（rgb(119,119,119) 在白色上 4.478 不通過、顯示 4.47；rgb(118,118,118) 4.542 通過；`min` 4.4781 與 4.478 的兩側）、大型文字的兩種條件與邊界（24px、23.9px、18.66px 的 700 與 600、18.5px 的 700）、AA／AAA、非文字 3:1、向內的外框、`against`、`every`；`rgbToHsl` 的參考值（#1e88e5 是 208.04°、79.28%、50.78%，手算）、跨 0° 的色相與 0.5 的容許、灰色；`scale` 的 values／step／min／max 與 em 的容許（含 Chromium 實際回傳的 20／13.3333 與 21.3325／13.3328）；`rank` 的組、`ties` 的相等與 0.5px 的位置容許；`grouping` 的間距、倍數、0.5px 容許、全為 0 不通過、數量不符；欄線公式（1200 寬 12 欄 gutter 24 的欄寬 78、328 寬 4 欄 margin 8 的欄寬 66，手算）；`same`、`distinct`（`nonColor`、看不見的邊框顏色不算不同）；分類（每種檢查的分類、開頭與結尾、A 與 B／B 與 C 同一份量測只差用語、缺東西不加結尾）；只有設計步驟才載入支援、量測部分只在要求時插入且文件行數不變、移除後回到原文件、能被解析 |
| Chromium（`tests/webcode-runner.test.ts`「design checks (UI-0: W15, W16)」） | 10 項，全部通過：`every` 的六種既有檢查與沒有畫出來、沒有符合；`style` 的 `includes`；`contrast` 21 種情況（含 `color-mix(in srgb)`、漸層、透明度、oklch、邊框、placeholder、按鈕的文字／表面／外框、`::before`、`every`、不能用的選擇器）；重疊（疊在文字上的徽章、表面被疊、`pointer-events: none` 的裝飾）與不誤判（緊貼的上方色帶、浮動圖片旁的文字），跑三次；深色 color-scheme、`light-dark()`、`against`、模組頁面（設計部分與模組部分同在一個 harness）；`color`；`scale`、`rank`、`grouping`、`align` 各在 600 與 `resize` 後的 360 兩種寬度、正確與錯誤的頁面各跑三次，結果每次相同；`same` 與 `distinct`。測試記錄：`run-design-chromium-2.log` |
| 驗證器（`tests/webcode-lesson.test.ts`、`tests/webcode-capability.test.ts`） | 驗證器 2 項（18 種正確的設計步驟沒有問題；24 個錯誤的步驟逐條列出 53 個問題，含分類）；能力 3 項（含設計檢查的課通過驗證與發布閘門、問題帶課程編號，例如「WEB02: exercise contrast-fix: step 1 states its category: A …」、既有課程沒有任何設計步驟） |
| 既有課程（`tests/curriculum-webcode.test.ts`） | 55 堂 web-code 課在 Chromium 與傳統捲軸的 Chromium 各跑一次，111 項全部通過（FE15 單堂 11.8 秒，確認真的執行） |
| 完整測試（JDK 在 PATH） | 181 個測試檔、5619 項：5610 通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`），0 失敗 |
| tsc／ESLint | tsc 0 個錯誤；ESLint 全專案 0 個錯誤、12 個警告，都在這次沒有改的檔案（CICD03、CICD14、KUB05、KUB15、SRV04 與 `src/lib/terminal/*`、`tests/terminal-e21`、`tests/terminal-e33`），新檔案與改動的檔案沒有警告 |
| production build | 成功（第一次就成功，沒有出現一次性的提示）；初始 JavaScript 見上一小節 |
| 文件不變 | `src/lib/webcode/harness.ts` 沒有修改（修改時間仍是複製副本的時間）；`webDocument` 不帶 `design` 時走原來的程式，Node 測試斷言它不含量測部分。沒有設計步驟的檢查不載入、不插入任何東西 |
| 沒有執行 | E2E（`e2e/webcode-lessons.spec.ts`）、真機：這一批沒有課程頁的介面改動，也沒有使用設計檢查的課；第一堂 UI 課（UI-1）時以 E2E 確認設計 chunk 只在那些課程頁載入 |

## W18 實作紀錄（2026-12-06）

本節記錄 W18（設計控制面板）實際做了什麼；與 §3.5 的草案不同的地方以本節為準。依據是產品負責人 2026-12-06 的決定（§6.2a 第 2 項：漸進式的 CSS 學習模式、單一的設計狀態來源、只做目前課程用得到的控制項）。這一批**只有引擎**：沒有 UI 課程、沒有島嶼登錄、沒有改 `island-capabilities.json`，W17、CA4 也沒有做。

### 1. 四種模式與宣告的位置

| 模式 | 學習者怎麼作答 | 產生的 CSS | 檢查 |
|---|---|---|---|
| `beginner` 入門 | 只用控制項（有標籤的原生欄位），不寫 CSS | 唯讀，預設展開、可以收合；只有宣告 | 控制項產生的 CSS |
| `intermediate` 中階 | 只用控制項 | 唯讀，預設展開、可以收合；每條宣告上面以註解寫出它來自哪個控制項（`/* 標題的字級 */`） | 同上 |
| `advanced` 進階 | 控制項，或直接修改產生的 CSS（編輯區） | 可編輯；一旦手寫，控制項停用（見 §3） | 控制項的 CSS，或手寫的 CSS |
| `challenge` 挑戰 | 既有 web-code 的檔案編輯區，自己寫 CSS | 沒有面板 | 學習者的檔案（至少一個設計檢查） |

- **課程宣告**：`webCode.modes` 列出這一課用到的模式（例如 `['beginner']`、`['beginner', 'intermediate']`），不要求四種都有；列出的每一種都要有範例或練習用到。有 `modes` 的課，**每個練習**都要有 `design`（說出自己的模式）；範例可以有面板，也可以是一般的頁面。
- **範例或練習宣告**：`design.mode`，必須是課程 `modes` 之一。範例的 `design` 只能是面板（入門、中階、進階）；練習的 `design` 是面板或 `{ mode: 'challenge' }`。
- 「看得到但可以收合」的做法：入門與中階都把產生的 CSS 放在**預設展開**的 `<details>` 裡（控制項在前、CSS 在後），學習者可以收合；兩者的差別是中階的 CSS 帶著控制項名稱的註解，讓「讀懂 CSS」成為那一課的學習內容。入門的頁面說明寫明「不需要寫 CSS」。
- 沒有 `modes`、沒有 `design` 的課（所有既有的 web-code 課）行為完全不變。

### 2. 資料形狀（`src/lib/webcode/lesson.ts` 的型別，`src/lib/webcode/controls.ts` 的建構函式）

```ts
type WebDesignMode = 'beginner' | 'intermediate' | 'advanced' | 'challenge';
type WebDesignState = Record<string, string | number>;            // 控制項 id → 值
type WebControlTarget = { selector: string; property: string } | { variable: `--${string}` };
type WebControl = { id: string; label: string; target: WebControlTarget } & (
  | { input: 'color' }                                                                   // #rrggbb
  | { input: 'length'; unit: 'px' | 'rem' | 'em' | '%'; min: number; max: number; step: number }
  | { input: 'number'; min: number; max: number; step: number }                        // 沒有單位：行高的倍數
  | { input: 'scale'; unit: 'px' | 'rem' | 'em' | '%' | ''; values: number[] }         // 尺度上的一格
  | { input: 'weight'; values: number[] });                                             // 字重清單（100–900）
interface WebDesignPanel { mode: 'beginner' | 'intermediate' | 'advanced'; controls: WebControl[]; initial: WebDesignState }
WebExample.design?: WebDesignPanel;
WebExercise.design?: { mode: 'challenge' } | (WebDesignPanel & { solution: WebDesignState });
WebExercise.mistakes[i]: { files; why; fails?: string; state?: WebDesignState };       // fails：它不通過的那一項檢查的 label
WebLessonContent.modes?: WebDesignMode[];
```

- **狀態是唯一的來源**：面板練習的 `starter`、`solution`、每個 `mistakes[i].files` 都是 `{ css }`，內容是 `designCss(design, 狀態)` 由起始狀態、解答狀態、錯誤狀態算出的 CSS。課程檔不手寫這些 CSS，而是用 `designExercise(...)`（與 `designExample(...)`）從狀態建出練習；狀態只寫「和起始狀態不同的控制項」，其餘沿用起始值。驗證器（§5）逐字比對檔案與狀態算出的 CSS，所以兩者不會分歧。
- 因為面板練習仍是一般的 `WebExercise`（檔案就是 `style.css`），**既有的 web-code 機制全部照用**：`checkWebExercise`、變體、`webBehaviourProblems`、`tests/curriculum-webcode.test.ts`、發布閘門的瀏覽器檢查、W15／W16 的檢查都不用改。

**每種模式的最小例子**（完整的可執行例子在 `tests/support/webcode-design-fixture.ts`）：

```ts
import { designExample, designExercise } from '@/lib/webcode/controls';
const size: WebControl = { id: 'title-size', label: '標題的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 40, step: 2 };
const weight: WebControl = { id: 'title-weight', label: '標題的字重', target: { selector: '.title', property: 'font-weight' }, input: 'weight', values: [400, 700] };
const page = '<style>.title { font-size: 16px; } .price { font-size: 16px; }</style>\n<link rel="stylesheet" href="style.css">\n<h2 class="title">帆布袋</h2><p class="price">NT$ 480</p>';

// 入門（中階只差 mode: 'intermediate'，產生的 CSS 多了控制項名稱的註解）
const hierarchy = designExercise({
  id: 'hierarchy', title: '標題與價格的主次', statement: '用控制項讓標題成為最先被看到的資訊。', hints: ['…'], explanation: '…',
  fixed: { html: page },
  design: { mode: 'beginner', controls: [size, weight], initial: { 'title-size': 16, 'title-weight': 400 } },
  solution: { 'title-size': 28, 'title-weight': 700 },
  steps: [{ check: 'rank', category: 'C', selectors: ['.title', '.price'], by: 'font-size', label: '標題比價格大' }],
  mistakes: [{ state: { 'title-weight': 700 }, why: '只加粗，字級和價格一樣。', fails: '標題比價格大' }],
});
// 範例：頁面加上面板（style.css 由起始狀態算出），observe 對起始狀態成立
const sizes = designExample({ id: 'sizes', title: '字級的控制項', description: '…', files: { html: page },
  design: { mode: 'beginner', controls: [size], initial: { 'title-size': 16 } },
  observe: [{ check: 'style', selector: '.title', property: 'font-size', value: '16px', label: '標題一開始是 16px' }] });

// 進階：控制項（這裡是 token）加上可以直接修改的 CSS
const token = designExercise({ /* … */ fixed: { html: '<style>:root { --accent: #9ec5ff; } .buy { background: var(--accent); color: #fff; }</style>\n<link rel="stylesheet" href="style.css">\n<button class="buy">加入購物車</button>' },
  design: { mode: 'advanced', controls: [{ id: 'accent', label: '主色（--accent）', target: { variable: '--accent' }, input: 'color' }], initial: { accent: '#9ec5ff' } },
  solution: { accent: '#1e5bb8' }, steps: [{ check: 'contrast', category: 'A', selector: '.buy', label: '按鈕文字達到 AA' }],
  mistakes: [{ state: { accent: '#5c9dff' }, why: '還太淺，2.72:1。', fails: '按鈕文字達到 AA' }] });

// 挑戰：既有的檔案練習，加上 design: { mode: 'challenge' }；至少一個設計檢查
const challenge: WebExercise = { id: 'hint', /* … */ fixed: { html: '<p class="hint">請輸入電子郵件</p>' },
  starter: { css: '.hint {\n  color: #9e9e9e;\n}' }, solution: { css: '.hint {\n  color: #595959;\n}' },
  steps: [{ check: 'contrast', category: 'A', selector: '.hint', label: '提示文字達到 AA' }],
  mistakes: [{ files: { css: '.hint {\n  color: #8a8a8a;\n}' }, why: '3.45:1。', fails: '提示文字達到 AA' }], design: { mode: 'challenge' } };

const webCode: WebLessonContent = { modes: ['beginner', 'advanced', 'challenge'], examples: [sizes], exercises: [hierarchy, token, challenge] };
```

上面的入門練習產生的 `style.css`（起始狀態）：

```css
.title {
  font-size: 16px;
  font-weight: 400;
}
```

**CSS 怎麼產生（`designCss`，純函式）**：先把自訂屬性（token）放進 `:root`，再依控制項第一次提到選擇器的順序，每個選擇器一條規則（選擇器的空白收成一個），規則裡的宣告依控制項的順序；中階與進階在每條宣告上面加控制項名稱的註解（名稱裡的 `*/` 改成 `* /`，不會提早結束註解）。控制項不允許的值**一律不寫出**（顏色只收 `#rrggbb`、數字要在範圍內且落在步進上、尺度與字重只收清單裡的值），所以值的文字不可能跑進 CSS；選擇器有大括號、分號、註解、角括號、反斜線或不成對的引號時整個控制項不寫出（驗證器會報錯）。同一個狀態不論鍵的順序，產生的文字逐字相同。

### 3. 單一來源、同步與進階模式的規則

- 面板的狀態（`{ state, text? }`）只有一份，在 `useDesign`（`webcode-controls.tsx`）裡；CSS 一律由它算出（`text ?? designCss(design, state)`），不另外存一份 CSS，也從不由 CSS 反推回控制項。
- **預覽不重新載入**：預覽的文件是頁面打開時的樣子（起始的 `style.css`），加上一段只有面板頁面才有的 harness 部分（`src/lib/webcode/live-css.ts`）。每次 CSS 改變，課程頁只送一則 `{ li, kind: 'css', css }` 給預覽的框架（`LivePage` 的 `live`），框架把它換進 `style.css` 原本的 `<style>`（就在 HTML 連結它的位置，所以仍在頁面自己的樣式之後）。相同的 CSS 不會改任何東西，框架也就不回報變化：不會形成迴圈。框架剛載入完成時，課程頁再送一次當下的 CSS（以防載入期間學習者動了控制項）。
- **進階模式**：CSS 編輯區一開始顯示控制項產生的 CSS，控制項改變時跟著更新。學習者一旦直接修改，CSS 就是手寫的那一份：控制項的 `<fieldset>` 停用（保留修改前的值、仍讀得到），旁邊說明「不會從你寫的 CSS 反推回控制項」，預覽與「檢查」都用手寫的 CSS；按「回到控制項（放棄手寫的修改）」才再由控制項產生。不做雙向解析。
- **重設**：每種模式都回到課程的起始狀態（進階模式也丟掉手寫的 CSS、控制項恢復可用），清掉正在輸入、還沒套用的欄位，並重新載入預覽頁面。
- 「檢查」把當下的 CSS 交給 `checkWebExercise`；檢查進行中若學習者又改了控制項，那次的結果是舊的，不會顯示（同既有練習的做法）。

### 4. 做了什麼（檔案）

| 檔案 | 內容 |
|---|---|
| `src/lib/webcode/lesson.ts` | 型別：`WebDesignMode`、`WebDesignState`、`WebControl`、`WebDesignPanel`、`WebExerciseDesign`、範例與練習的 `design`、錯誤的 `fails`／`state`、課程的 `modes`；`webContentProblems` 加上 W18 的規則（`controls.ts`）；`webBehaviourProblems` 多兩項瀏覽器檢查（錯誤要在它說的那一項不通過、控制項的選擇器在頁面上找得到元素） |
| `src/lib/webcode/controls.ts`（新） | 純函式：`designCss`、`cssValue`、`formatValue`、`rangeText`、`CONTROL_PROPERTIES`、`safeSelector`、`designExercise`、`designExample`、`designContentProblems`。頂層只有宣告（沒有呼叫、沒有展開），打包器看得出它沒有副作用，所以 `lesson.ts` 對它的匯入不會把它帶進課程頁 |
| `src/lib/webcode/live-css.ts`（新） | 預覽的即時樣式表：harness 的一段（`HARNESS_LIVE_CSS`、`withLiveCss`），只有面板的預覽用 |
| `src/components/curriculum/webcode-controls.tsx`、`webcode-controls.module.css`（新） | 設計檢視（延遲載入的 chunk）：模式說明、控制項（色彩選擇器加十六進位欄、滑桿加數字欄、選單）、產生的 CSS（唯讀、可收合、可複製；進階是編輯區）、與預覽並排的版面、檢查與重設、每項檢查的分類標籤與說明、範例的事實清單；挑戰模式是既有的檔案編輯區加上分類標籤 |
| `src/components/curriculum/webcode-lesson.tsx` | `WebExerciseBox`、`WebExampleView` 遇到有 `design` 的練習或範例，交給設計檢視（`next/dynamic`）；其餘照舊（原本的元件改名為 `WebFilesExerciseBox`、`WebFilesExampleView`，內容不變）；檢查清單抽成 `ExerciseSteps`／`ExerciseVerdict`（多了可選的分類標籤）；`LivePage` 多了可選的 `live`；`WEB_DESIGN_SHELL`（交給設計檢視的共用元件與預設 runner） |
| `src/components/curriculum/webcode-design-solution.tsx`（新）、`database-lesson.tsx` | 面板練習的參考解答在伺服器上畫：每個控制項的值（顏色附色塊與十六進位、字重附名稱、和起始值的差別）與它產生的 `style.css`；有 `modes` 的課，練習區的說明改寫成設計練習的說法（控制項、A／B／C 分類）；常見錯誤有 `fails` 時寫出它會在哪一項不通過 |

### 5. 驗證器的規則（`webContentProblems` → `designContentProblems`，訊息帶課程編號）

- 模式：`modes` 是不重複、合法的模式；列出的每種都有人用；有 `modes` 的課每個練習都有 `design`；有 `design` 卻沒有 `modes`、或 `design.mode` 不在 `modes` 裡都報錯；範例不能是挑戰。
- 面板：1–24 個控制項；id（小寫字母、數字、`-`）、名稱（1–40 字）、目標都不重複；每種控制項的參數（`length`／`number` 的範圍與步進要能從最小值走到最大值，最多 1000 步；`scale` 2–20 個遞增的非負值；`weight` 2–9 個 100–900 的字重）；目標的屬性必須是那種控制項能設的（`CONTROL_PROPERTIES`），沒有單位的尺度只能設 `line-height`；自訂屬性名稱合法；選擇器不含會跳出規則的字元。
- 狀態：起始、解答與每個錯誤的狀態，每個控制項都有值、值在限制內、沒有多餘的鍵；解答不等於起始；錯誤不等於解答。
- 檔案：入門與中階的練習**學習者不能手動編輯任何檔案**（起始內容只有控制項產生的 `style.css`）；進階也是如此（學習者之後才可以改那份 CSS）；起始、解答、錯誤的檔案逐字等於狀態算出的 CSS；固定檔案不能有 `css`（`style.css` 是面板的），面板頁面不能有 `script.ts`、模組或 `sw.js`。
- 頁面：HTML 在自己的 `<style>` 之後有 `<link rel="stylesheet" href="style.css">`；控制項選擇器裡的每個 class 與 id 都寫在 HTML 的 `class`／`id` 屬性裡；設定的 token 在 HTML 裡有 `var(--名稱)`。
- 錯誤：面板練習的每個錯誤都有 `state` 與 `fails`；任何練習的 `fails` 都必須是它某一項檢查的 `label`。挑戰練習沒有控制項與狀態，至少有一個設計檢查（有 `category`）。
- 瀏覽器（`webBehaviourProblems`，`tests/curriculum-webcode.test.ts` 與發布閘門的瀏覽器都會跑）：每個有 `fails` 的錯誤確實在那一項不通過；控制項的每個選擇器在頁面上至少找到一個元素（範例用起始頁面、練習用解答頁面）。

### 6. 建好的控制項

| 種類 | 原生欄位 | 可以設定的屬性 | 值 |
|---|---|---|---|
| `color` 顏色與背景 | `<input type="color">` 加十六進位文字欄（手機上可靠的輸入；`#rgb` 會展開） | `color`、`background-color` | `#rrggbb` |
| `length` 長度 | 滑桿加數字欄，單位寫在標籤裡（`標題的字級（px）`） | `font-size`、`line-height`、`margin`（與各邊、`-block`、`-inline`）、`padding`（同）、`gap`、`row-gap`、`column-gap` | 範圍內、在步進上的數字 |
| `number` 沒有單位的數字 | 滑桿加數字欄 | `line-height`（字級的倍數） | 同上 |
| `scale` 尺度上的一格 | `<select>`（`4px`、`8px`…） | 同 `length` | 清單裡的值 |
| `weight` 字重 | `<select>`（`400（一般）`、`700（粗）`） | `font-weight` | 清單裡的字重 |
| `keyword` 關鍵字（W18b，2026-12-06） | `<select>`（值，有名稱時加全形括號：`anywhere（任何位置都可以斷行）`） | `font-family`、`white-space`、`overflow-wrap`、`word-break`、`line-break` | 清單裡的值（逐字相同），且是那個屬性能接受、不會跳出宣告的值（〈W18b 關鍵字控制項〉） |

任何種類都可以改設自訂屬性（`{ variable: '--accent' }`，放在 `:root`），頁面的樣式以 `var(--accent)` 使用：這就是 DSY 的 token 面板要的形狀。**沒有做的**：圓角（§2 的課沒有需要；之後只要在 `CONTROL_PROPERTIES` 加上 `border-radius`）、格線與對齊、Flex 版面、元件尺寸、元件狀態（W17）。字體堆疊與斷行的關鍵字由 W18b 以這個方式加上（`keyword`）。之後加的方式是資料：在 `WebControl` 的聯集加一種、在 `CONTROL_PROPERTIES` 列出它能設的屬性、在 `cssValue` 寫出它的值，面板依 `input` 畫出原生欄位。

### 7. 介面、無障礙與手機

- 控制項是 `<fieldset>`（名稱「設計控制項」）裡有標籤的原生欄位：數字欄的名稱是「標題的字級（px）」，滑桿是「標題的字級（滑桿）」並以 `aria-valuetext` 念出「28px」，範圍（「14–40px，每次 2px」）以 `aria-describedby` 連到兩個欄位；色彩選擇器的名稱是「…（色彩選擇器）」，旁邊的十六進位欄以 `<label>` 命名。Tab 順序就是面板的順序，沒有鍵盤陷阱，沒有 `<form>`（Enter 不會送出任何東西）。
- 超出範圍或不在步進上的數字、不是顏色的十六進位：欄位 `aria-invalid`，說明改成「不符合範圍：14–40px，每次 2px。這個值還沒有套用。」（十六進位欄是「請輸入 #rgb 或 #rrggbb…」），狀態不變、預覽不變；離開欄位後顯示目前的值；「重設」也清掉還沒套用的輸入。
- 產生的 CSS 是唯讀的 `<pre>`（`tabIndex=0`，鍵盤可以捲動，不在 `aria-live` 裡），在可以收合的 `<details>` 裡；「複製 CSS」以文字說出已複製或瀏覽器拒絕存取剪貼簿。
- 每項檢查前面有分類標籤（「A 標準」「B 本課規範」「C 設計指引」，文字而不是顏色；B、C 另以虛線、點線的框區分），清單上方有這一題用到的分類的說明；失敗訊息照 W15／W16 以【標準】等開頭。結果仍在原本的清單與 `aria-live="polite"` 區域。
- 版面：控制項與預覽並排，產生的 CSS 在控制項下方；760px 以下依序是控制項、預覽、CSS 上下排列；每個欄位縮到欄寬，CSS 在自己的框裡捲動，頁面不會水平捲動；欄位至少 44px 高，觸控裝置的字級 16px。只用站台的 token（`--text`、`--border-strong`、`--soft`、`--panel`、`--cur-bad`…），淺色與深色主題都適用。
- 預覽寬度：練習或範例有 `widths` 時沿用 RWD-0 的寬度按鈕。

### 8. 載入（production build 的初始 JavaScript，與這一批開始前同一份副本的 build 比）

| 頁面 | 結果 |
|---|---|
| `/`、`/curriculum`、`/world`、`/regions/design`、`/islands`、`/learn`、`/learn/color-contrast`、`/trials` | **+0**：每個 script 的名稱、大小與 sha256 都相同；初始 CSS 也相同 |
| 課程頁（F01、WEB01、FE02、RWD01、FE10，同一個路由） | script 數量不變（15），+974 bytes（gzip +376、brotli +320）；模組只多一個：延遲載入的 stub（134 bytes），另外課程元件模組 +840（交給設計檢視的分支、`WEB_DESIGN_SHELL`、`LivePage` 的 `live`、抽出的檢查清單與可選的標籤）。其他 303 個模組：296 個逐位元相同，7 個只差壓縮器互換的兩個區域變數名（`z`↔`G`，長度相同；同一個 chunk 的內容變了，命名跟著變），52 個換到同一頁的另一個 chunk（以模組內容的雜湊比對，工具 `modhash.mjs`）。初始 CSS 相同 |
| 設計檢視的 chunk | 15,718 bytes（gzip 6,177、brotli 5,367）加上 4,014 bytes 的 CSS（`webcode-controls.module.css`）：只有有 `design` 的範例或練習的課程頁才載入（伺服器先畫好，瀏覽器預先載入這個 chunk）。面板的字串（例如「設計控制項」）只出現在這個 chunk；W15／W16 的判定訊息仍只在它們自己的延遲 chunk |

做法與找到的兩個打包細節：
- `lesson.ts`（每個課程頁都有）匯入 `controls.ts` 的驗證規則；只有在 `controls.ts` 沒有任何頂層副作用時，Turbopack 才會丟掉這個沒用到的匯入（同 `module-entries.ts`）。第一版把 harness 字串的組合（`String.raw`、`split`／`join`）與陣列展開放在 `controls.ts` 頂層，整個模組因此進了課程頁（+2,961 bytes）；改成只有宣告，並把 harness 部分移到 `live-css.ts` 之後歸零。
- 延遲載入的 chunk 若直接匯入課程頁原本獨有的模組（`webcode-lesson.tsx`、它的 CSS 對照表、圖示），Turbopack 會把那些模組移到一個新的共用 chunk（課程頁多一個 script，+4 KB）。所以設計檢視不匯入 `webcode-lesson.tsx`，而是由它交給一個 `shell`（預覽、編輯區、檢查清單、預設的 runner 與 CSS module），只匯入已在共用 chunk 的 `lesson.ts`、`rich.tsx` 與自己的模組。

### 9. 給課程作者：已知的限制

- **具體度**：面板寫出的規則就是控制項的選擇器，放在頁面自己的樣式之後。頁面自己的規則若更具體（例如 `.card .title`，而控制項是 `.title`），控制項的值會被蓋掉、看起來沒有作用；控制項的選擇器要和頁面的規則一樣或更具體（驗證器看不出這一點，參考解答在 Chromium 的檢查會）。
- **目標要寫在 HTML 裡**：選擇器用到的 class、id 必須出現在固定 HTML 的屬性裡（由指令稿加上的不算），token 要在 HTML 裡以 `var(--名稱)` 使用。
- **只有這些屬性與值**：顏色只收 `#rrggbb`（沒有透明度、色名、`hsl()` 的輸入）；關鍵字（W18b）只收課程列出的值，`font-family` 是安全的字體堆疊、四個斷行屬性是各自白名單裡的關鍵字（〈W18b 關鍵字控制項〉§2）；簡寫（`padding`、`margin`、`gap`）只寫一個值，四邊相同；同一個選擇器加屬性只能有一個控制項。檢查要量各邊時，W16 的 `scale` 仍要寫長屬性（`padding-top`…）。
- **錯誤的狀態是相對於起始狀態**寫的（不是相對於解答）；`fails` 寫那一項檢查的 `label` 全文。
- **範例的 `observe` 只對起始狀態成立**：事實清單寫明「調整控制項之後不一定仍然成立」。
- **預覽不重新載入**：頁面的指令稿若在載入時讀取樣式，不會因控制項改變而重跑；「重設」會重新載入。檢查一律是全新的頁面。
- **進階模式**手寫的 CSS 不會儲存（同所有練習），也不會變回控制項的值；編輯區和既有的一樣最多 20,000 字（`WEB_LIMITS.file`）。
- 分類標籤只在有 `design` 的練習與範例上顯示；沒有宣告模式的課（例如之後 RWD 用到設計檢查）仍以失敗訊息開頭的【標準】等標示分類。
- 沒有做：圓角、格線與對齊、Flex、元件尺寸、元件狀態（W17）的控制項；拖曳或畫布（§6.2a 第 3 項）；面板狀態的儲存。字體堆疊與斷行的關鍵字控制項已由 W18b 補上（`keyword`）；`lang` 等 HTML 屬性仍沒有控制項。

### 10. 驗證紀錄（2026-12-06，隔離副本）

| 項目 | 結果 |
|---|---|
| Node（`tests/webcode-controls.test.ts`，新） | 17 項：`designCss` 的分組、順序（`:root` 在前、依控制項第一次提到選擇器）、選擇器空白、中階與進階的註解、逐字確定（鍵的順序不影響）、不允許的值一律不寫出（含 `red; } body {…}`、步進外、`NaN`、不在清單的字重、壞的十六進位）、註解不會提早結束、會跳出規則的選擇器與屬性被略過；數字格式（0.1 + 0.2）、`formatValue`、`rangeText`；只建了需要的屬性；`designExercise`／`designExample` 由狀態建出檔案（重設的目標就是起始的 CSS）；四份範例課程（每種模式一份）通過驗證；驗證器的每一類規則與訊息（模式、入門與中階不能手動編輯檔案、控制項的形狀、狀態的限制、解答與錯誤的 CSS、頁面的連結順序與目標、挑戰、範例）；即時樣式表部分只插入一次、能解析、只在面板預覽的文件裡（其他文件逐字不變、行數不變） |
| DOM（`tests/webcode-controls-dom.test.tsx`，新） | 13 項：入門面板的原生欄位與名稱（滑桿、數字欄、選單、色彩選擇器、十六進位欄）、沒有編輯區、產生的 CSS 唯讀展開可收合；鍵盤：每個欄位可聚焦、名稱、順序、輸入與選擇生效；每次改變只送一次 CSS 給預覽、不重新載入、框架回報時不回送（沒有迴圈）、相同的值不送；超出範圍與不是顏色時 `aria-invalid` 與說明、不套用；複製與拒絕；檢查用控制項的 CSS、每項結果帶分類標籤、說明分類、過時的結果不顯示；重設（含還沒套用的輸入）並重新載入；中階的註解；進階手寫後控制項停用、預覽與檢查用手寫的 CSS、回到控制項與重設；挑戰的編輯區與標籤；範例；`WebExerciseBox`／`WebExampleView` 只把有 `design` 的交給設計檢視（延遲載入），其他照舊；參考解答的值與 CSS |
| Chromium（`tests/webcode-runner.test.ts`「a design control panel (UI-0: W18)」） | 4 項，全部通過：四份範例課程的 `webBehaviourProblems` 是空的（範例成立、解答通過、起始內容不通過、每個錯誤在它說的那一項不通過、每個控制項的選擇器找得到元素）；W15／W16 的檢查量到產生的 CSS（對比的顏色與 2.67:1、字級與字重的排序、行高 1.2 倍、分組、token、手寫的 CSS）；找不到元素的選擇器與沒有在說的那一項不通過的錯誤會被報出；即時樣式表在真的框架裡換掉 `style.css`（頁高 600 → 900，沒有第二次 `ready`，相同的 CSS 與別的 nonce 都不再回報）。紀錄：`run-w18-chromium-1.log` |
| 能力（`tests/webcode-capability.test.ts`「(UI-0: W18)」） | 3 項：有面板範例與面板練習的課通過 `validateContent` 與發布閘門；問題帶課程編號（例如「WEB02: exercise card-hierarchy (beginner): the learner edits no file by hand …」）；所有既有的 web-code 課沒有 `modes`、`design`、`fails` 或 `state` |
| 既有課程（`tests/curriculum-webcode.test.ts`） | 55 堂 web-code 課在 Chromium 與傳統捲軸的 Chromium 各跑一次，111 項全部通過（152.7 秒） |
| 完整測試（JDK 在 PATH） | 183 個測試檔、5656 項：5647 通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`），0 失敗（W15／W16 後是 181 檔、5619 項；多的 37 項都是本批的新測試）。之後只改了兩句說明文字，受影響的 3 個測試檔重跑 54 項通過 |
| tsc／ESLint | tsc 0 個錯誤；ESLint 全專案 0 個錯誤、12 個警告，與 W15／W16 時相同，都在這次沒有改的檔案 |
| production build | 成功；初始 JavaScript 見 §8（量測工具 `measure-js.mjs`、`compare-js.mjs`、`diffmods.mjs`，結果 `js-baseline.json`、`js-final.json`、`compare-final.log`，都在 scratchpad 的 `ui2/tools/`） |
| 畫面（暫時的頁面，用完刪除） | 在副本裡加了一個只放四份範例課程的暫時路由，以 `next dev`（埠 3128）在瀏覽器面板裡看：鍵盤操作滑桿（Home、方向鍵）時預覽即時改變、沒有重新載入；375px 寬時面板、預覽、CSS 上下排列，`scrollWidth` 等於視窗寬（進階模式手寫之後也是）；深色與淺色主題。看完刪除路由、以埠號停止伺服器、刪除 `.next/dev`，最後的 build 在刪除之後 |
| 沒有執行 | E2E（`e2e/webcode-lessons.spec.ts`）、真機：還沒有課使用面板。第一堂 UI 課（UI-1）時以 E2E 確認設計檢視的 chunk 只在那些課程頁載入，並在真機看色彩選擇器與數字欄 |

**看畫面時發現的既有問題（不是 W18 造成，沒有修改）**：在隱藏的瀏覽器面板（頁面不做畫面更新）裡，頁面載入後的**第一次**檢查，設計檢查都回報「沒有畫出來」；之後的檢查正常。W15／W16 的檔案練習（挑戰模式走的就是既有的 `WebFilesExerciseBox`）同樣如此。原因：`runFrameJob` 把檢查框架加進頁面後沒有讓父頁面排版，沙盒框架在畫面更新之前沒有尺寸，裡面的元素都沒有版面；在同一個情況下先讀一次框架的 `offsetWidth`，第一次檢查就量得正確（`resize` 的路徑本來就這樣做）。可見的分頁裡畫面每一格都會更新，Chromium 的測試也都通過；學習者在檢查進行中切到別的分頁時可能遇到。建議另案在 `src/lib/webcode/frame.ts` 的 `document.body.appendChild(frame)` 之後加上 `void frame.offsetWidth;`，並重跑所有 web-code 課。

## UI-0c 實作紀錄（2026-12-06）

本節記錄 UI-0c 實際做了什麼；與前面設計不同的地方以本節為準。範圍是**登錄**：島嶼預備撰寫、產品負責人核准的 `web-code` ＋ `case-analysis` 配對（§6.2a 第 1 項）、`visual-hierarchy` 活動、UI01–UI07 的逐課形狀。**沒有做**：任何課程或頁面、新的檢查引擎（W17、CA4）、W18 新的控制項種類、`ISLAND_IDS`（UI-1）、3D、`mapState`、GLB、旗標與套件。

### 1. 做了什麼（檔案）

| 檔案 | 內容 |
|---|---|
| `src/content/curriculum/schema.ts` | `PREPARED_ISLAND_IDS = ['ui-design']`；`LessonPrefixWritten` 加 `'UI'`、`ISLAND_PREFIX['ui-design'] = 'UI'`；`LESSON_ACTIVITIES` 加 `'visual-hierarchy'`、`CAPABILITY_ACTIVITY['visual-hierarchy'] = 'web-code'`；新匯出 `WEB_CODE_ACTIVITIES = ['dom-explorer', 'visual-hierarchy']`；`CASE_COMPANIONS` 加 `'web-code'`；`validateCurriculum` 的 case-analysis 活動規則放寬（§2）。能力清單不變 |
| `src/content/curriculum/lessons.ts` | `UI_SHAPES`（UI01–UI07）、`uiFromBlueprint`、`WEB_STAGES_BUILT`、`UI_STAGE_FAMILIES`（§3） |
| `src/content/curriculum/units.ts` | `'ui-design': []`（單元隨 UI-1 的課加入） |
| `src/content/world/activities.ts` | `IMPLEMENTED_TEXT['visual-hierarchy']`（§5.2 的文字依 W18 的實作改寫）。只有在某一堂完整的課用到這個活動時才採用；現在仍是規劃中（`availability: 'planned'`、`0.1.0`、說明是「必要：實作時提供與畫面等效的文字說明」） |
| `src/components/curriculum/database-lesson.tsx` | 配對的課的練習分成兩段（§2.3）；其他課不變 |
| `docs/curriculum/data/island-capabilities.json` | `ui-design` 改為 `prepared`，capability 寫實際內容，note 寫明只有 UI01–UI07 可以撰寫 |
| `docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md`、`docs/curriculum/COURSE_PRODUCTION_PROGRESS.md` | 以 `scripts/curriculum-queue.ts`、`scripts/course-progress.ts` 重新產生 |
| 測試 | 新增 `tests/ui-capability.test.ts`、`tests/paired-lesson-dom.test.tsx`；`tests/devops-capability.test.ts`、`tests/kube-capability.test.ts`、`tests/llm-capability.test.ts`、`tests/sa-capability.test.ts`、`tests/mis-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 由 `[]` 改為 `['ui-design']`（同樣嚴格）；`tests/sa-capability.test.ts` 的配對訊息改為「visualization and web-code only」（拒絕 sql ＋ case-analysis、program-code ＋ case-analysis 的斷言不變） |

以 `ui-design` 當「規劃中／不是課綱島嶼」範例的既有測試（`sa-capability`、`network-capability`、`world-config`、`island-registry`、`world-catalog`、`world`、`world-paths`、`regional-world`）**不必改、也沒有改**：預備島嶼仍不在 `ISLAND_IDS`，`validateCurriculum` 照樣以「is prepared for authoring, not a curriculum island yet」拒絕它的課，世界地圖上 `getIsland('ui-design')` 仍是 `status: 'planned'`、沒有入口。UI-1 把島嶼移入 `ISLAND_IDS` 時才要換成另一座規劃中的島（例如 `ux-research`）。

### 2. 配對的規則（UI 與 IXD 共用）

**2.1 規則**

- `CASE_COMPANIONS = ['case-analysis', 'visualization', 'web-code']`：case-analysis 的課可以再宣告 visualization、web-code（或兩者）。訊息是「case-analysis is combined with visualization and web-code only」。
- case-analysis 的課的活動：沒有 web-code 時照舊（`case-analysis`、`requirements-board`、`challenge-stages`）；**有 web-code 時**另外可以是 `WEB_CODE_ACTIVITIES` 的 `dom-explorer`、`visual-hierarchy`。訊息是「a case-analysis lesson with web-code names case-analysis, requirements-board, dom-explorer, visual-hierarchy or challenge-stages as its activity」。`challenge-stages` 仍要 visualization 能力（`CAPABILITY_ACTIVITY` 的既有規則），所以綜合專題是 `['web-code', 'case-analysis', 'visualization']`。
- `web-code` 這一側**沒有**對應的規則可改：`validateCurriculum` 從來沒有 web-code 的配對清單（只有 program-code、python-code、devops-explorer、case-analysis 有），所以 web-code 的其他組合維持原狀，沒有新增限制。
- **仍然拒絕**（`tests/ui-capability.test.ts` 逐一斷言）：case-analysis ＋ sql（MIS0 §9.1 第 2 項，負責人未決定）、＋ program-code（SA0 §14.1 第 1 項；program-code stands alone）、＋ python-code、terminal、llm-explorer、devops-explorer、er-diagram、normalization、query-plan、transaction-timeline、driver-code、protocol-sequence、architecture-diagram、network-protocol；program-code ＋ sql、program-code ＋ web-code。
- 能力與內容雙向綁定不變：`content.webCode` ⇔ web-code、`content.cases` ⇔ case-analysis。頁面與情境**都算範例**（至少 3 個合計），網頁練習與個案練習**都算練習**；兩邊的驗證器各自執行（`webContentProblems`、`caseContentProblems`）。測驗的程式片段依 web-code 的規則（HTML、CSS、JavaScript、TypeScript）。

**2.2 合法的組合**

| 能力 | 活動 | 用在 |
|---|---|---|
| `['web-code']` | `dom-explorer` 或 `visual-hierarchy` | UI 的主要形狀 |
| `['web-code', 'case-analysis']` | `dom-explorer`、`visual-hierarchy`、`case-analysis` 或 `requirements-board` | UI01–UI03 的 †（`withOptional`）；之後 UI08、UI11、UI14 的 †；IXD |
| `['case-analysis', 'web-code']` | `case-analysis` | UI10（以 case-analysis 為主、† 是 web-code；CA4 之後） |
| `['web-code', 'case-analysis', 'visualization']` | `challenge-stages` | UI15 的 † |

**2.3 課程頁**（`DatabaseLessonBody`）

- 範例：頁面（`WebExampleView`，有 `design` 的交給 W18 的設計檢視）與情境（`caseExamples`）都在 `databaseExamples` 裡，依段落的 `example` 區塊出現在作者放的位置。
- 練習：**網頁與個案都有練習時**，先是網頁練習一段（`#exercises`，標題「設計練習」（課程有 `modes`）或「網頁練習」，說明只有網頁的那一段），接著另一段 `#case-exercises`「個案分析練習」，說明是 `CASE_EXERCISE_NOTICE`；目錄多一項。這是 LLM-0 的前例（`lesson-page.tsx`：程式練習之後另一段「探索練習」）。只有一邊有練習時（例如 † 的情境只當範例），照舊只有一段「練習」。
- 所有既有的課都不是配對的課，頁面不變（`tests/paired-lesson-dom.test.tsx` 斷言 case-analysis 課與 web-code 課仍只有一段「練習」）。
- E2E：`e2e/case-analysis.spec.ts` 列出有 `content.cases` 的課、`e2e/webcode-lessons.spec.ts` 列出有 `content.webCode` 的課，配對的課兩邊都會出現。第一堂配對的課發布時，確認兩個 spec 找練習的方式涵蓋第二段（`#case-exercises`）。

**2.4 IXD 怎麼重用**

IXD（14 堂）宣告的「case-analysis ＋ a11y checks」就是上面的第二或第三列：a11y checks 是 web-code 既有的 `name`、`role`、`label`、`focus`、`tab`（W5）、W15 的非文字對比、W16 `distinct` 的 `nonColor`、`scale` 的 `:width`／`:height`（目標尺寸），W17 之後加上強制狀態。IXD-0 不需要再改 `schema.ts` 的配對規則或課程頁；只要照 `uiFromBlueprint` 寫自己的 `IXD_SHAPES`（`optional`、`optionalStages`、`UI_STAGE_FAMILIES` 的同一組階段族）、登錄島嶼與自己的活動。

### 3. `UI_SHAPES` 與 `uiFromBlueprint`

| 課 | 藍圖活動 | 課程活動 | 能力 | †（`withOptional`） | 階段 | † 的階段 | 模式（`modes`） |
|---|---|---|---|---|---|---|---|
| UI01 判準 | case-study-board | `dom-explorer` | web-code | case-analysis | W16、W18 | CA1 | `beginner` |
| UI02 視覺層級 | visual-hierarchy | `visual-hierarchy` | web-code | case-analysis | W7、W15、W16、W18 | CA1 | `beginner` |
| UI03 格式塔與分組 | visual-hierarchy | `visual-hierarchy` | web-code | case-analysis | W16、W18 | CA1 | `beginner` |
| UI04 間距與節奏 | case-study-board | `dom-explorer` | web-code | — | W16、W18 | — | `beginner` |
| UI05 格線與對齊 | grid-playground | `dom-explorer` | web-code | — | W7、W16、W18 | — | `beginner`、`intermediate` |
| UI06 字體排印 | case-study-board | `dom-explorer` | web-code | — | W16、W18 | — | `beginner` |
| UI07 中文與多語排版 | case-study-board | `dom-explorer` | web-code | — | W15、W18 | — | `beginner`、`intermediate` |

- 形狀：`{ blueprint, activity, capabilities, optional?, visualization, stages, optionalStages?, modes }`，`visualization` 全是 `'none'`。`page(...)` 建 web-code 的列，`withCase(...)` 加上 † 的 `optional: ['case-analysis']` 與 `optionalStages: ['CA1']`（同 SA、MIS、CICD10、KUB11 的 `optional`）。
- `stages` 是這一課需要的 web-code 階段，**包含它依賴的舊階段**（W7 的 `widths`、`resize`）與 **W18**（每一堂 UI 課都以面板作答，§6.2a 第 2 項）。UI01 依 §2.1 的備註在 UI-1 用 W16 的 `same`。
- `WEB_STAGES_BUILT = ['W1'…'W5', 'W7'…'W16', 'W18']`：W6（載入時間軸的模型）從未建，W17 未建；與 §2.1 草稿的「只閘控 W15 起」不同，明列全部已建的階段，W6 才不會被當成已建。`UI_STAGE_FAMILIES` 有兩族：`/^W\d+$/` 對 `WEB_STAGES_BUILT`、`/^CA\d+$/` 對 `CASE_STAGES_BUILT`（CA1–CA3）。
- `modes` 是這一課要在 `content.webCode.modes` 宣告的模式（§6.2a 第 2 項）：藍圖難度 Beginner 的課是 `['beginner']`（只用控制項，產生的 CSS 唯讀、預設展開、可以收合）；Intermediate 的 UI05、UI07 是 `['beginner', 'intermediate']`（先用控制項，再讀帶控制項名稱註解的 CSS）。UI12 之前不用 `advanced`、`challenge`（§3.5：會 CSS 的學習者改寫 CSS 從 UI12 起）。`uiFromBlueprint` 的大綱沒有模式（模式屬於內容），這一欄是給撰寫者與 UI-1 的測試用的。
- `uiFromBlueprint(lessonId, summary, minutes, withOptional = false)` 拋出的情況：不是 UI 的課（「UX01 is not a UI design lesson of the blueprint」）；沒有列或藍圖活動不符（「UI08: no ui-design lesson shape for the blueprint activity color-contrast」，UI08–UI15 都是）；活動未登錄；`withOptional` 但這一列沒有 †（「UI04 has no optional capability」）；階段未建（「UI12: the web-code stage W17 is not built yet (the lesson needs W15, W16, W17, W18)」）。**† 的階段只在 `withOptional` 時檢查**：之後 UI08 的列（† 要 CA4）不加 † 可以建出來，加了就拋出「UI08: the case-analysis stage CA4 is not built yet (the lesson needs W15, W16, W18, CA1, CA4)」。
- 只有七列（設計 §2.1 是 15 列）：依任務只寫 UI01–UI07。UI08、UI09 的主要形狀其實只要 W15、W16，但依 §4 的批次在 UI-3 先建 CA4 再一起寫（UI08 的 †、UI10 要 CA4）。
- 佇列：重新產生後「下一批」是 **UI 設計島 UI01–UI05**（島嶼能力「已備妥」，解鎖其他島 0 堂）；佇列一批取 5 堂、只看先修，不讀 `UI_SHAPES`。UI-1 依 §4 是 UI01–UI04（UI05 與 UI06、UI07 在 UI-2）。能力缺口第一仍是機器學習島。

### 4. 給 UI01–UI07 的撰寫者

**4.1 大綱（`lessons.ts`）**

```ts
// UI-1：UI01–UI04（† 的課第四個參數是 true；不寫 † 就照 false 發布）
const uiDesign: Outline[] = [
  uiFromBlueprint('UI01', '摘要…', 40, true),
  uiFromBlueprint('UI02', '摘要…', 45, true),
  uiFromBlueprint('UI03', '摘要…', 45, true),
  uiFromBlueprint('UI04', '摘要…', 45),
];
// outlines 加 'ui-design': uiDesign；schema.ts 的 ISLAND_IDS 在 'generative-ai' 之後加 'ui-design'，
// PREPARED_ISLAND_IDS 改回 []（五個測試跟著改回）；units.ts 加單元；content/UI01.ts… 在 index.ts 登錄。
```

**4.2 每一課得到的 meta**

slug、標題、學習目標、概念、難度、先修與建議課取自 `planning-data.json`（不能漂移）；`apcs: ['none']`、`visualization: 'none'`、`status: 'complete'`、`version: '1.0.0'`、`blueprintId`；`supportedLanguages` 是 `[]`（不是程式課，頁面在 `DatabaseLessonBody`）。

| 課 | 難度 | 先修 | 建議 | 活動 | 能力（不加 †／加 †） | `webCode.modes` |
|---|---|---|---|---|---|---|
| UI01 | Beginner | — | SA14（大綱課） | `dom-explorer` | `['web-code']`／`['web-code', 'case-analysis']` | `['beginner']` |
| UI02 | Beginner | UI01 | — | `visual-hierarchy` | 同上 | `['beginner']` |
| UI03 | Beginner | UI02 | — | `visual-hierarchy` | 同上 | `['beginner']` |
| UI04 | Beginner | UI03 | — | `dom-explorer` | `['web-code']` | `['beginner']` |
| UI05 | Intermediate | UI04 | — | `dom-explorer` | `['web-code']` | `['beginner', 'intermediate']` |
| UI06 | Beginner | UI02 | — | `dom-explorer` | `['web-code']` | `['beginner']` |
| UI07 | Intermediate | UI06 | — | `dom-explorer` | `['web-code']` | `['beginner', 'intermediate']` |

**4.3 模式**

- `content.webCode.modes` 寫那一列的 `modes`（UI-1 的測試逐課斷言兩者相同）。有 `modes` 的課，**每個練習**都要有 `design`；列出的每一種模式都要有範例或練習用到（UI05、UI07 兩種都要用）。
- 入門（`beginner`）：只有控制項，頁面說明寫「不需要寫 CSS」，產生的 CSS 唯讀、預設展開、可以收合。中階（`intermediate`）：同樣只用控制項，CSS 的每條宣告上面有控制項名稱的註解，「讀懂 CSS」是那一題的內容。
- 練習只能用面板寫（`designExercise`、`designExample`）：起始、解答與錯誤都寫成**狀態**，不手寫 CSS；每個錯誤寫 `fails`（它不通過的那一項檢查的 `label` 全文）。

**4.4 控制項：有的與缺的**

- 有的（W18）：`color`（`color`、`background-color`）、`length`／`scale`（`font-size`、`line-height`、`margin*`、`padding*`、`gap`、`row-gap`、`column-gap`）、`number`（`line-height` 的倍數）、`weight`（`font-weight`）；W18b 加上 `keyword`（`font-family`、`white-space`、`overflow-wrap`、`word-break`、`line-break`）。**任何種類都可以設自訂屬性**（`target: { variable: '--x' }`），固定 HTML 的樣式以 `var(--x)` 使用：這是表達其他屬性的方式。
- 各課要注意的地方：
  - UI01：按鈕文字與「送出只要一步」不是 CSS 的值，面板改不了：以範例的 `observe`（兩個版本的頁面）與測驗教，或放進 † 的分類；面板練習做「同一動作的按鈕一致」（`same` 量 `background-color`、`color`、`padding-*`、`font-size`；圓角不是控制項）。
  - UI02：主要行動在動線前面（`rank` 依 `top`）可以用 token：固定樣式寫 `order: var(--buy-order)`，`number` 控制項設 `--buy-order`；面積（`area`）只量寬高明確的盒子（§6.1）。
  - UI05：欄數與跨欄用 token（例如 `grid-template-columns: repeat(var(--cols), 1fr)`，`number` 控制項 1–12、步進 1）；三種寬度各一個 token，由頁面自己的媒體查詢使用；以 `resize`（W7）在 1280、768、360 各檢查一次 `align` 的欄線，預覽給 `widths`。
  - UI06：行長用 token（`max-width: var(--measure)`，`length` 控制項、單位 `em`），檢查 `scale` 的 `:width`、`per: 'em'`（中文約 1.02 個字級一字，範圍留 10% 以上的餘裕，探針表）。
  - **UI07：控制項已有（W18b，2026-12-06）**。字體堆疊（`font-family`）與 `white-space`、`overflow-wrap`、`word-break`、`line-break` 用 `keyword` 控制項（`values` 列出可以選的值，`names` 是給學習者看的說明；形狀、白名單與作者限制見〈W18b 關鍵字控制項〉）。字體堆疊以 `style` 檢查的 `match: 'includes'` 量計算後的 `font-family`（例如是否以 `sans-serif` 收尾），斷行以 `box` 量高度或右緣，盒子要窄到任何字體都會換行或超出（〈W18b〉§6 的例子）。`lang` 是 HTML 屬性，**仍然沒有控制項**：一律以範例的 `observe`（兩個版本的頁面）與測驗教。UI07 不能改用 `challenge` 來繞過：UI 的學習者不一定會 CSS（§1.5、§3.5）。
- W18 的作者守則照舊（〈W18 實作紀錄〉§9）：控制項的選擇器要和頁面自己的規則一樣或更具體；選擇器用到的 class、id 要寫在固定 HTML 的屬性裡；顏色只收 `#rrggbb`；同一個選擇器的同一個屬性只能有一個控制項；`observe` 只對起始狀態成立。

**4.5 最小的課程骨架**（UI02 加 †；面板練習與檢查取自在 Chromium 驗證過的 W18 fixture，見 §5）

```ts
// src/content/curriculum/content/UI02.ts
import type { LessonContent } from '../schema';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/** 商品卡：頁面自己的樣式在前，控制項產生的 style.css 在後（驗證器要求這個順序）。 */
const card = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼帆布袋</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; }
    .card { width: 320px; margin: 16px; padding: 16px; background: #ffffff; }
    .title { margin: 0 0 8px; font-size: 16px; font-weight: 400; line-height: 24px; }
    .price { margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .desc { margin: 0; font-size: 14px; line-height: 20px; color: #9e9e9e; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="card">
    <h2 class="title">島嶼帆布袋</h2>
    <p class="price">NT$ 480</p>
    <p class="desc">厚帆布，可以裝下一台筆電。</p>
  </article>
</body>
</html>`;
const titleSize: WebControl = { id: 'title-size', label: '標題的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 40, step: 2 };
const descColor: WebControl = { id: 'desc-color', label: '說明文字的顏色', target: { selector: '.desc', property: 'color' }, input: 'color' };

/** †（CA1）：依課文明說的教學模型排出第一眼的順序。 */
const parts: CaseScenario = { id: 'ui02-parts', title: '商品卡上的三個元素', description: '依本課的教學模型（字級與對比的加權表，是模型不是定律）排出第一眼的順序。',
  cards: [{ id: 'p-desc', text: '說明（14px、深灰）' }, { id: 'p-title', text: '標題（28px）' }, { id: 'p-price', text: '價格（16px）' }] };
const firstLook: CaseExercise = { id: 'ui02-x-first-look', kind: 'order', scenario: 'ui02-parts', title: '第一眼的順序', statement: '依本課的教學模型，排出第一眼看到的順序。',
  hints: ['模型裡字級越大，權重越高。'], explanation: '標題 28px 權重最高，其次是 16px 的價格，14px 的說明最低。',
  items: ['p-desc', 'p-title', 'p-price'], before: [['p-title', 'p-price'], ['p-price', 'p-desc']],
  mistakes: [{ answer: { order: 'p-price,p-title,p-desc' }, rule: 'order.before', why: '價格比標題小，模型的權重比較低。' }] };

export const UI02: LessonContent = {
  lessonId: 'UI02', motivation: '…',
  sections: [
    { id: 'ui02-size', title: '大小與粗細', blocks: [{ type: 'p', text: '…' }, { type: 'example', id: 'ui02-sizes' }] },
    // …其他段落：每個範例（頁面與情境都算，合計至少 3 個）都要在某一段出現
    { id: 'ui02-model', title: '第一眼的順序（教學模型）', blocks: [{ type: 'p', text: '…' }, { type: 'example', id: 'ui02-parts' }] },
  ],
  examples: [], exercises: [],
  quiz: [/* 8 題（至少 4 題），每題至少 3 個選項，解說至少 25 字 */],
  webCode: {
    modes: ['beginner'],   // = UI_SHAPES.UI02.modes
    examples: [designExample({ id: 'ui02-sizes', title: '標題的字級', description: '拉動控制項，看標題的字級怎麼改變卡片的主次。', files: { html: card },
      design: { mode: 'beginner', controls: [titleSize], initial: { 'title-size': 16 } },
      observe: [{ check: 'style', selector: '.title', property: 'font-size', value: '16px', label: '標題一開始是 16px' }] })],
    exercises: [designExercise({ id: 'ui02-x-hierarchy', title: '商品卡的主次與可讀性', statement: '調整控制項：讓標題最先被看到，說明文字清楚可讀。',
      hints: ['標題要比價格大。', '淺灰色的字在白色上不容易讀。'], explanation: '標題 28px 建立主次；說明 #4a5568 在白色上達到 AA。',
      fixed: { html: card },
      design: { mode: 'beginner', controls: [titleSize, descColor], initial: { 'title-size': 16, 'desc-color': '#9e9e9e' } },
      solution: { 'title-size': 28, 'desc-color': '#4a5568' },
      steps: [
        { check: 'rank', category: 'C', selectors: ['.title', '.price', '.desc'], by: 'font-size', label: '標題、價格、說明依字級分出主次' },   // W16
        { check: 'contrast', category: 'A', selector: '.desc', label: '說明文字達到 AA' },                                                     // W15
      ],
      mistakes: [
        { state: { 'title-size': 28 }, why: '說明文字仍是 #9e9e9e，在白色上只有 2.67:1。', fails: '說明文字達到 AA' },
        { state: { 'desc-color': '#4a5568' }, why: '標題和價格一樣是 16px，看不出主次。', fails: '標題、價格、說明依字級分出主次' },
      ] })],
  },
  cases: { scenarios: [parts], exercises: [firstLook] },   // 只在 uiFromBlueprint('UI02', …, true) 時
};
```

- 每個新檢查都寫 `category`（`contrast` 沒有 `min` 是 A；`rank` 是 C 或 B；`grouping` 是 C；`scale`、`align`、`same` 是 B；〈W15／W16 實作紀錄〉§1）；期望值只寫範圍、尺度與相對關係，常見錯誤逐一確認失敗在 `fails` 說的那一項。
- 自我檢查：私人副本裡的暫時測試（`LESSON=UIxx`）跑 `validateContent`、發布閘門與 `tests/curriculum-webcode.test.ts`（Chromium 與傳統捲軸的 Chromium；§6.1 字型差異），† 的部分由 `caseContentProblems` 確認參考答案通過、常見錯誤失敗在宣告的規則。

### 5. 驗證紀錄（2026-12-06，隔離副本）

在任務指定的副本上（不是 Git 工作目錄；沒有 Git 操作、沒有新增或升級套件、沒有啟動伺服器）。紀錄檔在 scratchpad 的 `ui3/tools/`。

| 項目 | 結果 |
|---|---|
| `tests/ui-capability.test.ts`（新） | 16 項（另有共用的終端機課預先驗證 70 項）：預備島嶼與前綴、不在 `ISLAND_IDS`、單元是空的；沒有新能力，已建與未建的階段（W6、W17、CA4）；`visual-hierarchy` 綁 web-code（DB16、LNX03 宣告它被拒絕，WEB05 可以），仍是規劃中的活動；配對：web-code ＋ case-analysis 以 `dom-explorer`、`visual-hierarchy`、`case-analysis`、`requirements-board` 都接受，加 visualization 以 `challenge-stages` 接受；沒有 web-code 時 case-analysis 課不能用 web-code 的活動，有 web-code 時其他活動被拒絕；仍拒絕的組合逐一斷言（sql、program-code、python-code、terminal、llm-explorer、devops-explorer 與其他 9 種）；以 `uiFromBlueprint('UI01', …, true)` 建的配對課（W18 面板練習、W15 與 W16 檢查、兩個個案練習）通過 `validateContent` 與發布閘門，`validateCurriculum` 只以「預備中」拒絕它，能力與內容雙向綁定；`UI_SHAPES` 逐列斷言、只用已建的階段、模式依藍圖難度、標題與先修取自藍圖、† 只在 UI01–UI03；UI08–UI15 沒有列；W17、CA4（主要與 † 兩種情況）、W6、未登錄的活動與未知階段各自拋出；其他島的課被拒絕、其他建構函式拒絕 UI 課；15 堂都是沒有頁面的大綱、島嶼在世界上仍是規劃中；沒有任何課是配對的或用 `visual-hierarchy`，case-analysis 課仍是 SA01–SA05 與 MIS01–MIS03，`validateCurriculum(curriculum)` 是 `[]` |
| 突變檢查 | 暫時把 `CASE_COMPANIONS` 改回沒有 web-code：`tests/ui-capability.test.ts` 有 4 項失敗（接受配對、活動規則、仍拒絕的組合的訊息、配對課的驗證）；改回後通過 |
| `tests/paired-lesson-dom.test.tsx`（新，jsdom） | 6 項：配對課的頁面與情境兩種範例出現在段落放的位置；標題依序是段落、觀念測驗、「設計練習」、「個案分析練習」，目錄同序；網頁練習在前、個案練習在後各有自己的說明；沒有 `modes` 時是「網頁練習」；只有一邊有練習時照舊一段「練習」；case-analysis 課（SA03 fixture）與 web-code 課（WEB02）仍只有一段「練習」、說明不變 |
| 撰寫者骨架（§4.5，暫時測試，跑完刪除） | 3 項：骨架的 `webCode` 通過 `webContentProblems`、† 的 `cases` 通過 `caseContentProblems`；補上段落與測驗後以 `uiFromBlueprint('UI02', …, true)` 通過 `validateContent` 與發布閘門；Chromium 裡 `webBehaviourProblems` 是空的（範例成立、解答通過、起始內容不通過、兩個錯誤各在 `fails` 說的那一項不通過、控制項的選擇器找得到元素），起始內容的訊息是「【設計指引】…16px…」與「【標準】`.desc` 的文字 #9e9e9e 在背景 #ffffff…」。紀錄：`vitest-skeleton.log` |
| 既有測試的修改 | `PREPARED_ISLAND_IDS` 的 5 處（devops、kube、llm、sa、mis）與 `sa-capability` 的 2 個配對訊息；修改前以 14 個相關檔案確認只有這 6 項失敗，以 `ui-design` 當範例的測試都沒有失敗 |
| 完整 Vitest（JDK 在 PATH） | 185 個測試檔全部通過：5,739 項通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`），0 失敗（W18 之後是 183 檔、5,656 項；多的 2 檔、92 項都是本批的新測試）。紀錄：`vitest-full.log` |
| 路由快照 | `tests/route-contract.test.ts` 未修改且通過；`tests/__snapshots__/` 兩個檔案的 sha256 與修改時間都和開工前相同（沒有新增頁面） |
| `tsc --noEmit` | 0 個錯誤 |
| ESLint（整個副本） | 0 個錯誤；12 個警告與 W15／W16、W18 時相同，都在這次沒有改的檔案；改動與新增的檔案 0 個警告 |
| `curriculum-queue.ts --check`、`course-progress.ts --check` | 修改前都是最新；`island-capabilities.json` 改為 `prepared` 後重新產生，兩個 `--check` 都通過。佇列的「下一批」由沒有可撰寫的島變成 UI 設計島 UI01–UI05（解鎖其他島 0 堂）；能力缺口第一仍是機器學習島（ML） |
| 沒有執行 | `next build`、E2E、真機：沒有新增頁面，既有的課沒有一堂是配對的，所以使用者看得到的頁面都沒有改（`DatabaseLessonBody` 是伺服器元件，配對的分段只在配對的課出現）。第一堂配對的課（UI-1 的 UI01–UI03 加 †）發布時跑 E2E，並確認 §2.3 的兩個 spec |

## UI-1 紀錄（2026-12-06）

UI-1 只做整合：島嶼移入 `ISLAND_IDS`（`generative-ai` 之後、`web-foundations` 之前，世界的區域順序 cs、ai、design、web、sys；`PREPARED_ISLAND_IDS` 改回 `[]`，五個測試的斷言跟著改回）、`lessons.ts` 的 `uiDesign`（`uiFromBlueprint`，UI01 45 分、UI02–UI04 各 50 分，UI01–UI03 `withOptional`）、`index.ts` 登錄 UI01–UI04、兩個單元（介面的判準與視覺層級 UI01–UI02、分組與間距 UI03–UI04）。**引擎、控制項、檢查與四份課程檔都沒有修改**。

- 以 `ui-design` 當「規劃中」範例的測試（`world-config`、`island-registry`、`sa-capability`、`network-capability`）改用 `ux-research`；設計區域從規劃中變成部分開放（`regionStatus('design')`、區域總覽、首頁與 `/curriculum` 的區域入口），學習路線 H（產品設計）0 → 4／56；`visual-hierarchy` 由 UI02、UI03 實作。
- E2E：`e2e/webcode-lessons.spec.ts` 依資料走過每個入門面板練習（只用鍵盤：十六進位欄、滑桿的方向鍵、選單的鍵入選取；起始不通過、解答通過且焦點留在「檢查」；產生的 CSS 等於 `designCss` 算出的、每條宣告在自己的規則裡；收合再展開；重設回到起始的控制項與 CSS；入門練習沒有可以編輯 CSS 的欄位），另有 375px 的上下排列、UI02 的預覽寬度、深色主題的對比、進度完成與載入檢查（面板與設計檢查的 chunk 只在 UI 課程頁載入）；`e2e/case-analysis.spec.ts` 在 `#case-exercises` 找配對課的個案練習，並確認「設計練習」與「個案分析練習」兩段的順序。
- `island-capabilities.json` 的 `ui-design` 改為 `missing`：UI05、UI06 可以用已建的部分撰寫，但 UI-2 的 UI07 要先擴充 W18 的關鍵字控制項（§4.4），佇列一次取五堂，不能把 UI05–UI09 當成可以直接撰寫的一批；UI08 起等 CA4、W17。

## W18b 關鍵字控制項（2026-12-06）

本節記錄 W18b：為 UI07（中文與多語排版）在 W18 的設計控制面板加上第六種控制項 `keyword`（〈UI-0c 實作紀錄〉§4.4 的缺口）。依據是產品負責人的規則：設計狀態是唯一的來源（CSS 一律由 `designCss` 從狀態算出，不另存 CSS、不由 CSS 反推、重設回到起始狀態）、只做目前課程需要的（只有下面五個屬性，加上每種控制項本來就能設的自訂屬性）、既有的課行為不變、沒有用面板的頁面不載入它的程式。**只有引擎與測試 fixture**：沒有寫 UI07、沒有改 `UI_SHAPES`、`island-capabilities.json` 只改 `ui-design` 的 note（`status` 留給負責人決定），E2E 規格沒有改。

### 1. 形狀與最小例子

```ts
// src/lib/webcode/lesson.ts 的 WebControl 聯集多一種
| { input: 'keyword'; values: readonly string[]; names?: readonly string[] }
```

- `values`：學習者可以選的 CSS 值，2–12 個、不重複的字串，**逐字**寫進 CSS（`cssValue` 只寫出清單裡、逐字相同的值）。`names`：可以不寫；寫了就和 `values` 一樣長、每個 1–40 字，顯示在選項裡值的後面（`anywhere（任何位置都可以斷行）`），參考解答也這樣寫。
- `CONTROL_PROPERTIES.keyword = ['font-family', 'white-space', 'overflow-wrap', 'word-break', 'line-break']`；其他種類都不能設這五個屬性，`keyword` 也不能設其他屬性（自訂屬性除外）。
- 形狀沿用任務給的平行陣列，沒有改成 `options: { value, name }[]`：和 `scale`／`weight` 同樣叫 `values`，面板的 `<select>`、`rangeText`、`constraintText`、E2E 的 `controlFields`／`setControl`（以鍵入選取）都不必分支；兩個陣列長度不一致由驗證器報出，所以物件陣列沒有明顯的好處。

```ts
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
const CJK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei"';
const font: WebControl = { id: 'desc-font', label: '說明文字的字體', target: { selector: '.desc', property: 'font-family' }, input: 'keyword',
  values: [CJK, `${CJK}, sans-serif`, `${CJK}, serif`, 'sans-serif'],
  names: ['只有中文字體，沒有通用字族', '中文黑體，最後是無襯線字族', '中文黑體，最後是襯線字族', '只有通用字族'] };
const space: WebControl = { id: 'price-space', label: '價格的換行', target: { selector: '.price', property: 'white-space' }, input: 'keyword', values: ['normal', 'nowrap'], names: ['在空白處換行', '不換行'] };
const wrap: WebControl = { id: 'url-wrap', label: '長網址的斷行', target: { selector: '.url', property: 'overflow-wrap' }, input: 'keyword',
  values: ['normal', 'break-word', 'anywhere'], names: ['只在允許斷行的地方', '放不下時才在任何位置', '任何位置都可以斷行'] };
// 中階：控制項加上 CSS 的註解（完整的練習在 tests/support/webcode-design-fixture.ts 的 fontExercise、breakExercise）
designExercise({ /* id、title、statement、hints、explanation、fixed: { html } … */
  design: { mode: 'intermediate', controls: [space, wrap], initial: { 'price-space': 'normal', 'url-wrap': 'normal' } },
  solution: { 'price-space': 'nowrap', 'url-wrap': 'anywhere' },
  steps: [
    { check: 'box', selector: '.price', measure: 'height', value: 30, op: 'max', label: '價格保持在一行' },
    { check: 'box', selector: '.url a', measure: 'right', from: '.col', value: 200, op: 'max', label: '網址不超出欄寬' },
  ],
  mistakes: [{ state: { 'price-space': 'nowrap' }, why: '…', fails: '網址不超出欄寬' }, { state: { 'url-wrap': 'anywhere' }, why: '…', fails: '價格保持在一行' }] });
```

解答狀態產生的 `style.css`：

```css
.price {
  /* 價格的換行 */
  white-space: nowrap;
}

.url {
  /* 長網址的斷行 */
  overflow-wrap: anywhere;
}
```

### 2. 白名單與安全文法（`src/lib/webcode/controls.ts`）

**四個斷行屬性**（`KEYWORD_VALUES`）：以 CSS Text Module Level 3（W3C Candidate Recommendation Draft，2026-08-14）各屬性的 Value 行核對；CSS Text 4（Editor's Draft 2026-11-17）把 `white-space` 改成簡寫，原本的六個值仍是它的值。表中每個值在 headless Chromium 156.0.8078.4 的 `CSS.supports(屬性, 值)` 都是 true（Chromium 測試斷言）。

| 屬性 | 可以列的值 | 刻意不收 |
|---|---|---|
| `white-space` | `normal`、`nowrap`、`pre`、`pre-wrap`、`pre-line`、`break-spaces` | CSS Text 4 簡寫的長屬性值（`wrap`、`collapse`、`preserve nowrap`…；Chromium 156 已支援）：UI07 用不到，教的是經典的六個 |
| `overflow-wrap` | `normal`、`break-word`、`anywhere` | — |
| `word-break` | `normal`、`break-all`、`keep-all` | `break-word`（CSS Text 3 標為 deprecated，等於 `overflow-wrap: anywhere`）；CSS Text 4 的 `auto-phrase`（日文的片語斷行；Chromium 156 支援）、`manual`（Chromium 156 不支援） |
| `line-break` | `auto`、`loose`、`normal`、`strict`、`anywhere` | — |

**`font-family`**（`fontStack`）：以逗號分開的字族，每一個是
- 雙引號括起的名稱，裡面沒有引號、反斜線、控制字元（`"Noto Sans TC"`）；或
- 不加引號的名稱：一個或多個以空白分開的詞，每個詞由字母（任何文字，含中文）、數字、`-` 組成，不以數字（或 `-` 加數字）開頭（`Noto Sans TC`、`微軟正黑體`、`-apple-system`）；通用字族（`sans-serif`、`serif`、`system-ui`、`ui-sans-serif`…）是這一類；
- 不加引號的詞不能是 CSS 全域關鍵字或 `default`（`inherit`、`initial`、`unset`、`revert`、`revert-layer`、`default`：含有它們的堆疊不是合法的 `font-family`）；
- 整個值 1–200 字、前後沒有空白，任何地方都沒有 `;`、`{`、`}`、`<`、`>`、`/*`、`*/`、控制字元（含換行）。單引號、跳脫字元、名稱裡的逗號都不收（比 CSS 嚴格，但不會跳出宣告）。

**自訂屬性**（`{ variable: '--x' }`）：值是合法的字體堆疊，或一個關鍵字（`a–z` 與 `-`，以字母開頭，例如 `system-ui`、`inherit`）；`1px`、`red; }` 之類都不收（長度用 `length`／`scale`）。

**兩道防線**：驗證器（`keywordAllowed`）要求每個列出的值合乎目標屬性的規則；`cssValue` 另外只寫出「清單裡、而且形狀是字體堆疊（上面的字元規則，不含全域關鍵字的檢查）」的值，所以就算課程繞過驗證器列了 `x; } body { display: none`，它也不會寫進 CSS（Node 測試斷言）。每個合法的白名單關鍵字、字體堆疊與 token 關鍵字都合乎這個形狀，兩者不會互相矛盾。

### 3. 介面與參考解答

- 面板：和 `scale`／`weight` 同一個 `ChoiceField`，有 `<label>` 的原生 `<select>`；選項文字是值，有名稱時加全形括號的名稱；選擇時把選項的值（字串）原樣交給狀態。沒有其他介面改動：44px 高、觸控裝置 16px 字、窄螢幕縮到欄寬，都沿用 `webcode-controls.module.css` 的 `.field select`。
- 鍵盤：原生 select 的鍵入選取（type-to-select）。在真的 Chromium 裡確認（暫時路由，§8）：聚焦「長網址的斷行」鍵入 `an` 選到 `anywhere`、Shift+Tab 到「價格的換行」鍵入 `now` 選到 `nowrap`、字體選單鍵入 `s` 選到 `sans-serif`；產生的 CSS 跟著變，預覽是同一個框架（沒有重新載入），框架裡 `.url` 的 `overflow-wrap` 變成 `anywhere`、`.price` 高 40px → 20px；重設回到 `normal`、`normal`。
- 參考解答（`webcode-design-solution.tsx`，伺服器元件）：每個控制項的值經 `formatValue`，關鍵字有名稱時寫出名稱，並寫出和起始值的差別（「說明文字的字體："Noto Sans TC", …, sans-serif（中文黑體，最後是無襯線字族）（一開始是 "Noto Sans TC", "PingFang TC", "Microsoft JhengHei"（只有中文字體，沒有通用字族））」）。程式碼沒有改，只更新了說明的註解。
- 中階的註解照舊是控制項的名稱（`/* 價格的換行 */`）；值不會進註解。

### 4. 驗證器的規則（`designContentProblems` 的 `controlProblems` → `keywordProblems`，訊息由 `validateContent` 加上課程編號）

| 規則 | 訊息（`at` 是「exercise 某練習: control 某控制項」） |
|---|---|
| 值：2–12 個不重複的字串 | `{at}: a keyword control offers 2–12 different values (CSS text, as strings)` |
| 名稱：可省略；有就和值一樣多、每個 1–40 字（不能只有空白） | `{at}: a keyword control's names are one for each value, 1–40 characters each` |
| 斷行屬性的值在白名單裡 | `{at}: the value "wrap" is not one of the white-space keywords a control offers (normal, nowrap, pre, pre-wrap, pre-line, break-spaces)` |
| `font-family` 的值是安全的字體堆疊 | `{at}: the value "red; } body {" is not a font stack: families separated by commas, each a "quoted name" (…) …; at most 200 characters` |
| 自訂屬性的值 | `{at}: the value "1px" is not a font stack or a single keyword (a–z and -) for a custom property` |
| 目標屬性是 `keyword` 能設的（既有的通用規則） | `{at} sets display, which a keyword control does not set (it sets font-family, white-space, overflow-wrap, word-break, line-break; or a custom property)` |
| 起始、解答、錯誤的狀態值在 `values` 裡（既有的 `stateProblems`，選項以 `\|` 分開，因為字體堆疊本身有逗號） | `exercise …: the initial state: font is "monospace", outside its constraints (one of "Noto Sans TC", "PingFang TC", sans-serif \| serif)` |

控制項種類的訊息跟著多一種：`… is a color, length, number, scale, weight, keyword control`。

### 5. 做了什麼（檔案）

| 檔案 | 內容 |
|---|---|
| `src/lib/webcode/lesson.ts` | `WebControl` 聯集加 `{ input: 'keyword'; values: readonly string[]; names?: readonly string[] }`；`WebDesignValue` 與 `WebControl` 的說明（只有型別與註解，課程頁的輸出不變） |
| `src/lib/webcode/controls.ts` | `CONTROL_PROPERTIES.keyword`；`KEYWORD_VALUES`（四個白名單）；字體堆疊的形狀（`FAMILY`、`stackShape`）、`fontStack`、`keywordAllowed`；`cssValue`、`formatValue`（名稱）、`rangeText`（「可以選的值：…」）、`constraintText`（`one of a \| b`）的 `keyword`；驗證器 `keywordProblems`。頂層仍然只有宣告（字面值、正規表示式、函式），沒有呼叫或展開 |
| `src/components/curriculum/webcode-controls.tsx` | `ChoiceField` 也畫 `keyword`：選項文字用 `formatValue`，選擇時關鍵字保持字串（尺度與字重照舊轉成數字） |
| `src/components/curriculum/webcode-design-solution.tsx` | 只有註解（關鍵字的值與名稱經既有的 `formatValue` 顯示） |
| `tests/support/webcode-design-fixture.ts` | `keywordPage`、`fontControl`、`priceSpace`、`urlWrap`、`fontExercise`（入門，字體堆疊）、`breakExercise`（中階，價格與網址的斷行）、`fontExample`、`keywordLesson`（`modes: ['beginner', 'intermediate']`）；既有的四份 fixture 課程沒有改 |
| `tests/webcode-controls.test.ts` | 新增 7 項（`keyword controls (W18b, for UI07)`）；既有兩個斷言跟著多一種：`Object.keys(CONTROL_PROPERTIES)` 加 `keyword`、種類的訊息加 `keyword`（同樣嚴格） |
| `tests/webcode-controls-dom.test.tsx` | 新增 2 項（`keyword controls (W18b)`） |
| `tests/webcode-runner.test.ts` | W18 區塊新增 1 項 |
| `docs/curriculum/data/island-capabilities.json`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` | `ui-design` 的 note 改為 UI07 的控制項已建（`status` 不變）；以 `scripts/curriculum-queue.ts` 重新產生（只有那一列的 note 改變），兩個 `--check` 都通過 |

### 6. 給 UI07 撰寫者：例子與限制

- **字體堆疊用 `style` 的 `match: 'includes'` 檢查**：比的是計算後的值（空白收成一個、不分大小寫）。Chromium 156 把 `"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif` 原樣傳回（名稱保留雙引號，通用字族沒有引號）；檢查的失敗訊息把它轉成小寫：「`.desc` 的 font-family 計算後是 "noto sans tc", "pingfang tc", "microsoft jhenghei"。」。`includes` 是子字串：`sans-serif` 不會因為 `"Noto Sans TC"` 而成立；但寫成 `"sans-serif"`（加了引號）時會成立，雖然那是一個叫 sans-serif 的字體名稱、不是通用字族，所以別把加引號的通用字族列成選項。這類檢查與機器上有沒有那些字體無關。
- **斷行要「構造上」成立，不靠字體**：fixture 的價格盒寬 `3em`、行高 20px，文字 `NT$ 12,800`（10 個字元、只有一個空白）放不進去：`normal` 一定在空白處斷成兩行（40px），`nowrap` 一行（20px），檢查寫「高度最多 30px」。網址的最後一段（`?ref=` 加 48 個英數字）沒有斷行機會，比 200px 的欄寬寬得多：`normal` 的右緣在 444–510px（serif、monospace、sans-serif 三種字體，Chromium 測試逐一確認結果相同），`anywhere` 在欄內。`box` 量行內的 `<a>` 時是它所有行片段的外框，所以右緣反映文字有沒有超出。
- `overflow-wrap: break-word` 在這種寬度固定的區塊裡和 `anywhere` 的結果一樣（都通過）；兩者只差在 min-content（彈性盒、格線、表格的欄寬會不會跟著縮）。要以檢查區分它們，頁面要讓容器依內容決定寬度。
- `word-break: keep-all`、`line-break` 的差別取決於文字（中日韓標點、小假名）與字體的換行規則，這一批沒有以檢查量過它們的效果，只確認 CSS 寫得出來、Chromium 接受；UI07 要檢查它們之前先在 Chromium 與傳統捲軸的 Chromium 各跑一次（同 §4.5 的自我檢查）。
- 值是**逐字**的：CSS 關鍵字不分大小寫，但控制項只寫出、狀態也只接受清單裡完全相同的字串（`Normal` 不是 `normal`）。
- `lang` 仍然沒有控制項（HTML 屬性）：以範例的 `observe` 與測驗教。
- W18 的其他守則照舊（〈W18 實作紀錄〉§9）。

### 7. 載入（production build 的初始 JavaScript，與動工前同一份副本的 build 比）

先以未修改的副本 build 一次存下數字，最後的原始碼再 build 一次比較（工具沿用 W18 的 `measure-js.mjs`、`compare-js.mjs`，加上找面板 chunk 的 `panel-chunk.mjs`）。

| 頁面 | 結果 |
|---|---|
| `/`、`/curriculum`、`/world`、`/regions/design`、`/islands`、`/learn`、`/learn/color-contrast`、`/trials` | **+0**：每個初始 script 的名稱、大小與 sha256 都相同（`/` 12 個 698,638 bytes、`/curriculum` 11 個 661,848 bytes） |
| 課程頁（F01、WEB01、FE02、RWD01、FE10、UI01、UI02，同一個路由） | script 數量不變（15），raw +0、gzip +0、brotli −4。唯一的差別是一個 11,892 bytes 的 chunk 改名（`025mbjhapldvy.js` → `2psitt6ipi-um.js`）：它記著延遲載入的面板 chunk 的檔名，面板 chunk 改名它就跟著改；把新檔名換回舊檔名後，sha256 與動工前相同（`9d728c92ec59a670`）。課程頁仍然沒有驗證器的程式（`lesson.ts` 對 `controls.ts` 的匯入照舊被丟掉） |
| 面板的延遲 chunk | `04fpmr0c3pz6p.js` 15,799 bytes（gzip 6,329、brotli 5,418）→ `0je3rdiwbe_9l.js` 16,370 bytes（gzip 6,564、brotli 5,603），**+571**（gzip +235、brotli +185）：`ChoiceField` 的字串分支，以及面板執行時要用的 `keyword` 分支（`cssValue` 與字體堆疊的形狀檢查、`formatValue` 的名稱、`rangeText`、`constraintText`）。驗證器（`keywordProblems`、`KEYWORD_VALUES`、`keywordAllowed`、說明字體堆疊的訊息）沒有進這個 chunk（`break-spaces`、`keep-all`、`a font stack`、`keyword control offers` 都找不到）。CSS `0vsv869gissk4.css` 4,014 bytes 不變。只有 UI01–UI04 的課程頁預先載入它（`what-is-ui-design`、`visual-hierarchy`、`gestalt-and-grouping`、`spacing-and-rhythm`），E2E 的載入檢查也通過 |

### 8. 驗證紀錄（2026-12-06，隔離副本）

| 項目 | 結果 |
|---|---|
| Node（`tests/webcode-controls.test.ts`） | 24 項全部通過；新增 7 項（`keyword controls (W18b, for UI07)`）：只設五個屬性（`KEYWORD_VALUES`、和其他種類沒有重疊、`display` 與 `scale` 設 `font-family` 都被拒）；`designCss` 的輸出（帶引號的字體堆疊、四個斷行屬性的每個值、`:root` 的 token、中階的註解）；只寫出清單裡逐字相同的值，課程繞過驗證器列出的危險值也不寫；`formatValue` 的名稱、`rangeText`、狀態的限制訊息；拒絕不安全的值（`red; } body {`、`"a\"b"`、`/* x */`、`"Noto <Sans>"`、單引號、換行、`2px Arial`、`inherit`、結尾的逗號、201 字；`white-space: wrap`、`Normal`、`!important`；`word-break: break-word`；`overflow-wrap: break-all`；`line-break: keep-all`；token 的 `red; }`、`1px`、`Serif!`）與接受的堆疊；值 2–12 個不重複的字串、名稱一對一且 1–40 字；fixture 課程通過驗證，起始、解答與錯誤的 CSS。既有兩個斷言跟著多一種（`Object.keys(CONTROL_PROPERTIES)`、種類的訊息），沒有放寬 |
| DOM（`tests/webcode-controls-dom.test.tsx`） | 15 項全部通過；新增 2 項（`keyword controls (W18b)`）：斷行練習的兩個選單有名稱、可聚焦、選項文字帶名稱，改變時產生的 CSS 跟著變、每次只送一次 CSS 給同一個預覽框架，兩個都改成解答就是解答的 CSS，重設回到 `normal`／`normal` 並重新載入框架；字體練習的選項文字、檢查送出解答的 CSS、參考解答寫出值、名稱與起始值 |
| Chromium（`tests/webcode-runner.test.ts`「a design control panel (UI-0: W18)」） | 5 項全部通過；新增 1 項：fixture 課程的 `webBehaviourProblems` 是空的；白名單的 17 個值 `CSS.supports` 都是 true；字體堆疊的 `style` 檢查（`includes`）在解答通過、起始與錯誤狀態不通過，訊息是計算後的小寫值；Chromium 回傳的 `font-family` 是 `"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`；body 換成 `sans-serif`、`serif`、`monospace` 各跑一次：`normal`／`normal` 兩項都不通過（價格 40px；網址右緣 509.83／444.39／499.28px），解答兩項都通過，只改一個時只有另一項不通過，`break-word` 也通過 |
| 受影響的測試檔一起重跑 | `webcode-controls`、`webcode-controls-dom`、`webcode-runner`、`webcode-capability`（既有的斷言「已發布的 web-code 課只有 UI 課用 `design`」照舊成立，沒有加課數的斷言）、`paired-lesson-dom`：5 檔 271 項全部通過 |
| 完整測試（JDK 在 PATH） | 188 個測試檔、5891 項。最後的原始碼跑一次：5859 通過、23 失敗、9 略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`）。23 項失敗中 20 項是 5 秒逾時（`each terminal lesson, validated on its own first` 的 CICD13、KUB09–KUB12、KUB15，在 `model-capability`、`python-capability`、`sa-capability`、`terminal-capability`、`ui-capability`；`python-capability` 的兩個 AIF06 決定性測試）：跑的時候機器的負載約 20–23（其他工作的瀏覽器與伺服器），這 5 檔用 `-t` 單獨重跑那幾課，36 項全部通過。另外 3 項與 W18b 無關、沒有修改：這份副本既有的課程內容和 UI 測試不一致（`model-capability`「registers model-diagram with uml-designer only」：`LESSON_ACTIVITIES` 最後一個是 `visual-hierarchy`；`ui-capability`「keeps every other pair rejected」：`case-analysis` 的配對訊息多了 `model-diagram`；「changes no other lesson」：`case-analysis` 課多了 SA06），在 W18b 改動進行中跑的第一次完整測試就有（5879 通過、3 失敗、9 略過） |
| tsc／ESLint | tsc 0 個錯誤；ESLint 全專案 0 個錯誤、12 個警告，與動工前相同，都在這次沒有改的檔案（量測工具的資料夾 `.w18b/` 不算，它不屬於專案） |
| production build | 成功；初始 JavaScript 見 §7 |
| E2E（`e2e/webcode-lessons.spec.ts -g "UI0\|只在用到它們的課程頁載入"`，副本自己的 build，埠 3131） | 18 項全部通過（桌面與手機各 9）：UI01–UI04 每個入門面板練習、375px 的上下排列、UI02 的預覽寬度、進度、面板與設計檢查只在 UI 課程頁載入、深色主題的對比。規格沒有改（還沒有課使用 `keyword`） |
| 畫面（暫時的頁面，用完刪除） | 加了一個只放 fixture 關鍵字課程的暫時路由，`next start`（埠 3131）後以 Playwright 的 Chromium 在桌面（1440px）與 iPhone 13 各操作一次：選項文字帶名稱；鍵入選取（`an` → `anywhere`、`now` → `nowrap`、`s` → `sans-serif`）；產生的 CSS 與框架裡的計算值跟著變、同一個框架（`.price` 40px → 20px）；三個選單都高 44px，觸控裝置 16px、桌面 13px；沒有水平捲動；重設回到起始值；主控台沒有錯誤。之後刪除路由、以埠號停止伺服器，最後的 build 在刪除之後 |
| `--check` | `scripts/curriculum-queue.ts --check`、`scripts/course-progress.ts --check` 都通過 |
| 沒有執行 | 真機；`word-break`、`line-break` 的效果沒有以檢查量過（§6） |

## UI-2a 紀錄（2026-12-06）

UI-2a 只做整合（批次 68）：`lessons.ts` 的 `uiDesign` 加上 UI05（55 分）與 UI06（50 分）兩列（`uiFromBlueprint`，都沒有 `withOptional`），`UI_SHAPES.UI06` 加上 W7（行長的範例與練習用視窗、預覽寬度與 `resize`，同 UI02、UI05），`index.ts` 登錄 UI05–UI06，第三個單元「格線與字體排印」（UI05–UI06，UI07 在 UI-2b 加入）。**引擎、控制項、檢查（`src/lib/webcode/`）與兩份課程檔都沒有修改**。

- UI05 是第一堂宣告中階模式（`['beginner', 'intermediate']`）的課：「同一份書單，三種寬度」頁面與「分類方格在三種寬度落在欄線上」練習是中階面板，仍只用控制項作答、沒有可以編輯 CSS 的欄位，產生的 CSS 每條宣告上面以註解寫出它來自的控制項。UI06 只宣告入門模式。進階與挑戰模式仍沒有任何課使用。
- 已發布 289 → 291；設計區域與學習路線 H（產品設計）4 → 6／56（H 是唯一經過 UI05、UI06 的路線）；`/learn/css-grid-playground` 依藍圖的 `grid-playground` 列出 UI05，現在是已發布的連結（`tests/labs.test.ts`、`e2e/navigation.spec.ts` 跟著改為 3 個連結）；路由快照兩份各多兩個 slug（`layout-grids-and-alignment`、`typography-basics`）。
- E2E：`e2e/webcode-lessons.spec.ts` 的練習迴圈改為也以鍵盤走過中階面板（同一個 `panelExercise`：起始不通過、解答通過、焦點留在「檢查」；產生的 CSS 等於 `designCss` 依面板模式算出的、連註解都相同；每條宣告的上一行是它的控制項標籤的註解、註解數等於控制項數，入門面板沒有註解；收合、重設；沒有可以編輯 CSS 的欄位），進階面板仍標成「not driven」。新增 UI05「分類方格」練習的預覽寬度測試（只用鍵盤切換 360、768、1280px，框架的寬度與頁面的兩個媒體查詢跟著變，頁面不水平捲動）；375px 的上下排列測試涵蓋 UI01–UI06。
- 突變檢查：暫時讓 `panelExercise` 在中階模式略過「寬版：一列幾格」控制項，UI05 的練習測試在桌機與手機都失敗於「ui05-x-tiles solution」（看不到「全部通過。」）；還原後通過（與還原前的備份逐位元相同）。
- 下一步：依編號順序發布。UI07 等 W18b 的關鍵字控制項，UI10 等 CA4，UI12 等 W17；UI08、UI09 與 UI11 可以先撰寫（UI11 要等 W18b），但排在 UI07 之後，所以 `island-capabilities.json` 的 `ui-design` 維持 `missing`（佇列的「下一批」仍是沒有可撰寫的島）。

## W17 強制狀態（2026-12-06）

本節記錄 W17：讓檢查與預覽看得到元素的滑過（`:hover`）、鍵盤焦點（`:focus-visible`）與按下（`:active`）狀態，給 UI12（元件狀態）用。依據是產品負責人的規則：只做 `state` 步驟與預覽的狀態切換器（§3.4）；步驟沒有 `state` 的頁面走完全相同的程式路徑（不改寫樣式表、不加屬性）；沒有用到新程式的頁面不載入它；`/` 與 `/curriculum` 的初始 JavaScript 不能增加，沒有 `state` 的網頁課程頁盡量少增加（下面量過）；切換器是 `role="radiogroup"` 的原生選項按鈕（方向鍵）、繁體中文標籤、手機上至少 44px 高、觸控裝置 16px 字、支援深色主題。**只有引擎與測試 fixture**：沒有寫 UI12、沒有改 `UI_SHAPES`（UI08 起還沒有列；W17 加進 `WEB_STAGES_BUILT` 之後，UI-4 加上的 UI12 列寫 W17 不再被擋）、`island-capabilities.json` 只改 `ui-design` 的 note（`status` 留給負責人決定）。與 §3.4 不同的地方以本節為準，最大的一處是**改寫在原處放寬選擇器，不插入複本**（§2）。

### 1. 形狀與最小例子

```ts
// src/lib/webcode/lesson.ts
type WebForcedState = 'hover' | 'focus-visible' | 'active';
// WebAction 聯集多一種：強制（on 省略或 true）或取消（on: false）一個元素的狀態
| { do: 'state'; selector: string; state: WebForcedState; on?: boolean }
// 範例與練習可以列出預覽上方的狀態切換器要控制的元素（1–4 個）
interface WebStateTarget { selector: string; label: string }
WebExample.states?: WebStateTarget[];   WebExercise.states?: WebStateTarget[];
```

最小例子（`tests/support/webcode-design-fixture.ts` 的 `buttonStatesExercise`，挑戰模式，學習者在 `style.css` 寫三種狀態；頁面自己的樣式在前、`<link href="style.css">` 在後）：

```ts
{
  id: 'button-states', title: '按鈕的狀態',
  fixed: { html: statePage },            // 四個同樣式的 .btn（#rest #hover #press #focus）與三個欄位
  starter: { css: '.btn:hover {\n  background: #1e5bb8;\n}\n.btn:active {\n  background: #1e5bb8;\n}' },
  solution: { css: '.btn:hover { background: #174a96; } .btn:active { background: #0f3570; transform: translateY(1px); } .btn:focus-visible { outline: 3px solid #174a96; }' },
  steps: [
    { do: 'state', selector: '#hover', state: 'hover' },
    { do: 'state', selector: '#press', state: 'active' },
    { check: 'distinct', category: 'B', selectors: ['#rest', '#hover', '#press'], label: '預設、滑過、按下三種狀態看得出差別' },
    { do: 'state', selector: '#focus', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#focus', properties: ['outline-width'], min: 2, label: '鍵盤焦點的外框至少 2px' },
    { check: 'contrast', category: 'A', selector: '#focus', part: 'outline', label: '焦點外框與相鄰的背景至少 3:1' },
  ],
  states: [{ selector: '#rest', label: '送出按鈕' }],
  design: { mode: 'challenge' },
}
```

檢查清單把動作寫成「強制 `#hover` 進入滑過（:hover）狀態」，取消時「取消 `#hover` 強制的滑過（:hover）狀態」；元素不存在時，後面的檢查說「無法強制 `#nope` 進入滑過（:hover）狀態：頁面上找不到這個元素。」（同既有的動作）。fixture 另有一個範例（`stateExample`：強制、檢查、`on: false` 取消、再檢查回到預設，切換器控制按鈕與唯讀欄位）與一個入門面板練習（`focusPanelExercise`：控制項設 `.btn:focus-visible` 的 `outline-width` 與 `outline-color`，檢查先強制鍵盤焦點）。

### 2. 改寫與強制的規則（`src/lib/webcode/states-frame.ts`）

- **何時**：第一次執行 `state` 時，harness 走過文件的每個樣式表（頁面的 `<style>` 與 `style.css`，`webDocument` 把它寫進文件），遞迴進入 `@media`、`@supports`、`@layer`、`@container` 與巢狀規則；每個樣式表只改寫一次（`WeakSet` 記著），之後的每個 `state` 步驟也會改寫這段期間新加的樣式表。
- **怎麼改**：選擇器裡的每個 `:hover`、`:focus-visible`、`:focus`、`:active`（不分大小寫）在原處換成 `:is(:hover, [data-li-state~="hover"])`（以此類推），經由 `rule.selectorText`。`:is()` 的特異性是它最特異的引數，兩個引數都是 (0,1,0)，所以規則的特異性與在疊層裡的位置都不變，真的狀態也照樣成立；規則的數量不變。**與 §3.4 不同**：§3.4 原本設計在規則後面插入一份把虛擬類別換成屬性的複本，實作改為原處放寬，因為複本會讓否定出錯：`.a:not(:hover)` 的原規則對強制滑過的元素仍然成立，原處放寬後 `:not(:is(:hover, [data-li-state~="hover"]))` 就不成立，和真的滑過一樣；而且不必在每條規則後插入新規則（`insertRule` 會改變規則的索引）。
- **改寫的邊界**（`tests/webcode-states.test.ts` 逐一列出）：`:is()`、`:not()`、`:has()` 的引數裡的也放寬；選擇器清單只改有虛擬類別的那幾項；巢狀規則的 `&` 照 CSSOM 給的樣子改；虛擬元素前的狀態放寬（`.q:hover::before`），虛擬元素後的狀態到下一個組合子之前都不改（`::-webkit-scrollbar-thumb:hover`，`:is()` 不能代表它）；跳脫的字元照抄（`.a\:hover` 是類別名稱，不改）；`:focus-within`、`:hovered`、`:active-thing`、`:visited` 都不是這四個，不改。新選擇器不能解析時（見 §6 的限制），瀏覽器拒絕這次指定，規則保留原來的選擇器。
- **強制**：記號寫在元素的 `data-li-state` 屬性（空白分隔）：`hover` 與 `active` 也寫在每個祖先直到 `<html>`（真的狀態對祖先也成立），`focus-visible` 同時加 `focus`，只在元素本身；記號依固定順序（hover、active、focus-visible、focus）。`on: false` 只拿掉那一個狀態，沒有任何強制的元素就移除屬性。**焦點不移動**：`document.activeElement` 不變，`focus` 檢查照舊回答焦點真正在哪裡，也不受學習者的視窗有沒有系統焦點影響（WEB0 §8）。
- **轉場**：檢查框架在每次強制之後讓強制引起的 CSS 轉場立刻結束（`document.getAnimations()` 裡的 `CSSTransition.finish()`；檢查讀的是狀態，不是過程）；無限的 CSS 動畫不結束。預覽不結束轉場，學習者看得到過程。
- **DOM 大綱**：harness 回報大綱時略過 `data-li-state`，所以大綱與 `attr` 以外的檢查看不到記號。
- 每次執行都是新的文件，強制的狀態不會留到下一次。**沒有 `state` 步驟的執行不受 W17 影響**：這段程式不載入，也沒有 `data-li-state`（Chromium 測試比對了規則數量、每個選擇器與屬性）。2026-12-12（FIX-FOCUS）起，頁面移動過焦點而且有 `:focus*` 規則時，那些規則會放寬到 `data-li-focus`（WEB0 §8）；放寬選擇器的程式移到 `widen-frame.ts`，兩邊共用。
- **預覽**（`LIVE`）：框架接受課程頁送來的 `{ li, kind: 'state', states: { 選擇器: 狀態 } }`，每個選擇器強制它的第一個符合元素，沒列出的選擇器回到預設。第一次強制後，框架以 `MutationObserver` 看著文件：之後換上的樣式表（W18 面板的即時 CSS 會換掉 `style.css`）一到就改寫，強制的狀態保留。

### 3. 預覽的狀態切換器（`src/components/curriculum/webcode-states.tsx`）

- 只有列出 `states` 的範例或練習才有：預覽（`LivePage`）以 `next/dynamic` 載入切換器的 chunk，等它交出框架要的 states 部分之後才建立框架（在那之前是原本的預覽預留位置）。面板練習（`DesignExerciseBox`、`DesignExampleView`）一樣把 `states` 交給預覽，states 部分包在即時 CSS 部分外面，兩者都在框架裡。
- 在預覽的 `<figure>` 裡、框架上方：一行說明「強制元素狀態（只改變預覽，像開發者工具的「強制狀態」；不影響檢查）」，每個元素一組 `role="radiogroup"`，名稱是「〈標題〉：〈label〉的狀態」（`aria-describedby` 指向說明），裡面是四個原生選項按鈕，同一組同一個 `name`：**預設、滑過、鍵盤焦點、按下**。瀏覽器的方向鍵在組內移動並選取（最後一個再往右回到第一個），Tab 離開這一組、到下一組被選的那一個。
- 選擇只改變預覽：每次改變送一則訊息給目前的框架；框架還沒回報載入時，等它載入後再送；執行、重設之後的新框架會收到目前的選擇（選擇像預覽寬度一樣，是讀者的檢視，不隨執行重設）；什麼都沒選時，新框架不收任何訊息。焦點留在選項按鈕上。
- 樣式（`webcode-states.module.css`）只用網站的 token，所以跟著淺色與深色主題：每個選項是 `<label>` 加原生選項按鈕，至少 44px 高，整組自動換行（手機不水平捲動）；文字桌面 13px（`--text-sm`），`(pointer: coarse)` 時 16px；被選的有強調色的邊框與 `--soft` 背景，鍵盤焦點在整個選項畫 2px 外框；沒有動畫。

### 4. 驗證器的規則（`webContentProblems`，訊息由 `validateContent` 加上課程編號）

| 規則 | 訊息（節錄） |
|---|---|
| 步驟（檢查與動作）的選擇器不能用 `:hover`、`:active`（`stepProblems`）；設計檢查的其他選擇器也不能（`rank`／`distinct` 的 `selectors`、`contrast` 的 `against`、`align` 的格線容器；`designProblems`，最多一則） | `… selects with :hover, which a check cannot make happen: force it with { do: 'state', selector, state: 'hover' } first, and select the element itself` |
| 既有的 `:focus*` 規則不變（`:focus-visible` 一樣用 `state` 強制，但訊息照舊指向 `focus` 檢查） | 既有訊息 |
| `state` 動作要有選擇器（非空字串）、狀態是三種之一、`on` 是 true 或 false | `needs a selector`、`forces hover, focus-visible or active`、`: on is true or false (true when not given)` |
| `states`：1–4 個元素；頁面要有 HTML（預覽畫得出來，Next.js 的 App Router 頁面例外）；每個要有選擇器、選擇器不帶狀態（切換器負責強制）、label 1–20 個字（以字元計）、同一個選擇器不列兩次 | `lists 1–4 elements for the preview's states`、`lists states for a page the preview does not draw (it has no HTML)`、`states N needs a selector`、`selects with a state: name the element itself (the switcher forces its states)`、`needs a label of 1–20 characters`、`lists an element twice in the preview's states` |
| 在 Chromium 執行頁面時（`webBehaviourProblems`；練習用參考解答的頁面），`states` 的每個選擇器要符合頁面上的元素 | `the preview forces states on #x, which matches nothing on the page` |
| W18 的控制項可以設 `outline-width`（長度與尺度）與 `outline-color`（顏色）；目標規則帶狀態時（`.btn:focus-visible`），找目標元素前先去掉狀態（`.btn`），既有的兩個訊息不變 | 既有訊息 |

### 5. 做了什麼（檔案）

| 檔案 | 內容 |
|---|---|
| `src/lib/webcode/states-frame.ts`（新） | 框架的 states 部分（ES2017 純文字，同 harness 的文字規則）：選擇器改寫 `stateSelector`／`stateWalk`、強制與記號、轉場、大綱、預覽的訊息與 `MutationObserver`；`HARNESS_STATE_REWRITE`、`HARNESS_STATES`、`withStatesPart`、`withStates`（執行器的包裝，接在設計檢查的部分之後）。只匯入型別，只有延遲載入會到達它 |
| `src/lib/webcode/lesson.ts` | `WebAction` 的 `state`、`WebForcedState`、`WebStateTarget`、範例與練習的 `states`；動作的說明文字；`isStateStep`、`withStateSteps`（有 `state` 步驟才載入支援）；驗證器的規則（§4）；`controlTargetProblems` 改用共用的 `matchProblems`（訊息不變），也檢查 `states` |
| `src/lib/webcode/frame.ts` | `loadStatesLazily`（失敗時以 `DESIGN_UNAVAILABLE` 回報，同設計檢查）；`runInFrame` 的組合改為 `withDesignChecks(withStateSteps(withTypeScript(…)))` |
| `src/lib/webcode/controls.ts` | 長度與尺度可以設 `outline-width`，顏色可以設 `outline-color`（UI12 的焦點外框面板）；註解 |
| `src/components/curriculum/webcode-states.tsx`、`webcode-states.module.css`（新） | 狀態切換器（§3），自己的延遲 chunk |
| `src/components/curriculum/webcode-lesson.tsx` | `LivePage` 的 `states`：以 `next/dynamic` 載入切換器、等它交出部分才建立框架、組合即時 CSS 與 states 部分；`WebFilesExampleView`、`WebFilesExerciseBox` 傳入 `states` |
| `src/components/curriculum/webcode-controls.tsx` | `Workbench`、`DesignExerciseBox`、`DesignExampleView` 傳入 `states` |
| `src/content/curriculum/lessons.ts` | `WEB_STAGES_BUILT` 加 `W17`；註解 |
| `tests/support/webcode-design-fixture.ts` | `statePage`、`buttonStatesExercise`、`stateExample`、`focusPanelExercise`、`stateLesson`（`modes: ['beginner', 'challenge']`）；既有的 fixture 沒有改 |
| `tests/support/webcode-browser.ts` | 測試的執行器也有 `withStateSteps` |
| `tests/webcode-states.test.ts`（新，Node） | 18 項：改寫的邊界、部分的文字規則與位置、沒有 `state` 時不載入也不改文件、說明文字、驗證器 |
| `tests/webcode-states-dom.test.tsx`（新，jsdom） | 6 項：群組、名稱與標籤、每次改變一則訊息、等框架載入、執行與重設保留選擇、與設計面板共存 |
| `tests/webcode-runner.test.ts` | 新區段「forced element states (UI-0: W17)」8 項（Chromium） |
| `tests/ui-capability.test.ts` | 已建的階段多了 W17：未建的只剩 W6；測試暫時加上的 UI12 列（寫 W17）現在建得出來（`web-code`、`dom-explorer`），原本斷言它因 W17 未建而失敗；測試名稱跟著改，沒有放寬 |
| `tests/webcode-controls.test.ts` | 顏色的屬性清單多 `outline-color`；新斷言：長度與尺度裡外框的屬性只有 `outline-width`；長度的訊息多列 `outline-width`（同樣嚴格） |
| `docs/curriculum/WEB0_WEB_CODE_CAPABILITY.md` | §8 一段、§9 的階段表一列 |
| `docs/curriculum/data/island-capabilities.json`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` | `ui-design` 的 note 改為 W17 已建（`status` 不變）；以 `scripts/curriculum-queue.ts` 重新產生 |

### 6. 給 UI12 撰寫者：例子與限制

- **先強制，再量元素本身**：`{ do: 'state', selector: '#focus', state: 'focus-visible' }` 之後，`style`、`contrast`、`distinct`、`scale` 量 `#focus`（不是 `#focus:focus-visible`，驗證器會擋）。要比較幾種狀態，用同樣式的幾個元素各強制一種，再用 `distinct` 比（fixture 的四個按鈕）。
- **外框的粗細不能單獨證明有外框**：`outline-style` 是 `none` 時，Chromium 的 `outline-width` 計算值仍是指定的寬度（沒有指定時是 `medium`，3px）。E2E 在一個沒有外框的按鈕上量到 `outline-width: 3px`。所以「焦點外框至少 2px」要和 `contrast` 的 `part: 'outline'` 一起用：外框沒有畫出來時它不通過（「外框沒有畫出來（outline-style 是 none…）」）。
- `focus-visible` 不改變焦點：「按 Tab 之後焦點在哪裡」仍用 `tab` 與 `focus` 檢查；W17 只讓依 `:focus-visible` 套用的樣式成立。真的按下滑鼠時元素也會取得 `:focus`，強制的 `active` 不會（同開發者工具）；兩者比較時，只有 `:focus` 帶來的樣式不同（Chromium 測試逐項比對過）。
- 停用、唯讀與錯誤（`disabled`、`readonly`、`aria-invalid="true"`）是屬性，不需要強制：fixture 的第三組 `distinct`（`nonColor`）直接比。
- **已知的限制**：屬性值或字串裡的 `:hover` 也會被替換，新選擇器不能解析，瀏覽器保留原來的選擇器，所以 `[title=":hover"]:hover` 這種規則不會被強制；虛擬元素後的狀態（`::-webkit-scrollbar-thumb:hover`）不強制；檢查框架裡，最後一個 `state` 步驟之後才加入的樣式表不改寫（預覽會）；Shadow DOM 與 `adoptedStyleSheets` 不處理；`:focus-within` 不強制；瀏覽器預設的焦點外框（UA 樣式）不會因強制而出現，要強制的樣式必須寫在頁面的樣式裡；預覽只強制選擇器的第一個符合元素；無限的 CSS 動畫不結束。
- 載入：states 的程式（檢查用）在第一次有 `state` 步驟的檢查時才載入；載入失敗時這次檢查回報和設計檢查相同的「無法載入設計檢查的程式」。切換器的 chunk 由列出 `states` 的頁面在預覽時載入。

### 7. 載入（production build 的初始 JavaScript，與動工前同一份副本的 build 比）

先以未修改的副本 build 一次存下數字（2026-12-06），最後的原始碼再 build 一次比較（工具沿用 W18 的 `measure-js.mjs`、`compare-js.mjs`、`panel-chunk.mjs`；另以 sha256 比對每個 chunk 與 CSS 檔）。

| 頁面 | 結果 |
|---|---|
| `/`、`/curriculum`、`/world`、`/regions/design`、`/islands`、`/learn`、`/learn/color-contrast`、`/trials` | **+0**：每個初始 script 的名稱、大小與 sha256 都相同（`/` 12 個 698,638 bytes、gzip 221,254、brotli 191,825；`/curriculum` 11 個 661,848 bytes、gzip 206,773、brotli 179,376）。所有 CSS 檔（包括全站的 Tailwind 樣式表）也與動工前相同 |
| 課程頁（F01、WEB01、FE02、RWD01、FE10、UI01、UI02，同一個路由；沒有 `state` 的網頁課也是這些 script） | script 數量不變（15）；2,753,742 → 2,754,707 bytes，**raw +965、gzip +360、brotli +255**。三個 chunk 改變：記著延遲 chunk 檔名的那個（+235，多了 states 程式與切換器兩個延遲載入的項目）、`lesson.ts` 與 `frame.ts` 的執行期部分（+330：動作的說明文字、`isStateStep`、`withStateSteps`、`loadStatesLazily`）、`webcode-lesson.tsx`（+400：`LivePage` 的 `states`、等切換器交出部分、組合即時 CSS 與 states 部分）。課程頁的初始 script 裡沒有驗證器的訊息、states 的框架程式（`STATE_PSEUDO`）、切換器的文字或 `data-li-state` |
| states 的延遲 chunk（檢查用，第一次有 `state` 步驟的檢查才載入） | 新：7,321 bytes（gzip 2,804、brotli 2,408） |
| 切換器的延遲 chunk（列出 `states` 的頁面才載入） | 新：8,785 bytes（gzip 3,613、brotli 3,092），加上 CSS 1,078 bytes（gzip 483、brotli 368）。它也含一份 states 框架部分的文字（`withStatesPart` 要放進預覽的文件），所以同一頁的第一次檢查再載入 states chunk 時，那段文字會下載兩次（約 2.4 KB brotli） |
| 面板的延遲 chunk | 16,370 → 16,452 bytes（gzip 6,564 → 6,588、brotli 5,603 → 5,616），+82：`outline-width`、`outline-color` 兩個屬性。CSS `0vsv869gissk4.css` 不變 |

量測時發現：副本裡存放動工前 chunk 的資料夾（`.w17/`，不屬於專案）會被 Tailwind 的自動來源偵測掃到，讓全站樣式表多出約 10 KB 的工具類別；把那些檔案壓縮之後重新 build，全站樣式表與動工前逐位元組相同。之後在副本裡比較 build 時，存放的 chunk 要壓縮或放在專案外。

### 8. 驗證紀錄（2026-12-06～07，隔離副本）

| 項目 | 結果 |
|---|---|
| Node（`tests/webcode-states.test.ts`，新） | 18 項全部通過：選擇器改寫（原處放寬、`&`、`:is`／`:not`／`:has`、選擇器清單、虛擬元素前後、不改的寫法、屬性值的已知限制、走過群組與巢狀規則並計數）；部分的文字規則（一行、沒有反引號、`${`、`</script>`）與位置（錯誤監聽之前、只放一次）；沒有 `state` 步驟時不載入、交出同一個頁面物件（文件相同），有時接在設計檢查的部分之後；說明文字與找不到元素的訊息；驗證器（fixture 通過、`:hover`／`:active` 的規則、`state` 動作、`states`、課程編號、面板的外框控制項、已發布的課都還沒有 `state` 或 `states`） |
| DOM（`tests/webcode-states-dom.test.tsx`，新） | 6 項全部通過：每個元素一組 radiogroup 與名稱、四個原生選項按鈕與標籤、同組同名、框架文件有 states 部分（沒有 `states` 的頁面沒有切換器也沒有部分）；每次改變一則訊息；框架載入前的選擇在載入後送出；執行與重設保留選擇並送給新框架、什麼都沒選時不送；與設計面板共存（兩個部分的順序、各自一則訊息、同一個框架、重設後再送） |
| Chromium（`tests/webcode-runner.test.ts`「forced element states (UI-0: W17)」，新） | 8 項全部通過：fixture 課程的 `webBehaviourProblems` 是空的、參考解答通過、起始內容不通過、每個錯誤只讓它指名的檢查不通過；強制的 `hover` 被 `style`、`distinct` 看見，`on: false` 拿掉，祖先的記號與順序，大綱略過屬性；找不到元素；轉場在檢查裡立刻結束；`focus` 檢查不受影響；沒有 `state` 步驟時規則照原樣（數量、選擇器、沒有屬性），有時原處放寬；**強制的狀態和真的狀態疊層相同**：真的滑鼠滑過、Tab 的鍵盤焦點、按下滑鼠，與強制的狀態逐項比對計算後的樣式（含 `@layer`、`@supports`／`@media`、巢狀、`::before`、`:not`、`:is`、祖先的狀態），唯一的差別是按下時真的元素也有 `:focus`；預覽：切換器的選擇、之後換上的即時 CSS 也被改寫、回到預設 |
| 既有測試的更新 | `tests/ui-capability.test.ts`（已建的階段多 W17）、`tests/webcode-controls.test.ts`（顏色屬性多 `outline-color`，新增外框屬性的斷言，長度的訊息多列 `outline-width`）：同樣嚴格，沒有放寬 |
| 完整測試（JDK 在 PATH） | 190 個測試檔全部通過；5923 項：5914 通過、9 略過（需要私有題庫的 trials 案例）、0 失敗，739 秒（機器負載約 20–25）。沒有逾時，沒有需要單獨重跑的項目 |
| tsc／ESLint | tsc 0 個錯誤（在最後的 build 之後跑；暫時路由刪除後、重新 build 前，`.next/types` 還指向它，會報兩個錯）；ESLint 全專案 0 個錯誤、12 個警告，與動工前相同，都在這次沒有改的檔案（`.w17/` 不算，它不屬於專案） |
| production build | 成功；初始 JavaScript 與 CSS 見 §7 |
| E2E（暫時路由，用完刪除；副本自己的 build，埠 3145；桌面 1440×1000 與 iPhone 13） | 加了一個只放 fixture（範例、編輯器練習、面板練習）的暫時路由與暫時規格，10 項全部通過（桌面與手機各 5）：只用鍵盤（方向鍵在組內選取、最後一個往右回到第一個、往左回去、Tab 到下一組），框架裡 `#rest` 的背景依序是預設 rgb(30, 91, 184)、滑過 rgb(23, 74, 150)、按下 rgb(15, 53, 112) 加 `translateY(1px)`，鍵盤焦點的外框 solid 3px 深藍，其他按鈕不受影響，焦點一直留在選項按鈕上；編輯器練習的選擇在執行與重設後保留，含 `state` 步驟的檢查起始內容不通過、參考解答全部通過，檢查不改變預覽；面板練習選「鍵盤焦點」後改粗細（4px）與顏色，框架的外框立即改變而且沒有重新載入，參考值全部通過；每個選項至少 44px 高，手機 16px 字；沒有水平捲動；深色主題下切換器的每段文字對背景至少 4.5:1；載入：`/`、`/curriculum`、WEB02 與 UI02（各檢查一次）都不請求 states 或切換器的程式，有 `states` 的頁面載入切換器，第一次強制的檢查才載入 states 的 chunk；主控台沒有錯誤。第一次跑有 2 項不通過，是規格本身的斷言錯了（以 `outline-width` 不是 3px 判斷「沒有外框」，但沒有外框時它仍是 3px，見 §6），改成比 `outline-style` 之後全部通過。之後刪除路由與規格（保留在 `.w17/` 的壓縮檔），最後的 build 在刪除之後 |
| E2E（`e2e/webcode-lessons.spec.ts -g "UI0\|只在用到它們的課程頁載入"`） | 18 項全部通過（桌面與手機各 9）：UI01–UI04 每個練習、375px 的面板排列、UI02 的預覽寬度、進度、面板與設計檢查只在 UI 課程頁載入、深色主題的對比。規格沒有改 |
| `--check` | `scripts/curriculum-queue.ts` 重新產生 `AUTONOMOUS_CURRICULUM_PROGRESS.md`（只有 UI 島那一列的 note 改變；289/520，下一批 none），`--check` 與 `scripts/course-progress.ts --check` 都通過 |
| 沒有執行 | 真機（iOS Safari、Android Chrome）；Chromium 以外的瀏覽器；切換器的 chunk 載入失敗時的畫面（沒有另外的退路，同其他 `next/dynamic` 的檢視）；長期的 E2E 規格（等 UI12 發布時加在 `e2e/webcode-lessons.spec.ts`） |

## UI-2b 紀錄（2026-12-07）

UI-2b 只做整合（批次 69）：`lessons.ts` 的 `uiDesign` 加上 UI07（55 分）、UI08（50 分）與 UI09（55 分）三列（`uiFromBlueprint`，都沒有 `withOptional`），`index.ts` 登錄 UI07–UI09，UI07 加入「格線與字體排印」（UI05–UI07），第四個單元「色彩與對比」（UI08–UI09，UI10 在 UI-3 加入）。**引擎、控制項、檢查（`src/lib/webcode/`）與三份課程檔都沒有修改**。

- `UI_SHAPES`：UI07 改為 `['W9', 'W15', 'W18']`（`box` 檢查的 `op` 是 W9；關鍵字控制項屬於 W18，W18b 沒有自己的階段編號）；新增 UI08（`color-contrast`，W15、W16、W18，`beginner`；† 的 `case-analysis` 要 CA1、CA4，CA4 沒有建，所以 UI08 不加 † 發布、† 沒有撰寫）與 UI09（`color-contrast`，W15、W16、W18，`beginner`、`intermediate`）。**W9 的階段紀錄**：UI02 的練習 `ui02-x-path`（`box` 的 `bottom`，`op: 'max'`）與 UI05 的練習 `ui05-x-sidebar`（`box` 的 `width`，`op: 'max'`）都用到 W9，兩列補上 W9；階段只是課程需要什麼的紀錄，課程與檢查都不變（`tests/ui-capability.test.ts` 逐列斷言）。`lessons.ts` 的說明改為 UI01–UI09 已對應、UI10 起等 CA4 或 W17。
- 依課程實際用到的檢查核對各列（`op:` 是 W9，`widths`／`resize`／`viewport` 是 W7，`contrast`、`color`、`every`、`style` 的 `match: 'includes'` 是 W15，`scale`、`rank`、`grouping`、`align`、`same`、`distinct` 是 W16）：UI07–UI09 的列與實際用法一致。**沒有修改的既有落差**：UI01（`contrast`、`every`）、UI03（`contrast`、`every`）與 UI06（`style` 的 `every`）用到 W15，列裡沒有 W15；W15 已建，`uiFromBlueprint` 不受影響，留給之後決定是否補上。
- 已發布 291 → 294；設計區域與學習路線 H（產品設計）6 → 9／56（H 是唯一經過 UI07–UI09 的路線）；`/learn/color-contrast` 依藍圖的 `color-contrast` 列出 UI08、UI09，現在是已發布的連結（`tests/labs.test.ts`、`e2e/navigation.spec.ts` 跟著改為 2 個連結，UI10、UI13 仍是規劃中）；路由快照兩份各多三個 slug（`cjk-and-multilingual-typography`、`color-fundamentals`、`color-systems-and-semantic-colors`）。
- E2E：`e2e/webcode-lessons.spec.ts` 的練習迴圈本來就以鍵入選取操作選單（UI07 的三個練習照原本的寫法也通過）；`setControl` 對關鍵字控制項改為鍵入「選項文字中不與其他選項共用的最短開頭」，並先確認它是原生 `<select>`、選項依序是 `formatValue` 的「值（名稱）」。原因：Chromium 的鍵入選取從目前的選項往後找第一個文字以鍵入內容開頭的選項，而字體堆疊常是另一個堆疊的開頭（`"PingFang TC", …` 與 `"PingFang TC", …, sans-serif`），鍵入整個值可能停在較長的那個；UI07 的解答剛好不受影響。中階練習產生的 CSS 連註解都等於 `designCss`（既有的斷言）；UI07 沒有預覽寬度；375px 的測試涵蓋 UI01–UI09。
- 突變檢查：暫時讓 `panelExercise` 略過 UI07「書評欄的換行設定」的 `article-wrap`（長網址的 `overflow-wrap`），UI07 的練習測試在桌機與手機都失敗於「ui07-x-column solution」（看不到「全部通過。」）；還原後與還原前的備份逐位元相同。
- 下一步：依編號順序發布。UI10 等 CA4（發布時加入「色彩與對比」），UI11 已撰寫、排在 UI10 之後，UI12 用上一節的 W17、排在 UI11 之後；`island-capabilities.json` 的 `ui-design` 維持 `missing`。

## CA4 對比查詢（2026-12-06）

本節記錄 UI-3 的 CA4（`case-analysis` 的 `contrast` 查詢）實際做了什麼；與 §3.6 不同的地方以本節為準。這一批**只有引擎與測試**：沒有 UI 課程、沒有 `UI_SHAPES` 的列（UI10、UI08† 的列由撰寫者加）、`island-capabilities.json` 的 `status` 不變（只改 note）。依據是產品負責人的規則：只做目前課綱要用的；WCAG 1.4.3（AA：一般文字 4.5:1、大型文字 3:1）與 1.4.6（AAA：7:1、4.5:1）；大型文字只用 `src/lib/contrast.ts` 的 `isLargeText`；捨入後的數字不能把不通過顯示成通過。

### 1. 做了什麼（檔案）

| 檔案 | 改動 |
|---|---|
| `src/lib/case/contrast-query.ts`（新） | 查詢本身（看板也要用）：`contrastValue`、`levelOf`、`roundBoth`、`pairAt`／`colorAt`／`sizeAt`／`boldAt`、`COLOR_CELL`（`/^#[0-9a-fA-F]{6}$/`）、`BOLD_YES`／`BOLD_NO`（是／否）、`BELOW_AA`（`未達 AA`）、`ROUNDING_SNAP`、`CONTRAST_MEASURES`。公式全部呼叫 `src/lib/contrast.ts`（`luminance`、`contrastRatio`、`checkContrast`），沒有第二份 |
| `src/lib/case/validate-contrast.ts`（新） | 只在伺服器的驗證器：`colorColumnProblems`（`colors` 欄）與 `contrastProblems`（查詢的欄、顏色、字級與粗體欄、`fix` 的候選、捨入規則），`NEAR_THRESHOLD = 0.005` |
| `src/lib/case/types.ts` | `CaseTable.colors?: string[]`；`CaseQuery` 加兩種 `contrast`（四種量測與 `fix`） |
| `src/lib/case/query.ts` | `caseQueryValue` 的 `contrast`（`fix` 讀 `where` 選出的列，其他讀一列）；`cellRow` 改收 `{ query, row?, where? }`，原本 `cell` 的訊息不變 |
| `src/lib/case/check.ts` | 數值答案有 `roundings` 時，兩種捨入的值都接受；對比率可以帶「:1」（「4.47:1」「4.47：1」），相對亮度不帶單位，其他答案的 `CASE_UNIT` **不變**（既有的課不會因此多接受「30:1」）；新的 `caseValueText`（兩種捨入不同時寫「4.47（無條件捨去）或 4.48（四捨五入）」）；`formatCaseValue` 不變（E2E 用它輸入參考答案） |
| `src/lib/case/validate-stages.ts` | 每張表先跑 `colorColumnProblems`；`queryColumns` 認得 `contrast` 的欄；`contrast` 查詢跑 `contrastProblems` |
| `src/lib/answers/match.ts` | 只改型別：數值的 `AnswerValue` 可帶 `roundings?: { down; halfUp; ratio? }`（只有 CA4 用；devops 的比對不變） |
| `src/lib/contrast.ts` | 抽出 `luminanceRatio(a, b)`（兩個相對亮度的比），`contrastRatio` 改呼叫它，數值完全相同；驗證器用它算「從四位小數的亮度手算」的比，避免第二份公式 |
| `src/components/curriculum/case-tables.tsx` | 顏色欄的格子在十六進位文字前畫色塊（§5），行內樣式，伺服器畫 |
| `src/components/curriculum/case-lesson.tsx` | 參考解答用 `caseValueText`（寫出兩種捨入）；有對比題的課，練習說明多一段 `CONTRAST_EXERCISE_NOTICE` |
| `src/content/curriculum/lessons.ts` | `CASE_STAGES_BUILT` 加 `CA4`；UI 的註解 |
| `tests/case-contrast.test.ts`（新）、`tests/case-contrast-dom.test.tsx`（新）、`tests/support/case-ui10-fixture.ts`（新） | §8 |
| `tests/sa-capability.test.ts`、`tests/mis-capability.test.ts`、`tests/ui-capability.test.ts` | `CASE_STAGES_BUILT` 加 `CA4`；原本拿 CA4 當「未建」範例的斷言改用 CA5，並加上「需要 CA4 的列現在建得起來」（SA14、UI10、UI08†）；沒有放寬任何斷言 |
| `e2e/case-analysis.spec.ts` | 「`/`、`/curriculum` 不載入看板」的字串加一個 CA4 才有的（`CA4 measures solid colours only`） |
| 文件 | 本節、§3.6 與文首的標註；SA0、MIS0 各一行；`island-capabilities.json` 的 `ui-design` note；重新產生 AUTONOMOUS_CURRICULUM_PROGRESS.md |

### 2. 形狀與最小範例

```ts
// CaseTable：顏色欄（每格 #rrggbb；文字欄，不可列在 numeric）
colors?: string[];

// CaseQuery：四種量測（讀一列：row 或 where 選出剛好一列）
| { query: 'contrast'; table: string; text: string; background: string; row?: number; where?: CaseFilter[];
    measure: 'ratio' | 'luminance-text' | 'luminance-background' | 'level'; size?: string; bold?: string }
// 候選修正（讀 where 選出的列，至少兩列）
| { query: 'contrast'; table: string; text: string; background: string; where?: CaseFilter[];
    measure: 'fix'; size: string; bold?: string; label: string; change: string }
```

| `measure` | 答案 | 怎麼算 |
|---|---|---|
| `ratio` | 數字，兩位小數 | `contrastRatio(text, background)`；空格接受兩種捨入（§3） |
| `luminance-text`、`luminance-background` | 數字，四位小數 | `luminance(…)`；空格接受兩種捨入 |
| `level` | `AAA`、`AA` 或 `未達 AA`（也接受「未達AA」） | `checkContrast(text, background, px, bold)`：大型文字由 `isLargeText`，門檻是 `THRESHOLDS`，**比較精確的比值**。必須有 `size`（字級欄，px）；沒有 `bold` 欄視為不粗體 |
| `fix` | 候選的標籤（`label` 欄） | 在 `where` 選出的列中，依各列自己的字級與粗體**達到 AA**、且 `change` 欄（數字欄，可以是 CA7 的隱藏衍生欄）最小的那一列；沒有任何一列達到 AA、或最小值並列時丟出錯誤（驗證器擋下）。`change` 用精確的有理數比較 |

字級欄是**數字欄**（列在 `numeric`，值是大於 0 的 px，例如 `16`、`18.66`、`24`）；粗體欄寫 **`是`／`否`**，和既有情境的是否欄相同。

```ts
// 情境：顏色欄列在 colors；字級是數字欄（px）；粗體欄寫「是」或「否」
const pairs: CaseScenario = { id: 'pairs', title: '介面的配色', description: '…',
  tables: [{ id: 'combos', title: '文字與背景的組合', head: ['用途', '文字色', '背景色', '字級（px）', '粗體'],
    numeric: ['字級（px）'], colors: ['文字色', '背景色'],
    rows: [['提示', '#777777', '#ffffff', '16', '否'], ['粗體小標', '#949494', '#ffffff', '18.66', '是']] }] };
const pair = (use: string) => ({ query: 'contrast' as const, table: 'combos', text: '文字色', background: '背景色',
  where: [{ column: '用途', op: '==' as const, value: use }] });

// 數值題：「提示」的對比率 4.478089… → 接受 4.47 與 4.48，也可以寫 4.47:1
{ kind: 'number', blank: { id: 'value', label: '「提示」的對比率（兩位小數）', query: { ...pair('提示'), measure: 'ratio' } }, … }
// 選擇題：18.66px 粗體是大型文字，3.03:1 → AA
{ kind: 'choice', query: { ...pair('粗體小標'), measure: 'level', size: '字級（px）', bold: '粗體' },
  options: [{ value: 'AAA', label: 'AAA' }, { value: 'AA', label: 'AA' }, { value: '未達 AA', label: '未達 AA' }], … }
// 選擇題：達到 AA 而明度改動最小的候選（候選表另有「明度改動（%）」欄，可以是隱藏的衍生欄）
{ kind: 'choice', query: { query: 'contrast', table: 'candidates', text: '文字色', background: '背景色', measure: 'fix',
    size: '字級（px）', bold: '粗體', label: '候選', change: '明度改動（%）' }, options: [/* A、B、C、D */], … }
```

完整的例子（三個情境、五題、每種量測、`number`／`table`／`field`／`choice`）是 `tests/support/case-ui10-fixture.ts`，通過 `validateContent` 與發布閘門；手算的值寫在它的註解。

**為什麼多了 `fix`**：§2.2 的 UI10 練習「哪個候選修正色達 AA 且明度改動最小」要先依**算出來的**對比篩選、再依改動排序。既有的查詢做不到：`rank`、`select` 只看表格裡寫好的欄，CA7 的衍生欄只有四則、百分比、分級與查表，算不出對比；若把「是否達 AA」寫成表格的一欄，答案就是作者手填、沒有經過 `contrast.ts` 的檢查，正是 CA4 要避免的。`fix` 是最小的補充：重用 `checkContrast`、既有的 `where` 與有理數比較，沒有新的公式；改動量由作者的欄（或衍生欄）提供，不由 CA4 定義「明度」。

### 3. 捨入（不會把不通過顯示成通過）

- **對比率**兩位小數、**相對亮度**四位小數；數值空格接受**無條件捨去**（`formatRatio`，色彩實驗室與 W15 訊息的顯示）或**四捨五入**（手算的習慣）的值，比較的是數值：`1` 等於 `1.0000`，`4.478`（多一位）、`4.46`、`4.49`、`4.50` 都不對。對比率可以寫成 `4.47:1` 或 `4.47：1`，不接受其他單位；相對亮度不接受任何單位（寫了會得到「要填一個數字」）。
- **是否達標只看精確的比值**（`checkContrast`），從不看捨入後的數字：4.497 四捨五入寫成 4.50 仍是未達 AA。驗證器另外保證題目不會落在這種地方（§4），所以學習者照兩種捨入算都會得到同樣的等級。
- **參考解答**寫出兩種捨入（「4.47（無條件捨去）或 4.48（四捨五入）」；兩者相同時只寫一個），有對比題的課在練習說明多一段 `CONTRAST_EXERCISE_NOTICE`，說明兩種捨入都可以、等級一律以精確值判斷。
- **浮點誤差**：`roundBoth` 把距離捨入邊界不到 `ROUNDING_SNAP = 1e-9`（以最後一位小數為單位）的值當成在邊界上。例：`#00ff00` 的相對亮度是 0.7152，但 0.7152 × 10,000 在浮點數是 7151.999999999999，直接取 floor 會變成 0.7151。證據：對全部 16,777,216 種顏色，落在四位小數邊界（整數與 .5）上的值浮點誤差最大 9.1e-13（同一單位），而真的不在邊界上的值離邊界最近也有 1.44e-8，兩者相差四個數量級以上。無條件捨去的對比率和 `formatRatio` 一致（測試：256 種灰階對白與對黑、另外 3,000 組隨機色）。

### 4. 驗證器的規則（`caseContentProblems`；訊息帶課程編號，如 `UI10: exercise c-ratio: the contrast query on combos: …`）

- **顏色**：`colors` 列出的欄要存在、是文字欄、不重複；這些欄與 `contrast` 查詢的 `text`、`background` 欄的**每一格**都要符合 `#rrggbb`（六位十六進位，大小寫皆可，前後不能有空白）。`#fff`、`#rrggbbaa`、`rgba()`、`transparent`、漸層、`url()`、顏色名稱、空字串都被拒絕：「… is not a #rrggbb colour; CA4 measures solid colours only (no transparency, gradient, image or colour name)」。
- **欄**：查詢讀的欄（`text`、`background`、`size`、`bold`、`label`、`change` 與 `where` 的欄）都要存在；`text` 與 `background` 不能是同一欄。
- **字級與粗體**：`level`、`fix` 必須有 `size`；其他量測不能寫 `size`、`bold`。`size` 是數字欄、每格大於 0；`bold` 每格是 `是` 或 `否`。
- **`fix`**：`label` 是文字欄、標籤不空白且不重複；`change` 是數字欄、比較的每一列都是 0 以上；至少兩個候選；查詢能算出唯一的答案（沒有任何候選達 AA、或並列時，參考答案的檢查會失敗）。
- **門檻附近（`ratio`、`level`、`fix` 讀的每一列）**：精確比值距離 3、4.5 或 7 在 `NEAR_THRESHOLD = 0.005` 以內就拒絕（例：`#595959` 對白 7.0047、`#959595` 2.9953、`#306df8` 4.4981、`#208667` 4.4994）。相對亮度的題目沒有門檻，不套用這條。
- **手算的路徑**：學習者可能先把兩個相對亮度捨入到四位（兩種捨入，四種組合）再算比值。`ratio`：這四個比值的兩種捨入都必須在接受的答案裡（例：`#848484` 對 `#172131` 精確 4.3247，從亮度手算可得 4.3251 → 4.33，拒絕）；`level`、`fix`：四個比值都要和精確值在決定答案的門檻（該字級的 AA 與 AAA；`fix` 是 AA）同一側（例：`#1a8700` 對 `#000008` 精確 4.4938，手算可到 4.5010，拒絕）。兩萬組隨機配色裡，`ratio` 題有 12.8% 被這條擋下、`level` 題 0 組（門檻附近的規則各擋 0.17%；以驗證器本身計算），被擋就換一組顏色。
- 這些都是既有規則（參考答案通過、每個常見錯誤失敗在宣告的規則、選項剛好一個正確）之外另加的。

### 5. 色塊

- 顏色欄的格子是「色塊＋十六進位文字」：`<span aria-hidden="true" data-swatch="" style="…background:#777777">` 接著原本的文字。色塊只是裝飾，顏色的資訊一律在文字裡；表格的標題、欄標題、列標題與每格的文字和沒有 `colors` 時完全相同（DOM 測試比對過，拿掉色塊後 HTML 一模一樣）。
- 行內樣式：1em 見方、`border: 1px solid currentColor`、`border-radius: 2px`、`forced-color-adjust: none`（Windows 高對比模式仍顯示真正的顏色）。框線用表格自己的文字色：淺色主題 `#1d2b42` 對面板 `#ffffff` 14.22:1，深色主題 `#e4ecf9` 對 `#172131` 13.60:1，都超過非文字的 3:1，所以白色、黑色或與背景同色的色塊在兩種主題都看得到邊。
- 伺服器畫（`CaseDataTable` 在 `CaseScenarioView` 裡，和其他表格一樣）；沒有改 CSS module，不影響其他頁面。

### 6. 範圍：只量純色；非文字對比不涵蓋

- CA4 **只量兩個不透明的 `#rrggbb` 純色**，宣稱的也只有這兩色在 WCAG 2.x 公式下的相對亮度、對比率與 1.4.3／1.4.6 的等級。半透明、漸層、背景圖片、陰影、文字疊在圖片上，都寫不進顏色欄，驗證器拒絕；CA4 對它們不做任何判斷。要教這些情況時，先在課文說明「實際疊出的顏色」怎麼取得，再把那個純色寫進表格。
- **非文字對比（1.4.11，3:1）不涵蓋**：UI10 §2.2 的練習只有對比率、相對亮度、一般與大型文字的 AA／AAA 與候選修正，沒有非文字的題目，所以沒有做 `non-text` 的量測（`THRESHOLDS.nonText` 只在色彩實驗室用）。頁面上的元件邊框、圖示、焦點框由 W15 的 `contrast`（`part: border`／`outline`）檢查。
- 也不涵蓋 APCA／WCAG 3 草案、字型粗細的細分（只有是否粗體）與 pt 換算（字級一律寫 px）。

### 7. 載入（production build 的初始 JavaScript，與同一份副本動工前的 build 比）

以 MIS-3a 的量測工具（逐頁讀 HTML 裡的 script，算 raw／gzip／brotli 與 sha256）量兩次 `next build`：動工前一次、完成後一次。

| 頁面 | 動工前 raw（gzip／brotli） | 完成後 | 差 |
|---|---|---|---|
| `/` | 698,638（221,254／191,825），12 個 script | 相同 | **0：每個 script 的檔名與 sha256 都相同** |
| `/curriculum` | 661,848（206,773／179,376），11 個 | 相同 | **0：同上** |
| `/world`、`/trials`、`/regions/design`、`/learn`、`/islands` | 557,283／655,888／648,492 | 相同 | 0（逐 script 相同） |
| 課程頁（個案課 SA01、MIS01、MIS05；非個案課 F01、WEB01、FE02、RWD01、FE10），15 個 script | 2,753,742（920,660／752,785） | 2,753,775（920,668／752,772） | +33（gzip +8、brotli −13）：課程頁共用的載入表（11,892 → 11,925 bytes）多記一個延遲 chunk 的檔名 |
| `/learn/color-contrast`（色彩實驗室），13 個 | 2,431,778（818,336／669,494） | 2,431,782（818,335／669,495） | +4（gzip −1、brotli +1）：`luminanceRatio` 抽出後，實驗室那份 `contrast.ts` 壓縮後多 4 bytes，程式行為相同 |

**延遲載入的個案看板**（只在有個案練習的課、第一次顯示練習時下載）：

| | 動工前 | 完成後 |
|---|---|---|
| 看板 chunk | 35,349（12,599／11,081） | 38,259（13,569／11,942） |
| `contrast.ts`（新的獨立 chunk，與看板一起下載） | — | 1,263（752／672） |
| 合計 | 35,349（12,599／11,081） | 39,522（14,321／12,614）：**+4,173（gzip +1,722、brotli +1,533）** |

- 看板多的是 `contrast-query.ts`（查詢本身與它的錯誤訊息）與 `check.ts` 的兩種捨入、「:1」；公式來自 `contrast.ts` 那一份，沒有複製。Turbopack 把 `contrast.ts` 切成自己的 chunk（實驗室頁與 W15 的設計 chunk 各自內含一份，和動工前一樣）。
- **不在任何瀏覽器 chunk 裡**的（逐一搜尋 `.next/static/chunks`）：驗證器（`validate-contrast.ts` 的訊息，如「choose another pair」「within 0.005」「colour columns (colors)」）、`caseValueText`（「無條件捨去」）、`CONTRAST_EXERCISE_NOTICE`、色塊（`data-swatch`）——這些都只在伺服器。`CA4 measures solid colours only` 只在看板 chunk，E2E 以它確認 `/`、`/curriculum` 不載入 CA4。
- W15 的設計 chunk（只在 UI 課第一次執行設計檢查時載入）32,741 → 32,745（+4，同一個原因）。

### 8. 驗證紀錄（2026-12-07，隔離副本）

在任務指定的副本上（main 加 MIS-3a；不是 Git 工作目錄，沒有 Git 操作、沒有新增或升級套件）；伺服器只在 E2E 時由 Playwright 在 port 3147 啟動，跑完已關閉。

| 項目 | 結果 |
|---|---|
| `tests/case-contrast.test.ts`（新，Node） | 20 項：每種量測對照 `tests/contrast.test.ts` 的值（`#767676` 4.54 通過 4.5、`#777777` 4.478 → 4.47／4.48 未通過、`#595959` 7.00、黑白 21.00、對調相同、同色 1.00；亮度 0.1844／0.1845、白 1、黑 0）；無條件捨去與 `formatRatio` 一致（512 組灰階與 3,000 組不重複的隨機色）；浮點邊界（`#00ff00`、0.12345、2.5、4.4999）；數值空格接受兩種捨入與「:1」、拒絕多一位（4.478、0.18447）、錯的位數、其他單位，其他答案仍不接受「30:1」；`level` 的一般、大型（24px、23.9px）、粗體大型（18.66px 是、18px 是、18.66px 否）與 AAA／AA／未達 AA（含 2.68 的大型文字），「未達AA」也接受，沒有粗體欄視為不粗體；`fix` 是 C、排除 C 後是 D、沒有候選達 AA 與並列都丟錯；驗證器：9 種不合格的顏色值、`colors` 的欄、缺欄、同一欄、字級與粗體的形狀、未知量測、門檻附近 4 組（含 4.498 → 4.50 的例子）、手算路徑 3 組（`ratio` 一組、`level` 一般與大型文字各一組）、`fix` 的候選數、重複標籤、負的改動、候選在門檻附近；UI10 的 fixture 通過 `validateContent` 與發布閘門、參考答案通過、每個常見錯誤失敗在宣告的規則、半透明的顏色與門檻附近的配色以「UI10: …」回報 |
| `tests/case-contrast-dom.test.tsx`（新，jsdom） | 9 項：14 個色塊都 `aria-hidden`、填色正確、緊接十六進位文字，只有顏色欄有；伺服器的 HTML 有 14 個色塊、`border:1px solid currentColor`；三個情境的表格拿掉色塊後與沒有 `colors` 的 HTML 完全相同（標題、欄標題、列標題、每格）；`globals.css` 兩個主題的 `--text` 對 `--panel` 都至少 3:1；對比率以鍵盤輸入並按「檢查」（4.47、4.48、4.47:1 通過，4.478、4.50 不通過，狀態訊息不洩漏答案），等級的 radio 以鍵盤選擇並檢查，等級的填空，`fix` 題列出隱藏欄的公式並以鍵盤作答；參考解答寫出兩種捨入；說明段落只在有對比題的課出現 |
| 修改的測試 | `sa-capability`、`mis-capability`、`ui-capability`：`CASE_STAGES_BUILT` 加 CA4、另斷言 CA5、CA6、CA10、CA11 仍未建；拿 CA4 當「未建」的例子改用 CA5（訊息逐字斷言）；新增「需要 CA4 的列建得起來」（SA14；UI10 含與不含 †；UI08 的 †）。三個檔案一起跑時，共用的終端機課預先驗證 KUB10–KUB12 在 5 秒逾時（共 9 項，機器負載約 21）；**各自單獨重跑**全部通過：80、83、87 項 |
| 完整 Vitest（JDK 在 PATH） | 194 個測試檔、5,976 項：5,963 項通過、9 項略過（需要私有題庫的 trials 案例，這份副本沒有 `private/`）、4 項逾時——都是共用的「each terminal lesson, validated on its own first」在 5 秒逾時（`curriculum` 的 CICD15、`devops-capability` 的 KUB09、`ui-capability` 與 `webcode-capability` 的 CICD13；機器負載約 26）。**這 4 個檔案各自單獨重跑全部通過**（89、176、87、99 項），所以沒有失敗。新的 2 個檔、29 項都在其中 |
| `tsc --noEmit` | 0 個錯誤 |
| ESLint（整個副本，排除放證據的 `.ca4/`） | 0 個錯誤；12 個警告，都在這次沒有改的檔案（CICD03、CICD14、KUB05、KUB15、SRV04、`src/lib/terminal/` 的五個檔、兩個 terminal 測試）；改動與新增的檔案 0 個警告 |
| `next build` 與載入 | 第一次就成功；`/`、`/curriculum` 逐 script 相同，其他見 §7 |
| E2E（`e2e/case-analysis.spec.ts`、`e2e/curriculum.spec.ts`；桌機 Chromium 1440×1000 與 iPhone 13 的 Chromium） | 121 項通過、1 項略過（`curriculum.spec.ts` 的「程式碼複製」在手機設計上就略過：剪貼簿權限只在桌機測）；第一次就全部通過，沒有重跑。既有的 SA、MIS、UI 個案課都以鍵盤填入參考解答後通過；`/`、`/curriculum` 不載入看板（含新的 CA4 字串） |
| `curriculum-queue.ts`、`--check`；`course-progress.ts --check` | 重新產生的 AUTONOMOUS_CURRICULUM_PROGRESS.md 只有 UI 設計島的說明欄不同（289／520，下一批仍是 none）；兩個 `--check` 都通過 |
| 沒有執行 | 真機；有 CA4 題目的頁面（還沒有 UI10 課，所以 E2E 沒有走過色塊表格與對比題，DOM 測試代替）；Firefox、WebKit |

### 9. 給 UI10、UI08† 與 SA14 的撰寫者

- **`UI_SHAPES` 的列由你加**（§2.1 的規劃：UI10 `stages: ['CA1', 'CA4']`、`optionalStages: ['W15']`；UI08 的 †`optionalStages: ['CA1', 'CA4']`）。`ui-capability` 的測試已確認這兩列現在建得起來。
- **選色**：先用 `tests/support/case-ui10-fixture.ts` 的方式寫，驗證器會擋下門檻附近與手算會跑掉的配色；被擋就換一組顏色，不要改題目的位數或捨入。`fix` 的候選最好同色相、只改明度，改動量用 CA7 的隱藏衍生欄（例：`sub` 原本的明度再 `abs`），練習會自動列出公式。
- **題目與提示的寫法**：空格的標籤寫出位數，例如「對比率（兩位小數）」「相對亮度（四位小數）」；等級的填空標籤列出三個詞（「AAA、AA 或 未達 AA」），選擇題的選項值就用這三個詞。提示請學習者**中間值至少留六位小數**、最後才捨入，並說明線性化的 0.04045 與 12.92。
- **用 `where` 而不是 `row`** 選列（以「用途」這類標籤欄），表格調整順序時題目不會指錯列。
- 解說與常見錯誤可以示範「4.478 不是 4.5」「18px 粗體不是大型文字（要 18.66px）」「直接拿亮度相除少了 0.05」。調色的手感留給 `/learn/color-contrast`（它的顯示也是無條件捨去）。
- **SA14**：同一個查詢與色塊表格直接沿用（報名表單的配色），但 SA14 還要 MD5，CA4 單獨不足以撰寫它。

## UI-3 紀錄（2026-12-07）

UI-3 只做整合（批次 70）：`lessons.ts` 的 `uiDesign` 加上 UI10（55 分）與 UI11（50 分）兩列（`uiFromBlueprint`，兩列的 `withOptional` 都是 true，摘要與分鐘數取自各課撰寫時的檢查），`index.ts` 登錄 UI10、UI11，UI10 加入「色彩與對比」（UI08–UI10），第五個單元「圖示、狀態與主題」（UI11；UI12、UI13 在 UI-4 加入）。**引擎（`src/lib/`）與課程檔都沒有修改**：UI10–UI14 五份課程檔的 sha1 與動工時相同。

- `UI_SHAPES`：UI10 的列由撰寫者加入（`color-contrast`，活動 `case-analysis`，能力 `case-analysis`、† `web-code`，`stages` 是 CA1、CA4，† 的頁面用 W15 與 W18 的面板，所以 `optionalStages` 是 W15、W18；模式是 † 頁面的 `beginner`、`intermediate`）。UI11–UI14 的列隨課撰寫，這一批逐列核對。`tests/ui-capability.test.ts` 的規則改為照實寫出：
  - **W18**：以 `web-code` 為主的列，`stages` 含 W18；UI10 是唯一的例外，W18 在 `optionalStages`（逐項斷言 UI10 的能力、† 與 `optionalStages`）。
  - **模式**：UI12–UI14 的列宣告 `intermediate`、`advanced`（§3.5 與 UI-0c 紀錄：從 UI12 起，讓會 CSS 的學習者直接修改產生的 CSS），UI12 之前沒有一列宣告 `advanced` 或 `challenge`，也沒有一列宣告 `challenge`；UI01–UI14 的模式逐列斷言。原本「沒有一列宣告 `advanced`」的規則在動工前的副本上就不成立（UI11–UI14 的列已經寫好），所以在 UI-3 就改，沒有等到 UI-4。
  - **「階段沒建就丟錯」**：合成的列只放在還沒有列的 UI15（CA5、W6 與還沒登錄的活動，訊息逐字斷言）；UI08 的 † 與 UI02 的 XY1 用真的列、測完還原，最後斷言整個 `UI_SHAPES` 與測試前相同。真的 UI10（CA4）與 UI12（W17）兩列建得起來。
- **數字（都由資料算出）**：已發布 294 → 296，未發布 226 → 224（登錄表的 520 堂減已發布）；設計區域與學習路線 H（產品設計）9 → 11／56。`case-analysis` 活動的島嶼多了 `ui-design`：活動的科目由用它的課推出，UI10 用它。`sa-capability`、`mis-capability`、`world-paths` 的期望跟著改。`/learn/color-contrast` 依藍圖列出 UI08–UI10 三個已發布的連結，UI13 仍是規劃中（`tests/labs.test.ts`、`e2e/navigation.spec.ts`）。`world-catalog` 的規劃中例子改為 UI13，`site-nav` 的改為 UX01。路由快照兩份各多兩個 slug：`contrast-and-readability`、`icons-and-imagery`。
- **E2E**（第一次走過色塊表格與對比題）：`e2e/case-analysis.spec.ts` 的個案迴圈以鍵盤走過 UI10 的四個與 UI11 的兩個個案練習（起始狀態未通過、參考解答通過、375px 不水平捲動、控制項至少 16px），桌機與手機都通過；新的一項 UI10 測試：色塊的數目等於資料裡顏色格的數目（32 格），每個色塊 `aria-hidden`、填色等於它後面的十六進位；對比率填無條件捨去、四捨五入、「…:1」與「…：1」都通過，多一位小數與每個常見錯誤（4.50、5.41、4.57）都是「不對」而不是格式錯誤，「… 倍」是「要填一個數字」；說明段落只出現一次；以鍵盤打開參考解答，寫出兩種捨入。`e2e/webcode-lessons.spec.ts` 的練習迴圈走過 UI10 † 的入門面板練習與 UI11 的兩個面板練習（中階的產生的 CSS 連註解都等於 `designCss`），375px 的測試涵蓋 UI01–UI11 的每個面板。
- **突變檢查**：暫時讓個案的 E2E 在 UI10「一般文字、大型文字與等級」的「粗體註記」填 AA（參考解答是「未達 AA」；這是把 18px 粗體當成大型文字的常見錯誤），桌機與手機都失敗於「ui10-x-levels reference」（狀態是「還有 1 個地方不符合規則，第一個是「值與資料算出的相同」。」）；暫時讓面板迴圈略過 UI11「書頁工具列：一個尺寸、一個筆畫」的 `added-stroke`（筆畫留在 1.5px），桌機與手機都失敗於「ui11-x-icon-set solution」（看不到「全部通過。」）。兩個 spec 還原後與突變前的備份逐位元相同（`cmp`）。
- **載入**：`next build` 後，`.next/static/chunks` 的 96 個 chunk 與動工前逐檔相同（檔名與 sha256）。`/`、`/curriculum`、`/regions/design` 與其他量測的頁面都 +0。UI10、UI11 的課程頁與 UI09 是同一組 15 個 script：2,755,200 raw（gzip 921,204／brotli 753,175）。延遲載入的個案看板（38,611）與 `contrast.ts`（1,263）兩個 chunk 不變，只在 UI10 第一次顯示個案練習時下載。
- **驗證**：在任務指定的隔離副本上（不是 Git 工作目錄，沒有 Git 操作、沒有新增或升級套件；伺服器只在 E2E 時由 Playwright 在 port 3153 啟動，跑完已關閉）：`tsc --noEmit` 0 個錯誤；ESLint 0 個錯誤、12 個警告，都在這次沒有改的檔案（與動工前相同）；完整 Vitest（排除撰寫時的檢查 `tests/zz-*`）197 個測試檔、6,051 項：6,041 項通過、9 項略過（需要私有題庫）、1 項失敗——`world-paths` 的 `case-analysis` 科目還沒加上 `ui-design`，改正後與 `sa-capability`、`mis-capability` 一起重跑 3 個檔、178 項全部通過；`next build` 第一次就成功；E2E 先跑六個指定的 spec（桌機與手機）356 項：347 項通過、9 項略過、0 項失敗，沒有重跑；再跑完整的 E2E 一次 970 項：665 項通過、303 項略過、2 項失敗，都是 #36 已知的 `candidate-integration` D.3-5c 與 D.3-6d，單獨重跑（`--workers=1`）仍然失敗，與動工前相同；洩題掃描 `src`、`docs` 都沒有私有題目的內容；兩份進度文件重新產生並通過 `--check`。沒有執行：真機、Firefox、WebKit。
- **已知限制**：有兩種練習的課程頁，一律先列「設計練習」再列「個案分析練習」，以個案分析為主的 UI10 也一樣；這一批沒有調整頁面的順序。
- **下一步**：UI-4 發布 UI12–UI14（第一批 `advanced` 的面板，以及 W17 的強制狀態），UI15 在 UI-5。`island-capabilities.json` 的 `ui-design` 維持 `missing`。

## UI-4 紀錄（2026-12-07）

UI-4 只做整合（批次 71）：`lessons.ts` 的 `uiDesign` 加上 UI12、UI13、UI14 三列（`uiFromBlueprint`，都是 55 分；只有 UI14 的 `withOptional` 是 true，摘要與分鐘數取自各課撰寫時的檢查），`index.ts` 登錄 UI12–UI14，UI12、UI13 加入「圖示、狀態與主題」（UI11–UI13），第六個單元「資料密集介面與綜合專題」（UI14；UI15 在 UI-5 加入）。**引擎（`src/lib/`）與課程檔都沒有修改**：UI10–UI14 五份課程檔的 sha1 與動工時相同。

- `UI_SHAPES`：UI12–UI14 的列是隨課撰寫的那三列，這一批沒有改。UI12（`case-study-board`，W5、W15、W16、W17、W18）、UI13（`color-contrast`，活動 `dom-explorer`，W4、W15、W16、W18）、UI14（`case-study-board`，W5、W7、W15、W16、W18，† `case-analysis` 的 CA1）都宣告 `intermediate`、`advanced`。`tests/ui-capability.test.ts` 逐項斷言 UI01–UI14 的模式、UI12–UI14 的每個面板屬於中階或進階（中階 13 項、進階 9 項，UI13 的「跟隨系統」是固定頁面），以及每個練習的模式都在它那一列宣告的模式裡（UI12 之前是 `beginner`、`intermediate`，從 UI12 起是 `intermediate`、`advanced`）。
- **W17 第一次用在已發布的課**：`tests/webcode-states.test.ts` 原本斷言「沒有已發布的課強制狀態或列出 `states`」，改為斷言只有 UI12：兩個頁面（一個按鈕的五種狀態、拿掉外框，還是換一個外框）與兩個練習（滑過與按下、結帳頁的焦點外框）列出 `states`，逐項寫出每一組的元素名稱；`state` 步驟的數目逐項斷言（頁面的 `observe` 5、2，練習的檢查 4、3）。
- **數字（都由資料算出）**：已發布 296 → 299，未發布 224 → 221（登錄表的 520 堂減已發布）；UI 設計島 11 → 14／15；設計區域與學習路線 H（產品設計）11 → 14／56。`/learn/color-contrast` 依藍圖列出 UI08–UI10 與 UI13 四個已發布的連結，沒有規劃中的課（`tests/labs.test.ts`、`e2e/navigation.spec.ts`）；`world-catalog` 的規劃中例子改為 UI15（`challenge-stages`）。`curriculum`、`mis-capability`、`sa-capability` 的有 † 的課加上 UI14。路由快照兩份各多三個 slug：`component-states`、`dark-mode-and-theming`、`data-dense-interfaces`。
- **E2E**：`e2e/webcode-lessons.spec.ts` 的面板迴圈改為也走過進階的練習：進階的產生的 CSS 在可以編輯的編輯區（`textarea`，名稱「…：CSS」），一開始控制項沒有停用、沒有「你直接修改了 CSS」，CSS 連註解都等於 `designCss`；中階與進階都檢查註解的數目與說明文字。迴圈走過 UI12–UI14 的每個面板練習，桌機與手機都通過。新增四項：(1) UI14「待出貨訂單」：在 CSS 直接寫入起始值，控制項停用（`<fieldset disabled>`，值保留），檢查不通過；再寫入解答，檢查全部通過；以鍵盤按「回到控制項」，控制項恢復、CSS 回到由控制項產生。(2) UI12「一個按鈕的五種狀態」：兩組狀態切換器（`radiogroup`）的名稱，以方向鍵依序切到滑過、鍵盤焦點、按下，框架裡的按鈕底色、外框與 `data-li-state` 跟著改變，繞回預設時與一開始相同，另一組不受影響。(3) UI13「本週新書的深色文字」：檢查的第一步是 `click` `#theme`；在框架裡以 Enter 按頁面的「深色模式」，`data-theme` 變成 dark、卡片與文字顏色等於起始的深色 token；以控制項設定解答即時套用（仍是深色），Space 回到淺色，檢查通過。(4) UI14「320px 寬的分店比較表」：320px 時頁面不左右捲動、表格 520px 在外框裡捲動；600px 時表格填滿 600px、不捲動；回到 320px 相同；進階的 CSS 等於 `designCss`，把關鍵字控制項改成「不處理」之後框架裡的頁面變寬。375px 的測試涵蓋 UI01–UI14 的每個面板（進階的 CSS 區塊也在畫面寬度之內），課程頁本身不水平捲動。`e2e/case-analysis.spec.ts` 的個案迴圈以鍵盤走過 UI14 的個案練習。`e2e/curriculum.spec.ts` 的 UI 島列出 14 個連結與 1 個規劃中；`e2e/navigation.spec.ts` 的 `/learn/color-contrast` 有 4 個已發布、0 個規劃中。
- **突變檢查**：暫時讓面板迴圈略過 UI12「結帳頁的焦點外框」的 `focus-width`（外框留在 1px；解答是 3px，本課規範至少 2px），桌機與手機都失敗於「ui12-x-focus solution」（看不到「全部通過。」）。spec 還原後與突變前的備份逐位元相同（`cmp`）。
- **載入**：`next build` 後，`.next/static/chunks` 的 96 個 chunk 與 UI-3 逐檔相同（檔名與 sha256，所以也與動工前相同）。`/`、`/curriculum`、`/regions/design`、`/learn/color-contrast` 與其他量測的頁面都 +0。UI12、UI13、UI14 的課程頁與 UI09 是同一組 15 個 script：2,755,200 raw（gzip 921,204／brotli 753,175）。W17 的狀態切換器（8,785）與強制狀態的框架（7,321）、W18 的面板（16,452）都不在課程頁的初始 JavaScript 裡，大小與 UI-3 相同。
- **驗證**：在任務指定的隔離副本上（不是 Git 工作目錄，沒有 Git 操作、沒有新增或升級套件；伺服器只在 E2E 時由 Playwright 在 port 3153 啟動，跑完已關閉）：`tsc --noEmit` 0 個錯誤；ESLint 0 個錯誤、12 個警告，都在這次沒有改的檔案（與 UI-3 相同的 12 個檔）；完整 Vitest（排除撰寫時的檢查 `tests/zz-*`）197 個測試檔、6,057 項：6,048 項通過、9 項略過（需要私有題庫）、0 項失敗；UI12–UI14 撰寫時的檢查各 6 項通過；`next build` 第一次就成功；E2E 先跑六個指定的 spec（桌機與手機）372 項：361 項通過、9 項略過、2 項失敗——都是這一批新寫的 UI14 寬度測試：它以為 600px 時表格仍是 520px，但課程的表格是 `width: 100%; min-width: 520px`，600px 時填滿 600px，是測試的期望寫錯，不是課程的問題；改成 600px 時 `{ 表格 600、不捲動 }` 後單獨重跑（`--workers=1`）桌機與手機 2 項通過。再跑完整的 E2E 一次 986 項：680 項通過、303 項略過、3 項失敗，都是 `candidate-integration` 的 3D 測試（D.3-5c、D.3-5b、D.3-6d，桌機）；單獨重跑（`--workers=1`）時 D.3-5b 通過，D.3-5c 與 D.3-6d 仍然失敗，是 #36 已知、與 UI-3 和動工前相同的兩項。旗標開（`LOGIC_ISLAND_REGIONAL_WORLD=1`）的建置成功，`e2e/regional-world.spec.ts` 與 `e2e/island-interactions.spec.ts` 60 項：50 項通過、10 項略過（旗標關、檢閱用建置與只在某種裝置的測試）、0 項失敗；之後重新以預設設定建置。洩題掃描 `src`、`docs` 都沒有私有題目的內容；兩份進度文件重新產生並通過 `--check`。沒有執行：真機、Firefox、WebKit。
- **已知限制**：同 UI-3：有兩種練習的課程頁一律先列「設計練習」再列「個案分析練習」。
- **下一步**：UI-5 發布 UI15 綜合專題（`challenge-stages`，還沒有 `UI_SHAPES` 的列）。`island-capabilities.json` 的 `ui-design` 維持 `missing`，直到 UI15 發布。

## UI-5 紀錄（2026-12-07）

UI-5 只做整合（批次 72）：`lessons.ts` 的 `UI_SHAPES` 加上撰寫者隨課寫的 UI15 列（活動與視覺化都是 `challenge-stages`，能力 `web-code`、`visualization`，`optional` 是 `case-analysis`；階段 W4、W7、W15–W18，`optionalStages` CA1，模式 `intermediate`、`advanced`），`uiDesign` 加上 `uiFromBlueprint('UI15', …, 110, true)`（摘要與分鐘數與撰寫時的檢查相同），檔頭註解改為 UI01–UI15 都已對應並發布、全島完成；`index.ts` 匯入 UI15；`units.ts` 的「資料密集介面與綜合專題」改為 UI14–UI15。UI 設計島 15 堂全部開放，島嶼狀態由 `available` 變成 `complete`（由 `islands.ts` 依已寫課數等於課數推導），數位設計群島仍是 `available`（其他三座島規劃中），`mapState` 維持 `'planned'`。

- **UI15 的形狀**：五個關卡（評估與修正、格線與間距、字體、色彩對比與深色、狀態）是與各島綜合挑戰共用的互動視覺化 `ChallengeStages`，列出每一關的目標、說明與用到的課（UI01–UI10、UI12、UI13）；五關各是一個設計練習，頁面已寫進前幾關的參考結果，所以可以單獨完成（前三關中階、後兩關進階；第一關以 `state` 強制鍵盤焦點，第二關在 1280、360px 各 `resize` 一次，第三關用 W18b 的關鍵字選單，第四關以 `click` 切到深色主題，第五關以 `state` 強制滑過、按下與焦點並在兩種主題量焦點外框）。五個頁面都是中階。† 是設計說明：評估紀錄的分類（13 則，標準、本課規範、設計指引）與「改動 × 原則」的矩陣（12 × 7），CA1。
- **課程檔的問題與修正**：`ChallengeStages` 把關卡的標題、目標與說明當純文字顯示（`visualizations.tsx`，不經過 `<Rich>`），撰寫者的 UI15 第四關目標寫了 `` `data-theme` ``，頁面會露出反引號；其他 17 堂綜合挑戰的目標與說明都沒有反引號，UI15 其他有反引號的欄位都經過 `<Rich>`。依規則停下回報，主導者在發布前只改那一行（反引號拿掉），課程檔 sha1 由 594f9a23… 變成 fef8b258…；共用元件沒有修改。新的 E2E 同時檢查資料與頁面上關卡的文字沒有反引號。
- **測試的改動**：已發布 300（`island-registry`）；`curriculum` 的 UI 完成數 15、配對與個案分析的清單加上 UI15；`mis-capability`、`sa-capability` 的配對課加上 UI15（UI15 的能力是 `web-code`、`visualization`、`case-analysis`）；`region-overview` 設計群島與路線 H 15／56，UI 完成，UI15 只在路線 H；`world-catalog` 的 UI15 完成並有連結，規劃中的範例改為 UX01；`world` 的 `ui-design` 是 `complete`；`webcode-capability` 的 `challenge-stages` 網頁課加上 UI15；`webcode-states` 改為「只有 UI12 與 UI15 強制或列出狀態」，逐項寫出 UI15 的三個部分（結帳頁的頁面 3 個 `state` 步驟、第一關 1 個、第五關 3 個）；`ui-capability` 寫出 UI15 的列、標題、模式、教的內容與島嶼完成；路由快照只多了 `ui-design-capstone`。`island-capabilities.json` 的 `ui-design` 由 `missing` 改為 `ready`：這個欄位的值只有 `ready`、`prepared`、`missing`（`scripts/curriculum-queue.ts` 的 `CapabilityStatus`），完整的島不會成為佇列的候選，所以對它只是表格裡「能力狀態」的標籤（`missing` 會顯示「缺少」）；資料裡沒有 `complete`，WEB、FE 等完整的島是 `ready`（DKR、CICD、KUB 維持 `prepared`，這次沒有改）。
- **E2E**：`e2e/curriculum.spec.ts` 的 UI 島列出 15 個連結、0 個規劃中。`e2e/case-analysis.spec.ts` 的個案迴圈以鍵盤走過 UI15 的分類（每則一個選單）與矩陣（每格一個選單），並斷言兩個練習的形狀；UI 設計島在群島總覽的卡片改為「已開放」（每一課都發布的島）。`e2e/webcode-lessons.spec.ts` 的面板迴圈走過 UI15 的五個頁面與五關（中階與進階、狀態切換器、兩種寬度、深色按鈕都由資料驅動）；新增一項以鍵盤走過五個關卡：End、Home（在頁面水合之前按也不會多走）、在「下一步」上按 Enter、最後一關「下一步」停用時焦點留在「上一步」、方向鍵、Shift+Tab 到「重來」再按 Enter；每一關的標題、目標、說明、用到的課、「✓ 完成」「▶ 目前」「待做」的數目都對，頁面上沒有反引號；UI15 是本島最後一堂（沒有下一堂、沒有規劃中），UI14 的下一堂是 UI15；15 堂都完成後課綱顯示「UI 設計島全部完成！」。375px 的測試涵蓋 UI01–UI15。
- **突變檢查**：暫時讓面板迴圈略過 UI15 第二關「讓三個區塊落在格線上」的 `margin`（寬版的邊界留在 32px；解答是 40px，格線從 40px 開始），桌機與手機都失敗於「ui15-x-grid solution」（看不到「全部通過。」）。spec 還原後與突變前的備份逐位元相同（`cmp`）。
- **載入**：`next build` 後，`.next/static/chunks` 的 96 個 chunk 與 UI-4 逐檔相同（檔名與 sha256）。`/`、`/curriculum`、`/regions/design`、`/learn/color-contrast`、UI01–UI14 與其他量測的頁面都 +0。UI15 的課程頁與 UI09 是同一組 15 個 script：2,755,200 raw（gzip 921,204／brotli 753,175）；互動視覺化的關卡元件本來就在課程頁共用的 chunk 裡，沒有新增。
- **驗證**：在任務指定的隔離副本上（不是 Git 工作目錄，沒有 Git 操作、沒有新增或升級套件；伺服器只在 E2E 時由 Playwright 在 port 3154 啟動，跑完已關閉）：`tsc --noEmit` 0 個錯誤；ESLint 0 個錯誤、12 個警告，都在這次沒有改的檔案（與 UI-4 相同的檔）；完整 Vitest（排除撰寫時的檢查 `tests/zz-*`）197 個測試檔、6,059 項：6,050 項通過、9 項略過（需要私有題庫）、0 項失敗；UI15 撰寫時的檢查 6 項通過（修正後的課程檔重跑）；`next build` 第一次就成功；E2E 先跑六個指定的 spec（桌機與手機）378 項：369 項通過、9 項略過、0 項失敗；再跑完整的 E2E 一次 992 項：687 項通過、303 項略過、2 項失敗，都是 `candidate-integration` 的 3D 測試（D.3-5c、D.3-6d，桌機），單獨重跑（`--workers=1`）仍然失敗，是 #36 已知、與 UI-4 和動工前相同的兩項。旗標開（`LOGIC_ISLAND_REGIONAL_WORLD=1`）的建置成功，`e2e/regional-world.spec.ts` 與 `e2e/island-interactions.spec.ts` 60 項：50 項通過、10 項略過、0 項失敗；之後重新以預設設定建置，初始 JavaScript 與第一次的 UI-5 建置逐檔相同。洩題掃描 `src`、`docs` 都沒有私有題目的內容；兩份進度文件重新產生並通過 `--check`。沒有執行：真機、Firefox、WebKit。
- **已知限制**：同 UI-3：有兩種練習的課程頁一律先列「設計練習」再列「個案分析練習」。
- **之後**：UI 設計島完成（15／15）。數位設計群島其他三座島（UX、IXD、DSY，共 41 堂）仍是規劃中，`island-capabilities.json` 都標為 `missing`。

## W18c 進階模式的 HTML 片段（2026-12-08）

- 為互動設計島的 D1（負責人 2026-12-08 核准：IXD 的學習者可以在漸進的模式下修改 HTML）加上的第三種練習設計 `{ mode: 'advanced', edit: 'html' }`：學習者在編輯器裡修改一個小頁面的 `index.html`，頁面的 `style.css`、`script.js` 是固定檔案；沒有面板與狀態，常見錯誤是檔案。和 W18b 一樣擴充 W18，沒有自己的階段編號。挑戰的起始檔案有 HTML 時，模式說明改為「依互動需求自己完成頁面」。
- 面板（W18、W18b）、W17、設計檢查與 UI 的課都沒有改；沙箱與內容安全政策不變。規則、介面、測試與限制見 [IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md) §2。

## W18d token 參照與選擇器範圍的 token（2026-12-09）

為設計系統島加的控制項，詳見 DSY-0 稽核（`docs/curriculum/DSY0_DESIGN_SYSTEMS_CAPABILITY.md`，PR #151）的 G1 與 G2。DSY03 的別名與 DSY04 的主題、品牌覆寫需要它。

**token 參照（`input: 'token'`）**

- 形狀：`{ input: 'token', values: ['--blue-300', '--blue-700'], names?: [...] }`。
- 值是列出的 token 名稱之一，寫出的 CSS 是 `var(--名稱)`；不在清單裡的值不寫。
- 名稱只能是 `--` 加字母、數字、`_`、`-`，所以值不能跳出宣告。
- 目標：
  - 一個 token（`:root` 或選擇器裡的自訂屬性），也就是語意 token 指向基礎 token；
  - 或一條規則的顏色、長度、`font-weight`、`font-family`，也就是元件跟著 token。
- 面板沿用 `ChoiceField` 的原生下拉選單，選項顯示 `var(--blue-700)（品牌藍）`；參考解答一樣顯示名稱。

**選擇器範圍的 token**

- `{ selector, property: '--名稱' }`：一條規則裡的自訂屬性，例如 `[data-theme="dark"] { --color-surface: …; }`。任何種類的控制項都可以。
- `designCss` 照常先寫 `:root`，再依控制項順序寫各條規則。所以面板裡的主題規則在 `:root` 之後；兩者特異度相同，後寫的勝。

**驗證器**（`controls.ts`）

- 2–12 個不同的名稱，名稱可附中文名。
- 一個 token 不能列出自己。
- 所有 token 控制項不論怎麼選都不能形成循環。
- 每個可選的 token 都由頁面宣告（HTML 裡有 `--名稱:`）或由控制項設定。
- 一個被設定的 token 要有人用：頁面寫了 `var(--名稱)`，或有 token 控制項可以指向它。訊息沿用 W18 原本的文字。
- 瀏覽器裡的「選擇器有對到元素」：只對設定 token 的規則，帶值的屬性選擇器（`[data-theme="dark"]`）改成找有這個屬性的元素（`[data-theme]`），因為頁面切換主題之前規則本來就對不到東西（`lesson.ts` `controlTargetProblems`）。

**檢查不需要新的階段**

- 別名和寫死的同一個色碼，計算後的外觀相同。
- 練習的步驟是：先 `click` 頁面自己的按鈕，它的 `script.js` 以行內樣式改一個基礎 token；再以 `style` 讀元件。
- 寫死的答案在這一步失敗。Chromium 測試對同一份解答做了「別名換成色碼」的對照。

**範圍**

- 既有種類的寫出方式完全不變。
- UI01–UI15、IXD01–IXD14 的 130 份面板 CSS（範例、起始、解答、每個錯誤答案）在改動前後逐字相同（隔離副本比對）。
- 沙箱、內容安全政策與檢查框架都沒有改。
