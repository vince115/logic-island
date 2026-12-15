# AI 工程與 MLOps 島（AI Engineering & MLOps Island）

> 2026-12-09 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、難度、先修）取自藍圖，由 `lessons.ts` 的 `opsFromBlueprint` 讀入；每一課的活動與能力由逐課的 `OPS_SHAPES` 決定（[OPS0_AI_ENGINEERING_CAPABILITY](OPS0_AI_ENGINEERING_CAPABILITY.md) §2）。

本島教 AI 系統從原型到上線與維運。第一批（OPS01–OPS04）只放**不需要機器學習與深度學習島**的課，全部沿用已經存在的能力，沒有新的能力、活動或引擎階段：OPS01 是網路場景（`network-protocol`），OPS02、OPS03 是只用 Python 標準函式庫的程式課（`python-code`：CI 實際執行每段程式並比對輸出），OPS04 是 Docker 島的模擬 Docker（`terminal`，`runtime` 設定檔，引擎階段 E20–E24）。第二批（OPS05）在深度學習島的 DL08 發布之後撰寫，同樣是只用標準函式庫的程式課。第三批（OPS06）用 `devops-explorer` 的部署模擬（D2）加上影子階段（D2a）。

課程裡的模型與模型供應商都是**決定性的教學替身**（固定的回應、固定的故障情境），課文都標示為教學模擬，不是真實的 LLM 推論；不需要任何 API Key。書店、團隊、供應商（alpha、beta…）、模型名稱都是虛構的，金鑰一看就是假的。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 情境 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| OPS01 | AI 工程與 MLOps 概觀<br>`ai-engineering-overview` | 入門 | 40 分 | SA01、LLM01 | 虛構的「海鷗書店」問書助理：5 個網路情境（筆記本原型撞上 429；一次請求經過 API、快取、檢索、模型閘道、供應商 alpha 與紀錄，附延遲與成本表；閘道從 alpha 改走 beta 與備援比例告警；MLOps 的發布：資料快照、模型註冊、金絲雀、漂移檢查；LLMOps 的發布：提示 v4、評估集、閘門、一成流量） | 8 段、9 題、4 個網路練習（請求的總延遲、一次請求的成本、備援的比例、提示 v4 的成本） | **完整 v1.0.0** |
| OPS02 | 以 API 提供 AI 服務<br>`serving-ai-over-http` | 入門 | 55 分 | OPS01、CN14 | 以 `wsgiref` 介面寫的推論服務，在同一支程式中直接呼叫：JSON 請求的驗證（400、413、422）、`text/event-stream` 的串流、假時鐘的逾時（504）、`/healthz` 與 `/readyz` | 5 段、5 個 Python 範例、2 個 Python 練習、8 題 | **完整 v1.0.0** |
| OPS03 | 模型閘道與供應商整合<br>`llm-gateway-and-provider-routing` | 中級 | 55 分 | OPS02 | 三家虛構供應商（以 HTTP 狀態、200 內的錯誤、例外三種方式回報錯誤）的轉接器、團隊金鑰與固定時窗的 token 配額、依序的備援與重試上限、九種故障情境、託管與自架的成本與損益平衡點 | 5 段、4 個 Python 範例、1 個 Python 練習（路線模擬器）、8 題 | **完整 v1.0.0** |
| OPS04 | 容器與 Docker<br>`containers-for-ai-services` | 入門 | 45 分 | OPS02 | 模擬的 Docker 主機（`runtime` 設定檔）：把推論服務打包成映像，先複製 requirements.txt 再安裝、多階段建置把 venv 帶進最終階段（295MB → 144MB）、以 `-e` 傳設定、以掛載提供模型檔與 token、埠對應與 healthcheck、以 curl 驗證 | 6 段、7 段終端機紀錄、3 個終端機練習、6 題 | **完整 v1.0.0** |
| OPS05 | 模型產出物與打包<br>`model-artifact-packaging` | 中級 | 60 分 | OPS04、DL08 | 沿用 DL05、DL08 的取書機器人（9 個權重）：同一組權重，單位沒換算就從 11 分鐘變成 1,199 分鐘；pickle 讀檔時執行程式；用 `struct` 與 `json` 自己寫出並讀回 safetensors 檔；錯一個位元的權重與 SHA-256；照 `model.json` 檢查並換算輸入；版本規則與模型卡；在暫存資料夾寫出產出物，正常啟動一次、弄壞四次 | 5 段、6 個 Python 範例、3 個 Python 練習（讀標頭、核對清單、決定版本）、8 題 | **完整 v1.0.0** |
| OPS06 | 部署模式<br>`model-deployment-patterns` | 中級 | 60 分 | OPS04 | 虛構包裹公司的客服問答：同一個有問題的模型 B 走過藍綠、金絲雀與影子，逐分鐘比較碰到錯誤的客人、機器與推論；影子開太小，正常的模型也被擋下；影子看不到的事（內容、工具呼叫、客人的反應）；只改提示的發布；即時、批次與邊緣 | 7 段、6 個部署模擬、4 個練習（其中 1 題設計發布計畫）、8 題 | **完整 v1.0.0** |

- OPS04 中有幾處是課程資料而不是模擬：pip 的輸出（由真實訊息縮短）、虛構分詞套件 tinytok 需要 gcc 這個前提、缺少模型檔時顯示模擬器自己的說明；課文都已說明。模擬器沒有 `--env-file`，課程只用 `-e`。
- OPS05 的檔案、校驗碼、檢查與推論都真的執行。「裝好的 numpy 版本」是模擬值，課文與程式註解都寫明；課程沒有執行 `safetensors` 套件、沒有建映像，也沒有啟動容器（那在 OPS04 與 Docker 島）。
- OPS06 的錯誤率是固定比例，不是隨機的，課文寫明真實流量會波動，500 個請求只是這個例子的門檻。「只改提示」用 60 秒的啟動時間沿用同一個模擬，批次與邊緣只用課文與測驗，沒有模擬；課文都已說明。

## 單元

| 單元 | 課程 |
|---|---|
| 從原型到上線 | OPS01 |
| 服務、閘道與容器 | OPS02–OPS04 |
| 模型的打包與交付 | OPS05 |
| 發布與回滾 | OPS06 |

## 尚未撰寫

OPS07 以後依島內順序發布，規格見 [OPS5_ENGINES](OPS5_ENGINES.md)。OPS08、OPS09、OPS11、OPS12、OPS13、OPS14 要用的引擎，計算已經完成，還沒有畫面；OPS07 與 OPS10 只用 `python-code`，但要等前面的編號先發布。
