# UX 研究島的能力規劃（UX-0）

> **2026-12-11 更新**：UX-1（登錄與 UX01–UX04）由 coordinator 改派給課程主 Session（DSY 的工作線）完成，見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)。下面保留 UX-0 當時的內容。
>
> 日期 2026-12-09。分工（2026-12-09 與整合 Session 確認）：UX 研究島屬於 MD2 Session；設計系統島（DSY）屬於整合 Session（[DSY0](DSY0_DESIGN_SYSTEMS_CAPABILITY.md)）。
>
> 本文件是 UX-0：一份逐課稽核，加上依稽核提出的能力規劃。它沒有寫課，也沒有改程式。登錄（`UX_SHAPES`、`uxFromBlueprint`、`ISLAND_IDS`）是 UX-1 的第一步。
>
> **整座島不算準備好**：每一課各自標示能不能寫。

## 1. 依據

- 藍圖：`docs/planning/data/curriculum-blueprint.json` 的 UX01–UX15（島 `ux-research`，區域 design，15 堂）。這份文件不改藍圖的標題、目標、先修或活動名稱。
- 能力現況（main `8d5e695`）：
  - `case-analysis` 已建 CA1–CA4、CA7（`derive.ts`）、CA8（`chart.ts`：長條圖與折線圖）、CA9；CA10 在 #143。
  - `model-diagram` 已建 MD1（使用案例）與 MD2（流程核心、BPMN、DFD，#144）。MD2 的 BPMN 可以不畫池（整張圖是一個隱含的池），練習的檢查有 `path`／`no-path`。
  - `web-code` 屬於整合 Session，單一寫入者在 `src/lib/webcode/`。
- 先例：
  - [SA0](SA0_MODEL_DIAGRAM_CAPABILITY.md) §6.6 的 UX 列：UX02、UX12 原本預告用 MD5 的活動記法，UX10 要新的記法，UX09 的旅程地圖留給 UX-0 決定。
  - [MIS0](MIS0_CASE_ANALYSIS_CAPABILITY.md)：以 `MIS_SHAPES` 逐課對應，部落格式的藍圖活動名稱不登錄成課程活動。
  - [CURRICULUM_READINESS_AUDIT](../planning/CURRICULUM_READINESS_AUDIT.md) 的 UX 列。
- `validateCurriculum` 的 01..n 規則：一座島發布的課是它依編號的前 n 堂。**編號即位置**：前面一課不能寫，後面的都要等。

## 2. 本島教什麼，和相鄰的島怎麼分

- UX 研究島教**研究方法與研究整理**：研究問題與計畫、訪談、問卷、觀察、親和圖、人物誌與 JTBD，以及整理出的旅程地圖、資訊架構、User Flow、線框，最後以可用性測試驗證。
- 系統分析與設計島（SA）：需求工程與模型（SA04 需求、SA06 使用案例、SA07 流程）。UX 引用它們，不重教。
- UI 設計島與互動設計島：畫面與互動的設計與實作（`web-code` 的設計實驗室）。
- 設計系統島（DSY）：token 與元件規範。
- 不教：統計推論（只到描述統計；UX05 的抽樣誤差只說明概念，計算留給 AIF13）、法律意見（UX03 的個資保護只到原則，見 §6 R2）。

## 3. 逐課稽核

「能寫」是指現在的 main 上就能寫並通過發布閘門；「等」是指等的東西。

