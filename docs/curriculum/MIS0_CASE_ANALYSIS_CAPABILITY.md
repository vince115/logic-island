# MIS-0：管理資訊系統島的教學方式（重用 `case-analysis`，設計）

> **MIS-0 已實作**（登錄與 `MIS_SHAPES` 的 MIS01–MIS03，見文末 §13「MIS-0 實作紀錄」）；**MIS-1 已發布 MIS01–MIS03**，島嶼開放（§13.6、[INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)）；**MIS-3a 已實作 CA7、CA9、CA8 並登錄 `kpi-dashboard`**（§14，2026-12-06），`MIS_SHAPES` 有 MIS06–MIS09 的列；MIS-3 已發布 MIS06–MIS09（§15）；**MIS-4a 已實作 CA10 與 SQL 資料集 `warehouse`**（§16，2026-12-09），`MIS_SHAPES` 有 MIS10–MIS14 的列；CA11 仍未進行；§9.1 的決定見 §9.1a（2026-12-06），MIS-2 據此發布 MIS04–MIS05。以下 §0–§12 是原本的設計，未改寫。
>
> 2026-12-04。**設計文件，尚未實作**：本階段只有這份文件，沒有程式、課程、套件、旗標、3D 或 `mapState` 的改動，也沒有執行任何測試。依據是任務提供的檔案副本（目前分支的純檔案複本，沒有 `node_modules`），文中的路徑都是實際讀過的檔案。目標：讓管理資訊系統島（`information-systems`，前綴 MIS，20 堂）可以撰寫、驗證、發布，盡量重用系統分析與設計島（SA）剛建好的 `case-analysis`（引擎階段 CA1–CA3，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §17），只補 MIS 真正需要、而且可以給其他島重用的最小擴充。之後的進度與下一批仍由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算。

## 0. 摘要

- **不新增課程能力**。MIS 20 堂裡 19 堂用 `case-analysis`（情境資料、分類、排序、矩陣、決策表、由資料算出的數值）；MIS11 用資料庫島已有的 `sql` 與 `er-diagram`（DB09 的組合），不和 `case-analysis` 同課。
- 逐課對應 `MIS_SHAPES`（§3）：只靠已建的 CA1–CA3 就能教的有 8 堂（MIS01–MIS05、MIS08、MIS16、MIS18）；其餘要 §5 的新階段。**編號即位置**，所以 MIS08、MIS16、MIS18 仍要等前面的課。
- 新的 `case-analysis` 階段（§5），都寫成 §17.3 資料形狀的擴充，名稱接在 SA 保留的 CA4–CA6 之後：
  - **CA7 衍生欄與彙總**：表格的衍生欄（四則、百分比、與上一列的變化、累計、分級、決策表查表）、`ratio` 查詢、依群組排名、表格的合計限制、矩陣計數規則可數多個值。
  - **CA8 圖表**：伺服器畫的長條圖與折線圖（等效表格就是情境的表格）、數值軸起點與「看起來的倍數」、兩個條件的決策表畫成格狀矩陣。登錄活動 `kpi-dashboard`。
  - **CA9 資料品質規則**：規則是資料（必填、唯一、清單、範圍、三種簡化格式、參照、跨表一致、時效），`violations` 查詢與新練習 `rules`（選出規則，抓到的資料列要和參考規則完全相同）。
  - **CA10 供應鏈週期模擬**：固定需求序列、逐週的訂貨規則、有無資訊分享；結果是引擎產生的表格，另有延後載入的逐週探索器。
  - **CA11 投資組合**：一個情境多個現金流量、衍生欄取 NPV／ROI／回收期，新練習 `portfolio`（預算內、必選、相依、互斥，價值合計要最高；符合的組合都通過）。
- 批次（§6）：MIS-0（登錄）→ MIS-1 MIS01–MIS05（不用新階段）→ MIS-2 MIS06–MIS09（CA7、CA9、CA8）→ MIS-3 MIS10–MIS14（CA10、SQL 資料集 `warehouse`）→ MIS-4 MIS15–MIS19（CA11）→ MIS-5 MIS20。
- **現在就能寫的：5 堂（MIS01–MIS05）**，只差 MIS-0 的登錄（沒有引擎工作）；若負責人決定 MIS04 要等畫圖能力（§9.1 第 1 項），只剩 MIS01–MIS03 三堂。MIS06 起等 CA7、CA9，其後各課再等各自的階段。
- 不新增執行期套件、沒有亂數；數字一律是 `src/lib/case/rational.ts` 的精確有理數。
- 需要產品負責人決定的在 §9.1（四項，另有兩項只需知悉）；SA0 §14.1 的四項中，MIS 只透過畫圖能力（第 2、3 項）間接受影響。

## 1. 目的與範圍

### 1.1 學完這座島要能做到

藍圖（`src/content/world/planning-data.json` 的 `plannedLessons`，`islandId: "information-systems"`）的島嶼說明是「以管理者視角學習資訊系統如何支援組織策略、業務流程與決策」，技術細節交給資料庫、系統分析與網路島。

| 領域 | 能做到的事 | 課 |
|---|---|---|
| 組織與策略 | 區分資料、資訊與知識；說出資訊系統的組成與支援的組織層級；把系統歸類；以五力、價值鏈與一般性競爭策略分析一家公司 | MIS01–MIS03 |
| 流程 | 以週期時間、等待、瓶頸比較現況與改善後的流程；判斷哪些工作適合 RPA；追蹤訂單到收款與採購到付款的單據 | MIS04、MIS08 |
| 基礎建設與投資 | 共同責任的分界；三年 TCO；商業個案的 NPV、ROI、回收期；預算內的專案組合 | MIS05、MIS17 |
| 資料 | 資料品質的維度與治理規則；星狀綱要與 OLAP 查詢；KPI 與儀表板，辨識誤導的圖 | MIS06、MIS11、MIS12 |
| 企業系統 | 轉換漏斗與行銷指標；RFM 分群、CLV 與流失率；重現長鞭效應並以資訊分享降低它 | MIS07、MIS09、MIS10 |
| 決策 | what-if 與敏感度分析、期望值比較方案、辨識決策偏誤 | MIS13 |
| 治理、風險與法規 | RACI 與治理缺口；風險矩陣、ALE 與控制措施的成本效益；個資保護原則 | MIS14–MIS16 |
| 轉型與評估 | 數位轉型的層次、利害關係人策略與路線圖；以成功模型與 TAM 分析導入個案 | MIS18、MIS19 |
| 整合 | 從策略、流程、系統藍圖、投資、風險到 KPI 一致的規劃 | MIS20 |

### 1.2 為什麼是 `case-analysis`

- 藍圖 20 堂的題型：case-study 7、analysis 5、calculation 5、diagram 1、simulation 1、sql 1（同一份 `planning-data.json`）；沒有任何一堂是程式題。MIS 的產出是**歸類、排序、權責矩陣、決策規則與由資料算出的指標**，正是 `case-analysis` 的題型（SA0 §6.3、§17.4）。
- `docs/curriculum/data/island-capabilities.json` 已宣告 MIS 需要「case-analysis (scenario data, decision tables, KPI calculations checked by value)」，狀態 `missing`。SA0 §6.6 已預告 MIS 可以直接重用的部分與要自己補的部分；本文件逐課確認，並修正其中幾項（§3.4）。
- 本站不放假的互動、新學科要有自動驗證（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §1、§3、§4）。MIS 的「理由」「策略」「報告」是自由文字，照 SA0 §1.5 的一致政策改用卡片的分類與排序練習、參考答案寫在解說，不評分自由文字。

### 1.3 其他既有能力為什麼不用（或只用在一堂）

| 既有能力 | 位置 | MIS 怎麼處理 |
|---|---|---|
| `sql` | `src/lib/sql/engine.ts`（sql.js，即 SQLite）、`src/lib/sql/datasets.ts` | **MIS11 使用**：資料倉儲與 OLAP 的切片、切塊、上捲、下鑽就是 SQL。需要新的教學資料集 `warehouse`（與隱藏的 `warehouse-b`，同 `datasets.ts` 開頭說明的 `-b` 做法）。其他課是管理視角，藍圖只有 MIS11 以 DB03 為先修 |
| `er-diagram` | `src/lib/er/model.ts`、`er-builder.tsx` | **MIS11 使用**：星狀綱要以 ER 建構表示（事實表與維度表都是實體，維度對事實一對多），同 DB09 的 `['sql', 'er-diagram']`（`src/content/curriculum/lessons.ts`） |
| `devops-explorer` 的 D3 儀表板、D6 SLA | `src/lib/devops/types.ts` 的 `DashboardExplorer`、`dashboard-chart.tsx` 的 `SeriesChart` | 不用。D3 是逐分鐘的監控序列與告警規則，MIS 的 KPI 是月、週的商業期間；而且 `validateCurriculum` 規定 devops-explorer 只能配 terminal、visualization，case-analysis 只能配 visualization（`schema.ts` 的 `DEVOPS_COMPANIONS`、`CASE_COMPANIONS`）。CA8 借用它的**做法**（自己畫 SVG、不用圖表套件、旁邊是等效表格），不匯入 devops 的模組 |
| `llm-explorer` | `src/lib/llm/lesson.ts` | 不相關（分詞、取樣、向量）；而且只能與 python-code 同課 |
| `program-code`、`python-code` | `tests/curriculum-code.test.ts` | 藍圖沒有程式題；`program-code stands alone`（`schema.ts`）不影響 MIS |
| `model-diagram`（UML、DFD、BPMN） | 未建（SA0 §5、§14.1） | MIS04、MIS08 的藍圖活動是 `process-model`。本文件讓它們先以表格與排序教（§3），BPMN 等 MD2 建好後以 1.1.0 補上（†）；這會改變學習成果的「畫」，所以列為負責人決定（§9.1 第 1 項） |
| 共用視覺化 `challenge-stages` | `visualizations.tsx`、`schema.ts` | MIS20 使用（`case-analysis` ＋ `visualization`，`validateCurriculum` 已允許，SA0 §4.2） |

### 1.4 先修與解鎖

- 島外先修只有 F01（MIS01）、DB01（MIS06）、DB03（MIS11），基礎程式島與資料庫島都是 20／20（`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` 的島嶼狀態）。島內每堂的先修編號都比自己小（§2），所以 `scripts/curriculum-queue.ts` 算出的「下一段可依序撰寫」是 MIS01–MIS20 全部 20 堂，**沒有任何一堂被未發布的先修擋住**；擋住的是能力。
- 藍圖的 `recommended`（只是建議、不封鎖，`schema.ts` 的 `recommended` 註解）中尚未發布的：SA07（MIS04）、SA18（MIS08）、SA17（MIS17）。它們是大綱課，`validateCurriculum` 以 `outlinedLessonIds` 接受（`lessons.ts`）。
- **沒有其他島以 MIS 為先修**；只有建議連結：AIF17 → MIS13、AIF19 → MIS16、OPS10 與 OPS13 → MIS12、LNX01 與 CLD01 → MIS05、CLD12 → MIS15（`planning-data.json`）。所以佇列算出 MIS 的「解鎖其他島」是 0。學習路線「企業資訊系統」（`D-enterprise-information-systems`）包含 MIS 全部 20 堂，目前 49／84、不能完整學完（進度檔的學習路線表）。
- 進度檔目前把機器學習島排在能力缺口第一（可依序 25 堂、解鎖 39 堂），MIS 的 20 堂解鎖 0 堂。本文件依任務處理 MIS，先後不在本文件範圍；但 MIS-0 把狀態改為 `prepared` 之後，佇列的「下一批」會變成 MIS01–MIS05（`curriculum-queue.ts` 先排非 `missing` 的島），和 SA-0a 的效果相同（SA0 §17.8）。

### 1.5 不在範圍

- 自由文字評分、後端評閱；拖曳；學習者自己拼儀表板的版面。
- 真實企業、產品或廠商的個案、價格、市占、版本、日期與法條編號：情境全部是**示意資料**的虛構組織（SA0 §6.2 的做法），例如一家連鎖飲料店（零售、CRM、BI、DSS）與一家中型製造商（ERP、SCM、轉型）；MIS02 依藍圖用醫院、MIS03 與 MIS07 用電商、MIS16 用一個 App。框架與模型只寫名稱（五力、價值鏈、COBIT、ITIL、ISO/IEC 27001、DeLone 與 McLean、TAM），不寫版本或年份。
- 法律意見：MIS16 只教原則層級的比較，課文標明「教學用的簡化，不是法律意見」（§8）。
- 有亂數的模擬：`docs/planning/INTERACTIVE_ACTIVITY_ARCHITECTURE.md` 對 MIS 寫的是「小型商業模擬（固定隨機種子）」；本文件更進一步，需求序列直接是課程資料，沒有亂數。
- 統計預測（迴歸、分配）、二層以上的決策樹、z 值的安全庫存公式；SQLite 沒有的 `GROUP BY ROLLUP`（MIS11 以分組層級與 `UNION ALL` 教上捲，課文說明有些 DBMS 另有這個語法，不指名產品）。

## 2. 先修依賴

```mermaid
graph LR
  F01 --> MIS01
  MIS01 --> MIS02
  MIS01 --> MIS03
  MIS01 --> MIS04
  MIS02 --> MIS05
  MIS02 --> MIS06
  DB01 --> MIS06
  MIS03 --> MIS07
  MIS04 --> MIS08
  MIS08 --> MIS09
  MIS08 --> MIS10
  MIS06 --> MIS11
  DB03 --> MIS11
  MIS11 --> MIS12 --> MIS13
  MIS03 --> MIS14
  MIS05 --> MIS14
  MIS14 --> MIS15
  MIS06 --> MIS16
  MIS14 --> MIS17 --> MIS19
  MIS03 --> MIS18
  MIS04 --> MIS18
  MIS18 --> MIS20
  MIS19 --> MIS20
  MIS13 -.-> AIF17
  MIS16 -.-> AIF19
  MIS12 -.-> OPS10
  MIS05 -.-> CLD01
  MIS15 -.-> CLD12
```

實線是先修（全部來自 `planning-data.json`），虛線是其他島的建議連結（節錄）。依編號就是拓樸順序。MIS13 在藍圖另有 `gaps: ["probability"]`（先修沒有涵蓋機率）：課文自己說明離散結果的期望值，只用整數百分比，並在正文提到已發布的 AIF13（§9.1 第 6 項）。

## 3. 逐課對應（`MIS_SHAPES`）

### 3.1 對應表

和 SA、KUB、CICD 一樣用**逐課的表格**（`lessons.ts` 新增 `misFromBlueprint` 讀它，20 列，測試逐列斷言），因為同一個藍圖活動在不同課需要不同工具（`decision-simulation` 在 MIS03 是決策表、在 MIS10 是週期模擬、在 MIS13 是期望值）。標題、目標、概念、難度與先修取自藍圖。課需要的階段沒有全部在 `CASE_STAGES_BUILT` 時，`misFromBlueprint` 拋出哪個階段還沒做好（同 `saFromBlueprint`）。粗體是第一次用到、要在那一批先建的階段。† 是之後以 `withOptional` 加上的部分。

| 課 | 藍圖活動（題型） | 課程活動 | 能力 | 重用的階段 | 新階段 | 先修（目前狀態） |
|---|---|---|---|---|---|---|
| MIS01 資訊系統與組織 | case-study-board（case-study） | `case-analysis` | case-analysis | CA1 | — | F01（已發布） |
| MIS02 資訊系統的類型 | case-study-board（analysis） | `case-analysis` | case-analysis | CA1 | — | MIS01（同批在前） |
| MIS03 資訊系統策略與競爭優勢 | decision-simulation（analysis） | `case-analysis` | case-analysis | CA1、CA2 | — | MIS01 |
| MIS04 業務流程管理與改善 | process-model（diagram） | `case-analysis` | case-analysis（＋model-diagram†） | CA1、CA2 | —（†MD2） | MIS01 |
| MIS05 IT 基礎建設與雲端服務 | cost-calculator（calculation） | `case-analysis` | case-analysis | CA1、CA2 | — | MIS02 |
| MIS06 資料治理與資料品質 | data-explorer（analysis） | `case-analysis` | case-analysis | CA1 | **CA7、CA9** | MIS02、DB01（已發布） |
| MIS07 電子商務與數位平台 | kpi-dashboard（analysis） | `kpi-dashboard` | case-analysis | CA1、CA7 | **CA8** | MIS03 |
| MIS08 企業資源規劃 ERP | process-model（case-study） | `case-analysis` | case-analysis（＋model-diagram†） | CA1、CA2 | —（†MD2） | MIS04 |
| MIS09 顧客關係管理 CRM | kpi-dashboard（calculation） | `kpi-dashboard` | case-analysis | CA1、CA2、CA7、CA8 | — | MIS08 |
| MIS10 供應鏈管理 SCM | decision-simulation（simulation） | `case-analysis` | case-analysis | CA1、CA7、CA8 | **CA10** | MIS08 |
| MIS11 資料倉儲與 OLAP | sql-playground（sql） | `sql-playground` | sql、er-diagram（＋case-analysis†，§9.1 第 2 項） | sql、er-diagram（資料庫島） | 資料集 `warehouse`（不是引擎階段） | MIS06、DB03（已發布） |
| MIS12 商業智慧 | kpi-dashboard（analysis） | `kpi-dashboard` | case-analysis | CA1、CA7、CA8 | — | MIS11 |
| MIS13 決策支援系統 | decision-simulation（calculation） | `case-analysis` | case-analysis | CA1、CA2、CA7 | — | MIS12 |
| MIS14 IT 治理 | case-study-board（case-study） | `case-analysis` | case-analysis | CA1、CA7 | — | MIS03、MIS05 |
| MIS15 資訊安全管理與風險 | decision-simulation（calculation） | `case-analysis` | case-analysis | CA1、CA2、CA7、CA8 | （CA11 可選） | MIS14 |
| MIS16 資訊倫理、隱私與法規 | case-study-board（case-study） | `case-analysis` | case-analysis | CA1、CA2 | — | MIS06 |
| MIS17 IT 專案組合與投資評估 | cost-calculator（calculation） | `case-analysis` | case-analysis | CA1、CA2、CA3、CA7 | **CA11** | MIS14 |
| MIS18 數位轉型 | case-study-board（case-study） | `case-analysis` | case-analysis | CA1、CA2（CA8 的格狀檢視可選） | — | MIS03、MIS04 |
| MIS19 資訊系統成敗個案分析 | case-study-board（case-study） | `case-analysis` | case-analysis | CA1、CA7 | — | MIS17 |
| MIS20 綜合專題 | challenge-stages（case-study） | `challenge-stages` | case-analysis、visualization | CA1–CA3、CA7–CA11 | — | MIS18、MIS19 |

示意（不是最終程式），形狀同 `SaShape`，多一個只在 `withOptional` 時檢查的 `optionalStages`：

```ts
type MisShape = { blueprint: string; activity: string; capabilities: LessonCapability[]; optional?: LessonCapability[];
  visualization: VisualizationType; stages: readonly string[]; optionalStages?: readonly string[] };
const mis = (blueprint: string, stages: string[], activity = 'case-analysis'): MisShape =>
  ({ blueprint, activity, capabilities: ['case-analysis'], visualization: 'none', stages });
export const MIS_SHAPES: Readonly<Record<string, MisShape>> = {
  MIS01: mis('case-study-board', ['CA1']),
  MIS04: { ...mis('process-model', ['CA1', 'CA2']), optional: ['model-diagram'], optionalStages: ['MD2'] },
  MIS07: mis('kpi-dashboard', ['CA1', 'CA7', 'CA8'], 'kpi-dashboard'),
  MIS11: { blueprint: 'sql-playground', activity: 'sql-playground', capabilities: ['sql', 'er-diagram'], optional: ['case-analysis'], visualization: 'none', stages: [] },
  MIS20: { blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['case-analysis', 'visualization'], visualization: 'challenge-stages',
    stages: ['CA1', 'CA2', 'CA3', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11'] },
  // …其餘 15 列同 §3.1
};
```

`optional: ['model-diagram']` 要等 MD1 把 model-diagram 加進 `CASE_COMPANIONS`（SA0 §4.2 已規劃為預設允許）；`optional: ['case-analysis']` 給 sql 課要等負責人同意配對（§9.1 第 2 項），在那之前 `withOptional` 會被 `validateCurriculum` 拒絕，和 SA 的 † 一樣。

### 3.2 練習檢查什麼

每個練習的答案由引擎從情境算出或依規則檢查，常見錯誤必須失敗在它宣告的規則上（SA0 §17.4、`src/lib/case/validate.ts`）。分類題的參考類別由課程寫（同 SA04），可接受的另一類寫在 `accept`。

