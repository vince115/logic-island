# CLD-4 引擎階段 E42：`terraform` profile（`terraform*.ts`、`tf-*.ts`、`hcl-*.ts`）

> 2026-12-14。給 CLD09、CLD10（之後 CLD11、CLD15）的終端機階段，在 E41（[CLD0_E41_CLOUD](CLD0_E41_CLOUD.md)）之上加上 `terraform` 指令。它讀課程裡的 `.tf` 檔，對同一個白鷺雲帳號建立、修改、刪除資源，並寫出本機 state。規格由 coordinator 在 2026-12-15 審查通過（§8），同日實作。輸出、錯誤訊息與結束狀態比照 hashicorp/terraform **v1.17.3**（2026-12-02 發布的穩定版）：出處在 §9，刻意的偏差在 §10。

## 1. 要教得出來的事

| 課 | 學習者親手看到 |
|---|---|
| CLD09 基礎設施即程式碼 | 第二次 `plan` 是 `No changes`（冪等）；有人用 `egret` 改了機型，`plan` 指出差異（組態漂移）；刪光之後 `apply` 建回同樣的環境（可重建）；`.tf` 進 Git，用 `git diff` 審查 |
| CLD10 Terraform 入門 | 寫 provider、resource、variable、output；讀懂 plan 的新增、原地修改、重建、刪除；以 `-var-file` 區分環境；相依順序；`destroy` |

不在 E42：遠端 state、鎖定、模組、`import`、`state` 子指令（E43）。

## 2. 指令

| 指令 | 作用 |
|---|---|
| `terraform init [-upgrade]` | 讀 `required_providers`，建立 `.terraform/` 與 `.terraform.lock.hcl`；沒有先執行時，其他指令報錯。lock 檔的版本不符合版本條件時，要 `-upgrade` |
| `terraform fmt [-check]`、`validate` | 排版（`-check`：有檔案要排版時結束狀態 3）；檢查語法、未宣告的參照、未知的參數、缺少的必填參數、型別與循環相依 |
| `terraform plan [-out=檔案] [-destroy] [-detailed-exitcode]` | 先讀帳號的現況，再和設定比較；`-detailed-exitcode`：0 沒有變更、1 錯誤、2 有變更 |
| `terraform apply [計畫檔] [-auto-approve] [-destroy]` | 執行計畫；沒有 `-auto-approve` 時要輸入 `yes`，比照既有做法以 `echo yes \| terraform apply` 回答 |
| `terraform destroy [-auto-approve]`、`output [-raw \| -json] [名稱]`、`show [計畫檔]`、`version` | 依相反的相依順序刪除；讀輸出；讀 state 或計畫檔；版本 |

- 變數：`default` → `TF_VAR_名稱` → `terraform.tfvars` → `*.auto.tfvars`（字母順序）→ `-var` 與 `-var-file`（依寫的順序），後面的蓋過前面的。
- 每個子指令都有 `-help` 與 `man terraform`（繁體中文）。真實的子指令與選項裡模擬環境沒有的（`import`、`state`、`-target`、`-replace`、`-refresh-only`、`-recursive`、`-json`、`-chdir`…），一律回報「模擬環境不支援」，不默默忽略，也不說成「沒有這個選項」。
- 可以寫、但在這裡沒有作用的選項只有五個：`-input`、`-no-color`、`-compact-warnings`、`-lock`、`-lock-timeout`。

## 3. HCL 子集

- 區塊：`terraform`（`required_version`、`required_providers`）、`provider`、`resource`、`variable`（`type`、`default`、`description`、`validation`）、`locals`、`output`、`depends_on`。
- 值：字串與 `${…}`、數字、布林、清單、map、`<<-EOT`；參照 `var.x`、`local.x`、`egret_vm.web.public_ip`；條件式；函式只有 `file`、`upper`、`lower`、`join`、`length`。
- 不支援的寫法（`count`、`for_each`、`module`、`data`、`dynamic`、`lifecycle`、`provisioner`、`backend`、`sensitive`、算術、`for` 運算式、`[*]`、`%{ … }`、其他函式與型別）一律回報「模擬環境不支援」與行號，不默默忽略。
- 只讀 `.tf` 與 `.tfvars`。資料夾裡有真實的 Terraform 會自動讀取的 JSON 檔時，回報「模擬環境不支援」與檔名：`.tf.json`（`init`、`validate`、`plan`、`apply`、`destroy`）、`terraform.tfvars.json` 與 `*.auto.tfvars.json`（`plan`、`apply`、`destroy`）；用 `-var-file` 指定 `.json` 檔也一樣。
- provider 是虛構的：`source = "registry.example/shirasagi/egret"`。不連線、不下載；登錄檔有 1.2.0、1.3.1、1.4.0、1.4.2、1.5.0 五個版本，行為相同，只用來教版本條件與 lock 檔。

