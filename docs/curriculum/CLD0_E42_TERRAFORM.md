# CLD-4 引擎階段 E42：`terraform` profile（規格已審，尚未實作）

> 2026-12-14。給 CLD09、CLD10（之後 CLD11、CLD15）的終端機階段，在 E41（[CLD0_E41_CLOUD](CLD0_E41_CLOUD.md)）之上加上 `terraform` 指令。它讀課程裡的 `.tf` 檔，對同一個白鷺雲帳號建立、修改、刪除資源，並寫出本機 state。規格由 coordinator 在 2026-12-15 審查通過（§8）；實作時把輸出格式逐一對照官方文件。

## 1. 要教得出來的事

| 課 | 學習者親手看到 |
|---|---|
| CLD09 基礎設施即程式碼 | 第二次 `plan` 是 `No changes`（冪等）；有人用 `egret` 改了機型，`plan` 指出差異（組態漂移）；刪光之後 `apply` 建回同樣的環境（可重建）；`.tf` 進 Git，用 `git diff` 審查 |
| CLD10 Terraform 入門 | 寫 provider、resource、variable、output；讀懂 plan 的新增、原地修改、重建、刪除；以 `-var-file` 區分環境；相依順序；`destroy` |

不在 E42：遠端 state、鎖定、模組、`import`、`state` 子指令（E43）。

## 2. 指令

| 指令 | 作用 |
|---|---|
| `terraform init` | 讀 `required_providers`，建立 `.terraform/` 與 `.terraform.lock.hcl`；沒有先執行時，其他指令報錯 |
| `terraform fmt [-check]`、`validate` | 排版；檢查語法、未宣告的參照、未知的參數、缺少的必填參數、循環相依 |
| `terraform plan [-out=檔案] [-destroy] [-detailed-exitcode]` | 先讀帳號的現況，再和設定比較；`-detailed-exitcode`：0 沒有變更、1 錯誤、2 有變更 |
| `terraform apply [計畫檔] [-auto-approve]` | 執行計畫；沒有 `-auto-approve` 時要輸入 `yes`，比照既有做法以 `echo yes \| terraform apply` 回答 |
| `terraform destroy [-auto-approve]`、`output [-raw] [名稱]`、`show` | 依相反的相依順序刪除；讀輸出；讀 state |

變數：`-var`、`-var-file`、`terraform.tfvars`、`TF_VAR_名稱`、`default`，優先順序和真實工具相同。

## 3. HCL 子集

- 區塊：`terraform`（`required_providers`）、`provider`、`resource`、`variable`（`type`、`default`、`description`、`validation`）、`locals`、`output`、`depends_on`。
- 值：字串與 `${…}`、數字、布林、清單、map、`<<-EOT`；參照 `var.x`、`local.x`、`egret_vm.web.public_ip`；條件式；函式只有 `file`、`upper`、`lower`、`join`、`length`。
- 不支援的寫法（`count`、`for_each`、`module`、`data`、`dynamic`、`lifecycle`、`provisioner`）一律回報「模擬環境不支援」與行號，不默默忽略。
- provider 是虛構的：`source = "registry.example/shirasagi/egret"`。不連線、不下載。

## 4. 資源（只用 E41 已有的帳號資料）

| 資源 | 參數 | 計算出來的屬性 | 原地修改 | 重建 |
|---|---|---|---|---|
| `egret_keypair` | `name`、`public_key` | `fingerprint` | — | 全部 |
| `egret_vm` | `name`、`image`、`type`、`key`、`user_data`、`disk_size`、`keep_disk`、`tags` | `id`、`private_ip`、`public_ip`、`status` | `type`（停止 → 改機型 → 啟動，公有 IP 會換）、`tags` | 其他參數 |
| `egret_static_ip` | `vm`（選填） | `address` | `vm` | — |

- 全部呼叫 `egret-account.ts` 的純函式，規則不寫第二份；只需要新增一個 `setTags`。
- `egret` 與 `terraform` 看到的是同一個帳號，所以漂移不需要特別模擬：用 `egret vm resize`、`egret vm terminate` 改過，下一次 `plan` 就看得到。