- **MIS01**：連鎖飲料店的紀錄歸到資料／資訊／知識；店裡的元素歸到人員、流程、資料、軟體、硬體、網路；POS、排班、補貨、展店分析歸到作業／管理／策略層級（`accept` 收下可爭議的）；導入問題歸到技術面／社會面（社會技術觀點）；以「每家店每天省下的對帳分鐘 × 門市數」算出一年省下的工時（`number`，`sum` 的 `by: { product }`）。藍圖成果的「畫出組成」以分類與文字版表格呈現（畫成方塊只是把分類排版，不需要畫圖能力）。
- **MIS02**：醫院的十個系統歸到 TPS、管理報告、DSS、ESS、協作、知識管理（`accept`）；主要輸出與系統配對（`classify` 加 `distinct`）；功能別或跨功能的企業系統；主要使用者層級。
- **MIS03**：電商的情況句歸到五力；依加權分數排出威脅最大的一力（`rank` 的 `weights`，`field`）；價值鏈活動歸到主要／支援；補完一般性競爭策略的決策表（競爭範圍 × 優勢來源 → 策略，`decision-table`）；以資訊系統支援的方案歸到策略。網路效應只在課文與測驗（可能連線數的算式要 CA7，1.1.0 再補）。
- **MIS04**：流程歸到核心／支援；輸出與流程配對（`distinct`）；改善做法歸到持續改善／精實／BPR；採購流程的步驟表（步驟、泳道、處理分鐘、等待分鐘，分現況與改善後）算出兩個週期時間（`sum` 的 `weights` 加 `where`）、改善了幾分鐘（對照表以 `weights: { 現況: 1, 改善後: -1 }` 加總：CA1 的權重本來就可以是負整數，`query.ts` 的 `scoreOf` 只要求整數）、瓶頸步驟（`rank` 加 `where`）；排出改善後的步驟（`order` 的部分順序）；補完 RPA 適用性決策表（規則是否明確、量是否大、資料是否結構化 → RPA／工作流程系統／維持人工）。改善百分比在課文與測驗，CA7 之後可補。†MD2：現況與改善後的 BPMN（1.1.0）。
- **MIS05**：基礎建設元素歸到運算、儲存、網路、平台、服務；**共同責任**以分類表示：七層（資料、應用程式、執行環境、作業系統、虛擬化、實體主機、機房）各歸到「從哪一種模式起由供應商負責」（地端都自己／IaaS 起／PaaS 起／SaaS 起／一律客戶）——不用矩陣，因為矩陣的 `cell` 規則會在檢查前列出、等於洩漏答案（`types.ts` 的 `MatrixRule` 註解）；三年 TCO：方案 × 成本項目（一次性、每年）的表格，以 `weights`（一次性 1、每年 3）加總各方案（`table`），最便宜的方案以 `rank` 查出（`choice`）；供應商鎖定、SLA、委外的風險分類；補完「地端或雲端」的建議決策表。SLA 換算可停機分鐘只在課文與測驗（要 CA7 的除法）。
- **MIS06**：資料擁有者、管理員、使用者的職責分類；客戶資料表套上治理規則後，每個品質維度違規的資料列（`field`，CA9 的 `violations` 查詢）；完整率（CA7 的 `ratio`）；從規則庫選出規則，抓到的資料列要和參考規則完全相同（CA9 的 `rules` 練習）；CRM 與 ERP 兩份客戶主檔不一致的鍵（`same-as`），主資料管理的步驟排序；資料生命週期排序。
- **MIS07**：企業歸到 B2C、B2B、C2C、O2O；平台功能歸到同邊／跨邊網路效應；轉換漏斗（各階段人數）由衍生欄算出逐步轉換率，流失最嚴重的階段（`rank` 依衍生欄由小到大）與整體轉換率（`ratio`）；各通路的 CTR、CPC、CPA、ROAS（衍生欄）與最佳通路；漏斗長條圖（CA8，範例）。
- **MIS08**：訂單到收款與採購到付款排序（`order`）；單據歸到模組（銷售、庫存、財務、採購、人資）；步驟 × 模組的主要動作矩陣（新增／讀取／更新，依列與欄的數量規則，同 SA05 的追溯矩陣「符合規則的都通過」）；同一個訂單號在訂單、出貨、發票、收款、總帳分錄各表的值（`table`，`cell` 加 `where`），應收帳款餘額（`weights: { 借方: 1, 貸方: -1 }` 加 `where`）；客製化或配合套裝的決策表；導入風險依機率 × 影響排序（`rank` 的 `product`）。†MD2：跨模組泳道的 BPMN（1.1.0）。
- **MIS09**：CRM 功能歸到作業型／分析型／協同型；顧客表以 CA7 的分級把 R、F、M 換成分數，再以決策表查表得到族群（衍生欄 `rule`），各族群人數、高價值族群的顧客（`count`、`select`）；CLV 以固定教學公式（§5.6）由衍生欄相乘，族群依 CLV 排序；月流失率（`ratio`）；補完保留方案的決策表；流失率折線圖（CA8，範例）。
- **MIS10**：物流、資訊流、金流的分類；沒有資訊分享的模擬中，某週某一層的訂單、各層訂單的全距與放大倍數（`table`，CA10 產生的表格）、波動最大的一層（`field`）；開啟資訊分享後工廠的放大倍數（`number`）；推式／拉式、JIT／安全庫存的分類；安全庫存與再訂購點（CA7 衍生欄，§5.6 的固定規則）；EDI、條碼、RFID 的用途分類。逐週探索器只在範例，練習以引擎的值檢查。
- **MIS11**：SQL 練習在 `warehouse` 資料集與隱藏的 `warehouse-b` 上檢查（`tests/curriculum-sql.test.ts` 已依能力涵蓋所有 sql 課）：切片（單一維度的 `WHERE`）、切塊（兩個維度）、上捲（較粗的 `GROUP BY`，小計以 `UNION ALL`）、下鑽（較細的分組）、事實表與維度表的 `JOIN`；ER 建構：銷售的星狀綱要（事實表的度量是屬性、日期／門市／商品維度對事實一對多）。OLTP 與 OLAP、ETL 與 ELT、倉儲／市集／資料湖放在課文表格與測驗（沒有 case-analysis 時不能出分類題，§9.1 第 2 項）。
- **MIS12**：BI 架構排序；KPI 歸到領先／落後；目標 × KPI 的矩陣（每個目標至少一個 KPI、每個 KPI 至少支援一個目標）；KPI 歸到合適的圖表（趨勢、比較、組成，`accept`）；截斷數值軸的長條圖「看起來的倍數」與實際倍數（CA8 的 `chart` 查詢）；分析層次（描述、診斷、預測、處方）；門市月報的月增率最低的月份（CA7 的 `change`）、各地區營收排序（依群組排名）。
- **MIS13**：DSS 的資料、模型、介面分類；what-if：悲觀、基本、樂觀三列假設，由衍生欄算出營收與利潤（`table`）；敏感度：每列只改一個輸入，依輸入分組的利潤全距最大者（依群組排名，`range`）；期望值：方案 × 情況 × 機率 × 報酬的表格，每個方案的期望值（`sum` 的 `product` 加 `where`，CA1 已可）與最佳方案（依群組排名），表格宣告每個方案的機率合計為 1（CA7 的 `totals`）；決策偏誤的分類。
- **MIS14**：治理或管理的陳述分類；COBIT 與 ITIL 的定位分類（不寫版本）；RACI 矩陣：每列恰好一個 A、至少一個 R，A 兼 R 寫成「A／R」並同時算進兩條規則（CA7 對 CA1 的相容擴充）；現況權責表中沒有當責者的決策（`select` 加 `where` 空白）；服務的可用率與 SLA 內解決率（`ratio`）；指標歸到績效／合規。
- **MIS15**：ISMS 的 PDCA 活動分類與排序；資產、威脅、弱點分類；風險登錄表以 5 × 5 風險矩陣（決策表，CA2；CA8 畫成格狀）查出每個風險的等級（衍生欄 `rule`），高風險的數量與項目；SLE、ALE（衍生欄）；控制措施的年度淨效益＝導入前 ALE − 導入後 ALE − 年成本，最划算的措施（`rank`）；可選：預算內選控制措施（CA11 的 `portfolio`，同一批先建）；備份間隔與 RPO、RTO 的決策表；BCP 步驟排序。
- **MIS16**：App 的資料做法歸到違反的原則（告知、同意、目的限制、最小化）；欄位 × 用途矩陣（每個用途至少一個欄位）與沒有用途的欄位（`select`）；倫理分析的步驟排序；智慧財產、蒐集與監控議題分類；個資法與 GDPR 只比原則層級（§8）。
- **MIS17**：商業個案的內容分類（成本、效益、風險、替代方案）；五個專案各自的現金流量（CA11 的 `cashFlows`），衍生欄取 NPV、ROI、回收期並依 NPV 排序；策略契合度與風險的加權評分（`rank` 的 `weights`）；預算內的專案組合，含一個必選的合規專案與一組相依（`portfolio`）；效益實現追蹤與停損條件的決策表。
- **MIS18**：措施歸到數位化／數位優化／數位轉型；變革項目歸到商業模式／流程／組織文化；利害關係人以影響力 × 關注度的決策表查出管理策略（`decision-table`，可畫成 2 × 2 格狀）；轉型路線圖的部分順序（`order`）；KPI 歸到領先／落後與階段。
- **MIS19**：指標歸到 DeLone 與 McLean 的六個面向；問卷平均分數依面向分組，最弱的面向（依群組排名的 `avg`）；失敗原因歸到技術／管理／組織；問卷題目歸到 TAM 的知覺有用性、知覺易用性、使用意圖；個案分析報告的段落排序。
- **MIS20**：五關（`challenge-stages`），每關一個練習：策略與流程（分類＋週期時間）→ 系統藍圖（需求歸到 ERP／CRM／SCM／BI）→ 投資組合（`portfolio`＋NPV）→ 風險與治理（ALE＋風險等級＋RACI）→ 轉型 KPI（領先／落後＋比率）。後面的關卡把前面的參考成果當固定資料。

每堂至少 3 個情境（範例，必須在段落中以 `{ type: 'example', id }` 顯示）、至少 1 個練習、4 題測驗（`schema.ts` 的 `validateDatabaseContent`、`MIN_EXAMPLES`；發布閘門 `src/lib/curriculum/publish-gate.ts` 不放寬）。

### 3.3 只靠已建階段的課，與編號的限制

| 條件 | 課 |
|---|---|
| 就能力而言只要 CA1–CA3 | MIS01、MIS02、MIS03、MIS04、MIS05、MIS08、MIS16、MIS18（8 堂） |
| 依編號連續、**現在就能寫** | **MIS01–MIS05（5 堂）**；MIS04 的前提是 §9.1 第 1 項同意先不畫圖，否則只有 MIS01–MIS03 |
| 卡在第一個缺階段的課 | MIS06 要 CA7、CA9 → MIS07–MIS20 全部跟著等，包括本身不需要新階段的 MIS08、MIS16、MIS18 |
| 被未發布的先修擋住 | 沒有（§1.4） |
| 另外的條件 | MIS11 要 `warehouse` 資料集（MIS-3 與課一起加入）；MIS04、MIS08 的 † 要 MD2（SA0 §14.1 第 2、3 項之後） |

### 3.4 與 SA0 §6.6 預告不同的地方

| SA0 §6.6 的預告 | 本文件 | 理由 |
|---|---|---|
| MIS04、MIS08 用 MD2 的 BPMN | 先以表格、排序與決策表發布，BPMN 為 † | MD2 要等 SA0 §14.1；MIS04 是第 4 個位置，等它會擋住 16 堂 |
| 流程的週期時間是 MD2 的新查詢 | CA1 的 `sum`（`weights` 加 `where`） | 步驟表已足夠，不需要圖 |
| MIS05、MIS17 的 `select` 練習 | MIS05 以 CA1 的權重算 TCO；MIS17 用新練習 **`portfolio`** | `select` 已在 SA-0a 成為查詢的名稱（§17.4），練習改名避免混淆；MIS05 沒有預算限制的取捨 |
| MIS13 的期望值是新功能 | CA1 的 `sum`（`product`）＋ CA7 的群組排名 | 單層決策樹就是一張表；藍圖成果只要求以期望值比較三個方案 |
| MIS15 的風險矩陣是門檻查表 | 決策表（CA2）＋衍生欄 `rule`；需要時也可用 CA7 的分級 | 決策表已有文字版、完整與矛盾的檢查，不需要第二種查表 |
| MIS12 只用分類、排序、矩陣 | 加 CA8 的圖 | 「選擇合適的圖表」「避免誤導性視覺化」需要看得到圖 |
| MIS11 的 sql 配對 | 不配對：sql ＋ er-diagram | 不改任何規則就能發布；配對留給負責人（§9.1 第 2 項） |

## 4. 能力、活動與島嶼的登錄

### 4.1 不變的原則

同 SA0 §4.1：**課程只寫資料，引擎算出答案**；每個練習有常見錯誤，驗證器確認它失敗而且失敗在宣告的規則上。新階段全部放在 `src/lib/case/`，是沒有副作用的純函式（SA0 §17.6、§17.9：頂層的函式呼叫曾讓整個 case 引擎進入每堂課的初始檔案）。

### 4.2 能力的配對：不改任何規則

| 組合 | MIS 的用法 | 是否改規則 |
|---|---|---|
| case-analysis ＋ visualization | MIS20 | 否（`CASE_COMPANIONS` 已有） |
| case-analysis ＋ model-diagram | MIS04、MIS08 的 †（MD2 之後） | 否：SA0 §4.2 已定為預設允許，MD1 時加進 `CASE_COMPANIONS` |
| sql ＋ er-diagram | MIS11 | 否（DB09 已用） |
| sql ＋ case-analysis | MIS11 的 † | **是**：`CASE_COMPANIONS` 與 `validateCurriculum` 的訊息 → §9.1 第 2 項 |
| program-code、python-code、devops-explorer、llm-explorer、network-protocol、terminal、web-code | 不用 | — |

### 4.3 活動

| 藍圖活動 | MIS 的課 | 課程活動 | 理由 |
|---|---|---|---|
| `case-study-board` | MIS01、02、14、16、18、19 | `case-analysis` | 不登錄：藍圖有 55 堂分在多座島（SA0 §4.3） |
| `decision-simulation` | MIS03、10、13、15 | `case-analysis` | 不登錄：15 堂分在 7 座島（SA0 §4.3） |
| `process-model` | MIS04、08 | `case-analysis` | 這個活動要等 MD2 才登錄到 model-diagram（SA0 §4.3）；MIS 的逐課表格可以改對應（SA0 §6.6） |
| `cost-calculator` | MIS05、17 | `case-analysis` | 不登錄：LLM06、LLM23、AG23、OPS16、CLD06、CLD13 也用這個名稱（`planning-data.json`），綁到 case-analysis 會讓它們拿到可能不對的能力；LLM0 文件也把它列為未建 |
| `data-explorer` | MIS06 | `case-analysis` | 不登錄：ML02–ML04、ML15、ML18、UX05、UX11 也用它，`island-capabilities.json` 寫機器學習島需要 python-code ＋ data-explorer |
| `kpi-dashboard` | MIS07、09、12 | **`kpi-dashboard`（新登錄，綁 case-analysis）** | 藍圖只有這三堂用它，不會撞名；和 SA 保留 `requirements-board` 同樣的做法。在 CA8（MIS-2）登錄，因為儀表板要有圖 |
| `sql-playground` | MIS11 | `sql-playground` | 已登錄（綁 sql） |
| `challenge-stages` | MIS20 | `challenge-stages` | 已登錄（綁 visualization） |

`schema.ts` 的改動：`LESSON_ACTIVITIES` 加 `'kpi-dashboard'`、`CAPABILITY_ACTIVITY['kpi-dashboard'] = 'case-analysis'`、`CASE_ACTIVITIES` 加它；`src/content/world/activities.ts` 的 `PLANNED` 加 `'kpi-dashboard': ['T1', ['preset', 'parameters']]` 與 §7 的 `IMPLEMENTED_TEXT`（第一堂完整課發布時才採用，規劃中時用 `REQUIRED_TEXT`，同 CICD-0 的規則）。其他活動在 MIS 課寫好後島嶼清單少了 `information-systems`（同 SA0 §4.3 說明的效果）。

### 4.4 島嶼的登錄（MIS-0）

- `src/content/curriculum/schema.ts`：`PREPARED_ISLAND_IDS = ['information-systems']`、`LessonPrefixWritten` 加 `'MIS'`、`ISLAND_PREFIX['information-systems'] = 'MIS'`。能力不變。
- `src/content/curriculum/units.ts`：`'information-systems': []`；單元隨課加入（建議：組織與策略 MIS01–03、流程與基礎建設 MIS04–06、企業系統 MIS07–10、資料與決策 MIS11–13、治理與風險 MIS14–17、轉型與整合 MIS18–20）。
- `src/content/curriculum/lessons.ts`：`misFromBlueprint`、`MIS_SHAPES`（20 列）、`MIS_STAGE_FAMILIES`（`CA\d+` 對照 `CASE_STAGES_BUILT`，`MD\d` 的已建清單是空的）。注意 CA10、CA11 是兩位數，`SA_STAGE_FAMILIES` 的 `/^CA\d$/` 要改成 `/^CA\d+$/`（只是放寬到兩位數，SA 的行為不變）。
- MIS-1 把島嶼移入 `ISLAND_IDS`，放在 `systems-analysis` 之後（`src/content/world/islands.ts` 的 cs 區順序：`fromPlan('systems-analysis', 'SA', 7, …)`、`fromPlan('information-systems', 'MIS', 8, …)`）。
- `docs/curriculum/data/island-capabilities.json`：MIS 的 capability 改寫為實際內容，status 改為 `prepared`；以 `scripts/curriculum-queue.ts` 重新產生進度檔。MIS-1 發布 MIS01–MIS05 後，MIS06 起缺 CA7、CA9，status 改回 `missing` 並在 note 寫明（SA-1 之後 SA 的做法）。
- 3D 地景、GLB、`mapState` 與旗標都不改（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §5）。

### 4.5 階段的命名與共用

`CASE_STAGES_BUILT`（`lessons.ts`）由 SA、MIS 與之後的 UX 共用。CA4（對比）、CA5（涵蓋）、CA6（時程）已由 SA0 §7 保留；MIS 用 CA7–CA11；UX-0 從 CA12 起。MIS 不需要 CA4–CA6。`src/lib/case/` 同一時間只由一個 Session 修改（SA-2 之後也會改它）。

CA4（對比）已由 UI-3 實作（2026-12-06），見 [UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)〈CA4 對比查詢（2026-12-06）〉；MIS 的課仍不使用它。

## 5. 新的 `case-analysis` 階段

| 階段 | 範圍 | 用在 | 批次 | 模組（各不超過 300 行） | 之後可能重用 |
|---|---|---|---|---|---|
| **CA7** 衍生欄與彙總 | 衍生欄、`ratio`、群組排名、`totals`、矩陣計數的值清單 | MIS06、07、09、10、12–15、17、19、20 | MIS-2 | `derive.ts`；`query.ts`、`check.ts`、`validate.ts` 小改 | UX05、UX11 的問卷比率（SA0 §6.6）；藍圖寫 `cost-calculator` 的課若選 case-analysis |
| **CA8** 圖表 | 長條圖與折線圖、數值軸起點、`chart` 查詢、決策表的格狀檢視；登錄 `kpi-dashboard` | MIS07、09、10、12、15、18、20 | MIS-2 | `chart.ts`（幾何，純函式）、`case-chart.tsx`（伺服器元件） | UX 的研究結果、其他島的成本比較 |
| **CA9** 資料品質規則 | 規則、`violations` 查詢、`rules` 練習、日期 | MIS06、16（可選）、20 | MIS-2 | `quality.ts` | 資料治理類的課 |
| **CA10** 供應鏈週期模擬 | 逐週的訂貨規則、資訊分享、產生的表格、逐週探索器 | MIS10、20 | MIS-3 | `supply.ts`、`supply-explorer.tsx`（延後載入） | — |
| **CA11** 投資組合 | 多個現金流量、衍生欄 `finance`、`portfolio` 練習 | MIS15（可選）、17、20 | MIS-4 | `portfolio.ts`；`finance.ts` 小改 | 雲端成本、資源分配類的課 |

### 5.1 CA7 衍生欄與彙總

**資料形狀**（§17.3 的 `CaseTable` 與 `CaseQuery` 的擴充；示意）：

```ts
interface CaseTable {
  // …§17.3 原有：id, title, head, rows, numeric
  /** CA7：由引擎依序算出的欄；後面的欄可以用前面的。預設不顯示（練習要學習者自己算），show 只給範例。 */
  derive?: DerivedColumn[];
  /** CA7：驗證用的合計（例：每個方案的機率合計為 1、權重合計為 100）。 */
  totals?: { column: string; group?: string; equals: string }[];
}
/** 數字欄（含前面的衍生欄）或常數（寫法同表格的數字："100"、"0.25"）。 */
type Operand = { column: string } | { value: string };
type DerivedColumn = { name: string; decimals: number; show?: boolean } & (
  | { op: 'add' | 'sub' | 'mul'; a: Operand; b: Operand }
  | { op: 'div'; a: Operand; b: Operand; percent?: boolean; round?: 'half-up' | 'up' }   // 'up'：無條件進位（保本量、需要的數量）
  | { op: 'abs'; a: Operand }
  | { op: 'change'; a: string; mode: 'diff' | 'growth' | 'ratio' }   // 與上一列比：diff 本列 − 上一列；growth（本列 − 上一列）÷ 上一列 × 100%；ratio 本列 ÷ 上一列 × 100%；第一列空白
  | { op: 'cumulative'; a: string }                          // 由第一列累加到本列
  | { op: 'bin'; a: string; bins: { min: string; label: string }[] }   // 由大到小，第一個 min ≤ 值 的標籤；標籤都是數字時這欄是數字欄
  | { op: 'rule'; table: string; inputs: Record<string, string> }      // 以決策表查表：條件 id → 本表的欄；結果是動作的標籤（文字欄）
);
type CaseQuery = /* §17.4 原有 */
  | { query: 'ratio'; of: CaseQuery; to: CaseQuery; percent?: boolean; decimals: number; unit?: string }   // of、to 是 cell、sum 或 count
  | /* rank 多兩個欄位 */ { query: 'rank'; /* …原有… */ group?: string; agg?: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'range' };
// MatrixRule 的 count：value 可以是清單（任一個都算），例：每列恰好一個 ['A', 'A/R']、至少一個 ['R', 'A/R']。
```

**語意**

- 衍生欄是表格的一欄，**算出時依宣告的小數位數進位一次**（`rational.ts` 的 `roundScaled`），之後的欄與查詢用進位後的值，等於學習者在工作表上看到、寫下的數字；一個欄內部的計算不進位。`ratio` 查詢是一個值，照 CA1–CA3 的規則只在最後進位一次。
- 空白：只有 `change` 的第一列是空白，其他運算不產生空白（作者寫的數字欄本來就不能空白，§17.7）；空白的列不參與排名、加總與比較，`cell` 選到空白是驗證錯誤。
- `rank` 有 `group` 時：以該欄的值分組，每組的分數是 `by` 在組內各列的 `agg`（`avg` 是精確的有理數，`range` 是最大減最小，`count` 不需要 `by`），`label` 必須等於 `group`，不能有 `tieBreak`；平手的規則不變（問某一名時那一名不能平手）。
- 驗證（加進 `caseContentProblems`）：運算元存在而且是數字欄；除數在任何一列都不是 0；`bin` 的門檻由大到小、互不相同；`rule` 的決策表完整、沒有矛盾，每列的值都在條件的值域內；`totals` 成立；衍生欄最多 6 個；**練習不能查詢 `show` 的衍生欄**，也不能畫在圖上當題目（答案已在頁面上，同 `worked`、`expand` 的規則）。
- 頁面：顯示的衍生欄標題加上「（算出）」，表格下方以文字寫出每個衍生欄的算式與小數位數（例：「轉換率（%）＝ 下一階段人數 ÷ 這一階段人數 × 100%，取一位小數」）；不顯示的衍生欄在練習題目中以同樣的文字說明規則。

**手算的例子**（`tests/support/case-fixture.ts` 的新情境）：漏斗一欄「人數」依序是 造訪 20000、瀏覽商品 8000、加入購物車 1600、結帳 800、付款完成 600。衍生欄「逐步轉換率（%）」＝ `change` 的 `ratio`、一位小數：（空白）、40.0、20.0、50.0、75.0；流失最嚴重的階段是 `rank`（依這一欄由小到大、第 1 名）＝「加入購物車」（從瀏覽商品進來的只有 20.0%）；整體轉換率 `ratio`（付款完成的 `cell` ÷ 造訪的 `cell`）＝ 3.0%。期望值（CA1 已可）：方案甲 0.3 × 1,200,000 ＋ 0.5 × 400,000 ＋ 0.2 × (−300,000) ＝ 500,000 元。

### 5.2 CA8 圖表與格狀檢視

```ts
interface CaseChart {
  id: string; title: string; table: string;
  kind: 'bar' | 'line';
  x: string;                 // 文字欄：類別或期間（最多 24 個）
  series: string[];          // 數字欄，1–4 條；只能是作者寫的欄或 show 的衍生欄
  axisFrom?: string;         // 數值軸的起點，預設 "0"；不是 0 時圖上與文字版都寫「數值軸從 … 開始」
  highlight?: string[];      // 標出的 x 值（以花紋與文字標出，不只靠顏色）
}
// CaseScenario 多一個 charts?: CaseChart[]；DecisionTable 多一個 grid?: true（恰好兩個條件時畫成格狀：列是第一個條件、欄是第二個）
type CaseQuery = /* … */ | { query: 'chart'; chart: string; metric: 'visual-ratio' | 'actual-ratio'; a: string; b: string; series?: string; decimals: number };
```

- 幾何（`chart.ts`）是純函式：同一個輸入兩次輸出相同的 SVG 字串（測試逐字比對）；數值軸以「好讀的間距」產生刻度（1、2、5 × 10ⁿ）；長條從 `axisFrom` 起畫，所以截斷的軸會誇大差距。`visual-ratio` ＝（a − 起點）÷（b − 起點），`actual-ratio` ＝ a ÷ b。
- 元件（`case-chart.tsx`）是伺服器元件，沒有用戶端程式；等效的文字版就是情境的資料表（已在頁面上），圖的 `figcaption` 另寫出種類、軸、起點與標出的項目。
- 驗證：`x` 是文字欄、`series` 是數字欄且沒有空白、`axisFrom` 不大於最小值、個數上限、被練習出題的 `chart` 查詢的 `a`、`b` 存在且分母不為 0。
- 格狀檢視只是決策表的另一種畫法；規則的文字版（`case-tables.tsx` 的 `decisionRuleText`）照樣在下方，練習留白的格子一樣顯示「？」。
- 不做：圓餅圖、雙軸、堆疊、互動的篩選與縮放（SA-0a 對探索器的同一個取捨，§17.8）。

### 5.3 CA9 資料品質規則

```ts
interface CaseTable { /* … */ key?: string }   // 列的識別欄（違規以它列出）
type QualityRule = { id: string; label: string; dimension: string; table: string; column: string } & (
  | { check: 'required' }                                   // 不是空白
  | { check: 'unique'; normalize?: boolean }                 // 正規化（NFKC、去頭尾空白、連續空白變一個、不分大小寫）後不重複；重複的每一列都違反
  | { check: 'one-of'; values: string[] }
  | { check: 'range'; min?: string; max?: string }           // 數字
  | { check: 'format'; format: 'email' | 'date' | 'digits'; length?: number }
  | { check: 'in'; ref: { table: string; column: string } }  // 值出現在另一張表（參照、主資料）
  | { check: 'same-as'; ref: { table: string; key: string; column: string } }   // 依鍵對到另一張表，值相同（找不到鍵不算違反，那是 in 的事）
  | { check: 'not-older'; days: number; asOf: string }       // 日期距 asOf 不超過 days 天
);
// CaseScenario 多一個 rules?: QualityRule[]（規則庫）
type CaseQuery = /* … */ | { query: 'violations'; table: string; rules: string[]; metric: 'rows' | 'count' | 'passing' };
type CaseExercise = /* … */ | { kind: 'rules'; table: string; bank: string[]; reference: string[]; max?: number };   // 答案：規則 id → 'yes' | ''
```

- **空白只由 `required` 判斷**，其他規則跳過空白（所以完整性要另外選）。`format` 是本站的三種簡化規則，課文說明它們不是完整的標準：`email` 恰好一個 `@`、前後都不空、`@` 之後有 `.`、沒有空白；`date` 是 `YYYY-MM-DD` 而且是存在的日期；`digits` 只有 0–9（可指定長度）。日期以整數算出天數（不用 `Date`，沒有時區問題）；`not-older` 只判斷合法的日期。
- `rules` 練習的檢查：學習者選的規則抓到的資料列，要和 `reference` 抓到的**完全相同**（寫法不同但結果相同也算對，同 CN-4 防火牆練習，`src/lib/network/firewall.ts`）。新規則 id：`rules.missed`（「「C017」有問題，但選的規則沒有抓到」）、`rules.extra`（「「C004」沒有問題，卻被「電話只有數字」抓到」）、`rules.too-many`。訊息只說資料列與規則，不說參考答案。
- 驗證：規則的表與欄存在、`ref` 存在、`asOf` 是合法日期；參考規則抓到至少一列、不是全部；什麼都不選必須失敗；`bank` 至少比 `reference` 多一條干擾規則；表格有 `key`。上限：規則庫 12 條、表格沿用 50 列。

### 5.4 CA10 供應鏈週期模擬

```ts
interface CaseSupply {
  tiers: { id: string; label: string; leadTime: number; start: number }[];   // 由下游到上游（零售商在第一個），2–4 層；前置時間 0–4 週
  demand: number[];                                                           // 終端顧客每週需求（整數，最多 26 週）
  forecast: 'last' | { average: number };                                     // 上週的值，或最近 n 週（1–4）的平均
  share: boolean;                                                             // true：每一層都以終端需求預測
  worked?: boolean;                                                           // 範例才用：顯示產生的表格
}
// CaseScenario 多一個 supply?: CaseSupply；引擎產生虛擬表格：每一層一張「supply:<tier id>」（週、收到的需求、訂單、庫存）
// 與一張「supply:summary」（每層一列：訂單最小、最大、全距、放大倍數），既有的 cell、select、rank 與 CA8 的圖直接用。
```

