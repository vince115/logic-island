# AG0：AI 代理島與 GEN16–GEN20 的規格

> 2026-12-16，**coordinator 已核准**，§9.1 的 7 項都照建議。只有規格，還沒有寫引擎或課文。
> 範圍是 AG01–AG25 與 GEN16–GEN20，共 30 堂。課程總數、順序、先修與藍圖都不變。
> 承接 [LLM10_APPLICATION_ENGINES](LLM10_APPLICATION_ENGINES.md)（LLM 線的規格，引擎 D–J，合併後這個連結才有效）。

## 1. 結論

- **AG 島需要六個引擎**（AE1–AE6）。GEN16–GEN20 只需要兩個小的（GE11、GE12），其餘用現有的。
- **開工不需要使用者決定**：不用付費 API、新套件、模型下載或 GPU。可以選擇要不要多做的項目在 §9.2。
- **可以開工的時間由 LLM 線決定**：LLM10 發布後就能做 GEN16、AG01、AG02。
- **AG12 的藍圖目標寫的是舊版協定**。MCP 現行版本（2026-07-28）已經取消連線時的初始化握手。課程教現行版本，舊版只用來對照（§4）。藍圖文字不改。
- 所有「模型」都是課程寫好的決策規則，**不是真的模型**。每個畫面都要寫明。

## 2. 相依順序

| 等到哪一堂發布 | 就可以發布 | 等的那一堂由誰做 |
|---|---|---|
| LLM10 | GEN16、AG01、AG02 | LLM 線 |
| LLM12 | AG03–AG08 | LLM 線。AG03 會沿用 LLM13 的引擎，所以排在那一批之後 |
| LLM15 | AG09–AG19（AG10 另需 LLM14，會先完成） | LLM 線 |
| LLM20 | AG20–AG25、GEN17–GEN20 | LLM 線 |

- CN14、CN18、AIF03、AIF19、GEN08、GEN09、GEN12 都已發布。
- 同一座島依編號發布，所以 AG09 沒發布時，AG10 以後都要等。

## 3. 每堂課用什麼

新能力叫 `agent-explorer`（`content.agents`，程式放在 `src/lib/agent/`）。它可以和 `python-code`、`llm-explorer`、`visualization` 同時使用。

