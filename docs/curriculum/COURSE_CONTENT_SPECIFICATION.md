# 正式教材規格（Course Content Specification）

> 2026-11-20，課程生產流程（Course Production Pipeline）的 Phase 1。把一堂 `planned` 課變成可以學、可以練習、可以驗證的正式教材時，以本文件為準。它**延伸而不取代**既有規範：撰寫步驟與程式碼規則見 [CONTENT_AUTHORING_GUIDE](CONTENT_AUTHORING_GUIDE.md)，欄位見 [LESSON_CONTENT_SCHEMA](LESSON_CONTENT_SCHEMA.md)；兩者對 F、D、A、DB 四島 80 堂課已實際驗證過。

## 1. 一堂正式課必須有的東西

| 部分 | 要求 | 由誰檢查 |
|---|---|---|
| 學習目標 | 3–5 個可驗證的目標（「能判斷…」「能寫出…」，不寫「了解…的重要性」）；先修課在 `prerequisites`，只能指向已開放的課 | `validateCurriculum`、發布閘門 |
| 為什麼要學 | `motivation`：這個主題能解決什麼問題，具體一兩句 | 發布閘門 |
| 核心教材 | 至少 3 段：概念、關鍵術語（首次出現附英文）、運作原理、實際使用情境；至少一個 `warning` callout 寫常見錯誤與迷思 | `validateCurriculum`、發布閘門（每段不得空洞） |
| 實務範例 | 依學科形式（§2），至少 3 個，各示範不同重點，結果可驗證 | 學科對應的自動測試 |
| 互動教學 | 只用已實作的共用視覺化或活動（§3）；不適合就設 `none`，用表格與逐步說明代替，不放假的互動 | 發布閘門 |
| 練習與評量 | 至少 4 題測驗（混合程式閱讀、結果推理、錯誤辨識），每題有解析說明對與錯的理由；至少 1 題練習，含一般、邊界與錯誤（或 `errorPolicy`）測資 | `validateCurriculum`、發布閘門、`curriculum-code.test.ts` |

教材品質優先於篇幅：寫給第一次學的人，先說為什麼，再說怎麼做，最後說常見錯誤；避免「非常重要」「本節介紹」這類空話。

## 2. 依學科調整範例形式

| 學科 | 範例的形式 | 怎麼驗證 |
|---|---|---|
| 程式語言（F、PL、演算法） | C++、Java、Python、JavaScript 可執行的短程式，用各語言自然的寫法；語言行為不同時寫 `outputByLanguage` 並在正文解釋 | 測試實際編譯並執行每一段，比對輸出 |
| 資料結構 | 操作與狀態變化，由模擬器（`simulate.ts`）產生步驟 | 驗證器比對面板資料 |
| 資料庫 | SQL 範例與練習，在 SQL 練習場執行 | SQL 測試實際執行 |
| 網路工程（CN、SRV） | 封包欄位、協定往返（`protocol-sequence`）、資料流圖；實際指令的輸出用固定的範例資料 | CN：`network-protocol` 能力（CN-0）；SRV：沿用 `terminal`（引擎階段 E10 起的 socket、DNS、HTTP）加上 `network-protocol` 的情境（SRV-0），不需要新的 capability |
| Linux／Docker（LNX、DKR） | 命令、設定檔與執行結果；可用 Linux Terminal Simulator 的模擬檔案系統 | LNX：`terminal` 能力（LNX-0），範例重播到完全相同的輸出、練習以結果檢查；DKR：沿用 `terminal`（引擎階段 E20 起的 `docker`）加上 `network-protocol` 的情境（DKR-0），不需要新的 capability |
| Kubernetes（KUB） | 以 `kubectl` 操作模擬叢集的指令與 YAML manifest；控制平面的路徑以網路情境呈現 | 沿用 `terminal`（引擎階段 E32 起的模擬 kubeadm 叢集），範例重播到完全相同的輸出、練習以叢集物件與 Pod 的狀態檢查；KUB02、KUB07 加上 `network-protocol` 的情境 |
| DevOps（CICD） | 部署紀錄、部署策略的模擬，以及 git、Pull Request 與 workflow 的指令 | `devops-explorer` 能力（CICD-0）：DORA 指標與逐分鐘的部署模擬，答案由模擬器算出；git、gh 與 workflow 沿用 `terminal`（引擎階段 E25 起） |
| AI | 資料、模型與推論流程；數值用預先計算的小資料，不呼叫真實模型 | AIF：`python-code`（AIF-0）；LLM 與 GEN 的分詞、取樣、向量課：`llm-explorer`（LLM-0，可再加 `python-code`），資料一律標示為示意資料；其他需要新增 capability（§4） |
| 網頁（WEB，之後的 FE、RWD、MOB） | HTML、CSS、JavaScript 的小頁面，在瀏覽器的沙盒框架裡執行，旁邊是瀏覽器建立的 DOM 樹 | WEB：`web-code` 能力（WEB-0）：範例的陳述與練習的參考解答、常見錯誤都由測試在真實的 Chromium 裡執行 |
| UI／UX | UI：島嶼書店的示意介面，在沙盒框架裡以設計控制面板調整、即時預覽，產生的 CSS 唯讀顯示；UX：虛構機構的研究個案 | UI：沿用 `web-code`（UI-0 的設計量測 W15、W16 與控制面板 W18，檢查分 A 標準、B 本課規範、C 設計指引），判斷類的練習配 `case-analysis`（[UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)）；UX：沿用 `case-analysis`，流程圖用 `model-diagram`（[UX0_UX_RESEARCH_CAPABILITY](UX0_UX_RESEARCH_CAPABILITY.md)） |

## 3. 互動：先重用

- 程式課：共用 trace 視覺化（`variable-state`、`function-call`、`recursion-trace`…）由步驟資料描述，不為一堂課寫新元件。
- 大綱上的活動還沒實作時（例如 PL 的 `type-checker`、`memory-model`），改用已實作的視覺化或 `none`，不要做假的互動元件；需要新活動時另案評估成可重用的共用元件。
- 跨島共用的互動實驗（`/learn/*`）可在正文連結，不在課程內重做。

## 4. 新學科的課程能力（capability）

課程以 `capabilities` 宣告教學與練習的方式（`program-code`、`sql`、`protocol-sequence`…）。程式語言島（PL）完全使用 `program-code`，所以第一批從它開始。網路、Linux、AI、設計等學科要先新增對應的 capability（內容欄位、頁面區塊與自動驗證），不能把它們硬塞成三語程式課，也不能沒有驗證就開放。新增 capability 屬架構變更，另案進行。

2026-11-21（CN-0）：新增 `network-protocol`（固定的網路情境：節點、依序的訊息與各層標頭、節點表格；練習答案從情境讀出或計算），規格與隔離見 [CN0_NETWORK_CAPABILITY](CN0_NETWORK_CAPABILITY.md)。計算機網路島以「預備島嶼」（`PREPARED_ISLAND_IDS`）登錄：可以撰寫與驗證課程，但第一堂課寫好、島嶼移入 `ISLAND_IDS` 之前不會出現任何頁面。自主課程生產的佇列與恢復方式見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)（由 `scripts/curriculum-queue.ts` 計算）。

## 5. 生產流程

1. 依先修關係與重用價值選一批 5–10 堂（§7 佇列）。
2. 每堂一個撰寫者（一個 `content/<id>.ts` 只有一個寫入者），在私人副本完成並自我驗證：`validateCurriculum`、發布閘門、該堂的程式碼測試（Java 不得略過）、`tsc`。
3. 整合者在獨立 worktree 登錄大綱（`lessons.ts` 的 `programFromBlueprint`：標題、目標、概念與先修取自藍圖，不得偏離）、單元（`units.ts`），重跑全部驗證，逐題校對測驗答案，並在桌機與手機檢查頁面。
4. 全部通過才把狀態改為 `complete`，commit、push，經 PR 與 CI 合併；正式部署遵循既有流程。
5. 發布課程不改 3D 地景：島嶼的地形由 `IslandConfig.mapState` 手動決定，不隨課程開放而改變（見 [COURSE_INVENTORY](COURSE_INVENTORY.md) §6）。島上第一批課發布時，只會改變課綱、側欄、島嶼面板與區域頁的計數；若測試把該島當成「規劃中」的範例，改用仍規劃中的島，不把已發布的課改回規劃中。

## 6. 發布閘門（`src/lib/curriculum/publish-gate.ts`）

