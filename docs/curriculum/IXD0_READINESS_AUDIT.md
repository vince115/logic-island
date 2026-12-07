# IXD 互動設計島：撰寫準備度稽核（IXD01–IXD14）

> 日期 2026-12-07。這是一份唯讀稽核：沒有改程式、沒有寫課、沒有執行測試、沒有啟動伺服器、沒有任何寫入的 Git 指令。
> 本文件不核准任何課程、引擎階段或決定。文中的「建議」只是稽核的意見，要由負責人與之後的設計文件決定。
>
> 2026-12-07 14:20 更新（主 Session）：稽核寫成之後，#118（W17，main `4d5b314`）與 #119（CA7、CA8、CA9 與練習板的載入，main `8f6f9d4`）已合併。所以下文標「在 PR」的 W17、CA7、CA8、CA9 現在是已建；CA4 在 PR #121，UI07–UI09 在 PR #120。影響：IXD09 的焦點外觀與 IXD14 的鍵盤關卡不再等 W17，IXD-2 不必再等 #118；其餘結論不變。D1、D2 仍待負責人決定。
> 2026-12-07 IXD-0：島嶼已登錄為 prepared（可撤回），IXD01–IXD05 有以 D1 建議預設為前提的暫定 `IXD_SHAPES` 列，G8、G4 的探針都通過；D1、D2 仍待負責人決定，D1 決定之前不寫課；見 [IXD0_INTERACTION_DESIGN_CAPABILITY](IXD0_INTERACTION_DESIGN_CAPABILITY.md)。
>
> 2026-12-07 IXD-1 規劃：IXD01–IXD03 不需要 HTML 修改，改為不等 D1 先寫；IXD04、IXD05 仍等 D1。課程實作矩陣與 D1、D2 的決定說明見 [IXD1_LESSON_MATRIX](IXD1_LESSON_MATRIX.md)。

> 2026-12-08 IXD-1b 準備：**負責人已核准 D1 與 D2**。D1 是漸進的 HTML 修改（進階模式修改 HTML 片段，以既有的編輯器實作 W18c，沒有建 G4 的選項控制項）；D2 是頁面層級的模擬加上真正的 `prefers-reduced-motion`（G3 不建新階段；G2 不做）。IXD04–IXD14 都有了 `IXD_SHAPES` 的列；本稽核 §2「今天能寫嗎」與 §3「需要負責人決定的」以 [IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md) §3 為準。

## 1. 目的與狀態

目的：逐課回答「互動設計島（`interaction-design`，前綴 IXD，14 堂）能不能用現在已建、或即將合併的引擎撰寫與發布；不能的話缺什麼」。

依據（實際讀過的檔案；路徑相對於稽核時的樹：main `b3bcb1f` 加 UI07–UI09（PR #120），除非另外註明；行號以該樹為準）：

- 藍圖：`src/content/world/planning-data.json`（島嶼說明 114–120 行；IXD01–IXD14 的列從 9287 行起，各列的 `lessonId` 在 9287、9313、9339、9367、9395、9421、9447、9475、9503、9529、9555、9581、9609、9635 行）。
- 能力文件：`docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md`（§1.3、§2.3、§3.7、§3.9、§6.1、§6.2a、§6.2b、〈W15／W16 實作紀錄〉、〈W18 實作紀錄〉、〈UI-0c 實作紀錄〉§2、§4.4、〈W18b〉、〈UI-2b 紀錄〉）、`docs/curriculum/WEB0_WEB_CODE_CAPABILITY.md`（§3 步驟與檢查、§8、§9）、`docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md`（§7 階段表）。
- W17：`docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md`〈W17 強制狀態（2026-12-06）〉（稽核時讀的是 W17 分支的版本，1238–1365 行；#118 已合併）。
- CA4：`docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md`〈CA4 對比查詢（2026-12-06）〉（稽核時讀的是 CA4 分支的版本，1095–1243 行；PR #121）。
- 程式：`src/content/curriculum/lessons.ts`、`src/content/curriculum/schema.ts`、`src/lib/webcode/lesson.ts`、`src/lib/webcode/controls.ts`、`src/content/world/labs.ts`、`src/content/world/activities.ts`；資料 `docs/curriculum/data/island-capabilities.json`；規劃 `docs/planning/R7_DESIGN_WEB_PLAN.md`、`docs/planning/ISLAND_TAXONOMY.md`、`docs/planning/MULTI_ARCHIPELAGO_IA_V2.md`。
- 已發布課程的內容檔 `src/content/curriculum/content/*.ts`（WEB、FE、RWD、MOB、UI01–UI09）。

### 1.1 引擎的現況（本稽核用的三種標記）

| 標記 | 意思 | 內容與證據 |
|---|---|---|
| 已建 | 在 `origin/main` | web-code：W1–W5、W7–W16、W18（含 W18b 關鍵字控制項）；case-analysis：CA1–CA3；model-diagram：MD1。證據：`lessons.ts:554`（`CASE_STAGES_BUILT = ['CA1', 'CA2', 'CA3']`）、`lessons.ts:667`（`WEB_STAGES_BUILT`），與本機的 `origin/main`（`b3bcb1f`，PR #117）內容相同，只差行號（554、659；以 `git show` 唯讀讀取，沒有 fetch） |
| 在 PR | 已完成、PR 開著、未合併 | W17 強制狀態（PR #118，`ui/w17-states`）；CA7 衍生欄、CA8 圖表、CA9 資料品質（PR #119，`mis/3a-engine`）；CA4 對比查詢（PR #121，疊在 #119、#120 之後）。UI07–UI09 在 PR #120 |
| 缺 | 沒有任何實作 | W6（從未建）、CA5、CA6、MD2–MD6；以及本稽核在 §3 指出的缺口 |

### 1.2 本島的前提