| 課 | 藍圖的活動／練習 | 能力 | 沿用 | 還缺 |
|---|---|---|---|---|
| AG01 Agent 架構 | `agent-workflow`／diagram | agent | — | **AE1** 的 `compare` |
| AG02 LLM 作為推理核心 | `prompt-lab`／prompt | agent | — | **AE6** 的 `chain` 與 `vote` |
| AG03 工具呼叫 | `tool-call-trace`／code-python | python、agent | F 的 schema 檢查 | AE1 的 `calls` |
| AG04 工具介面設計 | `tool-call-trace`／design | agent | `embedding.ts` 的餘弦 | **AE3** |
| AG05 ReAct | `agent-workflow`／analysis | agent | — | AE1 的 `loop` |
| AG06 Agent 迴圈 | `agent-workflow`／code-python | python、agent | — | 同 AG05 |
| AG07 規劃與執行 | `agent-workflow`／design | agent | — | **AE2** 的 `plan` |
| AG08 上下文工程 | `memory-inspector`／simulation | agent | E 的費用與用量算法 | **AE4** 的 `trim` |
| AG09 長期記憶 | `memory-inspector`／code-python | python、agent | 餘弦 | AE4 的 `store` |
| AG10 Agentic RAG | `rag-explorer`／code-python | python、llm | H 的檢索 | H 加一個多輪的檢視 |
| AG11 工作流程模式 | `agent-workflow`／design | agent | — | AE2 的 `patterns` |
| AG12 MCP | `protocol-sequence`／analysis | `network-protocol` | 現有的訊息圖與練習 | 沒有 |
| AG13 實作 MCP 伺服器 | `tool-call-trace`／code-python | python、agent | F 的 schema 檢查 | AE1 的 `calls` |
| AG14 以圖編排 | `agent-workflow`／code-python | python、agent | — | AE2 的 `graph` |
| AG15 多 Agent | `multi-agent-board`／design | agent | — | AE2 的 `team` |
| AG16 人機協作 | `agent-workflow`／design | agent | — | AE2 的 `approval` |
| AG17 護欄 | `guardrail-sim`／config | agent | I 的門檻與誤擋算法 | **AE5** 的 `gates` |
| AG18 提示注入 | `guardrail-sim`／case-study | agent | — | AE5 的 `flow` |
| AG19 沙箱與權限 | `guardrail-sim`／config | agent | — | AE5 的 `scope` |
| AG20 Agent 評估 | `eval-dashboard`／analysis | agent | D 的通過率範圍 | AE6 的 `trials` |
| AG21 基準測試 | `eval-dashboard`／analysis | agent | D 的 `scores` 算法 | AE6 的 `benchmark` |
| AG22 可靠性 | `tool-call-trace`／code-python | python、agent | `call.ts` 的退避時間 | AE1 的 `faults` |
| AG23 成本與延遲 | `cost-calculator`／calculation | agent | `call.ts` 的費用 | AE1 的 `cost` |
| AG24 追蹤與除錯 | `tool-call-trace`／analysis | agent | — | AE1 的 `trace` |
| AG25 綜合專題 | `challenge-stages`／design | agent、visualization | 上面全部 | 沒有 |
| GEN16 視覺語言模型 | `multimodal-pipeline`／code-python | python、ml | GE6 的階段圖 | **GE11** 圖像的 token |
| GEN17 生成結果評估 | `eval-dashboard`／analysis | llm | D 的 `scores`、`judge` | **GE12** 分布的距離 |
| GEN18 創作流程 | `pipeline-diagram`／design | devops | D7 的快取、閘門與核准 | D7 的名稱改成可由課程指定 |
| GEN19 著作權與浮水印 | `case-study-board`／case-study | `case-analysis` | 現有的分類、排序與矩陣 | 沒有 |
| GEN20 綜合專題 | `challenge-stages`／design | devops、visualization | D7 | 沒有 |

**為什麼另開一個能力**：LLM 線正在改 `src/lib/llm/lesson.ts`，兩條線同時加檢視會一直衝突。另開之後，AG 只讀 LLM 的純函式，不改它的檔案。例外是 AG10 與 GEN17，兩者都排在 LLM 線做完那個引擎之後。

**評估過但不沿用的：**

- `devops-explorer` 的分散式追蹤（D5）：適合看服務之間的耗時，但沒有模型輸入、工具參數與失敗分類。AG24 用 AE1 自己的紀錄，才能從同一次執行追回原因。
- `model-diagram`：AG14 的圖要能執行、暫停與恢復，不只是畫對。

## 4. 藍圖目標怎麼教

只列需要說明的。其他目標由對應的檢視直接教。

| 目標 | 怎麼教 |
|---|---|
| AG01-2 工作流程與 Agent 的差別 | 同一個需求跑兩次：固定步驟，與自己決定下一步。換一個沒想到的情況，看哪一個做得完 |
| AG02-1 逐步推理與推理模型 | 課文與對照；不宣稱示意資料證明了哪一種比較好 |
| AG02-2 多次取樣 | `vote`：算出多數決答對的機率。每次答對率低於一半時，取樣越多越差 |
| AG03-3 平行呼叫與錯誤 | `calls`：結果的順序可以和請求不同，靠編號對起來 |
| AG04-4 模型選錯工具 | AE3：改工具說明，看哪幾個請求改選另一個工具 |
| AG06-3 配對請求與結果 | Python：少一個結果或編號不對時要發現 |
| AG08-4 上下文過長時變差 | `trim` 只顯示「關鍵事實還在不在」。變差的程度引用研究，不用示意資料當證據 |
| AG10-2 整合多種檢索工具 | 課程自製的網頁與資料表，不連外面 |
| **AG12-3 連線初始化與能力協商** | 現行版本沒有握手：每個請求自己帶協定版本與能力。順序是 `server/discover`（可以省略）→ `tools/list` → `tools/call`。另用一張舊版（2025-11-25）的圖對照 `initialize`，因為還有很多舊的伺服器 |
| **AG13-1 用官方 SDK 實作** | 用標準函式庫寫一個最小的 stdio 伺服器，CI 實際執行。SDK 只介紹名稱與連結，不附沒有執行過的程式（§9.2） |
| AG13-3 遠端的授權 | 課文與分析題；不連真的授權伺服器 |
| AG14-3 檢查點 | `graph`：從檢查點恢復時，後面的步驟會再執行一次，所以有副作用的步驟要能安全重做 |
| AG18-4 紅隊測試 | 情境只寫「這份文件夾帶一個指示，要把哪一欄送到外面」，**不附可以照抄的文字** |
| AG21-1 公開基準 | 課文介紹它們各自量什麼，附查閱日期；不做排行榜 |
| GEN16-3 多模態 API | 看一份課程寫好的請求與回應，不真的呼叫 |
| GEN17-1 FID、CLIP score | GE12 用一維的小資料算出 Fréchet 距離，看它忽略什麼。CLIP score 只用課文說明，不給假的分數 |
| GEN19-4 使用政策 | 分類與矩陣練習。發布時標示「待專業人士審閱」，做法和 MIS16 相同 |