| 課 | 藍圖活動 | 練習要檢查什麼 | 能力與階段 | 現況 |
|---|---|---|---|---|
| UX01 使用者體驗與可用性 | case-study-board | 把敘述分類成 UX、可用性或介面設計；把陳述分類成假設、研究發現或個人意見；可用性五要素的矩陣 | case-analysis CA1、CA2 | **能寫** |
| UX02 以使用者為中心的設計流程 | process-model | 雙鑽石的四個階段排序；把活動歸到階段；**畫出一個小專案從研究到交付的流程**，含「測試不通過就回到發展」的迭代 | case-analysis CA1、CA2＋model-diagram MD2（BPMN 子集：一個池、研究與設計兩條泳道、互斥閘道與結構化的迴圈） | **能寫**（MD2 已在 main） |
| UX03 研究問題、研究計畫與研究倫理 | requirements-board | 把模糊需求改寫成研究問題（選出可回答的）；依問題選方法的決策表；知情同意流程的步驟排序 | case-analysis CA1、CA2 | **能寫**，有內容條件（§6 R2） |
| UX04 使用者訪談 | case-study-board | 找出引導式問題並分類；把追問排在對的位置；把筆記分成行為、情境、意見 | case-analysis CA1、CA2 | **能寫** |
| UX05 問卷與量化研究 | data-explorer | 找出有偏誤的題目；量表與題型的決策表；以固定的回收資料算比例、平均與分組，讀長條圖並說出限制 | case-analysis CA1、CA2、CA7、CA8 | **能寫**（CA7、CA8 已建） |
| UX06 觀察與情境研究 | case-study-board | 把觀察紀錄中說法與行為不一致的地方配對；分類觀察 | case-analysis CA1、CA2 | **能寫** |
| UX07 研究資料整理：親和圖 | case-study-board | 把筆記依主題分類（可接受的另一個主題用 `accept`）；從主題選出有證據的洞察 | case-analysis CA1、CA2 | **能寫** |
| UX08 人物誌與 JTBD | requirements-board | 依研究資料選出人物誌的目標與痛點；把陳述改寫成 JTBD 的格式（選擇）；找出刻板印象的描述 | case-analysis CA1、CA2 | **能寫** |
| UX09 使用者旅程地圖 | process-model | 旅程是「階段 × 列（行為、接觸點、感受、痛點、機會）」的格狀表：補完格子（矩陣）、依感受分數畫出的情緒曲線找出最低的兩個階段、把機會點配到痛點 | case-analysis CA1、CA2、CA7、CA8（不是流程圖：§4 D2） | **能寫** |
| UX10 資訊架構：分類、標籤、導覽 | process-model | 為內容分類與命名（分類）；**畫出網站地圖**：每頁只出現一次、只有一個上層、深度不超過 3 | case-analysis CA1、CA2＋model-diagram 新階段 **MD7 資訊架構樹**（§4 D3） | **等 MD7** |
| UX11 卡片分類與樹狀測試 | data-explorer | 以固定的卡片分類結果算同組比率；樹狀測試的成功率、直接成功率與第一步點擊；依結果選出要改的導覽 | case-analysis CA1、CA7、CA8 | 能力已有，**因 01..n 等 UX10** |
| UX12 User Flow 與任務流程 | process-model | 畫出註冊流程：決策點、錯誤與返回路徑；`path`／`no-path` 檢查錯誤之後能回到表單、成功之後不會再回到驗證 | model-diagram MD2（BPMN 子集，沒有池；§4 D1）＋case-analysis CA1 | 能力已有，**因 01..n 等 UX10** |
| UX13 Wireframe | case-study-board | 低擬真到中擬真的線框：每個練習一張固定的線框頁，以面板調整頁面宣告的屬性，行為檢查；面板表達不了的決定改在 case 板上分類或標註固定的線框 | web-code 的設計實驗室（W18，只用既有的控制項種類，§4 D4）＋case-analysis CA1、CA2 | 能力已有，**因 01..n 等 UX12** |
| UX14 可用性測試與嚴重度評估 | case-study-board | 測試任務的好壞；把問題歸到啟發法並排嚴重度（決策表）；五人測試的發現次數 | case-analysis CA1、CA2、CA7 | 能力已有，**因 01..n 等 UX13** |
| UX15 綜合專題 | challenge-stages | 分關：研究計畫 → 親和圖 → 旅程 → 資訊架構 → 測試發現 → 建議 | case-analysis＋model-diagram（MD2、MD7） | 等 UX14 |