- 島嶼說明：可供性、表單、狀態、導覽、動效與無障礙原則，以原型測試迭代；「程式實作交給網頁與應用開發群島」（`planning-data.json:119`）。
- `island-capabilities.json:79-82`：`"capability": "case-analysis + a11y checks"`、`"status": "missing"`。
- UI0〈UI-0c 實作紀錄〉§2.4（UI0 918–920 行）：IXD 的「case-analysis ＋ a11y checks」就是已核准的 web-code ＋ case-analysis 配對；a11y checks 是 W5 的 `name`、`role`、`label`、`focus`、`tab`，加上 W15 非文字對比、W16 `distinct` 的 `nonColor`、`scale` 的 `:width`／`:height`，W17 之後加上強制狀態。IXD-0「不需要再改 `schema.ts` 的配對規則或課程頁」。配對規則見 `schema.ts:237`（`CASE_COMPANIONS`）、`schema.ts:239`（`WEB_CODE_ACTIVITIES`）、`schema.ts:691-693`。
- 跨島引用是單向的（`MULTI_ARCHIPELAGO_IA_V2.md:575`）：藍圖已刪除 IXD05→WEB04、IXD07→MOB02、IXD08→WEB13、IXD09→FE13、IXD10→MOB03 的建議連結。IXD 的 `recommended` 只能指向 UI、UX（例如 IXD01→UX01、IXD04→UI12、IXD08→UI10），反方向（WEB04、WEB13、FE07、FE13、RWD11、MOB02、MOB03、MOB05、MOB11、DSY07 建議 IXD）保留。指向未發布課的建議不擋驗證：`schema.ts:712` 接受 `outlinedLessonIds`（`lessons.ts:1105`，藍圖的每一堂）。
- 學習者不一定會 HTML 或 CSS：IXD 在設計區，和 UI 一樣不能以網頁群島的課為先修（UI0 §1.5）。UI 的負責人決定是入門課以控制項作答、不手寫 CSS（UI0 §6.2a 第 2 項）；W18 面板只產生 `style.css`，入門與中階「學習者不能手動編輯任何檔案」（`controls.ts:358`）。HTML 屬性沒有控制項：UI07 的 `lang` 以範例的 `observe` 與測驗教，而且「不能改用 `challenge` 來繞過」（UI0 §4.4，986 行）。本稽核假設 IXD 沿用同一個定位（推定；見 §3 D1）。
- 三種檢查分類（UI0〈W15／W16 實作紀錄〉§1，549–571 行）：A 客觀標準、B 本課規範、C 設計指引。`category` 只存在於 W15／W16 的設計檢查（`webcode/lesson.ts:159-176`、`747`）；W5 的 `name`、`role`、`label`、`tab`、`focus`、`headings`，以及 `box`、`text`、`attr`、`click` 都沒有分類欄位。case-analysis 的練習也沒有分類欄位。

## 2. 逐課對應（建議的 `IXD_SHAPES`，依 `UI_SHAPES` 的模式）

形狀依 `UI_SHAPES`（`lessons.ts:640-659`）：`{ blueprint, activity, capabilities, visualization, stages, modes }`。與 UI 不同的地方（推定）：配對已核准，而且島嶼宣告的能力本來就是 case-analysis ＋ a11y checks，所以 case-analysis 寫在主要能力，不做成 † 的 `optional`。三種合法組合（UI0〈UI-0c〉§2.2，902–909 行）：

- `['web-code', 'case-analysis']`，活動 `dom-explorer`：學習者在面板上修頁面，旁邊有個案練習。
- `['case-analysis', 'web-code']`，活動 `case-analysis`：以分類、排序、矩陣為主，web-code 只放範例頁（`observe`）。範例與練習是兩邊合計（`schema.ts:823`、`857`：至少 3 個範例、1 個練習），所以 web-code 只有範例是可以的（推定；配對課只有一邊有練習的頁面情況見 UI0 914 行）。
- `['web-code', 'case-analysis', 'visualization']`，活動 `challenge-stages`：綜合專題。

藍圖活動的處理（同 UI 與網頁群島的前例）：`case-study-board` 不登錄成課程活動（UI0 §2.3）；`mobile-nav-sim` 對到 `dom-explorer`（`lessons.ts:717`，RWD11、MOB02、MOB03 的做法），`/learn/mobile-ux` 是已實作的實驗（`labs.ts:69-72`）當延伸練習；`a11y-checker` 的實驗是 planned（`labs.ts:73-74`），WEB13、FE13、MOB11 都對到 `dom-explorer`（`lessons.ts:705`）。所以 IXD 不需要新登錄任何活動。

`modes`：Beginner 的課 `['beginner']`，Intermediate 的課 `['beginner', 'intermediate']`（UI-0c §3 依難度定模式的規則，937 行）；以 case-analysis 為主、web-code 只有範例的課，只在範例用到面板時才宣告模式；進階與挑戰模式不用（以上皆推定，同 UI12 之前的做法）。

