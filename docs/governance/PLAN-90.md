# 90% 里程碑規劃（468／520）

> 2026-12-15，Project Coordinator。基準：main `97e6c246`（426／520）。課程清單、先修與藍圖活動取自產生的 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)〈各課程〉；不新增 520 堂以外的課程。
>
> **2026-12-15 更正（D-27，方案 A）**：原本的段落 E 排到 OPS20，漏看了 OPS15 必須先有 LLM20，而 LLM20 不在這次範圍。OPS 依編號發布，所以 OPS15–OPS20 都會卡住，原路線最多只到 462 堂。使用者批准以 **LLM04–LLM09 取代 OPS15–OPS20**；OPS15 的先修、課程總數與順序都不變，OPS15–OPS20 移到 90% 之後。§2 是更正後的路線；§1 與 §3 的清單仍是 `97e6c246` 當時的 94 堂，供查先修與活動。進度看 [PROJECT-STATUS](PROJECT-STATUS.md) §2。
>
> 規則：同一島依編號發布（「編號即位置」）。所以一堂課被擋住時，同島後面的課也一起等。

## 1. 剩下 94 堂的分類

| 類別 | 堂數 | 課程 |
|---|---|---|
| 1. 可直接製作 | 2 | GEN13、GEN14（本機已完成，批次 120） |
| 2. 依賴既有引擎擴充 | 6 | GEN15（ml-explorer 加 sequence-model）；CLD11–CLD15（終端機 E43 tf-state、case-analysis 加 RTO 欄位） |
| 3. 依賴新共用引擎 | 68 | OPS05–OPS20（16）、LLM04–LLM25（22）、GEN16–GEN20（5）、AG01–AG25（25）。這些也都直接或間接等 PyTorch CI：OPS05 需要 DL08，LLM04 需要 DL18，GEN16 與 AG01 需要 LLM10 |
| 4. 依賴 Python／PyTorch CI | 18 | DL08–DL25（`dl-python`，D-16 已批准，DL-0b 實作中） |
| 5. 需要產品決策或外部依賴 | 0 堂被完全擋住 | 但有三項限制：LLM09「使用 LLM API」不呼叫真的付費 API，用錄好的回應（D-09）；要接真的 API 需要付費服務的決定。GEN19（著作權）與 OPS17（法規遵循）比照 MIS16 標示「待專業人士審閱」（D-19）。課程不下載大型模型或資料集 |

新共用引擎（藍圖活動，現在 schema 裡還沒有）與使用它的課：

| 活動 | 使用的課（剩下的） | 建議負責 |
|---|---|---|
| pipeline-diagram | DL10、DL21、OPS05、OPS09–OPS12、LLM19、GEN18 | SA；90% 之前要有（OPS09–OPS12） |
| eval-dashboard | LLM20、LLM24、GEN17、AG20、AG21、OPS15 | 90% 之後 |
| cost-calculator | LLM06、LLM23、AG23、OPS16、CLD13 | SA；90% 之前要有（LLM06）。和 CLD13 共用，先評估 case-analysis 能否承接 |
| decision-simulation、case-study-board | OPS17、OPS18、GEN19（可先評估 case-analysis 能否承接，如 CLD 的做法） | 90% 之後 |
| conv-visualizer | DL13、DL23 | ML |
| attention-explorer | DL16、DL17、LLM04、LLM22（GEN-4 已有 attention 探索器，先評估重用） | ML；LLM04 的需要由 SA 線提出 |
| sequence-model | GEN15、DL15、DL20 | ML（GEN-6 先做，DL15 前要有） |
| prompt-lab | LLM08–LLM10、LLM12、AG02 | SA；90% 之前只做 LLM08、LLM09 用到的 |
| rag-explorer、guardrail-sim、tool-call-trace | LLM13–LLM18、AG | 90% 之後 |
| agent-workflow、memory-inspector、multi-agent-board | AG | 90% 之後 |

`deployment-simulator`、`monitoring-dashboard` 已在 devops-explorer（CICD 島），OPS06–OPS08、OPS13、OPS14、OPS19 與 DL24 先評估重用。

## 2. 到 468 的路線（+42）