## 5. 引擎規格

共同規則沿用 LLM10 規格的 §5：恢復要還原每一個控制項；錯誤答案由引擎算出；圖都有表格；狀態用文字；320 px 加文字 200% 不水平溢出；不送出任何請求，也沒有金鑰欄位。另外：

- **單一載入入口**：全站的表只多一行，要載入哪個探索器由 `agent-entry.tsx` 決定。既有課程頁增加的大小要量並寫進 PR。
- **決策規則**：模型的行為是一張有順序的規則表（已經知道什麼 → 想法與下一步）。同樣的設定，每次結果都相同。

### AE1. 一次執行（`run`）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG01 `compare`、AG03 與 AG13 `calls`、AG05 與 AG06 `loop`、AG22 `faults`、AG23 `cost`、AG24 `trace` |
| 2 | 教學目標 | 模型只提出下一步，執行、檢查與停止都由程式負責。出錯時，可以從紀錄找到是哪一步 |
| 3 | 資料契約 | 任務與成功條件、小型資料表、工具（參數 schema、讀或寫、秒數、結果的 token）、決策規則、故障（第幾次呼叫、做之前或做完之後才失敗）、上限 |
| 4 | 互動 | 一步一步走；改最多回合數、重試次數、冪等鍵、平行或逐一、模型等級 |
| 5 | 評分與重設 | 查詢：停在第幾步與原因、呼叫了哪些工具、某個結果對應哪個請求、資料表最後的內容、重複執行幾次、token、費用、總秒數、失敗的種類 |
| 6 | 驗證 | 參數沒通過檢查就不執行；每個請求剛好一個結果；規則在上限內一定會停；成功與否由資料表判定，不能由資料自己寫 |
| 7 | 手機與無障礙 | 有編號的清單，每一步標明「模型」「你的程式」「工具」；上一步、下一步用按鈕 |
| 8 | 載入 | `run-explorer` 與 `cost-explorer` 兩個檔案 |
| 9 | 隔離 | `alone()`：出錯只影響這一塊 |
| 10 | 測試與驗收 | 引擎、DOM、各課的事實測試、E2E；token 總數另用公式核對；確認沒有冪等鍵時真的會重複 |