| 課 | 藍圖活動（題型） | 建議的能力與課程活動 | 需要的引擎階段 | 引擎可檢查的部分（A／B／C） | 不能檢查、放課文或測驗 | 先修（建議） | 今天能寫嗎 |
|---|---|---|---|---|---|---|---|
| IXD01 可供性、訊號與回饋 | case-study-board（analysis） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner` | 已建：W1（`click` 後頁面自己的回饋文字）、W5（`role`）、W15、W16、W18、CA1。在 PR：W17（按下狀態的回饋，可選） | A：文字中的連結不只靠顏色（`distinct` 的 `nonColor`，1.4.1）、按鈕文字對比（`contrast`）。B：同一種可點元素的訊號一致（`same`；`cursor`、`text-decoration-line` 沒有控制項，以 token 設定，推定）；W17 後按下狀態看得出差別（`distinct`）。C：主要動作比次要明顯（`rank`）。個案：元素歸到「看起來可操作 × 實際可操作」（CA1 `classify`／`matrix`，答案是本課情境的規則，屬 B） | 使用者是否看得出能操作（要觀察或測試）；「0.1 秒內回饋」的感受（C，課文）；觸控裝置沒有滑過；真的游標 | 無（建議 UX01，規劃中的島） | 可以 |
| IXD02 心智模型與一致性 | case-study-board（analysis） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner` | 已建：W16（`same`）、W18、CA1 | B：同一產品裡同一動作的元件一致（`same`）。C：外部一致性、平台慣例。個案：不一致的互動歸到內部／外部一致性，心智模型與系統模型的落差配對（CA1 `classify`、`matrix`） | 使用者的心智模型本身（要研究）；平台慣例隨平台與版本改變 | IXD01 | 可以 |
| IXD03 原型：低擬真與高擬真 | case-study-board（design） | `['case-analysis', 'web-code']`，`case-analysis`（web-code 只放可點擊原型的範例頁） | 已建：CA1、CA2（擬真度的決策表，可選）、W1（範例頁的 `click` 與 `observe`） | B：依本課決策表，由「要驗證的問題」選擬真度（CA2 或 `choice`）；原型的熱點 × 目標畫面對應沒有死路（CA1 `matrix` 的限制，推定）；畫面順序（`order`）。C：擬真度的選擇是經驗法則 | 在設計工具裡實際做原型、紙上原型；原型有沒有回答問題（要測試）。「製作可點擊的流程原型」只能以結構化的對應表代替（§3 G4） | IXD01（建議 UX13） | 可以（有上述限制） |
| IXD04 錯誤預防與錯誤訊息 | case-study-board（design） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W1、W5（範例頁以 `attr` 讀 `aria-invalid`、`aria-describedby`）、W15、W16、W18、CA1、CA2。在 PR：W17（錯誤欄位的焦點外框，可選） | A：錯誤狀態不只靠顏色（`distinct` 的 `nonColor`，1.4.1）、錯誤文字對比（1.4.3）、錯誤欄位邊框 3:1（`contrast` 的 `part: 'border'`，1.4.11）。B：「先確認」或「可復原」依本課決策表（CA2：可逆性 × 代價）；錯誤訊息是否說出原因與解法（CA1 `classify`，本課規則）。C：語氣 | 學習者改寫的文字（不評分自由文字，SA0 §1.5 的政策）；`role="alert"` 的朗讀（WEB0 §8）；復原是否真的還原資料 | IXD02（建議 UI12，未發布、等 W17） | 可以 |
| IXD05 表單設計 | case-study-board（design） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W5（`label`）、W7（`widths`，可選）、W9（`box` 的 `from`、`op`）、W15、W16、W18、CA1、CA2 | A：`::placeholder` 與標籤的文字對比；必填標示不只靠顏色（`distinct` 的 `nonColor`）。B：標籤對齊（`align`）；單欄由上而下的順序（`rank` 依 `top`）；錯誤訊息離欄位不超過本課的距離（`box` 的 `from`，推定）；欄位取捨與驗證時機依本課的規則（CA1 `classify`、CA2）。C：只靠間距分組（`grouping`） | 填寫時間與錯誤是否真的減少（藍圖的 outcome，要使用者測試）；自動填入；手機鍵盤的種類；螢幕閱讀器念出的標籤。標籤與欄位的關聯只能在固定頁上 `observe`（學習者不改 HTML） | IXD04 | 可以 |
| IXD06 載入、空狀態與進度 | case-study-board（design） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W1、W2（`wait` 的虛擬時鐘）、W3（`fetch` 的延遲、失敗、空資料）、W5、W9、W15、W16、W18、CA1、CA2 | A：進度條填色對軌道 3:1（`contrast` 的 `against`，1.4.11）、狀態文字對比。B：骨架列與載入後的列等高（`scale` 的 `:height` 或 `box`）；載入、空、錯誤三種狀態看得出差別（`distinct`）；指示方式依本課決策表（CA2：等待長度 × 是否知道進度 → 轉圈、骨架、進度條、可取消）。空狀態有下一步的按鈕只能在固定頁 `observe`。C：0.1／1／10 秒的經驗值；空狀態的行動按鈕醒目（`rank`） | 感受到的等待時間；`role="status"`、`aria-live` 的朗讀（WEB0 §8 第 190 行）；真實網路；動畫的順暢度 | IXD01 | 可以。面板頁面可以有 `script.js`（`controls.ts:335`、`354`）；`setup` 由 `designExercise` 的 `...rest` 傳下去（`controls.ts:175-182`），推定可用，需在 Chromium 探針確認 |
| IXD07 導覽模式 | mobile-nav-sim（analysis） | `['web-code', 'case-analysis']`，`dom-explorer`（`/learn/mobile-ux` 為延伸練習），`beginner`、`intermediate` | 已建：W5、W7（`resize` 到 360 與 1280）、W9、W15、W16、W18、CA1、CA2 | A：「目前位置」不只靠顏色（`distinct` 的 `nonColor`）；導覽文字對比；手機導覽的目標至少 24×24（`scale` 的 `:width`／`:height` 與 `min`，有例外，見 §6）。B：模式選擇依本課決策表（CA2：目的地數量 × 使用頻率 × 裝置）；`aria-current` 只能在固定頁 `observe`。C：各模式的適用情境 | 使用者找不找得到路（要測試）；抽屜的焦點陷阱與真實螢幕閱讀器（實作在 MOB02、FE13）；手勢 | IXD02（建議 UX10） | 可以 |
| IXD08 無障礙原則：POUR 與 WCAG | a11y-checker（analysis） | `['case-analysis', 'web-code']`，`case-analysis`（同 UI10「以 case-analysis 為主」的列） | 已建：CA1、W5（範例頁的 `name`、`role`、`tab`、`headings`、`label` 事實）、W15、W16、W18（一題「只靠顏色」的面板修正）。在 PR：CA4（可選；對比的計算由 UI10 教） | A：只有量得到的部分：文字對比（1.4.3）、不只靠顏色（1.4.1）、非文字對比（1.4.11）。B：把問題清單歸到 POUR（CA1 `classify`；一個問題可能屬於兩個原則，要用 `accept`）；各準則的等級（`choice`，由資料表）。C：無 | 整體是否符合 WCAG；螢幕閱讀器的實際輸出；字幕品質；認知無障礙；「只靠聲音」只能以範例與分類教 | IXD01（建議 UI10，未發布、等 CA4） | 可以 |
| IXD09 鍵盤與螢幕閱讀器的使用情境 | a11y-checker（analysis） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W1、W5（`tab`、`focus`、`name`、`role`、`headings`）、W16、W18、CA1。在 PR：W17（焦點外框；「跳至主要內容」在焦點時出現；同一 PR 讓面板可以設 `outline-width`、`outline-color`） | A：焦點外框與相鄰背景 3:1（W17 之後，`contrast` 的 `part: 'outline'`）。B：外框至少 2px（`scale`，必須和 `contrast` 一起用，W17 §6，1331 行）；畫面順序跟著焦點順序（`rank` 依 `top`／`left` 加上 `tab` 與 `focus`，推定）；規劃焦點順序（CA1 `order`，部分順序）；元件的名稱與角色（CA1 `field`／`choice`，值來自範例頁 W5 的 `name`、`role`）。`tab`、`focus` 沒有分類 | 真的螢幕閱讀器念什麼（NVDA、VoiceOver、TalkBack 不同）；真的鍵盤（方向鍵只靠頁面自己的指令稿，WEB0 §8 第 192 行）；瀏覽器預設的焦點環（W17 不強制 UA 樣式，1334 行）；學習者自己「只用鍵盤完成任務」的過程（只能把一份測試紀錄拿來分類） | IXD08 | 部分：不含焦點外觀的部分今天可寫；建議等 W17 合併後一起寫 |
| IXD10 目標尺寸、Fitts 定律與手勢設計 | case-study-board（calculation） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W5、W7、W9（`pointer`、`box` 的 `op`）、W16（`scale`）、W18（`min-height` 沒有控制項，以 token 設定，推定）、CA1。在 PR：CA7（D／W 的比值，可選）。缺：Fitts 的 ID＝log2(D／W＋1)（推定 CA7 沒有對數：ca4 副本 UI0 1163 行描述 CA7「只有四則、百分比、分級與查表」） | A：目標至少 24×24（2.5.8，有間距等例外，只在頁面沒有例外時寫成 A，§6）；44×44 是 2.5.5（AAA）；有不需滑動的替代操作而且它能用（`pointer` 與 `click` 之後 `text`；2.5.1、2.5.7；這些檢查沒有分類）。B：本課採 44 或 48（平台指引）；相鄰目標的間距（`scale` 的 `column-gap` 等）。C：Fitts 定律的預測。個案：依 D／W 排難度（`rank`；ID 對 D／W 單調，排序相同） | 真的手指準確度；真的觸控與系統手勢的衝突；手勢是否被發現（要測試）；Fitts 的常數 a、b（要實測） | IXD01 | 可以（ID 的數值計算放在範例與測驗，§3 G5） |
| IXD11 動效：時間、緩動與減少動態 | case-study-board（design） | `['web-code', 'case-analysis']`，`dom-explorer`，`beginner`、`intermediate` | 已建：W1、W16、W18、CA1。在 PR：W17（檢查時讓強制引起的轉場立刻結束，W17 §2 第 1283 行；可選）。缺：時間值的範圍檢查（`scale` 只收 px 長度，UI0 633 行）；檢查裡切換 `prefers-reduced-motion`（WEB0 §8 第 196 行） | A：自動播放超過 5 秒的動態可以暫停（2.2.2；`click` 之後 `style` 的 `animation-play-state`，推定；這些檢查沒有分類）。B：減少動態時不位移，以頁面固定的 `data-motion` 開關代替偏好（UI13 以 `data-theme` 代替 `prefers-color-scheme` 的前例，UI0 §2.2 UI13）；轉場只動 `opacity`、`transform`（`style`）；時長在本課範圍內（缺，§3 G2）。C：動效的目的與緩動（CA1 `classify`） | 真的系統偏好；前庭不適；順暢度與畫格率；緩動的觀感 | IXD06 | 部分：不建新引擎時，時長只能用個案與測驗，減少動態以 `data-motion` 代替（§3 G2、G3、D2） |
| IXD12 原型測試與迭代 | case-study-board（case-study） | `['case-analysis']`（可加 web-code 放兩版原型的範例頁），`case-analysis` | 已建：CA1。在 PR：CA7（成功率的百分比）、CA8（圖表），都可選 | B：測試計畫完整（每個假設都對應任務與量測，`matrix` 的限制）；由虛構的測試紀錄算完成數、錯誤數（`count`、`sum`）；迭代紀錄排序（`order`）。C：嚴重度評等（啟發法） | 找真的使用者測試；質性洞察；5 人樣本的統計意義 | IXD03（建議 UX14） | 可以 |
| IXD13 介面文案與微文案 | case-study-board（design） | `['case-analysis', 'web-code']`，`case-analysis` | 已建：CA1、W5（範例頁的 `name`、`text`） | A：範例頁上的 2.5.3（名稱包含看得到的文字），只能 `observe`。B：用語表的一致（CA1 `matrix` 或 `select`）；按鈕文字是否說出動作（`classify`，本課規則）。C：語氣（答案標明是指引） | 學習者自己改寫的文字（不評分）；可讀性；在地化；理解度 | IXD04 | 可以 |
| IXD14 綜合專題：可存取的互動原型 | challenge-stages（design） | `['web-code', 'case-analysis', 'visualization']`，`challenge-stages` | 已建：W2、W3、W5、W7、W9、W15、W16、W18、CA1、CA2。在 PR：W17（必要：鍵盤焦點的關卡） | 五關（推定）：任務流程與狀態（`matrix`）→ 表單與錯誤（面板）→ 鍵盤與焦點（W5 加 W17）→ 載入與空狀態（W2、W3）→ 測試資料與迭代；「互動規格」是可檢查的矩陣，同 UI15 的 † 設計說明 | 用真的輔助科技檢查；真的使用者測試 | IXD05、IXD09、IXD12 | 不能（W17 在 PR；依編號排在最後） |