**現在就能連續發布的是 UX01–UX09（9 堂）**；UX10 等 MD7，UX11、UX12 因編號跟著等；UX13–UX15 的能力已有（§4 D4），因編號跟著等 UX12。

## 4. 能力的決定

### D1. UX02、UX12 用 MD2 的 BPMN 子集（不等 MD5）

- SA0 §6.6 原本預告 UX02、UX12 用 MD5 的 UML 活動記法。MD5 是 SA-3 的階段，還沒有排程；MD2 的流程核心（可達、閘道成對、`path`／`no-path`、結構化的迴圈）已經涵蓋這兩課要檢查的事。
- UX02：一個池、研究與設計（或研究員、設計師、使用者代表）泳道；「可用性測試沒有通過就回到發展」是結構化的迴圈。
- UX12：沒有池與泳道；畫面與步驟是工作，決策點是互斥閘道，錯誤之後回到表單是迴圈。課文說明業界的 User Flow 常用流程圖符號，本課用 BPMN 的子集畫同一件事（形狀不同、意思相同），並與 SA07 的 BPMN 一致。
- 這是工程決定，可逆：MD5 建好後，UX12 可以改成活動記法並升版。

### D2. UX09 的旅程地圖用 case-analysis 的格狀表與 CA8 的折線圖

- 旅程地圖本身就是「階段 × 列」的表格，不是節點與邊的圖。用 model-diagram 畫它要新的記法，卻沒有可以檢查的結構規則。
- 格狀表（`CaseTable`）表示地圖；感受分數以 CA8 的伺服器折線圖畫成情緒曲線，旁邊有等效的表格。練習是矩陣（補格子）、依 CA7 的排名找出最低的階段、把機會配到痛點。
- 藍圖的活動名稱 `process-model` 不改；`UX_SHAPES` 把 UX09 對應到 `case-analysis`。SA01 已有同樣的做法（藍圖 process-model，課用 case-analysis）。
- DSY-0 沒有沿用 SA01 的先例（DSY11 等 MD2）。這裡沿用，因為旅程地圖本來就是表格，不是流程。

### D3. UX10 需要新的引擎階段 MD7（資訊架構樹）

- 記法 `sitemap`：
  - 節點是頁面（一種）；邊是「上層 → 下層」（一種）。
  - 排版沿用 MD2 的分層排版（樹是分層圖的特例）；文字版逐層列出。
- 規則：
  - 記法的規定：只有一個根；每頁恰有一個上層（根除外）；沒有迴圈；每頁都從根走得到。
  - 本課的規則（標示「本課的規則」）：
    - 深度不超過 3（藍圖目標「不超過三層」）；
    - 同一個標籤只出現一次；
    - 同一層的標籤不重複用詞（選用，檢查同層標籤的第一個詞）。
- 練習的檢查沿用 MD1／MD2 的 `node`／`edge` 與 `fromReference`；新增 `depth`（某頁在第幾層）。
- 預估規模：約 MD1 的一半（不需要新的排版與編輯器元件，只有記法設定、規則與編輯器的元素清單）。編輯器沿用結構化表單（SA0 §14.1a：不用畫布、不用拖放、可用鍵盤）。
- 命名：MD3–MD6 已預留給 SA（類別、循序、狀態與活動、架構），所以用 MD7。
- **已建好（2026-12-12，[SA0](SA0_MODEL_DIAGRAM_CAPABILITY.md) §30）**，和上面的設計有五處不同：有自己的排版；編輯器以每頁一個「上一層」選單取代關係清單；「每頁只有一個上層」標成本課的規則；深度是選用的規則，UX10、UX15 的練習要以 `rules: ['ia.depth']` 打開；沒有「同一層的標籤不重複用詞」。

### D4. UX13 的線框（2026-12-09 與整合 Session 確定）

