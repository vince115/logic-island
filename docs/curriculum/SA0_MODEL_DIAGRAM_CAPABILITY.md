# SA-0：系統分析與設計島的 `model-diagram` 與 `case-analysis` 課程能力（設計）

> **2026-12-06：產品負責人已決定 §14.1 的四項（見 §14.1a）**，SA06 起的 model-diagram 可以開始實作。

> **MD7 已實作**（2026-12-12）：網站地圖（頁面的樹、三層以內、每頁一個上層），見文末 §30。這是 UX 研究島 UX10、UX15 的引擎；**還沒有課用到它**。還沒有建的只剩 CA5 與 CA11。
>
> **CA6 已實作**（2026-12-12）：要徑法（最早、最晚、浮時、要徑）、「如果多幾天」的比較、甘特圖、可以改天數的探索器、速度與還要幾個 Sprint，見文末 §28。用到它的 SA17 與其後的 SA18–SA20 已經寫好（SA-5、SA-6，§29），**系統分析與設計島 20 堂全部寫完**。
>
> **MD6 已實作**（2026-12-12）：架構圖（元件與連接器、分層、五種風格的規則）、C4 的脈絡圖與容器圖、改動一個元素會影響誰，見文末 §26「MD6 實作紀錄」。用到它的 SA12–SA16 已經寫好（SA-4，§27）。MD1–MD6 至此全部建好。

> **MD5 已實作**（2026-12-11）：活動圖與狀態圖，見文末 §24「MD5 實作紀錄」。SA10 已由 SA-3a 發布（§25）。

> **MD3 已實作，並補上依賴矩陣**（2026-12-11，ENG-MD3）：類別圖記法、成員庫、多重性與 program-code 配對見文末 §21；MD3–MD6、CA4–CA6 與 SA08–SA20、UX 各課的實際依賴見 §20。**引擎階段建好不等於課程已解鎖或已完成**：這次沒有發布任何課，SA 仍是 7／20。

> **MD2 已實作**（2026-12-09）：流程核心、BPMN（池與泳道）、DFD（層級、編號、平衡與 `refines`）、分層排版、`process-model` 活動與 SA07 的 `SA_SHAPES` 列，見文末 §19「MD2 實作紀錄」。SA07 這堂課、MIS04／MIS08 的 BPMN 增補（1.1.0）與 MD3–MD6 都還沒有做。

> **SA-0b（MD1）已實作**（2026-12-06）：`model-diagram` 的核心與使用案例記法、`uml-designer` 活動、SA06 的 `SA_SHAPES` 列，見文末 §18「MD1 實作紀錄」。**SA-2a 已發布 SA06**（批次 66，§18.10）。MD2–MD6、program-code 配對（§14.1a 第 1 項，留給 MD3）與 SA07 以後的課都還沒有做。
>
> **SA-0a 已實作**（登錄與 `case-analysis` 的 CA1–CA3，見文末 §17「SA-0a 實作紀錄」）；`model-diagram`（MD1–MD6）、CA4–CA6 與 §14.1 的四項決定仍未進行。**SA-1 已發布 SA01–SA05**（島嶼開放，見 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)；兩個引擎修正見 §17.10）。以下 §0–§16 是原本的設計，未改寫。
>
> **CA4（對比）已由 UI-3 實作（2026-12-06）**：`contrast` 查詢與 `CaseTable.colors`，見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈CA4 對比查詢（2026-12-06）〉；SA14 直接沿用（它另外還要 MD5）。
>
> 2026-12-04。**設計文件，尚未實作**：本階段只有這份文件，沒有程式、課程、套件、旗標或 3D 的改動。依據是 `nav/unified-sidebar`（HEAD `0849c3f`，含工作目錄的未提交修改）的檔案副本，文中的路徑都是實際讀過的檔案。目標：讓系統分析與設計島（`systems-analysis`，前綴 SA，20 堂）可以撰寫、驗證、發布，並讓管理資訊系統島（MIS）與 UX 研究島（UX）之後重用同一套能力。之後的進度與下一批由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。

## 0. 摘要

- 新增兩個能力，可以同課宣告：
  - **`model-diagram`**（`content.models`）：本站自己的 UML、DFD、BPMN 與架構圖**子集**（§5.2），以**有型別的圖**表示（節點、邊、群組）。學習者用**結構化編輯器**（原生表單控制項，不拖曳）從練習的詞庫組出圖；本站自己的 SVG 畫出，旁邊是看得見的文字版；依**結構**確定性地檢查（記法規則、練習的斷言、狀態機與訊息順序的執行），失敗時說出哪一條規則、哪些元素。
  - **`case-analysis`**（`content.cases`）：情境資料（表格、卡片）、決策表與固定算術規則的計算（財務、要徑、速度、涵蓋率、對比）；練習是分類、排序、矩陣、決策表與數值，答案一律由資料算出。
- **SA01–SA05 不需要畫圖**，需要的是 `case-analysis`；所以 SA-1 只用 CA 階段，圖的階段從 SA-2 才用到。
- 逐課對應 `SA_SHAPES`（§3）：16 堂用新能力；SA11、SA13、SA16、SA19 的藍圖題型本來就是寫程式，沿用 `program-code`（同 PL 島）。標 † 的 6 堂在負責人同意「program-code 可以與新能力同課」（§4.2）時多出圖或個案練習，不同意也能發布。
- 引擎階段 `MD1`–`MD6`（圖）、`CA1`–`CA6`（個案）；批次 SA-0（登錄、CA1、MD1）、SA-1（SA01–SA05）、SA-2（SA06–SA09）、SA-3（SA10–SA14）、SA-4（SA15–SA19）、SA-5（SA20）。
- 不新增執行期套件；沒有亂數；數字一律是整數或精確有理數運算，規則寫在本文件。
- 需要產品負責人決定的四件事在 §14.1。

## 1. 目的與範圍

### 1.1 學完這座島要能做到

| 領域 | 能做到的事 | 課 |
|---|---|---|
| 需求 | 從訪談逐字稿整理需求候選並標出衝突；寫出可驗證、可排序、可追溯的需求與使用者故事 | SA04、SA05 |
| 流程 | 畫出平衡的兩層 DFD；畫出有泳道、閘道成對的 BPMN | SA07 |
| UML 結構 | 使用案例圖與使用案例描述；含多重性、聚合／組合、繼承的類別圖 | SA06、SA08 |
| UML 行為 | 由使用案例推出循序圖並補齊類別的操作；活動圖；找出狀態機的不可達狀態與未處理事件，以事件序列模擬合法與非法的轉移 | SA09、SA10 |
| 設計與架構 | 依品質屬性選架構風格並畫出元件與連接器；C4 脈絡圖與容器圖、ADR；設計原則與模式 | SA11–SA13、SA15 |
| 品質 | 等價類別、邊界值、決策表與分支涵蓋 | SA16 |
| 專案 | 回收期、ROI、NPV；WBS、要徑、浮時、速度與風險排序 | SA03、SA17 |
| 上線與維護 | 轉換策略的風險、上線檢查清單、回復條件；影響分析與技術債排序 | SA18、SA19 |
| 整合 | 從需求、模型、架構到測試與上線計畫保持一致 | SA20 |

### 1.2 為什麼靜態頁面與選擇題不夠

- 藍圖（`src/content/world/planning-data.json` 的 `plannedLessons`）的目標動詞是「繪製」「檢查」「推導」「找出」「模擬」「計算」；20 堂的題型是 diagram 5、design 5、case-study 4、code 4、calculation 2。建模是**建構**的技能：同一個情境有好幾種正確畫法，錯誤多半出在結構（方向反了、上下層不平衡、閘道沒有成對、回覆找不到呼叫）。選擇題只測「認得」，靜態圖給不了學習者自己那張圖的回饋。
- 本站的規則是不放假的互動，新學科要有自己的能力與自動驗證（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §3、§4）。

### 1.3 既有能力為什麼不夠

| 既有 | 位置 | 可以沿用的 | 不夠的地方 |
|---|---|---|---|
| `er-diagram`（DB08、DB09、DB20） | `src/lib/er/model.ts`、`src/lib/er/layout.ts`、`src/components/curriculum/er-builder.tsx`、`er-diagram.tsx` | **結構化編輯的做法**（每個詞一組表單控制項、即時畫圖、依意義而非字面比對、`accept`、`termHints`、常見錯誤必須不通過）；伺服器端畫的 SVG 加上看得見的文字版；方塊的格子排版、`edgePoint`、`textWidth`、平行邊與自己連自己 | 模型只有實體、屬性、關係與四種多重性（`0..1`、`1..1`、`0..N`、`1..N`）；沒有操作、繼承、介面、聚合／組合、方向，也沒有行為圖；它是已發布 DB 課的能力，改它有風險 |
| `network-protocol`（CN、SRV、DKR、KUB） | `src/lib/network/model.ts`、`src/components/curriculum/network-protocol.tsx` | 「欄＝節點、列＝訊息」的時序排版（手機改成文字，見 [CN0_NETWORK_CAPABILITY](CN0_NETWORK_CAPABILITY.md) §3）、共用的 `Stepper`（`visualizations.tsx`） | 每則訊息都要有依層排列的標頭（`networkSceneProblems`），節點是網路設備；沒有回覆、啟動條、組合片段，也不讓學習者自己畫 |
| `architecture-diagram`（DB19） | `src/lib/ops/sim.ts`、`ops-explorer.tsx` | — | 固定拓撲的備份與複寫模擬（`content.ops`）；`src/content/world/activities.ts` 的註解明寫 drawing an architecture is not implemented |
| `normalization`、`transaction-timeline`、`query-plan` | `src/lib/normalization/check.ts`、`src/lib/txn`、`src/lib/bplus` | 「答案由引擎算出、符合條件的答案都通過」的檢查方式 | 主題不同 |
| `devops-explorer` | `src/lib/devops` | 數值與文字答案的比對（`check.ts` 的 `parseDevopsNumber`、`matchesDevopsValue`：全形數字、千分位、單位、在小數位數上恰好相等、別名、有序清單）；整數四捨五入與中位數（`history.ts` 的 `roundHalfUp`、`median`）；D6 以 BigInt 精確運算；D3 嚴重等級矩陣的門檻查表（`incident.ts`） | 部署與監控的模型 |
| 共用視覺化 | `src/components/curriculum/visualizations.tsx`、`schema.ts` | `conditional-branch` 的設定與 `compare`、`branchTaken`；`challenge-stages`；樹與圖的 SVG 加文字大綱 | 只能看，不能建 |
| `program-code` | `tests/curriculum-code.test.ts` | SA11、SA13、SA16、SA19 的四語程式 | 不能畫圖；而且 `validateCurriculum` 規定 program-code stands alone |

沒有任何現有題型讓學習者建一張 UML、DFD 或 BPMN 圖，也沒有通用的分類、排序、矩陣或決策表練習：devops 與 llm 的練習是 `number`、`field`、`choice`、`table` 填答，加上 devops 的參數規劃題（`rollout-plan`、`alert-rule` 等，`src/lib/devops/types.ts`、`src/lib/llm/lesson.ts`），最接近分類的是 ER 建構的「替每個詞選角色」。

### 1.4 為什麼是這座島

- `docs/curriculum/data/island-capabilities.json`：SA 需要 model-diagram（missing）；MIS 需要 case-analysis；UX 需要 case-analysis + model-diagram。
- 先修已滿足：島外只有 F13 函式基礎（SA01）、PL01 程式設計典範（SA08）、F17 基本除錯技巧（SA16），基礎程式島與程式語言島都是 20／20。島內每堂的先修編號都比自己小（§2）。
- 解鎖：OPS01 的先修是 SA01 與 LLM01（已發布），OPS11 的先修有 SA16；照 `scripts/curriculum-queue.ts` 的 `reach`（間接相依也算），SA01–SA05 牽動 AI 工程與 MLOps 島全部 20 堂（OPS 自己仍缺能力）。建議而不封鎖的連結：MIS01、04、08、17、19；UX01、02、04、12；UI01；LLM24；AG04、11、14、16、20；OPS06；FE12；CLD09；CICD01、02、05。
- 產生的 AUTONOMOUS_CURRICULUM_PROGRESS.md 目前在「能力缺口」把機器學習島排第一（可依序撰寫 25 堂、解鎖 39 堂），本島第二（20、20）。本文件依當前任務的指派處理 SA；兩者的先後不在本文件範圍。

### 1.5 不在範圍

- 自由畫布、拖曳與手動擺放；匯入或匯出工具檔（XMI、圖片）；由程式反推模型；多人協作；保存學習者的圖（和其他練習一樣不上傳、不儲存、不計入進度）。
- 完整的 UML 或 BPMN 標準：本站只宣稱 §5.2 的子集，課文不寫標準的版本號。
- 評閱自由文字（理由、ADR 內文、簡報）：改用卡片的選擇、分類與排序，參考答案寫在解說。後端評測（T4）不在範圍（`docs/planning/INTERACTIVE_ACTIVITY_ARCHITECTURE.md` §2）。
- 線框圖與原型（SA14）：只在課文；畫面設計工具屬 UI 設計島的 design-lab。

## 2. 先修依賴

```mermaid
graph LR
  F13 --> SA01
  SA01 --> SA02
  SA01 --> SA03
  SA01 --> SA04 --> SA05
  SA05 --> SA06
  SA05 --> SA07
  SA05 --> SA08
  PL01 --> SA08
  SA08 --> SA09
  SA06 --> SA10
  SA08 --> SA11 --> SA13
  SA05 --> SA12
  SA08 --> SA12 --> SA15
  SA06 --> SA14
  SA05 --> SA16
  F17 --> SA16
  SA02 --> SA17
  SA16 --> SA18
  SA17 --> SA18 --> SA19
  SA15 --> SA20
  SA16 --> SA20
  SA19 --> SA20
  SA01 -.-> OPS01
  SA16 -.-> OPS11
```

依編號就是拓樸順序（`scripts/curriculum-queue.ts` 對全部課程檢查沒有循環、沒有排在後面的同島先修）。虛線是其他島以 SA 為先修的課。

## 3. 逐課對應（`SA_SHAPES`）

和 CICD、KUB 一樣用**逐課的表格**（`lessons.ts` 的 `saFromBlueprint` 讀它，20 列，測試逐列斷言），因為藍圖的同一個活動在不同課需要不同工具（decision-simulation 在 SA02 是決策表、在 SA03 是財務計算、在 SA19 是程式課）。標題、目標、概念、難度與先修取自藍圖。課需要的階段沒有全部在 `MODEL_STAGES_BUILT`／`CASE_STAGES_BUILT` 時，`saFromBlueprint` 拋出哪個階段還沒做好（同 `kubeFromBlueprint`）。† 是 §4.2 的配對獲准後才以 `withOptional` 加上的能力（同 KUB11 可選的 devops-explorer）。

| 課 | 藍圖活動（題型） | 課程活動 | 能力 | 階段 | 練習檢查什麼 |
|---|---|---|---|---|---|
| SA01 系統開發生命週期 | process-model（case-study） | `case-analysis` | case-analysis | CA1 | 校園專案的工作項目歸到七個階段（`classify`，`accept` 列出可接受的另一個階段）、階段排序（`order`）、交付物對應階段（`classify` 加 `distinct`）；示意資料表算出各階段發現的缺陷的修正成本合計（`number`，表格查詢）。process-model 在這堂是排序與歸類，畫成流程只是一條直線 |
| SA02 開發方法論 | decision-simulation（case-study） | `case-analysis` | case-analysis | CA1、CA2 | 方法論決策表：三個情境各查出適用的方法（`choice`，由表算出）、補完缺的列使表完整且不矛盾（`decision-table`）；Scrum 的角色、事件、產出物分類；看板快照中超過 WIP 上限的欄（`field`）。取捨理由寫在解說，不評分 |
| SA03 可行性分析 | decision-simulation（calculation） | `case-analysis` | case-analysis | CA1、CA3 | 由現金流量表算出回收期、ROI、NPV（`table`，§6.4 的規則）；陳述歸到技術、經濟、營運、時程；範圍蔓延的徵兆 |
| SA04 需求擷取 | requirements-board（case-study） | `requirements-board` | case-analysis | CA1 | 訪談逐字稿是情境資料：問題分成開放、封閉、誘導；句子分成需求候選、不是需求、待確認；互相衝突的句子歸到同一個衝突組；情況對應擷取技術（皆 `classify`） |
| SA05 需求規格與使用者故事 | requirements-board（design） | `requirements-board` | case-analysis | CA1 | 功能與非功能；故事違反 INVEST 的哪一項；子句歸到 Given／When／Then 並排序；MoSCoW 加上容量（`classify` 的 `limits`：Must 的估點合計不超過容量，符合條件的分法都通過）；追溯矩陣（`matrix`：每個需求至少一個設計與一個測試、沒有孤兒測試、參考的連結都在） |
| SA06 使用案例建模 | uml-designer（diagram） | `uml-designer` | model-diagram、case-analysis | MD1、CA1 | 圖書借閱的使用案例圖（詞庫有干擾詞）：參與者在邊界外、include／extend 的種類與方向、沒有孤立的使用案例、需求對應的元素都在；使用案例描述：主要流程排序、替代與例外流程接到正確的步驟 |
| SA07 流程建模：DFD 與 BPMN | process-model（diagram） | `process-model` | model-diagram | MD2 | 線上訂單的環境圖（一個處理、沒有資料儲存）與第 1 層 DFD：資料流至少一端是處理、沒有黑洞與奇蹟、資料儲存有讀有寫、與環境圖平衡（§5.6.4）；BPMN：每個元素在一條泳道、閘道成對、互斥分歧有條件、每個節點可到達也到得了結束 |
| SA08 UML 類別圖 | uml-designer（diagram） | `uml-designer` | model-diagram（＋program-code†） | MD3 | 選課系統：名詞成為類別或屬性、動詞成為操作並放在對的類別；關聯兩端的多重性（不分方向比對）；組合的整體端最多 1；繼承沒有循環；類別到介面用實作。†四語類別骨架成為程式範例與練習（`tests/curriculum-code.test.ts` 編譯執行），沒有配對時以對照表說明 |
| SA09 UML 循序圖 | uml-designer（diagram） | `uml-designer` | model-diagram | MD3、MD4 | 「借書」循序圖：同步呼叫由握有控制權的生命線送出、回覆回應最內層的呼叫、alt 至少兩個操作數；依情境（哪些守衛成立、迴圈幾次）展開後的訊息順序；固定的類別圖旁，學習者補上缺少的操作，直到每個呼叫都是接收者類別的操作 |
| SA10 活動圖與狀態圖 | uml-designer（diagram） | `uml-designer` | model-diagram（＋program-code†） | MD2、MD5 | 活動圖的決策／合併、分叉／匯合成對與守衛；訂單狀態機：沒有不可達狀態、每個狀態對每個事件都有轉移或明列「忽略」、沒有同事件同守衛的兩條轉移；事件序列（看得到的與隱藏的）：合法的停在指定狀態、非法的在指定那一步被拒絕；狀態表由引擎產生。†switch 與狀態表的四語程式 |
| SA11 物件導向設計原則 | uml-designer（code） | 無（程式課）；†`uml-designer` | program-code（＋model-diagram†） | —（†MD3） | 四語重構練習：測資（一般、邊界、錯誤）證明行為不變；†重構後的相依圖：高階類別只依賴介面（`no-edge` 到具體類別、`edge` 實作） |
| SA12 軟體架構風格 | architecture-diagram（design） | `uml-designer` | model-diagram、case-analysis | MD6、CA1 | 元件與連接器圖在指定風格下成立（分層不向上呼叫、事件經由佇列、服務不共用資料庫、MVC 的模型不依賴畫面與控制器）；品質屬性加權矩陣的排序（`table`、`choice`） |
| SA13 設計模式概覽 | uml-designer（code） | 無（程式課）；†`uml-designer` | program-code（＋model-diagram†） | —（†MD3） | 四語 Strategy、Observer、Factory Method、Adapter 與測資；†模式的結構斷言（Context 關聯到策略介面、具體策略實作它、Client 不依賴具體策略） |
| SA14 使用者介面與體驗設計 | case-study-board（design） | `case-analysis` | case-analysis、model-diagram | CA1、CA4、MD5 | 報名表單的問題歸到可用性啟發法並排嚴重度；以 `src/lib/contrast.ts` 算出配色的對比與是否達 AA；鍵盤與替代文字的檢查項；使用者流程（活動記法）：每個錯誤狀態都有回到流程的路徑。線框圖只在課文 |
| SA15 設計文件與設計審查 | architecture-diagram（design） | `uml-designer` | model-diagram、case-analysis | MD6、CA1 | C4 脈絡圖與容器圖，容器圖與脈絡圖一致（§5.6.4 的細化規則）；ADR 的句子歸到脈絡、決策、替代方案、後果並排序；審查清單分類；追溯矩陣 |
| SA16 測試策略 | conditional-branch（code） | 無（程式課，視覺化 `conditional-branch`）；†`case-analysis` | program-code（＋case-analysis†） | —（†CA2、CA5） | 四語折扣函式與單元測試（測資）；`conditional-branch` 視覺化；†學習者列出測試輸入，引擎用**同一份** conditional-branch 設定算出每個輸入走哪個分支：分支涵蓋率 100%、每個邊界兩側都有值；由決策表推出最少的測試案例 |
| SA17 專案規劃、估算與風險 | decision-simulation（calculation） | `case-analysis` | case-analysis | CA1、CA6 | WBS 工作包歸到交付物；要徑法的總工期、要徑與某工作的總浮時；甘特圖依最早開始畫出；由速度算出需要幾個 Sprint；風險登錄表依機率 × 影響排序 |
| SA18 建置、版本管理與上線轉換 | deployment-simulator（case-study） | `case-analysis` | case-analysis | CA1、CA2 | 轉換情境表算出各策略在第 k 週出問題時受影響的使用者與平行運作的額外成本；上線檢查清單排序（部分順序）；回復觸發條件的決策表；版本控制與組態管理的角色分類（不用 D2 的理由在 §4.3） |
| SA19 軟體維護與演進 | decision-simulation（code） | 無（程式課）；†`case-analysis` | program-code（＋model-diagram、case-analysis†） | —（†MD6、CA1） | 四語遺留程式的小步重構（測資證明行為不變）；†改動某個類別時受影響的元素（相依圖的反向可達，集合答案）、技術債依利息排序 |
| SA20 綜合專題 | challenge-stages（design） | `challenge-stages` | model-diagram、case-analysis、visualization | 已建的全部 | 五關：需求與追溯 → 使用案例 → 類別與循序且一致 → 狀態與架構 → 測試與上線計畫；每關一個練習，後面的關把前面的參考成果當固定的圖 |

- **主要是概念的課**：SA01、SA02、SA04、SA05、SA18 只用 CA1、CA2 的分類、排序、矩陣與決策表，沒有新的畫圖需求；SA11、SA13、SA16、SA19 沒有 † 時就是一般的四語程式課（同 PL 島），完全不需要新引擎。
- 每堂至少 3 個範例（圖與情境都算，必須在段落中以 `{ type: 'example', id }` 顯示）、至少 1 個練習、4 題測驗；沒有程式的課沿用非程式課的檢查（`schema.ts` 的 `validateDatabaseContent`）。

## 4. 能力、活動與島嶼的登錄

### 4.1 一個不變的原則

和 network、terminal、devops 相同：**課程只寫資料，引擎算出答案**。圖是資料，記法規則與斷言是純函式；情境是資料，數值由查詢算出、不在課程裡寫第二次。每個練習有常見錯誤，驗證器確認它真的不通過，而且說得出是哪一條規則（[CN0_NETWORK_CAPABILITY](CN0_NETWORK_CAPABILITY.md) §3、[CICD0_DEVOPS_CAPABILITY](CICD0_DEVOPS_CAPABILITY.md) §7 的做法）。

### 4.2 能力的配對

| 能力 | 可以同課的能力 | 說明 |
|---|---|---|
| model-diagram | case-analysis、visualization（`challenge-stages`、`ds-comparison`） | 預設 |
| case-analysis | model-diagram、visualization | 預設 |
| program-code ＋ model-diagram 或 case-analysis（†） | — | **需要負責人確認**（§14.1）。`validateCurriculum` 目前規定 program-code stands alone；LLM-0 已為 python-code ＋ llm-explorer 開了同樣的例外：探索器顯示在段落中、探索練習排在程式練習之後（`src/components/curriculum/lesson-page.tsx`）。這裡照同一個做法：程式課的版面不變，段落多了圖或情境，程式練習之後多一段「建模與分析練習」。program-code ＋ sql 等其他組合仍被拒絕（`tests/curriculum.test.ts` 與 `tests/llm-capability.test.ts` 的斷言不變） |
| 其他（sql、terminal、web-code、devops-explorer、network-protocol、llm-explorer、python-code） | 不配對 | 由需要的島在自己的 X-0 決定（例如 MIS11 的 sql） |

沒有程式的課，活動必須是 `uml-designer`、`process-model`、`requirements-board`、`case-analysis` 或 `challenge-stages` 之一，而且活動的能力要已宣告（既有的 `CAPABILITY_ACTIVITY` 規則）。

### 4.3 活動

| 活動 | 能力 | 登錄時機 | 理由 |
|---|---|---|---|
| `uml-designer` | model-diagram | SA-0（MD1） | 藍圖只有 SA 用它（SA06、SA08–SA11、SA13） |
| `process-model` | model-diagram | SA-2（MD2） | SA01、SA07、MIS04、MIS08、UX02、UX09、UX10、UX12、DSY11 都是流程或結構圖；各島的逐課表格可以改對應（SA01 改為 `case-analysis`） |
| `requirements-board` | case-analysis | SA-0（CA1） | SA04、SA05、UX03、UX08，意義一致 |
| `case-analysis` | case-analysis | SA-0（CA1） | 新名稱，給藍圖寫 decision-simulation 或 case-study-board 的 SA 課；活動與能力同名有前例（`query-plan`、`transaction-timeline`、`architecture-diagram`） |
| `decision-simulation`、`case-study-board` 不登錄 | — | — | 前者 15 堂分在 7 座島（含 OPS18 事故演練、CLD05 IAM、CLD14 災難復原、MIS10 供應鏈模擬），後者 55 堂；綁到 case-analysis 會讓之後的課拿到錯的能力（KUB-0 不登錄 metric-explorer 的同一個理由，[KUB0_KUBERNETES_CAPABILITY](KUB0_KUBERNETES_CAPABILITY.md) §2）。維持規劃中的名稱 |
| `architecture-diagram` 不改 | architecture-diagram（DB19 的 `content.ops`） | — | 同 SRV、DKR、KUB 的做法（`lessons.ts` 的 `TERMINAL_SHAPES` 註解）；SA12、SA15 記為 `uml-designer`：元件圖是 UML 的記法，C4 的兩個視圖以元件記法加上種類畫出 |
| SA18 不用 `deployment-simulator` | — | — | CICD0 §2 原本預期 SA18 沿用 D2。但 D2 的策略是執行個體層級（重建、滾動、藍綠、金絲雀），SA18 教的是組織層級的轉換（直接、平行、分階段、試點），畫在同一個模擬器會把兩組名詞混在一起；改以 case-analysis 的轉換情境。若負責人希望 SA18 也展示 D2，要讓 devops-explorer 與 case-analysis 同課（`DEVOPS_COMPANIONS` 多一項，§14.1） |

**活動登錄的影響**（`src/content/world/activities.ts` 由目錄課程的活動產生規劃中項目）：`uml-designer`、`process-model`、`requirements-board` 已在 `PLANNED` 表裡（T1，輸入含 `diagram`），第一堂用它的完整課發布時變成已實作（SA06、SA07、SA04）；`case-analysis` 是新項目，SA01 發布時出現並已實作，`PLANNED` 加上 `['T1', ['preset', 'parameters']]`。`decision-simulation`、`case-study-board`、`architecture-diagram`、`deployment-simulator` 的島嶼清單在 SA 課寫好後少了本島（同 KUB-0 說明的 `cluster-sim`）。四個新活動的 `IMPLEMENTED_TEXT` 在 §10。

### 4.4 島嶼的登錄（SA-0）

- `src/content/curriculum/schema.ts`：`PREPARED_ISLAND_IDS = ['systems-analysis']`、`LessonPrefixWritten` 加上 `'SA'`、`ISLAND_PREFIX['systems-analysis'] = 'SA'`；`LESSON_CAPABILITIES` 加上 `model-diagram`、`case-analysis`；`LESSON_ACTIVITIES` 與 `CAPABILITY_ACTIVITY` 依 §4.3；`LessonContent.models`、`LessonContent.cases`；`validateContent` 的能力與內容雙向綁定；`validateDatabaseContent` 把圖與情境算進範例、把兩種練習算進練習。
- `src/content/curriculum/units.ts`：`'systems-analysis': []`。
- `src/content/curriculum/lessons.ts`：`saFromBlueprint`、`SA_SHAPES`、`MODEL_STAGES_BUILT = ['MD1']`、`CASE_STAGES_BUILT = ['CA1']`。
- SA-1 把島嶼移入 `ISLAND_IDS`，放在 `networks` 之後（planning-data 的 cs 區順序：PL、DB、CN、SA、MIS）。在那之前 `validateCurriculum` 拒絕任何 SA 課，20 堂仍是規劃中、沒有頁面。
- `docs/curriculum/data/island-capabilities.json`：SA 的 capability 改寫為 model-diagram 與 case-analysis 的實際內容與 SA_SHAPES，status 改為 `prepared`；以 `scripts/curriculum-queue.ts` 重新產生進度檔，`--check` 通過。MIS、UX 仍是 `missing`（它們需要自己的階段與逐課表格）。
- 3D 地景、GLB、`mapState`（`src/content/world/islands.ts` 的 `fromPlan('systems-analysis', …)`）與旗標都不改。

## 5. `model-diagram`

### 5.1 資料模型：一種有型別的圖，八種記法設定

所有記法共用一個資料形狀；記法設定（profile）宣告允許的節點種類、邊的種類與兩端的種類、群組種類與規則。這讓編輯器、排版框架、文字版與檢查框架只做一份，各記法只多一個規則模組（每個檔案不超過 300 行，同終端機階段的做法）。

```ts
// 示意，不是最終程式。邊的順序有意義：循序圖的訊息依時間排列。
interface ModelDiagram {
  notation: 'use-case' | 'class' | 'sequence' | 'activity' | 'state' | 'dfd' | 'bpmn' | 'component';
  nodes: { id: string; kind: string; name: string;
           in?: string;                       // 所在的群組：系統邊界、泳道、分層、C4 的焦點系統
           type?: string;                     // 循序圖生命線的類別
           members?: { kind: 'attribute' | 'operation'; name: string; type?: string; params?: string;
                       visibility?: '+' | '-' | '#' | '~'; abstract?: boolean }[] }[];
  edges: { id: string; kind: string; from: string; to: string;
           label?: string;                    // 資料流的資料、訊息的操作、BPMN 的條件
           event?: string; guard?: string; action?: string;   // 狀態機的轉移
           ends?: { from?: string; to?: string } }[];         // 類別關聯兩端的多重性，例如 '1'、'0..*'
  groups?: { id: string; kind: 'boundary' | 'lane' | 'pool' | 'layer' | 'alt' | 'opt' | 'loop'; name: string;
             operands?: { guard: string; first: string; last: string }[] }[];   // 組合片段涵蓋的訊息範圍
  refines?: { diagram: string; node: string };   // DFD 的分解圖、C4 的容器圖細化哪一個節點
  view?: 'context' | 'container';
}
```

上限（讓排版與檢查保持便宜，並符合 CI 每項測試 5 秒的限制，見 `docs/handoff/TESTING_STATUS.md`）：30 個節點、50 條邊、8 個群組、每個類別 10 個成員、循序圖 24 則訊息與 6 個片段（巢狀最多 3 層）、狀態機 12 個狀態與 8 個事件、DFD 兩層（必要時再分解一個處理）。

### 5.2 本站子集

每堂用到子集的課，課文說明它是「本站的教學子集」並列出不含的部分（§12），不寫標準的版本號。

| 子集 | 節點 | 邊 | 群組與其他 | 刻意不含 |
|---|---|---|---|---|
| 島嶼 UML 使用案例 | actor（人或系統）、use-case | association、include、extend、generalization | 一個 boundary | 多個系統、關聯上的多重性 |
| 島嶼 UML 類別 | class、abstract、interface、enumeration；成員是屬性（可見性、型別、多重性）與操作（可見性、參數文字、回傳型別、abstract） | association（兩端多重性、可選的方向）、aggregation、composition、generalization、realization、dependency | 多重性只有 `1`、`0..1`、`*`（同 `0..*`）、`1..*`、`n`、`n..m`、`n..*` | 關聯類別、限定詞、n 元關聯、範本 |
| 島嶼 UML 循序 | actor、lifeline（`名稱:類別`） | sync、async、reply、create；自己呼叫自己 | alt、opt、loop | par、break、critical、ref、時間限制、銷毀 |
| 島嶼 UML 活動 | initial、final、action、decision、merge、fork、join | 控制流（決策的流出有守衛，最多一條 `else`） | partition（泳道） | 物件流、可中斷區域、flow final、訊號 |
| 島嶼 UML 狀態機 | initial、state、final | 轉移：`事件 [守衛] / 動作` | 宣告的事件清單、明列「忽略」的（狀態, 事件） | 複合與歷史狀態、正交區域、choice／junction、entry／exit／do |
| 島嶼 DFD（Gane–Sarson 符號，課文對照 Yourdon／DeMarco） | process（編號由引擎依層產生）、store、external | flow（具名的資料） | 環境圖是第 0 層（依藍圖 SA07 的用語）、分解圖以 `refines` 指向上一層的處理 | 資料字典的拆分、實體 DFD、控制流 |
| 島嶼 BPMN | start、end、task、xor、and | sequence（互斥分歧的流出有條件，最多一條預設）、message（跨池） | pool、lane | 包容與事件閘道、邊界事件、子流程、補償、資料物件 |
| 島嶼架構圖（UML 元件圖的子集，含 C4 的脈絡與容器兩個視圖） | component、service、database、queue、person、system、external-system、container | call、read、write、publish、subscribe、pipe | layer（由上到下）、boundary（焦點系統）、`view` | 部署圖、埠與提供／需要介面的細節、C4 的元件與程式碼視圖 |

**比標準嚴格的教學規則**（讓結構錯誤可以確定地指出；都需要負責人認可，§14.1）：循序圖的每個同步呼叫都畫出回覆；BPMN 與活動圖的工作或動作恰好一進一出，分歧與合併一律用閘道，而且**成對**（block-structured），迴圈只能從互斥分歧回到之前的互斥合併；平行分支要先合併才結束；DFD 平衡以資料名稱與對象比對（不做資料字典的拆分）。