小計（以 `origin/main` 已建的引擎為準）：

- 形狀完整、今天可寫：11 堂，IXD01–IXD08、IXD10、IXD12、IXD13。
- 今天可寫但有一部分只能放課文或測驗：IXD09（焦點外觀等 W17）、IXD11（時長範圍與真正的減少動態偏好）。
- 今天不能寫：IXD14（W17）。
- 依編號連續發布時，不等任何 PR 就能連續發布的是 IXD01–IXD08；IXD09 之後建議等 W17 合併。

## 3. 缺口

依影響排序。每項寫出最小的補法、需要的課、是否非補不可。

### G1. W17 強制狀態（在 PR #118）

- 補法：合併 #118，不需要另做（W17 紀錄 1238–1365 行；`WEB_STAGES_BUILT` 加 `W17`，W17 分支的 `lessons.ts:659`）。同一 PR 讓面板能設 `outline-width`、`outline-color`（W17 §5，1313 行）。
- 需要的課：IXD14（必要）；IXD09（焦點外觀，建議）；IXD01、IXD04、IXD11（可選：按下的回饋、錯誤欄位的焦點、滑過的轉場）。
- 非補不可嗎：IXD14 是。IXD09 可以不用，焦點外觀改成課文加「在預覽裡自己按 Tab 看」（WEB0 §8 第 193 行原本的做法）；但焦點看得見是鍵盤使用的核心，建議等它。不是新能力，不需要負責人決定。

