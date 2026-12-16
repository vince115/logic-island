# CLD-0：雲端基礎設施島的課程能力對應

> 2026-12-09。目標：讓雲端基礎設施島（`cloud-infrastructure`，前綴 CLD，15 堂）可以分批撰寫、驗證、發布。
>
> - 本階段把島嶼登錄在 `network-servers` 與 `devops-cicd` 之間（系統與雲端工程群島的順序），並建立逐課的對應（`CLD_SHAPES`、`cloudFromBlueprint`）。
> - 第一批 CLD-1 同時發布 CLD01–CLD02，兩堂只用已經存在的 `case-analysis`。
> - CLD-3a 發布 CLD06（個案分析 CA1、CA2、CA7、CA8）與 CLD07（DB19 的系統模擬加上防火牆任務），不需要新引擎；CLD08 的命名當時還沒有決定（§5），所以 CLD-3 拆成 CLD-3a 與 CLD-3b。
> - CLD-3b 發布 CLD08（個案分析 CA1、CA2），依 §5 的決定寫真實的服務名稱，不需要新引擎；同一個 PR 附上 E42 的規格草案 [CLD0_E42_TERRAFORM](CLD0_E42_TERRAFORM.md)，等審閱，還沒有實作。
> - 第二批 CLD-2 建好 E41 `cloud`（[CLD0_E41_CLOUD](CLD0_E41_CLOUD.md)，`CLOUD_STAGES_BUILT = ['E41']`），同時發布 CLD03（終端機）、CLD04（封包旅程）與 CLD05（個案分析）。
> - 其餘需要新引擎階段的課，由 `CLOUD_STAGES_BUILT` 擋住，直到階段建好。
> - 進度由 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md) 計算；課程內容見 [CLOUD_INFRASTRUCTURE_ISLAND](CLOUD_INFRASTRUCTURE_ISLAND.md)。

## 1. 範圍與先修

- 島外先修只有 LNX12（SSH）與 SRV01（位址、名稱與請求），兩堂都已發布。
- 本島不需要機器學習島或深度學習島。
- 藍圖的活動名稱 case-study-board、decision-simulation、cost-calculator、pipeline-diagram 沒有登錄為活動。這些名稱留在藍圖裡，逐課對應到已經存在的活動，做法與 CICD、KUB、OPS 相同。
- 藍圖的 deployment-simulator 對應到 devops-explorer 的 D2，但 D2 是發布策略的模擬（recreate、rolling、blue-green、canary），教不了虛擬機或 Terraform。因此 CLD03、CLD10、CLD11 不用 D2，改用新的終端機階段。

## 2. 逐課對應（`src/content/curriculum/lessons.ts` 的 `CLD_SHAPES`）

