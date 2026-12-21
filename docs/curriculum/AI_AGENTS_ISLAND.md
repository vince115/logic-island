# AI 代理島（AI Agents Island）

> 2026-12-17 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `agentFromBlueprint` 讀入；逐課的活動列在 `AG_SHAPES`，沒有列出的課一律拒絕。25 堂的規劃在 [AG0_AGENT_CAPABILITY](AG0_AGENT_CAPABILITY.md)。

教學方式是 `agent-explorer` 能力：Agent 的每一步由課程寫好的劇本決定，瀏覽器只計算規則（誰決定下一步、做了幾步、結果對不對、投票對幾次）。頁面不呼叫任何模型，也不執行真正的工具；每個探索器旁邊都寫明是示意資料。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 探索器 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| AG01 | Agent 架構<br>`agent-architecture` | 入門 | 45 分 | AIF03、LLM10 | 3 個對照探索器，同一個要求跑兩次（誰決定下一步、下架之前先問館長、還書：步驟每次都一樣） | 6 段、6 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG02 | LLM 作為推理核心<br>`llm-as-reasoner` | 入門 | 45 分 | AG01 | 2 個推理步驟探索器（五份寫了步驟的回答、小文還要付多少）、1 個多次取樣探索器（問幾次，取最多的答案） | 6 段、4 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG03 | 工具呼叫<br>`tool-calling` | 入門 | 60 分 | AG01、LLM12 | 3 個工具對話探索器（控制要不要用工具、幾輪往返與誰先回來、出錯的時候誰擋下來） | Python 範例、2 題程式練習、4 個互動練習、8 題 | **完整 v1.0.0** |
| AG04 | 工具介面設計<br>`tool-interface-design` | 中級 | 50 分 | AG03 | 2 個選工具探索器（改寫說明、工具合或分）、1 個回傳欄位探索器 | 7 個互動練習（2 題設計）、8 題；沒有 Python | **完整 v1.0.0** |
| AG05 | ReAct：推理與行動交錯<br>`react-reasoning-and-acting` | 中級 | 55 分 | AG02、AG03 | 3 個迴圈探索器（跟著軌跡走、什麼時候該停、走錯的一步怎麼修） | 7 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG06 | Agent 迴圈<br>`the-agent-loop` | 中級 | 60 分 | AG03、AG05 | 1 個迴圈探索器（每一輪的請求、停止原因與紀錄） | Python 範例、3 題程式練習、3 個互動練習、8 題 | **完整 v1.0.0** |
| AG07 | 規劃與執行<br>`plan-and-execute-agents` | 中級 | 50 分 | AG06 | 3 個計畫探索器（一份計畫怎麼執行、有一步失敗、計畫趕不上變化） | 4 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG08 | 上下文工程與短期記憶<br>`agent-context-engineering` | 中級 | 45 分 | AG06 | 3 個上下文探索器（請求怎麼變長、裁掉舊的工具結果、只能讀 20,000 個 token） | 3 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG09 | 長期記憶<br>`long-term-agent-memory` | 中級 | 60 分 | AG08、LLM15 | 3 個記憶探索器（寫入的規則、找法與期限、一封信改掉付款方式） | Python 範例、2 題程式練習、3 個互動練習、8 題 | **完整 v1.0.0** |
| AG10 | Agentic RAG<br>`agentic-rag` | 中級 | 60 分 | AG06、LLM14（建議 AG09、DB03） | 3 個多輪檢索探索器（`rag-explorer`，AE `rounds`：固定查一次與 Agent 的比較、換個問法再查、答案的出處查證） | Python 範例 3 個、2 題程式練習、4 個互動練習、8 題 | **完整 v1.0.0** |
| AG11 | 工作流程模式<br>`agent-workflow-patterns` | 中級 | 55 分 | AG06（建議 SA12） | 流程模式探索器（`agent-workflow`，AE2 `patterns`） | 互動練習含接線設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG12 | MCP 模型上下文協定<br>`model-context-protocol` | 中級 | 45 分 | AG03、CN14（建議 AG04、CN12） | 協定訊息圖（`network-sequence`，沿用 `network-protocol`；藍圖寫 `protocol-sequence`） | 互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG13 | 實作 MCP 伺服器<br>`building-mcp-servers` | 中級 | 60 分 | AG12（建議 AG04、CN18） | 工具呼叫探索器（`tool-call-trace`） | Python 範例（只用標準函式庫）、程式練習、8 題 | **完整 v1.0.0** |
| AG14 | 以圖與狀態機編排 Agent<br>`graph-based-agent-orchestration` | 進階 | 80 分 | AG07、AG11（建議 D16、SA12） | 3 個圖探索器（`agent-workflow`，AE2 `graph`：走一遍、當掉再恢復、回到存檔） | Python 範例 4 個、2 題程式練習、4 個互動練習、8 題 | **完整 v1.0.0** |
| AG15 | 多 Agent 系統<br>`multi-agent-systems` | 進階 | 60 分 | AG14（建議 AG08） | 分工探索器（`multi-agent-board`，AE2 `team`） | 4 個互動練習含分工設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG16 | 人機協作與審批<br>`human-in-the-loop-agents` | 進階 | 55 分 | AG14（建議 SA04） | 3 個審批探索器（`agent-workflow`，AE2 `approval`） | 4 個互動練習含審批設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG17 | Agent 護欄<br>`agent-guardrails` | 中級 | 50 分 | AG06、LLM12（建議 AIF19） | 3 個護欄探索器（`guardrail-sim`，AE5 `gates`） | 4 個互動練習含設定題、8 題；沒有 Python | **完整 v1.0.0** |
| AG18 | 提示注入與防禦<br>`prompt-injection-defense` | 進階 | 55 分 | AG17、CN18（建議 AG10、AG13、LLM18） | 3 個路徑探索器（`guardrail-sim`，AE5 `flow`） | 4 個互動練習含防護設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG19 | 沙箱與權限：程式與電腦操作 Agent<br>`agent-sandboxing-and-permissions` | 進階 | 45 分 | AG18（建議 PL07、CN18） | 3 個權限探索器（`guardrail-sim`，AE5 `scope`） | 4 個互動練習含設定題、8 題；沒有 Python | **完整 v1.0.0** |
| AG20 | Agent 評估<br>`agent-evaluation` | 中級 | 45 分 | AG06、LLM20（建議 SA16、AG07） | 3 個多次執行探索器（`eval-dashboard`，AE6 `trials`） | 4 個互動練習含評估設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG21 | Agent 基準測試<br>`agent-benchmarks` | 進階 | 50 分 | AG20 | 3 個基準測試探索器（`eval-dashboard`，AE6 `benchmark`） | 4 個互動練習含設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG22 | Agent 可靠性：重試與冪等<br>`agent-reliability` | 進階 | 60 分 | AG06（建議 AG14、DB14、CN09） | 3 個故障探索器（`tool-call-trace`，AE1 `faults`） | Python 範例、2 題程式練習、4 個互動練習、8 題 | **完整 v1.0.0** |
| AG23 | Agent 成本與延遲<br>`agent-cost-and-latency` | 中級 | 45 分 | AG08（建議 AG15） | 3 個費用與延遲探索器（`cost-calculator`，AE1 `cost`） | 4 個互動練習含預算設計題、8 題；沒有 Python | **完整 v1.0.0** |
| AG24 | Agent 追蹤與除錯<br>`agent-tracing-and-debugging` | 進階 | 45 分 | AG20、AG22（建議 F17） | 3 個追蹤探索器（`tool-call-trace`，AE1 `trace`） | 4 個互動練習、8 題；沒有 Python | **完整 v1.0.0** |
| AG25 | AI 代理島綜合專題：上線一個 Agent<br>`production-agent-capstone` | 進階 | 100 分 | AG16、AG18、AG24（建議 AG12、AG15、AG21、AG23） | 七個關卡（`challenge-stages`），6 個探索器（AE2 `graph`、`approval`，AE4 `store`，AE5 `gates`，AE6 `trials`，AE1 `cost`） | 6 個互動練習含 3 題設定題與上線清單、8 題；沒有 Python | **完整 v1.0.0** |