### G2. 時間值的檢查與控制（缺）

- 現況：W16 的 `scale` 只接受 px 長度（UI0 633 行：「計算值必須是 px 長度…否則不通過」），`transition-duration` 的計算值是 `0.2s`，所以「時長在範圍內」無法檢查；`style` 只比等於或包含，等於會拒絕其他正確的設計，違反「期望值一律是範圍、尺度或相對關係」（UI0 §2.2）。W18 的長度單位只有 `px`、`rem`、`em`、`%`（UI0 W18 §2，719 行），沒有 `ms`。
- 最小補法：`scale` 對 `transition-duration`、`transition-delay`、`animation-duration` 接受時間值，換算成毫秒比較（例如 `per: 'ms'`），分類只允許 B 或 C。控制項可以先不加：以沒有單位的 `number` 控制項設 token（`--dur`），固定 CSS 寫 `transition-duration: calc(var(--dur) * 1ms)`（推定可行，需在 Chromium 探針確認計算值；token 規則見 `controls.ts:238` 與 UI0 1159 行）。緩動可以用關鍵字 token（`ease-out` 這類「單一關鍵字」），`cubic-bezier()` 不行。
- 需要的課：IXD11（IXD06 不需要）。
- 非補不可嗎：不是。IXD11 可以把時長與緩動放在個案（把轉場歸到「太快、合適、太慢」，標明是指引 C）與測驗，web-code 只檢查減少動態的狀態與轉場的屬性。若希望 IXD11 有「設計時長」的面板練習，才需要這個小擴充。屬工程決定（符合「只做目前課綱要用的」），負責人知悉即可。

### G3. 減少動態偏好的切換（缺）

- 現況：檢查裡不能切換 `prefers-reduced-motion`（WEB0 §8 第 196 行；RWD07 也明說，`RWD07.ts:9`）。UI0 §3.7（375 行）寫到「之後若 DSY04 或 IXD 需要，可以用同 W17 的手法改寫媒體查詢，另案評估」。
- 最小補法：不建引擎，沿用 UI13 的 `data-theme` 前例：固定頁面有一個按鈕把 `<html>` 設成 `data-motion="reduce"`，同一組宣告同時寫在 `@media (prefers-reduced-motion: reduce)` 與 `[data-motion="reduce"]` 下，檢查走後者，課文說明真正的偏好要學習者在自己的系統設定裡確認。另一個選擇是新的引擎階段（例如以 W17 的樣式表改寫讓那個媒體查詢在檢查裡成立），這是新階段。
- 需要的課：IXD11。
- 非補不可嗎：不是，建議以課文加 `data-motion` 處理。是否需要真正的偏好模擬由負責人決定（§3 D2）。

### G4. 頁面的 HTML 層級修改（沒有控制項）

- 現況：W18 只產生 `style.css`；入門與中階的練習不能手動編輯任何檔案（`controls.ts:358`）；HTML 屬性沒有控制項，UI07 的 `lang` 以 `observe` 與測驗教（UI0 986 行、W18b §6 第 1205 行）。所以標籤、無障礙名稱、`aria-*`、DOM 順序、按鈕與錯誤訊息的文字，學習者在 IXD 都改不到。
- 受影響的課：IXD04（訊息文字、`aria-describedby`）、IXD05（標籤、欄位）、IXD08（名稱）、IXD09（焦點順序、跳至主要內容）、IXD13（文案）、IXD14。
- 最小補法：不建引擎。固定頁面上的事實用範例的 `observe`（W5 的 `name`、`role`、`label`、`tab`、`focus`、`headings`），判斷用 case-analysis（找出有問題的元素：`classify`；規劃順序：`order`；選出好的改寫：`choice`；用語對應：`matrix`），能以 CSS 表達的修正（對比、不只靠顏色、焦點外觀、目標尺寸、版面順序）才用面板。
- 另一個選擇：W18 新增「屬性或文字的選項控制項」（從課程列出的值裡選一個，寫進 HTML），這會改變「設計狀態只產生 CSS」的模型（UI0 W18 §3），是新的擴充，需要負責人決定（§3 D1）。不建議現在做。
- 非補不可嗎：不是，前提是負責人確認 IXD 和 UI 一樣不讓學習者手寫 HTML。