| 課 | 藍圖活動 | 能力／活動 | 用到的階段 | 狀態 |
|---|---|---|---|---|
| CLD01 雲端運算概論與服務模型 | case-study-board | `case-analysis`／`case-analysis` | CA1（服務模型分類、共同責任矩陣）、CA7（按用量與固定成本的衍生欄與損益平衡） | CLD-1 |
| CLD02 區域、可用區與帳號結構 | architecture-diagram | `case-analysis`／`case-analysis` | CA1（帳號 × 環境的隔離矩陣）、CA2（區域選擇的決策表）、CA7 | CLD-1 |
| CLD03 雲端虛擬機 | deployment-simulator | `terminal`／`terminal-sim` | E7 ssh、E8 腳本、**E41 cloud** | CLD-2 |
| CLD04 VPC 與雲端網路 | architecture-diagram | `network-protocol`／`packet-journey` | subnet（CIDR）、table（路由表、NAT）、firewall（安全群組：預設拒絕與 established） | CLD-2 |
| CLD05 IAM 身分與權限 | decision-simulation | `case-analysis` | CA1（角色 × 動作的最小權限矩陣）、CA2（明確拒絕 > 允許 > 預設拒絕，MFA 條件）、CA9（金鑰輪替） | CLD-2；學員不寫 JSON 政策，課文以表格與行內程式碼說明 |
| CLD06 物件儲存 | cost-calculator | `case-analysis` | CA1（物件儲存或檔案系統的分類）、CA7（儲存類別 × 容量 × 價格、生命週期）、CA8（圖）、CA2（封鎖公開存取 × 政策 → 是否公開） | CLD-3a |
| CLD07 託管資料庫 | architecture-diagram | `architecture-diagram` + `network-protocol`／`architecture-diagram` | DB19 的 `content.ops`（備份還原、讀取複本），network 的 firewall 任務（私有連線） | CLD-3a（保留期與 RTO 只在課文與測驗） |
| CLD08 AWS 與 GCP 服務對照 | case-study-board | `case-analysis` | CA1（服務 → 類別）、CA2（需求 → 服務類型） | CLD-3b（真實的服務名稱，規則見 §5，來源見 §7） |
| CLD09 基礎設施即程式碼 | pipeline-diagram | `terminal`／`terminal-sim` | E41、**E42**（第二次 plan 沒有變更＝冪等；以 CLI 改過的資源出現在 plan＝漂移） | **CLD-4 已發布** |
| CLD10 Terraform 入門 | deployment-simulator | `terminal`／`terminal-sim` | E41、**E42 terraform** | **CLD-4 已發布** |
| CLD11 Terraform State 與模組 | deployment-simulator | `terminal`／`terminal-sim` | E42、**E43 tf-state** | **CLD-5 已發布** |
| CLD12 雲端安全基礎 | case-study-board | `case-analysis` | CA9（資源清單的安全基準規則）、CA1（嚴重度與加密的分類、稽核日誌的查詢、處理順序）、CA2（嚴重度的決策表，給學習者查） | **CLD-5 已發布** |
| CLD13 雲端成本管理 | cost-calculator | `case-analysis`／`kpi-dashboard` | CA7（數量 × 用量 × 單價、依標籤加總、預留與隨需的比較、預測月底）、CA8、CA9（標籤規則）、CA1（計價模型、閒置與過大的分類） | **CLD-5 已發布** |
| CLD14 備份與災難復原 | decision-simulation | `architecture-diagram` | `content.ops`：restore 加上前後的步驟（RPO 與 RTO）、failover（非同步跨區複本會掉資料）、`plans` 與 `choose-plan`（選方案） | **CLD-6 已發布** |
| CLD15 綜合專題 | challenge-stages | `terminal` + `architecture-diagram` + `visualization`／`challenge-stages` | E41–E44；第六關的後半用 CLD14 的 `plans` 與 `choose-plan`（RTO） | **CLD-6 已發布**，島嶼 15／15 |

`validateCurriculum` 的配對規則限制了這些選擇：

- `case-analysis` 只能與 `model-diagram`、`visualization`、`web-code` 搭配，所以 CLD02、CLD05 不能同時用終端機或網路場景。
- `devops-explorer` 只能與 `terminal`、`visualization` 搭配。
- 程式課（`program-code`、`python-code`）不能與其他能力搭配。

## 3. 新的引擎階段（最小集合）

四個終端機設定檔，接在 `autoscaling`（E40）之後；另外擴充一個既有的模擬，不算新階段。

| 階段 | 內容 | 給哪幾課 |
|---|---|---|
| E41 `cloud` | 虛構供應商「白鷺雲」的 CLI，操作模擬的帳號狀態：映像、機型（虛構價格）、金鑰對（沿用 E7）、`--user-data` 在第一次開機時由 E8 的腳本引擎執行；執行、停止、啟動、終止的生命週期，包括停止後公有 IP 改變、終止後根磁碟被刪除；新的虛擬機成為可以 ssh 進去的 E7 遠端機器 | CLD03、CLD09、CLD10、CLD15 |
| E42 `terraform` | HCL 子集（provider、resource、variable、output、參照與 `depends_on`），`init`、`validate`、`plan`、`apply`、`destroy` 作用在 E41 的帳號上並寫出本機 state；原地更新與重建、相依順序 | CLD09、CLD10、CLD11、CLD15 |
| E43 `tf-state` | 放在虛構 `*.example` 主機的遠端 state 與鎖定、本機模組、各環境的目錄、`import`、`state list／mv／rm` | CLD11、CLD15 |
| E44 `tf-network` | 同一個 provider 的六種資源：網路、子網路、安全群組、連入規則、負載平衡器、託管資料庫；練習檢查 `cloud-reach`（誰連得到誰）；`egret sg list` 與 `egret db list` | CLD15 |
| RTO | DB19 的還原模擬加上選填的 `steps`（還原之前與之後的步驟），算出從故障到恢復服務的時間；`RecoveryOption` 與 `cheapestPlans`：把故障放在每一分鐘，取最壞的資料遺失，再選出符合 RPO、RTO 與故障種類的最便宜方案。沒有方案達標時答案是「沒有」，月費相同時兩個都對。沒有模擬：不同故障有不同的 RPO、人力與演練的費用、同時採用兩個方案（課文寫明） | CLD14 |