## 4. 資源（只用 E41 已有的帳號資料）

| 資源 | 參數 | 計算出來的屬性 | 原地修改 | 重建 |
|---|---|---|---|---|
| `egret_keypair` | `name`、`public_key` | `fingerprint` | — | 全部 |
| `egret_vm` | `name`、`image`、`type`、`key`、`user_data`、`disk_size`、`keep_disk`、`tags` | `id`、`private_ip`、`public_ip`、`status` | `type`（停止 → 改機型 → 啟動，公有 IP 會換）、`tags` | 其他參數 |
| `egret_static_ip` | `vm`（選填，ID 或名稱） | `address` | `vm` | — |

- 全部呼叫 `egret-account.ts` 的純函式，規則不寫第二份；只需要新增一個 `setTags`。
- `egret` 與 `terraform` 看到的是同一個帳號，所以漂移不需要特別模擬：用 `egret vm resize`、`egret vm terminate` 改過，下一次 `plan` 就看得到。

## 5. 計畫、執行與 state

- **計畫**：設定、state、帳號現況三方比較，每個資源得到 `+`、`~`、`-/+`（標出 `# forces replacement` 的參數）、`-` 或沒有變更；還不知道的值寫 `(known after apply)`。
- **順序**：由參照與 `depends_on` 組成的圖，同一層依位址的字母順序（真實工具會平行執行，順序不固定；這是為了每次輸出相同的刻意偏差）。
- **途中失敗**：已完成的資源留在 state；只有**相依於失敗資源的**不執行，其他獨立的資源照樣完成；結束狀態 1，和真實工具相同。（審查時的規格寫成「其餘不執行」，實作時更正。）
- **計畫檔過期**：state 在 `plan -out` 之後變過（`serial` 或 `lineage` 不同），`apply 計畫檔` 會拒絕。只改了帳號、沒有改 state 時**不會**拒絕，和真實工具相同，執行到不合的資源才失敗。（審查時的規格寫成帳號變過也拒絕，實作時更正。）
- **state**：`terraform.tfstate`（JSON，`version`、`serial`、`lineage`、`outputs`、`resources`）與 `.backup`，是機器上的一般檔案，`cat` 看得到。刪掉它，下一次 `plan` 就想全部重建一份，留給 CLD11 說明。

## 6. 檢查（給練習評分）

| 種類 | 意義 |
|---|---|
| `tf-plan`：`dir`、`varFile?`、`add?`、`change?`、`replace?`、`destroy?`、`planned?` | 用學習者最後的檔案重新計畫，比對數量；都不寫就是「已經一致，沒有變更」（輸出值也要套用過）。`planned`（`address`、`attributes`）再比對計畫裡這個資源的值，用來檢查沒有套用的環境，例如 `prod.tfvars`。以 `-var`、`TF_VAR_` 給的值不算，因為沒有寫在檔案裡 |
| `tf-resource`：`dir`、`address`、`attributes?`、`absent?` | state 裡有（沒有）這個資源，屬性相符；`tags` 之類的 map 只比對寫出來的鍵 |
| `tf-config`：`dir`、`address`、`argument`、`uses` | 這個資源（或 `output.名稱`）的參數用了參照，例如 `var.type`、`egret_keypair.me.name`，直接或經過 `local` 都算，不是把值寫死 |

既有的 `cloud-vm`、`cloud-key`、`cloud-disk`、`file`、`http` 檢查照用。變體換掉帳號的種子資源或 `.tfvars` 的值，抄下來的答案不會通過。

E25 的 `branch` 檢查新增 `never`（檔案或資料夾的相對路徑）：分支的整段歷史裡，沒有任何 commit 有這些檔案。「state 不放進公開的 Git」要看歷史，不能只看最新的 commit，因為之後刪掉的檔案仍然讀得到。

## 7. 邊界與測試