AG01 的建議先修 LLM12 已發布（批次 152）；課文不需要它。

## 單元

| 單元 | 課程 |
|---|---|
| Agent 與推理 | AG01–AG02 |
| 工具與迴圈 | AG03–AG06 |
| 規劃、上下文與記憶 | AG07–AG10 |
| 模式與協定 | AG11–AG14 |
| 協作與安全 | AG15–AG18 |
| 權限、評估與營運 | AG19–AG24 |
| 綜合專題 | AG25 |

## 不能證明什麼

- 回答、步驟與對錯都由課程撰寫，不是任何模型的輸出，也不代表某個模型的表現。
- AG17 的分數不是分類器算的，AG18 的路徑只看設計、不讀文字；兩堂都不證明某個 Agent 是安全的。課文不附攻擊用的句子。
- AG19 的沙箱是資料，不是真的隔離環境；AG20 的成功率、AG21 的 36 題與 AG23 的價格都是示意，沒有評任何真實的 Agent 或模型。
- AG03 到 AG24 的「模型」是課程寫的規則，走錯的步驟、token、秒數與摘要留下什麼都是示意；真的模型要用自己的案例測。
- AG02 的投票機率是在「每次回答互相獨立」的假設下算出來的；課文寫明，同一個誤解會讓每一次都錯在一起。

## 後續批次

25 堂全部撰寫完成，AG19–AG25 照 [AG0 規格](AG0_AGENT_CAPABILITY.md) §7 的批次。工具呼叫探索器與 LLM13 共用活動名稱 `tool-call-trace`；多輪檢索與 LLM14 共用 `rag-explorer`；護欄與 LLM18 共用 `guardrail-sim`；評估與 LLM20、LLM24 共用 `eval-dashboard`。

課程狀態與 3D 地景分離：AI 代理島的 `mapState` 仍是 `'planned'`。