- 每個階段有自己的 `tests/terminal-e4x.test.ts` 與說明文件，沿用 CICD、KUB 的慣例。
- 所有已發布的終端機課在每個階段之後都要逐位元組重播相同。
- Terraform 是真實工具的名稱，比照 docker、kubectl 的先例使用；provider 與 registry 都是虛構的。

## 4. 批次

| 批次 | 內容 |
|---|---|
| CLD-0 + CLD-1 | 登錄島嶼、`CLD_SHAPES`、本文件；發布 CLD01–CLD02（不需要新引擎） |
| CLD-2 | 建 E41（[CLD0_E41_CLOUD](CLD0_E41_CLOUD.md)）；發布 CLD03–CLD05 |
| CLD-3a、CLD-3b | CLD-3a 發布 CLD06–CLD07；CLD-3b 發布 CLD08（§5 的決定）；都不需要新引擎 |
| CLD-4 | 建 E42（[CLD0_E42_TERRAFORM](CLD0_E42_TERRAFORM.md)，自己一個 PR）；發布 CLD09–CLD10 |
| CLD-5 | 建 E43（[CLD0_E43_STATE](CLD0_E43_STATE.md)，分成 E43a、E43b 兩個 PR，都已完成）；發布 CLD11–CLD13 |
| CLD-6 | RTO（已完成）並發布 CLD14；建 E44 `tf-network`（[CLD0_E44_NETWORK](CLD0_E44_NETWORK.md)，自己一個 PR，已完成），再發布 CLD15（已完成，島嶼 15 堂全部發布） |

批次編號在合併時取下一個空號。批次 80（DSY-1）與 81（MIS-4b）已由其他工作線預定。

## 5. CLD08 的命名（2026-12-14 決定）

CLD08「AWS 與 GCP 服務對照」的標題和「課程資料只用虛構名稱、商業供應商不模擬也不標價」的規則衝突。專案協調者依使用者 2026-12-12 的授權範圍決定採第一個做法；這不是使用者逐字指定的，使用者有不同意見時再改。

- 標題、課號與 slug 不變，課綱不變。
- **只有 CLD08** 寫真實的供應商與服務名稱，而且只寫服務的類別、名稱與範圍（例如子網路屬於一個可用區或一個區域）。不寫價格、版本、規格、限額，也不比較哪一家比較好。
- 課文註明查證日期，並說明名稱可能改變、以官方文件為準。每一個名稱都逐一查過官方文件（§7）。
- 沒有採用的做法：改名為「跨雲服務對照」，用兩家虛構的供應商教。
- 本島其他的課仍只用虛構的「白鷺雲」。`tests/cloud-capability.test.ts` 檢查這兩條規則：CLD08 沒有價格與規格，其他的課沒有真實供應商的名稱。

## 6. 數字欄位的單位（CLD-1 整合時的檢查）

`case-analysis` 的數字欄位由 `CASE_UNIT`（`src/lib/case/check.ts`）決定學習者可以在數字後面加哪些單位：元、萬元、%、個月、年、月、週、天、小時、分鐘、次、個、件、項、筆、條、種、倍、分、位、家、單、杯、箱。其他單位（`次/秒`、`ms`、`rps`、`Mbps`、`GB`、`IOPS`，以及「機器小時」這種前面多了字的寫法）都會被判為「要填一個數字」。

- **本島的寫法**：數字欄位的 `query` 只在單位屬於 `CASE_UNIT` 時才寫 `unit`（參考解答會帶著它顯示，學習者也可以照著打）；其他單位寫在欄位名稱的括號裡、不寫 `unit`，題目敘述明說「只填數字」。CLD-1 整合時 CLD02 的 `次/秒` 與 `ms` 就是照這個方式改的（瀏覽器測試照參考解答打入「500 次/秒」被拒絕）。
- **回歸測試**：`tests/cloud-capability.test.ts` 對本島每個數字欄位檢查：只填數字通過、錯的數字是 `value.wrong`、加上 `次/秒`、`ms`、`rps`、`Mbps`、`GB`、`IOPS`、`機器小時` 是 `value.format`；每個 `unit` 都必須屬於 `CASE_UNIT`。
- **其餘課程的盤點**：CLD05（政策的分類與決策表）、CLD08（服務對照的分類）、CLD12（錯誤設定的分類，計數用「個」「項」）幾乎沒有數字欄位；CLD06 的儲存費用以元計（`CASE_UNIT` 有），容量（GB、TB）只出現在欄位名稱；CLD13 的成本、比例與閒置資源數是元、%、個（都有），延遲或 IOPS 若出現在表格只作為條件欄；CLD14 的 RPO、RTO 以分鐘、小時計（都有）；CLD04 是 `network-protocol` 練習，CLD03、CLD09–CLD11 是終端機練習，都不經過 `CASE_UNIT`。
- **結論**：目前核准的課程不需要擴充 `CASE_UNIT`，不為 CLD02 單獨修改引擎。若之後的課真的要學習者打出 GB、Mbps、ms 之類的單位，另開一個工作項目提出向後相容的引擎改動（例如逐欄指定可接受的單位），不放在課程批次裡。