- `TERRAFORM_PROFILE`（RANK 42）。以下的 profile：`terraform: command not found`；E1–E41 的行為與所有已發布的終端機課重播後逐位元組相同。
- 程式的分工（每個檔案不超過 230 行）：`hcl-lex`、`hcl-parse`、`hcl-eval`、`hcl-fmt`（語言）；`tf-provider`（三種資源）、`tf-config`（讀取與驗證）、`tf-graph`（相依順序與型別轉換）、`tf-vars`、`tf-state`（state、lock 檔、版本條件）、`tf-plan`、`tf-render`（畫面）、`tf-apply`、`tf-workspace`（一個資料夾從檔案到計畫）；`terraform`（CLI）、`terraform-help`、`terraform-checks`。
- 初始 JavaScript：首頁、課綱、區域頁不變。每一堂課的頁面都增加約 28 KB（gzip 939,942 → 967,954，+3.0%），不只終端機課，因為 E1 以來終端機引擎就在課程頁共用的程式裡（KNOWN_ISSUES）。審查時的規格寫成「只在終端機課載入」，不正確，2026-12-15 量測後更正。
- 測試：`tests/terminal-e42-hcl.test.ts`（語法、求值、排版）、`terminal-e42.test.ts`（分界、載入順序、選項、`init`、`fmt`、`validate` 的錯誤與行號）、`-plan`（四種動作、漂移、冪等、順序、過期的計畫檔、途中失敗、state）、`-checks`（每個失敗訊息，以及一題 CLD10 形式的練習）。
- 這一階段自己一個 PR，不含課程（課數 ＋0）；CLD09 與 CLD10 在下一個 PR（＋2）。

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

## 9. 出處