- **用 web-code 的設計實驗室**（UI、IXD 的做法），條件如下：
  - 每個練習一張固定的線框頁。
  - 面板只用既有的 W18 控制項種類（`WebControl` 的 `input`：main 上是 `keyword`、`length`、`number`、`color`、`scale`、`weight`，W18d 合併後加上 `token`）；每個控制項改這張固定頁面上一個宣告的屬性。
  - 檢查是行為的檢查，同 UI、IXD。
  - 不能自由畫圖、不能拖曳方塊，也不為這堂課新增控制項種類。負責人的指示排除了通用的設計編輯器與類似 Figma 的畫布。
- **規則**：某個線框的決定若不能用上面的控制項表達，那個練習改用 case-analysis：在 case 板上分類或標註一張固定的線框（伺服器畫的灰階方塊與標籤），學習者不自己畫。
- 實作在 `src/lib/webcode/` 的部分屬於整合 Session；UX13 只使用既有的種類，不改那裡的程式。

## 5. 批次（建議）

| 批次 | 內容 | 前提 |
|---|---|---|
| UX-1 | 登錄（`ISLAND_IDS` 加 `ux-research`、`UX_SHAPES`、`uxFromBlueprint`、單元）＋UX01–UX04 | 與 DSY-1 的 `ISLAND_IDS` 修改依序合併 |
| UX-2 | UX05–UX09 | UX-1 |
| MD7 | 資訊架構樹的引擎階段（只有引擎，0 堂） | 可與 UX-1、UX-2 平行 |
| UX-3 | UX10–UX12 | MD7、UX-2 |
| UX-4 | UX13–UX15 | UX-3；UX13 依 §4 D4 的條件 |

每批照 SA、MIS 的做法驗證：
- 在隔離副本跑 tsc、ESLint、完整 Vitest、只設世界旗標的建置與初始 JavaScript 比較；
- E2E：每個練習的起始狀態未通過、只用鍵盤填入參考解答後通過、375 px 不水平捲動；
- 洩題掃描、兩個進度文件的 `--check`、測驗逐題核對；
- 合併後驗收 Production。

## 6. 風險與內容條件

- **R1 虛構的組織與資料**：情境用一個延續的虛構產品，數字是示意的，不用真實公司、使用者或研究結果。
- **R2 研究倫理與個資保護（UX03、UX04、UX06、UX14）**：
  - 只教原則（知情同意、最少蒐集、匿名化、保存期限、撤回同意）。
  - 比照 MIS0 §9.1a 第 3 項的條件：寫明參考的權威來源、適用的法域與範圍、內容的檢視日期，並附免責聲明。
  - 不宣稱經過法律專業審閱。
- **R3 量化的界線（UX05、UX11）**：
  - 只用描述統計與比率；
  - 樣本數小時的限制以文字說明，不計算信賴區間；
  - 「五人測試找到大部分問題」寫明是經驗法則與它的前提。
- **R4 01..n 的連鎖**：UX10（MD7）擋住後面所有的課。MD7 可以先做，讓 UX-3 不必等。
- **R5 共用的登錄檔**：UX-1 與 DSY-1 都會在 `schema.ts` 的 `ISLAND_IDS` 加島，也都改 `lessons.ts`、`units.ts`、`island-capabilities.json` 與 `course-production.json`。依合併順序，後合併的一方同步。`ISLAND_IDS` 依群島的順序排列（UI、UX、IXD、DSY；IXD-1a 的紀錄），所以 `ux-research` 插在 `ui-design` 與 `interaction-design` 之間，`design-systems` 在 `interaction-design` 之後，兩邊改的是不同位置；島在世界上的位置由 `islands.ts` 的 `fromPlan` 決定（`ux-research` 是設計區的第 2 座，已存在），不因登錄順序改變。

## 7. 需要決定的事

- **不需要負責人決定**：D1–D3 都是工程決定，沿用既有的能力與 SA0 §14.1a 的原則，可逆。
- **兩個 Session 的協調**（已確定，2026-12-09）：D4 用設計實驗室，條件與例外見 §4 D4；UX-1 與 DSY-1 誰後合併誰同步。
- **負責人可以推翻的教學取捨**（列出供知悉，不擋工作）：
  - UX12 的 User Flow 用 BPMN 的子集，不用業界常見的流程圖符號；
  - UX09 的旅程地圖以表格與折線圖呈現，學習者不自己畫。