## 5. 計畫、執行與 state

- **計畫**：設定、state、帳號現況三方比較，每個資源得到 `+`、`~`、`-/+`（標出 `# forces replacement` 的參數）、`-` 或沒有變更；還不知道的值寫 `(known after apply)`。
- **順序**：由參照與 `depends_on` 組成的圖，同一層依位址的字母順序（真實工具會平行執行，順序不固定；這是為了每次輸出相同的刻意偏差）。
- **途中失敗**：已完成的資源留在 state，其餘不執行，結束狀態 1，和真實工具相同。
- **計畫檔過期**：帳號或 state 在 `plan -out` 之後變過，`apply 計畫檔` 會拒絕。
- **state**：`terraform.tfstate`（JSON，`version`、`serial`、`lineage`、`outputs`、`resources`）與 `.backup`，是機器上的一般檔案，`cat` 看得到。刪掉它，下一次 `plan` 就想全部重建一份，留給 CLD11 說明。

## 6. 檢查（給練習評分）

| 種類 | 意義 |
|---|---|
| `tf-plan`：`varFile?`、`add`、`change`、`replace`、`destroy` | 用學習者最後的檔案重新計畫，比對數量；全部是 0 就是「已經一致」 |
| `tf-resource`：`address`、`attributes?`、`absent?` | state 裡有（沒有）這個資源，屬性相符 |
| `tf-config`：`address`、`references?`、`variable?` | 設定裡用參照或變數，不是把值寫死 |

既有的 `cloud-vm`、`cloud-key`、`cloud-disk`、`file`、`http` 檢查照用。變體換掉帳號的種子資源或 `.tfvars` 的值，抄下來的答案不會通過。

## 7. 邊界與測試

- `TERRAFORM_PROFILE`（RANK 42）。以下的 profile：`terraform: command not found`；E1–E41 的行為與所有已發布的終端機課重播後逐位元組相同。
- 新檔案：`hcl-parse`、`hcl-eval`、`tf-config`（驗證與相依圖）、`tf-plan`、`tf-apply`、`tf-state`、`terraform`（CLI）、`terraform-help`、`terraform-checks`，每個不超過 230 行。只在終端機課載入；首頁、課綱、區域頁的初始 JavaScript 不變。
- 測試：`tests/terminal-e42.test.ts`（分界、HCL、錯誤與行號）、`-plan`（四種動作、漂移、冪等、順序、過期的計畫檔、途中失敗）、`-checks`（每個失敗訊息，以及一題 CLD10 形式的練習）。
- 估計：程式約 1,500 行、測試約 900 行，CLD09 與 CLD10 是一批（＋2）；引擎是否自己一個 PR 見 §8。

## 8. 審查結果（coordinator，2026-12-15）

三個建議都同意：

1. **不做 `count` 與 `for_each`**。CLD10 的大綱沒有，E43 的模組也不需要；做了之後 state 的位址與檢查都會變複雜。
2. **不加網路與安全群組的資源**。E41 的帳號沒有 VPC。CLD15 的「三層式架構」若要用程式碼描述網路，需要先擴充 E41，等 CLD-6 規劃時再決定。
3. **`terraform` 沿用真實的指令名稱與輸出格式**，provider、registry 與價格維持虛構，和 docker、kubectl 的先例相同。

實作時另外要做到：

- **state 會以明文保存值，包含標成 `sensitive` 的值**（官方文件：[Manage sensitive data](https://developer.hashicorp.com/terraform/language/state/sensitive-data)）。CLD09 的 `.gitignore` 練習與課文要教「state 不放進公開的 Git」。
- `sensitive` 的變數與輸出若不支援，就和 §3 的其他寫法一樣回報「模擬環境不支援」與行號，不默默忽略。
- 錯誤訊息與結束狀態逐一附官方出處；刻意的偏差（例如 §5 的執行順序）集中列成一張表。
- 單一 PR 要審得完。E42 可以自己一個 PR、先不含課程；開始實作時再依程式量決定。