**固定的規則**（課文照同一套說明，是教學用的簡化）：

1. 第 t 週，第 1 層收到的需求是終端需求 Dₜ，第 i 層收到的是第 i − 1 層同一週的訂單。
2. 預測 Fₜ：`last` 是本週收到的需求（`share` 時是 Dₜ）；`average` 是最近 n 週的平均（不足 n 週時以第 1 週的值補齊），精確的有理數。開始前視為穩定狀態：F₀ ＝ 第 1 週的值。
3. 訂單 Oₜ ＝ 本週收到的需求 ＋（前置時間 ＋ 1）×（Fₜ − Fₜ₋₁），四捨五入到整數（`roundScaled`），小於 0 時是 0（不退貨；被截掉的部分之後不補回）。
4. 上游一律足量出貨；第 t 週到貨的是 t − 前置時間 週的訂單（之前視為穩定狀態，到貨量是第 1 週的值）；庫存 Iₜ ＝ Iₜ₋₁ ＋ 到貨 − 收到的需求，負數表示欠貨。
5. 全距 ＝ 最大 − 最小；放大倍數 ＝ 該層訂單的全距 ÷ 終端需求的全距（兩位小數；終端需求全距為 0 是驗證錯誤）。不用變異數，因為全距可以手算。

**手算的例子**（`tests/support/case-fixture.ts`）：D ＝ 10、10、14、10、10、10，兩層、前置時間都是 1 週、`last`。零售商：10、10、22、2、10、10（全距 20，放大 5.00 倍）。批發商不分享：10、10、46、0（−38 截成 0）、26、10（全距 46，11.50 倍）；分享（以 Dₜ 預測）：10、10、30、0（−6 截成 0）、10、10（全距 30，7.50 倍）。

- **探索器**（`supply-explorer.tsx`，用戶端、延後載入，只在範例）：兩個原生控制項（資訊分享開或關、預測方式），沿用 `visualizations.tsx` 的 `Stepper` 逐週前進，`aria-live` 說明這一週每一層收到多少、訂多少；下方是全部週的等效表格。練習不依賴探索器，值由引擎算出。
- 驗證：層數、週數、前置時間與平均週數在上限內；需求是 0–10000 的整數；練習查詢的虛擬表格在 `worked` 時不能出題（答案已顯示）。

### 5.5 CA11 投資組合

```ts
// CaseScenario 多一個 cashFlows?: (CaseFinance & { id: string; label: string })[]（最多 12 個；CaseFinance 同 §17.3）
// finance 查詢多一個 flow?: string（情境有多個現金流量時必填）
// 衍生欄多一個 { op: 'finance'; flow: string /* 存放現金流量 id 的欄 */; metric: 'npv' | 'roi' | 'payback' | 'total-cost' | 'total-benefit' }
//   （payback 只在每個現金流量都會回收時可用，否則欄位會混入文字；不回收的改用 field 題）
type CaseExercise = /* … */ | {
  kind: 'portfolio'; items: string[];           // 卡片 id，最多 12 個
  table: string; match: string;                 // 每個項目恰好一列（同 classify 的 limits）
  cost: string; value: CaseScore; budget: string;
  mandatory?: string[]; requires?: [string, string][]; excludes?: [string, string][];
};  // 答案：項目 id → 'yes' | ''
```

- 檢查依序：`portfolio.mandatory`、`portfolio.requires`（選了 a 就要選 b）、`portfolio.excludes`、`portfolio.budget`（「成本合計 1,100，超過預算 1,000」）、`portfolio.optimal`（「符合所有條件，價值合計 110；還有符合條件而價值更高的組合」，不說是哪一個）。引擎列舉所有子集（最多 2¹² ＝ 4096 個，遠低於 CI 每項 5 秒的上限），**價值合計等於最佳值的組合都通過**；參考答案是依項目順序的第一個最佳組合。
- 驗證：至少一個可行組合；什麼都不選必須失敗；相依與互斥沒有矛盾（例如必選的兩項互斥）；`totals` 與數字欄規則同 CA7。
- 手算的例子：預算 1,000；A 成本 400、價值 50，B 300、40，C 500、60，D 200、20，E 300、35 → 最佳是 A、B、E（成本 1,000，價值 125，唯一）；加上「D 必選」→ 最佳變成 B、C、D（成本 1,000，價值 120）。多個現金流量的 NPV、ROI、回收期必須和把每一個單獨放進 `finance` 的 CA3 結果逐一相同（測試交叉比對）。

### 5.6 固定的算術與教學公式

全部是精確的有理數，進位規則只有 `rational.ts` 的 `roundScaled`（一半往正無限大）；各書的定義不同，課文明說這是本課程為了能手算而固定的（同 SA0 §6.4）。

| 項目 | 固定的定義 | 課 |
|---|---|---|
| 週期時間 | 處理時間 ＋ 等待時間，沿著流程的每一步加總；瓶頸是處理時間最長的步驟（每步一人） | MIS04 |
| TCO | 一次性成本 ＋ 年數 × 每年成本，不折現；要考慮時間價值時改用 CA3 的 NPV | MIS05 |
| 可停機時間 | （100% − 可用率）× 期間的分鐘數（CA7 的 `div`、`mul`） | MIS05（1.1.0）、MIS14 |
| 轉換率 | 逐步：下一階段 ÷ 這一階段；整體：最後一階段 ÷ 第一階段；百分比一位小數 | MIS07 |
| 行銷指標 | CTR ＝ 點擊 ÷ 曝光；CPC ＝ 花費 ÷ 點擊；CPA ＝ 花費 ÷ 轉換；ROAS ＝ 營收 ÷ 花費 | MIS07 |
| RFM | 依課程寫的門檻分級（`bin`），族群由決策表查出；不用分位數 | MIS09 |
| CLV | 平均客單價 × 每年購買次數 × 毛利率 × 預期往來年數，不折現；折現的版本以 CA3／CA11 的 NPV 表示 | MIS09 |
| 流失率 | 期間內流失的顧客 ÷ 期初顧客 | MIS09 |
| 安全庫存、再訂購點 | 安全庫存 ＝ 最大日用量 × 最長前置天數 − 平均日用量 × 平均前置天數；再訂購點 ＝ 平均日用量 × 平均前置天數 ＋ 安全庫存（不用 z 值） | MIS10 |
| 長鞭效應 | §5.4 的訂貨規則；放大倍數以全距計算 | MIS10 |
| 期望值 | Σ 機率 × 報酬，每個方案的機率合計為 1（`totals`） | MIS13 |
| 敏感度 | 每次只改一個輸入，利潤的全距（`range`） | MIS13 |
| SLE、ALE | SLE ＝ 資產價值 × 暴露因子；ALE ＝ SLE × 年發生率；控制措施的年淨效益 ＝ 導入前 ALE − 導入後 ALE − 年成本 | MIS15 |
| 風險等級 | 可能性（1–5）× 衝擊（1–5）由決策表查出等級 | MIS15 |
| 專案評估 | CA3 的回收期、ROI、NPV（§17.5），每個專案一個現金流量 | MIS17 |

例：資產 2,000,000 元、暴露因子 25% → SLE 500,000 元；年發生率 0.2 → ALE 100,000 元；年成本 30,000 元的措施把發生率降到 0.05 → 導入後 ALE 25,000 元，年淨效益 45,000 元。

### 5.7 新的規則 id 與上限

- `CASE_RULES`（`types.ts`）多出：`rules.missed`「規則抓到每一筆有問題的資料」、`rules.extra`「規則不誤判沒有問題的資料」、`rules.too-many`「規則數不超過上限」、`portfolio.mandatory`「必選的項目都在組合裡」、`portfolio.requires`「相依的項目一起選」、`portfolio.excludes`「互斥的項目不同時選」、`portfolio.budget`「成本合計不超過預算」、`portfolio.optimal`「在所有條件下價值合計最高」。數值題、分類、排序、矩陣、決策表的規則不變。
- `CASE_LIMITS` 多出：衍生欄 6、圖的類別 24、序列 4、規則庫 12、供應鏈層 4、週 26、組合項目 12、現金流量 12。
- `CASE_UNIT`（`check.ts`）視需要加單位（例：箱、單、杯）；比對規則不變。

## 6. 批次

課程編號即位置：一座島已寫的課必須是 01..n 連續（`validateCurriculum`），所以批次只能是連續的編號；每一批先建好它的階段再寫課。

| 批次 | 課 | 先建的階段與資料 | 先修是否在本批之前或之內 |
|---|---|---|---|
| MIS-0 | 無 | 登錄（§4.4）、`MIS_SHAPES`、本文件；`island-capabilities.json` 改為 `prepared` | — |
| MIS-1 | MIS01–MIS05（5） | **無新階段**（CA1–CA3 已建）；島嶼移入 `ISLAND_IDS`（`systems-analysis` 之後），島嶼開放 | 是（F01 已發布） |
| MIS-2 | MIS06–MIS09（4） | **CA7**、**CA9**、**CA8**（登錄 `kpi-dashboard`） | 是（DB01 已發布） |
| MIS-3 | MIS10–MIS14（5） | **CA10**；SQL 資料集 `warehouse`／`warehouse-b`；把 ER 與 SQL 的課程測試、E2E 擴充到 MIS11（§10） | 是（DB03 已發布；MIS14 的 MIS03、MIS05 在前） |
| MIS-4 | MIS15–MIS19（5） | **CA11** | 是（MIS19 的 MIS17 在同批、排在前面） |
| MIS-5 | MIS20 | 無（綜合專題單獨一批，同 CN-5、SA-5、KUB-5） | 是 |

- **現在就能寫的是 5 堂（MIS01–MIS05）**：能力已建、先修已發布，只差 MIS-0 的登錄（沒有引擎工作，可以單獨一個小 PR，或與 MIS-1 同一個 PR）。若負責人決定 MIS04 等 MD2（§9.1 第 1 項），只剩 MIS01–MIS03，而且 MIS04 之後的 17 堂全部等 MD2。
- **等待中的 15 堂**：MIS06–MIS09 等 CA7、CA9、CA8；MIS10–MIS14 另等 CA10 與 `warehouse`；MIS15–MIS19 另等 CA11；MIS20 等全部。MIS08、MIS16、MIS18 本身不需要新階段，只因編號而等。沒有任何一堂在等其他島的先修。
- MIS-2 太大時在階段的邊界拆成兩個 PR：MIS-2a（CA7、CA9：MIS06 需要）與 MIS-2b（CA8 與 `kpi-dashboard`：MIS07 需要），課在兩者都合併後一起發布（同 SA0 §8、[KUB0_KUBERNETES_CAPABILITY](KUB0_KUBERNETES_CAPABILITY.md) §4 的規則）。
- † 的部分（MIS04、MIS08 的 BPMN；MIS11 的分類題）在條件成立後以 1.1.0 補上，不阻擋發布。

## 7. 載入、無障礙與手機

沿用 case-analysis 已驗證的做法（SA0 §9、§10、§17.6；`e2e/case-analysis.spec.ts`），新部分只補差異：

- **伺服器**：情境（表格、顯示的衍生欄與算式、CA8 的圖、格狀決策表、CA10 在 `worked` 時產生的表格）都在伺服器畫（`case-lesson.tsx`、`case-tables.tsx` 加 `case-chart.tsx`），沒有用戶端程式。驗證器（`derive.ts`、`quality.ts`、`supply.ts`、`portfolio.ts`、`chart.ts` 的形狀檢查）由 `schema.ts` 經 `caseContentProblems` 匯入，所以必須**沒有任何頂層的函式呼叫**（§17.9 的教訓）。
- **練習**：`rules` 與 `portfolio` 放進既有的 `case-board.tsx`，經 `case-lazy.tsx` 的 `next/dynamic` 只在有練習的頁面水合後下載。CA10 的探索器另有自己的延後載入（`supply-lazy.tsx`），只有 MIS10（與 MIS20，若用）下載。
- **大小**：SA-0a 量到 case 練習的 chunk 是 26,755／9,560 位元組（原始／gzip，§17.9）。本文件設定的目標（不是量測值）：MIS-2 之後這個 chunk 的 gzip 增加不超過 8 KB；探索器自己的 chunk；每個既有頁面的初始 JavaScript 與修改前逐檔相同（§17.9 的量法：`next build` 預先產生的 HTML 裡 `<script src>` 的檔案合計）。
- **其他頁面不載入新東西**：首頁、3D 地圖、區域頁、`/curriculum`、`/learn` 與其他島的課。`e2e/case-analysis.spec.ts` 已檢查首頁與課綱的 JS 不含練習的字串（「每一條規則都符合」）；加上 CA9、CA11 的規則名稱（例：「在所有條件下價值合計最高」）。
- **文字版**：圖是 `role="img"`，名稱說明「數字見下方表格」；圖下方的說明寫出種類、軸、起點（截斷的軸一定以文字寫出）、標出的項目；序列以線型、花紋與圖例文字區分，不只靠顏色，顏色只用課程樣式的主題 token（淺色與深色）。格狀決策表下方仍有逐條規則的文字版。衍生欄與指標的算式一律以文字寫出。
- **控制項**：`rules` 是一組有 `legend` 的原生核取方塊，每個的名稱是規則的 `label`；`portfolio` 是核取方塊加上一張隨選擇更新的合計表（成本合計／預算、價值合計，同 SA05 `limits` 的合計表：表格本身不放 `aria-live`，免得每次勾選都朗讀）；按「檢查」後摘要在 `role="status"` 宣告並說出第一條不符合的規則，所有失敗另列清單。探索器的設定是原生的選項按鈕與選單，逐週前進沿用 `Stepper` 的焦點處理（`tests/stepper-focus-dom.test.tsx`），沒有動畫。
- **手機**：360、375、390 px 寬時頁面沒有水平捲動；SVG 以 `viewBox` 縮放，類別多時在自己的框裡捲動（`ScrollTable` 的做法：`role="region"`、可用鍵盤聚焦）；控制項至少 44 px 高、輸入字級 16 px；數值輸入用一般鍵盤（手機的數字鍵盤沒有負號，§17.6）。
- `activities.ts` 的 `IMPLEMENTED_TEXT['kpi-dashboard']`：「每張圖都有等效的表格，圖的種類、數值軸的起點與標出的項目以文字寫出；KPI 與比率的算式以文字寫出；分類、矩陣、組合與數值題都是有標籤的表單控制項；檢查結果以 role="status" 宣告，並逐條說出違反的規則」。

## 8. 風險

- **編號即位置的連鎖等待**：MIS06 卡在 CA7、CA9，就擋住後面 14 堂。對策：MIS-2a 先做這兩個；CA7 的範圍刻意小（只有一組二元運算與四種列運算，沒有運算式解析器）。
- **衍生欄的進位與 CA1–CA3 不同**：衍生欄算出時就進位，`ratio` 與財務只在最後進位。對策：衍生欄的小數位數寫在欄名或算式說明裡；手算的測試資料涵蓋「先進位與後進位結果不同」的例子，課文避開剛好一半的負數（§17.7 的提醒）。
- **教學公式和課本不同**：TCO 不折現、CLV 的簡化版、安全庫存的經驗式、長鞭效應的訂貨規則、以全距衡量放大。對策：課文明說這是本課程固定的規則並列出常見的其他定義，不宣稱哪個是「標準」。
- **分類答案是課程寫的**：策略、治理、成功模型的歸類常有爭議。對策：`accept`、刻意避開模稜兩可的卡片、逐題審稿；這是 SA04 已採用的做法。
- **自由文字不評分**：策略規劃書、商業個案、個案報告只能以卡片、矩陣與數值練習，學習者可能覺得被簡化（SA0 §1.5 的一致政策）。
- **法律與標準的正確性**（MIS15、MIS16）：個資法與 GDPR 的比較、ISO/IEC 27001 的架構容易寫錯或過時。對策：只教原則層級，不寫條號、罰則金額、施行或修正日期與版本；課文標明「教學用的簡化，不是法律意見」；是否需要具資格的審稿人在 §9.1 第 4 項。
- **框架名稱**：COBIT、ITIL、ISO/IEC 27001、DeLone 與 McLean、TAM、五力只寫名稱與定位，不寫版本、年份或某一版的細節；不出現廠商、產品、價格、市占（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) 與 SA0 §6.2 的示意資料政策）。§10 有一個機械的檢查。
- **沒有畫圖**：MIS04、MIS08 的成果寫著「畫」，先以表格、泳道欄與排序代替；學習者看不到流程圖。對策：負責人決定（§9.1 第 1 項）；MD2 之後補。
- **CA9 的格式規則是簡化的**：例如 `email` 只檢查結構。對策：課文說明它們是規則的例子，不是完整的標準。
- **供應鏈模擬過度簡化**：足量出貨、沒有產能、截成 0 的訂單不補回。對策：課文說明限制；結論（資訊分享降低放大）在這個模型下仍成立，手算例子可驗證。
- **共用引擎的衝突**：SA-2 之後也會修改 `src/lib/case/`；`CASE_STAGES_BUILT` 是共用清單。對策：單一寫入者、階段名稱分段（§4.5）、每次修改後重跑 SA01–SA05 的驗證並確認結果不變。
- **以 `information-systems` 當「規劃中島嶼」範例的既有測試**：`tests/world-config.test.ts`、`tests/island-registry.test.ts`、`tests/network-capability.test.ts`、`tests/sa-capability.test.ts` 用它當範例，`tests/kube-capability.test.ts` 斷言 `PREPARED_ISLAND_IDS` 是 `[]`。對策：MIS-0 與 MIS-1 照實改成另一個規劃中的島（例：`ux-research`），一樣嚴格（`world-config.test.ts` 的註解已記錄 CN、SA 兩次同樣的換手）。
- **MIS11 的驗證缺口**：`tests/curriculum-db.test.ts` 與 `e2e/sql.spec.ts` 只挑 `islandId === 'databases'` 的課，MIS11 的 ER 練習與 SQL 頁面不會被它們測到（`tests/curriculum-sql.test.ts` 依能力挑課，會涵蓋 SQL 部分）。對策：MIS-3 把這兩個檔案改成依能力挑課。
- **CI 的時間上限**：組合的列舉最多 4096 個子集、模擬最多 26 週 × 4 層，都很便宜；仍在 §10 的測試記錄執行時間。

## 9. 決定

### 9.1 需要產品負責人決定

1. **MIS04、MIS08 是否先不畫流程圖就發布**。建議：同意。先以步驟表（含泳道欄）、排序、週期時間與決策表發布，課文說明流程圖之後補；MD2 建好後以 1.1.0 加上 BPMN 範例與建圖練習。MD2 本身依賴 SA0 §14.1 第 2 項（結構化編輯器）與第 3 項（教學子集與較嚴格的規則）。不同意時，MIS04 之後的 17 堂都要等那兩項決定與 MD2。
2. **`case-analysis` 能否與 `sql` 同課**（改 `CASE_COMPANIONS` 與 `validateCurriculum` 的規則，影響所有 case-analysis 課能宣告的組合）。建議：現在不需要。MIS11 以 sql ＋ er-diagram 發布，OLTP／OLAP、ETL 等概念放在課文與測驗；同意時 MIS11 以 1.1.0 加上分類與排序練習。
3. **SA0 §14.1 第 1 項（program-code 與新能力同課）**：MIS 不需要，不論決定為何都不影響 MIS。只需知悉。
4. **法規內容的範圍與審稿**（MIS15、MIS16）：同意「只教原則層級、不寫條號與金額、標明不是法律意見」，並決定 MIS16 發布前是否需要具資格的人審閱。
5. **MIS 與機器學習島、SA06 之後的先後**：佇列依規則把 ML 排在能力缺口第一，MIS-0 之後 MIS 會成為「下一批」（§1.4）。先後不在本文件範圍，只需知悉。
6. （可選）**MIS13 的機率缺口**：維持藍圖不變，課文自足地說明期望值並在正文提到 AIF13；或在藍圖把 AIF13 加為 MIS13 的建議課（改藍圖資料）。建議前者。

### 9.1a 產品負責人的決定（2026-12-06）

1. **同意** MIS04、MIS08 先以步驟表（泳道欄位）、排序與決策表發布，畫圖能力（MD2）建好後再補 BPMN 圖；補圖是追蹤中的後續工作（`docs/handoff/KNOWN_ISSUES.md`）。**2026-12-09 已補上**：MIS-BPMN 批次把兩堂課升為 1.1.0，各加一張 BPMN 範例圖與一個 BPMN 建圖練習（§16）。
2. **同意** case-analysis 與 sql 暫時不同課；MIS11 以 sql ＋ er-diagram 發布。
3. **同意** MIS15–MIS16 只教原則，**條件**：附上權威來源、適用的法域與範圍、內容的檢視日期與適當的免責聲明；MIS16 標記為需要合格的專業人士審閱，在審閱真的完成之前，任何地方都不得宣稱已經審閱。
4. （知悉）MIS13 的機率缺口照本文件的建議處理：課文自己說明期望值並提到 AIF13，藍圖不改。

### 9.2 本文件已做的工程決定

- 不新增能力；MIS 的 19 堂用 case-analysis，MIS11 用 sql ＋ er-diagram。
- 新階段 CA7–CA11 都是 §17.3 形狀的加法；舊的資料與答案形狀不變，SA01–SA05 不必修改。
- 衍生欄是一組固定的二元與列運算，不做運算式語言；衍生欄算出時進位。
- 只登錄 `kpi-dashboard`；`case-study-board`、`decision-simulation`、`process-model`、`cost-calculator`、`data-explorer` 不登錄（撞名的理由同 SA0 §4.3、KUB0 §2）。
- 共同責任以分類、不以矩陣表示（矩陣的格子規則會在檢查前洩漏答案）。
- 組合練習命名為 `portfolio`（`select` 已是查詢）。
- 期望值、TCO、週期時間、應收帳款餘額用 CA1 既有的查詢表達，不另建功能。
- 圖由本站自己畫，不加圖表套件；圖的等效文字版就是資料表。
- 沒有亂數；需求序列、門檻、權重都是課程資料。
- 練習不保存、不計入進度（同所有練習）。

## 10. 驗證計畫

依 [TESTING_STATUS](../handoff/TESTING_STATUS.md) 區分各層；本文件沒有執行任何測試。

| 層級 | 測試 | 內容 |
|---|---|---|
| Vitest（Node） | `tests/case-derive.test.ts`（CA7） | 每種運算的手算值；算出時進位與後續的欄；`change` 的第一列空白；`bin` 剛好等於門檻；`rule` 查不到或矛盾是驗證錯誤；除以 0；群組排名的六種彙總與平手；`totals`；矩陣計數的值清單（A／R 同時算進兩條規則）；練習查詢 `show` 的衍生欄被拒絕 |
| Vitest（Node） | `tests/case-chart.test.ts`（CA8） | 同一輸入兩次 SVG 逐字相同；刻度；`axisFrom` 與 `visual-ratio`；不能畫沒有顯示的衍生欄；格狀檢視與規則文字版一致 |
| Vitest（Node） | `tests/case-quality.test.ts`（CA9） | 每種規則成立與不成立；正規化後的重複（全形、大小寫、空白）；閏年與不存在的日期；天數；空白只由 `required` 判斷；`rules` 練習：參考通過、寫法不同但結果相同的組合通過、漏抓與誤抓各指出資料列 |
| Vitest（Node） | `tests/case-supply.test.ts`（CA10） | §5.4 的手算例子；分享降低放大倍數；截成 0；移動平均的進位；到貨與庫存；以另一份獨立寫法交叉比對多組資料 |
| Vitest（Node） | `tests/case-portfolio.test.ts`（CA11） | §5.5 的手算例子；多個最佳組合都通過；必選、相依、互斥與預算的訊息；多個現金流量與單獨的 CA3 結果逐一相同；記錄最大列舉的執行時間 |
| Vitest（Node） | `tests/mis-capability.test.ts` | `MIS_SHAPES` 20 列逐列斷言（活動、能力、階段、† 的 `withOptional`）；未建的階段讓 `misFromBlueprint` 拋出；其他島的課被拒絕、其他建構函式拒絕 MIS 課；預備島嶼與移入 `ISLAND_IDS` 的位置；`kpi-dashboard` 綁 case-analysis；配對規則不變（case-analysis ＋ sql 仍被拒絕）；`validateCurriculum(curriculum)` 是 `[]` |
| Vitest（Node） | 既有的 `tests/case-analysis.test.ts`、`tests/sa-capability.test.ts`、`tests/devops-capability.test.ts` | 不修改、照樣通過（`sa-capability.test.ts` 中以 `information-systems` 當範例的地方照實改成另一個規劃中的島） |
| Vitest（Node） | `tests/curriculum-sql.test.ts`、`tests/curriculum-db.test.ts` | 前者已依能力涵蓋 MIS11 的 SQL（範例結果、隱藏資料集上的練習）；後者改成依 er-diagram 能力挑課，涵蓋 MIS11 的星狀綱要 |
| Vitest（Node） | 每堂已發布的 MIS 課 | 情境與練習通過 `caseContentProblems`；參考答案通過；起始狀態與每個常見錯誤失敗在宣告的規則上；發布閘門 |
| Vitest（Node） | 內容政策的小檢查 | MIS 課的文字不含四位數年份與版本號樣式（例：「v2」「第 4 版」「:2022」）；廠商與產品名稱由人工審稿 |
| Vitest（DOM） | `tests/case-board-dom.test.tsx` 擴充 | `rules` 的核取方塊名稱與結果清單；`portfolio` 的合計表隨勾選更新、檢查後的 `role="status"`；探索器的 `Stepper` 焦點與 `aria-live` |
| E2E（桌機與手機） | `e2e/case-analysis.spec.ts` | 已依「有 `content.cases` 的課」自動涵蓋 MIS：起始狀態不通過、只用鍵盤填入參考答案後通過、375 px 不水平捲動、主控台乾淨；為 `rules`、`portfolio` 補上鍵盤操作的輔助函式；首頁與課綱不載入練習程式的字串檢查加上新的規則名稱 |
| E2E | `e2e/sql.spec.ts`、`e2e/db-activities.spec.ts` | 改成依能力挑課，涵蓋 MIS11 的 SQL 練習場與 ER 建構 |
| 建置 | `next build` | 每個既有頁面的初始 JavaScript 與修改前逐檔相同；記錄練習 chunk 與探索器 chunk 的大小（§7 的目標） |
| 佇列 | `scripts/curriculum-queue.ts --check`、`scripts/course-progress.ts --check` | 每次改 `island-capabilities.json` 或發布後 |
| 真機 | 手動 | 核取方塊清單、捲動的圖、探索器在實體手機上的操作；模擬手機的 E2E 不能取代 |