## 8. UX10–UX15 的規格（2026-12-12 起草，UX-3 加入）

### 8.1 六堂課接成一條線

沿用「港灣運動中心」的情境，人物與數字都是示意的。每堂課的產出是下一堂的起點：

| 課 | 產出 | 下一課怎麼用 |
|---|---|---|
| UX10 | 改版網站的網站地圖（三層以內） | UX11 拿它做樹狀測試 |
| UX11 | 卡片分類與樹狀測試的結果、要改的導覽 | UX12 的起點是這個導覽 |
| UX12 | 會員註冊的 User Flow（含錯誤與返回） | UX13 依它畫出畫面 |
| UX13 | 註冊流程的中擬真線框與標註 | UX14 拿它測試 |
| UX14 | 五人測試的問題清單與嚴重度 | UX15 的測試發現 |
| UX15 | **另一個功能**（候補與退費）的研究報告 | — |

UX15 換一個功能，學習者才不會只是把前面的答案抄一遍。

### 8.2 和前面各節不同的決定

- **UX12 維持 BPMN 的子集**（§4 D1）。MD5 的活動圖後來建好了，但 UX02 已經教過 BPMN，學習者不必再學一套符號；課文說明業界常用的流程圖符號，形狀不同、意思相同。
- **UX13 不用面板排版面**（改寫 §4 D4）。面板的控制項能改顏色、字級、字重、行高、間距與字型，沒有一項能改版面的排列；case-analysis 的情境也沒有畫線框的欄位。所以線框用 web-code 的固定頁面顯示（灰階、只讀），練習以 case-analysis 為主，只有「讓主要動作最明顯」用面板。這是 UI01 已經在用的組合，不加控制項，也不加畫布。
- **UX15 沒有 web-code**。`model-diagram` 只能和 case-analysis、visualization、program-code 同課（`schema.ts` 的 `MODEL_COMPANIONS`），專題用 case-analysis＋model-diagram＋visualization。
- **三層把首頁算進去**：首頁 → 分類 → 頁面。
- **網站地圖的練習不要求和解答一樣**：題目寫明要求，只檢查這些要求，另一種合理的安排寫進 `alternatives`。一張地圖最多 12 頁。

### 8.3 UX13–UX15 的練習（UX-4，已發布）

十五堂都已發布，內容見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)。

| 課 | 能力 | 練習 |
|---|---|---|
| UX13 Wireframe | case-analysis CA1＋web-code W1、W16、W18 | 內容優先的排序；低擬真線框各適合哪個情況；流程的每一步落在哪張畫面（矩陣）；調整中擬真線框的深淺、字級與間距（面板）；每則標註說的是什麼 |
| UX14 可用性測試與嚴重度評估 | case-analysis CA1、CA2、CA7 | 測試任務的毛病；主持人說的話是否引導；依影響、能不能自行恢復與遇到的人數評嚴重度；五人測試的完成率與每個問題遇到的人數；排出修正的先後 |
| UX15 綜合專題 | case-analysis＋model-diagram（MD2、MD7）＋visualization，`challenge-stages` | 五關：研究計畫；整理成洞察；旅程的最低點與候補功能在網站地圖的位置；候補流程與問題的嚴重度；每條建議配到證據 |

- UX13 只引用 IXD03 的擬真度，不重教；它教怎麼從流程到線框。
- UX14 的「五人就夠」寫成經驗法則，說明前提（單一使用者群、每個問題被一個人遇到的機率約三成）並附來源；受測者的同意與錄影沿用 UX03 的原則與免責聲明（§6 R2）；嚴重度的等級標明是本課的教學模型。
- UX15 的 `challenge-stages` 只用 case-analysis 與 model-diagram。SA20 已經證明這個組合可行，所以沒有另外用占位內容試跑。