### 5.3 詞庫

練習提供詞庫：每個詞可以當哪些種類的元素（`{ name, kinds }`），以及標籤庫（資料流的資料、守衛、事件、訊息、條件）與類別的成員庫。詞庫刻意包含**不該畫進去的詞**（同 ER 建構的「不需要建模」角色），參考答案沒有用到的詞自動成為 `no-node` 斷言。名稱以 NFKC、去頭尾空白、不分大小寫比對。

理由：檢查比的是結構而不是拼字；手機上選擇比打字可靠；干擾詞讓詞庫不會直接洩漏答案。範例圖（課程寫好的）不需要詞庫。

### 5.4 學習者怎麼編輯：決定是結構化編輯器

| | 結構化編輯器 | 本站的小文字記法 | 兩者都做 |
|---|---|---|---|
| 鍵盤 | 原生的 `select`、`button`，Tab 順序自然 | 原生 `textarea`，打字快 | — |
| 手機 | 選單與按鈕；不需要虛擬鍵盤上的 `-->`、`[ ]` 與中文輸入法切換 | 符號難打、輸入法常把 `-` `>` 變成全形 | — |
| 螢幕閱讀器 | 每個元素一組 `fieldset`，標籤清楚 | 要逐行讀文字與錯誤行號 | — |
| 錯誤種類 | 只會有建模錯誤（記法設定只提供合法的種類與兩端） | 先遇到語法錯誤，才輪到建模 | 兩套錯誤 |
| 長的圖 | 循序圖的訊息要逐則加、用「上移／下移」排序，較慢 | 快 | — |
| 實作與測試 | 一個通用的表單元件 | 多一個解析器與它的錯誤訊息 | 兩倍 |
| 前例 | ER 建構已在 DB08、DB09 上線，`e2e/db-activities.spec.ts` 有「ER 建構可用鍵盤操作」 | 防火牆規則（CN-4，`src/lib/network/firewall.ts`）是小語言，但只有一種敘述 | — |

**決定：只做結構化編輯器。** 文字記法不做；長圖的成本以起始圖（已畫好的部分）、固定不可改的部分、每題最多 15 則訊息來控制。若之後真的需要，文字輸入只能是另一種產生**同一個模型**的方式（命名為本站子集，不宣稱相容 PlantUML 或 Mermaid），檢查不變。這和 `docs/planning/INTERACTIVE_ACTIVITY_ARCHITECTURE.md` §3 規劃的「圖形編輯器」不同：沒有畫布與拖曳，排版由引擎決定（§14.1 第 2 項）。

編輯器（`model-editor.tsx`，用戶端）：

- **元素**：每個元素一列 `fieldset`（`legend` 是名稱與種類），欄位依種類而定：名稱（詞庫的選單）、所在的泳道或邊界、類別的成員（從成員庫加入，選可見性）；每列有具名的刪除按鈕（「刪除元素：借書」）。上方「新增元素」：種類選單＋名稱選單＋新增。
- **關係**：每條一列：種類、從、到；依種類多出兩端多重性（子集的值）、標籤（標籤庫）、事件／守衛／動作。循序圖的訊息清單有「上移／下移」，移動後以 `aria-live` 說「「借書()」現在是第 3 則訊息」。
- **組合片段**：一列一個片段：種類、每個操作數的守衛與它的第一則、最後一則訊息；沒有正確巢狀時就地說明（`seq.nesting`）。
- **預覽**：SVG 與文字版隨編輯更新（ER 建構的做法）；文字版不放在 `aria-live`，免得每次修改都朗讀。
- **按鈕**：「檢查」、「復原上一步」（一層，防手機誤觸）、「重設」（回到起始圖）。檢查結果是一份清單（每項：通過／未通過、規則或需求的名稱、說明），摘要以 `aria-live="polite"` 宣告。
- 練習可以有**固定的圖**（唯讀顯示在旁邊，例如 SA09 的類別圖、SA07 的環境圖），跨圖的規則以它們為準。

### 5.5 繪製：本站自己的 SVG

同一個模型產生兩樣東西：SVG 與文字版。課文的範例圖在伺服器上畫（同 `er-diagram.tsx`：沒有狀態、不送用戶端程式）；編輯器的預覽在用戶端畫同一個元件。

| 排版 | 記法 | 做法 |
|---|---|---|
| 格子 | 使用案例、類別、架構與 C4 | 同 ER：範例可用 `at` 指定格子，學習者的圖依加入順序每列最多三個；線從方塊邊緣出發（`edgePoint`）、同一對之間的多條線平行錯開、自己連自己畫成迴圈。這些幾何函式從 `src/lib/er/layout.ts` 抽成共用模組，ER 的輸出逐字不變（`tests/er.test.ts`、`e2e/db-activities.spec.ts` 證明）。使用案例：參與者在兩側欄、使用案例在邊界內 |
| 分層 | BPMN、活動、DFD、狀態機 | 從開始節點深度優先找出回頭的邊並暫時拿掉 → 依最長路徑分層 → 每層內以相鄰節點的平均位置排兩輪（平手依模型順序，結果確定）→ 泳道是水平帶；回頭的邊繞外側畫 |
| 時序 | 循序圖 | 沿用 network-protocol 的做法（欄＝生命線、列＝訊息，`network-protocol.module.css` 的格線）：片段是跨列的框與操作數分隔線、啟動條由呼叫與回覆算出；窄螢幕改成編號的文字列 |

符號：BPMN 的開始（細圈）、結束（粗圈）、工作（圓角框）、互斥閘道（菱形加 ×）、平行閘道（菱形加 +）；活動圖的實心起點、靶心終點、分叉與匯合的粗線；DFD 的處理（上方有編號的圓角框）、資料儲存（開口的框與 D 編號）、外部實體；類別的三格方框、空心三角形（繼承、實作的虛線）、空心與實心菱形、虛線箭頭（相依）、兩端的多重性文字。意義不只靠顏色（虛線、端點符號、文字），顏色只用課程樣式的主題 token（淺色與深色）。違反規則的元素加虛線外框與文字「（違反：黑洞）」。

**不加套件**：圖最多 30 個節點，確定的輸出比漂亮的排版重要（測試要逐字比對），而 dagre、ELK 之類的排版套件會增加 bundle 與鎖定版本的負擔；既有的 ER、樹與圖的 SVG 都是自己畫的（`visualizations.tsx` 的 `TreeView`、`GraphView`）。

**文字版**：由同一個模組產生，一律顯示在圖的下方（`figcaption`，同 ER 圖的文字版），例如：

- 使用案例：「參與者「讀者」與使用案例「借書」關聯；「借書」include「驗證身分」；「續借」extend「借書」（條件：未逾期）。」
- 類別：「類別「學生」：屬性 −學號：String；操作 +選課(課程)。每個「學生」選修 0 到多門「課程」，每門「課程」有 0 到多位「學生」。」
- 循序：「1. 讀者 → 櫃台:借閱服務：借書(書號)（同步）。[alt 有庫存] 2. …；[else] …」
- DFD：「外部實體「顧客」送出「訂單」給處理 1「接收訂單」。」
- 狀態機：一張狀態表（列是狀態、欄是事件，格子是下一個狀態、「忽略」或「—」）。

### 5.6 檢查：依結構、確定

三層，結果用同一種格式回報：`{ ok, rule 或 requirement, 說明 }`。說明指出學習者自己圖裡的元素與哪裡不對，**不直接給參考答案的值**（同 ER 的 `checkRoles` 訊息）。

#### 5.6.1 記法規則

每個記法有「一律檢查」的規則與「練習選用」的規則（練習的 `rules` 開啟，並在檢查前列出）。範例圖必須符合一律檢查的規則，刻意示範錯誤的範例以 `shows: [規則 id]` 標出，驗證器確認**恰好**是這些規則不成立（同 web-code 範例的 `expectErrors`），頁面顯示的違規由引擎算出、不寫在課文。

| 記法 | 規則 | 條件 | 說明的例子 |
|---|---|---|---|
| 共通 | `model.ends`、`model.duplicate` | 邊的兩端存在且種類合法；沒有重複的元素或關係 | 「include 只能連接兩個使用案例：「館員」是參與者。」 |
| 使用案例 | `uc.boundary`、`uc.include-cycle`、`uc.orphan`、`uc.idle-actor` | 使用案例在邊界內、參與者在外；include 不成環；每個使用案例都能從某個參與者經由關聯、include 或 extend 到達；每個參與者至少有一個使用案例 | 「沒有任何參與者能觸發「續借」（孤立的使用案例）。」 |
| 類別 | `class.generalization-cycle`、`class.generalization-kinds`、`class.composite-end`、`class.multiplicity`、`class.abstract-operation` | 繼承不成環；類別繼承類別、介面繼承介面，類別到介面用實作；組合的整體端是 `1` 或 `0..1`；多重性在子集內且下限不大於上限；有抽象操作的是抽象類別或介面 | 「「課程」與「章節」是組合，但整體那一端寫成 `*`：一個部分同時只能屬於一個整體。」 |
| 循序 | `seq.control`、`seq.reply`、`seq.unanswered`、`seq.operands`、`seq.nesting`；有類別圖時 `seq.unknown-type`、`seq.unknown-operation` | §5.6.4；alt 至少兩個操作數、opt 與 loop 一個、`else` 只在最後；片段正確巢狀，呼叫與它的回覆在同一個操作數裡；生命線的類別存在、訊息是接收者類別（含父類別）的操作 | 「第 4 則「檢查庫存()」由「讀者」送出，但這時控制權在「借閱服務」。」 |
| 活動、BPMN | `flow.start-end`、`flow.unreachable`、`flow.dead-end`、`flow.degree`、`flow.conditions`、`flow.pairing`、`flow.loop`；BPMN 另有 `bpmn.lane`、`bpmn.message-flow` | 至少一個開始與結束；每個節點可從開始到達、也到得了結束；工作一進一出、閘道是一進多出或多進一出；互斥分歧的流出有條件（最多一條預設）、平行分歧沒有條件；分歧與合併成對（§5.6.4）；每個元素在一條泳道；訊息流只跨池 | 「平行分歧之後用互斥合併收回：「出貨」會因兩條分支各執行一次（缺少同步）。」 |
| DFD | `dfd.process-end`、`dfd.black-hole`、`dfd.miracle`、`dfd.context`、`dfd.balance`、`dfd.new-external`；選用 `dfd.store-use` | 資料流至少一端是處理；處理有進有出；環境圖一個處理、沒有資料儲存；與上一層平衡；分解圖沒有新的外部實體；資料儲存有寫入也被讀取 | 「處理 2「付款」只有流入、沒有流出（黑洞）。」 |
| 狀態機 | `state.initial`、`state.unreachable`、`state.final-out`、`state.nondeterministic`；選用 `state.unhandled`、`state.dead-end`；有類別圖時選用 `state.event-operation` | 恰好一個初始，它唯一的轉移沒有事件；每個狀態可到達；結束狀態沒有流出；同狀態、同事件不會有兩條守衛相同（或都沒有守衛）的轉移；每個（狀態, 事件）有轉移或明列忽略；非結束狀態有流出；事件是所屬類別的操作 | 「在「已出貨」收到「取消」沒有處理：加上轉移，或把它列為忽略。」 |
| 架構 | `comp.ends`；選用 `style.layered`、`style.events-via-queue`、`style.own-database`、`style.mvc`、`style.pipeline`；C4 的 `c4.context`、`c4.refine` | 資料庫與佇列不主動呼叫；分層只呼叫同層或下層（可選嚴格：只到下一層）；服務之間只經由佇列傳事件；每個資料庫只屬於一個服務；模型不依賴畫面與控制器（本課程的教學規則）；管線的過濾器依序以 pipe 相接、不成環；脈絡圖只有一個焦點系統與人物、外部系統；容器圖與脈絡圖一致 | 「下層「資料存取」呼叫了上層「訂單服務」。」 |

#### 5.6.2 練習的斷言

斷言以**需求的話**寫成標籤（「需求 R3：借書時讀者可以順便續借」），在檢查之前就列在練習裡（同 web-code 的檢查標籤）；未通過時說哪一方面不對（種類、方向、兩端、多重性、所在泳道），並附上練習自己的提示。

| 斷言 | 意義 |
|---|---|
| `node`、`no-node` | 有（或沒有）這個名稱的元素，可指定種類與群組 |
| `edge`、`no-edge` | 有（或沒有）這種關係；關聯與多重性不分方向比對（同 ER 的 `aligned`），繼承、include、extend、資料流、呼叫有方向；可指定多重性與標籤 |
| `member` | 類別有這個屬性或操作 |
| `count` | 某種元素或關係的數量等於、至少、至多 |
| `rule` | 某條選用的記法規則成立 |
| `order` | 依情境展開後，訊息 A 在訊息 B 之前，或一段訊息完全依序 |
| `run` | 狀態機的事件序列被接受並停在某狀態，或在第 n 個事件被拒絕；可以是 `hidden`（同 SQL 練習的隱藏資料：寫死答案不會通過） |
| `path` | 從 A 到 B 有路徑（可要求經過或不經過 C），例如「每個錯誤畫面都能回到流程」 |
| `refines` | 與另一張圖平衡或一致（DFD 的上一層、C4 的脈絡圖） |
| `impact` | 改動某元素時受影響的集合等於參考 |

`fromReference(參考圖)` 由參考圖產生 `node`、`edge`、`member` 與干擾詞的 `no-node`，所以「和參考模型相同」只要一行；需要容許多種畫法時改寫個別斷言，另外的正確畫法放在 `alternatives`（驗證器確認它們通過）。

練習有兩種：`build`（編輯一張圖，以規則與斷言檢查）與 `query`（看一張圖回答引擎算得出的值：不可達狀態的集合、受影響的元件、某個處理的流入數），後者沿用 §6.3 的答案比對。

#### 5.6.3 可以執行的部分

- **循序圖展開**：情境給出成立的守衛與每個 `loop` 的次數；`alt` 取第一個守衛成立的操作數（`else` 最後），`opt` 守衛成立才包含，`loop` 重複指定次數，得到一串訊息，供 `order` 檢查，也可以用 `Stepper` 逐則播放（`aria-live` 說明每一則）。
- **狀態機執行**：每一步 `{ event, facts? }`：找出目前狀態上這個事件、守衛不存在或在 `facts` 裡的轉移；沒有就是拒絕（「在「已出貨」收到「取消」」），到了結束狀態之後的事件也拒絕。狀態表與執行結果都由引擎產生；範例可以讓學習者自己選事件逐步執行。
- **可達與影響**：流程與狀態的可達性、`path`；`impact(X)` 是沿「相依」方向的反向可達：類別圖的繼承、實作、相依、可導覽的關聯與聚合／組合（整體依賴部分），架構圖的 call、read、write 與經由佇列的 publish／subscribe。

#### 5.6.4 幾個精確定義

- **控制權（循序圖）**：互動由第一則訊息的送出者開始。維護一個尚未回覆的同步呼叫堆疊；目前握有控制權的是最上面那個呼叫的接收者（堆疊空時是開始者）。同步呼叫的送出者必須握有控制權，之後推入堆疊；回覆必須由最上面那個呼叫的接收者送給它的呼叫者，之後彈出；非同步訊息與 create 的送出者也必須握有控制權，但不轉移控制權。每個操作數結束時的堆疊必須和它開始時相同（`seq.nesting`），整個互動結束時堆疊為空（`seq.unanswered`）。
- **閘道成對（活動、BPMN）**：拿掉回頭的邊（每條都必須從互斥分歧回到之前的互斥合併，否則 `flow.loop`），對剩下的無環圖加一個連到所有結束的虛擬出口，計算每個分歧的**直接後支配點**。它必須是同類的合併；平行分歧的直接後支配點必須是有相同分支數的平行合併。互斥分歧的分支可以各自結束（後支配點是虛擬出口），平行分支不行。這是本站的簡化，不是完整的 BPMN 語意（例如沒有包容閘道）。
- **DFD 平衡**：設上一層的圖 P 中被分解的處理是 p，分解圖是 C（`refines: { diagram: P, node: p }`）。P 的邊界集合是 p 與其他元素之間每條資料流的（資料名稱、方向、對象）；C 的邊界集合是 C 中子處理與「非子處理而且也出現在 P 的元素」（外部實體或共用的資料儲存）之間每條資料流的同一組三元組。只出現在 C 的資料儲存是 p 內部的，不算。兩個集合以多重集合相等才算平衡；不平衡時分別列出「上一層有、這一層沒有」與「這一層多出來」的資料流。環境圖沒有資料儲存（`dfd.context`），所以第 0 層到第 1 層的邊界都是外部實體。
- **C4 細化**：脈絡圖中焦點系統與某個人物或外部系統之間的每條關係，在容器圖中都要落在某個容器與同一個對象之間、方向相同；容器圖不能出現脈絡圖沒有的人物或外部系統。這和 DFD 平衡用同一個函式（以對象與方向比對，名稱不比對）。

### 5.7 課程資料（`content.models`）與驗證（`modelContentProblems`）

```ts
models: {
  diagrams: [{ id, title, description, diagram: ModelDiagram, at?, shows?: string[] }],   // 範例，在段落中以 id 顯示
  exercises: [{ id, title, statement, kind: 'build' | 'query',
    terms, labels?, members?,                 // 詞庫（build）
    fixed?: ModelDiagram[],                   // 唯讀的其他圖（跨圖規則以它們為準）
    starter, solution, alternatives?,         // 起始圖、參考答案、其他正確畫法
    rules?: string[], checks: Assertion[],    // 選用規則與斷言（可有 hidden 的 run）
    mistakes: [{ diagram, why }], hints, explanation }],
}
```

驗證（由 `validateContent` 呼叫，同 `networkSceneProblems`）：記法與種類合法、id 不重複、邊與群組指向存在的元素、在上限內；範例符合一律檢查的規則，`shows` 恰好是不成立的那些；練習的詞都在詞庫、斷言提到的名稱都在詞庫；參考答案與每個 `alternatives` 通過全部規則與斷言（含隱藏的）；**起始圖不通過**；**每個常見錯誤都不通過**，並記下是哪一條（測試列出，方便審稿）；有題目、提示、解說、標籤。

## 6. `case-analysis`

### 6.1 SA 也需要它

SA01–SA05 的產出是排序、歸類、優先順序與追溯；SA03、SA17 是計算；SA12 的取捨、SA14 的啟發式評估與對比、SA15 的 ADR、SA18 的轉換與回復條件都是個案分析。不建這個能力，這些課只剩選擇題。MIS 與 UX 的需求（§6.6）也大部分落在同一組題型。

### 6.2 資料（`content.cases`）

```ts
cases: {
  scenarios: [{ id, title, description,                        // 範例，在段落中以 id 顯示
    tables?: { id, title, head: string[], rows: string[][], numeric?: string[] }[],
    cards?: { id, text, source?: string }[],                    // 要分類或排序的項目：訪談句子、工作項目、故事
    decisionTables?: DecisionTable[],                           // CA2
    finance?: { rateBasisPoints: number; years: { cost: number; benefit: number }[] },   // CA3，金額是整數元
    schedule?: { tasks: { id, name, days: number, after: string[] }[]; velocity?: number[]; remaining?: number },  // CA6
  }],
  exercises: CaseExercise[],
}
interface DecisionTable { id: string; title: string;
  conditions: { id: string; label: string; values: string[] }[];   // 例：['是', '否']，或小的列舉
  actions: { id: string; label: string }[];
  rules: { id: string; when: Record<string, string /* 或 '-' 不在乎 */>; then: string[] }[] }
```

每個情境標示「示意資料」；數字是虛構的，不引用研究結果、市占、價格或版本（[MOBILE_APPS_ISLAND](MOBILE_APPS_ISLAND.md)、[FRONTEND_ISLAND](FRONTEND_ISLAND.md) 已採用的做法；SA01 的缺陷修正成本只用示意表，不寫任何「倍數」的出處）。上限：表格 50 列 × 10 欄、分類 20 項、排序 12 項、矩陣 12 × 8、決策表 6 個條件且組合數不超過 256、工作 30 個、財務 10 年。

### 6.3 練習的種類

| `kind` | 學習者做的 | 怎麼檢查 |
|---|---|---|
| `classify` | 每個項目選一個類別（選單或選項按鈕） | 與 `answer` 或 `accept` 的類別相同；`distinct` 時每個類別最多用一次（配對）；`limits` 時每個類別某欄的合計不超過上限，符合 `answer` 中固定項目與上限的分法都通過；逐項說明哪一項不對 |
| `order` | 用「上移／下移」排出順序 | 只檢查課程寫的**先後關係**（`before: [a, b][]`），任何符合的排列都通過；說明違反的是哪一對（「「上線」排在「使用者訓練」之前」） |
| `matrix` | 表格的每一格選一個值（✓，或 R／A／C／I） | 規則：每列（或欄）某個值至少、恰好、至多幾個；必有與不可有的格；說明哪一列或欄違反哪一條 |
| `decision-table`（CA2） | 補完決策表缺的格（動作或條件） | 在所有條件組合上與參考表的動作相同，而且完整（每種組合都有規則）、沒有矛盾（同一組合的規則動作一致）；說明第一個不同的組合，不說它的答案 |
| `number`、`field`、`choice`、`table` | 填數字或文字、選一項、填多格 | 值由查詢算出（§6.4）；數字在答案的小數位數上恰好相等，接受全形數字、千分位與單位；文字比對答案與別名；`choice` 的資料必須恰好讓一個選項正確 |
| `coverage`（CA5，†） | 列出最多 n 個測試輸入 | 由同一份 `conditional-branch` 設定算出每個輸入走的分支：每個分支（含 `else`）都被走到；選用：每個邊界兩側都有值 |

查詢（`CaseQuery`）：表格的 `cell`、`sum`、`count`、`rank`（依某欄、兩欄的乘積或加權和排序，平手依指定的欄，題目問「第一」時驗證器拒絕平手）；`rule`（決策表在某組條件下的動作）；`finance`；`schedule`；`contrast`；`coverage`。答案比對從 `src/lib/devops/check.ts` 抽出成共用模組（單位清單由各能力提供，devops 的行為與測試不變）。

### 6.4 固定的算術規則

教科書的定義各有不同，課文明說以下是本課程為了能手算而固定的規則（同 [CICD0_DEVOPS_CAPABILITY](CICD0_DEVOPS_CAPABILITY.md) §5.3）。全部是整數或以 BigInt 表示的精確有理數，只在顯示時四捨五入（`roundHalfUp` 的規則）。

- **財務（CA3）**：第 0 年是初期投資。淨現金流量 Nₜ = 效益 − 成本。**回收期**：第一個累計值 ≥ 0 的年 t；若 t = 0 為 0，否則為 (t − 1) + (−累計ₜ₋₁) ÷ Nₜ，一位小數；期間內沒有回收時答「期間內無法回收」。**ROI** = (Σ效益 − Σ成本) ÷ Σ成本 × 100%，一位小數。**NPV** = Σ Nₜ × 10000ᵗ ÷ (10000 + r)ᵗ，r 是萬分比（500 = 5%），以分數精確相加，最後四捨五入到整數元。
- **要徑（CA6）**：只有「完成才開始」的相依、沒有延遲；以第 0 天開始。ES = 前置工作 EF 的最大值，EF = ES + 天數；總工期 = EF 的最大值；LF = 後續工作 LS 的最小值（沒有後續時是總工期），LS = LF − 天數；總浮時 = LS − ES；要徑是浮時 0、前後相接（EF = 下一個的 ES）的路徑，可能不只一條（題目問「這條要徑」時驗證器要求唯一）。甘特圖以 ES 畫長條、浮時以另一種線型標出，旁邊是等效的表格。
- **速度（CA6）**：最近 k 個 Sprint 完成點數的平均（顯示一位小數）；需要的 Sprint 數 = ⌈剩餘點數 × k ÷ 點數合計⌉，整數運算。
- **風險（CA1 的 `rank`）**：曝險 = 機率（整數百分比）× 影響；風險矩陣的等級以 D3 嚴重等級矩陣相同的門檻查表規則（`src/lib/devops/incident.ts`：第一個門檻 ≤ 值的列與欄），在本能力自己的小函式實作。
- **對比（CA4）**：直接呼叫 `src/lib/contrast.ts` 的 `contrastRatio`、`checkContrast`；顯示依它的 `formatRatio`（無條件捨去到兩位），是否達標依它的精確比較（4.499 不是 4.5）。
- **分支涵蓋（CA5）**：條件鏈的語意是 `ConditionalBranch` 的語意（第一個成立的分支，`schema.ts` 的 `branchTaken`、`compare`）。分支數 = 分支 + `else`；邊界值：`>= v` 是 v − 1 與 v、`> v` 是 v 與 v + 1、`<= v` 是 v 與 v + 1、`< v` 是 v − 1 與 v、`== v` 是 v − 1、v、v + 1；有 `mod` 的比較不產生邊界值。等價類別是 min..max 中走同一個分支的最大連續區間（逐一計算，範圍上限 100000）。
- **決策表（CA2）**：展開所有條件組合（各條件值域的乘積），`-` 符合任何值；完整＝每個組合至少一條規則；矛盾＝同一組合的規則動作不同；兩張表等價＝每個組合的動作集合相同；決策表測試的最少案例數＝規則數（每條規則取一個組合）。

### 6.5 驗證（`caseContentProblems`）

情境的表格不參差、數字欄真的是數字、id 不重複、在上限內；決策表的條件值合法、規則的鍵都是條件；要徑的工作沒有循環、前置工作存在；每個查詢都算得出值、題型與值的型別一致；`choice` 恰好一個正確；`order` 的先後關係沒有循環、參考排列符合；`classify` 的 `limits` 讓參考分法通過；參考答案通過自己的檢查；每個常見錯誤只回答練習有的欄位而且不通過；有題目、提示與解說。

### 6.6 MIS 與 UX 怎麼重用

| 島 | 直接用 SA 建好的 | 需要在自己的 X-0 加的 |
|---|---|---|
| MIS（20 堂） | MIS01、02、03、12、14、16、18、19 的分類、排序、矩陣（MIS14 的 RACI：每列恰好一個 A、至少一個 R，就是 `matrix` 的規則）；MIS15 的風險矩陣與 ALE（曝險乘積加門檻查表）；MIS17 的 NPV（CA3）；MIS04、MIS08 的 BPMN 與泳道（MD2）；MIS13 的決策表（CA2）；MIS20 的 challenge-stages | 漏斗與比率、RFM 與 CLV（MIS07、09）；週期模擬（MIS10 的長鞭效應）；TCO 與預算限制下挑專案組合（MIS05、MIS17 的 `select`）；期望值（MIS13）；流程的週期時間（MIS04：BPMN 的工作加上時間，沿某條路徑加總，MD2 的新查詢）；MIS11 的 sql 配對 |
| UX（15 堂） | UX01、03、04、06、07、08、14 的分類與排序（UX07 親和圖是依主題分類）；UX02、UX12 的流程（MD5 的活動記法、`path` 斷言檢查錯誤與返回路徑，同 SA14）；UX15 的 challenge-stages | UX10 的資訊架構樹（新的記法設定：深度不超過 3、每頁只出現一次）；UX09 的旅程地圖（表格或新的記法，UX-0 決定）；UX05、UX11 的問卷、卡片分類與樹狀測試的比率計算；UX13 的線框圖（交給 UI／IXD 的 design-lab） |

MIS、UX 的 `process-model` 課可以在自己的逐課表格改對應，所以登錄 `process-model → model-diagram` 不會強迫它們用圖（§4.3）。

## 7. 引擎階段

每個階段：`src/lib/model/`（圖）或 `src/lib/case/`（個案）裡的純函式模組，檔案都不到 300 行；自己的測試檔與手算的測試資料（`tests/support/model-fixture.ts`、`case-fixture.ts`，數字在註解裡手算，同 devops 的 fixture）；已發布的 SA 課逐一重新驗證、結果不變。

| 階段 | 批次 | 範圍 | 測試 |
|---|---|---|---|
| **CA1** 核心 | SA-0 | 情境（表格、卡片）、`classify`（`accept`、`distinct`、`limits`）、`order`（部分順序）、`matrix`、`number`／`field`／`choice`／`table` 與表格查詢（`cell`、`sum`、`count`、`rank`）、共用的答案比對（自 devops 抽出）、`caseContentProblems`、`case-board.tsx` | `tests/case-analysis.test.ts`：每種題的參考答案、其他正確答案（部分順序的每一種拓樸排序都通過）、常見錯誤與訊息；`rank` 的平手；查詢的手算值；驗證器對每種錯誤資料都回報；devops 的比對測試不變。`tests/case-board-dom.test.tsx`：標籤、上移下移與宣告、逐項回饋、`aria-live`、重設 |
| **MD1** 核心＋使用案例 | SA-0 | 圖的型別與記法設定、詞庫、結構化編輯器、格子排版（自 ER 抽出幾何）、SVG 與文字版、規則框架（一律與選用）、斷言（`node`、`no-node`、`edge`、`no-edge`、`count`、`rule`）、`fromReference`、`modelContentProblems`；使用案例的規則與符號 | `tests/model-diagram.test.ts`：每條使用案例規則的成立與不成立、斷言與方向、干擾詞、驗證器；排版確定（同一輸入兩次輸出相同）、方塊不重疊、線從方塊邊緣出發；ER 的輸出逐字不變。`tests/model-editor-dom.test.tsx`：新增、刪除、復原、重設、焦點、檢查結果與宣告、文字版與模型一致 |
| **CA2** 決策表 | SA-1 | 展開、完整、矛盾、等價、查表、最少測試案例；`decision-table` 題；決策表的探索器（選條件看動作） | `tests/case-decision.test.ts`：不在乎的格、缺列、矛盾、等價但寫法不同的表、組合上限 |
| **CA3** 財務 | SA-1 | 回收期、ROI、NPV 與累計表；可改利率的探索器 | `tests/case-finance.test.ts`：手算值、以獨立的 BigInt 計算交叉比對、四捨五入的邊界、無法回收、第 0 年即回收 |
| **MD2** 流程核心＋BPMN＋DFD | SA-2 | 可達、回頭的邊、後支配點與成對、`path`；BPMN 子集與泳道；DFD 的分層、編號、平衡與 `refines`；分層排版；登錄 `process-model` | `tests/model-flow.test.ts`：每種不成對（互斥對平行、平行對互斥、沒有合併）與訊息；結構化迴圈與不合法的回頭；DFD 平衡的缺少、多出、改名、方向相反、局部資料儲存不算；黑洞、奇蹟 |
| **MD3** 類別 | SA-2 | 類別子集、多重性解析與正規化、方向無關的關聯比對、`member`；類別的符號與排版 | `tests/model-class.test.ts`：每條規則、`*` 與 `0..*` 相同、反向畫的關聯相同、組合整體端 |
| **MD4** 循序 | SA-2 | 生命線、四種訊息、片段、控制權、展開、`order`；與類別圖一致；時序排版與手機的文字列 | `tests/model-sequence.test.ts`：控制權與回覆的每種錯誤、片段巢狀、展開（守衛、`else`、迴圈次數）、未知的操作與繼承來的操作 |
| **MD5** 狀態機＋活動 | SA-3 | 狀態機子集、執行、狀態表、未處理與不確定、`run`（含隱藏）；UML 活動記法（用 MD2 的流程核心）；執行的探索器（`Stepper`） | `tests/model-state.test.ts`：手算的事件序列、拒絕的那一步、忽略的事件、不可達；活動圖的成對與 `else` |
| **MD6** 架構＋C4＋影響 | SA-3 | 元件子集、五種風格規則、C4 的兩個視圖與細化（共用 DFD 平衡的函式）、`impact` | `tests/model-component.test.ts`：每種風格的違規、細化的缺少與多出、影響集合（類別與架構） |
| **CA4** 對比 | SA-3 | `contrast` 查詢，呼叫 `src/lib/contrast.ts` | 與 `tests/contrast.test.ts` 的值一致、4.5 的邊界 |
| **CA5** 涵蓋（†） | SA-4 | `coverage` 題、邊界值、等價類別，讀課的 `conditional-branch` 設定 | `tests/case-coverage.test.ts`：每個分支、複合條件、`mod`、超出範圍的輸入 |
| **CA6** 時程 | SA-4 | 要徑、甘特圖、速度與 Sprint 數；可改工期的探索器 | `tests/case-schedule.test.ts`：手算的 ES／EF／LS／LF、兩條要徑、循環、甘特圖的等效表格 |

`MODEL_STAGES_BUILT` 與 `CASE_STAGES_BUILT` 在各自的批次加上階段；`tests/sa-capability.test.ts` 逐列斷言 `SA_SHAPES`，並確認還沒建好的階段讓 `saFromBlueprint` 拒絕。

## 8. 批次

課程編號即位置：一座島已寫的課必須是 01..n 連續（`validateCurriculum`），所以批次只能是連續的編號；每一批先建好它的階段再寫課。

| 批次 | 課 | 先建的階段 | 先修是否在本批之前或之內 |
|---|---|---|---|
| SA-0 | 無 | 登錄（§4.4）、`SA_SHAPES`、本文件、**CA1**、**MD1** | — |
| SA-1 | SA01–SA05 | **CA2**、**CA3**；島嶼移入 `ISLAND_IDS`（`networks` 之後），島嶼開放 | 是（F13 已發布；OPS01 的 SA01 先修就緒） |
| SA-2 | SA06–SA09 | **MD2**、**MD3**、**MD4** | 是（PL01 已發布） |
| SA-3 | SA10–SA14 | **MD5**、**MD6**、**CA4** | 是（SA13 的 SA11 在同一批、排在前面） |
| SA-4 | SA15–SA19 | **CA6**；†**CA5** | 是（F17 已發布；SA18 的 SA16、SA17 與 SA19 的 SA18 在同一批、排在前面；OPS11 的 SA16 先修就緒） |
| SA-5 | SA20 | 無（綜合專題單獨一批，同 CN-5、LNX-5、KUB-5、CICD-6） | 是 |

- SA-0 太大時在能力的邊界拆成兩個 PR：SA-0a（登錄、CA1）與 SA-0b（MD1）；SA-1 只依賴 SA-0a。
- SA-2、SA-3 各有三個階段（同 KUB-2、KUB-3）；太大時在階段的邊界分批（同 [KUB0_KUBERNETES_CAPABILITY](KUB0_KUBERNETES_CAPABILITY.md) §4 的規則）。
- † 的課若配對未獲准，照沒有 † 的形狀發布（CA5 不建）；之後獲准時再為已發布的課補上練習（版本 1.1.0）。

## 9. 載入