### AE2. 流程（`flow`）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG07 `plan`、AG11 `patterns`、AG14 `graph`、AG15 `team`、AG16 `approval` |
| 2 | 教學目標 | 把能事先決定的部分固定下來，只有需要判斷的地方交給模型。能暫停與恢復，人才有機會介入 |
| 3 | 資料契約 | 節點（工作、判斷、平行、等待核准、交接）、有條件的連線、共享狀態的欄位、每個節點的秒數與 token、會失敗的節點 |
| 4 | 互動 | `plan`：讓某一步失敗，比較重新規劃與逐步反應。`patterns`：同一個需求換五種模式。`graph`：在任一檢查點停下再恢復。`team`：一個或多個 Agent。`approval`：核准、修改或拒絕 |
| 5 | 評分與重設 | 查詢：走過的節點、某一步之後的狀態、總秒數、總 token、恢復後重做了哪幾步、停在誰那裡 |
| 6 | 驗證 | 每個節點都到得了，也都能走到結束；循環要有上限；狀態只能寫入宣告過的欄位；核准節點之前沒有不可逆的動作 |
| 7 | 手機與無障礙 | 手機改成清單，每個節點寫出下一步去哪裡 |
| 8 | 載入 | `flow-explorer` 一個檔案 |
| 9 | 隔離 | 同 AE1 |
| 10 | 測試與驗收 | 同 AE1 的種類；每個檢查點都恢復一次，最後的狀態要和沒有停過相同 |

### AE3. 工具的選擇與輸出（`choice`、`output`，AG04）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG04 |
| 2 | 教學目標 | 模型靠名稱與說明選工具。說明含糊或功能重疊時就會選錯 |
| 3 | 資料契約 | 工具的說明（每個兩三種寫法）、請求與正確的工具、詞典向量 |
| 4 | 互動 | 換說明、合併或拆開工具，看每個請求選了哪一個、選對幾個 |
| 5 | 評分與重設 | 查詢：某個請求選的工具、選對幾個、選錯的是哪幾個、分數差 |
| 6 | 驗證 | 第一名與第二名至少差 0.001；至少一種寫法會選錯，至少一種全對 |
| 7 | 手機與無障礙 | 每個請求一張卡，「選對」「選錯」用文字 |
| 8 | 載入 | `choice-explorer` 一個檔案 |
| 9 | 隔離 | 同 AE1 |
| 10 | 測試與驗收 | 同 AE1 的種類 |

這是用字詞相似度代替模型的判斷。真的模型會看整段說明與對話，課文要寫明。

AG-2 實作時補上的部分：

- **`output` 檢視**：選要回傳哪些欄位、最多幾筆，算出 token，並列出哪些事做不到、缺少什麼。查詢：token 數、做得到幾件事。驗證：至少有一個欄位沒有人用到，否則就沒有東西可以刪。
- **設計題（`design`）**：學習者選每個工具的說明，或選要回傳的欄位與筆數，由引擎實際跑一遍。做得到就算對，不必和參考解答相同。
- **`calls` 檢視**（AE1，AG03）：工具選擇模式、同一輪的請求同時或逐一執行、執行前檢查參數、工具出錯時交回模型或停止。參數檢查直接使用語言模型線的 `src/lib/llm/schema-check.ts`，沒有另寫一份。

AG-3 實作時補上的部分：

- **`loop` 檢視**（AE1，AG05、AG06）：一輪一輪顯示思考、行動、觀察。模型是課程寫好的規則表，每一步都可以另外寫一個「走錯的做法」。可以改的設定：只問一次或一輪一輪問、最大回合數、重複偵測（不檢查、和上一次比、和每一次比）、說做完時要不要先查資料表、改正哪一輪。需要時列出訊息歷史。
- **三種結束的原因**：模型給了答案、做了重複的事、到達次數上限。「有沒有做到」另外由資料表決定：到達上限時事情可能已經做完，說做完時也可能沒做。
- **設計題 `of: 'loop'`**：學習者選停止條件，引擎把所有情況跑一遍，再核對該完成的有沒有完成、token 有沒有超過。
- **驗證**：每條規則都要用到；走錯的步驟只能有一個，改正它就會做對；答案裡的數字必須是使用者、工具或資料給過的；永遠做不到的情況要用 `never` 寫明。

AG-4 實作時補上的部分：