撰寫單一課程時的自我檢查沿用既有流程：一個課程檔一個撰寫者，在私人副本以暫時測試（`LESSON=MISxx`）跑上述內容加發布閘門，不提交；整合者重跑全部驗證並逐題校對測驗（[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §5）。

## 11. 實作時會改動的既有規則與測試（預告）

- `src/content/curriculum/schema.ts`：預備島嶼與 `MIS` 前綴（MIS-0）；`kpi-dashboard` 活動（MIS-2）；`caseContentProblems` 新的驗證（經 `validateContent`）。配對規則不變（除非 §9.1 第 2 項同意）。
- `src/content/curriculum/lessons.ts`：`misFromBlueprint`、`MIS_SHAPES`、`MIS_STAGE_FAMILIES`；`CASE_STAGES_BUILT` 逐批加上 CA7–CA11；`SA_STAGE_FAMILIES` 的樣式放寬到兩位數。`units.ts`：`'information-systems'`。
- `src/lib/case/`：`types.ts`（新形狀、規則 id、上限）、`query.ts`（`ratio`、群組排名、`violations`、`chart`、`finance` 的 `flow`）、`check.ts`（`rules`、`portfolio`、矩陣的值清單）、`validate.ts`；新檔 `derive.ts`、`chart.ts`、`quality.ts`、`supply.ts`、`portfolio.ts`。`finance.ts` 不改算法。
- `src/components/curriculum/`：`case-lesson.tsx`、`case-tables.tsx`（顯示的衍生欄與算式、格狀決策表）、新檔 `case-chart.tsx`、`supply-explorer.tsx`、`supply-lazy.tsx`；`case-board.tsx` 的兩種新練習。
- `src/lib/sql/datasets.ts`：`warehouse`、`warehouse-b`（MIS-3）。
- `src/content/world/activities.ts`：`kpi-dashboard` 的 `PLANNED` 與 `IMPLEMENTED_TEXT`。
- 測試：§10 的新檔；`tests/kube-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 斷言（MIS-0 改為 `['information-systems']`，MIS-1 改回 `[]`）；以 `information-systems` 當範例的 `world-config`、`island-registry`、`network-capability`、`sa-capability` 改用另一個規劃中的島；`curriculum-db.test.ts`、`e2e/sql.spec.ts`、`e2e/db-activities.spec.ts` 改依能力挑課。
- 文件：`docs/curriculum/data/island-capabilities.json`、`AUTONOMOUS_CURRICULUM_PROGRESS.md`（重新產生）、[COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md) §2 的學科表加一列 MIS、[LESSON_CONTENT_SCHEMA](LESSON_CONTENT_SCHEMA.md) 的新欄位、新的 `docs/curriculum/INFORMATION_SYSTEMS_ISLAND.md`（MIS-1，同 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)）、SA0 §6.6 加一行指向本文件。

## 12. 沒有把握的地方

- 衍生欄「算出時進位」與財務「最後才進位」並存，學習者是否會混淆；寫 MIS07、MIS09 時以課文例子確認，必要時改成一律最後進位（只影響 CA7，資料形狀不變）。
- CA8 的圖在 360 px 寬時，24 個類別的標籤是否還讀得到；MIS-2 以實際頁面確認，可能把上限降到 12 或改成橫向長條。
- `kpi-dashboard` 是否值得登錄成自己的活動，或直接用 `case-analysis`；登錄的好處是 `/learn` 的活動清單有對應的文字說明，代價是多一個名稱。
- MIS11 以 ER 建構表示星狀綱要時，ER 的詞彙（實體、關係、多重性）能否說清楚事實表的粒度與代理鍵；可能需要在課文多一段對照，或之後替 ER 建構加一個「維度模型」的說法。
- 長鞭效應以全距衡量是否足夠；若審稿認為需要變異數，CA10 可以多一個精確的變異數指標（資料形狀不變）。
- MIS16 的法規比較在原則層級是否仍有足夠的教學價值；取決於 §9.1 第 4 項。

## 13. MIS-0 實作紀錄

> 2026-12-04。範圍依 MIS-0 的任務說明：§4.4 的登錄，與 `MIS_SHAPES` 中「階段已建、不需要負責人決定」的列。**沒有做**：任何引擎階段（CA7–CA11）、`kpi-dashboard` 活動（CA8 時登錄）、`MIS_SHAPES` 的 MIS04–MIS20、課程內容、`activities.ts`、3D、`mapState`、GLB、旗標與套件。島嶼**沒有**移入 `ISLAND_IDS`，沒有頁面，世界地圖上仍是規劃中。

### 13.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/content/curriculum/schema.ts` | `PREPARED_ISLAND_IDS = ['information-systems']`、`LessonPrefixWritten` 加 `'MIS'`、`ISLAND_PREFIX['information-systems'] = 'MIS'`；能力、活動（`CASE_ACTIVITIES`、`CAPABILITY_ACTIVITY`）與配對規則都不變 |
| `src/content/curriculum/units.ts` | `'information-systems': []`（單元隨 MIS-1 的課加入） |
| `src/content/curriculum/lessons.ts` | `MIS_SHAPES`（MIS01–MIS03）、`misFromBlueprint`、`MIS_STAGE_FAMILIES`；`SA_STAGE_FAMILIES` 的 `/^CA\d$/` 放寬為 `/^CA\d+$/`（CA10、CA11 是兩位數，SA 的列不受影響）；`CASE_STAGES_BUILT` 仍是 CA1–CA3，註解註明 SA 與 MIS 共用 |
| `docs/curriculum/data/island-capabilities.json` | `information-systems` 改為 `prepared`，capability 寫實際內容，note 寫明 MIS04 起等的東西 |
| `docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md`、`docs/curriculum/COURSE_PRODUCTION_PROGRESS.md` | 以 `scripts/curriculum-queue.ts`、`scripts/course-progress.ts` 重新產生 |
| 測試 | 新增 `tests/mis-capability.test.ts`；`tests/devops-capability.test.ts`、`tests/kube-capability.test.ts`、`tests/llm-capability.test.ts`、`tests/sa-capability.test.ts` 的 `PREPARED_ISLAND_IDS` 由 `[]` 改為 `['information-systems']`（同樣嚴格） |

### 13.2 `MIS_SHAPES` 與 `misFromBlueprint`

| 課 | 藍圖活動 | 課程活動 | 能力 | 階段 |
|---|---|---|---|---|
| MIS01 資訊系統與組織 | case-study-board | `case-analysis` | case-analysis | CA1 |
| MIS02 資訊系統的類型 | case-study-board | `case-analysis` | case-analysis | CA1 |
| MIS03 資訊系統策略與競爭優勢 | decision-simulation | `case-analysis` | case-analysis | CA1、CA2 |

- 寫法與 `saFromBlueprint` 相同：`misFromBlueprint('MIS01', 摘要, 分鐘)`。標題、目標、概念、難度、先修與建議課取自 `planning-data.json`；得到 `capabilities: ['case-analysis']`、`activity: 'case-analysis'`、`visualization: 'none'`、`apcs: ['none']`、`status: 'complete'`、`version: '1.0.0'`。
- 拋出的情況（訊息與 SA 同一套）：不是 MIS 的課（「… is not a management information systems lesson of the blueprint」）；沒有列或藍圖活動不符（「MIS04: no information-systems lesson shape for the blueprint activity process-model」）；活動未登錄（例：之後的 `kpi-dashboard` 列在 CA8 之前）；階段未建（「MIS06: the case-analysis stage CA7 is not built yet (the lesson needs …)」，兩位數的 CA10 與 `model-diagram` 的 MD2 也一樣）；`withOptional` 但這一列沒有可選能力。
- MIS04、MIS05 沒有列：MIS04 等 §9.1 第 1 項（先不畫流程圖就發布）的決定；MIS05 本身只要 CA1、CA2，但編號即位置，跟著 MIS04 等。MIS06 起另等 CA7–CA11（§6）。之後每一堂是 `MIS_SHAPES` 多一列。
- 撰寫限制沿用 SA0 §17.7（純數字字串、`cell` 恰好一列、`rank` 不平手、常見錯誤要寫 `rule` 等）。

### 13.3 與設計不同的地方

- **只有三列**（設計 §3.1 是 20 列、§6 的 MIS-1 是 MIS01–MIS05）：依任務說明，只放階段已建而且不需要負責人決定的列。
- **`MisShape` 沒有 `optionalStages`**（§3.1 的示意）：只有 MIS04、MIS08 的 † 需要，與那兩列一起加，現在加會是沒有測試的程式。
- **`MIS_STAGE_FAMILIES` 就是 `SA_STAGE_FAMILIES`**（同樣兩族：`CA\d+` 對照 `CASE_STAGES_BUILT`，`MD\d` 的已建清單是空的），不另寫一份。
- **以 `information-systems` 當「規劃中島嶼」範例的既有測試不必改**（§8、§11 預告要換成另一座島）：預備島嶼在世界地圖上仍是規劃中（`getIsland('information-systems')` 的 `status` 是 `planned`），`validateCurriculum` 也照樣以「is prepared for authoring, not a curriculum island yet」拒絕它的課，所以 `world-config`、`island-registry`、`network-capability`、`sa-capability`、`regional-world`、`world-paths` 的這些地方未修改且通過。MIS-1 把島嶼移入 `ISLAND_IDS` 時才需要換（例：`ui-design`）。
- **佇列的「下一批」是 MIS01–MIS05**：`scripts/curriculum-queue.ts` 一批取 5 堂、不讀 `MIS_SHAPES`。現在能寫的只有 MIS01–MIS03，`island-capabilities.json` 的 note 寫明；不為此改佇列的規則。

### 13.4 MIS-1 要做的

把 `information-systems` 移入 `ISLAND_IDS`（`systems-analysis` 之後）並寫入 `lessons.ts` 的 `outlines`、加單元；`PREPARED_ISLAND_IDS` 改回 `[]`，上述五個測試跟著改；以 `information-systems` 當規劃中範例的測試改用另一座規劃中的島；`island-capabilities.json` 依 §4.4 改回 `missing` 並寫明缺的階段；新增 `docs/curriculum/INFORMATION_SYSTEMS_ISLAND.md`。

### 13.5 驗證紀錄

2026-12-04，在任務指定的副本上（不是 Git 工作目錄；沒有 Git 操作、沒有新增或升級套件）。沒有 `next build`、E2E 或真機：預備島嶼沒有頁面，使用者看得到的東西都沒有改。

| 檢查 | 結果 |
|---|---|
| `tests/mis-capability.test.ts`（新） | 11 項（登錄與前綴、沒有新能力或活動、MIS 課可通過 `validateContent` 與發布閘門但 `validateCurriculum` 只以「預備中」拒絕它；`MIS_SHAPES` 逐列與藍圖的標題、目標、先修；MIS04、MIS05、MIS06、MIS20 沒有列；CA7、兩位數的 CA10、MD2、未登錄的 `kpi-dashboard` 與未知階段各自拋出；其他島的課被拒絕、其他建構函式拒絕 MIS 課；20 堂都是沒有頁面的大綱、島嶼在世界上仍是規劃中、`case-analysis` 仍只有 SA01–SA05、`validateCurriculum(curriculum)` 是 `[]`），另有共用的終端機課預先驗證 69 項 |
| 完整 Vitest（JDK 在 PATH） | 180 個檔案全部通過：5,557 項通過、9 項跳過（既有的跳過） |
| 路由快照 | `tests/route-contract.test.ts` 未修改且通過，`tests/__snapshots__/` 的兩個快照檔沒有被改寫（修改時間不變） |
| `tsc --noEmit` | 通過 |
| ESLint（整個副本） | 0 個錯誤；12 個警告都在這次沒有改動的檔案（既有），改動與新增的檔案 0 個警告 |
| `curriculum-queue.ts --check`、`course-progress.ts --check` | 修改前都是最新；`island-capabilities.json` 改為 `prepared` 後重新產生，兩個 `--check` 都通過。佇列的「下一批」由「沒有能力已備妥的島嶼」變成管理資訊系統島 MIS01–MIS05（解鎖其他島 0 堂）；能力缺口第一仍是機器學習島 |

### 13.6 MIS-1（2026-12-04，批次 64）

- 依 §13.4：`information-systems` 移入 `ISLAND_IDS`（`systems-analysis` 之後），`PREPARED_ISLAND_IDS` 改回 `[]`；`lessons.ts` 的 `informationSystems` 以 `misFromBlueprint` 寫入 MIS01–MIS03（45、50、55 分），`units.ts` 兩個單元（資訊系統與組織 MIS01–MIS02、策略與競爭優勢 MIS03）；新增 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)。
- 引擎、練習與活動都沒有修改：`case-analysis` 活動的課程由 SA01–SA03 與 MIS01–MIS03 共用（`getActivity('case-analysis').subjects` 是 `systems-analysis`、`information-systems`），`CASE_STAGES_BUILT` 仍是 CA1–CA3，`kpi-dashboard` 仍等 CA8。
- `island-capabilities.json` 依 §4.4 改回 `missing`（MIS04 起沒有 `MIS_SHAPES` 的列），重新產生的佇列不會把 MIS04 列為可撰寫。
- 以 `information-systems` 當「規劃中島嶼」範例的測試改用其他規劃中的島（`ui-design`、`cloud-infrastructure`）；程式與資訊群島已沒有規劃中的島，按區域檢查的測試改為斷言這件事（同 FE-5 之後的網頁區）。`e2e/case-analysis.spec.ts` 依資料涵蓋所有已發布的 case-analysis 課（SA 與 MIS）。
- `mapState` 仍是 `'planned'`；沒有改 3D、GLB、座標、相機、旗標、考試引擎或題庫。

### 13.7 MIS-2（2026-12-06，批次 65）

- 依 §9.1a 第 1 項（產品負責人同意 MIS04、MIS08 先以步驟表發布）：`MIS_SHAPES` 加上 MIS04（`process-model`，CA1、CA2）與 MIS05（`cost-calculator`，CA1、CA2）兩列；`lessons.ts` 的 `informationSystems` 以 `misFromBlueprint` 寫入 MIS04、MIS05（55、60 分），`units.ts` 新增單元「流程與 IT 基礎建設」（MIS04–MIS05）。
- **MIS04 以有泳道欄的步驟表、排序與決策表發布，沒有 BPMN 圖**；課文說明 BPMN 是業界常用的畫法、之後的版本會加上。MD2 建好後替 MIS04（與 MIS08）補上 BPMN 範例與建圖練習，是追蹤中的後續工作（`docs/handoff/KNOWN_ISSUES.md`）。
- 引擎、練習與活動都沒有修改：`CASE_STAGES_BUILT` 仍是 CA1–CA3，`case-analysis` 活動的課程是 SA01–SA05 與 MIS01–MIS05；`e2e/case-analysis.spec.ts` 依資料涵蓋 MIS04、MIS05 的每個練習。
- `island-capabilities.json` 維持 `missing`：MIS06 起等 CA7–CA11，還沒有 `MIS_SHAPES` 的列。
- `mapState` 仍是 `'planned'`；沒有改 3D、GLB、座標、相機、旗標、考試引擎或題庫。

## 14. CA7、CA9、CA8 實作紀錄（2026-12-06）

> 2026-12-06，MIS-3a。範圍依任務說明：只做引擎，**沒有寫任何課**。建了 `case-analysis` 的三個階段 CA7（衍生欄與彙總）、CA9（資料品質規則）、CA8（圖表與格狀決策表），登錄 `kpi-dashboard` 活動，`MIS_SHAPES` 加上 MIS06–MIS09 四列，`CASE_STAGES_BUILT` 是 CA1、CA2、CA3、CA7、CA8、CA9。**沒有做**：CA10、CA11（MIS10 起仍無法建構）、課程內容、`units.ts`、`ISLAND_IDS`、3D、`mapState`、GLB、旗標與套件。`island-capabilities.json` 只改 note，`status` 維持 `missing`，由負責人決定。既有的課（SA01–SA06、MIS01–MIS05、UI01–UI03 的個案部分）畫出與檢查都和之前相同：每個新欄位都是可選的，沒有用到新部分的課文字也不變。

### 14.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/case/types.ts` | `CaseTable` 加 `derive`、`totals`、`key`；`Operand`、`DerivedColumn`、`CaseTotal`、`QualityRule`、`CaseChart`；`DecisionTable.grid`；`CaseScenario.charts`、`rules`；`rank` 加 `group`、`agg`（`GROUP_AGGREGATES`），`by` 在 `count` 時可省略；新查詢 `ratio`、`violations`、`chart`；矩陣 `count` 的 `value` 可以是清單；新練習 `rules`；`CASE_RULES` 加 `rules.missed`、`rules.extra`、`rules.too-many`；`CASE_LIMITS` 加 `derivedColumns: 6`、`chartCategories: 24`、`chartSeries: 4`、`qualityRules: 12` |
| `src/lib/case/derive.ts`（新，156 行） | CA7：依序算出衍生欄（`deriveTable`，冪等）、`resolveScenario`（整個情境的表格算好）、`derivedText`（算式的文字）。沒有頂層的函式呼叫（§7） |
| `src/lib/case/quality.ts`（新，119 行） | CA9：每種規則抓到的資料列（`ruleViolations`、`caughtRows`）、`rowKeys`、整數天數的日期（`dayNumber`，不用 `Date`）、簡化的 Email 規則、規則的文字（`qualityRuleText`） |
| `src/lib/case/chart.ts`（新，100 行） | CA8：圖的幾何（純函式 `chartGeometry`：好讀的刻度 `niceStep`、類別寬度、長條與折線的座標、數字標籤、截斷軸的註記）、`chartCaption`、`chartName` |
| `src/lib/case/validate-stages.ts`（新，190 行） | 三個階段的形狀檢查：`stageScenarioProblems`（衍生欄、合計、鍵、規則庫、圖、格狀決策表）、`stageQueryProblems`（新查詢的小數位數與規則、不可問顯示的衍生欄）、`rulesExerciseProblems`、`queryColumns` |
| `src/lib/case/query.ts`（233 行） | 未算的衍生欄表格會拋出（`tableById`）；空白的格子；`ratio`、`violations`、`chart` 查詢；群組排名；`count`、`sum` 以精確的值相加 |
| `src/lib/case/check.ts`（241 行） | `rules` 練習的檢查（`checkRules`）、參考答案與答案鍵；矩陣計數的值清單；`CASE_UNIT` 加「位、家、單、杯、箱」 |
| `src/lib/case/validate.ts`（205 行） | 先算好情境（`resolveScenario`）再驗證練習；接上三個階段的檢查；圖的 id 不重複；格狀決策表的限制（14.4） |
| `src/components/curriculum/case-chart.tsx`（新，93 行）、`case-chart.module.css`（新） | 伺服器元件：`CaseChartView`（SVG，`role="img"`，`figcaption` 是文字版）、`DecisionGridView`（格狀決策表與逐條規則的文字版）、`QualityRulesView`（規則庫的表格） |
| `src/components/curriculum/case-tables.tsx` | 不顯示的衍生欄不畫；顯示的衍生欄標題加「（算出）」（`COMPUTED`） |
| `src/components/curriculum/case-lesson.tsx` | 情境先算好再畫：表格、算式與合計的文字（`TableNotes`）、圖、規則庫、格狀或一般的決策表；練習列出它用到、頁面沒有顯示的衍生欄與算式；`rules` 的參考解答；`caseExerciseNotice`（有 `rules` 練習的課才多一句 `RULES_EXERCISE_NOTICE`） |
| `src/components/curriculum/case-board.tsx`、`case-board.module.css` | `rules` 練習：有 `legend` 的原生核取方塊，每個以規則的 `label` 命名、以 `aria-describedby` 連到「維度：檢查」，下方寫已選幾條；標籤至少 44 px 高 |
| `src/components/curriculum/database-lesson.tsx` | 練習說明改用 `caseExerciseNotice(cases)`（沒有 `rules` 練習時就是原本的 `CASE_EXERCISE_NOTICE`） |
| `src/content/curriculum/schema.ts` | `LESSON_ACTIVITIES` 在 `requirements-board` 之後加 `kpi-dashboard`；`CAPABILITY_ACTIVITY['kpi-dashboard'] = 'case-analysis'`；`CASE_ACTIVITIES` 三個 |
| `src/content/world/activities.ts` | `PLANNED['kpi-dashboard'] = ['T1', ['preset', 'parameters']]`；`IMPLEMENTED_TEXT['kpi-dashboard']` 是 §7 的文字（第一堂完成的課用它時才生效，之前是規劃中、0.1.0） |
| `src/content/curriculum/lessons.ts` | `CASE_STAGES_BUILT` 加 CA7、CA8、CA9；`misLesson` 可指定活動；`MIS_SHAPES` 的 MIS06–MIS09（14.3） |
| `docs/curriculum/data/island-capabilities.json`、`docs/planning/AUTONOMOUS_CURRICULUM_PROGRESS.md` | `information-systems` 的 note；進度檔以 `scripts/curriculum-queue.ts` 重新產生（只有這段 note 不同） |
| 測試 | 新增 `tests/case-derive.test.ts`、`tests/case-quality.test.ts`、`tests/case-chart.test.tsx`、`tests/case-mis-dom.test.tsx`、測試課 `tests/support/case-mis-fixture.ts`；修改 `tests/mis-capability.test.ts`、`tests/sa-capability.test.ts`、`tests/ui-capability.test.ts`、`tests/model-capability.test.ts`（14.7）；`e2e/case-analysis.spec.ts` 加 `rules` 練習的鍵盤輸入、以算好的情境算參考答案、首頁與課綱不載入的字串多兩個 |

### 14.2 新的形狀（最小的例子）

**CA7 衍生欄**（`derive`，依序算出，後面的欄可以用前面的；`show` 的欄畫在表上，標題加「（算出）」，算式寫在表格下方）：

```ts
{ id: 'monthly', title: '中山店月報', head: ['月份', '營收（萬元）', '成本（萬元）'], numeric: ['營收（萬元）', '成本（萬元）'], rows: [...],
  derive: [
    { name: '毛利（萬元）', op: 'sub', a: { column: '營收（萬元）' }, b: { column: '成本（萬元）' }, decimals: 0, show: true },
    { name: '毛利率（%）', op: 'div', a: { column: '毛利（萬元）' }, b: { column: '營收（萬元）' }, percent: true, decimals: 1 },
    { name: '月增率（%）', op: 'change', a: '營收（萬元）', mode: 'growth', decimals: 1 },      // 第一列空白
    { name: '累計營收（萬元）', op: 'cumulative', a: '營收（萬元）', decimals: 0, show: true },
  ] }
{ name: '店員（人）', op: 'div', a: { column: '營收（萬元）' }, b: { value: '25' }, decimals: 0, round: 'up' }   // 無條件進位
{ name: '差距（萬元）', op: 'abs', a: { column: '差額（萬元）' }, decimals: 0 }
{ name: '等級', op: 'bin', a: '達成率（%）', bins: [{ min: '100', label: '3' }, { min: '90', label: '2' }, { min: '0', label: '1' }] }
{ name: '族群', op: 'rule', table: 'segments', inputs: { r: 'R分', f: 'F分' } }   // 以決策表查出動作的標籤
```

**CA7 合計**：`totals: [{ column: '機率', group: '方案', equals: '1' }]`（驗證；頁面寫「每個「方案」的「機率」合計為 1。」）。**`ratio`**：`{ query: 'ratio', of: { query: 'cell', … '付款完成' }, to: { query: 'cell', … '造訪' }, percent: true, decimals: 1 }` → 3.0%。**群組排名**：`{ query: 'rank', table: 'branches', by: { column: '營收（萬元）' }, order: 'desc', label: '地區', group: '地區', agg: 'range', position: 1 }`；`agg: 'count'` 不需要 `by`。**矩陣的值清單**：`{ rule: 'count', label: '每項工作恰好一個 A（A／R 也算）', per: 'row', value: ['A', 'AR'], min: 1, max: 1 }`。

**CA9 規則庫**（`rules`，情境層級；表格要有 `key` 才能逐列列出）：