`complete` 的課必須通過 `validateCurriculum` 與發布閘門。閘門擋下：沒有內容；目標少於 3 個或無法檢查；`TODO`、`FIXME`、`TBD`、lorem ipsum、待補等未完成文字；空洞的段落（少於 80 字）；範例、測驗題數不足；答案不在選項內、選項重複或少於 3 個、解析少於 25 字的題目；沒有測資的練習；未實作的視覺化或不存在的活動；正文幾乎沒有提到這堂課自己的概念（內容與主題不符）。先修與建議課的引用由 `validateCurriculum` 檢查：先修必須是已開放而且排在前面的課；建議課可以是分批撰寫中島嶼的大綱課。閘門以既有 80 堂校準（全部通過），不得為了讓某堂課通過而放寬。

## 7. 製作佇列

| 批次 | 課程 | 理由 |
|---|---|---|
| 1（已發布，PR #30） | PL01–PL05 | 程式語言基礎；先修只有已開放的基礎程式島課；完全重用 `program-code` 與共用視覺化；補上已開放的 DB16 所要求的 PL02 |
| 2（已發布，PR #31） | PL06–PL10 | 同一條路線連續：作用域與閉包、記憶體模型、垃圾回收、錯誤處理、詞法分析 |
| 3（已發布，PR #34） | PL11–PL15 | 語法分析、直譯器、並行模型；AST 與並行時間軸以既有的樹、框架、容器與表格面板表達，新引擎列入 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md) |
| 4（已發布，PR #37） | PL16–PL19 | 編譯流程、虛擬機與 JIT、超程式設計、語言設計取捨；CFG 以圖面板、VM 以堆疊容器、裝飾器以呼叫框架表達，語言設計以比較表格；`compiler-pipeline`、`ast-explorer`、`case-study-board` 列入 [INTERACTIVE_LAB_ROADMAP](INTERACTIVE_LAB_ROADMAP.md) |
| 5（已發布，PR #39） | PL20 | 程式語言島綜合挑戰（`challenge-stages`）：四語各寫含閉包與型別檢查的迷你語言，篇幅最大，單獨一批 |
| CN-0（架構，PR #46） | — | `network-protocol` capability、計算機網路島登錄為預備島嶼（[CN0_NETWORK_CAPABILITY](CN0_NETWORK_CAPABILITY.md)） |
| CN-1（PR #47）、CN-2（PR #48）、CN-3（PR #49）、CN-4（PR #50）、CN-5，見 [NETWORKS_ISLAND](NETWORKS_ISLAND.md) | CN01–CN05、CN06–CN10、CN11–CN15、CN16–CN19、CN20 | 課程編號即位置，只能依序連續發布；同島先修都排在前面，所以依編號就是拓樸順序 |
| AIF-0（架構） | — | `python-code` 能力、AI 基礎島登錄為預備島嶼（[AIF0_PYTHON_CAPABILITY](AIF0_PYTHON_CAPABILITY.md)） |
| AIF-1 至 AIF-5（全島完成，見 [AI_FOUNDATIONS_ISLAND](AI_FOUNDATIONS_ISLAND.md)） | AIF01–05、06–10、11–15、16–19、20 | 依編號連續發布 |
| LNX-0（架構） | — | `terminal` 能力（模擬終端機的機器、重播的指令紀錄與以結果檢查的練習）、Linux 系統島登錄為預備島嶼（[LNX0_TERMINAL_CAPABILITY](LNX0_TERMINAL_CAPABILITY.md)）；LNX-1 至 LNX-5 依引擎階段 E1–E9 依序發布 |
| LNX-1（見 [LINUX_SYSTEMS_ISLAND](LINUX_SYSTEMS_ISLAND.md)） | LNX01–04 | 引擎階段 E1（`files` profile）＋前四課；系統與雲端工程群島第一次有已開放的課 |
| LNX-2 | LNX05–07 | 引擎階段 E2（`streams`）、E3（`users`）＋三課 |
| LNX-3 | LNX08–11 | 引擎階段 E4–E6（`processes`、`packages`、`services`）＋四課 |
| LNX-4 | LNX12–14 | 引擎階段 E7–E9（`remote`、`scripting`、`scheduling`）＋三課 |
| LNX-5 | LNX15 | 綜合專題（challenge-stages 六關），全島完成 |
| SRV-1（見 [NETWORK_SERVERS_ISLAND](NETWORK_SERVERS_ISLAND.md)） | SRV01–03 | 引擎階段 E10–E12（`sockets`、`dns`、`http`）＋三課；網路與伺服器島開放 |
| SRV-2 | SRV04–06 | 引擎階段 E13–E14（`tls`、`nginx`）＋三課 |
| SRV-3 | SRV07–10 | 引擎階段 E15–E17（`proxy`、`firewall`、`tunnels`）＋四課 |
| SRV-4 | SRV11–13 | 引擎階段 E18–E19（`edge`、`diagnostics`）＋三課 |
| SRV-5 | SRV14 | 綜合專題（challenge-stages 六關），全島完成 |
| LLM-1 | LLM01–03 | 課程能力 LLM-0（`llm-explorer`）＋三課 |
| GEN-1 | GEN01–02 | llm-explorer（GEN02 加上 python-code）＋兩課 |
| DKR-1 | DKR01–04 | 引擎階段 E20（`containers`）＋四課 |
| DKR-2 | DKR05–06 | 引擎階段 E21（`images`：Dockerfile 建置、分層與建置快取）＋兩課 |
| DKR-3 | DKR07–08 | 引擎階段 E22（`storage-net`：Volume、bind mount、tmpfs 與容器網路）＋兩課 |
| DKR-4 | DKR09–11 | 引擎階段 E23（`compose`：Docker Compose、健康檢查、多階段建置與 Registry）＋三課 |
| DKR-5 | DKR12–14 | 引擎階段 E24（`runtime`：inspect、結束碼、資源限制與 OOM、重新啟動策略、停止訊號與 PID 1、唯讀與能力）＋三課 |
| DKR-6 | DKR15 | 綜合專題（challenge-stages 六關），全島完成 |
| CICD-1（見 [DEVOPS_CICD_ISLAND](DEVOPS_CICD_ISLAND.md)） | CICD01 | 課程能力 CICD-0（`devops-explorer` 的 D1：部署紀錄與 DORA 指標）＋一課，島嶼開放；CICD02 需要終端機引擎階段 E25、E26，移到下一批 |
| CICD-2 | CICD02 | 終端機引擎階段 E25（`git`）與 E26（`forge`：Pull Request、審查、分支保護與 `gh`）＋一課 |
| CICD-3 | CICD03–05 | 終端機引擎階段 E27（`workflows`：workflow 模型、觸發、運算式與權限）與 E28（`actions`：run 在模擬的 runner 上執行、CI 工具、gh run）＋三課 |
| CICD-4 | CICD06–08 | 終端機引擎階段 E29（`artifacts`：快取、產出物、runner 上的 Docker、secret 與 variable 與遮蔽、GITHUB_TOKEN 的影響）＋三課 |
| CICD-5 | CICD09–11 | 終端機引擎階段 E30（`environments`：審核、等待計時、部署分支規則、concurrency 與部署紀錄）、E31（`deploy-hosts`：以 ssh 連到有 Docker 的主機部署與冒煙測試），devops-explorer 的 D3（儀表板與告警，`monitoring-dashboard`）＋三課 |
| CICD-6 | CICD12–14 | devops-explorer 的 D4（集中式日誌：篩選、關聯 ID、遮蔽、保留容量）＋三課（日誌、回滾與發布安全、事故應變） |
| CICD-7 | CICD15 | 綜合專題（challenge-stages 六關），全島完成 |
| KUB-1（見 [KUBERNETES_RELIABILITY_ISLAND](KUBERNETES_RELIABILITY_ISLAND.md)） | KUB01–04 | 終端機引擎階段 E33（`probes`：存活、就緒與啟動探針、退避與優雅終止）與 E34（`workloads`：ReplicaSet、Deployment、擴縮、排空節點與節點故障）＋四課，島嶼開放；KUB02 加上 `network-protocol` 的情境 |
| KUB-2 | KUB05–07 | 終端機引擎階段 E35（`kube-net`：Service、Endpoints 與 EndpointSlice、叢集 DNS、NodePort、LoadBalancer 與位址池、port-forward）、E36（`kube-config`：ConfigMap、Secret、環境變數與掛載檔案、imagePullSecrets、immutable）與 E37（`ingress`：ingress-nginx、Ingress 的 TLS、Gateway API）＋三課；KUB07 加上 `network-protocol` 的情境 |
| KUB-3 | KUB08–10 | 終端機引擎階段 E38（`kube-storage`：PersistentVolume、PersistentVolumeClaim、StorageClass 與 provisioner、存取模式與回收策略、StatefulSet、備份與還原）、E39（`helm`：Go 樣板引擎、chart 與 values、release、install／upgrade／rollback、`--wait` 與 `--atomic`、chart 儲存庫）與 E40（`autoscaling`：requests 與 limits、QoS、metrics-server 與 `kubectl top`、HorizontalPodAutoscaler）＋三課 |
| KUB-4 | KUB11–14 | `devops-explorer` 階段 D5（`traces`：span 的樹與產生器、自身時間、關鍵路徑與瓶頸、日誌與範例追蹤的連結、頭部與尾端取樣、基數）與 D6（`slo`：SLI、錯誤預算、消耗率、SLA 的補償表、多視窗的消耗率告警）＋四課；KUB11 是 `terminal-sim`（滾動更新與回滾），KUB12–KUB14 是 `monitoring-dashboard`（KUB12 加上終端機），`devops-cicd` 以外第一批使用 devops-explorer 的課 |
| KUB-5 | KUB15 | 綜合專題（challenge-stages 六關，終端機的模擬叢集加上 devops-explorer 的 D3、D5、D6），全島完成 |
| SRV-0（架構） | — | 網路與伺服器島登錄為預備島嶼，沿用 `terminal` 與 `network-protocol` 能力（`serverFromBlueprint`）；引擎階段 E10–E12（`sockets`、`dns`、`http`）先完成（[SRV0_SERVER_CAPABILITY](SRV0_SERVER_CAPABILITY.md)）；SRV-1 至 SRV-5 依引擎階段 E10–E19 依序發布 |
| LLM-0（架構） | — | 大型語言模型島與生成式 AI 島登錄為預備島嶼；新能力 `llm-explorer`：位元組層級 BPE（`token-explorer`）、錄好的玩具模型與 temperature／top-k／top-p／種子取樣（`sampling-explorer`）、手寫向量與 PCA（`embedding-space`），練習以數值比對（`llmFromBlueprint`，[LLM0_LANGUAGE_MODEL_CAPABILITY](LLM0_LANGUAGE_MODEL_CAPABILITY.md)）；LLM-1 為 LLM01–LLM03，GEN-1 為 GEN01 |
| WEB-0（架構） | — | `web-code` 能力（沙盒框架裡的 HTML、CSS、JavaScript 頁面，以瀏覽器建立的結果檢查的練習，迴圈保護）、網頁基礎島登錄為預備島嶼（[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md)）；WEB-1 至 WEB-5 依引擎階段 W1–W6 依序發布 |
| WEB-1（見 [WEB_FOUNDATIONS_ISLAND](WEB_FOUNDATIONS_ISLAND.md)） | WEB01–04 | 網頁如何運作、HTML 結構與語意、文字連結圖片與媒體、表單與原生驗證；網頁與應用開發群島第一次有已開放的課 |
| WEB-2 | WEB05–07 | CSS 選擇器、串接與特異性；盒模型與一般排版流；定位與堆疊順序（引擎：`hit`、`scroll`、相對於視窗的 `box`） |
| WEB-3 | WEB08–10 | JavaScript 與 DOM、事件與事件委派、非同步 JavaScript（引擎階段 W1：錯誤行號與 `defer`；W2：虛擬時鐘；`dispatch` 操作） |
| WEB-4 | WEB11–13 | fetch、JSON 與 API；瀏覽器儲存；語意 HTML 與 ARIA（引擎階段 W3：模擬伺服器；W4：記憶體中的儲存空間與 Cookie；W5：無障礙名稱、角色與 Tab 順序） |
| WEB-5 | WEB14–15 | 網頁效能基礎；綜合專題（challenge-stages 五關），全島完成 |
| RWD-1（見 [RESPONSIVE_DESIGN_ISLAND](RESPONSIVE_DESIGN_ISLAND.md)） | RWD01–04 | 響應式原則與行動優先、viewport 與相對單位、Flexbox 基礎與進階（引擎階段 W7：`resize` 操作讓同一份答案在多個寬度檢查、預覽寬度 `widths`）；響應式設計島開放 |
| RWD-2 | RWD05–08 | CSS Grid 基礎與進階、Media Query 與斷點策略、Container Query（沒有新增引擎） |
| RWD-3 | RWD09–12 | 流體字級與 clamp()、響應式圖片與媒體、響應式導覽與表格；綜合專題（challenge-stages 五關），全島完成（引擎階段 W8：檢查框架會做畫面更新，圖片來源以量測檢查） |
| MOB-1（見 [MOBILE_APPS_ISLAND](MOBILE_APPS_ISLAND.md)） | MOB01–04 | 行動情境與限制、Tab bar／Drawer／Bottom sheet、觸控目標與手勢、Pointer Events 與觸控事件（引擎階段 W9：指標步驟與模擬的指標捕捉、`box` 的至少／至多、對話框）；行動應用島開放 |
| DKR-0（架構） | — | Docker 容器島登錄為預備島嶼，沿用 `terminal` 能力（`container-playground` 與 `case-study-board` 是終端機課）與 `network-protocol` 的情境（`architecture-diagram`、`pipeline-diagram`），由 `dockerFromBlueprint` 對應，不需要新的 capability 或活動；引擎階段 E20（`containers`：Image、Container 的生命週期、模擬的 Docker Hub、連接埠對應、`docker` 群組）先完成（[DKR0_CONTAINER_CAPABILITY](DKR0_CONTAINER_CAPABILITY.md)）；DKR-1（DKR01–DKR04）之後依 E21–E24 分批發布 |
| MOB-2 | MOB05–08 | 行動表單與虛擬鍵盤、安全區域／方向／動態視窗高度、原生／跨平台／PWA 的選擇、Web App Manifest 與安裝（引擎：練習的預覽高度、`wait` 之後等一個畫格） |
| MOB-3 | MOB09–13 | Service Worker 與離線、行動效能與省電、行動無障礙、行動裝置測試、綜合專題（引擎階段 W10：模擬的 Service Worker 與 Cache API）；行動應用島完成 |
| CICD-0（架構） | — | DevOps 與 CI/CD 島登錄為預備島嶼，逐課對應（`cicdFromBlueprint` 的 `CICD_SHAPES`）；新能力 `devops-explorer`：部署紀錄與 DORA 指標（D1）、逐分鐘的部署模擬（D2，`deployment-simulator`：重建、滾動、藍綠、金絲雀與閘門、擴充與收縮、功能旗標），答案由模擬器算出（[CICD0_DEVOPS_CAPABILITY](CICD0_DEVOPS_CAPABILITY.md)）；CICD-1 至 CICD-6 依終端機引擎階段 E25–E31 與 D3、D4 分批發布 |
| KUB-0（架構） | — | Kubernetes 與可靠性工程島登錄為預備島嶼，逐課對應（`kubeFromBlueprint` 的 `KUB_SHAPES`），沿用 `terminal`（以 `kubectl` 操作模擬叢集，引擎階段 E32 `cluster` 起）、`network-protocol`（KUB02、KUB07）與 `devops-explorer`（KUB12–KUB14）（[KUB0_KUBERNETES_CAPABILITY](KUB0_KUBERNETES_CAPABILITY.md)）；KUB-1 為 KUB01–KUB04 |
| FE-1（見 [FRONTEND_ISLAND](FRONTEND_ISLAND.md)） | FE01–03 | 為什麼需要框架與元件、TypeScript 基礎型別、TypeScript 介面／聯集與泛型（引擎階段 W11：script.ts 由 TypeScript 編譯器檢查並轉譯、`types` 檢查、診斷面板、Worker 裡只在需要時載入的編譯器）；前端開發島開放 |
| FE-2 | FE04–07 | 模組與建置工具、React 元件與 JSX、Props 與 State、事件／表單與受控元件（引擎階段 W12：頁面的 ES 模組與進入點、所有模組一起型別檢查（DOM 與 React 的宣告）、框架裡的模組登錄表、只在需要時載入的 React production 版、檢查前等 React 做完工作） |
| FE-3 | FE08–09 | Effect 與資料取得、狀態管理與資料流（引擎階段 W13：框架裡的測試執行器與 `tests` 檢查；可取消的 fetch、強制回應對話框的 Escape、無障礙名稱依瀏覽器的規則組合、對話框裡的 Tab）；FE12、FE13 已寫好，依編號與 FE10、FE11 一起發布 |
| FE-4 | FE10–13 | Next.js App Router 的路由與版面、Server／Client Components 與渲染策略、前端測試（W13 的測試頁面）、可存取的元件實作（引擎階段 W14：以本站的模型明說 App Router 的規則並引用安裝版本的文件、建置報告與送到瀏覽器的模組、模擬伺服器的串流回應；user-event 改為非同步） |
| FE-5 | FE14–15 | 串流 UI 與 AI 介面、前端開發島綜合專題：Next.js 應用（引擎階段 W14b：每次呼叫不同的回答 `responses`、`request` 檢查的串流狀態、站內普通 `<a>` 的整頁載入、async Client Component 的模型錯誤、模組頁面的 `for await`）；前端開發島完成 |
| SA-1（見 [SYSTEMS_ANALYSIS_ISLAND](SYSTEMS_ANALYSIS_ISLAND.md)） | SA01–05 | 課程能力 SA-0a（`case-analysis`：情境的卡片、資料表、決策表與現金流量；分類、排序、矩陣、決策表與數值題，答案由資料算出，引擎階段 CA1–CA3，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md)）＋系統開發生命週期、開發方法論、可行性分析與系統提案、需求擷取、需求規格與使用者故事，島嶼開放；數值答案接受 `−`（U+2212）與全形 `－`，練習的卡片顯示說話的人。SA06–SA20 等 `model-diagram` 與 SA0 §14.1 的決定 |
| MIS-1（見 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)） | MIS01–03 | 沿用 `case-analysis`（MIS-0 登錄預備島嶼與 `MIS_SHAPES`，沒有新的能力、活動或引擎階段，[MIS0_CASE_ANALYSIS_CAPABILITY](MIS0_CASE_ANALYSIS_CAPABILITY.md)）＋資訊系統與組織、資訊系統的類型、資訊系統策略與競爭優勢（CA1 分類與數值題、CA2 決策表），島嶼開放。MIS04 起等 MIS0 §9.1 第 1 項（先不畫流程圖就發布）的決定，MIS06 起另等 CA7–CA11 |
| MIS-2 | MIS04–05 | 業務流程管理與改善（CA1 有泳道欄的步驟表、排序與數值題，CA2 決策表；依產品負責人的決定 MIS0 §9.1a 以步驟表發布、沒有 BPMN 圖，補圖是追蹤中的後續工作）、IT 基礎建設與雲端服務（CA1 分類與數值題：三年 TCO、SLA 可停機的時間，CA2 決策表）；沒有新的能力、活動或引擎階段。MIS06 起等 CA7–CA11 |
| SA-0b + SA-2a | SA06 | 課程能力 SA-0b（`model-diagram` 的引擎階段 MD1：有型別的圖與記法設定、詞庫與干擾詞、結構化編輯器、格子排版、伺服器畫的 SVG 與文字版、規則與斷言，使用案例記法，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §18）＋使用案例建模（以結構化編輯器畫使用案例圖，CA1 排序與分類練習使用案例描述）；依產品負責人的決定 SA0 §14.1a 沒有畫布或拖曳，課文與規則訊息區分「UML 的規定」與「本課的規則」；`uml-designer` 活動改為已實作；練習板的選單與輸入框在窄螢幕至少 16 px。SA07 起等 MD2–MD4 |
| UI-1（見 [UI_DESIGN_ISLAND](UI_DESIGN_ISLAND.md)） | UI01–04 | 沿用 `web-code`（UI-0 的設計量測 W15、W16 與設計控制面板 W18，UI-0c 登錄預備島嶼、`visual-hierarchy` 活動與 `UI_SHAPES`，[UI0_DESIGN_LAB_CAPABILITY](UI0_DESIGN_LAB_CAPABILITY.md)），沒有新的能力或引擎階段＋介面設計是什麼：好介面的判準、視覺層級：大小、對比、位置、格式塔原則與分組、間距與節奏：4／8 pt 系統；四堂都用入門面板（只用控制項，產生的 CSS 唯讀、可收合，不寫 CSS），每項檢查標出 A 標準、B 本課規範或 C 設計指引；UI01–UI03 依產品負責人的決定（UI0 §6.2a 第 1 項）加上 `case-analysis` 的個案分析練習（CA1）；UI 設計島開放，數位設計群島第一次有已開放的課 |
| UI-2a | UI05–06 | 版面格線與對齊（本課的 12、8、4 欄格線在 1280、768、360px；欄、欄距與邊界，跨欄，對齊格線也對齊彼此，換寬度時改欄數；W16 `align` 量邊緣是否落在欄線上，W7 的預覽寬度與 `resize` 在三種寬度各量一次；第一堂宣告中階面板的課：只用控制項作答，產生的 CSS 每條宣告上面註明來自哪個控制項）、字體排印：字級、行高、行長（由基準字級與比例建立字級尺度 14、16、20、24、32，標題 1.2–1.4 倍、內文 1.5–1.8 倍的行高，以 em 量的行長 20–35em，用字級與字重而不只靠顏色建立層級；入門面板，W16 `scale`、`rank`、`same`，行長頁面在 1024、360px 預覽）；檢查都是 B 或 C，沒有 A；沒有新的能力、活動、控制項或引擎階段，沒有 † 的個案分析練習；新增單元「格線與字體排印」。依編號順序發布：UI07 等 W18b 的關鍵字控制項，UI10 等 CA4，UI12 等 W17 |
| UI-2b | UI07–09 | 中文與多語排版（以通用字族收尾的中文字體堆疊，`lang` 以固定頁面與測驗教，中英混排的間距與基線、避頭尾與標點擠壓只在課文與範例；第一堂用 W18b 關鍵字控制項的課，入門＋中階面板：字體堆疊以 W15 `style` 的 `includes` 讀計算後的 `font-family`，換行屬性以 W9 `box` 的 `op` 量金額在同一行、長網址不超出欄（A）、英文單字完整與中文長句的位置）、色彩基礎：色相、明度、彩度（入門面板以數字與百分比控制項調 HSL；W15 `color` 的本課範圍（B）與 `contrast`（A，WCAG 1.4.3），W16 `rank`（C）；† 的相對亮度與對比率要 CA4，沒有撰寫）、色彩系統與語意色（入門＋中階面板：主色與中性色的色階、語意色 token，W15 `contrast`（A，1.4.3、1.4.11）、W16 `distinct` 的 `nonColor`（A，1.4.1）、`color` 與 `rank`（B、C））；沒有新的能力、活動、控制項或引擎階段，沒有 † 的個案分析練習；UI07 加入「格線與字體排印」，新增單元「色彩與對比」；`UI_SHAPES` 的 UI02、UI05 補上 W9（各有一個 `box` 的 `op: 'max'`）。依編號順序發布：UI10 等 CA4，UI11 已撰寫、排在 UI10 之後，UI12 等 W17 |
| UI-3 | UI10–11 | 對比與可讀性：WCAG 對比（第一堂以 `case-analysis` 為主的 UI 課，CA4 的對比查詢：相對亮度與對比率的填空、一般與大型文字的 AA／AAA 等級、保留色相且明度改動最小的合格修正（改動量是 CA7 的隱藏衍生欄）；顏色欄有裝飾用的色塊，數字接受兩種捨入、對比率可以寫成「4.47:1」，等級以精確的比值判斷；† 是 `web-code` 的頁面（中階）與入門面板練習：W15 `contrast`（A，WCAG 1.4.3，作者那一行以 `every` 量每一列）與 `color`（B，連結保留色相））、圖示與圖像（入門＋中階面板與 W18b 的關鍵字選單：一組圖示共用一個尺寸與筆畫（W16 `scale`、`same`，B），只有圖示的按鈕有名稱（W5 `name`），不常見的圖示有看得見的文字，圖示與按鈕底色至少 3:1（B，數字取自 WCAG 1.4.11）；† 的個案分析練習（CA1 分類）：哪些圖示需要文字、圖片的替代文字是哪一種）；沒有新的能力、活動、控制項或引擎階段；UI10 加入「色彩與對比」，新增單元「圖示、狀態與主題」；`UI_SHAPES` 的 UI10 列以 `case-analysis` 為主（CA1、CA4），† 的頁面要 W15、W18。已知限制：有兩種練習的課程頁一律先列設計練習，UI10 也一樣。依編號順序發布：UI12–UI14 在 UI-4，UI15 在 UI-5 |
| UI-4 | UI12–14 | 元件狀態：懸停、焦點、停用、錯誤（中階＋進階面板；第一堂用 W17 強制狀態的已發布課：列出 `states` 的兩個頁面與兩個練習在預覽上方有狀態切換器，檢查以 `state` 步驟強制滑過、按下與鍵盤焦點再量：狀態之間看得出差別 W16 `distinct`（C）、文字 `contrast`（A，WCAG 1.4.3），焦點外框的寬度 W16 `scale` 與它對白色、深藍兩種背景的 `contrast`（B），四種欄位 `distinct`（B）與 `rank`（C）；停用與唯讀的行為、錯誤訊息與欄位的關聯以頁面與測驗教）、深色模式與主題（中階＋進階面板；頁面有自己的「深色模式」按鈕切換 `<html data-theme>`，四個練習的檢查都以 `click` 步驟先切到深色主題：文字 `contrast`（A）、越高的表面越亮與兩個主題同一個層級 `rank`（B）、深色主題品牌藍的 `color`（B）；跟隨系統與記住讀者的選擇是固定頁面）、資料密集介面：表格與儀表板（中階＋進階面板與 W18b 的關鍵字選單：數字欄靠右與等寬數字 `style`、表頭的 `rank`（C），待出貨訂單的密集列高 32–40px 與次要文字至少 12px 的 W16 `scale`（B；舒適列高 44–56px 在「同一家店，兩種密度」頁面對照）、灰色小字的 `contrast`（A），儀表板的 `rank`、`grouping`（C）；分店比較表在 320、600px 預覽，表格在自己的外框裡捲動；† 的個案分析練習（CA1 分類）：表格、圖還是單一 KPI）；三堂都宣告 `intermediate`、`advanced`，是第一批可以直接修改產生的 CSS 的課（手寫之後控制項停用）；沒有新的能力、活動、控制項或引擎階段；UI12、UI13 加入「圖示、狀態與主題」，新增單元「資料密集介面與綜合專題」。已知限制同 UI-3。依編號順序發布 |
| UI-5 | UI15 | UI 設計島綜合專題：重新設計一個畫面（110 分，進階；能力 `web-code` 與 `visualization`，活動 `challenge-stages`：與各島綜合挑戰共用的五個關卡，列出每一關的目標、說明與用到的課，關卡的文字以純文字顯示、不寫反引號；五個中階頁面；五關各是一個設計練習，頁面已寫進前幾關的參考結果：第一關評估並修正五個問題（`rank`、`grouping`（C）、`scale`（B）、`contrast`（A），強制鍵盤焦點量外框）、第二關 1280 與 360px 的格線（`resize` 後量 `align`（B））、第三關字級尺度、行高、行長與字體堆疊（`style`、`scale`（B），W18b 關鍵字選單）、第四關語意 token 與深色主題（進階，`click` 切到深色後量 `contrast`（A）、`color`（B）、`rank`（C））、第五關滑過、按下、焦點與錯誤（進階，W17 強制狀態，`distinct`（C、A）、`contrast`（A、B））；† 的個案分析練習（CA1）：評估紀錄的分類（13 則：標準、本課規範、設計指引）與「改動 × 原則」的矩陣（12 × 7））；沒有新的能力、活動、控制項或引擎階段；加入「資料密集介面與綜合專題」。UI 設計島 15 堂全部開放 |
| IXD-1a（見 [INTERACTION_DESIGN_ISLAND](INTERACTION_DESIGN_ISLAND.md)） | IXD01–03 | 沿用 `web-code`（設計控制面板 W18 與設計檢查 W15、W16，`click` W1、W5 的觀察、強制狀態 W17）與 `case-analysis`（CA1、CA2）的配對（IXD-0 登錄預備島嶼與 `IXD_SHAPES`，[IXD0_INTERACTION_DESIGN_CAPABILITY](IXD0_INTERACTION_DESIGN_CAPABILITY.md)），沒有新的能力、活動、控制項或引擎階段＋可供性、訊號與回饋（入門面板：替連結與篩選標籤補上訊號，連結不只靠顏色（A，WCAG 1.4.1）、同一種標籤一致與外框 3:1（B）；加入書單先 `click` 再量已加入的按鈕不只靠顏色（B）與文字對比（A），以 W17 強制按下量按下的瞬間（C）；個案分析練習（CA1 分類）：看起來 × 實際的四格、依本課的回饋表選回饋）、心智模型與一致性（入門面板：三個「刪除」外觀相同（B）、和「編輯」看得出不同（C）、結帳的「下一步」比「上一步」突出（C）、連結與按鈕不只差在顏色（B）、文字對比（A）；個案分析練習：內部、外部一致性與心智模型落差的分類，配對想法與行為、決定改系統還是改訊號的矩陣）、原型：低擬真與高擬真（以 `case-analysis` 為主：依本課決策表選擬真度的選擇題、擬真度的決策表（CA2）、畫面順序的排序、熱點表的矩陣（沒有死路、每個畫面都到得了）、原型能驗證與要等正式產品的分類；`web-code` 只放兩個固定頁面，沒有面板）；學習者不改 HTML、不寫 CSS，三堂在 D1 的兩個選項下都成立；新增單元「可供性、心智模型與原型」；互動設計島開放，數位設計群島第二座開放的島。IXD04、IXD05 等 D1（IXD-1b） |
| IXD-1b（見 [INTERACTION_DESIGN_ISLAND](INTERACTION_DESIGN_ISLAND.md)） | IXD04–05 | 負責人 2026-12-08 核准 D1（漸進的 HTML 修改）之後，沿用 IXD-1a 的 `web-code` 與 `case-analysis`（CA1、CA2）配對，加上 IXD-1b 準備建的 W18c（進階模式的 HTML 片段：只改 `index.html`，`style.css` 與 `script.js` 固定，沙箱不變；[IXD2_CURRICULUM_AUDIT](IXD2_CURRICULUM_AUDIT.md)），沒有新的能力、活動、控制項或引擎階段＋錯誤預防與錯誤訊息（入門面板：送出之後有錯的欄位不只靠顏色（A，WCAG 1.4.1）、邊框 3:1（B）、訊息的文字（A，1.4.3）；中階面板：移除之後焦點到「復原」，W17 強制鍵盤焦點量外框至少 2px（B）與 3:1（A，1.4.11）、文字（A），再按「復原」書回來；進階的 HTML 片段：改寫數量的錯誤訊息（說出原因與解法）、以 `aria-describedby` 連到欄位，`aria-invalid` 交給頁面的指令稿；個案分析練習：依本課決策表（能不能挽回 × 做錯的代價）選保護方式的選擇題（CA2）、八則錯誤訊息的分類（CA1））、表單設計（入門面板：1280px 一欄（`rank`，B）、360px 標籤在欄位上方（`align`，B）、欄位寬度（W9）、按標籤焦點移到欄位；中階面板：錯誤訊息貼近欄位（W9 `box` 的 `from`）、必填不只靠顏色（A）、提示文字對比（A，`::placeholder`）；進階的 HTML 片段：電子郵件的 `<label for>`、`type="email"`、`autocomplete="email"`，場次的 `<fieldset>`／`<legend>`，「選填」寫進標籤；個案分析練習：十一個欄位的必填、選填或拿掉（CA1）、依決策表選第一次檢查的時機（CA2））；兩堂都是中級，`modes` 為入門、中階、進階；新增單元「錯誤預防與表單」。之後依編號順序：IXD-2（IXD06–IXD10） |
| IXD-2（見 [INTERACTION_DESIGN_ISLAND](INTERACTION_DESIGN_ISLAND.md)） | IXD06–10 | 沿用 IXD-1b 的 `web-code`（入門、中階面板與進階的 HTML 片段 W18c）與 `case-analysis`（CA1、CA2，IXD10 用 CA7 的表格）配對，沒有新的能力、活動、控制項或引擎階段，五堂的 `IXD_SHAPES` 列沒有改＋載入、空狀態與進度（入門面板：清單的 `aria-busy`、骨架列和書的列同高 72px（`scale`，B）、狀態文字對比（A，WCAG 1.4.3），`wait` 之後書取代骨架；中階面板：先 `input`、`submit` 搜尋，空狀態的標題說出搜尋了什麼、主要的下一步比文字連結醒目（`rank`，C）、文字對比（A），按下之後原地載入；進階的 HTML 片段：進度條的角色 `progressbar` 與名稱、`status` 的狀態訊息（W5，本站簡化的規則），`wait` 之後量進度的值，以鍵盤在「取消匯出」按 Enter；個案分析練習：依本課的決策表選等待時的指示（CA2 選擇題）、八個空畫面歸到四種空狀態（CA1））、導覽模式（入門面板：`click` 之後 `aria-current` 移到目前這一項、目前位置不只靠顏色（A，1.4.1）、文字對比（A）；中階面板：麵包屑目前這一頁不只靠顏色（B）、分隔符號比連結安靜（`rank`，C）但至少 3:1（B），按上一層前往分類頁（`navigated`）；進階的 HTML 片段（360 與 1280px）：「選單」是帶 `aria-expanded` 的原生按鈕（`click` 與 Enter 切換）、`aria-current="page"`、頁尾導覽有自己的名稱；個案分析練習：十個導覽線索歸到「在哪裡、去哪裡、怎麼回去」（CA1）、依本課的決策表選導覽模式（CA2 選擇題））、無障礙原則：POUR 與 WCAG（以 `case-analysis` 為主，同 IXD03：十個走查問題歸到 POUR（CA1）、補完 WCAG 等級的決策表（CA2，空出 R1 與 R6）、依本課的修正順序模型排出六個問題（排序）；入門面板：訂單狀態 `click` 重新整理之後，三種狀態不只靠顏色（A，1.4.1）、對比（A）；進階的 HTML 片段：圖示按鈕「移除」的名稱說出書名、「前往付款」是原生按鈕，按三次 Tab 焦點到它、Enter 有反應）、鍵盤與螢幕閱讀器的使用情境（入門面板：`tab` 的焦點順序（W5，本站簡化的規則）與畫面的順序一致（`rank`，B），以 W17 強制鍵盤焦點量外框至少 2px（B）與 3:1（A，1.4.11）；中階面板：「跳至主要內容」平常在畫面外（`box`）、第一次 Tab 先到它、強制焦點時在畫面內且在最上層（`hit`）、Enter 之後焦點到 `main`；進階的 HTML 片段：購物車的焦點順序、跳轉與原生按鈕「移除」的角色與名稱；個案分析練習：收件資料十個元素的焦點順序（排序）、十筆鍵盤走查紀錄的分類（CA1，五類））、目標尺寸、Fitts 定律與手勢設計（只有入門與中階面板，360px：五顆星至少 24×24（A，WCAG 2.5.8）、44×44 與相隔 8px（B）；向左滑刪除（`pointer` 步驟）之外補上看得見的「刪除」，44×44、與「＋」相隔 8px（B）、名稱說出刪除哪一本、按一下就能完成；個案分析練習：Fitts 定律的 D/W 與由難到易的順序（CA7 的表格，三個欄位）、八個手勢歸到衝突、只能用手勢、有替代（CA1））；五堂都是中級，IXD06、IXD07、IXD09 的 `modes` 為入門、中階、進階，IXD08 為入門、進階，IXD10 為入門、中階；新增單元「載入、空狀態與導覽」（IXD06–IXD07）與「無障礙、鍵盤與觸控」（IXD08–IXD10）。之後依編號順序：IXD-3（IXD11–IXD13） |
| IXD-3（見 [INTERACTION_DESIGN_ISLAND](INTERACTION_DESIGN_ISLAND.md)） | IXD11–13 | 沿用 IXD-2 的 `web-code`（入門、中階面板與進階的 HTML 片段 W18c）與 `case-analysis`（CA1、CA2，IXD12 用 CA7 的表格與 CA8 的長條圖）配對，沒有新的能力、活動、控制項或引擎階段，三堂的 `IXD_SHAPES` 列沒有改＋動效：時間、緩動與減少動態（IXD11，負責人 2026-12-08 核准的 D2：每個會動的頁面預設跟隨系統的 `prefers-reduced-motion`，減少的版本在頁面自己的樣式裡寫在 `@media (prefers-reduced-motion: reduce)` 與 `:root[data-motion="reduce"]` 兩處，預覽最上方是有標籤的原生選單「動態」（跟隨系統（預設）／模擬減少動態）、`#motion-reset`「重設為跟隨系統」與說明模擬不改作業系統設定的 `.motion-note`，模擬只能加上減少；固定頁面：W17 強制書卡「滑過」，`select` 模擬減少動態之後滑過的書卡仍然不同（`distinct`，B）、不再上浮、徽章停止漂浮，`click` 重設移除 `data-motion`；入門面板：`click`「購物車」之後 `aria-expanded`，量抽屜 200–300 毫秒、ease-out，模擬減少動態之後淡入淡出或立即出現；中階面板：`click` 加入之後數字變成 1、清單下方的文字訊息（`role="status"`）顯示、跳動 100–200 毫秒，模擬減少動態之後淡入或不播放、訊息照樣說出書名；個案：八個動效歸到幫助理解、裝飾、可能不適（CA1），依減少動態決策表的選擇題與補完決策表（CA2））；原型測試與迭代（IXD12，進階，以個案為主、兩個固定的結帳原型頁面，沒有 `modes`：觀察的分類（CA1）、迭代紀錄的排序、任務二的成功率與任務時間（CA7 的表格）、兩張長條圖的差距與看起來的倍數（CA8）、週報的七句話資料支不支持（CA1））；介面文案與微文案（IXD13，以個案為主，`modes` 只有進階：刪除書單對話框的固定頁面（W5 的名稱，本站簡化的規則）、改寫「取消訂單」的 W18c 練習（按鈕與對話框的名稱、原生按鈕、`key` Enter 之後的結果）；個案：九個按鈕文字的分類（CA1）、照用語表改寫八處的矩陣、依語氣決策表的選擇題與補完決策表（CA2））；IXD11、IXD13 是中級；新增單元「動效、原型測試與介面文案」（IXD11–IXD13）。之後依編號順序：IXD-4（IXD14） |
| IXD-4（見 [INTERACTION_DESIGN_ISLAND](INTERACTION_DESIGN_ISLAND.md)） | IXD14 | 沿用 IXD-3 的 `web-code`（中階面板與進階的 HTML 片段 W18c）與 `case-analysis`（CA1、CA2）配對，加上 IXD-1b 準備時列在 IXD14 的 `challenge` 模式與 `visualization`（`challenge-stages`，和 UI15 及各島的綜合挑戰共用），沒有新的能力、活動、控制項或引擎階段，IXD14 的 `IXD_SHAPES` 列沒有改＋互動設計島綜合專題：可存取的互動原型（進階，90 分；五個關卡，每一關只引用已發布的 IXD 課）：固定頁面「時段」（`select` 之後 `aria-busy` 與狀態訊息，`wait` 之後空狀態說出原因，按下一步的按鈕三個時段出現，W2 `wait`、W3 的示意 API）與「我的預約」（送出中 `aria-disabled`、再按只送出一次（`request`），409 時訊息說出時段已滿與原本的時段仍然保留）；第一關的矩陣（五個部分 × 四種狀態，CA1）；第二關的中階面板（`submit` 之後 `aria-invalid` 與焦點（W5，本站簡化的規則），有錯與必填的欄位不只靠顏色（A，WCAG 1.4.1）、訊息對比（A，1.4.3）、訊息緊貼欄位（`box`，本課規範））；第三關的 W18c 練習 `ixd14-x-keyboard`（原生單選按鈕、`fieldset` 與 `legend`、`tabindex="-1"` 的標題：兩次 `tab` 的焦點、群組的名稱，W17 強制鍵盤焦點量外框至少 2px（B）與 3:1（A，1.4.11），`key` Enter 之後焦點到新步驟的標題）；第四關依本課的決策表分類九條觀察（CA1，決策表 CA2 的資料）；第五關是本島唯一的挑戰 `ixd14-x-confirm`（D1：獨立完成，學習者修改 `index.html` 與 `style.css`，頁面的 `script.js` 固定；原生按鈕（W5）至少 44px 高（`scale`，B）、`role="status"`、外框 3:1（A），在等待中連按兩次只送出一次（`request`），`wait` 之後焦點移到結果的標題）；課文寫明檢查通過不代表符合 WCAG，列出還沒做的測試；新增單元「綜合專題」（IXD14）。互動設計島 14 堂全部開放 |
| MIS-3a + MIS-3（見 [INFORMATION_SYSTEMS_ISLAND](INFORMATION_SYSTEMS_ISLAND.md)） | MIS06–09 | 課程能力 MIS-3a（`case-analysis` 的引擎階段 CA7 衍生欄與合計、CA9 資料品質規則與 `rules` 練習、CA8 伺服器畫的長條圖與折線圖，登錄活動 `kpi-dashboard`，[MIS0_CASE_ANALYSIS_CAPABILITY](MIS0_CASE_ANALYSIS_CAPABILITY.md) §14）＋資料治理與資料品質（CA9 品質規則與違反的會員、CA7 完整率、CA1 分類與排序）、電子商務與數位平台（`kpi-dashboard`：轉換漏斗的長條圖、CTR、CPA、ROAS、數值軸被截斷的誤導圖）、企業資源規劃 ERP（CA1 排序、矩陣與查表、CA2 決策表、風險分數；同 MIS04 以步驟表發布、沒有 BPMN 圖）、顧客關係管理 CRM（`kpi-dashboard`：RFM 分群、CLV、月流失率的折線圖、CA2 保留方案的決策表）；四堂各 55 分、中級。MIS10 起等 CA10 與資料集 `warehouse`，再來 CA11 |
| OPS-0 + OPS-1（見 [AI_ENGINEERING_ISLAND](AI_ENGINEERING_ISLAND.md)） | OPS01–04 | 不需要機器學習與深度學習島的四堂，全部沿用已經存在的能力（[OPS0_AI_ENGINEERING_CAPABILITY](OPS0_AI_ENGINEERING_CAPABILITY.md)），沒有新的能力、活動、控制項或引擎階段：OPS01 `network-protocol`（`network-sequence`）、OPS02 與 OPS03 只用標準函式庫的 `python-code`（CI 執行每段程式並比對輸出，兩種雜湊種子輸出相同）、OPS04 `terminal`（`terminal-sim`，Docker 島的 `runtime` 設定檔，E20–E24）；逐課的 `OPS_SHAPES` 與 `opsFromBlueprint`，沒有列出的課一律拒絕。模型與供應商都是決定性的教學替身，標示為教學模擬，不需要 API Key。OPS05 起等深度學習島（DL08） |
| OPS-2（見 [AI_ENGINEERING_ISLAND](AI_ENGINEERING_ISLAND.md)） | OPS05 | 只用標準函式庫的 `python-code`，沒有新的能力、活動、控制項或引擎階段。檔案、校驗碼與推論都在程式裡真的做一遍；不是真的做的部分（裝好的套件版本）在課文與程式註解標示為模擬值，沒有執行的套件（`safetensors`、PyTorch）寫明沒有執行 |
| CLD-0 + CLD-1（見 [CLOUD_INFRASTRUCTURE_ISLAND](CLOUD_INFRASTRUCTURE_ISLAND.md)） | CLD01–02 | 雲端基礎設施島（`cloud-infrastructure`，系統與雲端工程群島的第六座，前綴 CLD）的逐課對應 `CLD_SHAPES` 與 `cloudFromBlueprint`（[CLD0_CLOUD_CAPABILITY](CLD0_CLOUD_CAPABILITY.md)：十五堂都有列，用到還沒建的引擎階段 E41–E43 與 RTO 的課一律拒絕）＋雲端運算概論與服務模型（CLD01）、區域、可用區與帳號結構（CLD02），兩堂都是 `case-analysis`，只用已經建好的 CA1、CA2、CA7，沒有新的能力、活動、控制項或引擎階段；情境是虛構的「燈塔書房」與雲端業者「白鷺雲」 |
| MD2 + SA-2b | SA07 | 課程能力 MD2（`model-diagram` 的流程核心：可達、回頭的邊、支配點與後支配點、閘道成對、`path`／`no-path`；BPMN 的事件、工作、互斥與平行閘道、池、泳道、順序流與訊息流；DFD 的環境圖、分層、編號、平衡與 `refines`；練習的固定圖；分層排版，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §19）＋流程建模：DFD 與 BPMN（範例用校園圖書館、練習用校園書店：環境圖、以固定的環境圖為上一層的第 1 層 DFD、含泳道與互斥分歧的 BPMN 圖）；依產品負責人的決定 SA0 §14.1a 沒有畫布或拖曳，課文與規則訊息區分 BPMN、DFD 的規定與本課的規則。SA08 起等 MD3–MD4 |
| DSY-1（見 [DESIGN_SYSTEMS_ISLAND](DESIGN_SYSTEMS_ISLAND.md)） | DSY01–03 | 沿用 `web-code`（設計控制面板 W18 與設計檢查 W15、W16，`click` W1，W18d 的 token 控制項與選擇器範圍的 token；W18d 沒有階段 id）與 `case-analysis`（CA1、CA2）的配對，沒有新的能力、活動或引擎階段 id。schema 加上島嶼 `design-systems`（前綴 DSY，在 `interaction-design` 之後），lessons.ts 加上逐課的 `DSY_SHAPES`（DSY01–DSY10）與 `dsyFromBlueprint`；DSY11 要等 MD2 的 `process-model`，DSY12 在 DSY11 之後。＋什麼是設計系統（個案分析為主，兩個固定頁面）、Design Tokens（入門面板：色彩、間距、字體 token）、Token 分層（入門與中級面板，別名以頁面示範按鈕改 token 後的行為檢查）；依 DSY-0 的逐課稽核，比照 IXD-1a 的配對 |
| DSY-2（見 [DESIGN_SYSTEMS_ISLAND](DESIGN_SYSTEMS_ISLAND.md)） | DSY04–06 | 同 DSY-1 的配對（W18 面板、W15、W16 設計檢查，DSY04 的 W18d 選擇器範圍 token 與 `click` W1，DSY05 的 W17 強制狀態；`case-analysis` 的 CA1、CA2、CA7），沒有新的能力、活動或引擎階段。`DSY_SHAPES` 的 DSY05 由 CA3 改為 CA7、DSY06 加上 W15；單元「元件：結構、狀態與 API」由 DSY05 開始。 |
| DSY-3（見 [DESIGN_SYSTEMS_ISLAND](DESIGN_SYSTEMS_ISLAND.md)） | DSY07–10 | 沿用 DSY-1 的配對，沒有新的能力、活動或引擎階段，`DSY_SHAPES` 的四列不變。＋把無障礙內建到元件（入門與中級面板、W17 強制鍵盤焦點、W18d 的深色表面覆寫，以及進階的 HTML 片段 W18c）、設計系統文件（個案分析為主，兩個固定頁面）、版本與變更紀錄（只有個案分析 CA1、CA2）、Token 輸出管線（兩個 HTML 片段：token 來源是畫面上 `<pre>` 裡的 JSON，固定的指令稿輸出兩個平台）。單元「元件：結構、狀態與 API」改名為「元件：結構、API 與無障礙」並加入 DSY07；新單元「文件、版本與輸出管線」是 DSY08–DSY10。DSY06 的規格表有一格改成和 DSY05 一致。DSY11、DSY12 是 DSY-4 |
| ML-1（見 [MACHINE_LEARNING_ISLAND](MACHINE_LEARNING_ISLAND.md)） | ML01–04 | 機器學習島（`machine-learning`，前綴 ML，在 `ai-foundations` 之後）的第一批：沿用 `ml-explorer`（ENG-ML1a，階段 ME0）與 `python-code` 的 `science` 環境（PY1），沒有新的能力、活動或引擎階段。逐課的 `ML_SHAPES` 與 `mlFromBlueprint`；ML01 只有互動實驗，ML02–ML04 另附 CI 實際執行的 Python。＋機器學習工作流程（監督、非監督與強化學習、規則或機器學習、切分與基準）、NumPy 與 pandas、探索式資料分析、前處理與資料切分（補值、縮放、編碼、洩漏、Pipeline）。 |
| DSY-4（見 [DESIGN_SYSTEMS_ISLAND](DESIGN_SYSTEMS_ISLAND.md)） | DSY11–12 | 沒有新的能力、活動或引擎階段。`DSY_SHAPES` 加上最後兩列，`dsyFromBlueprint` 認得的階段加上 `model-diagram` 的 MD1、MD2（只有本島；UI 與 IXD 的不變）。＋治理與貢獻流程（`process-model`：兩張 BPMN 範例、一個以需求檢查的建圖練習，以及個案分析 CA1、CA2、CA7、CA8，配對同 SA06）、綜合專題：一個迷你設計系統（`challenge-stages`：token 面板、HTML 片段 W18c、挑戰模式、個案分析三題；配對同 IXD14）。新單元「治理與綜合專題」；設計系統島完成 12／12 |
| UX-1（見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)） | UX01–04 | UX 研究島（`ux-research`，前綴 UX，在 `ui-design` 與 `interaction-design` 之間）的第一批：沿用 `case-analysis`（CA1、CA2）與 `model-diagram`（UX02 的 BPMN，活動仍是 `case-analysis`，同 MIS04），沒有新的能力、活動或引擎階段。逐課的 `UX_SHAPES` 與 `uxFromBlueprint`。四堂共用虛構的「港灣運動中心」。研究倫理與資料保護只教原則，附來源、範圍、檢視日期與免責聲明 |
| SA-2c | SA08–09 | 沿用 `model-diagram` 已建的 MD3（類別圖）與 MD4（循序圖，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §21–§23），沒有新的能力、活動或引擎階段。＋UML 類別圖（第一堂 `model-diagram` 與 `program-code` 同課的 †：類別骨架以四種語言執行；範例用校園圖書館、練習用選課系統的領域模型、成員歸屬與設計類別圖）、UML 循序圖（從使用案例推導、依情境展開 alt／opt／loop、與類別圖互相對照；練習是續借、借書與預約圖書）。課文與規則訊息區分 UML 的規定與本課的規則。SA10 起等 MD5 |
| ML-2（見 [MACHINE_LEARNING_ISLAND](MACHINE_LEARNING_ISLAND.md)） | ML05–07 | 沿用 `ml-explorer` 的 `regression-explorer`（ENG-ML2a，階段 ME1，[ML2A_REGRESSION_EXPLORER](ML2A_REGRESSION_EXPLORER.md)）與 `python-code` 的 `science` 環境，沒有新的能力、活動或引擎階段；`ML_SHAPES` 加三列，ML06 沒有 Python。＋線性迴歸（最小平方、梯度下降、多元迴歸的係數、MSE、RMSE 與 R²、三個陷阱）、過擬合與欠擬合（多項式 1–12 次、偏差與變異、學習曲線、用驗證集選次數）、正則化（L2 與 L1、係數縮小與歸零、標準化、選 α、Elastic Net）。新單元「迴歸：用一條線預測數字」。 |
| SA-3a | SA10–11 | 沿用 `model-diagram` 已建的 MD5（活動圖與狀態圖）與 MD3（類別圖），兩堂都和 `program-code` 同課（†，[SA0_MODEL_DIAGRAM_CAPABILITY](SA0_MODEL_DIAGRAM_CAPABILITY.md) §25），沒有新的能力、活動或引擎階段。＋UML 活動圖與狀態圖（逐一送出事件、狀態表、走不到與沒有人處理的情況；狀態機寫成 `switch` 與狀態表；範例用校園圖書館，練習用花店訂單、請假單與電影票）、物件導向設計原則（內聚與耦合、職責分配、SOLID、重構與取捨；練習用學生餐廳）。課文與規則訊息區分 UML 的規定與本課的規則。SA12 起等 MD6 |
| UX-2（見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)） | UX05–09 | 沒有新的能力、活動或引擎階段。`UX_SHAPES` 加上五列，都只有 `case-analysis`（CA1、CA2；UX05、UX09 另用 CA7 算出的欄與 CA8 圖表）。＋問卷與描述統計（不教統計推論）、情境訪查、親和圖與洞察、人物誌與 JTBD、旅程地圖（表格與折線圖，讀者不自己畫）。新單元「研究整理與呈現」 |
| ML-3（見 [MACHINE_LEARNING_ISLAND](MACHINE_LEARNING_ISLAND.md)） | ML08–10 | 沿用 `ml-explorer` 的 `classification-explorer`（ENG-ML3a，階段 ME2，[ML3A_CLASSIFICATION_EXPLORER](ML3A_CLASSIFICATION_EXPLORER.md)）與 `python-code` 的 `science` 環境，沒有新的能力、活動或引擎階段；`ML_SHAPES` 加三列（ML10 的藍圖活動 probability-explorer 用單純貝氏探索器）。＋k-NN（兩種距離、k 值、決策邊界、縮放、惰性學習、維度詛咒）、邏輯迴歸（sigmoid、對數勝算、交叉熵、C、決策門檻、softmax）、單純貝氏（先驗與後驗、條件獨立、詞袋、拉普拉斯平滑、對數）。新單元「分類：把資料分到對的類別」。 |
| ML-4（見 [MACHINE_LEARNING_ISLAND](MACHINE_LEARNING_ISLAND.md)） | ML11–13 | 沿用 `ml-explorer` 的 `decision-tree-explorer`（ENG-ML4a，階段 ME3 的樹，[ML4A_TREE_EXPLORER](ML4A_TREE_EXPLORER.md)）與 `python-code` 的 `science` 環境，沒有新的能力、活動或引擎階段；`ML_SHAPES` 加三列，ML11 沒有 Python。＋決策樹（Gini、熵與資訊增益、節點分裂、深度與剪枝、寫成規則）、隨機森林（bootstrap、投票、特徵抽樣、袋外分數）、梯度提升（殘差擬合、學習率與輪數、提早停止、HistGradientBoosting）。新單元「樹與集成：一棵樹到一整片森林」。 |
| UX-3（見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)） | UX10–12 | 沒有新的能力或活動；UX10 是第一堂用 `model-diagram` 的 MD7（網站地圖）的課。`UX_SHAPES` 加上三列：UX10（CA1、CA2、MD1、MD7）、UX11（CA1、CA2、CA7、CA8）、UX12（CA1、CA2、MD1、MD2）。＋資訊架構與網站地圖、卡片分類與樹狀測試（只教比率）、User Flow（UX02 的 BPMN 子集，不教新的符號）。新單元「資訊架構與流程」 |
| UX-4（見 [UX_RESEARCH_ISLAND](UX_RESEARCH_ISLAND.md)） | UX13–15 | 沒有新的能力、活動或引擎階段。`UX_SHAPES` 加上三列：UX13（CA1、W1、W16、W18）、UX14（CA1、CA2、CA7）、UX15（`challenge-stages`；CA1、CA7、MD1、MD2、MD7）。＋線框與標註（灰階的固定頁面與一個初階面板）、可用性測試與嚴重度（教學模型）、一個功能的研究報告。新單元「線框與可用性測試」與「綜合專題」。UX 研究島完成 |
| DL-1（見 [DEEP_LEARNING_ISLAND](DEEP_LEARNING_ISLAND.md)） | DL01–03 | 深度學習島（`deep-learning`，前綴 DL，在 `machine-learning` 之後）的第一批：沿用 `ml-explorer`，多了活動 `nn-forward`（網路、激活函數與損失）與 `gradient-descent`（損失曲面與批次），引擎階段 ENG-DL1（[DL1A_NETWORK_SURFACE_ENGINE](DL1A_NETWORK_SURFACE_ENGINE.md)）。逐課的 `DL_SHAPES` 與 `dlFromBlueprint`。三堂都沒有 Python。頁面不訓練網路：權重由課程給定或由學習者調；DL03 的下降由瀏覽器當場算 |
| DL-2（見 [DEEP_LEARNING_ISLAND](DEEP_LEARNING_ISLAND.md)） | DL04–07 | 沿用 `ml-explorer`，多了活動 `backprop-graph`（計算圖、網路的反向傳播）與 `training-curves`（在頁面上訓練小網路、比較初始化、各層梯度、裁剪），引擎階段 ENG-DL2（[DL2A_GRAPH_TRAINING_ENGINE](DL2A_GRAPH_TRAINING_ENGINE.md)）。`DL_SHAPES` 加上四列；只有 DL06 有 Python，只用 NumPy，在現有的科學環境執行。網路真的在瀏覽器裡訓練，固定種子，沒有存好的結果 |
| DL-3（見 [DEEP_LEARNING_ISLAND](DEEP_LEARNING_ISLAND.md)） | DL08 | 沿用 `ml-explorer` 的 `backprop-graph`，加上 `python-code`。`pythonEnvironment: 'deep'`（PyTorch 與 NumPy）只有 `python-environments.ts` 的 `lessons` 列出的課能用，驗證規則會擋下其他課。程式只在 CPU 執行，不能提到 `cuda` 或 `mps`，用到亂數要先設種子；GPU 只在課文說明，並寫明沒有執行過。安裝指令分兩行：PyTorch 來自官方 CPU 索引，NumPy 來自 PyPI |
| GEN-2（見 [GENERATIVE_AI_ISLAND](GENERATIVE_AI_ISLAND.md)） | GEN03–05 | 沿用 `ml-explorer`，多了活動 `latent-space`（自編碼器與 VAE）與 `diffusion-steps`（擴散），GAN 用既有的 `training-curves`；引擎階段 ENG-GEN2（[GEN2_GENERATIVE_ENGINES](GEN2_GENERATIVE_ENGINES.md)）。`GEN_SHAPES`／`genFromBlueprint`；三課都沒有 Python。自編碼器與 GAN 在瀏覽器裡當場訓練；擴散不訓練網路，直接算出最好的猜測，課文與畫面都說明這是示意模型 |
| GEN-3（見 [GENERATIVE_AI_ISLAND](GENERATIVE_AI_ISLAND.md)） | GEN06–08 | 沒有新的能力或活動。GEN06、GEN07 沿用 `diffusion-steps`：引擎階段 ENG-GEN3（[GEN2_GENERATIVE_ENGINES](GEN2_GENERATIVE_ENGINES.md) §6）多了 `warp`（可逆轉換與密度）與 `flow`（flow matching、rectified flow）兩種探索器，`diffusion` 探索器多了 `seeds` 檢視；`GEN_SHAPES` 加上兩列。GEN08 用 `llmFromBlueprint`（`embedding-space`），嵌入空間多了圖片與文字兩種媒介的標示（`media`）；它是生成式 AI 島第一課用 `science` 環境（NumPy、pandas）的 Python |
| GEN-4（見 [GENERATIVE_AI_ISLAND](GENERATIVE_AI_ISLAND.md)） | GEN09–12 | 沿用 `ml-explorer`，多了活動 `multimodal-pipeline`（GEN09、GEN11）；GEN10、GEN12 用既有的 `diffusion-steps`。引擎階段 ENG-GEN4（[GEN2_GENERATIVE_ENGINES](GEN2_GENERATIVE_ENGINES.md) §7）多了五種探索器：`guide`（引導強度與負面提示）、`edit`（加噪強度與遮罩）、`stages`（管線每一站的大小與次數）、`attention`（交叉注意力）與 `control`（多個條件的權重）。`GEN_SHAPES` 加上四列。四課都沒有 Python，也不訓練網路；課文與畫面說明這是示意模型，沒有放生成的圖 |
| 之後 | 依 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 自動選擇 | 先修已滿足、能力已備妥、解鎖其他島最多的島優先；缺少的共用能力先做最小可用版本 |

進度記錄在 [COURSE_PRODUCTION_PROGRESS](COURSE_PRODUCTION_PROGRESS.md)。