2026-12-15 逐檔讀 hashicorp/terraform 標籤 [v1.17.3](https://github.com/hashicorp/terraform/tree/v1.17.3) 的原始碼；HCL 的部分讀 [hashicorp/hcl](https://github.com/hashicorp/hcl) 的 `main`（Terraform 1.17.3 的 `go.mod` 用 v2.24.0，沒有逐字比對兩者）。

| 內容 | 出處（路徑都在 v1.17.3 之下） |
|---|---|
| 計畫的圖例、`Plan: N to add…`、`No changes…`、漂移的 `Note:`、每種動作的標題、`Changes to Outputs` | `internal/command/jsonformat/plan.go` |
| 欄位對齊、`(N unchanged attributes hidden)`、`# forces replacement`、`-> null`、`<<-EOT`、map 的排法 | `internal/command/jsonformat/computed/renderers/`（`block.go`、`primitive.go`、`map.go`、`object.go`、`util.go`） |
| 折行寬度、分隔線 | `internal/command/format/trivia.go`、`internal/terminal/stream.go`（預設 78 欄） |
| 錯誤方框（`╷ │ ╵`、`on 檔案 line N, in …`） | `internal/command/format/diagnostic.go`、`internal/command/views/json/diagnostic.go` |
| `-out` 的說明、`Apply cancelled.`、`Apply complete!`、`Outputs:`、`Creating…` 等進度 | `internal/command/views/operation.go`、`apply.go`、`hook_ui.go` |
| 詢問與只接受 `yes` | `internal/backend/local/backend_apply.go`、`internal/command/ui_input.go` |
| `terraform output` 的值、`-raw` 的限制、`No outputs found`、`Output "x" not found` | `internal/repl/format.go`、`internal/command/views/output.go` |
| 結束狀態：成功 0、失敗與取消 1；`-detailed-exitcode` 有變更 2 | `internal/backend/backendrun/operation.go`、`internal/command/plan.go` |
| 結束狀態：`fmt` 要排版 3、語法錯誤 2 | `internal/command/fmt.go` |
| 結束狀態：沒有子指令 127 | `hashicorp/cli` 的 `cli.go`（`main`）；Terraform 有沒有改寫它，沒有確認 |
| 每個子指令的選項 | `internal/command/arguments/*.go`、`internal/command/fmt.go`、`version.go`、`main.go`（`-chdir`） |
| `init` 的文字、`self-signed`、`no available releases match…` | `internal/command/init.go`、`views/init.go`、`internal/getproviders/package_authentication.go`、`internal/providercache/installer.go` |
| `Inconsistent dependency lock file`、`Missing required provider` | `internal/backend/local/backend_local.go`、`internal/terraform/context.go` |
| `No configuration files`、`Saved plan is stale`、`Failed to load … as a plan file`、`Can't set variables when applying a saved plan` | `internal/backend/local/backend_plan.go`、`backend_local.go`、`internal/command/apply.go` |
| 變數：優先順序、`No value for required variable`、`Value for undeclared variable`（`-var` 是錯誤，`.tfvars` 是警告）、`Invalid -var option`、`Failed to read variables file` | `internal/backend/backendrun/unparsed_value.go`、`internal/command/arguments/vars.go`；優先順序出自 [Input variables](https://developer.hashicorp.com/terraform/language/values/variables) |
| 重複宣告（resource、variable、output、local） | `internal/configs/module.go`、`named_values.go` |
| HCL 語法錯誤：`Attribute redefined`、`Unclosed configuration block`、`Missing newline after argument`、`Invalid expression`、`Argument or block definition required`、`Unterminated template string`、`Extra characters after interpolation expression`、`Invalid multi-line string`、`Invalid character` | hcl `hclsyntax/parser.go`、`parser_template.go`、`token.go` |
| `Not enough function arguments`、`Incorrect condition type`、`Invalid template interpolation value` | hcl `hclsyntax/expression.go`、`expression_template.go` |
| `file()`：`no file exists at …` | `internal/lang/funcs/filesystem.go` |
| 自動讀取 `.tf.json` | [Files and configuration structure](https://developer.hashicorp.com/terraform/language/files) |
| 自動讀取 `terraform.tfvars.json`、`*.auto.tfvars.json` | [Input variables](https://developer.hashicorp.com/terraform/language/values/variables) |
| 只建立了一部分的資源會標成 tainted，下一次計畫重建 | [Recreate resources](https://developer.hashicorp.com/terraform/cli/state/taint) |
| state 以明文保存值 | [Manage sensitive data](https://developer.hashicorp.com/terraform/language/state/sensitive-data) |

**沒有查證到出處的訊息**（標題依一般的 Terraform 用語寫成，課文與測驗不引用它們的原文）：`Unsupported block type`、`Invalid type specification`、`Value for unconfigurable attribute`、`Invalid index`、`Invalid operand`、`Invalid escape sequence`、`Unterminated comment`、`Cycle: …`、`Missing name for …`、lock 檔與版本條件不合時那一句的全文、空資料夾執行 `init` 的文字、讀寫檔案失敗的訊息。此外，`Missing item separator` 與 `Missing key/value separator` 只看到摘要；輸出不是終端機時的實際欄寬沒有確認，這裡固定用預設的 78 欄。

2026-12-15 更正：`Unsupported attribute`、`Unsupported argument`、`Variables not allowed` 原本也列在這裡。做 E43 時在 hcl v2.24.0 找到了出處（`ops.go`、`hclsyntax/structure.go`、`traversal.go`），連同 `Missing required argument` 一起記在 [CLD0_E43_STATE](CLD0_E43_STATE.md) §9。

## 10. 刻意的偏差

| 真實的 Terraform | 模擬環境 | 理由 |
|---|---|---|
| 沒有相依關係的資源平行執行，順序不固定 | 依相依的層次，同一層依位址的字母順序；先做完所有刪除再建立 | 同一題每次輸出相同 |
| 進度顯示實際秒數與 `Still creating...` | 一律 `after 0s` | 模擬環境的時鐘不會自己走 |
| 在終端機詢問 `yes` 與缺少的變數 | 沒有鍵盤：問題照印，再用中文說明改寫成 `echo yes \|` 或 `-var`，結束狀態 1 | 終端機課一律沒有互動輸入 |
| `lineage` 與資源 ID 是隨機的 | `lineage` 由帳號、主機與資料夾決定，ID 依序編號 | 重播必須相同 |
| 計畫檔是含 state、設定與 provider 資訊的壓縮檔 | JSON 文字，第一行用中文說明 | 看得到「計畫檔也有明文的值」 |
| provider 從登錄檔下載，lock 檔有真的雜湊 | 虛構的 provider、登錄檔、版本、金鑰 ID 與雜湊 | 不連線、不冒用真實業者 |
| `-help` 是英文 | 繁體中文 | 和 `egret`、`man` 一致 |
| 一次列出所有檢查得到的錯誤 | 語法錯誤每個檔案只報第一個；其餘的錯誤大多一次列出 | 解析器不做錯誤復原 |
| 支援全部的語言與子指令 | §2、§3 的子集，其他回報「模擬環境不支援」與行號 | 課程用不到；不默默忽略 |
| `sensitive` 遮住畫面上的值 | 不支援，回報行號 | 同上；課文說明它不會加密 state |
| 一個資源的建立或修改由好幾步組成時，中途失敗可能留下做到一半的結果；只建立了一部分的資源會標成 tainted，下一次計畫重建它 | 一個資源不是全部完成，就是完全沒有改變：固定 IP 配置成功但掛載失敗，帳號裡不會留下那個 IP；虛擬機已停止但改機型失敗，虛擬機仍在執行。沒有 tainted | 課程的練習用不到；課文說明真實的情況，不教成「失敗就會自動還原」 |
| 執行時鎖定 state | 沒有鎖定 | 只有一個使用者；鎖定留給 E43 |
| 讀取現況的 `Refreshing state...` 依完成的順序 | 依位址的順序 | 輸出相同 |