- **伺服器**：課程資料與兩個驗證器（`modelContentProblems`、`caseContentProblems`）由 `schema.ts` 匯入，和既有的 `terminalContentProblems`、`webContentProblems`、`devopsContentProblems` 相同。它們必須是**沒有副作用的純函式**，不匯入 React、排版或繪圖：用戶端模組只從 `schema.ts` 取小函式（例如 `visualizations.tsx` 匯入 `compare`），tree shaking 才不會把它們帶進去。
- **範例**：圖與情境的表格是伺服器元件（同 `er-diagram.tsx`），沒有用戶端程式。需要互動的範例（狀態機的逐步執行、循序圖的情境切換、決策表、財務與要徑的探索器）與所有練習，經由 `model-lazy.tsx`、`case-lazy.tsx` 以 `next/dynamic` 載入（同 `db-lazy.tsx`、`sql-lazy.tsx`），只有用到的課程頁才下載。
- **其他頁面不載入任何新東西**：首頁（`src/app/page.tsx`，含 P9 與六角世界的元件）、3D 地圖、區域頁、`/curriculum`、`/learn` 與其他島的課。E2E 以 FE-0 檢查編譯器的方式驗證（`e2e/webcode-lessons.spec.ts` 的 `watchCompiler`）：記錄每個 JS 回應，編輯器 chunk 裡的規則 id 表（例如 `dfd.balance`）在那些頁面一次都不出現，只在有練習的 SA 課出現。
- **大小**：SA-0 的 PR 記錄編輯器 chunk 的 gzip 大小；預設目標 50 KB 以內，超過時依記法家族拆成各自的 chunk（只下載這堂課用到的記法）。這是本文件設定的目標，不是量測值。

## 10. 無障礙與手機

- **文字版**：每張圖都有看得見的文字版（§5.5），SVG 是 `role="img"`，名稱指向文字版（「借書的循序圖（文字版在圖下方）」，同 ER 圖）。狀態機另有狀態表；甘特圖有等效的表格。
- **不用滑鼠**：編輯器全部是原生控制項，沒有拖曳；排序用按鈕；新增後焦點移到新的那一列、刪除後移到下一列（沒有就回到「新增」）、移動後留在被移動的按鈕上（`Stepper` 保留焦點的同一種處理，`tests/stepper-focus-dom.test.tsx`）；沒有鍵盤陷阱。
- **螢幕閱讀器**：每個元素一個 `fieldset`；按鈕有完整名稱（「刪除關係：讀者 → 借書」）；檢查結果是清單，摘要以 `aria-live="polite"` 宣告；違規不只靠顏色。
- **手機**：360 與 390 px 寬時頁面沒有水平捲動；SVG 在自己的框裡捲動（同 ER 圖），循序圖在窄螢幕改成編號的文字列；編輯器與預覽在 760 px 以下上下排列（同 web-code）；控制項至少 44 px 高、輸入字級 16 px（iOS 不會放大）；長清單以 `details` 收合並在摘要寫出數量。
- 沒有動畫，減少動態的設定不需要另外處理。
- `activities.ts` 的 `IMPLEMENTED_TEXT`：`uml-designer`、`process-model`：「每張圖下方都有文字版（每個元素與關係、多重性、流程的每一步、狀態表），編輯器是有標籤的表單控制項，檢查結果逐項列出並以 aria-live 宣告」；`requirements-board`、`case-analysis`：「情境是表格與清單，分類、排序與矩陣都是有標籤的表單控制項，計算的規則與算式以文字寫出，甘特圖與探索器有等效的表格，檢查結果以 aria-live 宣告」。

## 11. 驗證計畫

依 [TESTING_STATUS](../handoff/TESTING_STATUS.md) 區分各層；本文件沒有執行任何測試。

| 層級 | 測試 | 內容 |
|---|---|---|
| Vitest（Node） | §7 各階段的測試檔 | 規則、斷言、執行、計算、排版幾何、驗證器；手算的 fixture |
| Vitest（Node） | `tests/sa-capability.test.ts` | `SA_SHAPES` 20 列逐列斷言（活動、能力、階段、† 的 `withOptional`）；預備島嶼（沒有單元與頁面、被 `validateCurriculum` 拒絕）；能力與內容雙向綁定；配對規則（允許與拒絕的組合）；其他島的課被 `saFromBlueprint` 拒絕；活動登錄的狀態；`validateCurriculum(curriculum)` 是 `[]` |
| Vitest（Node） | `tests/curriculum-models.test.ts` | **每一堂**已發布的 model-diagram 與 case-analysis 課：範例符合規則（`shows` 恰好成立）、參考答案與其他正確答案通過、起始圖不通過、每個常見錯誤不通過、每個查詢算得出值（同 `tests/curriculum-db.test.ts` 對 ER 與正規化的做法） |
| Vitest（DOM） | `tests/model-editor-dom.test.tsx`、`tests/case-board-dom.test.tsx`、各探索器 | 標籤、焦點、宣告、重設與復原、結果的文字、文字版與模型一致 |
| Chromium | `tests/model-render.test.ts` | 只在畫面真的重要的地方：每一堂已發布課的每張圖，以 `getBBox` 確認文字在自己的形狀裡（`textWidth` 對中英混排的估算）、節點不重疊、循序圖在 390 px 改成文字列。和 web-code 的 Chromium 測試一樣在 CI 有自己的步驟（`--maxWorkers=1`），不擠進 5 秒上限的「Full Vitest」 |
| E2E（桌機與手機） | `e2e/model-diagram.spec.ts` | 在 SA 的課程頁：範例圖與文字版；每個練習的起始圖不通過、只用鍵盤建出參考答案後通過、重設；手機沒有水平捲動；§9 的載入檢查；`e2e/curriculum.spec.ts` 的主控台守門 |
| 發布閘門 | `src/lib/curriculum/publish-gate.ts` | 不修改、不放寬：目標、動機、沒有未完成文字、段落至少 80 字、測驗至少 4 題 3 個選項且解析至少 25 字、正文提到至少一半的概念 |
| 佇列 | `scripts/curriculum-queue.ts --check`、`scripts/course-progress.ts --check` | 每次改 `island-capabilities.json` 或發布後 |
| 真機 | 手動 | 編輯器在實體手機上的操作（選單、上移下移、捲動的圖）；模擬手機的 E2E 不能取代 |

撰寫單一課程時的自我檢查沿用 web-code 的做法：私人副本裡的暫時測試（`LESSON=SAxx`），內容同上加上發布閘門與份量檢查，不提交。

## 12. 只在課文說明的部分

§5.2「刻意不含」的元素；標準的完整語意（BPMN 的權杖語意只以本站的成對規則近似）；建模工具與它們的選單（不寫產品名稱）；從模型產生程式與反向工程；線框圖、原型與可用性測試的實際進行（SA14 以檢查表與分類練習）；ADR、設計文件與審查會議的寫作品質；向利害關係人簡報（SA20）；版本控制的實際操作（SA18 連到 CICD 島以 E25 `git` 撰寫的課）；IDE 的自動重構；SA01 的缺陷修正成本沒有引用任何研究的倍數。

## 13. 風險

- **編輯器在手機上的負擔**：大圖要很多次點選。對策：上限、起始圖與固定部分、每題最多 15 則訊息、真機檢查；SA-0 先用使用案例驗證這個體驗。
- **自動排版的品質**：線交叉、標籤擠在一起。對策：文字版是權威、範例可指定 `at`、Chromium 的外框測試；不追求美觀，追求確定。
- **教學子集與課本不同**：學習者在別處看到回覆可省略、Yourdon 的圓形處理、第 0 層的不同用法。對策：每堂課開頭說明子集與差異；規則與訊息用一樣的名詞。
- **有多種正確答案**：寫成全等的參考答案會拒絕正確的設計。對策：詞庫限定範圍、斷言只寫需求真正要求的、`alternatives`、逐題審稿時列出每個常見錯誤失敗的規則。
- **自由文字不評分**：理由與 ADR 只能以卡片與解說處理，學習者可能覺得被簡化。這是一致的政策（§1.5）。
- **範圍**：八種記法加六個計算器。對策：嚴格的階段邊界、每個模組 300 行以內、只做表格裡的規則。
- **配對規則的改動**（若獲准）：程式課頁面多一段，影響所有程式課的版面程式；沿用 LLM-0 已測過的路徑。
- **共用模組的抽出**（ER 的幾何、devops 的比對）：可能改到已發布課的輸出。對策：抽出前後以既有測試與 E2E 比對逐字相同。
- **與 MIS、UX 的界線**：CA 做得太窄要重做、太寬會拖慢 SA。對策：只做 SA 需要的，§6.6 列出 MIS、UX 之後要加的。

## 14. 決定

### 14.1 需要產品負責人決定（架構或產品層級）

1. **program-code 是否可以與 model-diagram、case-analysis 同課**（§4.2）。影響 SA08、SA10、SA11、SA13、SA16、SA19 六堂；改的是目前所有程式課都遵守的「program-code stands alone」。建議：同意，沿用 LLM-0 的做法。不同意時六堂照沒有 † 的形狀發布。
2. **編輯方式**：只做結構化編輯器、排版由引擎決定、沒有畫布與拖曳（§5.4）。這和 `INTERACTIVE_ACTIVITY_ARCHITECTURE.md` §3 寫的「圖形編輯器」不同，也會成為 UX、UI、IXD 島日後的基礎。
3. **教學子集與比標準嚴格的規則**（§5.2）：明畫回覆、閘道成對、平行分支先合併、工作一進一出、DFD 以名稱與對象平衡、Gane–Sarson 符號、環境圖稱第 0 層（依藍圖）。它們決定了網站教給學習者什麼是「對」。
4. **SA18 不用 devops-explorer 的 D2**（§4.3），與 CICD0 §2 原本的預期不同；或者允許 devops-explorer 與 case-analysis 同課，讓 SA18 也展示 D2。

另外：AUTONOMOUS_CURRICULUM_PROGRESS.md 依規則把 ML 排在 SA 之前（§1.4），先做 SA 的取捨不屬於本文件。

### 14.1a 產品負責人的決定（2026-12-06）

1. **同意** program-code 可以與 model-diagram、case-analysis 同課（†的六堂照 LLM-0 的做法加上建模與分析練習）。
2. **同意** 結構化的圖形編輯器、由引擎自動排版；這個階段不需要畫布或拖曳。
3. **同意** 比標準嚴格的教學規則（§5.2），**條件**：課文必須明白區分「本課的教學限制」與「業界標準的實際規定」，不得把簡化過的 BPMN、UML 或 DFD 規則說成普遍的要求。驗證器的規則訊息與課文都要寫「本課的規則」。
4. **同意** SA18 不使用 DevOps 的部署模擬器（D2），**條件**：保留指向系統與雲端工程群島（CICD 島的部署策略課）的適當交叉參照。

### 14.2 本文件已做的工程決定

- 兩個能力而不是一個，彼此可以同課；SA-1 只需要 case-analysis。
- 所有記法共用一個有型別的圖與記法設定；循序圖的時間順序就是邊的順序，片段是群組（MD4 實作時改成獨立的 `fragments`，見 §22.8）。
- 詞庫（含干擾詞）而不是自由命名；名稱正規化後比對。
- 不做文字記法；不加任何執行期套件；自己的排版與 SVG；循序圖沿用 network-protocol 的格線排版。
- 三層檢查（記法規則、斷言、執行），範例的錯誤示範以 `shows` 標出並由引擎驗證。
- 活動：登錄 `uml-designer`、`process-model`、`requirements-board`、`case-analysis`；不登錄 `decision-simulation`、`case-study-board`；`architecture-diagram` 維持 DB19 的意義。
- 數字一律整數或精確有理數，規則寫在 §6.4；沒有亂數。
- 階段命名 MD1–MD6、CA1–CA6，以 `MODEL_STAGES_BUILT`、`CASE_STAGES_BUILT` 控制課能不能建立（同 `KUBE_STAGES_BUILT`）。
- 抽出 ER 的幾何與 devops 的答案比對成共用模組，既有輸出逐字不變。
- 練習不保存、不計入進度（同所有練習）。

## 15. 沒有把握的地方

- 閘道成對的後支配點規則對「結構不規則但正確」的真實流程是否太嚴；寫 SA07 時若常見的業務流程畫不出來，再考慮放寬（例如允許互斥分支各自結束之外的其他形式）。
- 台灣課堂較常用 Gane–Sarson 或 Yourdon／DeMarco 的 DFD 符號，沒有查證；課文兩種都說明。
- 學習者是否需要手動擺放元素才看得懂超過 15 個節點的圖；SA-2 寫課時以真機確認。
- `textWidth` 對中英混排標籤的估算（ER 沿用至今）在類別成員這種長字串上是否夠準；Chromium 測試會抓出來，但修正的方式（加寬方塊或換行）未定。
- 50 KB 的 chunk 目標是否合理；SA-0 量測後再定。
- MIS10 的供應鏈模擬與 UX09 的旅程地圖該放進 case-analysis 還是另一種能力，留給 MIS-0、UX-0。

## 16. 實作時會改動的既有規則與測試（預告）

- `schema.ts`：新能力、新活動、預備島嶼與前綴、`content.models`、`content.cases`、配對規則（§4.2；program-code 的部分等 §14.1 第 1 項）、範例與練習的計數。
- `lessons.ts`：`saFromBlueprint`、`SA_SHAPES`、兩個 `*_STAGES_BUILT`。`units.ts`：`'systems-analysis': []`。
- `activities.ts`：`case-analysis` 的 `PLANNED` 項目與四個 `IMPLEMENTED_TEXT`（規劃中時不採用，同 CICD-0 的規則）。
- `src/lib/er/layout.ts`：幾何函式移到共用模組（只搬移）。`src/lib/devops/check.ts`：通用的答案比對移到共用模組（只搬移，單位清單留在 devops）。
- `database-lesson.tsx`：加入圖與情境的範例及兩種練習；`lesson-page.tsx`：程式課的建模與分析練習段（等 §14.1 第 1 項）。
- 測試：`tests/devops-capability.test.ts`、`tests/kube-capability.test.ts`、`tests/llm-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 斷言由 `[]` 改為 `['systems-analysis']`（同樣嚴格，KUB-0 的前例）；SA-1 移入 `ISLAND_IDS` 後改回。`tests/curriculum.test.ts` 的「program-code stands alone」斷言（program-code ＋ sql）不變。
- `docs/curriculum/data/island-capabilities.json`、AUTONOMOUS_CURRICULUM_PROGRESS.md（重新產生）、[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) 的學科表與製作佇列、[LESSON_CONTENT_SCHEMA](LESSON_CONTENT_SCHEMA.md) 的新段落。

## 17. SA-0a 實作紀錄

> 2026-12-04。範圍依 SA-0a 的任務說明：§4.4 的登錄（只含 `case-analysis`）、CA1、CA2、CA3。**沒有做**：`model-diagram` 的任何部分（MD1–MD6、`uml-designer`、`process-model`）、program-code 與新能力的配對、CA4–CA6、`SA_SHAPES` 的 SA06–SA20。這些都等 §14.1 的決定。沒有課程內容、沒有新套件、沒有改 `mapState`、GLB、3D、旗標、考試引擎或題庫；島嶼**沒有**移入 `ISLAND_IDS`。

### 17.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/answers/match.ts`（新） | 從 `src/lib/devops/check.ts` 搬出的答案比對：`AnswerValue`、`parseAnswerNumber`、`normWord`、`listWords`、`matchesAnswer`、`formatAnswer`。單位清單由呼叫者傳入；devops 的 `parseDevopsNumber`、`matchesDevopsValue`、`formatDevopsValue`、`DevopsValue` 改成薄包裝，行為逐字不變（`tests/devops-capability.test.ts`、`tests/devops-explorer-dom.test.tsx` 未修改且通過） |
| `src/lib/case/types.ts`（新） | 資料形狀、`CaseQuery`、`CaseExercise`、`CASE_RULES`（每條規則的中文名稱）、`CASE_LIMITS` |
| `src/lib/case/rational.ts`（新） | BigInt 有理數、`parseDecimal`、唯一的進位規則 `roundScaled`、`toDecimal` |
| `src/lib/case/decision.ts`（新，CA2） | 決策表的展開、完整、矛盾、等價（`firstDifference`）、查表（`lookupActions`）、文字版與形狀檢查 |
| `src/lib/case/finance.ts`（新，CA3） | 淨現金流量、累計、折現值、回收期、ROI、NPV（`analyzeFinance`）與形狀檢查 |
| `src/lib/case/query.ts`（新） | `caseQueryValue`：表格查詢、決策表查詢、財務查詢 |
| `src/lib/case/check.ts`（新） | `checkCaseAnswer`（每個失敗都帶規則 id）、`referenceCaseAnswer`、`referenceOrder`、比對 `matchesCaseValue` |
| `src/lib/case/validate.ts`（新） | `caseContentProblems`（§6.5），由 `validateContent` 呼叫並加上課程編號 |
| `src/components/curriculum/case-tables.tsx`（新，無狀態） | 資料表與決策表（含逐條規則的文字版、練習留白的「？」），伺服器與練習共用 |
| `src/components/curriculum/case-lesson.tsx`（新，伺服器） | 情境的畫面（`CaseScenarioView`、`caseExamples`）、練習的外框與參考解答（`CaseExerciseView`）、`CASE_EXERCISE_NOTICE` |
| `src/components/curriculum/case-lazy.tsx`、`case-board.tsx`、`case-board.module.css`（新，用戶端） | 以 `next/dynamic` 延後載入的練習：分類、排序、矩陣、決策表、數值題 |
| `src/content/curriculum/schema.ts` | `PREPARED_ISLAND_IDS = ['systems-analysis']`、`'SA'` 前綴、`case-analysis` 能力、`case-analysis` 與 `requirements-board` 活動、`CASE_ACTIVITIES`、配對與活動規則、`LessonContent.cases`、雙向綁定、非程式課的範例與練習計數 |
| `src/content/curriculum/lessons.ts` | `SA_SHAPES`（SA01–SA05）、`CASE_STAGES_BUILT = ['CA1', 'CA2', 'CA3']`、`saFromBlueprint` |
| `src/content/curriculum/units.ts` | `'systems-analysis': []` |
| `src/content/world/activities.ts` | `case-analysis` 的 `PLANNED` 項目；`case-analysis`、`requirements-board` 的 `IMPLEMENTED_TEXT`（規劃中時不採用，SA01、SA04 發布後才顯示） |
| `src/components/curriculum/database-lesson.tsx` | 非程式課的頁面加上情境範例、練習與說明 |
| `docs/curriculum/data/island-capabilities.json`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` | SA 改為 `prepared`（見 17.8），並以 `scripts/curriculum-queue.ts` 重新產生 |
| 測試 | `tests/case-analysis.test.ts`、`tests/sa-capability.test.ts`、`tests/case-board-dom.test.tsx`、`tests/support/case-fixture.ts`（新）；`tests/devops-capability.test.ts`、`tests/kube-capability.test.ts`、`tests/llm-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 由 `[]` 改為 `['systems-analysis']`（同樣嚴格，§16 的預告） |

### 17.2 登錄

- `case-analysis` 只能與 `visualization` 同課（`model-diagram` 在 MD1 加入同一張表 `CASE_COMPANIONS`）；`program-code stands alone` 與 `python-code` 的規則不變，所以 program-code ＋ case-analysis 仍被拒絕（§14.1 第 1 項未決）。
- 有 `case-analysis` 的課，活動必須是 `case-analysis`、`requirements-board` 或 `challenge-stages`（後者另需 `visualization`）；兩個活動都綁到 `case-analysis`（`CAPABILITY_ACTIVITY`）。
- 雙向綁定：宣告能力就要有 `content.cases`，有 `content.cases` 就要宣告能力。情境算範例（每個都要在段落中以 `{ type: 'example', id }` 顯示），個案練習算練習。
- `saFromBlueprint` 依 `SA_STAGE_FAMILIES` 檢查階段：`CA\d` 對照 `CASE_STAGES_BUILT`，`MD\d` 的已建清單是空的，所以任何要 MD 階段的列都會拋出「the model-diagram stage MD1 is not built yet」。之後加 SA06–SA20 是在 `SA_SHAPES` 多寫幾列、在 `SA_STAGE_FAMILIES` 換上 `MODEL_STAGES_BUILT`、在 `LESSON_ACTIVITIES` 加上 `uml-designer` 與 `process-model`，都是加法。

### 17.3 資料形狀（實作）

```ts
cases: {
  scenarios: [{ id, title, description,
    tables?: [{ id, title, head: string[], rows: string[][], numeric?: string[] }],   // numeric 欄的格子寫 "1200"、"-3.5"
    cards?: [{ id, text, source? }],
    decisionTables?: [{ id, title, conditions: [{ id, label, values: string[] }], actions: [{ id, label }],
      rules: [{ id, when: Record<條件 id, 值 | '-'>, then: 動作 id[] }],   // when 沒寫的條件等於 '-'
      expand?: true }],                                                   // 範例才用：在表下列出每種組合
    finance?: { rateBasisPoints, years: [{ cost, benefit }], worked?: true } }],   // 整數元；worked 只給範例
  exercises: CaseExercise[],
}
// 每個練習都有：id, title, statement, hints, explanation, scenario（情境 id）, mistakes: [{ answer, rule, why }]
```

學習者的答案（也是 `mistakes[].answer` 的形狀）一律是 `Record<string, string>`：分類是「項目 id → 類別 id」、排序是 `order`（以逗號分隔的項目 id）、矩陣是 `'列|欄' → 值 id`、數值題是 `value`（表格題是各空格的 id）、選擇題是 `choice`（選項的索引）、決策表是 `'規則.條件或動作' → 值、'-'、'yes' 或 'no'`。

### 17.4 練習種類與檢查

| `kind` | 課程寫的 | 檢查與規則 id |
|---|---|---|
| `classify` | `items`（卡片 id）、`categories`、`answer`、選用 `accept`、`distinct`、`limits: { table, match, column, min?, max? }` | 類別是 `answer` 或 `accept` 之一（`classify.missing`、`classify.category`）；`distinct` 時每個類別最多一項（`classify.distinct`）；`limits` 時每個類別「`match` 欄等於項目 id 的那一列」的 `column` 合計在上下限內（`classify.limit`）。沒有 `accept` 的項目就是固定的項目，所以「符合固定項目與上限的分法都通過」 |
| `order` | `items`（就是起始順序）、`before: [a, b][]` | 只檢查先後關係，任何拓樸排序都通過（`order.missing`、`order.before`）；參考順序由引擎從起始順序穩定地算出（`referenceOrder`），課程不寫。情境的卡片會照寫的順序列在課程頁上，所以也不能照正確的順序寫（FIX-ORDER，`tests/case-order-lists.test.ts`） |
| `matrix` | `rows`、`columns`、`values`、`rules`、`reference` | `count`：某一列（或欄）在 `of` 指定的格子裡，值為 `value` 的格數在 `min`／`max` 內，`lines` 可限定哪些列（欄）；`cell`：某格必須（`must: true`）或不可以是某值（`matrix.value`、`matrix.count`、`matrix.cell`）。規則的 `label` 在檢查前列出，所以只寫要檢查什麼、依據哪一條原則，不寫哪一格填什麼；幾條規則可以共用一個 `label`，只列一次。檢查的訊息不寫出空白格在哪一欄（FIX-MATRIX，`tests/case-matrix-feedback.test.ts`） |
| `number`、`field`、`table` | `blank` 或 `blanks: [{ id, label, query }]` | 值由 `query` 算出；數字在值的小數位數上恰好相等，接受全形數字、千分位與單位（`value.missing`、`value.format`、`value.wrong`） |
| `choice` | `query`、`options: [{ value, label }]` | 資料恰好讓一個選項正確（`choice.missing`、`choice.wrong`） |
| `decision-table`（CA2） | `table`（情境裡的決策表就是政策）、`blanks: [{ rule, fields? }]`（`fields` 省略＝整條規則） | 學習者補完的表：完整（`decision.incomplete`）、沒有矛盾（`decision.contradiction`）、每種組合的動作與政策相同（`decision.differs`）；只說出組合，不說動作；空格沒填是 `decision.missing`。寫法不同但等價的表通過 |

查詢（`CaseQuery`）：`cell`（`row` 從 1 起算，或 `where` 恰好選出一列）、`sum`（`column`，或 `by` 一個分數：兩欄的乘積或整數加權和）、`count`、`select`（`where` 選出的列的某欄，任何順序都可）、`rank`（依 `{ column }`、`{ product }` 或 `{ weights }` 排序，`order: 'desc' | 'asc'`，回傳 `label` 欄；有 `position` 時是那一名，沒有時是整個排序；`tieBreak` 是數字欄）、`rule`（決策表在 `when` 下的動作）、`decision`（`combinations`、`uncovered`、`contradictions`、`rules` 的個數）、`finance`（`net`、`cumulative`、`discounted` 要 `year`；`total-cost`、`total-benefit`、`payback`、`roi`、`npv`）。`where` 的條件是 `{ column, op, value }` 或與同列另一欄比較的 `{ column, op, other }`；文字欄只能用 `==`、`!=`。

最小的例子（取自 `tests/support/case-fixture.ts`）：

```ts
{ kind: 'classify', scenario: 'stories', items: ['S1', 'S2', 'S3'], categories: [{ id: 'must', label: 'Must' }, { id: 'should', label: 'Should' }],
  answer: { S1: 'must', S2: 'must', S3: 'should' }, accept: { S3: ['must'] },
  limits: { table: 'estimates', match: '故事', column: '估點', max: { must: 8 } },
  mistakes: [{ answer: { S1: 'must', S2: 'must', S3: 'must' }, rule: 'classify.limit', why: '超過容量。' }], … }
{ kind: 'order', scenario: 'campus', items: ['g-switch', 'g-backup', 'g-migrate'], before: [['g-backup', 'g-migrate'], ['g-migrate', 'g-switch']], … }
{ kind: 'matrix', rows: [{ id: 'R1', label: 'R1 登入' }], columns: [{ id: 'T1', label: 'T1 登入測試' }], values: [{ id: 'x', label: '✓' }],
  rules: [{ rule: 'count', label: '每個需求至少有一個測試', per: 'row', value: 'x', min: 1 }], reference: { 'R1|T1': 'x' }, … }
{ kind: 'number', blank: { id: 'value', label: '修正成本合計（元）', query: { query: 'sum', table: 'found', by: { product: ['缺陷數', '每個缺陷的修正成本（元）'] }, unit: '元' } }, … }
{ kind: 'field', blank: { id: 'value', label: '超過 WIP 上限的欄', query: { query: 'select', table: 'kanban', column: '欄', where: [{ column: '卡片數', op: '>', other: 'WIP 上限' }] } }, … }
{ kind: 'choice', query: { query: 'rule', table: 'choose', when: { req: '否', size: '小', reg: '否' } }, options: [{ value: 'scrum', label: 'Scrum' }, { value: 'v', label: 'V 模型' }], … }
{ kind: 'table', blanks: [{ id: 'payback', label: '回收期（年）', query: { query: 'finance', metric: 'payback' } }, { id: 'npv', label: 'NPV（元）', query: { query: 'finance', metric: 'npv' } }], … }
{ kind: 'decision-table', table: 'choose', blanks: [{ rule: 'R3' }, { rule: 'R4', fields: ['size'] }], … }
```

### 17.5 算術規則（實作）

- **精確**：表格的數字以字串讀成 BigInt 有理數（`parseDecimal`），加總、乘積、加權和、比較都精確；`0.1 + 0.2` 就是 `0.3`。
- **唯一的進位規則**（`rational.ts` 的 `roundScaled`，與 devops 的 `roundHalfUp` 相同）：值乘以 10 的小數位數次方，加 ½ 後無條件捨去。也就是「一半一律往正無限大進位」：2.45 → 2.5、−2.45 → −2.4（一位小數）；1234.5 → 1235、−1234.5 → −1234（整數）。只在顯示與比對時進位一次，中間不進位。
- **小數位數**：表格的數字保留該欄寫出的最多小數位數（`1.25` 與 `2` 同欄 → 兩位）；乘積是兩欄位數相加；加權和取各欄最多的位數；`count` 與決策表的個數是整數。
- **財務**（`finance.ts`）：第 0 年是期初投資，Nₜ ＝ 效益 − 成本，Cₜ 是累計。回收期：第一個 Cₜ ≥ 0 的年 t；t ＝ 0 時是 0，否則 (t − 1) ＋ (−Cₜ₋₁) ÷ Nₜ，一位小數；資料內沒有 Cₜ ≥ 0 時是文字「期間內無法回收」（之後再轉負不影響，只看第一次）。ROI ＝（Σ效益 − Σ成本）÷ Σ成本 × 100%，一位小數；Σ成本為 0 時無法計算（驗證錯誤）。NPV ＝ Σ Nₜ × 10000ᵗ ÷ (10000 ＋ r)ᵗ，r 是萬分比，精確相加後四捨五入到整數元；單一年的折現值也各自進位顯示，所以進位後的折現值相加可能和 NPV 差 1 元。範例：−100,000、40,000、40,000、40,000，5% → 回收期 2.5 年、ROI 15.4%、NPV 8,930 元（精確值 8,929.921175…）。
- **決策表**（`decision.ts`）：組合依條件的順序展開，第一個條件變化最慢；`'-'` 符合任何值；完整、矛盾、等價、查表如 §6.4；最多 6 個條件、256 種組合。

### 17.6 頁面與載入

- 情境在伺服器上畫成表格與清單（它們本身就是文字版）：資料表有標題（`caption`），決策表另有逐條規則的文字版，練習要補的格子顯示「？」；`finance.worked` 與 `expand` 的範例把算式與所有組合寫成文字。寬表格在自己的框裡左右捲動（`role="region"`、可用鍵盤聚焦），頁面本身不水平捲動。每個情境都標示「示意資料」。
- 練習由 `case-lazy.tsx` 以 `next/dynamic` 載入 `case-board.tsx`（與它的 CSS）：只有畫出練習的頁面在水合後下載。控制項都是原生的 `select`、`input`、`button`，都有名稱；分類與矩陣是選單、排序是「上移／下移」按鈕（移動後焦點留在同一項，以 `aria-live` 說出新位置，到頭時改到另一個按鈕）；按「檢查」後摘要在 `role="status"` 宣告並說出第一條不符合的規則，所有失敗另列成清單；控制項至少 44 px 高、輸入字級 16 px；數值的輸入框用一般鍵盤（手機的數字鍵盤沒有負號，而 NPV、ROI 與累計可能是負的）。
- 引擎模組沒有任何頂層的函式呼叫（`ZERO` 直接寫成物件），因為 `schema.ts` 被用戶端模組匯入；有副作用的頂層呼叫會讓打包工具保留整個 case 引擎（第一次建置時就發生過，見 17.9）。

### 17.7 給 SA01–SA05 作者的已知限制

- 表格的數字只寫純數字字串：`'1200'`、`'-3.5'`，不寫千分位、單位或全形（`'1,200'` 是驗證錯誤）；單位寫在欄名（「金額（元）」）。最多 4 位小數、絕對值不超過 10¹⁰。
- 財務金額是整數元、利率是 0–5000 的整數萬分比（`500` ＝ 5%）、第 0 年之後最多 10 年。從不回收的回收期是文字，題目要用 `field`（或 `table` 的空格），不能用 `number`。
- 負數的一半往 0 的方向（−12.25% 顯示 −12.2%）：課文若說「四捨五入」，例子避開負數剛好一半的情況，或說明本課程的規則。
- `cell` 必須恰好選出一列；`rank` 問某一名時那一名不能平手（加上數字欄的 `tieBreak`），問整個排序時任何兩名都不能平手；文字欄不能比大小。
- `limits` 的表格要有一欄存放卡片 id（例：卡片 `S1` 的文字是「S1 讀者可以用學號登入」，表格的「故事」欄寫 `S1`），每個項目恰好一列。
- 被 `decision-table` 練習使用的決策表必須完整、沒有矛盾、不能 `expand`；它出現在範例時要補的格子顯示「？」。對 `expand` 的表或 `worked` 的現金流量出題是驗證錯誤（範例已經寫出答案）。
- 排序的起始順序（`items`）本身不能已經符合所有先後關係；矩陣全空時必須不通過；每個常見錯誤要寫 `rule`，驗證器確認它不通過**而且**失敗在這條規則上。
- 同一張決策表若既被 `decision-table` 練習留白、又被 `rule` 查詢出題，學習者在範例裡看到的是「？」：查詢的組合最好落在沒有留白的規則上，或在題目說明「先補完上一題的表」。
- 上限：分類 20 項、排序 12 項、矩陣 12 × 8、每個情境 30 張卡片、表格 50 列 × 10 欄。
- **不支援**：自由文字評分、拖曳、矩陣一格多個值、一個項目同時放多個類別、部分給分、要徑與甘特圖、速度與 Sprint 數（CA6）、對比（CA4）、分支涵蓋（CA5）、風險矩陣的門檻查表等級、可調利率或可選條件的互動探索器（範例目前是靜態的 `worked`／`expand`）、任何圖（`model-diagram`）、與 program-code 同課。

### 17.8 與設計不同的地方與理由

- **CA2、CA3 在 SA-0a 完成**（設計排在 SA-1）、**MD1 沒做**：依任務說明；§8 的「SA-1 只依賴 SA-0a」因此成立。
- **`classify` 的 `limits`**：設計說「符合 `answer` 中固定項目與上限的分法都通過」。實作把「固定」定義為沒有 `accept` 的項目：每個項目一律必須是 `answer` 或 `accept` 之一，再加上各類別合計的上下限。這樣分類只有一套語意，彈性完全由 `accept` 表達，驗證器也只需要確認參考分法通過。
- **常見錯誤帶 `rule`**：設計說測試要列出每個常見錯誤失敗的規則；實作把它變成資料，驗證器確認失敗正好包含這條規則，頁面的「常見錯誤」也顯示「違反：…」。
- **查詢多了**：`select`（看板超過 WIP 上限的欄這類「哪幾個」的答案，任何順序都可）、`sum` 的 `by`（缺陷數 × 每個的成本）、`where` 與同列另一欄比較、`decision` 的個數。這些是 SA01、SA02 的設計（§3）需要、而 `cell`、`sum`、`count`、`rank` 表達不了的。`schedule`、`contrast`、`coverage` 屬 CA4–CA6，沒有做。
- **共用比對的 `unordered`**：放在 case 的 `matchesCaseValue`，共用的 `matchesAnswer` 與 devops 原本的比對完全相同，devops 的頁面不多帶任何程式。
- **探索器**：§7 的 CA2「決策表的探索器」與 CA3「可改利率的探索器」沒有做（任務說明不含）；改以伺服器畫的 `expand`、`worked` 範例呈現同樣的資訊，不需要用戶端程式。
- **測試檔**：決策表與財務的測試在 `tests/case-analysis.test.ts` 裡（設計原本分成 `case-decision`、`case-finance` 兩個檔），依任務說明集中在一個檔。
- **`island-capabilities.json`**：SA 改為 `prepared`。SA-0a 之後 SA01–SA05 已經可以撰寫，不改的話佇列仍會說 SA 缺少能力、不會把 SA01–SA05 排進「下一批」。說明欄寫清楚 SA06–SA20 仍要 `model-diagram`、CA4–CA6 與 §14.1 的決定。重新產生的佇列把 SA01–SA05 列為下一批；要撤回只需改回這一項並重新產生。