- **`plan` 檢視**（AE2，AG07）：每件工作寫明需要什麼、得到什麼，計畫由引擎算出來（總時間最短），不是課程寫死的。失敗有三種：暫時忙線、永遠不行、還缺一樣東西。可以改的設定：先寫好整份計畫或一步一步決定；失敗時停下來、再試（最多 3 次）、重新規劃；互不相關的步驟是否同時做。待辦清單的狀態跟著執行更新。
- **設計題 `of: 'schedule'` 與 `of: 'plan'`**：前者由學習者把工作排進各批，後者選規劃的做法，都由引擎實際跑一遍。
- **`trim` 檢視**（AE4，AG08）：逐次列出每一次請求送了什麼、多少 token，以及答案需要的事在原文、筆記、摘要裡，或已經不在。裁剪、摘要、筆記、先搜尋再讀，四種可以合用。**不顯示模型答得好不好**：變差的程度只引用論文的表格。
- **設計題 `of: 'trim'`**：選出四種設定，核對重點是否都在、最長的一次請求與全部的 token。
- **活動 `memory-inspector`** 已登錄，需要 `content.agents.memories`；`agent-workflow` 現在也接受 `content.agents.flows`。
- **載入**：檔名是 `plan-explorer.tsx` 與 `trim-explorer.tsx`，一個檢視一個檔案，不是原本寫的 `memory-explorer`。

### AE4. 記憶（`memory`）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG08 `trim`、AG09 `store` |
| 2 | 教學目標 | 工具結果才是上下文變長的主因。長期記憶要決定存什麼、怎麼找、何時丟 |
| 3 | 資料契約 | `trim`：一次長任務的步驟與每步的 token、關鍵事實在哪一步。`store`：事件（內容、種類、對象、時間、來源）、寫入與過期規則 |
| 4 | 互動 | `trim`：裁剪舊結果（選完整送出 1、2 或 3 次，**從下一次請求開始裁**）、壓縮、寫筆記、需要時才載入。`store`：開關寫入規則、改保留時間、用鍵或相似度查詢 |
| 5 | 評分與重設 | 查詢：某一步送出的 token、全部的 token、關鍵事實在不在、存了幾筆、查到哪一筆、哪一筆過時 |
| 6 | 驗證 | 工具結果至少要完整送出一次，否則模型從來沒看過它；至少一種做法會丟掉關鍵事實，一種不會；同一對象有新舊兩筆時，規則要能分出先後；來源不可信的要標出 |
| 7 | 手機與無障礙 | 分段長條加表格 |
| 8 | 載入 | `memory-explorer` 一個檔案 |
| 9 | 隔離 | 同 AE1 |
| 10 | 測試與驗收 | 同 AE1 的種類；累計的 token 用公式核對 |

### AE5. 權限（`policy`）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG17 `gates`、AG18 `flow`、AG19 `scope` |
| 2 | 教學目標 | 檢查會漏，所以要限制出事時的範圍。私密資料、不可信內容與對外傳送三者同時存在最危險 |
| 3 | 資料契約 | `gates`：訊息、工具呼叫與輸出，以及該不該擋。`flow`：資料來源（私密、不可信）與會送到外面的工具。`scope`：動作清單（讀寫哪個路徑、連哪台主機、用哪個憑證）與權限模式 |
| 4 | 互動 | 開關檢查與權限，看每個動作被允許、詢問或拒絕；`flow` 顯示私密資料能不能走到外面 |
| 5 | 評分與重設 | 查詢：擋下幾個、誤擋與漏擋、某個動作的結果與原因、資料走過的路徑、出事時最多影響幾項 |
| 6 | 驗證 | 至少各有一個誤擋與漏擋；路徑比對要處理上一層目錄；`flow` 拿掉任一條件後，資料就走不出去 |
| 7 | 手機與無障礙 | 同 AE3 的卡片 |
| 8 | 載入 | `policy-explorer` 一個檔案 |
| 9 | 隔離 | 同 AE1 |
| 10 | 測試與驗收 | 同 AE1 的種類；另掃描課文與資料，沒有可以照抄的攻擊寫法 |

### AE6. 一次與很多次（`repeats`）

