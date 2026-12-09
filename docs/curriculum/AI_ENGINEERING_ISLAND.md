# AI 工程與 MLOps 島（AI Engineering & MLOps Island）

> 2026-12-09 起分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、難度、先修）取自藍圖，由 `lessons.ts` 的 `opsFromBlueprint` 讀入；每一課的活動與能力由逐課的 `OPS_SHAPES` 決定（[OPS0_AI_ENGINEERING_CAPABILITY](OPS0_AI_ENGINEERING_CAPABILITY.md) §2）。

本島教 AI 系統從原型到上線與維運。第一批（OPS01–OPS04）只放**不需要機器學習與深度學習島**的課，全部沿用已經存在的能力，沒有新的能力、活動或引擎階段：OPS01 是網路場景（`network-protocol`），OPS02、OPS03 是只用 Python 標準函式庫的程式課（`python-code`：CI 實際執行每段程式並比對輸出），OPS04 是 Docker 島的模擬 Docker（`terminal`，`runtime` 設定檔，引擎階段 E20–E24）。

課程裡的模型與模型供應商都是**決定性的教學替身**（固定的回應、固定的故障情境），課文都標示為教學模擬，不是真實的 LLM 推論；不需要任何 API Key。書店、團隊、供應商（alpha、beta…）、模型名稱都是虛構的，金鑰一看就是假的。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 情境 | 內容 | 狀態 |
|---|---|---|---|---|---|---|---|
| OPS01 | AI 工程與 MLOps 概觀<br>`ai-engineering-overview` | 入門 | 40 分 | SA01、LLM01 | 虛構的「海鷗書店」問書助理：5 個網路情境（筆記本原型撞上 429；一次請求經過 API、快取、檢索、模型閘道、供應商 alpha 與紀錄，附延遲與成本表；閘道從 alpha 改走 beta 與備援比例告警；MLOps 的發布：資料快照、模型註冊、金絲雀、漂移檢查；LLMOps 的發布：提示 v4、評估集、閘門、一成流量） | 8 段、9 題、4 個網路練習（請求的總延遲、一次請求的成本、備援的比例、提示 v4 的成本） | **完整 v1.0.0** |
| OPS02 | 以 API 提供 AI 服務<br>`serving-ai-over-http` | 入門 | 55 分 | OPS01、CN14 | 以 `wsgiref` 介面寫的推論服務，在同一支程式中直接呼叫：JSON 請求的驗證（400、413、422）、`text/event-stream` 的串流、假時鐘的逾時（504）、`/healthz` 與 `/readyz` | 5 段、5 個 Python 範例、2 個 Python 練習、8 題 | **完整 v1.0.0** |
| OPS03 | 模型閘道與供應商整合<br>`llm-gateway-and-provider-routing` | 中級 | 55 分 | OPS02 | 三家虛構供應商（以 HTTP 狀態、200 內的錯誤、例外三種方式回報錯誤）的轉接器、團隊金鑰與固定時窗的 token 配額、依序的備援與重試上限、九種故障情境、託管與自架的成本與損益平衡點 | 5 段、4 個 Python 範例、1 個 Python 練習（路線模擬器）、8 題 | **完整 v1.0.0** |
| OPS04 | 容器與 Docker<br>`containers-for-ai-services` | 入門 | 45 分 | OPS02 | 模擬的 Docker 主機（`runtime` 設定檔）：把推論服務打包成映像，先複製 requirements.txt 再安裝、多階段建置把 venv 帶進最終階段（295MB → 144MB）、以 `-e` 傳設定、以掛載提供模型檔與 token、埠對應與 healthcheck、以 curl 驗證 | 6 段、7 段終端機紀錄、3 個終端機練習、6 題 | **完整 v1.0.0** |

- OPS04 中有幾處是課程資料而不是模擬：pip 的輸出（由真實訊息縮短）、虛構分詞套件 tinytok 需要 gcc 這個前提、缺少模型檔時顯示模擬器自己的說明；課文都已說明。模擬器沒有 `--env-file`，課程只用 `-e`。

## 單元

| 單元 | 課程 |
|---|---|
| 從原型到上線 | OPS01 |
| 服務、閘道與容器 | OPS02–OPS04 |

## 尚未撰寫

OPS05（模型打包）需要深度學習島的 DL08；依島內順序，OPS06 以後排在 OPS05 之後。機器學習與深度學習島的教學方式仍待負責人確認，確認後依 [CURRICULUM_READINESS_AUDIT](../planning/CURRICULUM_READINESS_AUDIT.md) §2 的計畫進行。