### G5. Fitts 定律的數值計算（缺）

- 現況：CA1 的查詢只有 `cell`、`sum`、`count`、`rank`、`select`（SA0 §7 第 409 行、§17.8）；CA7（在 PR）是四則、百分比、分級與查表，沒有對數（推定，依 ca4 副本 UI0 1163 行的描述）。
- 最小補法：不建。ID 對 D／W 單調，所以「排出難度」用 D／W 排序即可（CA7 的除法，或作者給的欄位加 `rank`）；ID 的算法放在範例與測驗。若一定要引擎算出 ID，在 CA7 的衍生欄加一個 `log2`。
- 需要的課：IXD10。非補不可嗎：不是。

### G6. CA7 衍生欄與 CA8 圖表（在 PR #119）

- 用途：IXD10 的 D／W、IXD12 的成功率與圖表。只用 CA1 時以 `count`、`sum` 處理絕對數字。
- 非補不可嗎：不是。不需要負責人決定。

### G7. W5 無障礙檢查沒有 A／B／C 分類（缺）

- 現況：`category` 只在 W15／W16 的檢查（`webcode/lesson.ts:159-176`、`747`）。W5 的 `name`、`role`、`label`、`tab`、`focus`，以及 `box`、`click`、`text`、`attr` 都沒有；設計檢視只在有分類的檢查前顯示標籤（UI0 W18 §9 第 853 行）。
- 最小補法：不補，把它在做什麼寫在 `label` 與解說裡（例如「按鈕有無障礙名稱（本站簡化的規則；不代表螢幕閱讀器的輸出）」）。若要補，只允許 B（本課的檢查），不建議讓這些檢查標成 A：W5 是簡化的規則（WEB0 §8 第 190、194 行），標成「標準」會誇大（§6）。
- 需要的課：IXD04、IXD05、IXD07–IXD10、IXD13、IXD14。非補不可嗎：不是。

### G8. W18 控制項的覆蓋（以 token 代替，推定可用）

- IXD 會用到但沒有直接控制項的屬性：`text-decoration-line`、`cursor`、`display`、`min-width`、`min-height`、`border-*-width`、`order`、`transition-*`（`CONTROL_PROPERTIES`，`controls.ts:33-40`；`outline-*` 由 W17 的 PR 加上）。
- 最小補法：每一種都以 token 處理：控制項設 `:root` 的自訂屬性，固定 CSS 寫 `屬性: var(--x)`（UI02 的 `order: var(--buy-order)` 是已發布的前例，UI0 983 行）。長度用 `length`／`scale`，關鍵字用 `keyword` 的「單一關鍵字（a–z 與 -）」（`controls.ts:238`）。多值與函式（`cubic-bezier()`、`translateY(…)`）不行。
- 非補不可嗎：不是；IXD-0 時以 Chromium 探針確認上面每一種寫法（推定，未驗證）。

### G9. 其他確認過「不需要」的

- 新的課程活動：不需要（§2 開頭的對應）。`a11y-checker` 實驗維持 planned；IXD08、IXD09 發布後，實驗清單與相關測試的連結數可能改變（推定，依 UI-2a 對 `/learn/css-grid-playground` 的紀錄，UI0 1239 行）。
- model-diagram（MD2–MD6）：不需要。IXD03、IXD07、IXD14 的流程以 `order` 與 `matrix` 表達；使用者流程圖屬 UX（SA0 §3 的 SA14 列用 MD5）。
- CA4（在 PR）：只有 IXD08 可選。CA5、CA6：不需要。
- `schema.ts` 的配對規則與課程頁：不需要改（UI0 920 行）。

### 需要負責人決定的

- D1（G4）：IXD 是否沿用 UI 的學習定位（學習者以控制項作答、不手寫 HTML 或 CSS；語意與文案以觀察與個案教）。建議：沿用。若負責人希望學習者親手修 HTML 的語意，需要新的 W18 擴充（屬性或文字的選項控制項），要另寫設計。
- D2（G3）：IXD11 的減少動態是否接受 `data-motion` 代替加課文說明，或要求新的偏好模擬階段。建議：接受代替。
- 只需知悉：G2 的時間值檢查是小的工程擴充，只有 IXD11 的面板練習要用；IXD03 的「製作可點擊原型」以熱點對應表代替，符合已核准的「結構化編輯器、不做畫布」，不需要決定。

## 4. 與已發布課程的重疊

原則：IXD 教的是設計決定與判斷；已發布的網頁群島課教實作。IXD 的 `recommended` 不能指向 WEB、FE、RWD、MOB（§1.2），所以對它們只能在課文提及（推定，依 UI0 §6.2b「交叉參照 RWD、MOB」的做法）；它們本來就建議回 IXD。可以寫進 `recommended` 的只有 UI、UX。