## 7. CLD08 的服務名稱與來源（2026-12-15 查證）

只採用官方文件。下表每一頁都在 2026-12-15 重新讀過（第一次查是 2026-12-14）。Google 的對照頁用的詞是 similar or comparable（相近或可比），不是相等，課文也照這個意思寫。

| 內容 | 來源 |
|---|---|
| 兩家服務的類別對照 | [AWS, Azure, and Google Cloud service comparison](https://docs.cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison)（頁面標示最後更新 2026-12-08） |
| AWS 的 VPC 涵蓋一個區域的所有可用區 | [VPC basics](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-subnet-basics.html) |
| AWS 的子網路只在一個可用區 | [Subnets for your VPC](https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html) |
| Google Cloud 的 VPC 網路是全球的、子網路屬於一個區域 | [VPC networks](https://docs.cloud.google.com/vpc/docs/vpc) |
| AWS Fargate 和 Amazon ECS 一起用，不必管理伺服器 | [AWS Fargate for Amazon ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html) |
| AWS Fargate 也可以和 Amazon EKS 一起用 | [AWS Fargate for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/fargate.html) |
| AWS App Runner 不再接受新客戶，建議改用 Amazon ECS Express Mode | [What is AWS App Runner?](https://docs.aws.amazon.com/apprunner/latest/dg/what-is-apprunner.html) |
| Cloud Functions 改名為 Cloud Run functions | [Cloud Run functions release notes](https://docs.cloud.google.com/functions/docs/release-notes) |
| AWS 帳號是放資源的容器 | [What is an AWS account?](https://docs.aws.amazon.com/accounts/latest/reference/accounts-welcome.html) |
| 多個 AWS 帳號用 AWS Organizations 一起管理 | [What is AWS Organizations?](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) |
| Google Cloud 的資源建在專案裡，上面是資料夾與組織 | [Resource hierarchy](https://docs.cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy) |
| Amazon RDS 的資料庫引擎 | [What is Amazon RDS?](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html) |
| Cloud SQL 的資料庫引擎 | [Cloud SQL overview](https://docs.cloud.google.com/sql/docs/introduction) |
| Google 建議使用 Hyperdisk；最新的機型不支援 Persistent Disk | [Choose a disk type](https://docs.cloud.google.com/compute/docs/disks) |
| DynamoDB 支援鍵值與文件兩種資料模型 | [What is Amazon DynamoDB?](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html) |

- 一對多的情況照對照頁寫。寫出數目之前，要把整張表查完，不能只看一列：
  - Amazon DynamoDB 出現在 Firestore（Native 與 Datastore 兩種模式各一列）、Bigtable 與 Spanner，所以課文寫「好幾個服務，例如 Firestore 與 Bigtable」，不寫數目。
  - Cloud Run 那一列有三個：AWS App Runner、AWS Fargate、AWS Lambda。AWS App Runner 已經不再接受新客戶，課文有說明；官方頁面沒有寫從哪一天開始，課文也不寫日期。
  - Amazon CloudFront 有兩列：Cloud CDN 與 Media CDN。
  - 對照頁只把 Hyperdisk 列在 Amazon EBS 旁邊，沒有列 Persistent Disk。課文把兩者放在同一類，依據是 Compute Engine 的磁碟文件：兩者都是 Google Cloud 的區塊儲存。
- Amazon RDS 與 Cloud SQL 共同支援的引擎只寫 MySQL、PostgreSQL 與 SQL Server。Cloud SQL 的文件只列這三種，沒有明寫「只有」。
- 2026-12-15 審查 #235 時改了兩處：補上 AWS App Runner 不再接受新客戶；DynamoDB 的對應不再寫成「兩個服務」。查證日期改為 2026-12-15（課文兩處、測試與本節一致）。
- 名稱改變時，先改 `content/CLD08.ts`，再更新這張表與課文裡的查證日期。