| 段落 | 課程 | 堂數 | 累計 | 工作線 | 依賴 |
|---|---|---|---|---|---|
| A | GEN13、GEN14（批次 120） | 2 | 428 | ML | — |
| B | CLD11–CLD15（CLD-5、CLD-6），完成後 SYS 89／89 做區域結案驗收 | 5 | 433 | UX（品質修正之後） | E43、RTO 欄位 |
| C | DL08–DL25，分 5–6 批 | 18 | 451 | ML | DL-0b（dl-python）；DL15 前要有 sequence-model |
| D | GEN15（GEN-6） | 1 | 452 | ML | sequence-model |
| E | OPS05–OPS14，分 3–4 批 | 10 | 462 | SA（TERMINAL-LAZY 之後轉 AI 共用引擎） | DL08 已發布；pipeline-diagram |
| F | LLM04–LLM09（D-27） | 6 | 468 | SA（段落 E 之後；規格、教材與測試可以提前準備） | **DL18 已發布**；attention-explorer（DL16、DL17 做）、cost-calculator、prompt-lab |

- **平行**：B 與 C 互不依賴，可同時做；E 的引擎（pipeline-diagram 等）可以在 DL08 發布前先開發，課程在 DL08 之後才能依序發布。
- **最大風險**：C 是關鍵路徑，DL18 延誤會同時延誤 C 與 F。F 的準備工作不得延誤 E。
- **F 的先修核對**（`src/content/curriculum` 的先修）：LLM04 需要 LLM03、DL18；LLM05 需要 LLM04；LLM06、LLM08 需要 LLM05；LLM07 需要 LLM02；LLM09 需要 LLM01、CN14。除了 DL18 與同段的課，其他都已發布。LLM09 不呼叫真實付費 API，用錄好的回應。不新增第四條長期工作線。
- **之後**：LLM10–LLM25、GEN16–GEN20、AG01–AG25、OPS15–OPS20（52 堂）屬於 90% 之後，依 D-25 由 AI 課程線 B 接手。
- 工作線配置與順序寫在 DEVELOPMENT-QUEUE §2；每個 PR 照常走 gates、合併與正式站檢查。

## 3. 94 堂明細