```ts
{ id: 'phone-required', label: '電話必填', dimension: '完整性', table: 'crm', column: '電話', check: 'required' }
{ id: 'email-unique', label: 'Email 不重複', dimension: '唯一性', table: 'crm', column: 'Email', check: 'unique', normalize: true }
{ id: 'age', label: '年齡在 0 到 120 之間', dimension: '正確性', table: 'crm', column: '年齡', check: 'range', min: '0', max: '120' }
{ id: 'phone-digits', label: '電話是十位數字', dimension: '有效性', table: 'crm', column: '電話', check: 'format', format: 'digits', length: 10 }
{ id: 'shop', label: '門市代碼存在', dimension: '一致性', table: 'crm', column: '門市代碼', check: 'in', ref: { table: 'shops', column: '代碼' } }
{ id: 'erp-phone', label: '電話與 ERP 相同', dimension: '一致性', table: 'crm', column: '電話', check: 'same-as', ref: { table: 'erp', key: '編號', column: '電話' } }
{ id: 'fresh', label: '一年內更新過', dimension: '時效性', table: 'crm', column: '最後更新', check: 'not-older', days: 365, asOf: '2026-11-30' }
// 另有 one-of（values）、format 的 email 與 date
```

**`violations`**：`{ query: 'violations', table: 'crm', rules: ['email-unique'], metric: 'rows' }` → 不分順序的清單（C001、C004）；`metric: 'count'` 是違反的列數、`'passing'` 是通過所有規則的列數（預設單位「筆」，可寫 `unit`）。**`rules` 練習**：`{ kind: 'rules', table: 'crm', bank: ['phone-required', 'phone-digits', 'age', 'city', 'shop'], reference: ['phone-required', 'phone-digits'], max: 3 }`，答案是規則 id → `'yes'`。

**CA8 圖**（`charts`，情境層級）與 **`chart` 查詢**、**格狀決策表**：

```ts
{ id: 'cut', title: '營收（截斷的數值軸）', table: 'monthly', kind: 'bar', x: '月份', series: ['營收（萬元）'], axisFrom: '100', highlight: ['1月', '6月'] }
{ id: 'trend', title: '營收與成本的走勢', table: 'monthly', kind: 'line', x: '月份', series: ['營收（萬元）', '成本（萬元）', '毛利（萬元）'] }
{ query: 'chart', chart: 'cut', metric: 'visual-ratio', a: '6月', b: '1月', decimals: 2 }   // （160 − 100）÷（120 − 100）＝ 3.00倍；actual-ratio 是 1.33倍
{ id: 'segments', title: 'RFM 族群（本課的教學模型）', grid: true, conditions: [r, f], actions: [...], rules: [...] }   // 列是第一個條件、欄是第二個
```

### 14.3 `MIS_SHAPES` 的 MIS06–MIS09

| 課 | 藍圖活動 | 課程活動 | 能力 | 階段 |
|---|---|---|---|---|
| MIS06 資料治理與資料品質 | data-explorer | `case-analysis` | case-analysis | CA1、CA7、CA9 |
| MIS07 電子商務與數位平台 | kpi-dashboard | `kpi-dashboard` | case-analysis | CA1、CA7、CA8 |
| MIS08 企業資源規劃 ERP | process-model | `case-analysis` | case-analysis | CA1、CA2 |
| MIS09 顧客關係管理 CRM | kpi-dashboard | `kpi-dashboard` | case-analysis | CA1、CA2、CA7、CA8 |

- `data-explorer` 不登錄（§4.3：機器學習島也用這個名字），MIS06 用 `case-analysis` 活動。MIS08 和 MIS04 一樣以步驟表發布，†（MD2 的 BPMN）沒有 `optional`，`withOptional` 會拋出，等 MD2。
- MIS10 起沒有列，`misFromBlueprint('MIS10')` 照舊拋出「no information-systems lesson shape」；`tests/mis-capability.test.ts` 逐一斷言 MIS10–MIS20。

### 14.4 與 §5 不同的地方

- **衍生欄在伺服器算好**：`case-lesson.tsx` 以 `resolveScenario` 算出每個衍生欄，再把算好的情境交給練習；`derive.ts` 因此不在練習的 chunk。查詢遇到沒算好的表格會拋出（「has derived columns to compute first」），驗證器也是先算好再檢查練習。
- **`decimals` 只在算術的衍生欄**（`add`、`sub`、`mul`、`div`、`abs`、`change`、`cumulative`）；`bin` 與 `rule` 產生標籤，沒有小數位數（§5.1 的示意把它放在所有種類上）。
- **空白會傳遞**（§5.1 說只有 `change` 的第一列是空白）：運算元空白時結果也是空白（例：以月增率再算的欄、`bin`、`rule` 的輸入）。空白不參與加總、排名、計數的數值條件（數值比較不成立），`cell` 選到空白是錯誤（「selects a blank cell」）；圖的序列不能有空白。
- **`ratio` 的分子與分母**可以是 `cell`、`sum`、`count`，另外加上 `violations` 的 `count`、`passing`（完整率、通過率）；`violations` 多一個可選的 `unit`。
- **`totals` 也寫在頁面上**（§5.1 只做驗證）：表格下方的算式清單多一行合計，學習者看得到限制。
- **品質規則只檢查作者寫的欄**，不檢查衍生欄；`same-as` 要求被檢查的表有 `key`，參照表的鍵不重複；`unique` 的正規化就是 `src/lib/answers/match.ts` 的 `normWord`（NFKC、去頭尾空白、連續空白當一個、不分大小寫）。
- **`rules` 練習的驗證**：規則庫 2–12 條、不重複；參考規則各一次而且在規則庫裡；至少一條干擾規則；參考規則抓到部分但不是全部的列（所以什麼都不選一定失敗）；`max` 是參考規則數到規則庫數之間的整數。檢查依序：`rules.too-many`（「選了 4 條規則，最多 3 條。」），每一筆漏抓的列 `rules.missed`（「「C002」有問題，但選的規則沒有抓到。」），每一筆誤判的列 `rules.extra`（「「C004」沒有問題，卻被「年齡在 0 到 120 之間」抓到。」，說出抓到它的規則）。
- **格狀決策表不出題**（§5.2 說留白的格子顯示「？」）：格子由完整的表算出，留白會被格子洩漏，所以決策表練習不能用格狀的表（「is drawn as a grid, which shows the blanks」），`rule`、`decision` 查詢也不能問格狀的表（「whose grid shows the answer」）；顯示的 `rule` 衍生欄所查的決策表被練習留白時也拒絕（那一欄逐列洩漏動作）。格狀的表恰好兩個條件。
- **`chart` 查詢在 `query.ts` 算**（不匯入 `chart.ts`）：起點是 `axisFrom`（預設 0）；圖有多個序列時必須寫 `series`；分母在起點（`visual-ratio`）或是 0 時是錯誤。單位固定「倍」。
- **數字標籤**只畫在單一序列的長條圖上；折線與多個序列不標數字（避免重疊），數字見同一頁的表格。序列以實心、斜線、圓點、格紋（長條）或實線、虛線、點線、長短線（折線）與圓點、方塊、三角形、菱形區分；標出的類別是斜線底色加 ★，`figcaption` 以文字寫出每個序列的樣式（就是圖例）。
- **練習說明**：只有含 `rules` 練習的課，練習區的說明多一句「選規則的練習比較你選的規則抓到的資料列和有問題的資料列…」；其他課的說明一字不變（`tests/paired-lesson-dom.test.tsx` 未修改且通過）。
- **練習列出它用到的隱藏欄**：題目下方「這題用到「…」沒有列出的欄，依下面的規則自己算：」，連同它們所依賴的隱藏欄（例：問「等級」時也列出「達成率」）。

### 14.5 給 MIS06–MIS09 作者的限制

共通：每個衍生欄在算出時依自己的小數位數四捨五入一次（一半往正無限大，例：−4.545… 取一位是 −4.5），之後的欄與查詢用進位後的值；`ratio` 只在最後進位一次。每張表最多 6 個衍生欄、50 列；練習**只能問沒有顯示的衍生欄**（顯示的答案已在頁面上）；`mul`、`div` 只有兩個運算元，多個因子相乘要分成幾欄（會算進 6 欄的上限）；百分比欄是乘過 100 的數字，再拿來相乘要先除以 100（`div` 的 `{ value: '100' }`）。教學公式（§5.6）與門檻要在課文寫成本課固定的規則；數字都是示意數字。

- **MIS06**（CA1、CA7、CA9）：可以出——職責分類（`classify`）；每個維度違反的列（`violations` 的 `rows`，不分順序）與筆數；完整率（`ratio`：`count` 有值的列 ÷ `count` 全部，或 `violations` 的 `passing`）；選規則（`rules`）；CRM 與 ERP 不一致的鍵（`same-as`）；主資料管理與資料生命週期的排序（`order`）。限制：規則庫最多 12 條；格式只有本站簡化的 Email、`YYYY-MM-DD` 日期與數字（課文要說明不是完整標準）；**空白只由必填判斷**，其他規則跳過空白；`not-older` 不判斷不存在的日期；`same-as` 對不到的鍵不算違反（那是 `in` 的事）。
- **MIS07**（CA1、CA7、CA8，活動 `kpi-dashboard`）：可以出——模式與網路效應的分類；漏斗的逐步轉換率（`change` 的 `ratio`）、流失最嚴重的階段（`rank` 由小到大，第一列空白不參與）、整體轉換率（`ratio`）；CTR、CPC、CPA、ROAS（`div` 的衍生欄，共 4 欄）與最佳通路（`rank`）；漏斗長條圖（範例）與截斷數值軸的 `chart` 查詢。限制：圖只有長條與折線，最多 24 個類別、4 個序列，序列是作者寫的欄或顯示的衍生欄，沒有圓餅圖、堆疊、雙軸；圖的數字就是表格的數字。MIS07 完成並發布時 `kpi-dashboard` 自動變成已實作（1.0.0），文字版說明已寫好。
- **MIS08**（CA1、CA2）：不需要新階段；排序、分類、矩陣（數量規則現在可以算一組值，例：新增或更新都算）、`table` 的 `cell` 加 `where`、應收帳款的 `weights`、決策表、`rank` 的 `product`。BPMN 等 MD2。
- **MIS09**（CA1、CA2、CA7、CA8，活動 `kpi-dashboard`）：可以出——R、F、M 以 `bin` 分級，再以 `rule` 查決策表得到族群；各族群人數（`count`）、某族群的顧客（`select`）；族群依人數或平均金額排名（`rank` 的 `group`、`agg`）；CLV 以衍生欄相乘（四個因子要三欄）；月流失率（`ratio`）；保留方案的決策表練習；流失率折線圖（範例）。限制：族群的決策表若畫成格狀就不能出成決策表練習，也不能問它的 `rule` 查詢；決策表練習留白的表，不能被顯示的 `rule` 衍生欄使用。

### 14.6 頁面與載入

- 圖、格狀決策表、規則庫與算式都在伺服器畫，沒有用戶端程式；`chart.ts`、`derive.ts`、`validate-stages.ts` 不在任何用戶端 chunk（以各自獨有的訊息字串搜尋 `.next/static/chunks` 確認）。圖在 `ScrollTable`（`role="region"`、可用鍵盤聚焦）裡，以 `viewBox` 縮放到原寬的四分之三（至少 320 px）後在框內捲動。
- `rules` 練習與新的查詢（`ratio`、`violations`、`chart`、群組排名）在練習的 chunk：數值題在瀏覽器裡以 `caseQueryValue` 算出答案再比對，所以用到的查詢都要在那裡；`quality.ts` 也在（`rules` 練習要它）。
- 圖的 CSS（`case-chart.module.css`，15 條規則、932 位元組）是伺服器元件的 CSS module，Turbopack 把它併進每頁都載入的共用樣式表（和 `curriculum.module.css` 一樣）；這是 CSS，不是 JavaScript。

**初始 JavaScript**（`next build` 預先產生的 HTML 裡 `<script src>` 的檔案合計，`tools/measure-js.mjs`；與同一副本在任何修改之前的建置比較；原始／gzip／brotli，位元組）：

| 頁面 | 修改前 | 修改後 | 差異 |
|---|---|---|---|
| `/` | 698,638／221,254／191,825（12 個檔案） | 同一批檔案、sha256 相同 | 0 |
| `/curriculum` | 661,848／206,773／179,376（11 個） | 同一批檔案、sha256 相同 | 0 |
| `/world`、`/regions/design`、`/islands`、`/learn`、`/learn/color-contrast`、`/trials` | — | 同一批檔案、sha256 相同 | 0 |
| 每一堂課的頁面（F01、WEB01、FE02、RWD01、FE10、SA01、MIS01、MIS05：同一條路由，15 個檔案） | 2,753,742／920,660／752,771 | 2,753,742／920,659／752,780 | 0／−1／＋9 |
| 練習的 chunk（延後載入，只在有練習的頁面水合後下載） | 26,968／9,615／8,380 | 35,260／12,559／10,985 | ＋8,292／＋2,944／＋2,605 |

課程頁 15 個檔案中只有一個（11,892 位元組的 `next/dynamic` 載入檔）換了檔名、大小相同：它寫著練習 chunk 的檔名（`22t9dhlk9k2sv.js` → `31t6z3h0wl6sm.js`），練習的 CSS 檔也因 `.rule` 換了檔名，所以內容的雜湊不同、壓縮後差幾個位元組；其他 14 個檔案相同。練習的 chunk 的 gzip 增加 2,944 位元組，低於 §7 的目標（8 KB）。

### 14.7 驗證紀錄

2026-12-06，在任務指定的副本上（不是 Git 工作目錄；沒有 Git 操作、沒有新增或升級套件）。

| 檢查 | 結果 |
|---|---|
| 新測試 | `tests/case-derive.test.ts` 19 項（每種衍生欄與進位、空白、冪等、錯誤；空白不參與排名與加總；`ratio`；群組的 sum、avg、min、max、count、range 與平手；`totals`；矩陣的值清單；測試課的驗證與參考答案）、`tests/case-quality.test.ts` 22 項（Email 與日期；每種規則的通過與違反；規則的文字；`violations` 的三種 metric 與錯誤；`rules` 練習的通過、missed、extra、too-many；規則 id；驗證訊息；常見錯誤依所寫的規則失敗）、`tests/case-chart.test.tsx` 12 項（刻度；長條、截斷軸、折線的座標與標籤；文字版；同一張 SVG 兩次相同；`chart` 查詢；圖與格狀決策表的驗證訊息）、`tests/case-mis-dom.test.tsx` 10 項（每個控制項原生而且有名稱；`rules` 練習以鍵盤操作、`role="status"` 的結果與重設；參考解答；圖的名稱、可捲動的區域與等效表格；合計的文字；格狀決策表；規則庫；練習列出的隱藏欄）；測試課 `tests/support/case-mis-fixture.ts`（MIS07 的大綱，用到每個新部分）通過 `validateContent` 與發布閘門，沒有登錄進課綱 |
| 修改的測試 | `tests/mis-capability.test.ts` 11 → 14 項（MIS06–MIS09 可建構、MIS10–MIS20 不行；`kpi-dashboard` 是規劃中、綁 case-analysis；測試課通過發布閘門；其餘斷言改為 CA4–CA6、CA10、CA11 未建）；`tests/sa-capability.test.ts`、`tests/ui-capability.test.ts`、`tests/model-capability.test.ts` 的 `CASE_ACTIVITIES`、`CASE_STAGES_BUILT` 與訊息加上 `kpi-dashboard`（同樣嚴格） |
| 完整 Vitest（JDK 在 PATH） | 修改前（同一副本）：188 個檔案，5,860 項通過、12 項失敗、9 項跳過。修改後：192 個檔案，5,947 項，5,917 項通過、21 項失敗、9 項跳過（多出的 66 項是新的 63 項與 `mis-capability` 的 3 項）。兩次的失敗都是同一類：(1) 三項既有的斷言失敗，修改前就有，與這次無關——`tests/model-capability.test.ts` 的「registers model-diagram with uml-designer only」（`LESSON_ACTIVITIES` 的最後一個已是 UI-1 的 `visual-hierarchy`）、`tests/ui-capability.test.ts` 的「keeps every other pair rejected」（訊息已有 `model-diagram`）與「changes no other lesson」（多了 SA06）；(2) 機器負載下超過每項 5 秒上限的逾時（修改前 9 項、修改後 18 項：共用的終端機課預先驗證 CICD13、KUB09–KUB12、KUB15，與 AIF06 的兩項 Python）。修改後逾時的 7 個檔案單獨重跑：685 項中只有上述三項既有的失敗，逾時的 18 項全部通過 |
| `tsc --noEmit` | 通過 |
| ESLint（整個副本） | 0 個錯誤；12 個警告都在這次沒有改動的檔案（既有，與 MIS-0 記錄的相同），改動與新增的檔案 0 個警告 |
| `next build` | 第一次就通過 |
| `e2e/case-analysis.spec.ts`（Chromium，桌面 1440 px 與 iPhone 13） | 32 項全部通過：14 堂個案課的每個練習起始未通過、只用鍵盤填入參考答案後通過、375 px 不水平捲動；首頁與課綱不載入練習的程式（多檢查「規則抓到每一筆有問題的資料」與規則庫的文字） |
| `curriculum-queue.ts --check`、`course-progress.ts --check` | 修改前都是最新；改 note 後重新產生進度檔，兩個 `--check` 都通過（「下一批」仍是「沒有」，因為 status 維持 `missing`） |

**沒有驗證的**：沒有 MIS06–MIS09 的頁面（還沒有課），所以新部分的版面只在 jsdom 與伺服器的 HTML 測過，沒有在瀏覽器量 375 px 的圖、也沒有真機；第一堂用到圖的課（MIS07）發布時要做。

### 14.8 練習板的載入（水合）

> 2026-12-07，在任務指定的副本上（沒有 Git 操作、沒有新增或升級套件）。

**問題**：練習板（`CaseExerciseBox`，`case-board.tsx`）由 `case-lazy.tsx` 的 `next/dynamic` 載入，也在伺服器畫出，所以 React 水合（hydrate）之前，學習者就看得到控制項。UI-1 的 Production E2E 發現水合前按「檢查」沒有反應；第一次修正以 `useHydrated()`（`useSyncExternalStore`：在伺服器與水合時是 false，之後是 true）停用「檢查」與「重設」。還剩兩個問題：(1) 水合前仍能選選項、打字或勾選，畫面顯示學習者的選擇，React 卻保留自己的起始狀態，「檢查」檢查的不是畫面上的答案；(2) 載入很慢或練習的 chunk 下載失敗時，學習者只看到不能用的控制項，沒有任何說明。

**fieldset**：所有作答控制項、數字單位的說明與按鈕列包在同一個 `<fieldset disabled={!hydrated}>` 裡。停用的 fieldset 會停用裡面每一個控制項（選單、輸入框、核取方塊、選項按鈕、上移／下移、「檢查」與「重設」，巢狀的 fieldset 也一樣），所以水合前不能作答；兩個按鈕不再各自寫 `disabled`。`role="status"` 與「檢查結果」清單在 fieldset 外面。fieldset 的樣式是 `case-board.module.css` 的 `.controls`（`border: 0; margin: 0; padding: 0; min-inline-size: 0;`），版面不變：在 Production 建置的瀏覽器裡，14 堂個案課的 57 個練習板在 1440 px 與 375 px 下，把 fieldset 拆掉（子節點移回原處）前後，板子裡每個元素的位置與大小都相同（最大差 0 px）。

**說明**：還沒水合時，fieldset 下方有一行淡色（`.muted`）的說明「練習正在載入：載入完成前不能作答，「檢查」與「重設」也還不能使用。如果一直停在這裡，請重新整理頁面。」，fieldset 以 `aria-describedby` 指到它；水合後說明與 `aria-describedby` 都移除。伺服器的 HTML 與用戶端第一次畫的相同：說明的 id 來自 `useId`，`useHydrated` 在水合時取伺服器的值（false），水合完成後才變成 true，所以沒有水合不一致（jsdom 的 `hydrateRoot` 沒有可恢復的錯誤、保留伺服器的節點；瀏覽器裡正常載入沒有 #418）。用戶端導覽（不經水合直接掛上）時 `useHydrated` 一開始就是 true，說明不會出現。

**載入失敗**：`case-lazy.tsx` 的 loader 接住失敗的 `import()`，改成回傳 `CaseBoardFailed`（與練習板相同的 props 型別）：`<div role="alert">` 寫「這個練習沒有載入成功（可能是網路中斷）。」，加一個原生按鈕「重新整理頁面」（`window.location.reload()`）。它在每堂課都載入的共用 chunk 裡，所以只有幾行；樣式用同一個 chunk 本來就有的 `curriculum.module.css`（`vizControls` 排成一列、`secondaryButton` 至少 44 px 高）。`React.lazy` 會記住結果，同一頁之後的練習板也都是提醒，直到重新整理。

**每個練習板一個 Suspense 邊界（負責人的決定）**：第一版沒有邊界，失敗時伺服器的練習板 HTML 與提醒不一致，最近的 Suspense 邊界是根，React 在用戶端**重畫整個頁面**（`h1` 與側欄換成新的節點；失敗得晚時，打開的 `<details>` 被關上、焦點回到 `body`）。改用 `next/dynamic` 的 `loading` 選項：`dynamic()` 傳回的元件每畫一次就包一層自己的 `<Suspense fallback={loading}>`，所以每個練習板各有一個邊界，只在 `case-lazy.tsx` 多一個選項，所有用到 `CaseExerciseBox` 的地方都有（在 `CaseExerciseView` 自己包 `<Suspense>` 效果相同，但要多改一個伺服器元件）。fallback 是一行淡色的「練習正在載入…」，`min-height: 155px`：14 堂課 57 個練習板在 1440 px 與 375 px 最矮都是 155 px（中位數 621／1,192 px），所以 fallback 不會比換上的練習板高。

**現在的行為**（Production 建置、Chromium，桌面 1440 px 與 iPhone 13）：

- **練習的 chunk 失敗**：每個練習板各自回報一次水合不一致（#418，共 5 次），經 Next.js 的 `onRecoverableError` 以 `reportError` 回報成未捕捉的錯誤（Playwright 的 `pageerror`，不是 `console.error`）；Console 另有兩次 `Failed to load resource: net::ERR_FAILED`。React 只在用戶端重畫那幾個邊界：5 個提醒都在練習裡，`h1`、側欄（`#site-sidebar`）與打開的提示的 `summary` 都是同一個節點，打開的 `<details>` 保持打開，焦點留在原來的 `summary`。捲動位置的變化不超過上方練習板縮短的高度：手機上 `scrollY` 少了 3,676 px、正好是上方三個練習板縮短的高度，提示在畫面上的位置不變（Chrome 的捲動錨定）；桌面上要看錨定的節點：探測時 `scrollY` 少 2,209 px、提示不動；E2E 時 `scrollY` 少 606 px、提示在畫面上往上 1,603 px，合計同樣是上方練習板縮短的 2,209 px（錨定的節點在被換掉的練習板裡時，錨定只做了一部分）。
- **頁面其他部分先水合**：練習的 chunk 還沒到時，練習板留在伺服器的 HTML（停用、有說明），頁面其他部分已經水合（React 已接管側欄），不再等練習的 chunk。
- **伺服器的 HTML 把練習板「外移」**：React 的串流渲染會把超過 500 位元組、而且累計超過 12,800 位元組之後才輪到的已完成邊界移到頁面後面（`react-dom/server` 的 `isEligibleForOutlining` 與 `progressiveChunkSize`），任何包住伺服器畫的練習板的 Suspense 邊界都一樣。所以預先產生的 HTML 裡，練習的位置先是 fallback，練習板的 HTML 在後面的 `<div hidden id="S:n">`，由 React 的行內程式（`$RC`）換上，不需要 JavaScript 的 chunk 或水合。實測（本機；網路降速到 400 ms、50 KB/s；有快取）：5 個練習板都在同一批、在第一次繪製（FCP）之前就換上，版面位移（CLS）是 0，從頁首或 `#exercises` 打開都一樣；但不能保證每種網路下都看不到 fallback。SA01 的 HTML（301,744 位元組）裡這部分約 1.7 KB。
- **用戶端導覽**：從 `/curriculum` 點進課程時，練習的 chunk 還沒載入，每個練習的位置先顯示 fallback，chunk 到了換成練習板，一出現就能用（不經水合，沒有「練習正在載入：…」的說明）。上一頁／下一頁也正常。
- 網路恢復後按「重新整理頁面」，練習板正常。

**測試**：

- `tests/case-board-hydration-dom.test.tsx`（jsdom，19 項；SA01 的 5 個練習——排序、兩個分類、數值、選擇——與 MIS 測試課的 `rules` 練習）：`renderToString` 的 HTML 裡 fieldset 停用、每個控制項都是 `:disabled`、「檢查」與「重設」沒有自己的 `disabled`、說明由 `aria-describedby` 指到、狀態區在 fieldset 外而且是空的；`hydrateRoot` 沒有可恢復的錯誤、沒有 `console.error`、保留伺服器的 fieldset 節點，水合後啟用、說明消失，按「檢查」宣告起始狀態未通過；`rules` 練習在水合後勾的規則就是被檢查的（全部通過）；`createRoot`（用戶端導覽）第一次畫就啟用，說明從未出現（MutationObserver）。
- `e2e/case-board-hydration.spec.ts`（Chromium，桌面 1440 px 與 iPhone 13，5 項 × 2），SA01 的課程頁：
  - **載入很慢**：CPU 降速 4 倍（`Emulation.setCPUThrottlingRate`），練習的 chunk（內容有「每一條規則都符合」）至少晚 2 秒、而且等下面的檢查做完才送出——fieldset 與「檢查」停用、說明看得到也是 fieldset 的無障礙描述、強制的點擊與在頁面裡送出的 click 事件都不改變狀態區、第一個作答的選單與每個練習板的每個控制項都停用；載入後啟用、說明消失、早先的點擊沒有被重播，用鍵盤按「檢查」宣告起始狀態未通過、焦點留在「檢查」；Console 沒有錯誤。
  - **載入失敗（晚）**：先正常載入記下 chunk 的網址；重新整理時把它攔住，等頁面其他部分水合、學習者打開第三題的提示（焦點在它的 `summary`）、版面穩定後才中止。每個練習都是提醒與按鈕、提醒都在練習裡；同一個 `h1` 與側欄節點；提示仍打開、焦點仍在 `summary`；捲動位置與提示在畫面上的移動都不超過上方練習板縮短的高度；標題、情境與「下一堂」都在；錯誤只有 `ERR_FAILED` 與每個練習板一次的 #418（`pageerror`）；移除攔截、按「重新整理頁面」後練習板正常。
  - **重新整理**；**站內連結的用戶端導覽**（點擊前設 `window.__nav = 1`，之後仍在，證明沒有整頁載入；fallback 出現過、之後消失；練習板一出現就啟用，「練習正在載入：…」的說明從未出現）；**用連結離開再上一頁／下一頁**（同一份文件還原，練習板正常）。