### 17.9 驗證紀錄

2026-12-04，在任務指定的副本上（不是 Git 工作目錄；沒有 Git 操作、沒有新增或升級套件）。

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/case-analysis.test.ts` 25 項（每種練習的參考答案、其他正確答案、常見錯誤與規則；部分順序的 120 種排列中恰好 12 種通過；表格查詢的手算值、小數位數與平手；決策表的展開、缺列、矛盾、等價與查表；財務的手算值、200 組以獨立 BigInt 算式交叉比對的 NPV、進位的邊界、無法回收與第 0 年回收；驗證訊息帶課程編號）、`tests/sa-capability.test.ts` 11 項（另有共用的終端機課預先驗證 69 項）、`tests/case-board-dom.test.tsx` 12 項（名稱、鍵盤、焦點、`role="status"`、檢查結果、伺服器畫的情境）；固定的測試課 `tests/support/case-fixture.ts`（SA03 的大綱，八種練習都有）通過 `validateContent` 與發布閘門，沒有登錄進課綱 |
| 完整 Vitest（JDK 在 PATH） | 179 個檔案全部通過：5,474 項通過、9 項跳過（既有的跳過）。同一份程式稍早的一次完整執行在機器負載約 25 時，`tests/world-review.test.tsx` 的兩項（第一次載入世界頁面）超過每項 5 秒的上限；單獨重跑全部通過（1.9 秒），最後這次完整執行也通過 |
| `tsc --noEmit` | 通過 |
| ESLint（整個副本） | 0 個錯誤；12 個警告都在這次沒有改動的檔案（既有），改動與新增的檔案 0 個警告 |
| `next build` | 通過 |
| `curriculum-queue.ts --check`、`course-progress.ts --check` | 都是最新；佇列因 `island-capabilities.json` 的 SA 改為 `prepared` 而重新產生過一次（「下一批」變成 SA01–SA05） |
| 375 px 手機寬度（暫時的本機預覽頁，檢查完已刪除，不在變更裡） | 七個情境與十四個練習全部畫出、延後載入的練習都出現；`scrollWidth` 375，沒有水平捲動；實際按 Enter 與空白鍵操作「下移」，焦點留在同一項、`aria-live` 說出「「測試」現在是第 3 項（共 6 項）。」；按 Enter 檢查後 `role="status"` 說出第一條不符合的規則；選單與按鈕至少 44 px，單選鈕的標籤 44–46 px |

**初始 JavaScript**（`next build` 預先產生的 HTML 裡 `<script src>` 的檔案合計；與同一副本在任何修改之前的建置比較）：

| 頁面 | 修改前（原始／gzip，位元組） | 修改後 | 差異 |
|---|---|---|---|
| `/` | 698,638／221,727 | 698,638／221,727 | 0（同一批檔案） |
| `/curriculum` | 661,848／207,229 | 661,848／207,229 | 0 |
| `/world`、`/regions/cs`、`/learn`、`/islands` | — | 沒有任何改動過的檔案、沒有 case 的程式 | 0 |
| 每一堂課的頁面（程式 F05、資料庫 DB01 與 DB08、網路 CN01、終端機 LNX01、devops CICD01 與 KUB13：同一條路由，載入同樣的 15 個檔案） | 2,750,356／920,448 | 2,750,914／920,758 | ＋558／＋310 |

課程頁多出的 310 位元組（gzip）是兩件事：`case-lazy.tsx` 的延後載入樁（只有載入 `case-board` 的那幾行，在每堂課都會載入的 `next/dynamic` 共用檔案裡），以及共用比對從 devops 的檔案搬到同一個共用檔案後的模組外殼（devops 的檔案因此少了 377／144 位元組）。case 的引擎與練習（`225l3hzh_9s7b.js` 26,755／9,560 位元組，加上 1,571／608 位元組的 CSS）只在畫出練習的頁面、水合之後才下載，任何既有頁面的初始檔案都沒有 case 的規則 id 或訊息。第一次建置時 `rational.ts` 的 `ZERO = rat(0)` 是頂層的函式呼叫，打包工具因此把整個 case 引擎（約 15 KB）留在每堂課的初始檔案裡；改成直接寫出物件後就消失了（17.6）。

**沒有驗證的**：沒有任何 SA 課的頁面（島嶼仍是預備狀態），所以沒有 E2E、沒有 Chromium 的版面測試，也沒有真機；這些在 SA-1 發布 SA01 時做。

### 17.10 SA-1 的兩個引擎修正

SA-1（2026-12-04，批次 63）發布 SA01–SA05 時，課程作者找到兩個問題，修在引擎而不是課程：

- **數值答案的減號**：情境的表格把負的金額印成 Unicode 減號 `−`（U+2212），共用的 `parseAnswerNumber`（`src/lib/answers/match.ts`）卻只認 `-`，學習者從頁面複製的值會被判為「填一個數字」。現在數字開頭的 `−` 與全形 `－`（U+FF0D，NFKC 本來就轉成 `-`）都當成負號；只在開頭，夾在數字之間或連續兩個仍不是數字。devops-explorer 共用同一個解析，所以它也接受這兩個符號，其餘行為不變（`tests/case-analysis.test.ts`、`tests/devops-capability.test.ts`、`tests/case-board-dom.test.tsx`）。
- **練習裡的說話者**：練習的卡片只顯示 `text`，沒有顯示 `source`（訪談逐字稿裡說話的人），SA04 的學習者要回到上面的情境才查得到。現在 `case-board.tsx` 在分類與排序的每張卡片的文字後面，以和情境相同的樣式（`curriculum.module.css` 的 `muted`，括號）顯示 `source`；分類項目的群組名稱因此包含說話的人，選單與按鈕的名稱不變（`tests/case-board-dom.test.tsx`）。課程檔案沒有修改。

## 18. MD1 實作紀錄

> 2026-12-06。範圍依 SA-0b（MD1）的任務說明：`model-diagram` 的核心（有型別的圖、記法設定、詞庫與干擾詞、結構化編輯器、格子排版、伺服器畫的 SVG 與文字版、規則框架、斷言、`fromReference`、`modelContentProblems`）與使用案例記法；§4 的登錄與 SA06 的 `SA_SHAPES` 列。§14.1a 的四項：第 1 項（program-code 配對）**沒有做**，留給 MD3（SA08 起）；第 2 項就是這次的編輯器（沒有畫布、沒有拖曳、由引擎排版）；第 3 項的條件落實為每條規則的 `standard`／`lesson` 旗標（18.4）；第 4 項與 MD1 無關。**沒有做**：MD2–MD6、`process-model` 活動、任何課程。沒有新增或升級套件；沒有改 `mapState`、GLB、3D、旗標；`island-capabilities.json` 的 SA 仍是 `missing`（只改能力與說明的文字，狀態由整合決定）。

### 18.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/diagram/geometry.ts`（新） | 從 `src/lib/er/layout.ts` **只搬移**的平面幾何：`Point`、`BoxLayout`、`textWidth`、`centre`、`unit`、`edgePoint`。ER 的排版改為匯入它（`Point`、`BoxLayout`、`textWidth` 仍從 `er/layout.ts` 匯出，既有的匯入不變），ER 的輸出逐位元組不變（18.9） |
| `src/lib/model/types.ts`（新） | 資料形狀：`ModelDiagram`（節點、邊、群組）、`ModelTerm`、`ModelAssertion`、`ModelDiagramExample`、`ModelExercise`、`ModelLessonContent`、`ModelFailure`、`MODEL_LIMITS`；`MODEL_NOTATIONS = ['use-case']` |
| `src/lib/model/profiles.ts`（新） | 記法設定：使用案例圖的元素、群組、關係種類與兩端、規則清單、預設放進邊界的種類；名稱正規化 `normName`（NFKC、去頭尾空白、不分大小寫）；中英文之間補空格的 `spaced`（「」裡的名稱不動） |
| `src/lib/model/rules.ts`（新） | 規則框架：每條規則有 `label`、`scope`（`standard`／`lesson`）、`optional`、`note`（本課的規則比記法嚴格在哪裡）與 `check`；共通規則 `model.ends`、`model.duplicate`、`model.duplicate-edge`；`ruleLabel`（範圍在前：「UML 的規定：…」「本課的規則：…」）、`alwaysRules`、`optionalRules`、`ruleFailures` |
| `src/lib/model/use-case.ts`（新） | 使用案例記法的八條規則（18.4） |
| `src/lib/model/graph.ts`（新） | 依 id、依名稱找元素，依模型順序找出某種關係的循環 |
| `src/lib/model/assert.ts`（新） | 斷言 `node`、`no-node`、`edge`、`no-edge`、`count`、`rule` 的判定與訊息；`fromReference`；`distractors`；`effectiveChecks` |
| `src/lib/model/check.ts`（新） | `checkModel`（規則再斷言，同一種格式回報）、`checkList`（檢查前列出的項目）、`activeRules`、`itemLabel` |
| `src/lib/model/text.ts`（新） | 文字版 `describeModel`（可標出違規） |
| `src/lib/model/layout.ts`（新） | 使用案例圖的確定性格子排版 `layoutModel`、線與形狀邊緣的交點 `outline` |
| `src/lib/model/validate.ts`（新） | `modelContentProblems`（由 `validateContent` 呼叫並加上課程編號）、`exampleViolations` |
| `src/components/curriculum/model-diagram.tsx`（新，無狀態） | SVG 與文字版、`ModelLegend`；伺服器畫範例、編輯器畫預覽 |
| `src/components/curriculum/model-lesson.tsx`（新，伺服器） | 範例（刻意示範錯誤的範例列出引擎算出的違規）、練習的外框與參考答案、`MODEL_EXERCISE_NOTICE` |
| `src/components/curriculum/model-lazy.tsx`、`model-editor.tsx`、`model-editor.module.css`（新，用戶端） | 以 `next/dynamic` 延後載入的結構化編輯器 |
| `src/content/curriculum/schema.ts` | `model-diagram` 能力、`uml-designer` 活動、`MODEL_ACTIVITIES`、`MODEL_COMPANIONS`、`CASE_COMPANIONS` 加上 `model-diagram`、活動規則、`LessonContent.models`、雙向綁定、非程式課的範例與練習計數 |
| `src/content/curriculum/lessons.ts` | `MODEL_STAGES_BUILT = ['MD1']`、`SA_STAGE_FAMILIES` 的 MD 家族改用它、`SA_SHAPES.SA06` |
| `src/content/world/activities.ts` | `uml-designer` 的 `IMPLEMENTED_TEXT`（規劃中時不採用，SA06 發布後才顯示） |
| `src/components/curriculum/database-lesson.tsx` | 非程式課的頁面加上模型範例、練習與說明 |
| `docs/curriculum/data/island-capabilities.json`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` | SA 的能力與說明文字（狀態不變），並以 `scripts/curriculum-queue.ts` 重新產生 |
| 測試 | 新增 `tests/model-diagram.test.ts`、`tests/model-capability.test.ts`、`tests/model-editor-dom.test.tsx`、`tests/support/model-fixture.ts`；修改 `tests/sa-capability.test.ts`、`tests/mis-capability.test.ts`（18.2） |

### 18.2 登錄

- `LESSON_CAPABILITIES` 最後加上 `model-diagram`，`LESSON_ACTIVITIES` 最後加上 `uml-designer`（`CAPABILITY_ACTIVITY['uml-designer'] = 'model-diagram'`）。`process-model` 等 MD2 才登錄。
- **配對**：`MODEL_COMPANIONS = ['model-diagram', 'case-analysis', 'visualization']`；`CASE_COMPANIONS` 加上 `model-diagram`（「case-analysis is combined with model-diagram and visualization only」）。`program-code stands alone` 不變，所以 program-code ＋ model-diagram 仍被拒絕（§14.1a 第 1 項在 MD3 才做）。
- **活動**：宣告 `case-analysis` 或 `model-diagram` 的課，活動必須是它宣告的能力的活動之一或 `challenge-stages`；兩個都宣告時，任何一方的活動都可以（SA06 用 `uml-designer`，之後 SA14 可以用 `case-analysis`）。兩個都宣告而活動不對時只報一次（由 case-analysis 的訊息列出兩方的活動）。
- **雙向綁定**：宣告 `model-diagram` 就要有 `content.models`，有 `content.models` 就要宣告它。範例圖算範例（每張都要在段落中以 `{ type: 'example', id }` 顯示），建構練習算練習。
- **逐課表格**：`SA_SHAPES.SA06 = { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'CA1'] }`；`saFromBlueprint('SA06')` 現在建得出來。SA07 起仍沒有列（要 MD2–MD6）；任何需要 MD2–MD6 的列都拋出「the model-diagram stage MDn is not built yet」。MIS 與 SA 共用階段家族，MIS 的列都沒有用到 model-diagram。
- **活動登錄**：`uml-designer` 在沒有完整的課用它之前仍是規劃中（版本 0.1.0、無障礙說明是「必要：…」），SA06 發布後才變成已實作並採用新的 `IMPLEMENTED_TEXT`。
- **改到的既有測試**（同樣嚴格，KUB-0 的前例）：`tests/sa-capability.test.ts` 原本斷言 `model-diagram` 與 `uml-designer` 沒有登錄、`SA_SHAPES` 只有五列、SA06 沒有列、`CASE_COMPANIONS` 的舊訊息；現在逐項斷言新的狀態（登錄了、六列且 SA06 的列逐欄比對、SA07 與 SA08 沒有列、MD3 與 MD5 拋出、`process-model` 未登錄、`uml-designer` 仍是規劃中）。`tests/mis-capability.test.ts` 原本斷言 `model-diagram` 沒有登錄；現在斷言它已登錄、`MODEL_STAGES_BUILT` 只有 MD1，而且沒有任何 MIS 的列用到 `model-diagram` 或 MD 階段。

### 18.3 資料形狀（實作）

```ts
// 圖：每個元素的名稱都是練習詞庫裡的詞；`in` 是所在的群組（系統邊界）。關聯不分方向，其他關係有方向。
interface ModelDiagram { notation: 'use-case'; nodes: ModelNode[]; edges: ModelEdge[]; groups?: ModelGroup[] }
interface ModelNode { id: string; kind: 'actor' | 'use-case'; name: string; in?: string }
interface ModelEdge { id: string; kind: 'association' | 'include' | 'extend' | 'generalization'; from: string; to: string; label?: string }  // label：extend 的條件
interface ModelGroup { id: string; kind: 'boundary'; name: string }

models: {
  diagrams: [{ id, title, description, diagram: ModelDiagram,
    at?: Record<元素 id, [欄, 列]>,      // 邊界內的元素 [欄, 列]；邊界外的參與者 [邊（0 左、1 右）, 列]
    shows?: string[] }],                  // 刻意示範的規則：恰好是這些規則不成立
  exercises: [{ id, title, statement, hints, explanation, kind: 'build',
    terms: { name: string; kinds: string[] }[],   // 詞庫：每個詞可以畫成哪些種類（含 'boundary'）；要有干擾詞
    labels?: string[],                            // extend 條件的選項
    starter: ModelDiagram, solution: ModelDiagram, alternatives?: ModelDiagram[],
    rules?: string[],                             // 開啟的選用規則
    fromReference?: boolean,                      // 也檢查參考圖的每個元素與關係、每種關係的數量
    checks: ModelAssertion[],                     // 需求，以需求的話寫標籤
    mistakes: { diagram: ModelDiagram; rule: string; why: string }[] }],  // rule：規則 id 或檢查 id
}

type ModelAssertion = { id: string; label: string; hint?: string } & (
  | { check: 'node'; name: string; kind?: string; in?: string }      // in：群組的名稱
  | { check: 'no-node'; name: string; kind?: string }
  | { check: 'edge'; kind: string; from: string; to: string; edgeLabel?: string }
  | { check: 'no-edge'; kind?: string; from: string; to: string }     // 不寫 kind：兩者之間不能有任何關係
  | { check: 'count'; of: 'node' | 'edge' | 'group'; kind?: string; min?: number; max?: number }
  | { check: 'rule'; rule: string });                                // 只能是選用規則
```

最小的練習（取自 `tests/support/model-fixture.ts`，縮短）：

```ts
const SYSTEM = '圖書借閱系統';
{ id: 'x-library', kind: 'build', title: '自助借書的使用案例圖', statement: '依需求畫出…', hints: ['…'], explanation: '…',
  terms: [{ name: SYSTEM, kinds: ['boundary'] }, { name: '讀者', kinds: ['actor', 'use-case'] }, { name: '借書', kinds: ['actor', 'use-case'] },
    { name: '驗證身分', kinds: ['actor', 'use-case'] }, { name: '借閱紀錄', kinds: ['actor', 'use-case'] }],      // 借閱紀錄是干擾詞
  starter: { notation: 'use-case', groups: [{ id: 'g1', kind: 'boundary', name: SYSTEM }],
    nodes: [{ id: 'n1', kind: 'actor', name: '讀者' }], edges: [] },
  solution: { notation: 'use-case', groups: [{ id: 'g1', kind: 'boundary', name: SYSTEM }],
    nodes: [{ id: 'n1', kind: 'actor', name: '讀者' }, { id: 'n2', kind: 'use-case', name: '借書', in: 'g1' }, { id: 'n3', kind: 'use-case', name: '驗證身分', in: 'g1' }],
    edges: [{ id: 'e1', kind: 'association', from: 'n1', to: 'n2' }, { id: 'e2', kind: 'include', from: 'n2', to: 'n3' }] },
  fromReference: true,
  checks: [{ id: 'R1', label: '需求 R1：每次借書都要先驗證身分', check: 'edge', kind: 'include', from: '借書', to: '驗證身分' }],
  mistakes: [{ diagram: /* include 畫反：驗證身分 → 借書 */, rule: 'R1', why: 'include 的方向反了。' }] }
```

學習者畫的圖的 id 由編輯器產生（`n1…`、`e1…`、`g1…`），所以斷言一律以名稱寫；同一張圖裡同名的元素只能畫一次（`model.duplicate`）。

### 18.4 使用案例子集與規則

子集：參與者（人形）、使用案例（橢圓）、**一個**系統邊界（方框）；關聯（實線、不分方向、只連參與者與使用案例）、include 與 extend（虛線箭頭，只連兩個使用案例；extend 可以寫條件）、一般化（空心三角形，兩個參與者或兩個使用案例之間）。不含：多個系統、關聯的多重性與導覽方向、參與者之間的關聯、註解、extension point。

| 規則 | 一律／選用 | 範圍 | 條件 | 訊息例 |
|---|---|---|---|---|
| `model.ends` | 一律 | **標準**（UML 的規定） | 關係連接的元素種類合乎記法；兩端存在而且是兩個不同的元素 | 「include 只能連接兩個使用案例：「館員」是參與者、「借書」是使用案例。」 |
| `model.duplicate` | 一律 | **標準** | 同名（正規化後）的元素或群組只畫一次 | 「「借書」畫了 2 次：同一張圖裡同名的元素就是同一個元素，只畫一次。」 |
| `model.duplicate-edge` | 一律 | **本課的規則** | 同一種關係在兩個元素之間只畫一次（關聯不分方向） | 「「讀者」與「借書」之間畫了 2 條關聯（本課的規則：同一種關係在兩個元素之間只畫一次）。」 |
| `uc.actor-outside` | 一律 | **標準** | 參與者畫在系統邊界外 | 「參與者「館員」畫在系統邊界「圖書借閱系統」裡面：參與者代表系統外部的人或其他系統，要畫在邊界外。」 |
| `uc.boundary` | 一律 | **本課的規則** | 有使用案例時畫出系統邊界，每個使用案例都在邊界內 | 「使用案例「繳交罰款」畫在系統邊界外（本課的規則：每個使用案例都畫在系統邊界內）。」 |
| `uc.include-cycle` | 一律 | **標準** | include 不形成循環（自己連自己由 `model.ends` 回報） | 「include 形成循環：「驗證身分」 → 「續借」 → 「驗證身分」。一個使用案例不能直接或間接 include 自己。」 |
| `uc.generalization-cycle` | 一律 | **標準** | 一般化不形成循環 | 「一般化形成循環：「使用者」 → 「學生」 → 「使用者」。…」 |
| `uc.orphan` | 一律 | **本課的規則** | 每個使用案例都能從某個參與者，經由關聯、include（基礎 → 被包含）、extend（基礎 → 擴充）或一般化（兩個方向）到達 | 「沒有任何參與者能觸發使用案例「管理館藏」（本課的規則：…）。」 |
| `uc.idle-actor` | 一律 | **本課的規則** | 每個參與者至少關聯一個使用案例（或經由一般化與父、子參與者共用） | 「參與者「訪客」沒有使用任何使用案例（本課的規則：每個參與者至少關聯一個使用案例）。」 |
| `uc.extend-condition` | 選用 | **本課的規則** | 每個 extend 都寫出條件 | 「「繳交罰款」 extend 「還書」 沒有寫出條件（本課的規則：…）。」 |
| `uc.include-shared` | 選用 | **本課的規則** | 被 include 的使用案例至少由兩個使用案例共用 | 「「驗證身分」只被 「借書」 include（本課的規則：…）。」 |

依 §14.1a 第 3 項的條件：本課的規則的標籤一律以「本課的規則：」開頭、每則訊息都寫「本課的規則」，`note` 說明記法本身允許什麼（例如「UML 允許使用案例圖不畫系統邊界，也允許使用案例畫在邊界外；本課的使用案例圖都只描述一個系統，所以…」），編輯器在「檢查的項目」與未通過的結果下顯示它，並說明「標明『本課的規則』的，是本站為了教學與自動檢查而加上的限制，比 UML 本身的規定嚴格，不是所有場合都必須遵守」；標準的規則以「UML 的規定：」開頭、訊息不寫「本課的規則」。測試逐條斷言這兩件事（`tests/model-diagram.test.ts` 的「standard and lesson rules」）。

### 18.5 斷言、fromReference 與干擾詞

- **斷言**以名稱比對（`normName`）。`node` 可指定種類與所在群組的名稱，失敗時說「還沒有畫進圖裡」「畫成了參與者，種類不對」「不在「…」裡」；`no-node` 說「不需要畫進這張圖」或「不應該畫成…」。`edge`：include、extend、一般化看方向，關聯不看；失敗時依序說「要先畫出…」「方向相反」「關係種類不對（你畫的是 include）」「少了一條關係」或條件不對、沒寫條件；`no-edge` 不寫種類時禁止兩者之間任何關係。`count` 說「include 有 2 條，要求至多 1 條」。`rule` 只能指選用規則，訊息就是那條規則自己的訊息（所以會寫「本課的規則」）。斷言的 `hint` 接在訊息後面（「提示：…」）。
- **`fromReference: true`**：由參考圖產生每個群組與元素的 `node`（種類、所在的邊界）、每條關係的 `edge`（種類、方向、條件），以及**每一種**關係的數量恰好等於參考圖（所以多畫一條也不通過）。產生的 id：`ref:node:<名稱>`、`ref:edge:<種類>:<從>><到>`（關聯的兩個名稱依字碼排序）、`ref:count:<種類>`。
- **干擾詞**：詞庫中參考答案與所有 `alternatives` 都沒有用到的詞，一律產生 `no-node`（`distractor:<名稱>`），不論有沒有 `fromReference`；驗證器要求至少一個干擾詞。
- **檢查前列出的項目**：一律與開啟的選用規則（範圍在前）、每個需求的標籤，以及兩行摘要「與參考模型一致…」「詞庫中不需要的詞沒有畫進圖裡」；產生的檢查不逐條列出，所以清單不會洩漏參考答案（測試確認清單裡沒有參考答案的元素名稱與干擾詞）。檢查後兩行摘要下列出各自未通過的訊息。

### 18.6 編輯器、繪製、排版與載入

- **編輯器**（`model-editor.tsx`）：「新增元素」是種類選單＋詞庫選單＋按鈕（已畫過的詞不再出現；系統邊界最多一個，畫了之後該選項停用並寫「已畫出」）；使用案例預設放進邊界、參與者在外，每列的「位置」選單可以改。「新增關係」是種類選單（「關聯（參與者與使用案例）」等，寫出可以連接什麼）＋兩端的選單（**只列出這種關係合法的兩端**，不列出自己）＋ extend 的條件選單＋按鈕。每個元素與關係一個 `fieldset`（`legend` 是種類與名稱），有具名的按鈕（「刪除元素：借書」「刪除關係：「讀者」 — 「借書」」「反轉方向：「借書」 → 「驗證身分」」）與條件選單。新增後焦點移到新的一列，刪除後移到下一列（沒有就到上一列，都沒有就回到「新增元素」或「新增關係」的種類選單），反轉後留在同一個按鈕；每次修改以 `aria-live="polite"` 說出（「已新增使用案例「還書」（在「圖書借閱系統」內）。」）。「復原上一步」一層（復原後焦點到「檢查」），「重設」回到起始圖（可以再復原）。「檢查」執行與驗證器相同的 `checkModel`：摘要在 `role="status"`（「還有 3 項不符合，第一項是「UML 的規定：參與者畫在系統邊界外」。」），下方逐項列出通過／未通過、名稱與訊息，未通過的元素在列上與文字版標出「（違反：…）」。控制項至少 44 px 高、選單字級 16 px，元素與關係的列在窄螢幕排成一欄。
- **排版**（`layout.ts`）：邊界外的參與者分在左右兩欄（依模型順序，前一半（無條件進位）在左），每個群組裡的元素在最多兩欄的格子裡依模型順序排列，群組外的使用案例排在群組下方的同一種格子；範例可以用 `at` 指定格子（重疊由驗證器拒絕）。線從形狀的邊緣出發：使用案例是橢圓（射線與橢圓的交點），參與者是它的方框；同一對元素之間的多條線以固定的一側錯開（每條 12 px，最多讓起點留在橢圓裡），自己連自己畫成右側的迴圈。純函式、沒有亂數，同一個輸入兩次輸出逐字相同。
- **繪製**（`model-diagram.tsx`）：人形、橢圓、方框；關聯是實線，include／extend 是虛線加開放箭頭與「«include»」「«extend»」（extend 的條件寫在下一行「條件：…」），一般化是空心三角形；意義不只靠顏色。違規的元素加紅色虛線外框，並在文字版寫「（違反：…）」。SVG 是 `role="img"`、名稱「<標題>（使用案例圖，文字版在圖下方）」，放在可用鍵盤聚焦的捲動框（`role="region"`「（可左右捲動）」），圖太寬時只在框裡捲動。文字版是 `figcaption` 的清單，與 SVG 由同一個模型產生。
- **CSS**：伺服器畫的圖沿用 ER 圖的 class（`db-activities.module.css`，本來就在每一堂課的頁面上）並以 inline style 畫新的形狀，所以沒有模型的課不多載入任何 CSS；編輯器自己的 CSS（`model-editor.module.css`，1,321／545 位元組）跟著編輯器延後載入。
- **載入**：`schema.ts` 只匯入 `modelContentProblems`（純函式、模組頂層沒有任何函式呼叫，與 SA-0a 的 `ZERO` 同一個教訓）；範例是伺服器元件；編輯器經由 `model-lazy.tsx` 的 `next/dynamic` 只在畫出練習的頁面、水合之後才下載（18.9 的量測）。

### 18.7 給 SA06 作者的已知限制

- 只有使用案例記法（`notation: 'use-case'`）、一個系統邊界、四種關係；extend 的條件只能從 `labels` 選。名稱最多 24 字，一張圖最多 30 個元素、50 條關係；詞庫最多 40 個詞、條件最多 20 個、需求最多 40 個、常見錯誤最多 12 個、`alternatives` 最多 4 個。
- 詞庫的每個詞都要寫 `kinds`；人或動作的詞給 `['actor', 'use-case']` 讓學習者自己判斷種類。至少要有一個干擾詞。起始圖必須不通過，參考答案與每個 `alternatives` 必須通過全部規則與需求。
- `fromReference: true` 時，正確的畫法只能在不檢查的地方不同（元素與關係的順序、id、關聯畫的方向、條件的全形半形與大小寫）；需求真的容許多種設計時，關掉 `fromReference`，改寫需要的 `node`／`edge`／`count`，並把其他正確畫法放進 `alternatives`。
- 常見錯誤的 `rule` 必須是這個練習會檢查的：一律或開啟的規則 id、需求的 id，或 18.5 的產生 id；驗證器確認它不通過而且失敗在這一條上。編輯器只提供合法的兩端與還沒畫過的詞，所以 `model.ends` 與 `model.duplicate` 的錯誤學習者畫不出來，只能出現在「常見錯誤」的說明裡。
- 範例圖必須符合一律檢查的規則；刻意示範錯誤時用 `shows` 寫出**恰好**不成立的規則（選用規則寫在 `shows` 裡也會被檢查），頁面列出的違規由引擎算出。
- 自動排版只求確定、不保證線不交叉或標籤不重疊（例如左側參與者連到右欄的使用案例時線會穿過左欄的橢圓）；文字版是權威，範例可以用 `at` 調整位置。
- 課文仍要依 §14.1a 第 3 項說明這是本站的教學子集、哪些是本課的規則、UML 本身允許什麼；規則訊息已經這樣寫，課文不能把它們寫成普遍的要求。
- 使用案例描述（主要、替代、例外流程，前置與後置條件）用 `case-analysis` 的 CA1：`order` 排主要流程、`classify` 把句子歸到前置條件／替代流程／例外流程／後置條件（測試的 SA06 樣本就是這樣）；「替代流程接到主要流程的哪一步」可以用 `classify`，類別是主要流程的步驟。
- **不支援**：MD2–MD6 的記法（DFD、BPMN、類別、循序、活動、狀態、元件與 C4）、`query` 練習、固定的唯讀圖（§5.4 的「固定的圖」）、`member`／`order`／`run`／`path`／`refines`／`impact` 斷言、關聯的多重性、自由文字評分、拖曳與手動擺放、保存學習者的圖、與 program-code 同課。

### 18.8 與設計不同的地方與理由

- **規則拆開，讓每條規則只有一個範圍**（§14.1a 第 3 項要求每條規則一個 `standard`／`lesson` 旗標）：§5.6.1 的 `uc.boundary`「使用案例在邊界內、參與者在外」拆成 `uc.actor-outside`（標準：參與者在系統外部）與 `uc.boundary`（本課的規則：要畫出邊界、使用案例都在裡面）；`model.duplicate`「沒有重複的元素或關係」拆成 `model.duplicate`（標準：同名元素就是同一個）與 `model.duplicate-edge`（本課的規則）。
- **多了的規則**：`uc.generalization-cycle`（子集有一般化，循環是 UML 不允許的）；兩條選用規則 `uc.extend-condition`、`uc.include-shared`（設計的使用案例沒有選用規則，但規則框架要有選用規則，而這兩條是課本常見的教學要求，以本課的規則標示）。
- **`edge` 斷言的標籤欄位叫 `edgeLabel`**：`label` 已經是需求的文字。
- **`fromReference` 是資料旗標**（`fromReference: true`），不是在課程資料裡呼叫函式；它另外產生每種關係的數量，否則多畫的關係不會被抓到。干擾詞的 `no-node` 一律產生，不需要旗標。
- **常見錯誤帶 `rule`**（同 SA-0a 的 17.8）：驗證器確認失敗正好包含這一條，頁面的「常見錯誤」顯示「違反：…」。
- **檢查結果以 `role="status"` 宣告**（§5.4 寫 `aria-live="polite"`；`role="status"` 本身就是 polite 的 live region，與 case-analysis 相同）。增刪的說明另用 `aria-live="polite"`。
- **排版**：使用案例在邊界內每列最多兩個（§5.5 的 ER 格子是三個），因為兩側還有參與者欄，三欄在手機上太寬；`at` 對參與者是［邊, 列］。線從橢圓的邊緣出發（ER 的方框邊緣函式只適用方框）；平行線以固定的一側錯開（ER 的錯開方向會隨線的方向翻轉，ER 不改）。
- **沒有做的設計項目**：編輯器的「固定的圖」與跨圖規則、`query` 練習、組合片段（循序圖）、15 則訊息的上限等都屬 MD2–MD6；§9 的 E2E 載入檢查與 §11 的 Chromium 版面測試等到第一堂有模型的課（SA06）發布時再做。

### 18.9 驗證紀錄

（在任務指定的副本上；不是 Git 工作目錄，沒有 Git 操作、沒有新增或升級套件。）

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/model-diagram.test.ts` 37 項（每條使用案例規則的成立與不成立與訊息；每條規則的 `standard`／`lesson` 範圍，本課的規則每則訊息都寫「本課的規則」、標準的都不寫；斷言與方向、名稱正規化；`fromReference` 與干擾詞；`checkModel` 與檢查前的清單不洩漏答案；驗證器對每種錯誤資料都回報，12 個常見錯誤各自失敗在寫的那一條並列出還違反了什麼；文字版；排版確定、形狀不重疊、群組的元素在框內、線從橢圓或方框的邊緣出發、平行線、迴圈、`at`；ER 輸出的摘要值）、`tests/model-capability.test.ts` 8 項（另有共用的終端機課預先驗證 69 項；登錄、雙向綁定、範例與練習計數、配對與活動規則、program-code 仍單獨、SA06 的列、MD2–MD6 拋出、測試課通過驗證器與發布閘門且未登錄、每一堂已發布的課不變）、`tests/model-editor-dom.test.tsx` 10 項（只有具名的原生選單與按鈕、沒有拖曳或畫布、新增後與刪除後的焦點、只列合法的兩端、反轉後焦點留在原按鈕、復原與重設、`role="status"` 的摘要與逐項結果、本課的規則與 UML 的規定的用語、只用控制項建出參考答案後通過、SVG 的名稱、可聚焦的捲動框、文字版與模型一致、刻意示範錯誤的範例）；測試課 `tests/support/model-fixture.ts`（SA06 的形狀：三張範例圖、一個使用案例練習、兩個使用案例描述的 case-analysis 練習）通過 `validateContent` 與發布閘門，沒有登錄進課綱 |
| ER 輸出逐位元組不變 | 抽出幾何前後，以同一個暫時測試（不在變更裡）輸出課綱中每一張 ER 範例圖與每個 ER 練習參考答案的排版數字與伺服器畫出的 HTML（DB08、DB09、DB20 共 15 張圖，排版與 HTML 共 30 筆輸出），前後 `cmp` 相同（SHA-256 `bcc4d312…41d9`）；另以五組固定的 ER 模型（閱讀順序、指定格子、平行線、同一實體的兩個迴圈、寬與空的方框）的排版摘要 `3779bba8…5b64` 寫進 `tests/model-diagram.test.ts`，抽出前後相同。`tests/er.test.ts` 未修改且通過 |
| 完整 Vitest（JDK 在 PATH） | 183 個檔案：5,680 項通過、9 項跳過（既有）、**1 項失敗**：`tests/mis-capability.test.ts` 的「has MIS01–MIS03 written…」斷言已寫的 MIS 課等於 `MIS_SHAPES` 的列，而 `MIS_SHAPES` 在這個分支已有 MIS04、MIS05 兩列（MIS-2 進行中），課只寫到 MIS03；這兩邊都不是本次改的，所以這項失敗在本次之前就存在（本次只改了同檔另一項 `model-diagram` 登錄的斷言）。第一次完整執行時（同時在跑其他測試）`tests/world-review.test.tsx` 的一項超過每項 5 秒的上限，單獨重跑通過，最後這次完整執行也通過 |
| `tsc --noEmit` | 通過 |
| ESLint（整個副本） | 0 個錯誤；12 個警告都在這次沒有改動的檔案（既有，與 SA-0a 記錄的相同），新增與改動的檔案 0 個警告 |
| `next build` | 通過（修改前後各一次） |
| `curriculum-queue.ts --check`、`course-progress.ts --check` | 都是最新；只因 `island-capabilities.json` 的 SA 文字改了而重新產生一次（進度檔只有 SA 那兩列的文字不同；用原本的文字時 `--check` 本來就通過，所以 SA06 的列本身不影響佇列） |
| 375 px 手機寬度（暫時的本機預覽頁，以 3126 埠的開發伺服器顯示測試課，檢查完已刪除並以埠關閉伺服器，不在變更裡） | `scrollWidth` 375、沒有水平捲動，捲動框以外沒有元素超出畫面；編輯器的選單與按鈕都至少 44 px 高、字級 16 px；實際按鍵操作：在「新增元素的種類」按 ↓ 選使用案例、Tab 到詞庫選單按 ↓、Tab 到「新增元素」按 Enter，焦點移到新一列的「位置」選單，`aria-live` 說出「已新增使用案例「還書」（在「圖書借閱系統」內）。」；Tab 到「刪除元素：還書」按 Enter，焦點移到「「借書」的位置」；在「檢查」按 Enter，`role="status"` 說出「還有 5 項不符合，第一項是「需求 R2：每次借書都要先驗證身分」。」 |