| IXD 的課 | 已發布的課與內容（證據） | IXD 應該做的 |
|---|---|---|
| IXD01、IXD02、IXD04 | UI01 的四個判準（清楚、一致、效率、回饋），以及「與其事先多問一次，不如讓讀者事後可以復原（undo）」（`UI01.ts:425`）；MOB01 破壞性操作「執行前再確認一次」（`MOB01.ts:756`） | 回饋、一致性與復原的「判準」不重教，引用 UI01；IXD01 深入可供性與訊號的區分，IXD02 深入心智模型，IXD04 把「確認或復原」做成決策表 |
| IXD04、IXD05 | WEB04 標籤與原生驗證（motivation）；FE07 錯誤訊息標在欄位旁（`FE07.ts:341`）；WEB13 `role="alert"`、`aria-invalid` 與取回焦點（`WEB13.ts:298`）；MOB05 行動表單、錯誤放在欄位旁（`MOB05.ts:785`）；UI03 只靠間距把表單分組（UI0 §2.2 UI03）；UI01 的註冊表單 | 不教 `required`、`aria-*` 的寫法與受控元件；只教欄位取捨、順序、驗證時機與訊息位置的決定。分組直接引用 UI03（建議），錯誤狀態的視覺引用 UI12（藍圖已建議，未發布） |
| IXD06 | FE08 的 `載入中…` 與狀態（`FE08.ts:151`）；WEB10、WEB11 的載入提示；FE14 的 `aria-busy` 與串流（FE14 檔頭註解） | 不教非同步程式；只教「等多久用哪種指示」、空狀態與進度的設計 |
| IXD07 | MOB02 分頁列、抽屜、底部面板的實作（motivation）；RWD11 響應式導覽與收合選單（motivation）；WEB15 地標與 `aria-current`（`WEB15.ts:704`）；UI05 麵包屑對齊格線（`UI05.ts:227`）；FE13 分頁元件的 roving tabindex；實驗 `/learn/mobile-ux`（`labs.ts:70`） | 只教選擇模式與「你在哪裡」；實作與鍵盤模式交給 MOB02、RWD11、FE13；實驗當延伸練習 |
| IXD08 | WEB13 語意 HTML 與 ARIA（motivation、`WEB13.ts:1044` 的 tabindex）；FE13 自動與手動測試的分工（檔頭註解）；MOB11 行動無障礙；UI09 狀態不只靠顏色（UI0 §2.2 UI09）；UI10 對比（未發布，藍圖已建議）、UI11 替代文字（未發布） | 只教 POUR 的架構與準則的等級，用分類練習；對比計算引用 UI10，不重算 |
| IXD09 | WEB02、WEB15 的「跳到主要內容」與地標（`WEB02.ts:284`、`WEB15.ts:704`）；WEB13 的 Tab 順序；FE13 對話框與分頁的焦點管理；MOB11 用手機的螢幕閱讀器聽一遍並照測試腳本記錄（motivation）；UI12 焦點外框（未發布，等 W17） | 只教使用情境、焦點順序的規劃與「名稱與角色」的觀念；不教 `tabindex` 與 ARIA 的寫法；真機測試的做法引用 MOB11 |
| IXD10 | MOB03 觸控目標 44px、擴大點擊區域、`touch-action`（`MOB03.ts:401`、`296`）；MOB01 目標太小的檢查表（`MOB01.ts:822`）；MOB11 拖曳的替代 | 只教 Fitts 定律、目標尺寸的依據與手勢的可發現性；實作引用 MOB03 |
| IXD11 | RWD07 說明偏好不能在預覽與檢查裡切換（`RWD07.ts:9`）；MOB10 把 `prefers-reduced-motion` 放在效能與省電裡（`MOB10.ts:8`） | 只教動效的目的、時間與減少動態的設計；媒體查詢的寫法引用 RWD07、MOB10 |
| IXD13 | UI01 按鈕文字說出結果；WEB13 無障礙名稱 | 不重教「按鈕文字說出結果」，延伸到全產品的用語表與語氣 |
| IXD12 | 沒有已發布的課；UX14（可用性測試，規劃中）是藍圖的建議 | 只教原型測試與迭代紀錄，不展開研究方法，留給 UX14 |

另外：IXD01 是本島第一課，學習者不一定上過 UI 島，IXD01 要自己說明設計控制面板怎麼用（推定）。

## 5. 建議的批次

課程編號即位置（`validateCurriculum` 要求 01..n 連續），一批最多五堂。

| 批次 | 課 | 先建或先等 | 島內先修是否在批次之前或之內 |
|---|---|---|---|
| IXD-0 | 無 | 登錄：`PREPARED_ISLAND_IDS`（`schema.ts:114`）、`ISLAND_PREFIX` 加 `IXD`（`schema.ts:124-126`）、`units.ts`、`IXD_SHAPES` 與 `ixdFromBlueprint`（重用 `UI_STAGE_FAMILIES`，`lessons.ts:669-672`）、`island-capabilities.json` 改為 `prepared`；G8 的 token 寫法與 G4 的 `setup` 傳遞以 Chromium 探針確認。不需要新引擎 | — |
| IXD-1 | IXD01–IXD05 | 無（只用已建的 W1–W5、W7、W9、W15、W16、W18、CA1、CA2） | 是：IXD02←IXD01、IXD03←IXD01、IXD04←IXD02、IXD05←IXD04 |
| IXD-2 | IXD06–IXD10 | 建議先等 #118（W17）合併，IXD09 才能含焦點外觀；#119（CA7）可選 | 是：IXD06←IXD01、IXD07←IXD02、IXD08←IXD01、IXD09←IXD08、IXD10←IXD01 |
| IXD-3 | IXD11–IXD13 | D2 的決定；G2 若要做，在這批之前 | 是：IXD11←IXD06、IXD12←IXD03、IXD13←IXD04 |
| IXD-4 | IXD14 | W17 已合併（綜合專題單獨一批，同 UI-5、RWD12、MOB13） | 是：IXD05、IXD09、IXD12 |