- `e2e/case-analysis.spec.ts` 沒有修改（仍先等「檢查」可用，Console 沒有錯誤——14 堂個案課正常載入都沒有水合錯誤）；`e2e/curriculum.spec.ts` 沒有修改。

**驗證紀錄**（加上 Suspense 邊界之後）：

| 檢查 | 結果 |
|---|---|
| `tsc --noEmit` | 通過（最後只改了 `case-lazy.tsx` 的註解，之後重跑 tsc 與 ESLint，結果相同） |
| ESLint（整個副本） | 0 個錯誤；12 個警告都是既有的（與第一版、14.7 相同），改動與新增的檔案 0 個警告 |
| Vitest：個案相關的 11 個檔案（`case-analysis`、`case-board-dom`、`case-board-hydration-dom`、`case-chart`、`case-derive`、`case-mis-dom`、`case-quality`、`mis-capability`、`paired-lesson-dom`、`sa-capability`、`ui-capability`） | 377 項全部通過。加邊界之前的完整 Vitest：193 個檔案、5,966 項，5,949 項通過、8 項失敗、9 項跳過（既有的 trials 項目）；8 項失敗都是機器負載下超過每項 5 秒上限的逾時（`highlight` 的 C++ 301–450，三個能力測試預先驗證的 KUB09–KUB12，AIF06 的 Python），單獨重跑都通過；14.7 記錄的三項既有斷言失敗這次沒有出現 |
| `next build` | 通過 |
| `e2e/case-board-hydration.spec.ts`、`e2e/case-analysis.spec.ts`、`e2e/curriculum.spec.ts`（桌面與 iPhone 13） | 131 項通過、1 項跳過（既有的：程式碼複製只在桌機測）：新的 5 + 5、個案 16 + 16、課程 45 + 44；只有「載入失敗（晚）」允許 `ERR_FAILED` 與每個練習板一次的 #418，新測試的其他項目與個案的 E2E 都要求沒有錯誤 |

**初始 JavaScript**（`tools/measure-js.mjs`，與同一副本任何修改之前的建置比較；原始／gzip／brotli，位元組）：

| 頁面或檔案 | 修改前 | 修改後 | 差異 |
|---|---|---|---|
| `/`、`/curriculum`（與 `/world`、`/regions/design`、`/islands`、`/learn`、`/learn/color-contrast`、`/trials`） | 698,638／221,254／191,825（`/`，12 個檔案）；661,848／206,773／179,376（`/curriculum`，11 個） | 同一批檔案、sha256 相同 | 0 |
| 每一堂課的頁面（同一條路由，15 個檔案） | 2,753,742／920,660／752,785 | 2,754,202／920,834／752,925 | ＋460／＋174／＋140（其中 Suspense 邊界與 fallback ＋110／＋50／＋25） |
| 其中：共用的課程 chunk（`case-lazy.tsx`、提醒與 fallback 在這裡） | 214,590／65,267／52,771 | 215,050／65,441／52,923 | ＋460／＋174／＋152 |
| 其中：`next/dynamic` 的載入檔（寫著練習 chunk 的檔名） | 11,892／4,482／3,800 | 11,892／4,482／3,788 | 0／0／−12（只換了檔名） |
| 練習的 chunk（延後載入） | 35,349／12,599／11,081 | 35,701／12,756／11,161 | ＋352／＋157／＋80 |

**沒有驗證的**：真機（iOS Safari、Android）；Production 部署上的網路中斷；更慢或不穩定的網路下 fallback 是否會在練習板換上前被畫出來；提醒（`role="alert"`）與 fallback 對螢幕閱讀器的實際效果。

## 15. MIS-3 實作紀錄（2026-12-08，批次 78）

- 依 §14.3 的 `MIS_SHAPES` 四列寫入 MIS06–MIS09（`lessons.ts` 的 `informationSystems` 以 `misFromBlueprint` 建構，各 55 分）；`units.ts` 新增「資料治理與資料品質」（MIS06）與「企業系統」（MIS07–MIS09，MIS10 在 CA10 之後加入）。
- 每堂課由一位撰寫者在自己的副本完成，依 §14.5 的限制（衍生欄只用已建的種類、圖只畫在伺服器上且旁邊有等效的表格、教學公式在課文寫明、不用真實的廠商與數字）；主導者整合、校對 32 題觀念測驗的答案與解說的算式，並跑完整的閘門。
- `kpi-dashboard` 由 MIS07、MIS09 使用，依 §14 的規則從規劃中（0.1.0）變成已實作（1.0.0），文字替代說明是 `IMPLEMENTED_TEXT` 的那一句。
- MIS08 依 §9.1a 第 1 項以步驟表、排序與決策表發布，沒有 BPMN 圖；MD2 建好後替 MIS04、MIS08 補圖是追蹤中的後續工作（`docs/handoff/KNOWN_ISSUES.md`）。
- `e2e/case-analysis.spec.ts` 另改兩處定位，門檻都沒有降低：「檢查」按鈕改成完全符合（MIS06 的步驟文字含「檢查」，它的上移／下移按鈕名稱帶著這段文字，原本的部分符合會同時找到三個按鈕）；375 px 時控制項至少 16 px 的檢查，和 radio 一樣不量 checkbox（CA9 規則庫的核取方塊不輸入文字，iOS 只在輸入文字或下拉選單取得焦點時放大頁面；方塊 20 px、整列至少 44 px 高），16 px 的下限不變。
- 引擎、練習與活動定義都沒有修改：`CASE_STAGES_BUILT` 仍是 CA1–CA4、CA7–CA9；MIS10 起等 CA10 與資料集 `warehouse`，`misFromBlueprint` 拒絕它們，`island-capabilities.json` 維持 `missing`。
- §14.7「沒有驗證的」第一項（第一堂用到圖的課發布時，在瀏覽器量 375 px 的圖）在這一批完成：`e2e/case-analysis.spec.ts` 依資料涵蓋 MIS06–MIS09 的每個練習，桌機與 iPhone 13 都不水平捲動。真機仍沒有驗證。
- 驗證：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 IXD-4 相同）；Vitest 199 檔 6194 passed／0 failed／9 skipped；Production build（世界旗標建置，與 Production 相同）355 頁；E2E 七個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration、regional-world）桌機＋手機第一次 494 passed／13 skipped／5 failed：MIS06 的兩個（桌機、手機）是測試的定位方式（「檢查」按鈕的部分符合，以及量了 checkbox 的字級），修正後 case-analysis 整份重跑 78 passed；regional-world 的三個是六個 worker 同時跑時 3D 場景超過 30 秒才就緒而逾時（本批沒有改 3D；在沒有本批的 main 上同樣重現，見合併 #137 之後的那一輪），整份以 2 個 worker 重跑 42 passed／8 skipped；合併 #137 之後的樹（main 1b5cd51＋本批）另跑 tsc 0 個錯誤、Vitest 200 檔：與七個 spec 的 E2E 同時跑時 14 項逾時（終端機、Python、CLI 與讀取建置的重測試，都是 5 秒或 30 秒上限，沒有斷言失敗），這 7 個檔單獨重跑 564 passed，合計 6225 passed／9 skipped、世界旗標建置 355 頁、E2E（curriculum、case-analysis、regional-world）213 passed／9 skipped／2 failed，兩項都是 regional-world 的「/world/cs?stress=glb」（桌機、手機，3D 場景 30 秒內沒有穩定）；沒有本批的 main `1b5cd51` 以同一組三個 spec、同樣的 worker 數也是這兩項失敗（205 passed／9 skipped／2 failed），這個測試單獨以 6 個 worker 各重複 6 次兩邊都 12 passed，regional-world 以 2 個 worker 整份重跑 42 passed／8 skipped：是既有的負載逾時，不是本批造成的；兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認；洩題掃描：分支追蹤的 1647 個文字檔乾淨，推送前另掃 origin/main..mis/3-batch-78 的歷史（私有題庫只讀取）。
- `mapState` 仍是 `'planned'`；沒有改 3D、GLB、座標、相機、旗標、考試引擎或題庫。
- 2026-12-09：#140 合併為 main `c077683`，Vercel 部署成功；在 Production 以 Chromium（桌機與 iPhone 13）驗收 MIS06–MIS09：頁面、練習板、圖、檢查與重設、學習紀錄重新整理後保留、375 px、課綱目錄的 318 堂與本島 9 堂（[TESTING_STATUS](../handoff/TESTING_STATUS.md) 的「MIS-3 的合併與 Production 驗證」）。管理資訊系統島 9／20。


## 16. MIS-4a 實作紀錄：CA10 與 SQL 資料集 `warehouse`（2026-12-09）

> 2026-12-09，MIS-4a。範圍依任務說明：只做引擎與資料集，**沒有寫任何課**（同 MIS-3a）。建了 `case-analysis` 的階段 CA10（供應鏈週期模擬）與 SQL 資料集 `warehouse`／`warehouse-b`（星狀綱要），`MIS_SHAPES` 加上 MIS10–MIS14 五列，`CASE_STAGES_BUILT` 是 CA1–CA4、CA7–CA10。**沒有做**：CA11（MIS15 起仍等它）；ER 與 SQL 的課程測試、E2E 擴充到 MIS11 隨 MIS11 的課一起做（現在沒有 MIS 的 SQL 課，改了也測不到東西）；`island-capabilities.json` 的 status 維持 `missing`，只改 note。

### 16.1 做了什麼

| 檔案 | 內容 |
|---|---|
| `src/lib/case/types.ts` | `CaseSupply`（`tiers`、`demand`、`forecast`、`share`、`worked`）；`CaseScenario.supply`；`CASE_LIMITS` 加 `supplyTiers` 4、`supplyWeeks` 26、`supplyLeadTime` 4、`supplyAverage` 4、`supplyDemand` 10,000、`supplyStart` 100,000 |
| `src/lib/case/supply.ts`（新，174 行） | CA10：`simulateSupply`（§5.4 的五條規則，精確的有理數，訂單只四捨五入一次）、虛擬表格 `supplyTables`／`withSupplyTables`（冪等）、`supplyProblems`（形狀與上限）、課文用的 `supplyRules`（五條規則的文字，依情境的預測方式與分享）與 `forecastText`、`weekLabel`；探索器的資料 `explorerRuns`（探索器提供的每一種設定都在伺服器先跑好，只傳整數與文字）。沒有頂層的函式呼叫（§7） |
| `src/lib/case/derive.ts` | `resolveScenario` 先算衍生欄，再加上供應鏈的虛擬表格：查詢、圖、驗證都在伺服器看到同一份算好的情境，練習的 chunk 不匯入 `supply.ts` |
| `src/lib/case/validate.ts` | 只有供應鏈的情境也算有資料；作者的表格 id 不能以 `supply:` 開頭；`supplyProblems` 加上情境前綴；`worked` 的情境不能出題問它的虛擬表格（答案已顯示）；圖畫出的虛擬表格只能用 `chart` 查詢出題 |
| `src/components/curriculum/case-supply.tsx`（新，伺服器） | `SupplyInputs`：各層（前置時間、期初庫存）、終端需求、資訊分享與五條規則（`<ol>`，標明「教學用的簡化，不是真實企業的做法」）；不是 `worked` 時說明「逐週結果沒有列出：練習要你依上面的規則自己推算」。`SupplyWorked`：只在 `worked` 時畫探索器，資料由 `explorerRuns` 在伺服器算好 |
| `src/components/curriculum/supply-lazy.tsx`（新；2026-12-12 起併入 `case-lazy.tsx`，和 CA6 的時程探索器共用，SA0 §28.5）、`supply-explorer.tsx`（新，用戶端） | 探索器（§16.4、§16.6）：`next/dynamic` 延後載入，有自己的載入中與載入失敗說明（不用練習板的字）；沒有引擎的程式；資訊分享的兩個選項按鈕與「預測方式」選單、共用的 `Stepper`（「第 n 週／共 N 週」）、`aria-live="polite"` 的一行（每一層收到、到貨、訂、庫存，截成 0 時註明）、裝飾用的長條（`aria-hidden`）、整個結果的表格（目前的週以 ▶ 與 `aria-current="step"` 標出）與全距、放大倍數的一句話。只用行內樣式，沒有新的 CSS |
| `src/components/curriculum/case-lesson.tsx` | 情境先畫供應鏈的輸入與規則；虛擬表格只在 `worked` 時畫；練習問到虛擬表格時，題目下方說明數字來自模擬、頁面沒有列出結果 |
| `src/lib/sql/datasets.ts` | `warehouse`（顯示）與 `warehouse-b`（隱藏，`hidden: true`）：一張事實表 `fact_sales`（90 列）與三張維度表 `dim_date`（6 個月、Q1／Q2）、`dim_store`（6 家、三區）、`dim_product`（5 項、三類）；`revenue` ＝ `quantity` × `unit_price`；兩份都有一家沒有銷售的門市與一項沒有賣出的商品（外部連接的題目）；`-b` 的鍵與數字不同（季的大小相反、營收最高的門市不同） |
| `src/content/curriculum/lessons.ts` | `CASE_STAGES_BUILT` 加 CA10；`MIS_SHAPES` 的 MIS10–MIS14（16.3） |
| `docs/curriculum/data/island-capabilities.json` | `information-systems` 的 note（status 維持 `missing`）；兩個進度檔以腳本重新產生 |
| 測試 | 新增 `tests/case-supply.test.ts`（16 項）、`tests/case-supply-dom.test.tsx`（8 項）、`tests/support/case-fixture.ts` 的 `supply()`；修改 `tests/mis-capability.test.ts`、`tests/sa-capability.test.ts`、`tests/ui-capability.test.ts`、`tests/ixd-capability.test.ts`、`tests/sql-engine.test.ts`（16.7） |

### 16.2 形狀（最小的例子）

```ts
// 情境：兩層、前置時間都是 1 週、以本週收到的需求預測、不分享（tests/support/case-fixture.ts 的 supply()）
{ id: 'supply', title: '兩層的飲料杯供應鏈', description: '…',
  supply: { tiers: [{ id: 'retailer', label: '零售商', leadTime: 1, start: 20 }, { id: 'wholesaler', label: '批發商', leadTime: 1, start: 30 }],
    demand: [10, 10, 14, 10, 10, 10], forecast: 'last', share: false } }
// 引擎產生的表格（resolveScenario 之後）：
//   supply:retailer、supply:wholesaler：週｜收到的需求｜到貨｜訂單｜庫存（列是「第 1 週」…）
//   supply:summary：層｜訂單最小｜訂單最大｜訂單全距｜放大倍數（兩位小數）
// 練習照常用 cell、select、rank 或 CA8 的圖，例：
{ kind: 'number', blank: { id: 'amp', label: '放大倍數',
  query: { query: 'cell', table: 'supply:summary', column: '放大倍數', where: [{ column: '層', op: '==', value: '批發商' }] } } }   // 11.50
```

### 16.3 `MIS_SHAPES` 的 MIS10–MIS14

| 課 | 藍圖活動 | 活動 | 能力 | 階段 |
|---|---|---|---|---|
| MIS10 供應鏈管理 SCM | decision-simulation | `case-analysis` | case-analysis | CA1、CA7、CA8、CA10 |
| MIS11 資料倉儲與 OLAP | sql-playground | `sql-playground` | sql、er-diagram | —（資料集 `warehouse`） |
| MIS12 商業智慧 | kpi-dashboard | `kpi-dashboard` | case-analysis | CA1、CA7、CA8 |
| MIS13 決策支援系統 | decision-simulation | `case-analysis` | case-analysis | CA1、CA2、CA7 |
| MIS14 IT 治理 | case-study-board | `case-analysis` | case-analysis | CA1、CA7 |

MIS11 依 §4.2、§9.1 第 2 項不和 `case-analysis` 同課（沒有 †）。`misFromBlueprint` 對 MIS15–MIS20 仍拋出「no information-systems lesson shape」。

### 16.4 與 §5.4 不同的地方

- **虛擬表格多一欄「到貨」**（§5.4 列的是週、收到的需求、訂單、庫存）：庫存的算式要用到它，課文與練習可以直接問「第 4 週到貨多少」，不必另外推算。
- **到貨的穩定狀態**：§5.4 規則 4 說開始前「到貨量是第 1 週的值」；實作是第 1 週以前的到貨都等於這一層**第 1 週的訂單**（`placed[max(0, t − L)]`）。第 1 週的訂單就是第 1 週收到的需求（F₁ − F₀ ＝ 0），兩種說法在規則 2 下相同，課文照「第 1 週的訂單」寫。
- **規則 2 的 `average`**：不足 n 週時以第 1 週的值補齊、不四捨五入；分享時每一層都用終端需求 Dₜ 預測（第一層本來就是），所以分享只改變第 2 層以上。
- **截斷的記號**：每週多一個 `cut`（算出的訂單小於 0），探索器在那一週註明「（算出的訂單小於 0，訂 0）」；表格只顯示截斷後的訂單。
- **練習的限制**（§5.4「`worked` 時不能出題」之外）：圖畫出的虛擬表格只能用 `chart` 查詢出題（其他查詢的答案在圖上），與 CA8 對顯示的衍生欄的規則相同。
- **探索器不跑引擎**（§5.4 寫探索器自己模擬）：伺服器以 `explorerRuns` 先跑好每一種設定（分享與不分享 × 本週的值、最近 2、3、4 週的平均；情境若用 1 週平均，選單多列一項讓初始值存在），以整數與文字傳給探索器。第一版在瀏覽器裡跑 `simulateSupply`，Turbopack 因而把 `rational.ts` 與對比的計算從練習的 chunk 移到一個兩者共用的新 chunk，每一堂有練習的課都會多下載一個檔案；改成伺服器先算之後，練習的 chunk 與 main 逐位元組相同。探索器只改變自己畫的內容，頁面上的表格與練習不受影響。
- **探索器的載入與失敗**：載入中寫「逐週探索器正在載入…上方的表格已列出這個範例的完整結果。」；chunk 載入失敗時是 `role="alert"`「逐週探索器沒有載入成功（可能是網路中斷）。上方的表格已列出這個範例的完整結果。」與「重新整理頁面」按鈕。不用練習板的「練習正在載入…」「這個練習沒有載入成功」（整合負責人的條件，§16.6）。`loading` 也讓探索器有自己的 Suspense 邊界（同 `case-lazy.tsx`）。
- **終端需求固定不變**是驗證錯誤（放大倍數的分母是 0），探索器改設定不會改變終端需求，所以不會遇到。

### 16.5 給 MIS10–MIS14 作者的限制

共通：§14.5 的限制都仍然適用（只用已建的衍生欄種類、圖在伺服器畫且旁邊有等效的表格、教學公式在課文寫明、不用真實的廠商與數字）。

- **MIS10**（CA1、CA7、CA8、CA10）：一個 `worked` 的範例情境（頁面顯示逐週表格、摘要與探索器）＋至少一個不是 `worked` 的練習情境（只顯示輸入與規則，練習要學習者推算）。可以出——某層某週的訂單、到貨或庫存（`cell` 加 `where` 週）；某層訂單的全距或放大倍數（`cell` 問 `supply:summary`）；放大最多的層（`rank`）；庫存超過某數的週（`select`）；分享與不分享的比較要寫成兩個情境（引擎一個情境只有一種設定）；安全庫存與再訂購點用 CA7 的衍生欄，公式照 §5.6（安全庫存 ＝ 最大日需求 × 最長前置時間 − 平均日需求 × 平均前置時間；再訂購點 ＝ 平均日需求 × 平均前置時間 ＋ 安全庫存），課文寫明是教學公式。限制：2–4 層、2–26 週、前置時間 0–4 週、平均 1–4 週、需求 0–10,000 的整數、期初庫存 0–100,000；終端需求不能每週都一樣；手算的題目選 2 層、6–8 週、前置時間 1 的情境，學習者才算得完。
- **MIS11**（sql、er-diagram，資料集 `warehouse`）：練習場的 SQLite 是 sql.js 的 3.49.1（`select sqlite_version()`），**沒有 `GROUP BY ROLLUP`／`CUBE`／`GROUPING SETS`**；上捲（roll-up）以分組查詢再 `UNION ALL` 合計列、或分別查詢不同的粒度示範；切片（slice）是 `WHERE` 固定一個維度，切塊（dice）是固定多個維度，鑽研（drill-down）是加一個較細的分組欄。每個練習都要有 `hidden: ['warehouse-b']`，答案在隱藏資料上必須不同（`tests/curriculum-sql.test.ts` 檢查）。星狀綱要的 ER 練習沿用 `er-diagram` 的角色（事實表的外鍵、維度表的主鍵）。
- **MIS12**（CA1、CA7、CA8，`kpi-dashboard`）：§3.2 的題型都已有工具（矩陣、`accept` 的分類、CA8 的 `chart` 查詢）；同 MIS07 的限制。
- **MIS13**（CA1、CA2、CA7）：§3.2 的題型都已有工具：what-if 的衍生欄、依群組排名的 `range`、期望值以 `sum` 的 `product` 加 `where`（CA1）；機率只用整數百分比，課文自己說明期望值（藍圖的 `gaps: probability`，§9.1 第 6 項）。
- **MIS14**（CA1、CA7）：RACI 的「每列恰好一個 A」用矩陣 `count` 的值清單（MIS-3a 已建，A 兼 R 寫成「A／R」同時算進兩條規則）；沒有當責者的決策用 `select` 加空白的 `where`；可用率與 SLA 內解決率用 `ratio`。

### 16.6 頁面與載入（初始 JavaScript：整合負責人的決定）

**量法**：兩份副本各自執行 `next build`（環境變數只有 `LOGIC_ISLAND_REGIONAL_WORLD=1`，與 Production 相同）：main `c077683` 與本分支；把每頁預先產生的 HTML 裡 `<script src>` 的檔案加總（原始、gzip −9、brotli 11，位元組），並比對每個檔案的 sha256（§17.9、§14.6 的量法，腳本在暫存區，沒有提交）。

| 頁面 | main `c077683` | 本分支 | 差異 |
|---|---|---|---|
| `/`、`/curriculum`、`/world`、`/islands`、`/trials`、`/learn`、`/learn/color-contrast`、`/regions/design`、`/regions/cs` | 例：`/` 699,437／221,440／192,014（12 個檔案） | 同一批檔案、sha256 相同 | 0 |
| 每一堂課的頁面（量了 SA01、MIS01、MIS08、MIS09、F01、DB01、WEB01、UI10、IXD03：同一條路由，15 個檔案） | 2,756,035／921,420／753,375 | 2,756,854／921,878／753,853 | **＋819／＋458／＋478** |
| 其中：共用的課程 chunk（`case-lazy.tsx` 與 `supply-lazy.tsx` 在這裡） | 215,506 | 216,224 | ＋718（探索器的 `next/dynamic` 載入器與它自己的載入中、載入失敗說明） |
| 其中：另外兩個檔案（Turbopack 重新分配的 runtime 與 chunk 表） | 12,851 ＋ 218,082 | 24,545 ＋ 206,489 | ＋101（chunk 表多一個延後載入的檔名） |
| 練習的 chunk（延後載入） | 38,574／13,529／12,041 | 同一個檔案、大小相同 | 0 |
| 探索器的 chunk（新，延後載入，只有畫出 `worked` 供應鏈範例的頁面下載） | — | 4,021／1,873／1,555 | 新增 |

- **整合負責人的決定（2026-12-09，web／SA／MIS 這條線的整合負責人，不是產品負責人的批准）**：接受課程頁初始 JavaScript 的增加。理由：這是 §7 設計的延後載入器，增加很小、只在課程頁，與 W17（＋965）、MIS-3a 練習板的載入修正（＋460）同類。另一個做法（經 `case-lazy.tsx` 的練習板載入器畫探索器，初始 JavaScript 不變）會讓供應鏈範例顯示練習板的載入與失敗字樣，是用產品文字的錯誤換零位元組，所以不採用。條件：(1) 寫出精確的量測（上表）；(2) 初始的 chunk 只有 `next/dynamic` 載入器與 chunk 表的一項，沒有 CA10 的引擎、探索器或資料集的程式，探索器的 chunk 只在有 `worked` 供應鏈範例的頁面下載；(3) 探索器有自己的載入與失敗字樣，不用練習板的，練習不依賴它；(4) 不為了位元組改任何門檻或預算測試（沒有測試固定課程頁的初始 JavaScript，所以沒有要改的期望值）。
- 決定時量到的是 ＋261／＋290／＋435（第一版：只有載入器，沒有自己的載入與失敗字樣）；條件 (3) 的兩句話與失敗時的按鈕加上 ＋558 原始位元組，最後是上表的 ＋819／＋458／＋478。
- **條件 (2) 的檢查**：課程頁的 15 個初始檔案裡，搜尋 CA10 引擎與探索器獨有的字串（「the end demand never changes」「supply: needs」「逐週紀錄（模擬算出）」「訂貨規則」「這組設定的逐週結果」「逐週探索器：」）與資料集的表名（`fact_sales`、`dim_product`）都沒有；只有共用的課程 chunk 有載入器的兩句話（「逐週探索器正在載入…」「逐週探索器沒有載入成功」）。探索器的字串只在它自己的 chunk；資料集在 SQL 的延後載入 chunk（與其他資料集一起）。`e2e/case-analysis.spec.ts` 另檢查首頁、課綱、SA01、MIS09 不下載探索器的 chunk。