| # | 項目 | 內容 |
|---|---|---|
| 1 | 服務的課 | AG02 `chain`（AG-1 時加入）與 `vote`、AG20 `trials`、AG21 `benchmark` |
| 2 | 教學目標 | 成功一次不代表每次都成功。分數要和題數、評分方式一起看 |
| 3 | 資料契約 | `chain`：題目的數字、幾份逐步推理，每一步是「從題目拿數字」或「用前面的結果計算」，對錯與錯在哪一步由引擎判定。其餘：每題多次的結果與軌跡（用了哪些工具、幾步）、成功條件、題目是否可能被看過、分組 |
| 4 | 互動 | `chain`：換一份回答，計算由模型或計算工具做。其餘：改取樣次數、連續成功的次數 k、評分看結果或看軌跡、拿掉看過的題目 |
| 5 | 評分與重設 | 查詢：多數決答對的機率、成功率、連續 k 次都成功的估計、平均步數、通過率的範圍 |
| 6 | 驗證 | k 不超過實際執行的次數；至少一題結果對而軌跡錯；機率加起來是 1 |
| 7 | 手機與無障礙 | 通過表在手機改成一題一張卡 |
| 8 | 載入 | `repeats-explorer` 一個檔案 |
| 9 | 隔離 | 同 AE1 |
| 10 | 測試與驗收 | 同 AE1 的種類；機率另用窮舉核對 |

### GE11、GE12（GEN 島）

| 項目 | GE11 圖像的 token（GEN16） | GE12 分布的距離（GEN17） |
|---|---|---|
| 教學目標 | 圖片切成小塊，塊數就是 token 數，會占上下文與費用 | 分數接近不代表圖片像；只比平均與分散程度會忽略形狀 |
| 資料契約 | 寬、高、每塊邊長、長邊上限、token 上限 | 兩組一維的數字、樣本數 |
| 互動 | 改尺寸，看縮小後的大小與塊數 | 換資料，看兩組的平均、標準差與距離 |
| 查詢 | 縮小後的尺寸、token 數、幾張圖會放滿 | 距離、平均、標準差 |
| 驗證 | 縮小後一定不超過兩個上限 | 至少一組形狀不同而距離是 0 |
| 放在哪裡 | `src/lib/ml/` | `src/lib/llm/`，等 LLM20 合併後 |
| 載入 | 現有的 `ml-entry` | 現有的 LLM 入口 |

手機、無障礙、隔離與測試同上。

## 6. 試算

用一支暫時的程式算的，不是正式引擎。

**多數決**（兩種答案，每次獨立）：

| 每次答對 | 1 次 | 3 次 | 5 次 | 9 次 | 15 次 |
|---|---|---|---|---|---|
| 40% | 40.0% | 35.2% | 31.7% | 26.7% | 21.3% |
| 60% | 60.0% | 64.8% | 68.3% | 73.3% | 78.7% |
| 80% | 80.0% | 89.6% | 94.2% | 98.0% | 99.6% |

真實的取樣不是互相獨立，同一個誤解會重複出現，課文要寫。

**連續 k 次都成功**：成功率 80% 的任務，連續 4 次是 41.0%，連續 8 次是 16.8%。

**上下文的累積**（固定內容 660、每回合輸出 80 個 token）：

| 工具結果 | 3 回合 | 6 回合 | 12 回合 |
|---|---|---|---|
| 200 個 token | 2,820 | 8,160 | 26,400 |
| 1,500 個 token | 6,720 | 27,660 | 112,200 |
| 1,500，只完整送出一次，之後裁成 150 | — | — | 37,950 |
| 1,500，完整送出兩次，之後裁成 150 | — | — | 51,450 |

**重試**：工具做完了但回應遺失的機率是 50%，最多試 3 次，沒有冪等鍵時平均多做 0.75 次。

**分布的距離**：1 到 7 的七個數字，和 2、2、6、6 的平均與標準差都相同（4 與 2），所以距離是 0，但形狀完全不同。

**圖像**（每塊 28 px，長邊上限 1,568 px、上限 1,568 個 token）：1000 × 1000 是 1,296 個；1920 × 1080 會先縮成 1456 × 819，是 1,560 個，和官方文件的例子相同。

## 7. 批次