- 今天可以開始的第一批：IXD-0 的登錄之後接 IXD-1（IXD01–IXD05）。不需要新引擎、不需要等任何 PR；D1 的確認最好在寫 IXD04、IXD05 之前。
- IXD11 卡住 IXD12、IXD13 的發布（編號連續）。如果 D2 遲遲未決，IXD11 照 §2 的「部分」形狀發布（`data-motion` 代替、時長在個案），不建新引擎。
- 島嶼的位置：IXD 不依賴 UX 的任何課才能發布（沒有島外的必要先修），UX 島的能力缺口（`island-capabilities.json:75-78`）不擋 IXD（推定）。

## 6. 風險

特別是檢查可能誇大無障礙程度的地方。

1. 「鍵盤可以操作」只被模擬證明。`tab` 是本站的 Tab 模型（WEB0 §3 第 62 行：正數 `tabindex` 在前、略過停用與隱藏，沒有瀏覽器介面那一站）；`key` 只模擬 Enter／Space、隱式送出與 Escape，方向鍵只靠頁面自己的指令稿（WEB0 §8 第 192 行）；W17 強制 `focus-visible` 不移動焦點、只讓樣式成立（W17 §2 第 1282 行、§6 第 1332 行）。所以「強制焦點時外框夠粗夠亮」不等於「鍵盤使用者看得到焦點」，更不等於「鍵盤可以完成任務」。用語要寫成「在本站模擬的 Tab 順序中」「強制鍵盤焦點時」，解說要求學習者在預覽裡自己按 Tab。
2. 焦點外框的假通過與假失敗。`outline-style: none` 時 `outline-width` 仍是指定值或 3px（W17 §6 第 1331 行），只檢查粗細會讓沒有外框的元素通過，所以 `scale` 一定要和 `contrast` 的 `part: 'outline'` 一起用。反過來，只靠瀏覽器預設焦點環的頁面在檢查裡會失敗（UA 樣式不會因強制出現，1334 行；`outline: auto` 是無法判定，UI0 649 行），雖然在真的瀏覽器裡看得到：課文要說明這是檢查的限制，不是頁面一定錯。另外，焦點外框 3:1 標成 A 依的是 1.4.11；2px 是本課規範（B），不要說成 2.4.7 或 2.4.13 的要求。
3. 名稱與角色不是螢幕閱讀器的輸出。W5 的 `name`、`role` 是規則的簡化版（WEB0 §8 第 190、194 行：`li`、CSS 產生的內容、隱藏的 `aria-labelledby` 都和 Chromium 不同），即時區域的朗讀檢查不到。IXD09 的個案題問「名稱與角色」，不要問「螢幕閱讀器會念出哪一句」（各家說法不同）；W5 檢查不要標成 A（§3 G7）。
4. 目標尺寸的「標準」有例外。WCAG 2.5.8（24×24）有間距、行內、使用者代理控制與必要的例外；`scale` 的 `min: 24` 標成 A 時，不通過的目標在真實準則下可能仍然合格。只在課程頁面刻意沒有這些例外時標 A，訊息與解說說明例外；44、48 是平台指引或 2.5.5（AAA），寫成 B 或 C。2.5.8、2.5.7 是 WCAG 2.2 才有的準則，UI0 的「不寫版本」只針對對比門檻（UI0 §6.1），IXD08 講準則時要寫出版本（推定的撰寫守則）。
5. 「通過所有檢查」不等於符合 WCAG。自動檢查只涵蓋一小部分（FE13 已教自動與手動的分工）。IXD08 的每個練習與解說都要寫明：分類練習與頁面檢查是學習的必要條件，不是稽核結果；同 UI0 §1.3「通過檢查是好介面的必要條件，不是證明」。
6. 經驗法則被當成答案。IXD 很多個案的「正確答案」來自本課的決策表（擬真度、確認或復原、驗證時機、導覽模式、載入指示、嚴重度、動效時長）。題目要寫「依本課的決策表」「依本課的模型」（同 UI02 的「是模型不是定律」，UI0 1024 行），解說列出其他合理的選擇；case-analysis 沒有分類欄位，B、C 的性質要寫在題目文字裡。POUR 的分類要允許一個問題屬於兩個原則（CA1 的 `accept`）。
7. 減少動態的代替不是偏好本身。`data-motion` 開關證明的是頁面的那一條規則，不證明作業系統的設定會生效（§3 G3）。2.3.3 是 AAA，不要把「沒有減少動態」說成違反 AA。
8. Fitts 定律是模型。不要把 ID 或預測時間說成精確值；常數要實測，公式有幾種寫法（§3 G5）。
9. 測試資料是虛構的。IXD12 的成功率、錯誤數來自示意資料，課文要標明；5 位使用者的結果不談統計顯著。
10. 對比的近似與無法判定（UI0〈W15／W16〉§5）：背景只從 DOM 祖先合成、重疊元素無法判定、只讀 sRGB。IXD 頁面若用浮動的徽章、骨架的漸層動畫、半透明遮罩，檢查會「無法判定」；骨架畫面請以純色示範。
11. 隱藏分頁的第一次檢查（UI0 871 行，既有問題）：瀏覽器面板隱藏時，頁面載入後第一次的設計檢查會回報「沒有畫出來」。IXD 用到大量設計檢查，建議在 IXD-1 之前修（`frame.ts` 加 `void frame.offsetWidth;`，UI0 的建議），否則學習者切分頁時可能誤判。
12. 共用模組的單一寫入者：`src/lib/webcode/` 與 `src/lib/case/` 同一時間只由一個 Session 修改（UI0 §6.1）。G2 的擴充若要做，要排在 #118、#119 與 CA4 合併之後。
13. 本稽核沒有執行任何測試；標「推定」的寫法（token 代替的屬性、`setup` 在面板練習裡、`calc(var(--dur) * 1ms)`、`matrix` 的限制表達「沒有死路」、`animation-play-state` 的檢查）都要在 IXD-0 以 Chromium 探針確認。
