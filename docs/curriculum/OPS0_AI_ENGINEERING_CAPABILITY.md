# OPS-0：AI 工程與 MLOps 島的課程能力對應

> 2026-12-09。目標：讓 AI 工程與 MLOps 島（`ai-engineering`，前綴 OPS，20 堂）中**不需要機器學習與深度學習島**的課可以撰寫、驗證、發布。本階段不新增能力、活動或引擎階段，只把島嶼登錄、建立逐課的對應（`OPS_SHAPES`、`opsFromBlueprint`）。之後的進度由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算；課程內容見 [AI_ENGINEERING_ISLAND](AI_ENGINEERING_ISLAND.md)。

## 1. 範圍與先修

| 課 | 藍圖先修 | 是否需要 ML／DL |
|---|---|---|
| OPS01 | SA01、LLM01（皆已發布） | 否 |
| OPS02 | OPS01、CN14（已發布） | 否 |
| OPS03 | OPS02 | 否 |
| OPS04 | OPS02 | 否 |
| OPS05 | OPS04、**DL08** | 是：等深度學習島 |

OPS05 以後的課不在本階段：OPS05、OPS09、OPS10、OPS12 依藍圖需要 ML／DL 的課；其餘（部署模式、GPU 推論、自動擴展、CI／CD、可觀測性……）依島內順序排在 OPS05 之後，等 OPS05 發布後再對應。ML 教學方式仍待負責人確認，與本島無關。

## 2. 逐課對應（`src/content/curriculum/lessons.ts` 的 `OPS_SHAPES`）

和 CICD、KUB 相同，形式逐課決定；藍圖的活動名稱（pipeline-diagram、protocol-sequence、deployment-simulator）維持規劃中的名稱，不是課程活動。

| 課 | 藍圖活動 | 課程活動 | 能力 | 理由 |
|---|---|---|---|---|
| OPS01 | pipeline-diagram | `network-sequence` | network-protocol | 概觀課：一次請求經過 API、模型閘道、模型、檢索資料庫與紀錄的路徑，正好是網路場景的節點與訊息；生命週期與角色以內文與測驗教 |
| OPS02 | protocol-sequence | （無，程式課） | python-code | 標準函式庫的 WSGI 應用程式在同一支程式中被直接呼叫，印出狀態列、標頭、串流的 `data:` 行、400／422／504 與健康檢查；CI 實際執行並比對輸出，往返不是手寫的 |
| OPS03 | deployment-simulator | （無，程式課） | python-code | 閘道的統一介面、配額、備援路由與重試上限是程式邏輯；虛構供應商在固定的故障情境下回應，印出每個請求走過的路線 |
| OPS04 | pipeline-diagram | `terminal-sim` | terminal（Docker 的 runtime 設定檔，E20–E24） | 沿用 Docker 島的模擬 Docker（`runtime` 設定檔）：Dockerfile、層快取、多階段建置、環境變數與掛載、埠對應與 healthcheck |

- `python-code` 仍然單獨使用（`validateCurriculum`：只有 llm-explorer 可以同時出現），所以 OPS02、OPS03 不加網路場景；HTTP 往返由程式的輸出呈現。
- 程式裡的模型一律是**決定性的教學替身**，課文明確標示為教學模擬，不是真實的 LLM 推論；不需要任何付費 API Key。
- 供應商、模型、團隊名稱都是虛構的；金鑰一看就是假的。

## 3. 檢查

- `opsFromBlueprint` 只接受 `OPS_SHAPES` 有列、而且藍圖活動相符的課；OPS15 以後沒有列，建構器會拒絕。
- Python 程式受 `tests/python-capability.test.ts` 約束：只用標準函式庫、在 `PYTHONHASHSEED=0` 與 `1` 下輸出相同、語法不超過 3.12；沒有 `time.sleep`、執行緒或真實時鐘，時間由注入的假時鐘推進。
- OPS04 的終端機課受 `terminal-capability`、`docker-capability` 測試約束；`validateContent` 本機控制在約 1 秒內（CI 約慢 3 倍、單一測試上限 5 秒）。
- `tests/ops-capability.test.ts`：對應表、建構器的拒絕、島嶼的課數與能力。

## 4. 批次

| 批次 | 課程 | 說明 |
|---|---|---|
| OPS-0＋OPS-1 | OPS01–OPS04 | 一次合併：登錄、對應與前四堂；島嶼開放（部分開放） |
| OPS-2（2026-12-15） | OPS05 | DL08 發布之後：`pipeline-diagram`、沒有活動、`python-code`，和 OPS02、OPS03 相同 |
| OPS-3（2026-12-16） | OPS06 | `deployment-simulator`、`devops-explorer`：D2 加影子階段 D2a（[OPS5_ENGINES](OPS5_ENGINES.md) §4） |
| OPS-4（2026-12-16） | OPS07 | `deployment-simulator`、沒有活動、`python-code`，和 OPS03 相同 |
| OPS-5（2026-12-16） | OPS08 | `deployment-simulator`、`devops-explorer`：D8 流量、佇列與自動擴展（[OPS5_ENGINES](OPS5_ENGINES.md) §6） |
| OPS-6（2026-12-16） | OPS09 | `pipeline-diagram`、`devops-explorer`：D7 管線（[OPS5_ENGINES](OPS5_ENGINES.md) §5） |
| OPS-7（2026-12-16） | OPS10 | `pipeline-diagram`、沒有活動、`python-code`，和 OPS05 相同 |
| OPS-8（2026-12-16） | OPS11 | `pipeline-diagram`、活動 `pipeline-diagram`、`terminal`＋`devops-explorer` |
| OPS-9（2026-12-16） | OPS12 | `pipeline-diagram`、活動 `pipeline-diagram`、`python-code`＋`devops-explorer`：D7 的逐日模擬（[OPS5_ENGINES](OPS5_ENGINES.md) §5） |
| OPS-10（2026-12-16） | OPS13 | `monitoring-dashboard`、活動 `devops-explorer`：D3、D4、D5 加上分組加總與 span 的屬性（[OPS5_ENGINES](OPS5_ENGINES.md) §7a） |
| OPS-11（2026-12-16） | OPS14 | `monitoring-dashboard`、活動 `devops-explorer`：D9 分布距離、抽樣評分與漂移告警（[OPS5_ENGINES](OPS5_ENGINES.md) §7） |
| OPS-12（2026-12-21） | OPS15 | `eval-dashboard`、沒有活動、`python-code` |
| OPS-13（2026-12-21） | OPS16 | `cost-calculator`、沒有活動、`python-code` |
| OPS-14（2026-12-21） | OPS17 | `case-study-board`、沒有活動、`python-code`；法規內容待專業人士審閱 |
| OPS-15（2026-12-21） | OPS18 | `decision-simulation`、活動 `monitoring-dashboard`、`python-code`＋`devops-explorer`（D3） |
| OPS-16（2026-12-21） | OPS19 | `monitoring-dashboard`、活動 `monitoring-dashboard`、`python-code`＋`devops-explorer`（D6） |
| OPS-17（2026-12-21） | OPS20 | `challenge-stages`、活動 `challenge-stages`、`python-code`＋`terminal`＋`devops-explorer`＋`visualization`；全島完成 |