**初始 JavaScript**（`next build` 預先產生的 HTML 裡 `<script src>` 的檔案合計；與同一副本在任何修改之前的建置比較，量測程式在副本之外）：

| 頁面 | 修改前（原始／gzip，位元組） | 修改後 | 差異 |
|---|---|---|---|
| `/` | 698,638／221,254 | 698,638／221,254 | 0（同一批檔案） |
| `/curriculum` | 661,848／206,773 | 661,848／206,773 | 0（同一批檔案） |
| `/world` | 557,283／171,978 | 557,283／171,978 | 0（同一批檔案） |
| `/islands`、`/learn`、`/regions/cs` | 648,492／201,322；655,888／204,430；655,888／204,430 | 相同 | 0（同一批檔案） |
| 每一堂課的頁面（F05、DB01、DB08、CN01、LNX01、CICD01、KUB13、LLM01、WEB01、SA01、SA04、SA05、MIS01：同一條路由，載入同樣的 15 個檔案） | 2,751,854／919,941 | 2,752,179／920,049 | ＋325／＋108 |

課程頁多出的 108 位元組（gzip）是 `model-lazy.tsx` 的延後載入樁（`ModelEditorBox` 這個 `next/dynamic` 包裝，在每堂課都會載入的共用檔案裡）與共用檔案裡指向編輯器 chunk 的一筆載入清單；掃描所有頁面的初始檔案，沒有任何規則 id（`uc.*`、`model.duplicate`）、「本課的規則」或 `uml-designer`。CSS 沒有任何差異。編輯器與 model 引擎（36,606／12,380 位元組，加上 1,380／675 位元組的圖示 chunk 與 1,321／545 位元組的 CSS，合計約 13.6 KB gzip，在 §9 的 50 KB 目標內）只在畫出模型練習的頁面、水合之後才下載。

**沒有驗證的**：沒有任何有模型的課（SA06 還沒寫），所以沒有 E2E（§11 的 `e2e/model-diagram.spec.ts` 與 §9 的載入檢查）、沒有 Chromium 的版面測試（文字是否在形狀裡），也沒有真機；這些在 SA06 發布時做。

### 18.10 SA-2a 的整合（2026-12-06，批次 66）

- **發布**：SA06 使用案例建模（`lessons.ts` 的 `saFromBlueprint('SA06', …, 60)`、`index.ts`、單元「使用案例與建模」）；`uml-designer` 因為有完整的課使用而改為已實作，採用 §18.1 寫好的 `IMPLEMENTED_TEXT`。課程檔案（`SA06.ts`）沒有修改。島嶼的 `island-capabilities.json` 維持 `missing`（SA07 起要 MD2–MD4）。
- **補上 §18.9「沒有驗證的」的 E2E**：新增 `e2e/model-diagram.spec.ts`，依資料挑出每一堂有建模練習的課（目前只有 SA06），桌機與手機：每張範例圖有 SVG 與逐行等於 `describeModel` 的文字版，刻意示範錯誤的範例列出的規則恰好是它的 `shows`；頁面同時寫出「UML 的規定」與「本課的規則」（§14.1a 第 3 項）；每個建模練習的起始圖不通過，只用鍵盤（在選單裡打出選項的文字、在按鈕上按 Enter）從起始圖建出參考圖，每次新增後焦點在新的一列，「檢查」通過且焦點留在「檢查」，編輯器的文字版逐行等於參考圖；375 px 沒有水平捲動、編輯器的每個選單至少 16 px；主控台沒有錯誤。§9 的載入檢查：`/`、`/curriculum` 與沒有建模練習的 SA01 的 JavaScript 回應裡沒有編輯器（以「新增元素的種類」與規則 id `uc.include-cycle` 辨識），SA06 在畫出練習後才下載。SA06 的三個使用案例描述練習由 `e2e/case-analysis.spec.ts` 依資料一併檢查。仍沒有做：§11 的 Chromium 版面測試（`tests/model-render.test.ts`）與真機。
- **修正（§10 的 16 px）**：case-analysis 練習板的分類與決策表選單在 `db-activities.module.css` 的 `.row` 裡，`.row select { font: inherit }`（特異度較高）蓋過 `.select` 的 16 px，選單是列的 13 px；數值題的輸入框被全站的 `input:not([type=range])` 蓋過，是 12 px。iOS 在 16 px 以下聚焦時會放大頁面。`case-board.module.css` 在 `(max-width: 760px), (pointer: coarse)` 時以雙重 class 把兩者設為 16 px，寬螢幕、滑鼠的大小不變（修正前後在 1440 px 量到相同的 13／12 px）；`e2e/case-analysis.spec.ts` 在 375 px 斷言每個練習板的選單與輸入框至少 16 px。編輯器的選單本來就是 16 px（`.field select`），沒有受影響。
- **初始 JavaScript**（同一副本、同一量測方法，與只少了本次 SA-2a 來源修改的建置比較）：`/` 698,638／221,254、`/curriculum` 661,848／206,773、`/regions/cs` 655,888／204,430（原始／gzip 位元組），三頁都不變；課程頁 2,753,742／920,661 → 2,753,742／920,660。編輯器與 model 引擎的 chunk 36,414／12,107 位元組，只在有建模練習的課下載。

## 19. MD2 實作紀錄

> 2026-12-09。範圍依 MD2 的任務說明（§5 與 §7 的 MD2 列）：流程核心（可達、回頭的邊、支配點與後支配點、閘道成對、`path`）、BPMN 子集與泳道、DFD 的分層、編號、平衡與 `refines`、分層排版、登錄 `process-model`；SA07 的 `SA_SHAPES` 列。§14.1a：第 2 項沿用 MD1 的結構化編輯器（沒有畫布、沒有拖曳、由引擎排版）；第 3 項的條件同 §18.4，每條規則一個 `standard`／`lesson` 旗標，本課的規則的 `note` 寫出 BPMN 或 DFD 本身允許什麼。**沒有做**：任何課程（SA07 是下一個批次）、MIS04／MIS08 的 BPMN 增補（版本 1.1.0，另一個批次，見 [MIS0_CASE_ANALYSIS_CAPABILITY](MIS0_CASE_ANALYSIS_CAPABILITY.md) §9.1a）、MD3–MD6、program-code 配對。沒有新增或升級套件；沒有改 `mapState`、GLB、3D、旗標、考試引擎或題庫；`island-capabilities.json` 的 SA 仍是 `missing`（只改能力與說明的文字）。

### 19.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/flow.ts`（新） | 流程核心：依記法設定的角色建出流程圖（`flowGraph`）、可達（`reach`）、依模型順序深度優先找出回頭的邊（`backEdges`）、支配點（`dominators`）、虛擬入口與出口（`ENTRY`、`EXIT`）、`flowStructure`（回頭的邊、無環圖的流入與流出、分歧、合併、每個分歧的直接後支配點 `ipdom`）、`hasPath`（至少走一步；可要求經過 `via`、不經過 `avoid`） |
| `src/lib/model/flow-rules.ts`（新） | `flow.*` 八條與 `bpmn.*` 三條規則（19.4） |
| `src/lib/model/dfd.ts`（新） | DFD 的編號 `dfdNumbers`、層級 `dfdLevel`、平衡 `dfdBalance` 與 `dfd.*` 八條規則（19.5） |
| `src/lib/model/flow-layout.ts`（新） | 分層排版 `layoutFlow`（19.7） |
| `src/lib/model/profiles.ts` | BPMN 與 DFD 的記法設定；設定多了群組的上限與所屬（泳道畫在池裡）、`placeOnAdd`、`flow`（流程的角色）、`pathEdges`、`layout`、`layoutRoots`、`reference`，關係的 `option`（種類選單的簡短說明）與 `byLabel`（標籤不同就是不同的關係：兩條資料流、兩則訊息） |
| `src/lib/model/types.ts` | `MODEL_NOTATIONS` 加上 `bpmn`、`dfd`；群組的 `in`；圖的 `refines` 與 `view`；`ModelContext`；`path`／`no-path` 斷言；練習的 `fixed`（固定的圖，最多 3 張） |
| `rules.ts`、`check.ts`、`assert.ts`、`text.ts`、`validate.ts` | 規則可以讀其他的圖（`ModelContext`）；`checkModel` 以練習的固定圖為脈絡（`fixedContext`）；`path` 斷言；文字版的池、泳道、層級、編號與預設流（`isDefaultFlow`）；驗證器的 MD2 檢查（19.6） |
| `src/components/curriculum/model-flow-view.tsx`、`model-style.ts`（新） | BPMN 與 DFD 的 SVG；使用案例與流程圖共用的筆觸 |
| `model-diagram.tsx` | 依記法的排版分派、`context`、BPMN 與 DFD 的符號說明 |
| `model-editor.tsx` | 「新增元素的位置」、泳道「所屬的池」、群組的上限（「已達上限」）、關係種類的簡短說明、讀固定的圖；預覽只在圖或檢查結果改變時重畫（19.7） |
| `model-lesson.tsx`、`database-lesson.tsx` | 範例以同一堂課的其他範例為脈絡、練習上方唯讀顯示固定的圖、`modelExerciseNotice`（依課裡用到的記法說明比對方式；只有使用案例時與原本的 `MODEL_EXERCISE_NOTICE` 逐字相同） |
| `schema.ts`、`lessons.ts`、`activities.ts` | `process-model` 活動、`MODEL_ACTIVITIES`、`MODEL_STAGES_BUILT = ['MD1', 'MD2']`、`SA_SHAPES.SA07`、`process-model` 的 `IMPLEMENTED_TEXT` |
| `island-capabilities.json`、`AUTONOMOUS_CURRICULUM_PROGRESS.md` | SA 的能力與說明文字（狀態不變），後者以 `scripts/curriculum-queue.ts` 重新產生 |
| 測試 | 新增 `tests/model-flow.test.ts`、`tests/model-flow-dom.test.tsx`、`tests/support/model-flow-fixture.ts`；修改 `tests/model-capability.test.ts`、`tests/sa-capability.test.ts`、`tests/mis-capability.test.ts`（19.2） |

### 19.2 登錄

- `LESSON_ACTIVITIES` 最後加上 `process-model`（`CAPABILITY_ACTIVITY['process-model'] = 'model-diagram'`），`MODEL_ACTIVITIES = ['uml-designer', 'process-model']`；配對規則不變（program-code 仍單獨，§14.1a 第 1 項在 MD3）。
- `MODEL_STAGES_BUILT = ['MD1', 'MD2']`；`SA_SHAPES.SA07 = { blueprint: 'process-model', activity: 'process-model', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD2'] }`，`saFromBlueprint('SA07')` 建得出來。SA08 起仍沒有列；需要 MD3–MD6 的列拋出「the model-diagram stage MDn is not built yet」。MIS 的列都沒有用到 model-diagram：MIS04、MIS08 的 BPMN 是它們之後的 1.1.0 版本。
- `process-model` 在沒有完整的課用它之前仍是規劃中，SA07 發布後採用新的 `IMPLEMENTED_TEXT`。
- **改到的既有測試**（同樣嚴格）：`tests/model-capability.test.ts` 原本斷言只有 `uml-designer`、`process-model` 沒有登錄、`MODEL_STAGES_BUILT` 只有 MD1；現在逐項斷言兩個活動、`LESSON_ACTIVITIES` 最後三項、`process-model` 需要 model-diagram 的訊息、活動規則的訊息多了 `process-model`。`tests/sa-capability.test.ts` 原本斷言 SA06 之後沒有列、MD2 拋出、SA07 的活動未登錄；現在斷言 SA07 的列逐欄相同、SA08 起沒有列、MD3–MD6 拋出、未登錄的活動以 SA02 暫改成 `decision-simulation` 測試（測試後還原），已寫的 SA 課是 `SA_SHAPES` 除了 SA07（另一個批次寫）。`tests/mis-capability.test.ts` 原本以 MD2 測「階段還沒建」；改用 MD3，並斷言 MIS04、MIS08 的活動仍是 `case-analysis`。

### 19.3 資料形狀（新增的部分）

```ts
interface ModelGroup { id: string; kind: string; name: string; in?: string }   // BPMN：泳道的 in 是所屬的池
interface ModelDiagram { notation: 'use-case' | 'bpmn' | 'dfd'; nodes; edges; groups?;
  refines?: { diagram: string; node: string };   // DFD：分解哪一張圖（範例或固定圖的 id）的哪一個處理（id）
  view?: 'context' }                              // DFD：環境圖（第 0 層）
// 邊的 label：BPMN 順序流的條件、訊息流的訊息、DFD 資料流的資料。

type ModelAssertion = … | { check: 'path'; from; to; via?; avoid? }   // 沿記法的有向關係有一條路徑（經過 via、不經過 avoid）
                        | { check: 'no-path'; from; to; avoid? };     // 沒有路徑（有 avoid 時：每條路徑都經過 avoid）
exercise.fixed?: { id; title; diagram }[]   // 練習上方唯讀顯示的圖（SA07 的環境圖），跨圖的規則以它們為準；最多 3 張
```

BPMN 的元素 `start`、`end`、`task`、`xor`、`and`，群組 `pool`（最多 3）、`lane`（最多 6，`within: 'pool'`），關係 `sequence`（可寫條件）與 `message`（可寫訊息）。DFD 的元素 `process`、`store`、`external`，關係 `flow`（資料名稱）。範例的 `refines` 指向同一堂課的另一張範例，練習的 `refines` 指向它的固定圖；兩者共用課程的 id 空間。

### 19.4 BPMN 子集與規則

子集：開始事件（細圈）、結束事件（粗圈）、工作（圓角框）、互斥閘道（菱形加 ×）、平行閘道（菱形加 ＋）、池與泳道（泳道畫在池裡，池可以沒有泳道）；順序流（實線箭頭，互斥分歧的流出寫條件，沒寫條件的一條是預設流，畫斜線）、訊息流（虛線、起點空心圓、開放箭頭，只在池之間）。不含：包容與事件閘道、中間與邊界事件、子流程、補償、資料物件。

| 規則 | 範圍 | 條件 | 訊息例 |
|---|---|---|---|
| `flow.start-end` | 本課的規則 | 至少一個開始事件與一個結束事件 | 「流程還沒有結束事件（本課的規則：流程至少有一個開始事件與一個結束事件）。」 |
| `flow.unreachable` | 本課的規則 | 每個元素都能從開始事件沿順序流到達 | 「從開始事件走不到工作「孤」（本課的規則：…）。」 |
| `flow.dead-end` | 本課的規則 | 每個元素都走得到結束事件 | 「從工作「b」走不到任何結束事件（本課的規則：…）。」 |
| `flow.degree` | 本課的規則 | 工作與事件一進一出；閘道只做分歧或只做合併 | 「平行閘道「雙」有 3 條流入、2 條流出，同時是合併與分歧（本課的規則：一個閘道只做分歧或只做合併，請拆成兩個閘道）。」 |
| `flow.conditions` | **標準**（BPMN 的規定） | 互斥分歧除了一條預設流，每條流出都寫條件 | 「互斥閘道「判」有 2 條流出沒有寫條件：…只有一條可以不寫（沒有寫條件的那一條是預設流）。」 |
| `flow.condition-use` | 本課的規則 | 條件只寫在互斥分歧上，同一個分歧的條件互不相同 | 「平行閘道「分」的流出寫了條件「甲」：平行分歧的每條分支都會執行，不評估條件（本課的規則：…）。」 |
| `flow.loop` | 本課的規則 | 回頭的順序流只從互斥分歧回到之前的互斥合併，迴圈只有一個入口 | 「互斥閘道「判」回到互斥閘道「入」，但不經過互斥閘道「入」也走得到互斥閘道「判」：這個迴圈有不只一個入口（本課的規則：…）。」 |
| `flow.pairing` | 本課的規則 | 分歧與合併成對（§5.6.4） | 「平行閘道「分」的分支由互斥閘道「合」收回：互斥合併不等待，工作「寄」會因每條分支各執行一次（缺少同步）（本課的規則：分歧與合併成對）。」 |
| `bpmn.lane` | 本課的規則 | 有泳道時每個元素都在一條泳道裡（沒有畫泳道的池，例如另一家公司，裡面的元素除外）；圖上有池時每條泳道都在一個池裡 | 「工作「包裝」直接放在池「網路商店」裡，但這個池畫了泳道（本課的規則：…）。」 |
| `bpmn.sequence-pool` | **標準** | 順序流不跨池 | 「順序流「下訂單」 → 「收到訂單」跨了池：…不同參與者之間用訊息流。」 |
| `bpmn.message-flow` | **標準** | 訊息流連接不同池的元素 | 「訊息流「下訂單」 → 「收貨」在同一個池「顧客」裡：同一個參與者內部用順序流，訊息流只畫在不同的池之間。」 |

另外沿用 MD1 的共通規則 `model.ends`（標準）、`model.duplicate`（標準）、`model.duplicate-edge`（本課的規則；訊息流以訊息區分，兩個工作之間可以有兩則不同的訊息）。

**閘道成對**（`flow.pairing`，依 §5.6.4）：拿掉回頭的邊，加上虛擬出口，對每個分歧算直接後支配點。報錯的情形各有自己的訊息：互斥分歧由平行合併收回（「流程會卡住」）；互斥分歧的分支在工作會合、前面沒有互斥合併；平行分支沒有收回就各自結束；平行分支由互斥合併收回（「缺少同步」）；平行分支在工作會合；平行合併收回的分支數與分歧不同；合併的分支不是來自同一個分歧的全部分支（沒有分歧的合併，或只收回一部分）；一個合併同時收回兩個巢狀分歧的分支。互斥分支各自走到結束事件是允許的（後支配點是虛擬出口）。**迴圈**（`flow.loop`）：回頭的邊必須從互斥分歧出發、回到互斥合併，而且迴圈裡的每個元素都要經過那個合併才走得到（只有一個入口），否則回報。

### 19.5 DFD 子集、編號、平衡與規則

子集依 §5.2：處理（Gane–Sarson 的圓角框，上方是編號）、資料儲存（左邊一格寫 D1、D2…）、外部實體（粗框方框）、資料流（具名的資料）。環境圖（`view: 'context'`）是第 0 層，唯一的處理編號 0；分解圖以 `refines` 指向上一層的處理，處理編號是「上一層的編號.序號」（第 1 層是 1、2、3，分解處理 2 的第 2 層是 2.1、2.2），資料儲存依名稱沿用上一層的編號、新的接著編。`refines` 的鏈最多往上三層（最深是第 3 層），由驗證器檢查。編號依模型順序，由引擎產生，課程資料不寫編號。

| 規則 | 一律／選用 | 範圍 | 條件 | 訊息例 |
|---|---|---|---|---|
| `dfd.process-end` | 一律 | **標準**（DFD 的規定） | 資料流至少有一端是處理 | 「資料流「訂單」從外部實體「顧客」直接到資料儲存 D1「訂單檔」：資料流至少有一端是處理（…）。」 |
| `dfd.flow-name` | 一律 | 本課的規則 | 每條資料流都寫出資料名稱 | 「處理 1「接收訂單」 → 資料儲存 D1「訂單檔」的資料流沒有寫出資料名稱（本課的規則：…）。」 |
| `dfd.black-hole` | 一律 | **標準** | 每個處理都有流出 | 「處理 3「安排出貨」只有流入、沒有流出（黑洞）：處理一定會產生輸出。」 |
| `dfd.miracle` | 一律 | **標準** | 每個處理都有流入 | 「處理 3「安排出貨」只有流出、沒有流入（奇蹟）：處理的輸出要由輸入算出來。」 |
| `dfd.context` | 一律 | **標準** | 環境圖只有一個處理、沒有資料儲存 | 「環境圖（第 0 層）不畫資料儲存：資料儲存 D1「訂單檔」屬於系統內部，在第 1 層才畫。」 |
| `dfd.new-external` | 一律 | **標準** | 分解圖不新增外部實體 | 「外部實體「銀行」沒有出現在上一層的圖：…」 |
| `dfd.balance` | 一律 | 本課的規則 | 與上一層平衡（§5.6.4） | 「資料流「付款結果」的方向與上一層相反：…（本課的規則：分解圖邊界上的資料流與上一層逐條相同）。」 |
| `dfd.store-use` | 選用 | 本課的規則 | 每個資料儲存都有處理寫入、也有處理讀取 | 「資料儲存 D1「訂單檔」有寫入、沒有被讀取（本課的規則：…）。」 |

**平衡**（`dfd.balance`）依 §5.6.4 的定義以多重集合比對（資料名稱、方向、對象）；只出現在分解圖的資料儲存是內部的，不算。訊息分成四種：上一層有、這一層沒有（並標出應該相連的元素）；這一層多出；同一對之間資料名稱不同（改名）；方向相反。`refines` 指向找不到的圖時這條規則不回報（由驗證器擋下）。

### 19.6 驗證器（`modelContentProblems`）的 MD2 檢查

- `refines` 必須指向同一堂課的另一張範例或練習的固定圖裡的 DFD 處理，不能指向自己、不能形成循環（「refines … which leads back to it」；循環在更上層時說「whose levels above refine each other in a loop」），往上最多三層；只有 DFD 有 `refines` 與 `view`，環境圖不 refines 任何圖。
- 群組的 `in` 只能是同一張圖的池，池不畫在其他群組裡；`at`（格子）只給使用案例圖。
- 範例圖以同一堂課的其他範例為脈絡檢查（所以刻意示範不平衡的範例要在 `shows` 寫 `dfd.balance`）。
- 固定的圖：最多 3 張、id 與標題不重複、id 與課程其他 id 不重複、記法與練習相同、通過一律檢查的規則；起始圖、參考答案、`alternatives` 與常見錯誤的 `refines` 與 `view` 要與參考答案相同。
- `path`／`no-path`：兩端與 `via`／`avoid` 都是詞庫的詞，`via`／`avoid` 不能是兩端之一，記法要有 `pathEdges`（使用案例圖沒有）。

### 19.7 排版、繪製、編輯器與載入

- **排版**（`flow-layout.ts`，§5.5 的分層）：從開始事件（DFD 從沒有流入的元素，再依序從外部實體）依模型順序深度優先找出回頭的邊；最長路徑分層；跨好幾欄的線在中間每一欄佔一個空位，不會穿過元素；泳道與沒有泳道的池是水平帶，同一欄同一帶的元素依模型順序，再依前後相鄰元素的平均位置排兩輪（平手依模型順序）；只有一個元素的格子讓形狀的中心落在帶的中線（事件與閘道的名稱寫在形狀下方，不影響對齊）。線從右側出發、從左側進入，方框每一側的多條線錯開；每一段垂直線在進入的那一欄前面的間隔有自己的軌道，間隔寬度容得下進入下一欄的標籤。**回頭的邊**（§5.5「繞外側畫」）：BPMN 的迴圈從右側出去、在上方那條帶頂端的通道往左、從左側進入合併；DFD 的回頭資料流（例如外部實體與處理之間的一來一回）畫成由右往左的線，與同一對元素間的另一條線平行。標籤在每一條線都畫好之後才放，可放的位置最少的先放（平手依模型順序）：預設寫在進入終點的那一段水平線上；會蓋到形狀、名稱、已放的標籤或泳道與池的邊線時，改放在同一條線其他水平段的中間或兩端、線的上方或下方（同一個間隔裡一條往前、一條回頭的線各有標籤時，先放的不會佔掉另一條唯一的位置；迴圈的標籤不會壓在泳道的上緣）。純函式、沒有亂數。
- **繪製**（`model-flow-view.tsx`）：同 §18.6 的做法（伺服器畫範例、編輯器畫預覽，SVG 是 `role="img"`、放在可聚焦的捲動框，文字版由同一個模型產生）；池有名稱列、泳道左側寫名稱；違規的元素加紅色虛線外框；意義不只靠顏色（訊息流是虛線與空心圓、預設流有斜線、條件與資料寫在線上）。符號說明 `ModelLegend` 依記法列出。
- **文字版**：先寫池與泳道（「泳道「業務」（在池「網路商店」內）：裡面有…」）、DFD 的層級（「這張是處理 0「線上訂單系統」的分解圖（第 1 層）。」），元素帶編號，順序流寫條件或「（預設流）」，資料流依兩端說「送出」「寫入」「讀取」。
- **編輯器**：BPMN 新增元素時先選位置（「新增元素的位置」：泳道、沒有泳道的池，或不在任何池或泳道裡），泳道的列有「「業務」所屬的池」，刪除池時它的泳道一起移出；群組到上限時選項停用並寫「（已達上限）」；關係的種類選單寫簡短說明（「順序流（同一個池裡的下一步）」「訊息流（不同的池之間）」「資料流（處理、資料儲存與外部實體之間）」），兩端仍只列合法的元素；DFD 的資料流都可以反轉（`dfd.process-end` 回報不合法的方向）。練習有固定的圖時唯讀顯示在編輯器上方，預覽與檢查以它為脈絡（編號、層級、平衡）。預覽以 `useMemo` 保留，只在圖或檢查結果改變時重畫：在「新增元素」「新增關係」的選單上選擇不再重畫 SVG 與文字版（量測見 19.10 的 DOM 測試）。
- **載入**：同 MD1；流程的引擎與畫法只在有 BPMN 或 DFD 的頁面由伺服器使用，編輯器仍經由 `model-lazy.tsx` 延後載入（初始 JavaScript 見 19.10）。`schema.ts` 的驗證器匯入 `modelContentProblems`，所以用戶端的共用檔案也會「經過」model 引擎；打包工具能把它整個移除，前提是這些模組載入時不呼叫任何函式。每條規則的 `check` 因此都是普通的函式：`flow-rules.ts` 的 `onFlow` 是規則在檢查時呼叫的輔助函式，不是在模組載入時產生包裝函式的工廠（第一版是工廠，使每堂課多載入一個 40 KB 的 chunk，見 19.10）。

### 19.8 給 SA07 與 MIS04／MIS08 作者的已知限制

- 同名的元素只能畫一次（`model.duplicate`），所以一張 BPMN 圖的兩個結束事件或兩個閘道要用不同的名字（例如「訂單完成」與「訂單取消」，「庫存足夠？」與「處理完畢」）；詞庫也就要列出每個名字。
- 條件、訊息與資料名稱只能從練習的 `labels` 選；比對依正規化後的名稱。
- `fromReference: true` 也比對元素所在的泳道與池、順序流的條件與訊息（BPMN）或資料名稱（DFD）。BPMN 的互斥分歧常有兩種正確寫法（兩條都寫條件，或其中一條是預設流）：這時不用 `fromReference`，改寫 `node`／`edge`／`path`／`no-path` 需求，另一種寫法放進 `alternatives`（測試的 SA07 樣本的 BPMN 練習就是這樣；它的 DFD 練習用 `fromReference`）。
- 練習的所有圖（起始圖、參考答案、`alternatives`、常見錯誤）都 `refines` 同一個處理；固定的圖最多 3 張。範例之間的 `refines` 只能指向同一堂課的範例。
- 排版只求確定、不保證線不交叉；文字版是權威。大型的圖（超過約 15 個元素）在手機上會在捲動框裡橫向捲動。
- 課文仍要依 §14.1a 第 3 項說明哪些是本課的規則（BPMN 的閘道成對、一進一出、結構化迴圈、泳道；DFD 的資料名稱與平衡的比對方式）、BPMN 與 DFD 本身允許什麼；規則的 `note` 已經這樣寫。
- **不支援**：包容與事件閘道、中間與邊界事件、子流程、資料物件、資料字典的拆分（上一層的一條資料流在下一層拆成幾條）、實體 DFD、控制流。

### 19.9 與設計不同的地方與理由

- **規則拆開，讓每條規則只有一個範圍**：§5.6.1 的「互斥分歧的流出有條件、平行分歧沒有條件」拆成 `flow.conditions`（標準：互斥分歧除了預設流都寫條件）與 `flow.condition-use`（本課的規則：條件只寫在互斥分歧、互不相同）。多了 `bpmn.sequence-pool`（標準：順序流不跨池，與訊息流只跨池是一體兩面）與 `dfd.flow-name`（本課的規則：資料流都寫名稱，平衡才能逐條比對）。
- **平衡是規則，不是斷言**：§5.6.2 的 `refines` 斷言沒有做成斷言；圖的 `refines` 一寫就由一律檢查的 `dfd.balance` 比對，練習不需要再寫一條斷言。§5.4 的「固定的圖」做成練習的 `fixed`。
- **`no-path`**：§5.6.2 只列 `path`；「不應該有這條路徑」（例如缺貨不會寄出商品）是 BPMN 練習最常見的需求，所以加上 `no-path`。
- **回頭的邊的畫法**（§5.5「繞外側畫」）：BPMN 的迴圈畫在上方的通道；DFD 沒有「迴圈」的意思，一來一回的資料流畫成兩條平行線比繞外側好讀，所以畫成由右往左。
- **`flow.loop` 多檢查迴圈的入口**：只檢查「從互斥分歧回到互斥合併」時，第二個入口（不經過迴圈的合併就跳進迴圈）仍是結構不清的迴圈，所以以支配點檢查只有一個入口。

### 19.10 驗證紀錄

（在 Git 工作目錄之外的隔離副本上：以 rsync 從 worktree 複製、沿用既有的 `node_modules`；基準是同樣方式由 `git archive c077683` 建立的副本。沒有新增或升級套件。）

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/model-flow.test.ts` 51 項（流程核心：可達、回頭的邊、支配點、`ipdom`、`hasPath` 的 `via`／`avoid`；每條 `flow.*`、`bpmn.*`、`dfd.*` 規則的成立、不成立與訊息，每種閘道不成對的情形各自的訊息；每條規則的範圍，本課的規則的訊息都寫「本課的規則」、標準的寫「BPMN 的規定」或「DFD 的規定」而不寫本課；DFD 的編號、層級與平衡的四種訊息；`path`／`no-path` 斷言；驗證器對每種錯誤資料都回報；文字版；排版確定、形狀不重疊、元素在自己的泳道與池裡、線不穿過元素、迴圈與回頭的資料流、標籤不蓋到其他標籤、形狀或泳道與池的邊線）、`tests/model-flow-dom.test.tsx` 15 項（jsdom；BPMN 的「新增元素的位置」與焦點、泳道所屬的池、群組上限、只列合法的兩端與該練習的條件、只用控制項放好每個元素並通過檢查、本課的規則與 BPMN 的規定的用語；DFD 依固定的環境圖編號、只用控制項通過、反轉的資料流由平衡回報；SVG、固定的圖、刻意示範不平衡的範例、兩種記法的符號說明）；測試課 `tests/support/model-flow-fixture.ts`（SA07 的形狀：BPMN 與 DFD 的範例、固定環境圖的 DFD 練習與 BPMN 練習）通過 `validateContent` 與發布閘門，沒有登錄進課綱 |
| 編輯器的預覽 | 同樣的機器負載下，BPMN 參考答案的 DOM 測試（每選一次選單整個編輯器重畫）原本 11.6 秒（MD1 的同類測試 1.7–2.4 秒），預覽改以 `useMemo` 保留後 6.6 秒；之後把這項測試拆成三項，每項都在 CI 每項 5 秒的上限內 |
| 完整 Vitest（JDK 在 PATH） | 202 個檔案：6,290 項通過、9 項跳過（既有）、0 項失敗（1,205 秒，機器負載約 22）。這次執行之後改過的檔案（`flow-layout.ts` 的標籤、`flow-rules.ts` 的 `onFlow`、`model-flow.test.ts`、`sa-capability.test.ts`）在合併 main `0765e42` 之後重跑相關的 12 個測試檔（`curriculum`、`course-publish-gate`、`model-*`、`sa-`／`mis-`／`ui-capability`、`world-paths`、`paired-lesson-dom`）：557 項全部通過 |
| `tsc --noEmit` | 0 個錯誤（最後的程式碼） |
| ESLint（整個副本） | 0 個錯誤；12 個警告都在這次沒有改動的檔案（與 MIS-3 相同） |
| `next build`（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`） | 基準 `c077683` 與這個分支都通過，都是 355 頁；分支在下面兩項修正之後重建兩次，都通過 |
| 預先產生的 HTML | 355 頁裡 354 頁在去掉 React 的 `<!-- -->` 文字分隔與 `useId` 的值之後逐位元組相同；SA06（`use-case-modeling`）只有 RSC 資料多了一個 `$undefined` 子元素（練習沒有固定的圖時 `exercise.fixed?.map(…)` 的結果），去掉 `<script>` 之後的畫面標記逐位元組相同 |