### 16.7 驗證紀錄

在暫存的檢查副本（main `c077683` ＋本批）執行；建置只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`。

- TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 202 檔：第一次完整執行（探索器改成由伺服器先算之前）6250 passed／0 failed／9 skipped；改完之後再跑一次是 6248 passed／4 failed／9 skipped。4 個失敗都是 5 秒上限的逾時（5,015–5,303 ms）：KUB11、KUB12 的終端機課，以及讀取 release build 的 world-review，都與本批無關。當時其他 session 的跨瀏覽器測試讓負載到 20–36；只重跑這四個檔案時，main `c077683` 在同樣負載下失敗 29 項。本批改動的測試（`case-supply` 兩個檔）24／24 通過；乾淨的完整執行以 CI 的 `gates` 為準；release build 通過。
- 新測試：`tests/case-supply.test.ts` 16 項——§5.4 的手算例子（逐週的訂單、到貨、庫存）、截斷與「不補回」、平均的不足週數與不四捨五入、前置時間 0 與 2、四條鏈上分享都降低第 2 層以上的放大倍數、以只用整數的另一份實作交叉核對 96 組設定、虛擬表格與 `cell`／`rank`／`select`、上限與驗證訊息（`worked` 不能出題、圖畫出的表只能用 `chart`）；`tests/case-supply-dom.test.tsx` 8 項（§16.1）；`tests/sql-engine.test.ts` 多 2 項（星狀綱要的外鍵都對得上、營收 ＝ 杯數 × 單價、隱藏資料改變每一個彙總與排名的答案）。
- E2E（release build，桌機＋手機）：`case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities` 以 4 個 worker：206 項 203 passed／1 skipped（手機不測剪貼簿，與之前相同）／2 failed。兩個失敗都是新加的「探索器只在有供應鏈範例的課程頁載入」：它原本以「逐週探索器」辨認探索器的 chunk，加上整合負責人要求的載入中與失敗字樣之後，共用的課程 chunk 也有這四個字。改成只認探索器自己的 chunk 才有的「逐週探索器：」「這組設定的逐週結果」之後重跑 2／2 passed。第一次失敗的紀錄保留在暫存區。
- `regional-world`（旗標建置，測試的程序也帶 `LOGIC_ISLAND_REGIONAL_WORLD=1`；第一次執行忘了帶，跑成旗標關閉的測試，是執行方式的錯誤，不計）：2 個 worker 39 passed／8 skipped／3 failed——`stress=glb` 的「release build 是一般地圖」桌機與手機，以及手機的「焦點跟著網址」。三項以 1 個 worker 重跑仍失敗；main `c077683` 的建置在同樣條件下跑同樣四項：`stress=glb` 桌機與手機也失敗（已知：負載下的逾時），「焦點跟著網址」通過。這一項再各重複 3 次：本分支 3／3 通過，main 2／3（1 次失敗，與本分支第一次的錯誤相同：按「返回全景」之後網址仍帶 `&island=databases`）。所以兩者都是 3D 頁面在負載下的不穩定，不是本批造成：`/world`、`/world/cs`、`/world/ai`、`/world/design` 的初始 JavaScript 與 main 逐位元組相同，本批沒有改 3D 的任何檔案。執行時另有其他 session 的 Playwright 在跑。
- 合併 main `ee3d935`（#146：只改 e2e 的輸入轉接與文件，沒有 `src/`）之後的樹，同一個副本、同樣的建置：tsc 0 個錯誤；ESLint 0 個錯誤（同樣 12 個警告）；Vitest 202 檔 6251 passed／1 failed／9 skipped，唯一的失敗是 AIF06 的 Python 測試 5,502 ms 超過 5 秒上限（與本批無關，`python-capability` 單獨重跑 203 passed）；release build 355 頁，課程頁、`/`、`/curriculum`、`/world`、`/learn`、`/trials`、`/islands` 的初始檔案與上一次量的建置逐檔 sha256 相同（§16.6 的數字不變）；E2E `case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities` 以 4 個 worker：205 passed／1 skipped／0 failed；`regional-world` 以 2 個 worker（測試程序帶旗標）：42 passed／8 skipped／0 failed。
- **沒有驗證的**：探索器只在 jsdom 與「不下載」的 E2E 測過，還沒有在瀏覽器看過真的範例（MIS10 發布時在 375 px 與鍵盤操作下檢查，§16.5）；ER 與 SQL 的課程測試、E2E 擴充到 MIS11 隨 MIS11 的課一起做；真機。
- Production（合併 #143 之後，main `5215c20`，Vercel 的狀態 success）：以 Playwright 開啟九堂已發布的 MIS 課（MIS01–MIS09），1280 與 375 px 都是 200、主控台沒有錯誤、沒有水平捲動、練習板載入（沒有「練習正在載入…」或失敗的字樣）；每頁都下載含探索器載入器的 chunk，沒有一頁下載探索器本身的 chunk（目前沒有已發布的課用到它）。合併前的 Production 兩者都沒有。

## 17. MIS-4b 實作紀錄（2026-12-09，批次 81）

- 依 §16.3 的 `MIS_SHAPES` 五列寫入 MIS10–MIS14（`lessons.ts` 的 `informationSystems` 以 `misFromBlueprint` 建構；MIS10–MIS13 各 60 分，MIS14 55 分）。`units.ts`：MIS10 加入「企業系統」；新增「資料倉儲與商業智慧」（MIS11–MIS12）、「決策支援」（MIS13）與「治理、風險與法規」（MIS14；MIS15–MIS16 在 CA11 之後加入）。管理資訊系統島 8 個單元、14 堂。
- 每堂課由一位撰寫者在自己的副本完成，依 §16.5 的限制；主導者整合，校對 40 題觀念測驗的答案與解說的算式（MIS10 的訂單 54 箱、安全庫存 100 箱與再訂購點 180 箱、範例的全距 20／76／168 與放大 5.00／19.00／42.00 倍、分享後 9.00／13.00 倍；MIS12 截斷軸的 2.00 倍對實際 1.17 倍；MIS13 的保本 8,000 杯與期望值 18 萬元；MIS14 的可用率 99.44% 與容許停機 216 分鐘），MIS11 的數字以 sql.js 在資料集 `warehouse` 上重算（第一季 140,620 元、第二季 140,665 元、281,285 ÷ 5,622 ≈ 50.03 元、事實表 90 列、內部合併 4 列）。主導者改了兩處：MIS11 上捲練習的題目寫明排序是文字順序（`ORDER BY region, quarter`），以免把依北到南排的寫法當成標準答案；MIS13 檔頭註解的段落順序。
- **MIS10**（CA1、CA7、CA8、CA10）：七個情境，其中供應鏈三個：一個 `worked` 範例（中杯紙杯八週，頁面顯示逐週表格、摘要、全距的長條圖與逐週探索器）與兩個不是 `worked` 的練習情境（大杯紙杯六週，不分享與分享各一，頁面只有輸入與規則）；七個練習中三個以 `cell`、`rank` 查詢問虛擬表格 `supply:warehouse`、`supply:summary`，其餘是三種流、做法與技術的分類，以及安全庫存與再訂購點的衍生欄（CA7）。
- **MIS11**（sql、er-diagram，`sql-playground`，資料集 `warehouse`）：管理資訊系統島唯一不用 `case-analysis` 的課（§9.1a 第 2 項）；上捲以 `UNION ALL` 加上小計（sql.js 的 SQLite 3.49.1 沒有 `ROLLUP`，§16.5）；ER 練習是星狀綱要的事實表與維度表。
- **MIS12**（CA1、CA7、CA8，`kpi-dashboard`）：`kpi-dashboard` 的第三堂課（MIS07、MIS09 之後）。**MIS13**（CA1、CA2、CA7）、**MIS14**（CA1、CA7）：`case-analysis`。
- 測試：數量與形狀的斷言改成 14 堂（`mis-capability`、`curriculum`、`sa-capability`、`ui-capability`、`island-registry` 329（main 的 CLD-1 之後）、`region-overview` cs 區 140 堂與路線 D 64／84、`regional-world` 的單元、`route-contract` 的快照多五個網址）；`tests/curriculum-db.test.ts` 的 ER 檢查改成每一堂宣告 `er-diagram` 的完成課（MIS11 也在內），內容大小的規則仍只限資料庫島；`e2e/sql.spec.ts`、`e2e/db-activities.spec.ts` 依能力選課，涵蓋 MIS11 的 SQL 與 ER 練習；`e2e/case-analysis.spec.ts` 新增探索器的鍵盤與 375 px 測試（每一種設定的數字都和伺服器的 `explorerRuns` 比對）。門檻都沒有降低。
- 頁面與載入：MIS-4b 沒有新增用戶端程式碼。release build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）裡，MIS10 與其他課程頁的初始檔案是同一組 15 個；課程頁、`/`、`/curriculum`、`/world` 的初始檔案與 MIS-4a 的建置逐檔 sha256 相同。探索器的資料（八組設定的逐週結果）由伺服器放進 MIS10 的 HTML：18,588 個位元組（gzip 後整頁多 1,392 個位元組），只在 MIS10。
- 引擎、練習與活動定義都沒有修改：`CASE_STAGES_BUILT` 仍是 CA1–CA4、CA7–CA10；MIS15 起等 CA11，`misFromBlueprint` 拒絕 MIS15–MIS20，`island-capabilities.json` 維持 `missing`。§16.7「沒有驗證的」三項在這一批完成：探索器在瀏覽器上以鍵盤操作與 375 px 檢查、ER 與 SQL 的課程測試與 E2E 擴充到 MIS11。真機仍沒有驗證。
- 驗證：主導者在檢查副本（main `5215c20`，即 MIS-4a 合併後，加上本批）執行：TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 完整 205 檔 6369 passed／0 failed／9 skipped（第一次執行）；release build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）364 頁（main 359）；E2E `case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities`、`model-diagram`、`navigation`、`island-interactions` 桌機＋手機（4 個 worker）253 passed／9 skipped／0 failed；`regional-world`（2 個 worker，旗標）38 passed／8 skipped／4 failed，4 項是 main 自 #145 起的 AI 區斷言（「3 座已開放 · 4 座規劃中」與 AI 工程與 MLOps 島「規劃中」，#150 修正），main 本身同樣 4 項，管理資訊系統島的斷言都通過。以 `next start` 開啟本批的建置：MIS10–MIS14 在 1280 與 375 px 都是 200、主控台沒有錯誤、沒有水平捲動，只有 MIS10 下載探索器的 chunk。較早在 #146 合併前的樹上第一次 E2E 246 passed／9 skipped／3 failed：MIS12 兩項是真的錯（兩張卡片前 24 個字相同，選單的無障礙名稱重複），改了內容並在 `mis-capability` 加上每個情境的卡片名稱互不相同的檢查（舊內容會失敗）；`island-interactions` 一項是負載下的逾時，本分支與基準各重跑 12 次都通過。洩題掃描：本批的檔案、提交與建置的課程頁都乾淨。
- `mapState` 仍是 `'planned'`；沒有改 3D、GLB、座標、相機、旗標、考試引擎或題庫。

## 18. MIS-BPMN 實作紀錄（2026-12-09，批次 84）

依 §9.1a 第 1 項的追蹤工作，在 model-diagram 的 MD2（BPMN 子集，`SA0_MODEL_DIAGRAM_CAPABILITY.md` §19）建好、SA07 發布之後，替 MIS04 與 MIS08 補上 BPMN 圖。這是**既有課程的升版（1.0.0 → 1.1.0），不是新課**：已發布課程數不變（+0），課程編號、網址、單元、先修與建議課、測驗題目與 case-analysis 練習都沒有改。批次名稱不用 MIS-4，因為 §6 的 MIS-4 是 MIS15–MIS19。

### 18.1 做了什麼

- **`MIS_SHAPES`**：MIS04、MIS08 兩列加上 `model-diagram` 與 MD1、MD2（`capabilities: ['case-analysis', 'model-diagram']`，階段 CA1、CA2、MD1、MD2）；活動仍是 `case-analysis`（case 練習在前，課在路線上的位置與活動頁不變）。其他 MIS 列不變。
- **`lessons.ts`**：兩堂課的大綱以 `{ ...misFromBlueprint(...), version: '1.1.0' }` 升版，摘要加上「畫成 BPMN 圖」；分鐘數不變（55 分）。
- **MIS04**（1.1.0）：第 2 段改為「本課先用步驟表記錄流程，下一節再把同一個流程畫成 BPMN 圖」；新增一段「把步驟表畫成 BPMN 圖」（在「量測流程」之前）：BPMN 元素表、步驟表與 BPMN 的對應、範例圖 `mis04-d-asis`（現況的請購流程：海風茶飲的池有門市、總部採購、主管、倉庫與會計五條泳道，供應商是另一個池，以「訂單」「貨品」兩條訊息流往來）、五次換手的說明、規則範圍表（兩列「BPMN 的規定」、三列「本課的規則」）與警告「把另一家公司畫成一條泳道」；「改善流程」一段在比較改善前後的提示之前加一段 BPMN 說明。練習 `mis04-x-bpmn`「畫出改善後採購流程的 BPMN 圖」：一個池五條泳道（門市、主管、系統、倉庫、會計）＋供應商的池，金額的互斥閘道「超過 5,000 元？」與「已核准」合併、三條訊息流（訂單、電子發票、貨品）；15 個需求檢查（R1 供應商是池、R7 備貨並送貨在供應商的池裡等）、7 個常見錯誤（訊息流畫成順序流、順序流跨池、閘道沒有成對、條件沒寫等）、1 個可接受的另一個答案（「5,000 元以下」的條件不寫）。
- **MIS08**（1.1.0）：第 2 段改為「本課先用步驟表列出流程，再把它們畫成 BPMN 圖（BPMN 的元素見 MIS04）」；在兩張步驟表之後加範例圖 `mis08-d-o2c`（訂單到收款：海風茶飲的池有業務、倉庫與會計三條泳道，客戶北港科技是另一個池，以訂單、禮盒、發票與貨款四條訊息流往來）與說明（步驟表的模組欄不畫成泳道：泳道表示誰負責）；在企業禮盒訂單的卡片之後加一段平行閘道與規則範圍的說明。練習 `mis08-x-bpmn`「畫出企業禮盒訂單的 BPMN 圖」（`fromReference`）：只畫海風茶飲的池、五條泳道（業務、採購、倉庫、會計、系統），入庫之後以平行閘道分成往客戶（出貨、開立發票、登錄收款）與往供應商（登錄應付帳款、三單比對、付款給供應商）兩條路，再以平行閘道「收付款完成」合併；6 個需求檢查、6 個常見錯誤（以互斥閘道合併、兩條路排成一條、先付款再比對、先開發票再出貨、三單比對放在會計、元素直接放在池裡）。干擾用語有北港科技、財務模組與「直接修改總帳」。
- **規則範圍**（SA0 §14.1a 的產品負責人條件）：課文分開「BPMN 的規定」（順序流不跨池、訊息流只畫在池之間）與「本課的規則」（有泳道時每個元素都在泳道裡、分歧與合併成對等）；MIS04 的表是兩堂課共用的說明，MIS08 引用它。
- **引擎的一處修正**（MD2，與 #144 一起合併）：`bpmn.lane` 原本要求有泳道時每個元素都在泳道裡，連沒有畫泳道的池（另一家公司，例如 MIS04 的供應商）也算違規；改為沒有泳道的池整個由一個參與者負責，裡面的元素不必在泳道裡（`src/lib/model/flow-rules.ts`、`tests/model-flow.test.ts`、SA0 規則表）。
- **`scripts/course-progress.ts`**：批次可以有 `upgrades`（升版的已發布課程），批次表的課程欄寫「升版：MIS04、MIS08」；`lessons` 是空的，所以每課表的 Commit 欄仍指向發布它們的批次 65、78。既有批次的列輸出不變。

### 18.2 測試（門檻都沒有降低）

- 以前寫死「只有 SA06、SA07 用 model-diagram」「MIS 沒有一列用 model-diagram」的斷言，改成逐一列出 SA06、SA07、MIS04、MIS08（`tests/curriculum.test.ts`、`tests/sa-capability.test.ts`、`tests/model-capability.test.ts`、`tests/mis-capability.test.ts`），MIS04、MIS08 的整列（能力、活動、版本 1.1.0、有 `cases` 也有 `models`）逐欄比對；其他 MIS 課逐列確認沒有 `models`。
- `tests/sa-capability.test.ts`：同時有 case-analysis 與 model-diagram 的課，原本規定活動必須是 model 活動（SA06 的 `uml-designer`）；MIS04、MIS08 明列為例外並斷言它們的能力與活動。
- 內容檢查：`modelContentProblems` 沒有問題；兩個練習的參考答案通過、起始圖不通過，每個常見錯誤都以它標的規則或需求不通過。

### 18.3 沒有改的

- 測驗、case-analysis 的情境與練習、課程編號與網址、單元、先修、學習紀錄格式；`mapState` 仍是 `'planned'`；沒有改 3D、GLB、座標、相機、旗標、考試引擎或題庫。

## 19. MIS15–MIS20 的規格（MIS-4、MIS-5，2026-12-12）

> 2026-12-12，分支 `mis/4-portfolio`，從 main `cf876a7` 開始。CS 區只剩 MIS15–MIS20 六堂（只有大綱）。本節用目前的程式重新核對 §3.1、§3.2 的對應，列出唯一需要的新引擎，並依「一個待整合 PR 加一個後續批次」的上限分批。§3.2 的練習與 §5.5 的 CA11 設計仍然有效，本節只寫改變與補充；兩者不同時以本節為準。**本節是規格，還沒有程式或課程。**

### 19.1 現況

- `case-analysis` 已建的階段：CA1–CA4、CA6–CA10（`CASE_STAGES_BUILT`）。沒有建的是 CA5（涵蓋率；SA16 改用以規則檢查的矩陣）與 CA11（投資組合）。
- 管理資訊系統島已發布 MIS01–MIS14（14／20）。六堂的先修都已發布，或在本島內依編號排在前面：MIS15、MIS17 要 MIS14；MIS16 要 MIS06；MIS18 要 MIS03、MIS04；MIS19 要 MIS17；MIS20 要 MIS18、MIS19。
- **CA6 沒有風險矩陣**。它只有時程（要徑法、甘特圖、時程探索器）與團隊速度（SA0 §28）。MIS08 與 SA17 的風險登錄表是 CA7 的衍生欄（機率 × 影響）加上排序。MIS15 沿用同一個做法；5 × 5 的風險矩陣本身是 CA2 的決策表，範例可以用 CA8 畫成格狀。
- 兩欄的比較（例如「備份間隔大於 RPO 的系統」）用 CA1 查詢的 `other`（同一列的另一欄），不需要 CA9。

### 19.2 逐課：用哪些既有能力

| 課 | 活動（藍圖） | 能力 | 階段 | 新引擎 | 和 §3.1、§3.2 不同的地方 |
|---|---|---|---|---|---|
| MIS15 資訊安全管理與風險 | `case-analysis`（decision-simulation） | case-analysis | CA1、CA2、CA7、CA8 | 無 | 不做「預算內選控制措施」（那要 CA11）。改成依年度淨效益排序，再用 `select` 找出淨效益為正的措施。備份間隔與 RPO 的比較用 `other`。 |
| MIS16 資訊倫理、隱私與法規 | `case-analysis`（case-study-board） | case-analysis | CA1、CA2 | 無 | 沒有改變。法規的限制見 §19.6。 |
| MIS17 IT 專案組合與投資評估 | `case-analysis`（cost-calculator） | case-analysis | CA1、CA2、CA3、CA7、CA11 | **CA11** | 沒有改變。 |
| MIS18 數位轉型 | `case-analysis`（case-study-board） | case-analysis | CA1、CA2、CA7、CA8 | 無 | KPI 的基準與目標加上 CA7 的 `change`（成長率）。路線圖只要部分順序（`order`），不用 CA6 的甘特圖，以免擴大範圍。 |
| MIS19 資訊系統成敗個案分析 | `case-analysis`（case-study-board） | case-analysis | CA1、CA7 | 無 | 沒有改變。個案是虛構的組織，不寫真實公司的失敗。 |
| MIS20 綜合專題 | `challenge-stages` | case-analysis、visualization | CA1、CA2、CA3、CA7、CA8、CA11 | 無（用 MIS17 的 CA11） | 五關照 §3.2，版面照 SA20：每關一節，後面的關卡把前面的參考成果當固定資料。只列真的用到的階段，所以拿掉 CA9、CA10。不加 `model-diagram`：藍圖沒有要求，加了就擴大範圍。 |

- 每堂都照 §3.2 的最低數量：至少 3 個情境、至少 1 個練習、至少 4 題測驗。發布閘門不放寬。
- `MIS_SHAPES` 每堂多一列（`misFromBlueprint`），沒有新的能力或活動。單元的安排：MIS15、MIS16 加入「治理、風險與法規」（`units.ts` 的註解早就這樣預告）；MIS17–MIS19 是一個新單元（暫名「投資、轉型與成敗」）；MIS20 自己一個「綜合專題」單元。

### 19.3 唯一的新引擎：CA11

**為什麼需要。** MIS17 的學習成果是「在預算限制下，為五個 IT 專案排出投資組合」。既有的題型只能寫死一個參考組合（分類題），價值相同的其他組合就會被判錯，也說不出違反了哪一個條件（預算、必選、相依、互斥）。另外，五個專案的 NPV、ROI、回收期要放在同一張表上比較，但 CA3 一個情境只有一組現金流量。

**形狀**（§5.5，對照目前的 `src/lib/case/types.ts`）：

- `CaseScenario` 多一個 `cashFlows?: (CaseFinance & { id: string; label: string })[]`，最多 12 個。
- `finance` 查詢多一個 `flow?`：情境有多個現金流量時必填。
- 衍生欄多一個 `{ op: 'finance'; flow: string; metric: 'npv' | 'roi' | 'payback' | 'total-cost' | 'total-benefit' }`。`payback` 只在每個現金流量都會回收時可用。
- `CaseExercise` 多一個 `portfolio`：`items`、`table`、`match`、`cost`、`value`、`budget`，以及選用的 `mandatory`、`requires`、`excludes`。答案是每個項目「投資」或空白。

**檢查。** 依序是 `portfolio.mandatory`、`portfolio.requires`、`portfolio.excludes`、`portfolio.budget`、`portfolio.optimal`。引擎列舉所有子集，最多 2¹² ＝ 4,096 個；**價值合計等於最佳值的組合都通過**。回饋只說「還有符合條件、價值更高的組合」，不說是哪一個。

**驗證器。** 至少要有一個可行組合，什麼都不選必須失敗，必選與互斥不能矛盾。每個常見錯誤必須失敗在它宣告的規則上（同其他練習，SA0 §17.4）。

**介面與載入。**

- 每個項目一列，有一個「投資／不投資」選單（沿用分類題的列，不新增元件）。下面顯示成本合計與預算。
- 檢查程式放在 `src/lib/case/check.ts`，跟著練習板延後載入（`case-lazy.tsx`）。
- 既有課程的初始 JavaScript 不能增加；量測後記在 TESTING_STATUS。不新增套件。

**測試。**

- §5.5 的手算例子：預算 1,000 時最佳是 A、B、E；加上「D 必選」之後是 B、C、D。
- 多個現金流量的 NPV、ROI、回收期，要和逐一放進 CA3 `finance` 算出的結果完全相同。
- 每一條檢查都故意拿掉一次，測試要抓得到；沒抓到的照實記錄。
- 12 個項目的列舉，在 CI 每項 5 秒的上限內完成。
- `e2e/case-analysis.spec.ts` 依題型填答的地方加上 `portfolio`：只用鍵盤，把參考組合的每一列選成「投資」。

**不做。**

- 多目標或其他最佳化。
- 超過 12 個項目。
- 小數金額：全部是整數元，折現率用基點，同 CA3。

### 19.4 分批（建議）

| 批次 | 課 | 先建的引擎 | 同批的其他事 |
|---|---|---|---|
| MIS-4a | MIS15、MIS16（+2，382 → 384） | 無 | 修正 `course-production.json` 的批次 81（MIS10–MIS14，§17）：補上 `pr` #158、`merged` `232be98`，`commit` 由 `TBD` 改成 #158 裡加入課程內容的 commit，再用腳本重算 COURSE_PRODUCTION_PROGRESS（五堂由「已完成（待合併）」變成「已發布」）。把 #198（SA-5、SA-6）的 Production 驗收寫進 TESTING_STATUS。 |
| MIS-4b | MIS17–MIS19（+3，→ 387） | **CA11** | 新單元。 |
| MIS-5 | MIS20（+1，→ 388） | 無 | 島嶼完成；CS 區的課全部發布（§19.5）。 |

- **理由。** MIS15、MIS16 不需要新引擎，編號又排在 MIS17 之前，可以先寫、先合併。CA11 的審查與風險只留在 MIS-4b。任何時候最多一個待整合 PR 加一個後續批次：MIS-4a 待整合時，MIS-4b 是後續；MIS-4a 合併後，MIS-4b 待整合，MIS-5 是後續。
- **另一種做法**（§6 原本的計畫）：MIS-4 是 CA11 加 MIS15–MIS19，一個 PR；MIS-5 是 MIS20。PR 比較大，MIS15、MIS16 也要等 CA11 一起審。
- 課程編號必須連續（`validateCurriculum`），所以三批只能依序合併。

### 19.5 MIS-5 要注意的

- MIS20 發布之後，管理資訊系統島 20／20 完成，**CS 區的課全部發布**。SA-6 讓島嶼完成時改過的測試（`world`、`world-config`、`world-paths`、`region-overview`、各島的 capability 測試）這次會再改一次。
- 拿「CS 區還有規劃中的課」當例子的測試，要換成別區的例子，同 SA-6 把 `world-config` 的例子換成深度學習。
- 不動 `mapState`、島嶼座標、3D 與旗標。

### 19.6 法規內容（MIS15、MIS16）

產品負責人在 §9.1a 第 3 項的決定照做：

- 只教原則，不寫條號與金額。
- 附權威來源、適用的法域與範圍、內容的檢視日期，以及「不是法律意見」的說明。
- **MIS16 標記為需要合格的專業人士審閱**。審閱真的完成之前，任何地方（課程、文件、PR、報告）都不寫「已審閱」。法規會修訂，寫課時以官方條文為準。

### 19.7 每一批的完成條件

同 SA 線的每一個 PR：

- TypeScript、ESLint、完整 Vitest（JDK 在 PATH）沒有錯誤。
- 只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的 release build 成功。
- 完整 E2E 在同步 main 之後再跑一次；開旗標的建置，測試程序也要設同一個變數。
- `e2e/case-analysis.spec.ts` 的課程迴圈自動涵蓋新課：每個練習的起始狀態不通過，只用鍵盤填入參考解答後通過，375 px 不水平捲動。
- Leak scan 沒有問題。
- 進度文件用 `scripts/curriculum-queue.ts`、`scripts/course-progress.ts` 重算，兩個 `--check` 都通過。
- 文件：本文件的實作紀錄、TESTING_STATUS（新的在前）、KNOWN_ISSUES。
- 已發布課程的頁面照舊，初始 JavaScript 不增加。
- 合併之後做 Production 驗收。

### 19.8 需要決定的事

1. **CA11 可以照 §19.3 做嗎？** 這是 MIS 唯一的新引擎，只用在 MIS17 與 MIS20。
2. **分批採 §19.4 的三批（建議），還是 §6 的兩批？**
3. **MIS16 的審閱。** §9.1a 的條件讀起來是「可以發布，但標記需要審閱」。請確認發布前是否一定要先有人審，以及由誰審。

### 19.9 沒有把握的地方

- MIS15 的 ARO（每年發生次數）會是小數，例如每年 0.2 次。CA7 的乘法要寫明小數位；寫課時金額用整數元、ARO 用一位小數，避免進位爭議。
- MIS17 的現金流量照 CA3：整數元、折現率用基點。回收期只在每個專案都會回收時當衍生欄；不回收的專案改用填答題。
- MIS20 的五關會用到 MIS15、MIS17 的做法；MIS-5 開始前，這兩堂已經發布。

## 20. MIS-4a 實作紀錄（2026-12-12，批次 103）

> 協調者 2026-12-12 的決定：CA11 照 §19.3 做；分三批（MIS-4a → MIS-4b → MIS-5），依序合併；MIS16 照產品負責人的條件（§9.1a 第 3 項）發布，不必等審閱，在 PR 說明與 KNOWN_ISSUES 註明「MIS16 待專業人士審閱」；由誰審閱是使用者的決定。批次編號 103 由協調者分配。
>
> 名稱：這裡的 MIS-4a、MIS-4b、MIS-5 是 §19.4 的新批次（協調者沿用這些名稱），和 §15–§17、TESTING_STATUS 裡 2026-12-09 的 MIS-4a（CA10，#143）、MIS-4b（MIS10–MIS14，#158）不是同一批；以批次編號 103、104 區分。

### 20.1 改了什麼

- **兩堂課**（已發布 384 → 386：分支從 main `cf876a7` 開始，開 PR 前併入 main `e8b0c8c`（ML14，#197）與 `2d9e299`（ML15，#199））：MIS15 資訊安全管理與風險（60 分，進階）、MIS16 資訊倫理、隱私與法規（55 分，中級），內容見 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)。兩堂都只用已建好的階段，沒有新的能力、活動、引擎階段或套件。
- **`MIS_SHAPES`**：MIS15 是 `decision-simulation`（CA1、CA2、CA7、CA8），MIS16 是 `case-study-board`（CA1、CA2），活動都是 `case-analysis`。`misFromBlueprint` 仍拒絕 MIS17–MIS20。
- **單元**：兩堂加入「治理、風險與法規」（MIS14–MIS16），單元的摘要跟著補上。
- **資料來源的修正**：`course-production.json` 的批次 81（MIS10–MIS14）補上 `commit` `6c301ee`（#158 裡加入課程內容的 commit，原本是 `TBD`）與 `merged` `232be98`，批次 100（SA17–SA20）補上 `pr` `#198` 與 `merged` `cf876a7`，這條工作線先前的批次 83（SA07，#154）與 84（MIS-BPMN，#162）的 `commit` 由 `TBD` 改為加入內容的 commit（`381935e`、`32786bd`），再用腳本重算 COURSE_PRODUCTION_PROGRESS：這九堂由「已完成（待合併）」改成「已發布」。批次 80、85（DSY）也還沒有 `merged`，屬於其他工作線，沒有在這一批修改，已告知協調者（批次 98 由 #197 補上了）。