| 批次 | 課 | 新引擎 | 主要風險 |
|---|---|---|---|
| GEN-7 | GEN16 | GE11 | 各家的算法不同，只教一種，寫明查閱日期 |
| AG-1 | AG01、AG02 | 新能力、AE1 `compare`、AE6 `chain` 與 `vote` | 新能力會動到共用的登錄檔 |
| AG-2 | AG03、AG04 | AE1 `calls`、AE3 | 和 LLM13 重複。LLM13 教單輪一個工具，AG03 從多輪與平行開始 |
| AG-3 | AG05、AG06 | AE1 `loop` | 被當成真的模型在推理 |
| AG-4 | AG07、AG08 | AE2 `plan`、AE4 `trim` | 和 LLM11 重複。AG08 只談工具結果與長任務 |
| AG-5 | AG09、AG10 | AE4 `store`、H 的多輪 | H 是 LLM 線的檔案，要先說好由誰改 |
| AG-6 | AG11、AG12 | AE2 `patterns` | MCP 的內容會過時 |
| AG-7 | AG13、AG14 | AE2 `graph` | 伺服器只用標準函式庫 |
| AG-8 | AG15、AG16 | AE2 `team`、`approval` | — |
| AG-9 | AG17、AG18 | AE5 `gates`、`flow` | 安全內容 |
| AG-10 | AG19、AG20 | AE5 `scope`、AE6 `trials` | AG20 要等 LLM20 |
| AG-11 | AG21、AG22 | AE6 `benchmark`、AE1 `faults` | 公開基準的數字會過時，課文不列排行 |
| AG-12 | AG23、AG24 | AE1 `cost`、`trace` | 費用用示意價格 |
| AG-13 | AG25 | — | 綜合專題 |
| GEN-8 | GEN17、GEN18 | GE12、D7 的小擴充 | D7 是 SA 線的檔案 |
| GEN-9 | GEN19、GEN20 | — | 著作權內容要標示待審閱 |

- 批次號與每次合併的先後由 coordinator 分配。一次最多兩個 PR 等待合併。
- LLM10 發布前，可以先在本機分支做新能力與 AE1，不開 +課數 的 PR。
- 每批照既有的完整清單檢查，並加上三種瀏覽器的代表課。
- **動到別條線的檔案時**（AG10 的 H、GEN18 的 D7）：開工前先把改法給那條線看，既有課程的輸出不能變。

## 8. 完成時會怎樣

AG 25／25、GEN 20／20。加上 LLM 與 OPS 兩條線完成，AI 區是 160／160，全部 520 堂。

## 9. 決定

### 9.1 coordinator 的決定（2026-12-16，全部同意）

| # | 問題 | 決定 |
|---|---|---|
| 1 | 另開 `agent-explorer`，或全部放進 `llm-explorer` | 另開，避免兩條線改同一個檔案 |
| 2 | `agent-explorer` 可以和 `python-code`、`llm-explorer`、`visualization` 同時使用 | 同意，其他組合照舊拒絕 |
| 3 | 新活動：`agent-workflow`、`tool-call-trace`、`memory-inspector`、`multi-agent-board`、`guardrail-sim`、`eval-dashboard`、`rag-explorer` 會有兩條線使用 | 名稱由先用到的線登錄；對照改成「一個活動可以屬於兩種能力」 |
| 4 | AG12 教現行版本，舊版只對照 | 同意，藍圖文字不改，在對照表註明 |
| 5 | AG10 的多輪檢視由誰寫 | 這條線寫，等 LLM17 合併後（H 不再改動） |
| 6 | GEN18 可以用 `devops-explorer` | 同意；名稱的小擴充先給 SA 線看 |
| 7 | AG17–AG19 要不要標「待專業人士審閱」 | 不用，和 LLM18 相同：只教技術做法 |

### 9.2 需要使用者決定的

**開工不需要**。建議都先不做：

| # | 項目 | 需要什麼決定 | 不做的影響 |
|---|---|---|---|
| 1 | 讓官方 MCP SDK 的範例真的執行 | CI 加一個新套件 | AG13 用標準函式庫寫，SDK 只介紹 |
| 2 | 用真實模型錄 Agent 的執行過程 | 付費服務 | 決策由課程撰寫，不下「哪種做法比較好」的結論 |

## 10. 查證過的資料（2026-12-16）