**初始 JavaScript**（`next build` 預先產生的 HTML 裡 `<script src>` 的檔案合計，原始／gzip 位元組；基準是同一台機器上 `c077683` 的建置，量測程式在副本之外）：

| 頁面 | 基準 | 這個分支 | 差異 |
|---|---|---|---|
| `/` | 699,437／221,440 | 699,437／221,440 | 0（同一批檔案） |
| `/curriculum` | 662,627／206,980 | 662,627／206,980 | 0 |
| `/world` | 715,464／226,264 | 715,464／226,264 | 0 |
| `/learn`、`/regions/cs` | 655,976／204,470 | 655,976／204,470 | 0 |
| 每一堂課的頁面（318 頁，同一條路由、同樣 15 個檔案） | 2,756,035／921,420 | 2,756,035／921,419 | 0／−1 |

課程頁唯一不同的檔案（12,851 位元組）只差在裡面寫的編輯器 chunk 名稱；其他 37 頁的檔案完全相同。CSS 與基準逐位元組相同。編輯器與 model 引擎的 chunk 從 36,414／12,263 變成 78,973／25,412 位元組（多了流程核心、BPMN 與 DFD 的規則、分層排版與畫法），只在畫出模型練習的頁面、水合之後才下載；加上不變的圖示 chunk 與 CSS，合計約 26.6 KB gzip，在 §9 的 50 KB 目標內。

**量測時找到並修正的兩件事**：

1. **每堂課多一個 40 KB 的 chunk**：第一次建置時，318 個課程頁都多載入一個 40,262／13,101 位元組的檔案，裡面是記法設定與全部的規則。原因是 `schema.ts` 的驗證器匯入 `modelContentProblems`，而 `flow-rules.ts` 的 `onFlow` 在模組載入時就被呼叫（回傳包裝的函式），打包工具不能確定它沒有副作用，所以留下整個 model 引擎。改成每條規則的 `check` 都是普通函式、`onFlow` 在檢查時才呼叫之後，課程頁回到同樣 15 個檔案（19.7）。
2. **CSS 多了一條 `fixed` 的 important 規則**（本文件不寫出 class 名稱的原樣：Tailwind 也掃描 `docs/`，寫出來就會再產生那條規則）：Tailwind 也掃描 `tests/`，新測試裡練習的 `fixed` 屬性後面接非 null 斷言的寫法被當成 important 的 `fixed` class，產生 `position: fixed !important`，加到 325 頁共用的 CSS。測試改用不帶驚嘆號的寫法之後 CSS 與基準相同。

**合併 main `8278a5b` 之後**（2026-12-09）：
- 另修一條規則：`bpmn.lane` 對沒有畫泳道的池不再要求泳道（MIS04 的供應商；§19.4 的表）。
- 在合併後的樹重跑 tsc、ESLint、完整 Vitest、建置、初始 JavaScript 與 E2E（結果見 TESTING_STATUS 的 MD2）。完整 Vitest 有 12 項逾時，同樣的 8 個檔案在基準與分支依序重跑，兩邊都全部通過。
- 初始 JavaScript 與 CSS 與基準相同。量測時發現上面第 2 項的規則又出現了，這次來自本文件：它把 class 名稱寫成原樣。改寫之後就消失了。

**沒有驗證的**：沒有用 BPMN 或 DFD 的已發布課（SA07 在下一個批次），所以流程圖的 E2E、Chromium 的版面（文字是否在形狀裡）與真機在 SA07 發布時做；這個 PR 的 E2E（`model-diagram`、`case-analysis`、`curriculum`，桌機與手機，177 項通過、1 項既有的跳過）只確認已發布的課不變、編輯器仍延後載入。沒有 Firefox、WebKit 或螢幕閱讀器。

### 19.11 SA-2b 的整合（2026-12-09，批次 83）

- **發布**：SA07 流程建模：DFD 與 BPMN（`lessons.ts` 的 `saFromBlueprint('SA07', …, 60)`、`index.ts`；單元「使用案例與建模」改為 SA06–SA07）。`process-model` 因為有完整的課使用，改為已實作，採用 19.2 寫好的 `IMPLEMENTED_TEXT`。引擎（vince115/logic-island#144）沒有修改。`island-capabilities.json` 的 SA 維持 `missing`（SA08 起要 MD3–MD4）。
- **課程內容**（`content/SA07.ts`）：
  - 8 段：兩種流程模型、環境圖、第 1 層分解與編號、上下層平衡、BPMN 的事件、工作、泳道與訊息、閘道與成對、本課的子集（BPMN 與 DFD 的規定和本課的規則）、怎麼選 DFD 或 BPMN。
  - 8 張範例圖：圖書館借閱系統的環境圖與第 1 層；刻意示範的黑洞與奇蹟（`shows` 寫 `dfd.black-hole`、`dfd.miracle`）；少了一條資料流的不平衡分解（`dfd.balance`）；一個池兩條泳道；兩個池之間的訊息流；互斥分歧由平行合併收回（`flow.pairing`）；結構化的迴圈。
  - 3 個練習：
    - 線上訂書系統的環境圖（`fromReference`）；
    - 以固定的環境圖為上一層分解成第 1 層 DFD（`fixed` 一張，`fromReference`，開啟本課的規則 `dfd.store-use`）；
    - 書店訂單處理的 BPMN 圖（不用 `fromReference`：互斥分歧有兩種正確寫法，所以寫 12 條 `node`／`edge`／`path`／`no-path` 需求，另一種寫法放在 `alternatives`，見 19.8）。
  - 9 題測驗。
  - 範例用校園圖書館、練習用校園書店，範例不會給出練習的答案。
- **課程內容的建構函式**（`src/lib/model/build.ts`，新檔）：`bpmn`、`dfd` 與 `links` 從 SA07 搬出，讓之後的課（MIS04、MIS08 的 BPMN）共用；引擎、繪圖與編輯器都不匯入它，只有 `content/*.ts` 用。搬移前後 SA07 的內容以 JSON 比對完全相同。
- **編輯器標題**：「你的」與英文開頭的記法名稱之間加一個空格（「你的 BPMN 流程圖」；中文開頭的「你的資料流程圖」不變），`tests/model-flow-dom.test.tsx` 兩種都斷言。
- **改到的既有測試**（同樣嚴格）：
  - `curriculum`：SA 課的 `cases` 依 `SA_SHAPES` 的能力判斷；SA07 是唯一沒有 case-analysis 的 SA 課；宣告 model-diagram 的課是 SA06、SA07。
  - `model-capability`：SA07 的列與內容（BPMN 與 DFD 的範例與練習、沒有 `cases`）；`process-model` 已實作，科目是藍圖的三座島。
  - `sa-capability`：已寫的 SA 課等於 `SA_SHAPES`，單元與逐課的表多了 SA07。
  - `island-registry`：已發布 323 堂（合併 OPS-1 之後的 main 是 322）。
  - `region-overview`：cs 區 136 堂，路線 B 73 堂、D 60 堂。
  - `world-paths`：已實作的活動多了 `process-model`。
  - `route-contract` 的快照：預設與兩個旗標都開的建置各多了一條 `process-modeling-dfd-bpmn`，沒有其他差異。
- **E2E**：
  - `e2e/model-diagram.spec.ts` 依資料挑出 SA06、SA07，SA07 的每個練習也只用鍵盤從起始圖建出參考圖並通過檢查。同時檢查：
    - 練習上方固定的圖也由伺服器畫出，文字版逐行等於 `describeModel`；
    - 頁面寫出課裡每種記法的「…的規定」（`scopeLabel`）與「本課的規則」；
    - 關係種類選單的文字用 `option`（例如「順序流（同一個池裡的下一步）」）。
    - 起始圖帶著上一層的資訊（`view`、`refines`）：鍵盤建出的圖保留起始圖的層級，第 1 層 DFD 的處理編號與標題才會等於頁面；
    - 範例圖與固定的圖以頁面相同的情境（`exampleContext`、`fixedContext`）產生文字版。
  - `e2e/case-analysis.spec.ts`：系統分析與設計島的連結數改為已發布的課數（SA07 沒有 case 練習但有自己的頁面），並明列沒有 `cases` 的 SA 課只有 SA07。
  - `e2e/curriculum.spec.ts`：系統分析與設計島有 7 個連結、13 個規劃中。
  - `e2e/regional-world.spec.ts`：「系統分析與設計島7 堂課 · 4 個科目」。
- **驗證**：見 [TESTING_STATUS](../handoff/TESTING_STATUS.md) 的 SA-2b。

## 20. MD3–MD6 的能力與課程依賴矩陣（ENG-MD3）

> 2026-12-11。回答四件事：MD3–MD6 各自提供哪些互動能力、SA08–SA20 各課實際依賴什麼、哪些課還需要 CA4–CA6、UX-1 依賴哪些引擎能力。
>
> 依據（逐項核對過，不是由舊報告推定）：本文件 §3、§4.2、§5、§7、§14.1a；程式 `src/content/curriculum/lessons.ts` 的 `CASE_STAGES_BUILT`（CA1–CA4、CA7–CA10）、`MODEL_STAGES_BUILT`（ENG-MD3 之後是 MD1–MD3；MD4 的 PR 之後是 MD1–MD4；MD5 的 PR 之後是 MD1–MD5；MD6 之後是 MD1–MD6，下面的表已更新）與 `SA_SHAPES`；藍圖 `src/content/world/planning-data.json` 的先修；[UX0](UX0_UX_RESEARCH_CAPABILITY.md) §3–§5；分支 `origin/wip/ux-1`（`eefd740`）的實際內容。

### 20.1 先分清楚三種狀態

引擎完成、課程解鎖、課程完成是三件不同的事，後面的表分開寫：

| 狀態 | 成立的條件 | 在哪裡看 |
|---|---|---|
| **引擎已建** | 這個階段的程式與測試已經合併 | `MODEL_STAGES_BUILT`、`CASE_STAGES_BUILT` |
| **課程可以撰寫**（解鎖） | 必要的階段都已建、`SA_SHAPES` 有這一列、先修都已發布，而且**編號在它前面的課都已發布**（或在同一批）：編號就是位置，同一座島已寫的課必須從 01 連續（`validateCurriculum`） | `saFromBlueprint` 不拋錯，而且前一課已發布 |
| **課程完成** | 內容寫好，通過 `validateContent`、發布閘門與完整的 gates，合併並在 Production 驗收 | `curriculum.lessons` 的 `lessonStatus: 'complete'` |

所以 MD3 合併之後，SA08 只是從「不能寫」變成「可以寫」：它還沒有內容、沒有頁面，SA 仍是 7／20，`island-capabilities.json` 的 SA 仍是 `missing`。（SA-2c 之後 SA08、SA09 已經寫好，§23；`island-capabilities.json` 仍是 `missing`，因為 SA10 以後還缺引擎。SA-4 之後只有 SA17–SA20 還缺，等的是 CA6。）

### 20.2 各階段提供的互動能力

| 階段 | 狀態 | 學習者可以做的事 | 引擎確定性地檢查的事 |
|---|---|---|---|
| **MD3** 類別圖 | **已建**（§21） | 從詞庫畫類別、抽象類別、介面與列舉；從成員庫把屬性、操作放進類別並選可見性；連關聯、單向關聯、聚合、組合、繼承、實作、相依，兩端選多重性；把類別改成抽象類別 | 繼承不成環、繼承與實作用對、組合的整體端最多 1、多重性的寫法、抽象操作的位置；成員放對類別、可見性；多重性以範圍比對（`*` 等於 `0..*`，關聯反過來畫也算對）；不需要的詞與成員 |
| （MD3 附帶）program-code 配對 | **已建**（§21.7） | 程式課的段落看圖或情境，程式練習之後做「建模與分析練習」 | 能力與內容雙向綁定；三種語言、三個程式範例與測資的要求不變 |
| **MD4** 循序圖 | **已建**（§22） | 放生命線、依序加同步、非同步、回覆與建立訊息、上移下移、包 alt／opt／loop；勾選哪些守衛成立、迴圈幾次，一則一則看送出的訊息 | 控制權在誰手上、每個呼叫有回覆、片段的結構；依情境展開後的訊息順序（`order`）與片段（`fragment`）；每個呼叫都是接收者類別（固定的類別圖）的操作，反過來也可以檢查類別圖補齊了操作 |
| **MD5** 狀態機與活動圖 | **已建**（§24） | 畫狀態與轉移（事件、守衛、動作），勾選每個狀態忽略哪些事件；選哪些守衛成立、一次送出一個事件看它換到哪裡，看引擎產生的狀態表；用活動記法畫決策、合併、分叉、匯合與泳道 | 走不到的狀態、沒有交代的（狀態, 事件）、不確定的轉移；事件序列停在哪個狀態、在第幾個事件被拒絕（含沒有公開的序列，`run`）；活動圖沿用 MD2 的成對規則 |
| **MD6** 架構、C4 與影響 | **已建**（§26） | 畫元件、服務、資料庫與佇列，選它們之間的關係（使用、呼叫、讀取、寫入、發布、訂閱、管線），放進由上到下的層；畫 C4 的脈絡圖與容器圖；看改動一個元素會影響誰 | 每種關係連接什麼；五種風格的違規（分層不向上呼叫、服務不共用資料庫等）；容器圖與脈絡圖一致；改動一個元素會影響誰（`impact`，類別圖與架構圖都可以） |
| **MD7** 網站地圖 | **已建**（§30） | 把頁面接成一棵樹：選哪一頁在上、哪一頁在下 | 只有一頁在最上層、不繞成一圈、每頁最多一個上層、標籤都不同、最多三層；某一頁在第幾層（`depth`） |
| **CA4** 對比 | **已建**（UI-3） | 填對比率與亮度、判斷是否達到 AA | 以未捨入的精確比值判斷 |
| **CA5** 涵蓋率 | 未建 | 列出測試輸入 | 每個輸入走哪個分支、分支涵蓋率、邊界兩側都有值 |
| **CA6** 時程 | **已建**（§28） | 算最早與最晚的日子、浮時、總工期、要徑上有哪些工作、某個工作多幾天會怎樣、速度、還要幾個 Sprint；範例可以改天數看時程怎麼變 | ES／EF／LS／LF、總工期、每一條要徑、總浮時、每個情況的總工期與要徑、甘特圖；速度的平均、還要幾個 Sprint、最快與最慢 |

### 20.3 SA08–SA20 的實際依賴

「必要」是沒有它就不能發布；「†」是 §14.1a 第 1 項已同意加上的建模或分析練習，沒有它課仍然成立（§8：照沒有 † 的形狀發布，之後升 1.1.0 補上）。其他島的先修（PL01、F17）都已發布。「本身還缺」只看這一課自己（MD6 之後）；「最早可以撰寫」再加上編號連續的限制。

| 課 | 必要的階段 | † 的階段 | 先修 | 本身還缺 | 最早可以撰寫 |
|---|---|---|---|---|---|
| SA08 UML 類別圖 | MD1、MD3 | program-code 配對（已建） | SA05、PL01 | 無 | **已寫**（SA-2c，含 †；§23） |
| SA09 UML 循序圖 | MD1、MD3、MD4 | — | SA08 | 無 | **已寫**（SA-2c；§23） |
| SA10 UML 活動圖與狀態圖 | MD1、MD2、MD5 | program-code 配對（已建） | SA06 | 無 | **已寫**（SA-3a，含 †；§25） |
| SA11 物件導向設計原則 | 無（程式課） | MD3（已建） | SA08 | 無 | **已寫**（SA-3a，含 †；§25） |
| SA12 軟體架構風格 | MD1、MD6、CA1 | — | SA05、SA08 | 無 | **已寫**（SA-4；§27） |
| SA13 設計模式概覽 | 無（程式課） | MD3、MD6（已建） | SA11 | 無 | **已寫**（SA-4，含 †；§27） |
| SA14 使用者介面與體驗設計 | CA1、CA2、CA4、MD5 | — | SA06 | 無 | **已寫**（SA-4；§27） |
| SA15 設計文件與設計審查 | MD1、MD6、CA1 | — | SA12 | 無 | **已寫**（SA-4；§27） |
| SA16 測試策略 | 無（程式課，既有的 `conditional-branch`） | CA1、CA2（已用）、**CA5** | SA05、F17 | 無（CA5 的部分未建） | **已寫**（SA-4，† 用 CA1、CA2，沒有 CA5；§27） |
| SA17 專案規劃、估算與風險管理 | CA1、CA6、CA7（都已建） | — | SA02 | 無 | **已寫**（SA-5，§29） |
| SA18 系統建置、版本管理與上線轉換 | CA1、CA2、CA7（都已建） | — | SA16、SA17 | 無（有指向 CICD09、CICD10 的交叉參照，§14.1a 第 4 項） | **已寫**（SA-5，§29） |
| SA19 軟體維護與演進 | CA1、CA7（都已建），程式課 | MD6（沒有用：影響分析改用相依表與矩陣，§29） | SA18 | 無 | **已寫**（SA-5，§29） |
| SA20 綜合專題 | MD1、MD3–MD6、CA1、`challenge-stages` | — | SA15、SA16、SA19 | 無 | **已寫**（SA-6，§29） |

每個階段實際打開的課：

| 合併的階段 | 變成可以撰寫的課 | 堂數 | 累計 |
|---|---|---|---|
| MD3 | SA08 | 1 | 1／13 |
| MD4 | SA09 | 1 | 2／13 |
| MD5 | SA10、SA11 | 2 | 4／13 |
| MD6 | SA12–SA16 | 5 | 9／13 |
| CA6 | SA17–SA20 | 4 | 13／13 |

**MD3–MD6 全部建好，也只打開 13 堂裡的 9 堂（SA08–SA16）**；SA17–SA20 還要 CA6。SA16 完全不需要 MD 引擎，等的只是編號。（2026-12-12：MD6 建好，這 9 堂全部寫好；同一天 CA6 也建好，SA17–SA20 跟著寫好，13／13。）

### 20.4 哪些課還需要 CA4–CA6

| 階段 | 狀態 | 需要它的課 | 結論 |
|---|---|---|---|
| CA4 | **已建** | SA14 | 不缺。寫「缺 CA4–CA6」的文件應改成「缺 CA5（只影響 †）、CA6」 |
| CA5 | 未建 | SA16 的 † | 不擋 SA16 發布。要嘛在 SA16 之前建好，要嘛 SA16 先發布、之後升 1.1.0 補上；兩種都可行，由排程決定。SA-4 選後者：SA16 的涵蓋率以規則檢查的矩陣與數值題練習，引擎不會自己算一組輸入走了哪些分支 |
| CA6 | **已建**（2026-12-12，§28） | SA17（SA18–SA20 因先修與編號跟著等） | 原本是唯一擋課的 CA 階段；建好之後 SA17–SA20 沒有缺的引擎，同一天寫好（§29） |

CA11 是 MIS15–MIS20 的，SA 用不到。

### 20.5 UX 島依賴哪些引擎能力

| 批次 | 課 | 需要的階段 | 狀態 |
|---|---|---|---|
| **UX-1** | UX01–UX04 | CA1、CA2；UX02 另外要 MD1、MD2（BPMN） | **全部已在 main**。不依賴 MD3–MD6、CA5、CA6 或 MD7 |
| UX-2 | UX05–UX09 | CA1、CA2、CA7、CA8 | 全部已在 main，等 UX-1 |
| UX-3 | UX10–UX12 | UX10：**MD7**（資訊架構樹，UX0 §4 D3）；UX11：CA1、CA7、CA8；UX12：MD2、CA1 | 引擎都已建（MD7：§30），等 UX-2 |
| UX-4 | UX13–UX15 | UX13：web-code W18 與 CA；UX14：CA1、CA2、CA7；UX15：MD2、MD7 | 等 UX-3 |

- 本文件 §6.6 原本預告 UX02、UX12 用 MD5 的活動記法，已由 UX0 §4 D1 改成 MD2 的 BPMN 子集，所以 UX 島沒有一課等 MD5。
- UX-1 的草稿在 `origin/wip/ux-1`（`eefd740`，基準 `acc9b3f`，10 個檔案、2,098 行）：四堂的內容、`UX_SHAPES` 的四列與單元都寫了。還沒有在現在的 main 上跑過 gates；接手時要重新疊到 main（`ISLAND_IDS` 的順序、`lessons.ts`、`units.ts`、`index.ts`、`schema.ts`；`src/lib/model/build.ts` 已由 MIS-BPMN 帶進 main），而且 `tests/ux-writer-check.test.ts` 只是寫手的暫時檢查，不要合併。
- 所以 UX-1 現在就能排，等的是排程與「開啟第 26 座島」的決定（D-12），不是引擎。

### 20.6 建議的 SA 與 UX 批次順序（由 coordinator 排程）

依 2026-12-11 的決定，引擎能力完成後優先排 SA 與 UX 的課。下面依「已經不等引擎」的先後排列；堂數是上限，大的批次可以在課的邊界拆開。

| 順序 | 批次 | 課 | 堂數 | 前提 |
|---|---|---|---|---|
| 1 | UX-1 | UX01–UX04 | 4 | 無引擎前提，現在就能排；開新島 |
| 2 | SA-2c | SA08–SA09 | 2 | MD3、MD4（都已建）；已寫，§23 |
| 3 | SA-3a | SA10–SA11 | 2 | MD5（已建，§24）；已寫，§25 |
| 4、5 | SA-4 | SA12–SA16 | 5 | MD6（已建，§26）；已寫，§27（原本拆成 SA-3b、SA-4a 兩批） |
| 6 | UX-2 | UX05–UX09 | 5 | UX-1；無引擎前提，可以和任何一批 SA 交錯 |
| 7 | SA-5 | SA17–SA19 | 3 | CA6（已建，§28）；已寫，§29 |
| 8 | SA-6 | SA20 | 1 | 全部（都已建）；已寫，§29 |
| 9 | UX-3、UX-4 | UX10–UX15 | 6 | MD7（已建，§30）；UX-2 |

引擎的順序是 MD4 → MD5 → MD6 → CA6（＋CA5）→ MD7，同一時間一條分支；課程批次只動內容檔與 `lessons.ts`、`units.ts`、`index.ts`，可以和下一個引擎階段平行。

## 21. MD3 實作紀錄

> 2026-12-11，`sa/md3-engine`，疊在 main `2e30f8b`。範圍：§5.2、§5.6.1、§7 的 MD3（類別子集、多重性、成員、類別的符號與排版），加上 §14.1a 第 1 項的 program-code 配對。§14.1a 第 2 項沿用結構化編輯器（沒有畫布、沒有拖曳、由引擎排版）；第 3 項同 §18.4：每條規則一個 `standard`／`lesson` 旗標。**只有引擎，沒有課**（已發布 341，+0）。

### 21.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/multiplicity.ts`（新） | 多重性的解析（`1`、`0..1`、`*`、`0..*`、`1..*`、`n`、`n..m`、`n..*`，全形也讀得懂）、以範圍比對（`*` 等於 `0..*`）、說成白話（「0 到多個」） |
| `src/lib/model/class.ts`（新） | 成員的名稱與寫法、可見性、`class.*` 規則（21.4） |
| `src/lib/model/class-layout.ts`（新） | 類別圖的排版 `layoutClass`（21.6） |
| `src/lib/model/validate-class.ts`（新） | 驗證器對成員、多重性與成員庫的檢查（21.5） |
| `src/lib/model/types.ts`、`profiles.ts`、`rules.ts`、`assert.ts`、`check.ts`、`text.ts`、`validate.ts`、`build.ts` | 記法 `class` 與 `CLASS_PROFILE`；節點的 `members`、關係的 `ends`；`member`／`no-member` 斷言、`edge` 的 `ends`、`count` 的 `member`；`fromReference` 與干擾詞涵蓋成員；文字版；寫課用的 `member`、`memberBank`、`classes` |
| `src/components/curriculum/model-class-view.tsx`（新） | 類別圖的 SVG 與符號說明 |
| `src/components/curriculum/model-editor-class.tsx`（新）、`model-editor.tsx` | 新增成員、成員清單與可見性、種類切換、兩端的多重性、連到自己的關係 |
| `src/content/curriculum/schema.ts`、`lessons.ts`、`src/components/curriculum/lesson-page.tsx` | program-code 的配對（21.7）、`MODEL_STAGES_BUILT` 加上 MD3、`SA_SHAPES.SA08` |
| 測試 | 新增 `tests/model-class.test.ts`、`tests/model-class-dom.test.tsx`、`tests/model-class-capability.test.tsx`、`tests/support/class-fixture.ts`；修改的既有測試見 21.2 |

### 21.2 登錄

- `MODEL_STAGES_BUILT = ['MD1', 'MD2', 'MD3']`；`SA_SHAPES.SA08 = { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD3'] }`，`saFromBlueprint('SA08')` 建得出來（第四個參數 `true` 時加上 program-code）。SA09 起仍沒有列，需要 MD4–MD6 的列拋出「the model-diagram stage MDn is not built yet」。
- 沒有新的能力或活動（`uml-designer` 已在 SA06 實作）。
- **改到的既有測試**（同樣嚴格）：`model-capability`、`sa-capability`、`mis-capability` 的階段清單與「還沒建」的例子由 MD3 改成 MD4；`sa-capability` 的「寫好的課等於 `SA_SHAPES`」改成「`SA_SHAPES` 裡唯一還沒寫的是 SA08」；`program-code stands alone` 的訊息多了括號裡的說明（`curriculum`、`model-capability`、`ui-capability`）；`case-analysis`／`model-diagram` 的配對訊息多了 program-code；`model-flow` 的 `at` 訊息多了類別圖；`model-diagram` 用來測「不認得的記法」的例子由 `class` 改成 `flowchart`。

### 21.3 資料形狀（新增的部分）

```ts
interface ModelMemberTerm { kind: 'attribute' | 'operation' | 'literal'; name: string; type?: string; params?: string; abstract?: boolean }
interface ModelMember extends ModelMemberTerm { visibility?: '+' | '-' | '#' | '~' }
interface ModelNode { …; members?: ModelMember[] }                       // 類別、抽象類別、介面：屬性與操作；列舉：值（literal）
interface ModelEdge { …; ends?: { from?: string; to?: string } }         // 兩端的多重性：ends.to 是「每個 from 對應幾個 to」

type ModelAssertion = …
  | { check: 'edge'; kind; from; to; edgeLabel?; ends?: { from?; to? } } // ends 依斷言自己的 from、to；學習者反過來畫關聯也比對得到
  | { check: 'count'; of: 'member'; in?; kind?; min?; max? }             // 某個類別（或整張圖）的成員個數
  | { check: 'member'; of; member; name; params?; visibility? }          // 類別 of 有這個成員（寫了 visibility 時，可見性也要對）
  | { check: 'no-member'; of?; member; name; params? };                  // 那個類別（沒寫 of 時是任何類別）沒有這個成員
exercise.members?: ModelMemberTerm[]    // 成員庫（含干擾的成員），最多 40 個；可見性由學習者選，所以不寫在庫裡
exercise.multiplicities?: string[]      // 編輯器提供的多重性（2–10 個）；沒寫時是 1、0..1、0..*、1..*
example.at?                             // 類別圖的範例也可以指定格子 [欄, 列]，欄是 0–3
```

上限：每個類別最多 10 個成員，型別與參數各最多 24 個字。

### 21.4 類別子集與規則

子集：類別、抽象類別（名稱下方寫 `{abstract}`）、介面（`«interface»`）、列舉（`«enumeration»`）；關聯、單向關聯（箭頭）、聚合（空心菱形在整體端）、組合（實心菱形在整體端）、繼承（實線空心三角形）、實作（虛線空心三角形）、相依（虛線箭頭）。不含：關聯類別、限定詞、n 元關聯、範本、屬性自己的多重性、角色名稱。

| 規則 | 一律／選用 | 範圍 | 條件 | 訊息例 |
|---|---|---|---|---|
| `class.generalization-cycle` | 一律 | **標準**（UML 的規定） | 繼承不成環 | 「繼承形成循環：「甲」 → 「乙」 → 「甲」。一個類別不能直接或間接是自己的一種。」 |
| `class.generalization-kinds` | 一律 | **標準** | 類別繼承類別、介面繼承介面，類別到介面用實作 | 「類別「課程」繼承介面「可匯出」：類別到介面用實作，不用繼承。」 |
| `class.composite-end` | 一律 | **標準** | 組合的整體那一端（有寫時）最多是 1 | 「「課程」與「章節」是組合，但整體「課程」那一端寫成「*」：一個部分同時只能屬於一個整體（1 或 0..1）。」 |
| `class.multiplicity` | 一律 | **標準** | 多重性是子集裡的寫法，下限不大於上限 | 「…那一端的多重性「5..2」的下限 5 大於上限 2。」 |
| `class.abstract-operation` | 一律 | **標準** | 有抽象操作的是抽象類別或介面 | 「類別「甲」有抽象操作「計算()」，但它不是抽象類別或介面：…」 |
| `class.multiplicity-written` | 選用 | 本課的規則 | 每條關聯、聚合與組合的兩端都寫出多重性 | 「「甲」與「乙」的關聯沒有寫出「甲」與「乙」那一端的多重性（本課的規則：…）。」 |

另外沿用共通規則 `model.ends`、`model.duplicate`、`model.duplicate-edge`。關聯、單向關聯、聚合與組合可以連到自己（例如課程的先修課程）；列舉只能接關聯、單向關聯（當對象）與相依。

### 21.5 斷言、fromReference、干擾詞與驗證器

- **多重性**以意思比對，`*` 與 `0..*` 相同。關聯不分方向：斷言的 `ends` 依斷言自己的兩個名字，學習者把關聯反過來畫、兩端寫對就通過。訊息說是哪一端、學習者寫了什麼、那個數字代表什麼，不說出正確答案。
- **`fromReference`** 多比對：每條關聯、聚合與組合兩端的多重性（參考答案有寫時）、每個成員所在的類別與可見性（參考答案有寫時）、參考答案有成員的類別剛好有幾個成員。
- **干擾的成員**：成員庫中任何正確的圖都沒用到的成員。檢查清單只寫「詞庫與成員庫中不需要的詞與成員沒有畫進圖裡」，不說出是哪些；沒有多餘成員的練習，文字和以前逐字相同。
- **驗證器**：成員的種類要是那種元素能有的、同一個類別不重複、欄位合法；只有類別圖有成員與多重性；練習的每張圖（起始圖、參考答案、`alternatives`、常見錯誤）用到的成員要和成員庫寫法相同、多重性要是編輯器有提供的；斷言提到的成員要在成員庫裡。

### 21.6 排版、繪製與編輯器

- **排版**（`class-layout.ts`）：確定性，最多三欄。有繼承或實作的元素依階層分列（父類別與介面在上），其他元素排在最後面的列；範例可以用 `at` 指定格子。同一列或同一欄相鄰的兩個方塊直線相連，其餘的線走方塊之間的走道，走道的寬度隨線的數量變寬，所以線不會穿過方塊。連到自己的線畫在右上角，有好幾條時一條包一條。`tests/model-class.test.ts` 以 60 張固定的亂數圖確認方塊不重疊、線不穿過方塊、都在畫面裡。
- **繪製**：意義不只靠顏色；文字版由同一個模型產生，寫出每個類別的成員與每條關係的意思（「每個「教師」對應 1 到多個「課程」，每個「課程」對應 1 個「教師」」）。
- **編輯器**：「新增成員」選類別、選成員庫中的成員，需要時選可見性（參考答案有寫可見性的練習才問）；成員列在類別的列裡，可以改可見性或刪除；詞庫讓同一個詞可以是類別或抽象類別時，類別的列有「種類」選單，換種類不會失去成員與關係；新增關係時兩端各一個多重性選單，以那一端的類別命名；反轉方向時多重性跟著類別走。全部是原生的選單與按鈕，其他記法的畫面不變。

### 21.7 program-code 配對（§14.1a 第 1 項）

照 LLM-0 的做法：程式課可以同時宣告 `model-diagram`、`case-analysis` 或兩者；程式課原本的要求（三種語言、三個程式範例、測資）都不變。

- 圖與情境在段落裡以 `{ type: 'example', id }` 顯示，每一個都要出現；練習排在程式練習之後，段落標題是「建模與分析練習」（只有一種時是「建模練習」或「分析練習」），目錄也有。
- 程式課可以不寫活動；寫的話必須是它宣告的能力的活動（SA08 的 `uml-designer`）。
- 其他組合仍被拒絕：`program-code` 加 sql、web-code、visualization 等；`python-code` 仍然只能加 llm-explorer。
- 這次沒有任何課使用這個配對；`tests/model-class-capability.test.tsx` 以 F03 的內容加上類別圖與個案試過驗證器、發布閘門與整個課程頁。

### 21.8 給 SA08（與之後用到類別圖的課）作者的已知限制

- 成員只能從成員庫選；型別與參數是固定的文字，學習者選的只有「放進哪個類別」與可見性。成員以種類、名稱與參數比對，所以多載（同名、參數不同）是兩個成員。
- 要讓學習者分辨「類別還是屬性」，把同一個名詞同時放進詞庫（當類別）與成員庫（當屬性），不該用的那一邊就是干擾詞。
- 要讓學習者選「類別還是抽象類別」，在那個詞的 `kinds` 兩個都寫。
- 參考答案沒有寫的可見性不會被檢查；參考答案沒有任何成員的類別，也不會檢查成員的個數（領域模型可以完全不畫成員）。
- 關聯的名稱只有在練習有 `labels` 時才能選，而且名稱不同就是不同的關聯；同一對類別可以有兩條名稱不同的關聯。
- 一張圖超過三欄或約十個類別時，在手機上要在捲動框裡橫向捲動；範例可以用 `at` 排得緊一點。
- **不支援**：關聯類別、角色名稱、限定詞、靜態成員的底線、屬性的預設值、跨圖的一致性（類別圖與循序圖的對照在 MD4）。
- 課文仍要依 §14.1a 第 3 項說明哪些是 UML 的規定、哪些是本課的規則（選用的 `class.multiplicity-written`，以及共通的 `model.duplicate-edge`）。

### 21.9 與設計不同的地方與理由

- **單向關聯是另一種關係**：§5.2 寫「association（可選的方向）」。做成 `navigable`，因為無方向的關聯反過來畫算同一條、單向的不算，混在同一種裡，比對與訊息都說不清楚。
- **多一條選用的規則 `class.multiplicity-written`**：UML 允許不寫多重性，練習卻常以多重性為重點；做成本課的規則，`note` 寫出 UML 允許什麼。
- **`class.multiplicity`、`class.composite-end` 是 UML 的規定**，不是本課的規則；但子集只收 §5.2 列出的寫法。
- **屬性沒有自己的多重性**：§5.2 的屬性含多重性，這次沒做，SA08 用不到。
- **排版依階層分列**，不是純粹的格子：父類別在上是類別圖的慣例，純格子常讓繼承的線橫著走。