| 課程 | 名稱 | 先修 | 藍圖活動 | 類別 | 依賴 |
|---|---|---|---|---|---|
| DL08 | PyTorch 入門 | DL05、ML02 | backprop-graph | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL09 | PyTorch 模型與訓練迴圈 | DL08 | training-curves | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL10 | PyTorch 資料集與 DataLoader | DL09 | pipeline-diagram | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 pipeline-diagram |
| DL11 | 最佳化器：SGD、Momentum 與 Adam | DL09 | gradient-descent | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL12 | 深度學習正則化：Dropout 與 Batch Norm | DL11 | training-curves | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL13 | 卷積神經網路 CNN | DL09 | conv-visualizer | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 conv-visualizer |
| DL14 | CNN 經典架構與殘差網路 | DL13 | architecture-diagram | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL15 | 循環神經網路：RNN、LSTM 與 GRU | DL09 | sequence-model | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 sequence-model |
| DL16 | 注意力機制 | DL15 | attention-explorer | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 attention-explorer |
| DL17 | 多頭注意力與位置編碼 | DL16 | attention-explorer | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 attention-explorer |
| DL18 | Transformer 架構 | DL17 | architecture-diagram | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL19 | 遷移學習與微調 | DL14 | training-curves | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL20 | 序列建模實務 | DL15、DL18 | sequence-model | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 sequence-model |
| DL21 | 深度學習訓練管線 | DL10、DL12 | pipeline-diagram | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 pipeline-diagram |
| DL22 | 訓練除錯與視覺化 | DL21 | training-curves | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL23 | 神經網路可解釋性 | DL13 | conv-visualizer | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 ＋ 新活動 conv-visualizer |
| DL24 | 模型匯出與推論準備 | DL21 | deployment-simulator | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| DL25 | 深度學習島綜合專題 | DL19、DL22、DL24 | challenge-stages | 4 Python／PyTorch CI | dl-python（D-16，DL-0b）；依序在 DL08 之後 |
| LLM04 | 用 Transformer 做語言模型 | LLM03、DL18 | attention-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 attention-explorer |
| LLM05 | 預訓練目標與資料 | LLM04 | token-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| LLM06 | 規模法則與運算預算 | LLM05 | cost-calculator | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 cost-calculator |
| LLM07 | 解碼策略與取樣 | LLM02 | sampling-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| LLM08 | 指令微調與聊天模型 | LLM05 | prompt-lab | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 prompt-lab |
| LLM09 | 使用 LLM API | LLM01、CN14 | prompt-lab | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 prompt-lab |
| LLM10 | 提示工程 | LLM09 | prompt-lab | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 prompt-lab |
| LLM11 | 上下文與對話管理 | LLM10 | token-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| LLM12 | 結構化輸出 | LLM10 | prompt-lab | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 prompt-lab |
| LLM13 | 函式呼叫基礎 | LLM12 | tool-call-trace | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 tool-call-trace |
| LLM14 | RAG 檢索增強生成 | LLM03、LLM10 | rag-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 rag-explorer |
| LLM15 | 向量檢索 | LLM14 | embedding-space | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| LLM16 | 文件切塊與索引 | LLM15 | rag-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 rag-explorer |
| LLM17 | 混合檢索與重排序 | LLM16 | rag-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 rag-explorer |
| LLM18 | 幻覺與安全 | LLM14 | guardrail-sim | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 guardrail-sim |
| LLM19 | 偏好對齊：RLHF 與 DPO | LLM08 | pipeline-diagram | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 pipeline-diagram |
| LLM20 | LLM 評估 | LLM10 | eval-dashboard | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 eval-dashboard |
| LLM21 | 微調與 LoRA | LLM08、DL19 | training-curves | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| LLM22 | 推論與 KV Cache | LLM04、LLM07 | attention-explorer | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 attention-explorer |
| LLM23 | 模型量化 | LLM22 | cost-calculator | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 cost-calculator |
| LLM24 | LLM 應用評估 | LLM17、LLM20 | eval-dashboard | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18；新活動 eval-dashboard |
| LLM25 | 大型語言模型島綜合專題 | LLM13、LLM18、LLM24 | challenge-stages | 3 新共用引擎 | 依序在 LLM04 之後，LLM04 需要 DL18 |
| GEN13 | 影片生成 | GEN09 | diffusion-steps | 1 可直接製作 | 本機已完成（批次 120） |
| GEN14 | 語音合成 TTS | GEN02 | multimodal-pipeline | 1 可直接製作 | 本機已完成（批次 120） |
| GEN15 | 音樂與音訊生成 | GEN05、GEN14 | sequence-model | 2 既有引擎擴充 | ml-explorer 加 sequence-model（GEN-6，方案 A） |
| GEN16 | 視覺語言模型 | GEN08、LLM10 | multimodal-pipeline | 3 新共用引擎 | 需要 LLM10／LLM20 或依序在 GEN16 之後 |
| GEN17 | 生成結果評估 | GEN09、LLM20 | eval-dashboard | 3 新共用引擎 | 需要 LLM10／LLM20 或依序在 GEN16 之後；新活動 eval-dashboard |
| GEN18 | 生成式創作工作流程 | GEN12、GEN16 | pipeline-diagram | 3 新共用引擎 | 需要 LLM10／LLM20 或依序在 GEN16 之後；新活動 pipeline-diagram |
| GEN19 | 著作權、倫理與浮水印 | GEN01、AIF19 | case-study-board | 3 新共用引擎 | 需要 LLM10／LLM20 或依序在 GEN16 之後；新活動 case-study-board |
| GEN20 | 生成式 AI 島綜合專題 | GEN17、GEN18、GEN19 | challenge-stages | 3 新共用引擎 | 需要 LLM10／LLM20 或依序在 GEN16 之後 |
| AG01 | Agent 架構 | AIF03、LLM10 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG02 | LLM 作為推理核心 | AG01 | prompt-lab | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 prompt-lab |
| AG03 | 工具呼叫 | AG01、LLM12 | tool-call-trace | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 tool-call-trace |
| AG04 | 工具介面設計 | AG03 | tool-call-trace | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 tool-call-trace |
| AG05 | ReAct：推理與行動交錯 | AG02、AG03 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG06 | Agent 迴圈 | AG03、AG05 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG07 | 規劃與執行 | AG06 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG08 | 上下文工程與短期記憶 | AG06 | memory-inspector | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 memory-inspector |
| AG09 | 長期記憶 | AG08、LLM15 | memory-inspector | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 memory-inspector |
| AG10 | Agentic RAG | AG06、LLM14 | rag-explorer | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 rag-explorer |
| AG11 | 工作流程模式 | AG06 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG12 | MCP 模型上下文協定 | AG03、CN14 | protocol-sequence | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10 |
| AG13 | 實作 MCP 伺服器 | AG12 | tool-call-trace | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 tool-call-trace |
| AG14 | 以圖與狀態機編排 Agent | AG07、AG11 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG15 | 多 Agent 系統 | AG14 | multi-agent-board | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 multi-agent-board |
| AG16 | 人機協作與審批 | AG14 | agent-workflow | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 agent-workflow |
| AG17 | Agent 護欄 | AG06、LLM12 | guardrail-sim | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 guardrail-sim |
| AG18 | 提示注入與防禦 | AG17、CN18 | guardrail-sim | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 guardrail-sim |
| AG19 | 沙箱與權限：程式與電腦操作 Agent | AG18 | guardrail-sim | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 guardrail-sim |
| AG20 | Agent 評估 | AG06、LLM20 | eval-dashboard | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 eval-dashboard |
| AG21 | Agent 基準測試 | AG20 | eval-dashboard | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 eval-dashboard |
| AG22 | Agent 可靠性：重試與冪等 | AG06 | tool-call-trace | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 tool-call-trace |
| AG23 | Agent 成本與延遲 | AG08 | cost-calculator | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 cost-calculator |
| AG24 | Agent 追蹤與除錯 | AG20、AG22 | tool-call-trace | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10；新活動 tool-call-trace |
| AG25 | AI 代理島綜合專題：上線一個 Agent | AG16、AG18、AG24 | challenge-stages | 3 新共用引擎 | 缺 agent trace 能力；AG01 需要 LLM10 |
| OPS05 | 模型產出物打包 | OPS04、DL08 | pipeline-diagram | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 pipeline-diagram |
| OPS06 | 部署模式 | OPS04 | deployment-simulator | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 deployment-simulator |
| OPS07 | GPU 推論與批次處理 | OPS02 | deployment-simulator | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 deployment-simulator |
| OPS08 | 自動擴展與負載管理 | OPS06 | deployment-simulator | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 deployment-simulator |
| OPS09 | 模型註冊與版本管理 | OPS05、ML20 | pipeline-diagram | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 pipeline-diagram |
| OPS10 | 資料與特徵管線 | OPS01、ML02 | pipeline-diagram | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 pipeline-diagram |
| OPS11 | AI 系統的 CI／CD | OPS06、SA16 | pipeline-diagram | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 pipeline-diagram |
| OPS12 | 持續訓練與再訓練 | OPS09、OPS10、OPS11 | pipeline-diagram | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 pipeline-diagram |
| OPS13 | AI 系統可觀測性 | OPS02 | monitoring-dashboard | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 monitoring-dashboard |
| OPS14 | 資料漂移與品質監控 | OPS13 | monitoring-dashboard | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 monitoring-dashboard |
| OPS15 | 上線後評估管線 | OPS13、LLM20 | eval-dashboard | 3 新共用引擎 | **需要 LLM20**，所以 OPS15–OPS20 都在 90% 之後（D-27）；新活動 eval-dashboard |
| OPS16 | AI 成本最佳化 | OPS03 | cost-calculator | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 cost-calculator |
| OPS17 | AI 系統安全與法規遵循 | OPS11、CN18 | case-study-board | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 case-study-board |
| OPS18 | AI 系統事故應變 | OPS06、OPS13 | decision-simulation | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；新活動 decision-simulation |
| OPS19 | SLO 與容量規劃 | OPS08、OPS13 | monitoring-dashboard | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 monitoring-dashboard |
| OPS20 | AI 工程島綜合專題：上線一個 AI 系統 | OPS15、OPS17、OPS18 | challenge-stages | 3 新共用引擎 | 依序在 OPS05 之後，OPS05 需要 DL08；沿用 devops-explorer 的 challenge-stages |
| CLD11 | Terraform State 與模組 | CLD10 | deployment-simulator | 2 既有引擎擴充 | 終端機 E43 tf-state、case-analysis 的 RTO 欄位（CLD-5、CLD-6） |
| CLD12 | 雲端安全基礎 | CLD04、CLD05 | case-study-board | 2 既有引擎擴充 | 終端機 E43 tf-state、case-analysis 的 RTO 欄位（CLD-5、CLD-6） |
| CLD13 | 雲端成本管理 | CLD08 | cost-calculator | 2 既有引擎擴充 | 終端機 E43 tf-state、case-analysis 的 RTO 欄位（CLD-5、CLD-6） |
| CLD14 | 備份與災難復原 | CLD06、CLD07 | decision-simulation | 2 既有引擎擴充 | 終端機 E43 tf-state、case-analysis 的 RTO 欄位（CLD-5、CLD-6） |
| CLD15 | 雲端基礎設施島綜合專題：設計一套雲端架構 | CLD11、CLD12、CLD13、CLD14 | challenge-stages | 2 既有引擎擴充 | 終端機 E43 tf-state、case-analysis 的 RTO 欄位（CLD-5、CLD-6） |