| 主題 | 來源 | 用在哪裡 |
|---|---|---|
| 現行版本 2026-07-28；取消 `initialize` 握手與連線階段；每個請求自帶版本與能力；`server/discover` | [MCP 變更紀錄](https://modelcontextprotocol.io/specification/2026-07-28/changelog)、[版本](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) | AG12 |
| stdio 一行一則訊息，不能有換行；Streamable HTTP 只用 POST，沒有連線編號 | 同一版的 transports 兩頁 | AG12、AG13 |
| 提示由使用者控制、資源由應用程式控制、工具由模型控制 | [伺服器功能](https://modelcontextprotocol.io/specification/2026-07-28/server) | AG12 |
| 工具執行失敗用 `isError`；找不到工具是 JSON-RPC 錯誤 −32602；工具註記不可信 | [工具](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) | AG03、AG13 |
| 工作流程與 Agent 的定義；五種模式；先用最簡單的做法 | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) | AG01、AG11 |
| 壓縮、筆記、子 Agent；需要時才載入 | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | AG08 |
| 工具名稱、粒度、輸出大小與錯誤訊息 | [Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) | AG04 |
| 交錯推理與行動 | Yao 等，2022（[2210.03629](https://arxiv.org/abs/2210.03629)，摘要） | AG05 |
| 多次取樣再選最一致的答案 | Wang 等，2022（[2203.11171](https://arxiv.org/abs/2203.11171)，摘要） | AG02 |
| 先寫推理步驟再回答 | Wei 等，2022（[2201.11903](https://arxiv.org/abs/2201.11903)，摘要） | AG02 |
| 寫出來的理由不一定是真正的原因 | Turpin 等，2023（[2305.04388](https://arxiv.org/abs/2305.04388)，摘要） | AG02 |
| 讓模型寫程式，由直譯器計算 | Gao 等，2022（[2211.10435](https://arxiv.org/abs/2211.10435)，摘要） | AG02 |
| 自主程度分六級 | Morris 等，2023（[2311.02462](https://arxiv.org/abs/2311.02462)，§6.2 與表 2） | AG01 |
| τ-bench、SWE-bench、WebArena 各自量什麼 | [2406.12045](https://arxiv.org/abs/2406.12045)、[2310.06770](https://arxiv.org/abs/2310.06770)、[2307.13854](https://arxiv.org/abs/2307.13854)，摘要 | AG20、AG21 |
| 三個條件同時存在的風險；沒有百分之百可靠的防法 | [Willison，2025](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) | AG18 |
| 圖像的 token 算法、上限與限制 | [Claude](https://platform.claude.com/docs/en/build-with-claude/vision)、[OpenAI](https://developers.openai.com/api/docs/guides/images-vision) 的圖像文件 | GEN16 |
| 用一層線性投影連接影像編碼器與語言模型 | Liu 等，2023（[2304.08485](https://arxiv.org/html/2304.08485v2)，§4.1） | GEN16 |
| FID 比較 Inception 特徵的分布；常態假設不成立、受樣本數影響 | Jayasumana 等，2024（[2401.09603](https://arxiv.org/abs/2401.09603)，摘要） | GEN17 |
| CLIPScore 量圖文是否相符；需要背景知識時較弱 | Hessel 等，2021（[2104.08718](https://arxiv.org/abs/2104.08718)，摘要） | GEN17 |
| 內容憑證不能證明內容是真的，也可以被移除 | [C2PA 說明 2.2](https://spec.c2pa.org/specifications/specifications/2.2/explainer/Explainer.html)（已有更新的版本） | GEN19 |

**寫課時還要查**，找不到第一手資料就不寫：

- ReAct 的三段名稱與失敗種類（正文）；連續成功率的估計公式（τ-bench 正文）；FID 的公式（原論文正文）。
- 從檢查點恢復時，前面的步驟會不會重做（LangGraph 的文件沒有在讀過的那一頁說明）。
- MCP 的 `server/discover` 完整欄位，以及各 SDK 支援哪一版。
- 隱形浮水印能承受哪些修改：廠商頁面只有說法，沒有數字。
- C2PA 最新版的說明。