### 21.10 驗證紀錄

（在 Git 工作目錄之外的隔離副本上；基準是同一台機器上由 `git archive 2e30f8b` 建立的副本，也就是疊在上面的 main。沒有新增或升級套件。）

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/model-class.test.ts` 37 項（多重性、每條 `class.*` 規則的成立與不成立、成員與兩端的斷言、`fromReference`、干擾的成員、驗證器、排版的亂數檢查、文字版）；`tests/model-class-dom.test.tsx`（繪製與編輯器的 DOM）；`tests/model-class-capability.test.tsx` 7 項（program-code 配對的驗證器、發布閘門與整個課程頁） |
| 完整 Vitest（JDK 在 PATH，6 個 worker） | 213 個檔案：6,596 項通過、9 項跳過（既有）、0 項失敗。第一次執行 6,666 項通過、1 項逾時（KUB11 的終端機重播 5.8 秒，當時同一台機器上還有其他工作）：它在新的測試檔裡，因為那個檔案驗證整個課程；改成只驗證 F03 所在的島之後，整個檔案 3 秒跑完，不再重播終端機 |
| `tsc --noEmit`、ESLint（整個副本） | 0 個錯誤；12 個既有的警告 |
| `next build`（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`） | 基準與這個分支都通過，都是 378 個 HTML |
| 預先產生的 HTML | 374 頁正規化之後逐位元組相同；不同的 4 頁（SA06、SA07、MIS04、MIS08）只差在 `<head>` 的編輯器樣式檔連結（見下） |
| E2E（桌機＋手機 Chromium，2 個 worker） | `model-diagram`、`case-analysis`、`curriculum`、`phone-controls`：247 項通過、1 項既有的跳過、0 項失敗 |
| 洩題掃描 | 乾淨 |

**初始 JavaScript**（預先產生的 HTML 裡 `<script src>` 的檔案合計，原始／gzip 位元組）：

| 頁面 | 基準 | 這個分支 | 差異 |
|---|---|---|---|
| `/` | 699,437／221,440 | 699,437／221,440 | 0 |
| `/curriculum` | 662,627／206,980 | 662,627／206,980 | 0 |
| `/world` | 715,464／226,264 | 715,464／226,264 | 0 |
| `/learn`、`/regions/cs` | 655,976／204,470 | 655,976／204,470 | 0 |
| 每一堂課的頁面（341 頁，同樣 15 個檔案） | 2,802,922／937,981 | 2,802,922／937,980 | 0／−1 |

編輯器與 model 引擎的 chunk 從 79,157／25,497 變成 108,852／34,301 位元組，仍只在有模型練習的頁面、水合之後才下載。

**CSS**：規則只多了編輯器成員清單的四條；Turbopack 這次把編輯器的樣式檔（1,321 位元組）與另一個延後載入的小樣式檔（1,106 位元組）併進共用的樣式檔，所以載入共用樣式檔的頁面多 2,710／416 位元組（原始／gzip），原本另外載入編輯器樣式檔的課 gzip 反而少 129。試過拿掉這四條規則再建置，打包工具仍然會重新分組，所以不是這些規則造成的，也沒有為此改寫。

**瀏覽器預覽**（Chromium；只在隔離副本裡把 F03 加上 `tests/support/class-fixture.ts` 的類別圖與練習，沒有提交）：桌機 1440 與 375 px 都沒有水平溢出、沒有 console 錯誤；375 px 的編輯器裡所有的選單都是 16 px 以上、控制項 44 px 高、每個選單都有標籤；在 375 px 用編輯器從起始圖把整個參考圖（7 個元素、14 個成員、7 條關係）做出來，「檢查」由不通過變成全部通過。初始 JavaScript 與其他課相同。

**沒有驗證的**：還沒有已發布的課使用類別圖，所以 `e2e/model-diagram.spec.ts` 還沒有涵蓋類別圖的練習：它用鍵盤重建參考圖的步驟還不會新增成員、選多重性，SA08 發布時要一起擴充。沒有 Firefox、WebKit、螢幕閱讀器或真機。

## 22. MD4 實作紀錄

> 2026-12-11，`sa/md4-engine`，接在 §21（vince115/logic-island#172）之後。範圍：§5.2、§5.6.3、§5.6.4、§7 的 MD4（循序圖）。§14.1a 第 2、3 項同前：結構化編輯器，每條規則標明是 UML 的規定還是本課的規則。**只有引擎，沒有課**（+0）。

### 22.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/sequence.ts`（新） | 片段給訊息的結構 `structure`、逐列走訪 `sequenceRows`、控制權 `control`（錯誤、啟動條、每則訊息之後誰握有控制權）、依情境展開 `expand`、一張圖有哪些守衛 `guardsOf` |
| `src/lib/model/sequence-rules.ts`（新） | `seq.*` 規則與類別圖的 `class.message-operation`（22.4）、一個類別含繼承在內的操作 `operationsOf` |
| `src/lib/model/sequence-assert.ts`（新） | 訊息、順序與片段的斷言、參考答案推導的斷言（22.5） |
| `src/lib/model/sequence-edit.ts`（新） | 新增、移動、刪除訊息時片段怎麼跟著變（22.6） |
| `src/lib/model/sequence-text.ts`、`sequence-layout.ts`（新） | 文字版；時序排版 `layoutSequence` |
| `src/lib/model/validate-sequence.ts`（新） | 驗證器對生命線、訊息、片段、守衛、情境與固定圖的檢查 |
| `src/lib/model/types.ts`、`profiles.ts`、`rules.ts`、`assert.ts`、`check.ts`、`text.ts`、`validate.ts`、`build.ts` | 記法 `sequence` 與 `SEQUENCE_PROFILE`；新的欄位（22.3）；寫課用的 `sequence` |
| `src/components/curriculum/model-sequence-view.tsx`（新） | 循序圖的 SVG、文字列與符號說明 |
| `src/components/curriculum/model-editor-sequence.tsx`、`model-sequence-player.tsx`（新）、`model-editor.tsx` | 編輯器的「訊息」與「片段」、「依情境展開」 |
| `src/content/curriculum/lessons.ts` | `MODEL_STAGES_BUILT` 加上 MD4、`SA_SHAPES.SA09` |
| 測試 | 新增 `tests/model-sequence.test.ts`（41 項）、`tests/model-sequence-dom.test.tsx`（23 項）、`tests/support/sequence-fixture.ts` |

### 22.2 登錄

- `MODEL_STAGES_BUILT = ['MD1', 'MD2', 'MD3', 'MD4']`；`SA_SHAPES.SA09 = { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD3', 'MD4'] }`。SA10 起仍沒有列，需要 MD5、MD6 的列拋出「the model-diagram stage MDn is not built yet」。
- 沒有新的能力或活動。SA09 是「可以撰寫」，不是「已發布」（20.1）：SA 仍是 7／20。
- **改到的既有測試**（同樣嚴格）：`model-capability`、`sa-capability`、`mis-capability` 的階段清單多了 MD4，「還沒建」的例子由 MD4 改成 MD5；`SA_SHAPES` 裡還沒寫的列是 SA08、SA09；`model-class` 的類別圖選用規則多了 `class.message-operation`。

### 22.3 資料形狀（新增的部分）

```ts
interface ModelNode { …; type?: string }                       // 生命線的類別：「櫃台:借閱服務」
interface ModelOperand { guard: string; first: string; last: string }   // 守衛，以及第一則、最後一則訊息（關係的 id）
interface ModelFragment { id: string; kind: 'alt' | 'opt' | 'loop'; operands: ModelOperand[] }
interface ModelDiagram { …; fragments?: ModelFragment[] }      // 訊息就是 edges，順序就是時間
interface ModelScenario { holds: string[]; times?: Record<string, number> }   // 哪些守衛成立、迴圈各幾次（沒寫是 1 次）

type ModelAssertion = …
  | { check: 'order'; messages: string[]; given?: ModelScenario; exact?: boolean }  // 這個情境依序送出這些訊息；exact 是不多也不少
  | { check: 'fragment'; kind; parts: { guard: string; messages?: string[] }[] };   // 有這種片段，操作數與守衛剛好是這些

term.type?: string            // 這個詞畫成生命線時的類別，由引擎填上
exercise.guards?: string[]    // 編輯器提供的守衛，最多 12 個；alt 另外固定提供 else
example.play?: true           // 範例下方加上「依情境展開」
```

上限照 §5.1：24 則訊息、6 個片段、巢狀 3 層；另外每個片段最多 4 個操作數。

### 22.4 循序圖子集與規則

子集：參與者與生命線；同步呼叫（實線、實心箭頭）、非同步訊息（實線、開口箭頭）、回覆（虛線、開口箭頭）、建立訊息（虛線、`«create»`，指到被建立的方框）；只有同步呼叫與它的回覆可以送給自己；片段 alt、opt、loop。不含：par、break、ref 等其他片段，銷毀（✕），遺失與找到的訊息，狀態不變式，時間限制，通訊圖。

| 規則 | 一律／選用 | 範圍 | 條件 |
|---|---|---|---|
| `seq.control` | 一律 | 本課的規則 | 呼叫、非同步訊息與建立訊息由握有控制權的那一方送出（§5.6.4） |
| `seq.reply` | 一律 | **標準** | 回覆由被呼叫的生命線送回給呼叫它的那一方，先回覆最內層的呼叫 |
| `seq.unanswered` | 一律 | 本課的規則 | 每個同步呼叫都畫出回覆（呼叫自己的不必） |
| `seq.create` | 一律 | **標準** | 建立訊息是被建立的生命線的第一則訊息；alt 的不同操作數可以各建立一次 |
| `seq.operands` | 一律 | **標準** | opt 與 loop 只有一個操作數、守衛不是 else；每個操作數是連續的訊息，後一個緊接前一個 |
| `seq.alt` | 一律 | 本課的規則 | alt 至少兩個操作數，else 最多一個並寫在最後 |
| `seq.nesting` | 一律 | **標準** | 片段不交錯 |
| `seq.balance` | 一律 | 本課的規則 | 呼叫與它的回覆在同一個操作數裡 |
| `seq.unknown-type` | 選用 | **標準** | 每條生命線的類別都在固定的類別圖裡 |
| `seq.unknown-operation` | 選用 | **標準** | 每則同步與非同步訊息都是接收者類別的操作，含繼承與實作來的 |
| `class.message-operation`（類別圖的規則） | 選用 | **標準** | 反過來：固定的循序圖呼叫的操作，畫的類別圖都有 |

另外沿用 `model.ends`、`model.duplicate`。同一對生命線之間可以有好幾則一樣的訊息，所以不套用 `model.duplicate-edge`。

控制權的錯誤只說一次：引擎說出第一個錯誤之後，依那則訊息原本的意思繼續往下讀，不會因為一個錯誤讓後面每一則都變紅。

### 22.5 斷言、fromReference 與驗證器

- **訊息**用既有的 `edge` 斷言，失敗時分開說：還沒畫、種類不對、方向相反、送出者或接收者不對、還沒有寫出訊息。
- **`order`** 的失敗訊息列出學習者自己的圖在那個情境送出的訊息，說從哪一則開始不對，不說正確的順序。沒有文字的回覆不列入比對。
- **`fromReference`** 多比對：每個片段（種類、守衛、包住的訊息）與整張圖的訊息順序；同樣的訊息出現兩次只算一條檢查，次數由每種訊息的數量比對。
- **驗證器**：同步與非同步訊息一定有文字；守衛要在 `guards` 裡；生命線的類別要和詞庫的 `type` 相同；情境只能用練習提供的守衛，次數 0–9；選用的跨圖規則要有對應的固定圖；只有循序圖的範例可以 `play`。固定圖可以和答案是不同的記法：循序圖旁邊放類別圖，或反過來。

### 22.6 排版、繪製與編輯器

- **排版**：確定性。一條生命線一欄，欄距依兩欄之間最長的訊息變寬；一則訊息一列；片段的外框包住它的訊息，框的左側留給種類與守衛，不會被啟動條蓋住。亂數測試以 80 張對錯都有的圖確認每張都排得出來、都在畫面裡。
- **窄螢幕**（640 px 以下）：不畫圖，改成編號的文字列，片段裡的訊息縮排（§5.5）。文字列就是桌機圖下方的文字版，由同一個模型產生。
- **編輯器**：「訊息」取代「關係」：選種類、送出者、接收者、訊息與順序（排在最後，或某一則之前）；每一則可以改文字、上移、下移、刪除。移動之後宣告「「借書()」現在是第 3 則訊息。」，焦點留在剛才的按鈕（到頂或到底時換到另一顆）。「片段」只在練習有守衛或圖上已有片段時出現；操作數不連續、交錯時，不必按「檢查」就在那一列說明。
- **片段跟著訊息走**：插在某個操作數的訊息之前，就進到那個操作數；移動訊息時片段停在原來的位置，所以訊息會移進或移出片段；刪掉操作數的最後一則訊息，那個操作數（必要時整個片段）也一起刪除，並宣告出來。
- **依情境展開**：勾選哪些守衛成立、選迴圈 0–3 次，再用共用的 `Stepper` 一則一則看，每一步宣告送出的訊息與之後誰握有控制權。編輯器對學習者自己的圖提供；範例寫 `play: true` 時才有，和編輯器在同一個延後載入的 chunk。

### 22.7 給 SA09（與之後用到循序圖的課）作者的已知限制

- 控制流程只有一條。要示範「非同步訊息之後各做各的」，只能用文字說明，或用 `shows: ['seq.control']` 的範例。
- 在 alt 外呼叫、在每個操作數裡各畫一個回覆，是常見的 UML 畫法，但不符合 `seq.balance`。課文要說明這是本課的規則，或把回覆放在片段之後。
- `order` 以訊息的文字比對，含參數：`借書(書號)` 與 `借書(會員)` 是不同的訊息。跨圖的規則只比對操作的名稱，不比對參數。
- 參考答案裡要學習者畫出片段時，記得給 `guards`，並多放一兩個不需要的守衛當干擾。守衛沒有「干擾」的檢查，用錯守衛由片段的比對發現。
- SA09 的「學習者補上缺少的操作」有兩種做法：答案是類別圖、旁邊固定一張循序圖（`rules: ['class.message-operation']`）；或答案是循序圖、旁邊固定類別圖（`rules: ['seq.unknown-type', 'seq.unknown-operation']`）。
- 手機上看不到圖，課文不要寫「看圖中的箭頭」這類只有圖才成立的話。
- SA09 發布時要擴充 `e2e/model-diagram.spec.ts`（它還不會加訊息與片段），並依 §11 加上 Chromium 的文字寬度檢查。（SA-2c 已做，§23.3。）

### 22.8 與設計不同的地方與理由

- **片段是 `fragments`，不是群組**（§5.1、§5.5 原本寫群組的 `operands`）：群組有名稱、包住元素；片段沒有名稱、包住的是訊息。分開之後，其他記法的群組規則不必處理片段。
- **`seq.nesting` 拆成 `seq.nesting` 與 `seq.balance`，`seq.operands` 拆成 `seq.operands` 與 `seq.alt`**：§5.6.1 的一條規則裡混了 UML 的規定與本站的限制，拆開才能依 §14.1a 第 3 項標明是誰的規定。
- **`seq.control`、`seq.unanswered` 是本課的規則**：UML 允許並行的生命線，也允許省略回覆。
- **呼叫自己不必回覆**：§5.6.4 沒有寫；要求畫出自己回覆自己只會讓圖更難讀。
- **多了 `seq.create` 與 `class.message-operation`**：前者是建立訊息的基本規定；後者讓 §3 的「學習者補上缺少的操作」能以類別圖作答。
- **生命線的類別來自詞庫的詞**，不另外讓學習者選：SA09 要練的是操作屬於哪個類別，不是生命線屬於哪個類別。

### 22.9 驗證紀錄

（在 Git 工作目錄之外的隔離副本上；基準是 main `2e30f8b`，和 §21 相同，所以下面的差異包含 MD3。沒有新增或升級套件。）

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/model-sequence.test.ts` 41 項、`tests/model-sequence-dom.test.tsx` 23 項（含只用編輯器的控制項把參考圖做出來並通過檢查） |
| 完整 Vitest（JDK 在 PATH，6 個 worker） | 215 個檔案：6,660 項通過、9 項跳過（既有）、0 項失敗 |
| `tsc --noEmit`、ESLint（整個副本） | 0 個錯誤；12 個既有的警告 |
| `next build`（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`） | 通過，378 個 HTML |
| 預先產生的 HTML | 374 頁正規化之後逐位元組相同；不同的 4 頁（SA06、SA07、MIS04、MIS08）只差在 `<head>` 的編輯器樣式檔連結，和 §21.10 相同 |
| 初始 JavaScript | 341 頁課程與 `/`、`/curriculum`、`/world`、`/regions/cs`、`/learn` 都和基準相同（課程頁 gzip 差 1 位元組） |
| E2E（桌機＋手機 Chromium，2 個 worker） | `model-diagram`、`case-analysis`、`curriculum`、`phone-controls`：247 項通過、1 項既有的跳過、0 項失敗 |

編輯器與 model 引擎的 chunk 從 MD3 的 108,852／34,301 變成 148,034／46,258 位元組（原始／gzip），仍只在有模型練習的頁面、水合之後才下載。CSS 的規則和 MD3 相同，沒有增加。

**瀏覽器預覽**（Chromium；只在隔離副本裡把 F03 換成 `tests/support/sequence-fixture.ts` 的循序圖與練習，沒有提交）：桌機 1440 與 375 px 都沒有水平溢出、沒有 console 錯誤；375 px 用編輯器從起始圖把整個參考圖（5 條生命線、7 則訊息、1 個片段）做出來，「檢查」全部通過；選單 16 px 以上、控制項 44 px 高。第一次看圖時發現片段的種類與守衛被啟動條蓋住，已修正。

**合併 main `989c11d`（#172 等）之後重跑**：Vitest 221 個檔案、6,744 項通過、14 項跳過、0 項失敗；build 382 個 HTML，全部與 main 正規化後相同；E2E 255 項通過、1 項既有的跳過。**合併 main `45e0ef9`（#179、#180）之後再跑一次**：Vitest 221 個檔案、6,750 項通過、42 項跳過、0 項失敗（第一次有 1 項無關的測試在負載下逾時）；build 388 個 HTML，全部與 main 正規化後相同；E2E 265 項通過、1 項既有的跳過。詳見 [TESTING_STATUS](../handoff/TESTING_STATUS.md) 的 ENG-MD4。

**沒有驗證的**：還沒有已發布的課使用循序圖，所以 `e2e/model-diagram.spec.ts` 沒有涵蓋它。沒有 Firefox、WebKit、螢幕閱讀器或真機。

## 23. SA-2c 實作紀錄（SA08、SA09）

> 2026-12-11。兩堂課，沒有新的能力、活動或引擎階段。課程內容的細節在 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)。

### 23.1 做了什麼

- **SA08 UML 類別圖**（`model-diagram` ＋ `program-code`，75 分）：第一堂 † 的課。`lessons.ts` 以 `saFromBlueprint('SA08', …, true)` 宣告，另外加上 `extraLanguages: ['JavaScript']`；程式範例與練習沒有動畫（`visualization: 'none'`，同 PL04、PL05、PL19）。
- **SA09 UML 循序圖**（`model-diagram`，60 分）：三個練習分別用到 MD4 的三種做法——只有循序圖、旁邊固定類別圖（`seq.unknown-type`、`seq.unknown-operation`）、答案是類別圖而旁邊固定循序圖（`class.message-operation`）。
- 兩堂都有一段列出本課用到的每一條規則是「UML 的規定」還是「本課的規則」，以及 UML 本身允許什麼（§14.1a 第 3 項）。
- 單元「使用案例與建模」改為 SA06–SA09；`uml-designer` 的文字替代說明加上類別圖與循序圖。

### 23.2 寫課時發現、一起修正的兩處

- **同一個錯誤說了兩次**（`src/lib/model/sequence.ts`）：呼叫在片段外、每一種情況各自回覆時，除了 `seq.balance` 之外，還會多報一條 `seq.unanswered`「還沒有回覆」，可是圖上明明有回覆。現在片段裡已經有回覆的呼叫只報 `seq.balance`。哪些圖通過、哪些不通過沒有改變。
- **焦點遺失**（`src/components/curriculum/model-editor-class.tsx`）：加進成員庫裡這個類別能用的最後一個成員之後，成員選單變成停用，鍵盤焦點掉到頁面開頭。現在移到「加進」的選單。

### 23.3 測試

- 所有列舉課程的測試都加上 SA08、SA09，沒有放寬：`curriculum`（程式課多了 SA08 一堂，它是唯一不是單獨 `program-code` 的程式課）、`sa-capability`、`model-capability`、`region-overview`、`world-paths`、`island-registry`、`route-contract` 快照，以及 E2E 的 `case-analysis`、`curriculum`、`model-diagram`。
- `e2e/model-diagram.spec.ts` 的鍵盤建圖學會了：加成員與可見性、選多重性、依序加訊息（其中一則插在中間）、加片段與操作數。SA08、SA09 的六個練習都從起始圖只用鍵盤做到參考圖並通過。
- §11 的文字寬度檢查：寬螢幕上每一張類別圖與循序圖，文字都在自己的方框與圖的範圍裡，而且互不重疊；窄螢幕上循序圖只有文字版。
- 新的一項：循序圖的訊息移動之後不通過、移回來就通過，焦點留在按鈕；「依情境展開」照守衛列出送出的訊息。

### 23.4 驗證紀錄

完整的數字在 [TESTING_STATUS](../handoff/TESTING_STATUS.md)〈SA-2c〉：TypeScript、ESLint 0 個錯誤；Vitest 221 個檔案 6,760 項通過；build 384 頁，已發布課程的課文與 main 逐位元組相同，初始 JavaScript 不變；E2E 295 項通過、0 項失敗。合併 main `6e9da32` 之後重跑：Vitest 6,766 項通過、build 390 頁、E2E 305 項通過，都沒有失敗。

## 24. MD5 實作紀錄

> 2026-12-11，`sa/md5-engine`，接在 §23 之後。範圍：§5.2、§5.6.1、§5.6.3、§5.6.4、§7 的 MD5（活動圖與狀態圖）。§14.1a 第 2、3 項同前：結構化編輯器，每條規則標明是 UML 的規定還是本課的規則。**只有引擎，沒有課**（+0）。

### 24.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/state.ts`（新） | 轉移的寫法「事件 [守衛] / 動作」、一步與一串事件的執行（`stepMachine`、檢查用的 `runMachine`、給讀者用的 `playMachine`）、狀態表 `stateTable` |
| `src/lib/model/state-rules.ts`、`activity.ts`（新） | `state.*` 與 `act.*` 規則（24.4） |
| `src/lib/model/profiles-behavior.ts`（新） | `ACTIVITY_PROFILE`、`STATE_PROFILE` |
| `src/lib/model/state-assert.ts`、`validate-state.ts`（新） | `run` 斷言、轉移的守衛與動作；驗證器的檢查（24.5） |
| `src/lib/model/flow-rules.ts` | 起訖、可到達、走得完、迴圈與成對的檢查改成 BPMN 與活動圖共用，各說各的用語；BPMN 的規則與訊息不變（24.9） |
| `src/lib/model/flow-layout.ts` | 起始點、結束、菱形、粗線的形狀，回到自己的轉移，線上的文字 |
| `src/lib/model/types.ts`、`profiles.ts`、`rules.ts`、`assert.ts`、`text.ts`、`validate.ts`、`validate-sequence.ts`、`build.ts` | 記法 `activity`、`state` 與新的欄位（24.3）；寫課用的 `activity`、`machine` |
| `src/components/curriculum/model-editor-edges.tsx`（新） | 編輯器的「關係」從 `model-editor.tsx` 搬出來，加上轉移的守衛與動作 |
| `src/components/curriculum/model-editor-state.tsx`、`model-state-player.tsx`、`model-state-view.tsx`（新） | 守衛與動作的選單、「忽略的事件」；「逐一送出事件」；狀態表與符號說明 |
| `src/content/curriculum/lessons.ts` | `MODEL_STAGES_BUILT` 加上 MD5、`SA_SHAPES.SA10` |
| 測試 | 新增 `tests/model-state.test.ts`（37 項）、`tests/model-activity.test.ts`（17 項）、`tests/model-state-dom.test.tsx`（20 項）、`tests/support/state-fixture.ts` |

### 24.2 登錄

- `MODEL_STAGES_BUILT = ['MD1', 'MD2', 'MD3', 'MD4', 'MD5']`；`SA_SHAPES.SA10 = { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD2', 'MD5'] }`。SA11 起仍沒有列；需要 MD6 的列拋出「the model-diagram stage MD6 is not built yet」。
- 沒有新的能力或活動。SA10 是「可以撰寫」，不是「已發布」（20.1）：SA 仍是 9／20。
- **改到的既有測試**（同樣嚴格）：`model-capability`、`sa-capability`、`mis-capability` 的階段清單多了 MD5，「還沒建」的例子由 MD5 改成 MD6；`SA_SHAPES` 裡還沒寫的列是 SA10；`model-sequence` 一則驗證訊息的文字（範例的 `play` 現在循序圖與狀態圖都可以）。

### 24.3 資料形狀（新增的部分）

```ts
// 活動圖：控制流的守衛寫在 label。狀態圖：轉移的事件寫在 label。
interface ModelEdge { …; guard?: string; action?: string }     // 只有狀態圖的轉移
interface ModelEvent { event: string; holds?: string[] }        // 一個事件，以及它來的時候哪些守衛成立
interface ModelDiagram {
  …;
  events?: string[];                                            // 狀態機認得的事件（轉移寫到的另外加上）
  ignores?: { node: string; event: string }[];                  // 某個狀態明白忽略的事件
}

type ModelAssertion = …
  | { check: 'edge'; …; guard?: string; action?: string }       // 轉移的守衛與動作，'' 是不寫
  | { check: 'run'; events: ModelEvent[]; ends?: string; refuses?: number; hidden?: boolean };
    // 依序收到這些事件之後停在 ends，或在第 refuses 個事件被拒絕；hidden 是失敗時不說出是哪一組

exercise.guards?: string[]    // 轉移可以選的守衛（循序圖的片段也用這一欄）
exercise.actions?: string[]   // 轉移可以選的動作，最多 12 個
example.play?: true           // 狀態圖的範例下方加上「逐一送出事件」
```

上限：12 個狀態、8 個事件、一組 `run` 最多 12 個事件、讀者最多連續送出 20 個。寫課用 `machine({ nodes, transitions: [['待付款', '已付款', '付款 [金額正確] / 寄出收據']], events, ignores })` 與 `activity({ partitions, nodes, flows })`。

### 24.4 子集與規則

**活動圖**：起始點、動作、決策、合併、分叉、匯合、終點、泳道（分割）與控制流。不含：物件節點與物件流、流程終點（flow final）、訊號、例外處理、擴展區、中斷區、呼叫其他活動。

**狀態圖**：起始點、狀態、結束狀態，以及轉移（可以回到自己）。不含：複合狀態、正交區域、歷史狀態、選擇點與接合點、進入／離開／持續的動作、內部轉移、完成轉移、延遲的事件。

| 規則 | 一律／選用 | 範圍 | 條件 |
|---|---|---|---|
| `act.node-degree` | 一律 | **標準** | 決策與分叉只有一條流入，合併與匯合只有一條流出 |
| `act.duplicate` | 一律 | 本課的規則 | 每個元素的名稱都不同（SA-3a 由共通的 `model.duplicate` 改來，§25.2） |
| `act.start-end` | 一律 | 本課的規則 | 至少一個起始點與一個終點 |
| `act.unreachable`、`act.dead-end` | 一律 | 本課的規則 | 每個元素都從起始點走得到，也走得到某個終點 |
| `act.degree` | 一律 | 本課的規則 | 動作、起始點與終點一進一出；決策與分叉至少分成兩條，合併與匯合至少收回兩條 |
| `act.guards` | 一律 | 本課的規則 | 決策的每條流出都有守衛而且互不相同（其餘情況寫 else），別的控制流不寫守衛 |
| `act.loop` | 一律 | 本課的規則 | 迴圈只由決策回到之前的合併 |
| `act.pairing` | 一律 | 本課的規則 | 決策配合併、分叉配匯合；分叉的分支不可各自結束 |
| `act.partition` | 一律 | 本課的規則 | 有泳道時，每個元素都在一條泳道裡 |
| `state.initial` | 一律 | **標準** | 起始點最多一個，只有一條轉移離開它，而且不寫事件與守衛 |
| `state.unreachable` | 一律 | 本課的規則 | 有起始點，而且從它走得到每個狀態 |
| `state.event` | 一律 | 本課的規則 | 離開狀態的每條轉移都寫出事件 |
| `state.nondeterministic` | 一律 | 本課的規則 | 同一個狀態、同一個事件有好幾條轉移時，每一條都有守衛而且互不相同 |
| `state.dead-end` | 選用 | 本課的規則 | 每個狀態都有轉移通往別的狀態 |
| `state.unhandled` | 選用 | 本課的規則 | 每個狀態對每個事件都有轉移，或明白列為忽略，不能兩者都有 |

另外沿用 `model.ends`；活動圖還有 `model.duplicate-edge`，狀態圖還有 `model.duplicate`。狀態圖的兩個狀態之間可以有好幾條轉移，重複的由 `state.nondeterministic` 說出來。

**執行**（§5.6.3）：從起始點指到的狀態開始，一次一個事件，守衛只看這個事件來的時候哪些成立。結果有六種：換狀態、被忽略（`ignores`）、沒有轉移在等、有轉移但守衛不成立、已經在結束狀態、好幾條都可以走。除了前兩種都是「被拒絕」；最後一種 UML 也沒有規定走哪一條，所以既不算接受，也不算題目要求的拒絕。「被拒絕」是本站的說法，播放器下方寫明 UML 會直接略過。

### 24.5 斷言、fromReference 與驗證器

- **`run`** 失敗時用學習者自己的圖說：停在哪個狀態、第幾個事件在哪個狀態被拒絕與原因。`hidden` 的序列只說有一組沒有公開的序列不符合；它的名稱（`label`）仍然看得到，作者不要把答案寫在裡面。
- **`edge`** 先比對種類、方向與事件，再比對守衛與動作，說是還沒有寫、不需要寫、還是寫錯（會說出學習者寫的是什麼，不說正確的是什麼）。
- **`fromReference`** 多比對每條轉移的守衛與動作（參考圖沒有寫的也要沒有寫），同一對狀態、同一個事件的轉移以守衛分開。**不比對 `ignores`**：要求列出忽略的事件時，用 `rules: ['state.unhandled']`。
- **驗證器**：事件要在 `labels`、守衛要在 `guards`、動作要在 `actions` 裡；`ignores` 的狀態與事件都要存在；起始圖、參考圖、替代答案與錯誤示範要宣告同樣的 `events`；`run` 要剛好有 `ends` 或 `refuses` 其中一個；只有狀態圖有這些欄位。

### 24.6 排版、繪製與編輯器

- **排版**：沿用 MD2 的分層排版。回到自己的轉移畫成方框上方的一個環，同一個狀態的好幾條共用一個環、文字疊在上面，方框的欄寬與上方的空間跟著變大。60 張亂數的狀態機（含往回與回到自己的轉移）確認方框不重疊、文字都在畫面裡。（SA-3a 之後，狀態圖每條轉移的文字都有自己的位置，§25.2。）
- **狀態表**：狀態圖的文字版最後是引擎產生的表格（列是狀態、欄是事件），範例與學習者自己的圖都有。
- **編輯器**：轉移多了守衛與動作兩個選單（練習有 `guards`、`actions` 才出現）；練習要求 `state.unhandled` 時，每個狀態那一列有「忽略的事件」核取方塊。兩個狀態之間有好幾條轉移時，控制項的名稱加上「第 n 條」。
- **逐一送出事件**：勾選現在成立的守衛，按事件的按鈕；每一步宣告做了什麼、現在在哪個狀態，可以收回上一個事件或重新開始。編輯器裡的序列會在學習者改圖之後重新執行，看得到同樣的事件現在走到哪裡。範例寫 `play: true` 時才有，和編輯器在同一個延後載入的 chunk。

### 24.7 給 SA10（與之後用到這兩種圖的課）作者的已知限制

- 守衛只是文字：網站不知道「金額正確」與「金額不足」會不會同時成立，`state.nondeterministic` 只看有沒有寫、是不是同一個。
- 狀態裡不能寫持續的工作，所以沒有「做完自動離開」的轉移；課文要說明本課的狀態只是等待事件。
- `run` 的結果只有停在哪裡與哪個事件被拒絕，不檢查執行了哪些動作；要檢查動作用 `edge` 的 `action`。
- 一張圖的事件最多 8 個（起始、參考與學習者畫到的都算）；放一兩個用不到的事件、守衛或動作當干擾時，`state.unhandled` 只看圖上認得的事件（`events` 與轉移寫到的），選了干擾的事件就會多出一欄要交代。
- SA10 的 †（把狀態機寫成 `switch` 或狀態表）沿用 §21.7 的 program-code 配對；程式的測資可以用和 `run` 相同的事件序列。
- 活動圖的守衛寫在方括號裡，編輯器的選單裡不寫方括號；「其餘情況」的守衛是 `else`。
- 狀態圖的練習在手機上很長：5 個狀態、6 個事件、8 條轉移又要求 `state.unhandled` 的練習，做完時在 375 px 約有 8,600 px 高。練習盡量用 3–4 個狀態，轉移用不到的 `guards` 或 `actions` 就不要給。
- 手機上圖可以左右捲動，文字版與狀態表在下面；課文不要只靠「左邊」「上面」指出元素。
- SA10 發布時要擴充 `e2e/model-diagram.spec.ts`（它還不會選守衛與動作、勾忽略的事件、送出事件），並在 `src/content/world/activities.ts` 的 `uml-designer` 文字替代說明加上活動圖與狀態圖。

### 24.8 與設計不同的地方與理由

- **`state.initial` 拆成標準與本課兩條**：「最多一個、只有一條轉移、不寫事件」是 UML 的規定；「一定要有」是本站的，併進 `state.unreachable`。
- **`state.final-out` 沒有另外寫**：結束狀態沒有流出已由 `model.ends` 擋下，編輯器也不提供。
- **沒有 `state.event-operation`**（事件對應到類別的操作）：SA10 的大綱不需要；以後要做時照 §22.4 的跨圖規則加上。
- **`act.degree` 拆成 `act.node-degree`（標準）與 `act.degree`（本課）**：§5.6.1 的一條規則裡混了兩種，拆開才能依 §14.1a 第 3 項標明。
- **多了 `state.event` 與 `state.dead-end`**：前者讓每一步都有事件可送；後者 SA10 的大綱要求找出離不開的狀態。
- **播放器用事件的按鈕，不用共用的 `Stepper`**（§5.5 原本寫按步）：`Stepper` 走固定的步驟，狀態機的重點是讀者自己決定下一個事件。
- **`events` 與 `ignores` 是圖的欄位**：忽略哪些事件是學習者的設計，要能復原、檢查並出現在文字版。