### 20.2 課程的做法（和 §19.2 的對照）

- **MIS15** 接著 MIS14 的青石會計事務所（一年後，客戶入口網站上線，合夥人會議決定建立 ISMS）。風險矩陣是 25 條規則的決策表（可能性 × 衝擊的分數：1–4 低、5–9 中、10–16 高、20 以上極高），風險登錄表以 CA7 的 `rule` 衍生欄查出等級，矩陣在範例畫成格狀（CA8，列是可能性、欄是衝擊）。SLE、ALE、減少的 ALE 與年淨效益都是隱藏的 CA7 衍生欄；「年淨效益大於 0 的措施」是 `select` 加 `where`；「備份間隔比 RPO 長的系統」是 `where` 的 `other`（同一列的另一欄）。照 §19.2 沒有做「預算內選控制措施」（要 CA11），課文指向 MIS17。控制措施的表和 ALE 的表針對不同的威脅：同一個威脅的話，控制措施表的「導入前 ALE」會直接寫出 ALE 練習的答案。
- **MIS16** 接著 MIS06、MIS09 的海風茶飲（新版會員 App）。欄位 × 用途矩陣只檢查海風茶飲自己的設計規則（每個欄位至少一個用途、每個用途至少一個欄位、生日只用在生日優惠、位置只用在找附近門市、行銷只用 Email 或推播權杖），其餘的格子由學習者判斷，同 MIS14 的 RACI。決策表明寫是「海風茶飲的內部政策與本課的教學模型，不是法律的要求」。個資法與 GDPR 的比較只在課文與測驗，不出評分的練習：不讓學習者因為法律判斷被評分。

### 20.3 法規與標準的內容（§9.1a 第 3 項、§19.6）

- **只教原則**：兩堂都沒有條號，也沒有罰則的金額。
- **MIS16**：有一則醒目的說明，標題是「法規內容需要合格的專業人士審閱」，寫明不是法律意見、以官方條文為準、內容檢視日期 2026-12-12。權威來源寫明是全國法規資料庫的《個人資料保護法》與 EUR-Lex 的 GDPR（Regulation (EU) 2016/679），法域與範圍（不含國際傳輸、主管機關、兒童與特定行業、罰則、個案判斷）都寫在課文。撰寫時逐項對照了兩個官方網站 2026-12-12 的條文。全國法規資料庫標示個資法有部分修正條文尚未生效、生效日期未定，所以外洩的那一列寫的是生效中的條文，課文也說明了這件事。**課程、文件、PR 與報告都沒有寫「已審閱」**。
- **MIS15**：說明裡的來源是 ISO 與 IEC 發布的 ISO/IEC 27001、ISO/IEC 27002，以現行版本為準，不寫版次與條號；範圍只到一般觀念，不是驗證要求清單，也不涉及任何法域的法律；內容檢視日期 2026-12-12；不構成法律、稽核或驗證的建議。iso.org 拒絕自動讀取，標準本身也不公開，所以 ISO/IEC 27001 的敘述（七個部分的要求、附錄的控制措施與適用性聲明、沒有規定改善模型、由獨立的驗證機構驗證、ISO/IEC 27002 是指引）是依一般知識寫的，沒有對照標準原文；這一點寫在 PR 說明，請審閱的人確認。

## 21. MIS-4b 實作紀錄：CA11 與 MIS17–MIS19（2026-12-12，批次 104）

> 照 §19.3 的設計、§19.4 的分批。分支 `mis/4b-ca11` 從 MIS-4a 的 `6160ba6` 開始，#201 合併（main `4b7f49a`，386）之後併入 main。和 §20 一樣，這裡的 MIS-4b 是批次 104，不是 2026-12-09 的 MIS-4b（批次 81，#158）。

### 21.1 CA11：投資組合與多個現金流量

- **型別**（`src/lib/case/types.ts`）：
  - `CaseCashFlow`（`CaseFinance` 加上 `id`、`label`）；`CaseScenario.cashFlows` 放 2–12 個，和單一的 `finance` 二選一。
  - `finance` 查詢多了 `flow`：情境有 `cashFlows` 時必填，沒有時不能填。
  - 衍生欄 `{ op: 'finance', flow, metric, decimals }`：`flow` 是存放現金流量 id 的欄，`metric` 是 `npv`、`roi`、`payback`、`total-cost` 或 `total-benefit`。和其他算術欄一樣有 `decimals`，算出時四捨五入一次（§19.3 的草稿沒有寫 `decimals`，實作補上）。
  - 練習 `portfolio`；五條規則 `portfolio.mandatory`、`portfolio.requires`、`portfolio.excludes`、`portfolio.budget`、`portfolio.optimal`；`CASE_LIMITS` 多了 `cashFlows: 12`、`portfolioItems: 12`。
- **計算**：
  - `src/lib/case/finance.ts` 的 `financeOf` 決定查詢讀哪一個現金流量；查詢（`query.ts`）與衍生欄（`derive.ts`）都用 CA3 原本的 `analyzeFinance`，所以每個現金流量的結果和單獨放進 `finance` 完全相同。
  - 衍生欄的 `flow` 格空白時值也空白。下列情形會拋出錯誤，由驗證器回報：查不到現金流量、ROI 遇到沒有成本的現金流量、回收期遇到不會回收的現金流量。
  - `src/lib/case/portfolio.ts`：每個項目在表中恰好一列，成本是數字欄，價值是一個分數（同排名的 `by`：一欄、兩欄相乘或整數權重的加權和）。
  - 列舉全部 2ⁿ 個組合。成本與預算化成同一個分母，價值化成另一個分母，每個組合的合計只要一次整數加法（去掉最低位的那個組合再加一項），全程精確。
- **檢查**（`check.ts`）：
  - 依序檢查必選、相依、互斥、預算。必選的失敗標在該項目，相依與互斥標在第一個項目，預算不標在任何一列。
  - 四項都符合時，才比較價值合計和最佳值：價值合計等於最佳值的組合都通過；較差的組合只會得到「符合所有條件，價值合計 N；還有符合條件、價值更高的組合」，不說是哪一個。
  - 參考解答是列舉順序中第一個最佳組合。
- **驗證**（`validate.ts`）：
  - 現金流量：2–12 個，id 與名稱不重複，每一個都要符合 CA3 的形狀，不和 `finance` 並存。
  - 投資組合：
    - 2–12 個項目，都是情境的卡片，每個項目在表中恰好一列。
    - 成本與價值的欄是數字欄，成本是不小於 0 的整數。
    - 預算是 0 到上限之間的整數。
    - 必選、相依、互斥只能點名自己的項目，同一組不能重複。互斥不分順序，所以 [A, B] 與 [B, A] 算重複。
    - 至少一個組合符合全部條件（必選的兩項互斥時就沒有）；什麼都不選必須失敗。
  - 示範例子（`worked`）的判斷改成逐一看每個現金流量。
  - 題目問某個現金流量的指標，而頁面上已顯示的 `finance` 欄有同一個指標、某一列正是這個現金流量時，驗證器拒絕：答案已經寫在表上。
- **介面**：
  - 練習板（`case-board.tsx`）先列出條件，每個項目一列「投資／不投資」選單（同分類題的列），再列出成本合計、預算與價值合計，隨選擇更新；超過預算時寫「（超過預算）」。
  - 一列只在有點名它的失敗時才標成錯，不會單獨標成對，因為組合是整體通過或失敗。
  - 課程頁（`case-lesson.tsx`）每個現金流量畫一張表，標題是它的名稱；示範的現金流量在自己的表下列出回收期、ROI 與 NPV。
  - 參考解答列出每一個最佳組合與它的成本、價值合計，並寫出符合條件的組合共有幾個。
  - 有投資組合練習的課，練習上方的說明多一句檢查方式。
  - 隱藏的衍生欄若是投資組合讀的成本或價值，練習會寫出它的算法。
- **測試**：
  - `tests/case-portfolio.test.ts` 24 項：§5.5 的手算例子與「D 必選」；每條條件的順序與訊息；同分的組合都通過；以加權分數當價值；12 個項目列舉 20 次在 2 秒內；驗證器的每一條；多個現金流量的每個指標和逐一放進 CA3 相同；衍生欄的空白與錯誤；已顯示的 `finance` 欄回答了題目時拒絕。
  - `tests/case-portfolio-dom.test.tsx` 5 項：選單的名稱、合計的更新、失敗標在哪一列、說明與參考解答、多個現金流量的表。
  - 故意改壞 18 處（每條檢查、列舉的每個條件、同分、`flow` 必填、回收期欄、空白格、驗證器的四條），**第一輪 17 處被抓到**：列舉時的相依條件拿掉沒被發現，因為測試裡的相依沒有改變最佳組合。補上「A 要 D」的測試（最佳由 A、B、E 變成 B、C、D）之後，18 處都抓到。
  - `e2e/case-analysis.spec.ts` 依題型填答時加上 `portfolio`：只用鍵盤在參考組合的每一列打「投資」，並確認合計沒有超過預算。
- **載入前不能操作**（協調者 2026-12-12 要求確認）：投資組合的選單、「檢查」與「重設」都在個案練習板自己的停用 fieldset 裡（MIS-3a 的做法），頁面水合之前全部停用並說明原因。它沒有另外用 #204 的 `HydrationGate`：兩者的做法相同，再包一層只會多一個 fieldset 與一則重複的說明。
  - `tests/case-board-hydration-dom.test.tsx` 加上 MIS17 的投資組合：伺服器的 HTML 裡每個控制項都停用、沒有控制項在 fieldset 外面；水合沒有錯誤；水合之後的選擇才進入合計與檢查。故意讓投資組合不停用、或把它畫到 fieldset 外面，測試都抓得到。
  - `e2e/case-board-hydration.spec.ts` 加一項：扣住練習的程式，在 MIS17 的課程頁用滑鼠與鍵盤操作選單，選擇、合計與檢查結果都不變；程式載入之後同一個選單可以用。桌機與手機都通過；同一項測試在「投資組合不停用」的建置上失敗（7 個控制項可以用）。
- **沒有做**（同 §19.3）：多目標最佳化、超過 12 個項目、小數的成本與預算。價值可以有小數（分數的欄最多四位小數）。

### 21.2 課程的做法（和 §19.2 的對照）

- **已發布 389 → 392**（併入 main `512a44da`，ML18 之後；分支從 386 開始）：MIS17 IT 專案組合與投資評估（60 分）、MIS18 數位轉型（60 分）、MIS19 資訊系統成敗個案分析（55 分），都是進階，內容見 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)。新單元「投資、轉型與成敗」。`MIS_SHAPES`：MIS17 是 `cost-calculator`（CA1、CA2、CA3、CA7、CA11），MIS18 是 `case-study-board`（CA1、CA2、CA7、CA8），MIS19 是 `case-study-board`（CA1、CA7）。
- **MIS17** 接著 MIS15 的青石會計事務所（客戶入口網站已經上線，第二期是候選專案之一）。五個專案各一個現金流量，表上的 NPV、ROI 與回收期是隱藏的 `finance` 衍生欄，NPV 合計又是投資組合的價值。P3（合規）必選、P4 相依 P5；預算 5,000,000 元時有 8 個符合條件的組合，只有一個最佳（P2、P3、P4、P5，NPV 合計 1,719,854 元），照 NPV 由高到低挑會少 163,856 元。「P4 要 P5」在這個預算下不改變最佳組合，只有「P2、P3、P4」這個常見錯誤會碰到它。電話系統的示範例子用 8% 與 12% 兩種折現率，兩個方案的 NPV 高低會反過來。
- **MIS18** 用 CA8 的格子決策表畫影響力 × 關注度方格，折線圖畫全廠七個時點（基準與六個半年）的計畫保養與故障停機時數。Kotter 的八個步驟、Lewin 的三個階段、ADKAR 與商業模式圖的九個區塊寫在課文裡，依一般知識寫，撰寫時沒有對照原始出處。
- **MIS19** 的前後呼應：失敗原因延續 MIS01 的技術面與社會面，再把社會面分成管理與組織；和目標的差距、兩站的差距與 App 簽收率是 CA7 衍生欄。DeLone 與 McLean 模型、TAM 是依一般知識寫的，撰寫時沒有對照原始論文。
- **三堂都是虛構的組織與示意數字**，沒有寫真實公司的成敗個案。

### 21.3 這一批定下來的寫課規則

- **分類題不洩漏類別**：練習板照 `items` 的順序列出項目。參考答案通常是一類一類寫的，用 `Object.keys(答案)` 當 `items`，同一類的項目就會排在一起，看位置就猜得到。新課的 `items` 取情境卡片的順序，卡片本身也打散。`tests/mis-capability.test.ts` 對 MIS17–MIS19 檢查：沒有一個分類題的項目完全依類別分組，而且測驗裡「正確選項最長」的題目不超過一半。
- **既有課程沒有改**：全站 146 個分類題裡有 47 個是分組的（都在這一批之前發布）。MIS-5 已在共用層修正（§22.1）。
- 測驗的題目與解說不寫出同一課練習的答案；需要數字時另外用一組。

## 22. MIS-5 實作紀錄：MIS20 與分類題的顯示順序（2026-12-12，批次 108）

> 分支 `mis/5-capstone`，接在 MIS-4b（`mis/4b-ca11`）之後。沒有新的引擎階段、能力、活動或套件。

### 22.1 分類題的顯示順序（共用層）

- **問題。** 練習板與情境的卡片清單都照課程資料的順序列出。146 個分類題（MIS20 之前）裡，65 個從練習板的位置看得出答案：49 個同類的項目連在一起，15 個照固定的週期輪流，1 個照選項的順序一對一。情境的卡片清單也有 72 題看得出來，所以只改練習板不夠。
- **做法。** `src/lib/case/display-order.ts`：
  - `orderTells` 判斷一個順序有沒有透露分類：連在一起、週期輪流、照選項的順序。
  - 順序沒有透露時，**照課程原本的順序**；透露時，用情境的 `id` 當種子洗牌，取第一個沒有透露的排列。沒有執行時的亂數，伺服器、瀏覽器與重新整理後都相同。
  - 卡片清單只移動那一題用到的卡片，其他卡片留在原位（例如 SA06「前五句是主要流程」仍然成立）。需要換順序的練習板跟著卡片清單的順序。
- **套用的位置。** `case-lesson.tsx`（伺服器端）在把練習交給練習板之前換好順序，所以練習板、檢查結果、參考答案、Tab 鍵與螢幕閱讀器都是同一個順序，用戶端沒有多出程式。課程資料、檢查規則與答案都沒有改。
- **使用中不會重排。** 順序在練習板拿到項目之前就決定好，作答、檢查、重新 render 都不會移動項目。**重設的契約**：清掉全部選擇與檢查結果，順序不變。
- **識別用卡片的 `id`。** React 的 key、答案與檢查結果都以卡片的 `id` 為準，不依賴位置。評分和順序無關；唯一會跟著順序變的文字，是「每個類別最多一個」的訊息裡列出項目的先後。
- **改了一句解說。** SA15 `sa15-x-adr` 的「前兩句是做決定之前的事實」指的是原本的位置，改成直接說內容。
- **測試。** `tests/case-display-order.test.tsx` 對每一堂已發布課程的每一個分類題檢查：練習板與卡片清單都沒有透露、項目沒有增減、沒有透露的維持原順序、重複套用結果相同，以及伺服器輸出的 HTML 就是這個順序；MIS-4b 找到的 47 題另外逐題列名檢查。評分：參考答案、每個也算對的答案、每個常見錯誤、每個項目放到每個類別，以及空白作答，檢查結果都和原本的順序相同。操作：每一題都實際作答、重新 render、檢查、答錯一項、重設，順序都不變。`e2e/case-analysis.spec.ts` 在瀏覽器裡檢查三種型態各一題：伺服器的 HTML、載入後、重新整理後三者相同，Tab 鍵照畫面的順序，檢查與重設之後不重排。
- **卡片自帶的編號（協調者 2026-12-12 指定）。** 位置打散之後，卡片上的編號仍可能透露分類。把每一題的項目照卡片上的標記排序（編號、字母、序數、日期、星期、時間、文字裡的第一個數字、出處的編號），再用 `orderTells` 判斷：
  - 三題有問題，已重新編號，編號就是頁面由上到下的順序：SA05 `sa05-x-moscow`（S1–S9，Must 剛好是 S1–S4；估點表的列也照新編號排）、UX06 `ux06-x-gap`（S1–S8，照固定的週期輪流）、DSY08 `dsy08-x-snippets`（範例 1–9，同類連在一起）。正文、提示、解說與常見錯誤裡引用的編號一起改。
  - 以卡片文字（去掉編號）比對新舊內容：項目、答案、也算對的答案、常見錯誤、上限與估點都相同。
  - SA05、UX06、SA15 升為 1.0.1，DSY08 升為 1.0.2（SA15 是上面那句解說）。
  - 三題經判斷不改（協調者同意），測試以練習 id 逐一列出，附理由與允許的標記種類，不用範圍或樣式比對：SA16 `sa16-x-classes`（金額就是要分類的內容）、IXD01 `ixd01-x-feedback`（操作要多久就是判斷的依據）、IXD04 `ixd04-x-messages`（八則中五則有數字，分別是本數、時間、錯誤代碼與日期，不是同一種編號）。
  - 測試：`tests/case-display-order.test.tsx` 的「the cards' own labels give nothing away either」。三題的舊版都會讓它失敗；課程裡列出這些項目的表格也檢查。29 題排序練習另外查過一次，沒有這種編號。
- **寫新課時。** `items` 仍建議照情境卡片的順序、卡片自己打散；忘了也會由共用層處理。**卡片上的編號共用層不會改**：編號要照打散後的順序給，否則測試會失敗。

### 22.2 MIS20 管理資訊系統島綜合專題

- **已發布 395 → 396**（接在 MIS-4b 與 ML19–ML21 之後），**管理資訊系統島 20／20 完成，程式與資訊群島的課全部發布**。新單元「綜合專題」。`MIS_SHAPES`：`challenge-stages`（CA1、CA2、CA3、CA7、CA8、CA11），和 SA20 同一個活動與版面。進階，75 分，內容見 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)。
- **個案「木岸家居」**（虛構，數字都是示意）：一座工廠、一座倉庫、十二家門市與網路商店的家具公司，寫一份三年的資訊系統策略規劃書。五個關卡是規劃書的五章：策略與流程、系統藍圖、投資組合、風險與治理、轉型計畫與 KPI。
- **投資組合和 MIS17 的教學重點不同。** 六個候選專案、預算 12,000,000 元，B（門市 POS）必選，C（排程）與 E（儀表板）都要有 A（ERP）。A 自己的 NPV 是負的（−843,590 元），照 NPV 由高到低挑永遠輪不到它；最好的組合卻是 A、B、C、E（3,710,676 元，符合條件的 11 個組合裡唯一最高），比照名次挑的 B、D、F 多 342,771 元。另外用 Python 的分數運算重算過六個 NPV 與全部組合，結果相同。
- **和 §3.2 的規劃不同的地方。** 「主資料 × 系統」是課文裡的表，不是矩陣練習；領先或落後是 KPI 表上的一欄，不另外做分類題；沒有單獨算一個 NPV 的練習（投資組合本來就要算六個）；風險等級用 3 × 3 方格。
- **達成率的定義和 MIS12 不同**：MIS12 的營收達成率是實際 ÷ 目標；這一課的 KPI 有起點，用（現況 − 基準）÷（目標 − 基準）。課文有說明。
- **第五關會透露第三關的答案**：里程碑是用入選的專案寫成的。課文請學習者先做完第三關再往下看；SA20 的後面關卡也是這樣接著前面的參考成果。
- **沒有入選的 CRM。** 藍圖有 CRM，但投資組合沒有選它；課文與解說寫明兩個需求這次沒有系統、由誰暫時負責、什麼時候再評估。