### 24.9 驗證紀錄

（在 Git 工作目錄之外的隔離副本上；基準是 SA-2c 的 `fee3242`。沒有新增或升級套件。）

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/model-state.test.ts` 37 項、`tests/model-activity.test.ts` 17 項、`tests/model-state-dom.test.tsx` 20 項（含只用編輯器的控制項把兩張參考圖做出來並通過檢查） |
| 改壞程式 | 逐一改壞 25 個地方，新測試（或既有的 `model-flow`）都會失敗 |
| BPMN 不變 | 4,000 張亂數的 BPMN 圖，規則的結果、訊息與文字版和 main 逐字相同；沒有元素連到自己的 1,108 張，排版也相同 |
| 完整 Vitest（JDK 在 PATH，6 個 worker） | 224 個檔案：6,834 項通過、14 項跳過（既有）、0 項失敗 |
| `tsc --noEmit`、ESLint（整個副本） | 0 個錯誤；12 個既有的警告 |
| `next build`（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`） | 通過，384 個 HTML |
| 預先產生的 HTML | 384 頁看得見的內容全部相同；378 頁正規化之後逐位元組相同，另外 6 頁（用到模型編輯器的 SA06–SA09、MIS04、MIS08）只差在 `<head>` 多一個編輯器樣式檔的連結，和 §21.10 同樣是打包時重新分檔，CSS 的規則沒有增減 |
| 初始 JavaScript | 每一頁的位元組數都和基準相同 |
| E2E（桌機＋手機 Chromium，2 個 worker） | 295 項通過、9 項跳過（既有的條件跳過）、0 項失敗（`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`、`island-interactions`、`navigation`） |

編輯器與 model 引擎的 chunk 從 148,272／46,334 變成 175,670／53,800 位元組（原始／gzip），仍只在有模型練習的頁面、水合之後才下載。

**瀏覽器預覽**（Chromium；只在隔離副本裡暫時把 `tests/support/state-fixture.ts` 的兩張圖與兩個練習放進 SA09，沒有提交）：桌機 1440 與 375 px 都沒有水平溢出、沒有 console 錯誤，圖上的文字都在圖裡而且互不重疊；只用編輯器的控制項從起始圖做到狀態圖的參考答案，「檢查」全部通過；「逐一送出事件」照守衛換狀態；選單 16 px 以上、控制項與核取方塊的標籤 44 px 高。看圖時發現送出的事件沒有編號（網站的樣式重設把編號藏起來），已修正。

**沒有驗證的**：還沒有已發布的課使用這兩種圖，所以 E2E 沒有涵蓋它們。沒有 Firefox、WebKit、螢幕閱讀器或真機。

## 25. SA-3a 實作紀錄（SA10、SA11）

> 2026-12-11，批次 96。兩堂課，沒有新的能力、活動或引擎階段。課程內容的細節在 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)。

### 25.1 做了什麼

- **SA10 UML 活動圖與狀態圖**（`model-diagram` ＋ `program-code`，75 分）：第一堂用到 MD5 的課。† 是把狀態圖寫成 `switch` 與狀態表，再寫一個程式檢查狀態表；程式練習的測資就是一串事件，和 `run` 的想法相同。
- **SA11 物件導向設計原則**（`model-diagram` ＋ `program-code`，75 分）：§20.3 把它列為程式課，類別圖是 †。`SA_SHAPES` 因此加上一列（MD1、MD3），沒有照「沒有 † 的形狀」先發布。程式練習是重構：起始程式碼已經通過所有的測資，課文與題目都明說通過測資不代表設計變好。
- 兩堂都有一段說明 UML 的規定與本課的規則（§14.1a 第 3 項）。SA11 另外說明：設計原則是判斷的依據，既不是 UML 的規定也不是檢查得出來的規則，所以練習的需求只檢查「操作放在哪個類別」「線連到哪裡」這種看得出來的事。
- 單元「使用案例與建模」改為 SA06–SA10，新的單元「設計原則」是 SA11；`uml-designer` 的文字替代說明加上活動圖與狀態圖（§24.7 的待辦）。

### 25.2 寫課時發現、一起修正的兩處

- **狀態圖的轉移文字會疊在一起**（`src/lib/model/flow-layout.ts`）：同一對狀態之間、或走向同一個結束狀態的轉移一多，文字就找不到空位，「逾期未取」被另一條的「取消預約」蓋住，另一些文字被別的線穿過。現在狀態圖的每兩欄之間多一欄專門放文字，每條轉移在那裡有自己的一列，文字一定寫在自己的線上方。新測試用 62 張狀態機（60 張亂數）確認任何文字都不碰到別的文字、狀態與線；修正之前它會失敗。只有狀態圖改變（`labelColumns`）：BPMN、DFD 與活動圖各 2,000 張亂數的圖，排版和修正之前完全相同。形狀的大小另外放到 `flow-shapes.ts`（檔案長度）。

- **活動圖的「每個元素只畫一次」標錯了範圍**：共通規則 `model.duplicate` 標的是「UML 的規定」，狀態圖確實如此（同名的狀態就是同一個狀態），但 UML 允許一張活動圖有兩個同名的動作。活動圖改用自己的 `act.duplicate`（本課的規則）。會擋下的圖完全相同，只有標籤與訊息不同；在 SA10 之前沒有課用活動圖，所以已發布的課沒有任何改變。

### 25.3 測試

- 所有列舉課程的測試都加上 SA10、SA11，沒有放寬：`curriculum`（程式課多了兩堂）、`sa-capability`、`model-capability`、`region-overview`、`world-paths`、`island-registry`、`route-contract` 快照（正好多兩個路由），以及 E2E 的 `case-analysis`、`curriculum`、`model-diagram`。
- `e2e/model-diagram.spec.ts` 的鍵盤建圖學會了 §24.7 列出的事：選守衛與動作、勾選與取消忽略的事件、刪除兩端相同的其中一條轉移。新的一項：狀態圖只用鍵盤逐一送出事件，畫面上的狀態和引擎算出的相同；練習少勾一個忽略的事件就不通過。文字重疊的檢查擴大到活動圖與狀態圖（分叉與匯合的名稱本來就寫在粗線下面，不算超出方框）。

### 25.4 驗證紀錄

完整的數字在 [TESTING_STATUS](../handoff/TESTING_STATUS.md)〈SA-3a〉。

## 26. MD6 實作紀錄

> 2026-12-12，`sa/md6-engine`，接在 §25（vince115/logic-island#187，main `ab60ab0`）之後。範圍：§5.2、§5.6.1、§5.6.3、§5.6.4、§7 的 MD6（架構圖、C4、影響）。§14.1a 第 2、3 項同前：結構化編輯器，每條規則標明是記法本身的規定還是本課的規則。這一節只有引擎；用到它的課在 §27。

### 26.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/profiles-component.ts`（新） | `COMPONENT_PROFILE`：架構圖的 11 種元素、2 種群組、7 種關係 |
| `src/lib/model/component.ts`（新） | `comp.*` 與五種風格的 `style.*` 規則（26.4） |
| `src/lib/model/c4.ts`（新） | C4 的兩種圖：`c4.*` 規則、容器圖與脈絡圖的差異、文字版的第一行 |
| `src/lib/model/impact.ts`（新） | 改動一個元素會影響誰（26.5），類別圖與架構圖都可以 |
| `src/lib/model/component-layout.ts`、`flow-straight.ts`（新） | 層的橫條與邊界；把同一欄的文字對齊，線才不會斜著穿過別的文字 |
| `src/lib/model/validate-component.ts`（新） | 驗證器的檢查（26.6） |
| `src/lib/model/types.ts`、`profiles.ts`、`rules.ts`、`assert.ts`、`check.ts`、`text.ts`、`validate.ts`、`build.ts`、`flow-layout.ts`、`flow-shapes.ts` | 記法 `component` 與新的欄位（26.3）；寫課用的 `architecture` |
| `src/components/curriculum/model-component-view.tsx`、`model-editor-component.tsx`（新）與既有的編輯器檔案 | 各種元素的形狀、符號說明、「改動會影響誰」；層的上移下移；依詞庫只提供用得到的種類與關係 |
| `src/content/curriculum/lessons.ts`、`src/content/world/activities.ts` | `MODEL_STAGES_BUILT` 加上 MD6、`SA_SHAPES.SA12`；`uml-designer` 的文字替代說明加上架構圖 |
| 測試 | 新增 `tests/model-component.test.ts`（54 項）、`tests/model-component-dom.test.tsx`（19 項）、`tests/support/component-fixture.ts` |

### 26.2 登錄

- `MODEL_STAGES_BUILT = ['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6']`；`SA_SHAPES.SA12 = { blueprint: 'architecture-diagram', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'MD6', 'CA1'] }`。需要 MD7 的列拋出「the model-diagram stage MD7 is not built yet」。
- **沒有新的能力或活動。** 藍圖的 `architecture-diagram` 已經是 devops-explorer 的活動（伺服器、雲端等島的課以按鈕畫部署架構），不能改成另一種東西，所以 SA12、SA15 的活動用 `uml-designer`；`architecture-diagram` 只留在 `blueprint` 一欄。
- **改到的既有測試**（同樣嚴格）：`model-capability`、`sa-capability`、`mis-capability` 的階段清單多了 MD6，「還沒建」的例子由 MD6 改成 MD7；`model-flow` 兩則驗證訊息的文字（現在架構圖也可以是脈絡圖、可以打開上一層）。

### 26.3 資料形狀（新增的部分）

```ts
MODEL_NOTATIONS = […, 'component'];
interface ModelDiagram {
  …;
  view?: 'context' | 'container';                   // C4 的脈絡圖或容器圖；DFD 照舊只有 'context'
  refines?: { diagram: string; node: string };      // 容器圖打開脈絡圖的哪一個系統（和 DFD 的分解同一欄）
}
interface ModelDiagramExample { …; impact?: string[] }   // 範例下方列出這些元素改動時會影響誰，最多 6 個
type ModelAssertion = …
  | { check: 'impact'; of: string; is?: readonly string[]; spares?: readonly string[] }
    // 改動 of 恰好影響 is，或至少不影響 spares
```

寫課用 `architecture({ layers, boundary, nodes: [['component', '借閱管理', '業務層']], links: [['call', '借閱管理', '借閱存取']], view, refines })`。層由上到下照 `layers` 的順序。

### 26.4 子集與規則

**元素**：元件、服務、模型、畫面、控制器、資料庫、佇列、人物、系統、外部系統、容器。**群組**：層（最多 6 層，有上下順序）、系統邊界（最多 1 個）。**關係**：使用、呼叫、讀取、寫入、發布、訂閱、管線，一律從主動的一方指出去，說明可寫可不寫。不含：埠與提供、需要的介面、部署圖、C4 的元件圖與程式碼圖。

| 規則 | 一律／選用 | 範圍 | 條件 |
|---|---|---|---|
| `c4.context` | 一律（脈絡圖） | **C4 的規定** | 恰好一個系統，周圍只有人物與外部系統，沒有層與邊界 |
| `comp.ends` | 一律 | 本課的規則 | 每種關係連接固定的種類；資料庫與佇列不主動連出去，只被讀寫、發布與訂閱 |
| `comp.duplicate` | 一律 | 本課的規則 | 每個元素的名稱都不同（UML 與 C4 都允許同名） |
| `model.duplicate-edge` | 一律 | 本課的規則 | 同一對元素之間同一種關係只畫一條；發布與訂閱以事件名稱區分 |
| `c4.container` | 一律（容器圖） | 本課的規則 | 容器在系統邊界裡，人物與外部系統在外面，系統要打開來畫 |
| `c4.refine` | 一律（容器圖） | 本課的規則 | 與系統往來的對象與方向都和脈絡圖相同 |
| `style.layered` | 選用 | 本課的規則 | 每個元件都在一層裡，只連到同一層或更下面的層 |
| `style.layered-strict` | 選用 | 本課的規則 | 不跳過中間的層 |
| `style.mvc` | 選用 | 本課的規則 | 模型不連到畫面與控制器 |
| `style.pipeline` | 選用 | 本課的規則 | 過濾器用管線接成一條，不分岔、不斷開、不成環 |
| `style.events-via-queue` | 選用 | 本課的規則 | 服務之間只經由佇列傳事件 |
| `style.own-database` | 選用 | 本課的規則 | 每個資料庫只由一個對象讀寫 |

幾乎全部是本課的規則：UML 的元件圖只有相依與介面，C4 只要求每條關係寫說明，沒有一個標準規定架構風格。每條的 `note` 都說明記法本身允許什麼、真實的系統可能怎麼做。

### 26.5 影響（`impact`）

改動一個元素，會影響直接或間接依賴它的每一個元素：

- **類別圖**：繼承、實作、相依、單向關聯、聚合與組合，起點依賴終點；沒有方向的關聯兩邊互相依賴。
- **架構圖**：使用、呼叫、讀取、寫入，起點依賴終點；過濾器依賴管線上的前一個；發布與訂閱的都依賴佇列；**訂閱的依賴發布同一個事件的那一方，反過來不會**（發布的不知道誰在聽）。

範例寫 `impact` 時，圖的下方列出引擎算的結果；畫面說明這是「圖上看得出來可能受影響」，不是一定會壞。練習的 `impact` 斷言失敗時，用學習者自己的圖說出多影響了誰、少影響了誰。

### 26.6 斷言、fromReference 與驗證器

- **`fromReference`** 沿用共通的做法：種類、所在的層或邊界、方向與說明。層的上下順序由 `style.layered` 與 `path` 檢查，不另外比對。
- **驗證器**：`view` 與 `refines` 只給對的記法；容器圖打開的必須是一張脈絡圖裡的系統；`impact` 只能用在類別圖與架構圖，名稱要在圖上（範例）或詞庫裡（練習）；`at`（格子）不能用在架構圖。

### 26.7 排版、繪製與編輯器

- **排版**：沿用 MD2 由左到右的分層排版。有層時，每一層是一條橫條，由上到下照 `groups` 的順序；沒有層的元素在橫條外面；有層或邊界時，人物自己一條、排在最上面。訂閱的線從佇列那一邊開始排，所以佇列會在發布與訂閱的雙方之間。線上的文字各有自己的一列，而且同一欄對齊。
- **形狀**：資料庫是圓柱、佇列是兩側有直線的方框、人物的方框上方有圓頭，其餘是方框；每個元素的種類都用方括號寫在名稱下面（同 C4），不靠形狀或顏色分辨。
- **編輯器**：種類的選單只列出詞庫用得到的種類，關係的選單只列出這些種類之間連得起來的關係；層可以上移、下移。容器圖的練習把脈絡圖固定在旁邊。
- 其餘記法的排版不變：BPMN、DFD 與活動圖各一組亂數的圖，排版的雜湊和 MD6 之前相同。
- **減少動態效果**（2026-12-12，SA09 的調查）：`globals.css` 在減少動態效果時給每個元素一個 0.01 ms、所有屬性的轉場；SVG 方框的位置與大小是 CSS 屬性、文字的位置不是，所以改圖之後方框會晚文字一個畫面才更新。圖現在不做轉場（`db-activities.module.css`，所有 `.erSvg` 的圖），改圖之後同一刻量到的方框就是新的；`e2e/model-diagram.spec.ts` 有一項測試在同一個工作裡新增成員並逐一比對方框。

### 26.8 給作者的已知限制

- 圖是由左到右排的，沒有層時讀者看不出「上面」「下面」；課文不要只靠位置指出元素。
- 一張圖超過 10 個元素、又有很多線回頭時，線會交叉；先減少元素，或拆成兩張。
- 有些課需要的練習做不到：學習者不能在圖上圈選「哪些會被影響」（只有引擎算的結果與斷言），也不能比較兩張自己畫的圖。
- 風格的規則只看圖上畫了什麼：它看不出一個服務是不是真的獨立部署、一個事件是不是真的不等回應。
- `c4.refine` 只比對往來的對象與方向，不比對線上的說明。

### 26.9 與設計不同的地方與理由

- **多了模型、畫面、控制器三種元素與「使用」這種關係**：§5.2 只列元件、服務等；MVC 的規則要知道誰是模型，C4 的人物不會「呼叫」系統。
- **C4 的一致性另外寫成 `c4.refine`**：§5.6.4 原本打算重用 DFD 的平衡，但 C4 沒有要求兩張圖的線逐條對應，所以只比對象與方向。
- **沒有 `refines` 斷言**：容器圖是不是對應到脈絡圖，由一律檢查的規則決定，不必每個練習再寫一次。
- **沒有「查詢」練習**（圈出會受影響的元素）：改由範例的 `impact` 與建圖練習的 `impact` 斷言達成；以後有課需要時再加。
- **用由左到右的分層排版，不用格子**（§5.4 原本是格子）：架構圖的線多又長，格子排版在 375 px 上線會疊在方框上。因此 `at` 不能用在架構圖。

### 26.10 驗證紀錄

完整的數字在 [TESTING_STATUS](../handoff/TESTING_STATUS.md)〈ENG-MD6 ＋ SA-4〉。

## 27. SA-4 實作紀錄（SA12–SA16）

> 2026-12-12，批次 99。五堂課，沒有新的能力、活動或引擎階段（MD6 在同一條分支，§26）。課程內容的細節在 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)。

### 27.1 做了什麼

| 課 | `SA_SHAPES`（能力；階段） | 說明 |
|---|---|---|
| SA12 軟體架構風格（65 分） | `model-diagram`、`case-analysis`；MD1、MD6、CA1 | 第一堂用到 MD6 的課：五種風格各一張範例圖，影響由引擎算 |
| SA13 設計模式概覽（80 分） | `model-diagram`、`program-code`；MD1、MD3、MD6 | 四個模式，類別圖與四種語言的程式並列；用 `impact` 看換掉一個類別會影響誰 |
| SA14 使用者介面與體驗設計（65 分） | `case-analysis`、`model-diagram`；CA1、CA2、CA4、MD1、MD2、MD5 | 嚴重度用決策表查（CA2）、對比由引擎算（CA4）、使用者流程用活動圖（MD5） |
| SA15 設計文件與設計審查（65 分） | `model-diagram`、`case-analysis`；MD1、MD6、CA1 | C4 的脈絡圖與容器圖、ADR、審查清單、追溯矩陣 |
| SA16 測試策略（75 分） | `case-analysis`、`program-code`；CA1、CA2 | 程式練習是「寫出抓得到錯誤的測試」：七個有錯的版本都要被抓到；沒有用 CA5 |

- SA13、SA16 的 † 從一開始就寫進列裡（同 SA11），沒有先發布「沒有 † 的形狀」。
- 新的單元：「架構與設計模式」（SA12–SA13）、「介面與使用者體驗」（SA14）、「設計文件與品質」（SA15–SA16）。
- 每堂用到圖的課都有一段分開說明記法的規定與本課的規則（§14.1a 第 3 項）；SA14 另外分清楚標準（WCAG 的對比）、經驗法則（啟發式原則、五個人）與本課的規則（嚴重度的決策表）。

### 27.2 沒有做到、以後可以補的

- **SA16 的分支涵蓋率不是引擎算的**：§5.7 的 CA5 還沒有建。現在學習者在矩陣填哪個測試走過哪些分支，由規則檢查；程式範例自己記下走過的分支。CA5 建好之後可以升 1.1.0。
- **SA15 的 ADR 是分類與排序，不是自由寫**：同 SA0 §1.5，自由文字不評分。

## 28. CA6 實作紀錄

> 2026-12-12，分支 `sa/ca6-engine`（疊在 `sa/md6-engine` 上）。範圍是引擎與頁面；用到它的課在同一條分支上另外寫（§29）。

### 28.1 做了什麼

- 情境多了兩種資料：`schedule`（工作、天數、前置工作，和選用的 `changes`）與 `velocity`（每個 Sprint 完成的點數、採計幾個、剩餘點數）。
- **算的地方**：`src/lib/case/schedule.ts`（要徑法，全部是整數）與 `src/lib/case/velocity.ts`（速度，精確的有理數）。做法和 CA10 的供應鏈一樣：伺服器算好，變成情境裡的**虛擬表格**，既有的 `cell`、`select`、`rank`、`sum` 等查詢就可以問，所以沒有新的題型、沒有新的查詢，練習板不用改。
- **頁面**：`case-schedule.tsx`（工作清單、其他情況、規則）、`gantt.tsx`（甘特圖，伺服器與探索器共用）、`schedule-explorer.tsx`（改天數的探索器，只在 `worked` 的範例，延後載入）。
- `CASE_STAGES_BUILT` 加上 CA6。沒有改任何 CSS 檔、沒有新的套件。

### 28.2 資料形狀

```ts
schedule?: {
  tasks: { id: string; name: string; days: number; after: string[] }[];   // 2–30 個；代號是大寫字母，或再加一個數字；1–90 天
  changes?: { label: string; days: Record<string, number> }[];            // 「如果 C 多 3 天」：改哪些工作的天數，最多 6 種
  worked?: boolean;                                                       // 範例：列出算出的表、甘特圖與探索器
};
velocity?: { sprints: number[]; last: number; remaining: number; worked?: boolean };
```

| 虛擬表格 | 欄 | 列 |
|---|---|---|
| `schedule:tasks` | 代號、工作、天數、前置工作、最早開始、最早完成、最晚開始、最晚完成、總浮時 | 每個工作一列 |
| `schedule:summary` | 情況、總工期、多幾天、要徑的條數、要徑 | 「原計畫」一列，`changes` 每種一列 |
| `velocity:summary` | 採計的 Sprint 數、點數合計、速度、剩餘點數、還要幾個 Sprint、最快幾個 Sprint、最慢幾個 Sprint | 一列 |

「要徑上有哪些工作」用 `select`（`schedule:tasks` 的代號，總浮時 == 0），任何順序都可以。

### 28.3 規則

和 §6.4 相同，頁面上每個時程的下方都有（摺疊）：從第 0 天開始、只有「完成才開始」、沒有延遲。要徑是從第 0 天到結束、**有前置關係**而且日子相接、浮時都是 0 的一串工作；只是日子剛好相接、沒有前置關係的不算。可以有不只一條，最多 4 條（驗證器）。

速度是最近幾個 Sprint 的平均（顯示一位小數），還要幾個 Sprint 以**沒有四捨五入**的平均計算；先四捨五入再算會得到不同答案的數字，驗證器拒絕，所以學習者用哪一種算法都一樣。

### 28.4 驗證器

工作的代號與名稱不重複、天數的範圍、前置工作存在而且沒有循環、`changes` 真的有改、要徑不超過 4 條；`velocity` 的範圍與上面的四捨五入。作者寫的表格不可以用 `schedule:`、`velocity:` 開頭；圖表不能畫這些表格；`worked` 的範例已經列出答案，練習不可以問。

### 28.5 載入

初始 JavaScript 不能變大，所以探索器沒有自己的載入器：供應鏈探索器的載入器（原本的 `supply-lazy.tsx`）併入 `case-lazy.tsx`，兩種探索器共用（另外放一個檔案，每一堂課都會多幾十個位元組），載入中與載入失敗的文字由「逐週探索器…」改成「探索器…」（MIS10 只在載入的瞬間看得到）。代價是 MIS10 延後載入的檔案會多帶時程探索器。

### 28.6 和設計（§6）不同的地方

- 沒有 `schedule` 與 `coverage` 查詢：虛擬表格加既有的查詢就夠了。
- 多了 `changes`：「這個工作多三天，專案會晚幾天」是要徑與浮時最重要的問題，設計時沒有列。
- 速度多了最快與最慢兩欄：估算要給範圍，不是一個數字。
- 風險矩陣的門檻查表沒有另外寫函式：CA7 的 `bin` 與 `rule` 衍生欄已經做得到。

### 28.7 測試

`tests/case-schedule.test.ts` 17 項、`tests/case-schedule-dom.test.tsx` 9 項。手算的例子（一條要徑、兩條要徑、浮時用完、提前），另外用一份獨立的寫法（列出每一條路徑）核對 120 個亂數的網路。故意改壞 22 處，21 處被測試抓到；沒抓到的一處拿掉的是提早停止的條件，不影響結果。

## 29. SA-5 與 SA-6 實作紀錄（SA17–SA20）

> 2026-12-12，分支 `sa/ca6-engine`。四堂課，沒有新的能力或活動；引擎階段只有 CA6（§28）。寫完之後，系統分析與設計島 20 堂全部完成。

### 29.1 做了什麼

| 課 | `SA_SHAPES`（能力；階段） | 說明 |
|---|---|---|
| SA17 專案規劃、估算與風險管理（65 分） | `case-analysis`；CA1、CA6、CA7 | 第一堂用到 CA6 的課：範例的甘特圖可以改天數，練習自己算；風險曝險用 CA7 的衍生欄 |
| SA18 系統建置、版本管理與上線轉換（65 分） | `case-analysis`；CA1、CA2、CA7 | 回復方案是決策表；部署的細節交叉參照 CICD09、CICD10（§14.1a 第 4 項），不用 D2 |
| SA19 軟體維護與演進（75 分） | `case-analysis`、`program-code`；CA1、CA7 | 「先記下舊程式現在怎麼做，再重構，再加新規則」，程式以四種語言執行 |
| SA20 綜合專題（90 分） | `model-diagram`、`case-analysis`、`visualization`；MD1、MD3–MD6、CA1 | `challenge-stages`（同 IXD14）。四張圖由學習者畫，其中兩張旁邊固定了要一致的圖 |

- 新的單元：「專案、上線與維護」（SA17–SA19）、「綜合專題」（SA20）。

### 29.2 和設計不同的地方

- **SA19 沒有用 MD6**：§5 把 MD6 列為 SA19 的 †（相依圖上的影響）。寫的時候改成「誰用到誰」的相依表加矩陣練習，因為一題要比較三個改動，矩陣一次看得到差別；SA13、SA15 已經練習過 `impact`。
- **SA20 沒有請學習者畫類別圖**：類別圖是固定圖，循序圖、狀態圖與它一致才是這一課要練的事。類別圖本身在 SA08、SA11、SA13 練過三次。
- **SA20 沒有用 CA2**：需求與測試以分類和矩陣練習就夠了。

### 29.3 沒有做到、以後可以補的

- 五個關卡各自獨立檢查，**系統不會拿學習者第三關畫的圖去對第四關**：跨圖的一致性靠固定圖檢查，不是靠學習者自己的上一張圖（練習本來就不保存）。
- SA20 的 ADR 與簡報不評分（同 §1.5）。

## 30. MD7 實作紀錄

> 2026-12-12，分支 `ux/md7-sitemap`（由 SA 線的 `sa/md7-sitemap` 搬來，交給 UX 線之後依審閱結果改了編輯器、深度規則與驗證器，見 30.5、30.7）。範圍是 [UX0](UX0_UX_RESEARCH_CAPABILITY.md) §4 D3：UX 研究島 UX10（資訊架構）與 UX15 要用的網站地圖。**只有引擎，0 堂課**：UX10 還要等 UX-2（編號連續），由 UX 工作線寫。

### 30.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/model/profiles-sitemap.ts`（新） | `SITEMAP_PROFILE`：一種元素（頁面）、一種關係（上下層） |
| `src/lib/model/sitemap.ts`（新） | `ia.*` 規則、頁面在第幾層（`siteLevels`）、文字版 |
| `src/lib/model/sitemap-layout.ts`（新） | 樹的排版（30.4） |
| `src/lib/model/sitemap-edit.ts`（新） | 編輯器的動作：放到另一頁底下、可以放的位置、刪除一頁（30.7） |
| `src/lib/model/validate-sitemap.ts`（新） | 練習的起始圖與答案必須是編輯器畫得出來的圖（30.7） |
| `src/components/curriculum/model-editor-sitemap.tsx`（新） | 「上一層」選單（30.7） |
| `types.ts`、`profiles.ts`、`rules.ts`、`assert.ts`、`text.ts`、`validate.ts`、`build.ts` | 記法 `sitemap`、`depth` 斷言、寫課用的 `sitemap` |
| `model-diagram.tsx`、`model-flow-view.tsx`、`model-lesson.tsx`、`model-editor.tsx` | 符號說明、畫圖、檢查的說明與編輯器的操作說明；編輯器以「上一層」選單取代關係清單 |
| `src/content/world/activities.ts` | `process-model` 的文字替代說明提到網站地圖 |
| `src/content/curriculum/lessons.ts` | `MODEL_STAGES_BUILT` 加上 MD7 |
| 測試 | 新增 `tests/model-sitemap.test.ts`（33 項）、`tests/model-sitemap-dom.test.tsx`（14 項） |

沒有新的能力或活動：UX10 的活動是既有的 `process-model`。`SITEMAP_PROFILE` 的名稱是「網站地圖」，記法自己的規定叫「樹狀結構的規定」。

### 30.2 資料形狀（新增的部分）

```ts
MODEL_NOTATIONS = […, 'sitemap'];
type ModelAssertion = …
  | { check: 'depth'; name: string; is?: number; max?: number }   // 某一頁在第幾層，或最多第幾層（二擇一）
```

寫課用巢狀的陣列，每個陣列的第一項是上層頁面；`links` 加上不是樹的關係，給刻意的錯誤用：

```ts
sitemap({ pages: ['首頁', ['借閱', '查詢館藏', '續借'], ['活動', '講座'], '關於本館'] })
```

### 30.3 規則

| 規則 | 一律／選用 | 範圍 | 條件 |
|---|---|---|---|
| `ia.root` | 一律 | **樹狀結構的規定** | 只有一頁在最上層 |
| `ia.cycle` | 一律 | **樹狀結構的規定** | 上下層不繞成一圈 |
| `ia.parent` | 一律 | 本課的規則 | 每一頁最多一個上層頁面 |
| `ia.duplicate` | 一律 | 本課的規則 | 每一頁的標籤都不同 |
| `ia.depth` | 選用 | 本課的規則 | 最上層算第 1 層，最多 3 層 |
| `model.ends`、`model.duplicate-edge` | 一律 | 同其他記法 | — |

網站地圖沒有標準，所以只有樹本身的性質標成「規定」，其他都是本課的規則，每條的 `note` 都說真實的網站可以怎麼做（§14.1a 第 3 項）。「走得到」不另外成為一條規則：走不到的頁面不是在最上層（`ia.root`）就是在圈裡（`ia.cycle`）。

### 30.4 排版與文字版

- **每一層一欄，由左到右**；每個沒有下層的頁面自己一列，上層頁面對齊它底下各頁的正中間。
- **還沒有上一層的頁面**（畫到一半）各自成為一棵樹，用同一種排版。編輯器畫不出來的圖（繞成一圈、一頁在兩頁底下：只會是課程刻意的錯誤）改用既有的分層排版。
- **文字版逐層列出**：「第 2 層：『首頁』的下一層有『借閱』、『活動』」。不是樹的部分（在圈裡的頁面、第二條上下層關係）另外列出，一項都不漏。

### 30.5 與設計不同的地方與理由

- **有自己的排版**：UX0 §4 D3 打算沿用 MD2 的分層排版。2026-12-12 以亂數的圖重新量（原本的紀錄只寫「300 張有 20 張交叉」，沒有寫層數）：

  | 圖（各 1,000 張） | 分層排版有線交叉 | 自己的排版 |
  |---|---|---|
  | 完整的樹，最多 3 層（6 組） | 0 | 0 |
  | 完整的樹，最多 5 層（6 組） | 89–494 | 0 |
  | 有 1、2、4 頁還沒有上一層，最多 3 層 | 99、106、62 | 0 |
  | 同上，最多 4、5 層 | 109–182 | 0 |

  所以理由不是完整的三層地圖（分層排版也不會交叉），而是**學習者畫到一半的圖**：有頁面還沒有上一層時，三層之內就有 6–11% 會交叉。
- **「每一頁最多一個上層」標成本課的規則**，UX0 把它列為記法的規定：真實的網站常讓一頁出現在好幾個分類底下。
- **深度是選用的規則**：沒有標準規定網站最多幾層，所以由練習以 `rules: ['ia.depth']` 打開；UX10 與 UX15 打開它。
- **沒有「同一層標籤不重複用詞」的規則**：規劃中的課都用不到，中文又沒有用空格分詞，引擎猜不出哪裡是一個詞。命名的好壞用分類練習。

### 30.6 給 UX10 作者的已知限制

- 只有一種元素與一種關係：畫不出頁面上有什麼、頁面之間的橫向連結、頁面的分組或草稿狀態。
- 練習要限制三層，記得寫 `rules: ['ia.depth']`。三層的限制寫在引擎裡（`SITE_DEPTH`），不能逐題改；要更嚴格用 `depth`。
- 有不只一種合理的畫法時，用 `checks` 寫出需求並列出 `alternatives`，不要用 `fromReference`（它只接受參考圖那一種擺法）。
- 「復原上一步」只退一步：移動兩次之後退不回最初的位置，要再選一次或重設。
- 標籤取得好不好，引擎看不出來：分類與命名用 `case-analysis` 的分類練習（CA1）。
- 一欄一層，標籤很長時圖會變寬；375 px 上在圖的框裡橫向捲動。
- `e2e/model-diagram.spec.ts` 還沒有網站地圖的步驟（沒有課可以測），寫 UX10 時一起加：新增時選「上一層」，不新增關係。

### 30.7 編輯器：「上一層」

- **每一頁一個「上一層」選單，取代關係清單**：十二頁的地圖原本要另外列出十一條關係，移動一頁要先刪除再新增。現在新增頁面時一次選好上一層；改選別的上一層，這一頁連同它底下的頁面一起移動，排在新位置的最後。
- **選單不列出這一頁自己與它底下的頁面**，所以畫不出圈，也畫不出兩個上一層。`ia.cycle`、`ia.parent` 因此只會出現在課程刻意的錯誤裡；`ia.root` 仍然會遇到（還有頁面沒有上一層）。
- **刪除一頁**：它下一層的頁面留在圖上，變成沒有上一層，並說出是哪幾頁。
- 每個動作都以 aria-live 說出結果，焦點留在同一個選單（新增後到新的一頁，刪除後到下一列）。
- **驗證器**：起始圖、參考圖與 `alternatives` 不能有圈或兩個上一層（學習者畫不出來，就無法從那裡開始或做到那裡）。沒有上一層的頁面可以出現在起始圖：整理一張散亂的地圖本身就是一種練習。
- 其他八種記法的編輯器沒有改變。
