# CLD-5 引擎階段 E43：`tf-state` profile（遠端 state、鎖定、本機模組、`import`、`state` 子指令、`sensitive`）

> 2026-12-15，**規格已核准，E43a 與 E43b 都已實作**（coordinator 轉達使用者的決定與補充，見 §8）。E43a 是本機模組、`state` 子指令、`import` 與 `sensitive`；E43b 是遠端 state、搬移、鎖定與 `force-unlock`。給 CLD11（之後 CLD15）的終端機階段，在 E42（[CLD0_E42_TERRAFORM](CLD0_E42_TERRAFORM.md)）之上。輸出、錯誤訊息與結束狀態比照 hashicorp/terraform **v1.17.3**：出處在 §9，刻意的偏差在 §10。

## 1. 要教得出來的事

| 題目 | 學習者親手看到 |
|---|---|
| state 是什麼 | 刪掉 `terraform.tfstate`，`plan` 就想把已經存在的主機再建一次；用 `import` 接回來，`plan` 是 `No changes` |
| 遠端 state | 加上 `backend "http"`，`plan` 要求先 `init`；`init` 詢問後把 state 搬過去。本機的 `terraform.tfstate` 變成空檔，但 **`terraform.tfstate.backup` 還留著全部的明文** |
| 鎖定 | 同事的 CI 正在套用時，`apply` 被擋下，訊息寫出是誰、從何時開始、在做什麼。解鎖之前先確認三件事（§4），確認不了就不解 |
| `sensitive` 不是加密 | 同一個密碼，`plan` 顯示 `(sensitive value)`，`output` 顯示 `<sensitive>`，`state pull` 卻是明文 |
| 本機模組 | 兩個環境的資料夾用同一個模組、不同的值、各自的 state；改模組一處，兩邊的計畫都看得到 |
| 重構不重建 | 把資源搬進模組後，`plan` 要刪一台、建一台；`state mv` 之後是 `No changes`，主機 ID 不變 |
| 交還管理權 | `state rm` 之後主機還在帳號裡，只是 Terraform 不再管它 |

## 2. 指令

| 指令 | 作用 |
|---|---|
| `terraform init [-migrate-state] [-reconfigure]` | E42 的行為，加上設定 backend 與安裝模組。印出的順序：backend、模組、provider |
| `terraform state list [位址]` | 列出 state 裡的資源，模組內的寫成 `module.web.egret_vm.main` |
| `terraform state mv [-dry-run] 來源 目的` | 改 state 裡的位址：資源改名、搬進或搬出模組、整個模組改名 |
| `terraform state rm [-dry-run] 位址…` | 從 state 拿掉，不刪資源 |
| `terraform state pull` | 印出目前的 state（JSON）。遠端的 state 沒有檔案可以 `cat`，這是看它的內容的方法 |
| `terraform import [-var…] 位址 ID` | 把已經存在的資源接進 state；設定裡要先有那個 `resource` 區塊 |
| `terraform force-unlock [-force] 鎖的ID` | 解開遠端 state 的鎖 |

- `-lock=false` 從這一階段起真的有作用（E42 只是接受它）。`-lock-timeout` 仍只接受，見 §10。
- 這些指令只改模擬的檔案與帳號：沒有真的憑證，不連到任何真的雲端或 state 伺服器。
- 其餘子指令與選項（`state show`、`state push`、`state replace-provider`、`workspace`、`-backend-config`、`-force-copy`、`-state`…）照 E42 的規則回報「模擬環境不支援」。

## 3. 設定檔

- `terraform { backend "http" { … } }`：`address`、`lock_address`、`unlock_address`、`username`、`password`，以及對應的 `TF_HTTP_*` 環境變數。不能用變數（`Variables not allowed`）。其他種類的 backend 回報「模擬環境不支援」。
- `module "名稱" { source = "../modules/web" … }`：`source` 只能是 `./` 或 `../` 開頭的本機路徑。模組有自己的變數、`locals`、資源與輸出；外面只能用 `module.web.輸出名稱`。`file("${path.module}/init-web.sh")` 讀模組自己的檔案。
- 只支援一層：模組裡的 `module`、`provider`、`backend` 區塊回報「模擬環境不支援」與行號。registry 與 Git 的來源、`moved` 與 `import` 區塊、`count`、`for_each` 也是。

- `sensitive = true`（變數與輸出；E42 回報不支援）：
  - 由敏感的值算出來的字串整個也是敏感的，例如 `user_data` 裡帶入 `var.db_password`。
  - 資源的屬性只有「敏不敏感」改變、值沒有改變時，計畫是就地修改（`~`），附上 `The value is unchanged.`；套用時不會動到雲端上的資源。
  - `plan`、`apply`、`show` 對那個屬性印 `(sensitive value)`；`terraform output` 印 `<sensitive>`，指定名稱或 `-json` 時照樣印出值。
  - 根模組的輸出用了敏感的值卻沒有標，是 `Output refers to sensitive values`。
  - **state 檔裡是明文**，只多了 `sensitive_attributes` 的記號。
  - 課程的密碼一律是看得出來的假字串，例如 `FAKE-db-password-for-class`，不用像真的密碼或金鑰的格式。

## 4. 遠端 state 的主機

- 虛構的 `https://state.shirasagi.example/…`，資料放在模擬的白鷺雲帳號裡（`cloud.states`）：每個位址一份 state 文字、目前的鎖，以及需要的帳號密碼。課程的機器可以預先放好 state 與鎖。
- 真實的 `http` backend 只有在設定了 `lock_address` 時才會鎖定，**沒有設定就不鎖，也沒有提示**。模擬環境照做，這是課文要講的陷阱。
- **只設定 `lock_address`、沒有設定 `unlock_address`，鎖會留著**：指令成功，也沒有提示，下一個指令卻被自己上一次的鎖擋下。`force-unlock` 在這種設定下也印出成功，鎖還在。
- **伺服器不替你檢查鎖**：鎖只是另一個位址上的記錄，沒有設定鎖定的人（或用 `-lock=false` 的人）照樣寫得進去。這是「同事沒設定鎖，我設定了也沒用」的原因。
- 伺服器的回應：沒有帳號是 `HTTP remote state endpoint requires auth`，密碼錯誤是 `HTTP remote state endpoint invalid auth`；上鎖或解鎖的位址不是 `…/lock` 是 `Unexpected HTTP response code 404`；解開不存在的鎖是 409。任何路徑都能放 state，第一次寫入時建立。用 `curl` 連不到這台主機：看內容用 `terraform state pull`。
- 密碼建議放在 `TF_HTTP_PASSWORD`。寫進 `.tf` 也能用，和真實工具相同；課文說明它會跟著進 Git，也會寫進 `.terraform/terraform.tfstate`。
- 會鎖的：`plan`、`apply`、`destroy`、`import`、`state mv`、`state rm`、搬移 state 的 `init`。不鎖的：`state list`、`state pull`、`output`、`show`、`validate`。
- 鎖不會自己解開。機器預先放好的鎖代表別人的工作，內容（`Who`、`Operation`、`Created`）就是判斷的依據；練習再附上 CI 的記錄檔，讓學習者分辨「已經取消的工作留下的鎖」與「還在執行的工作」。
- **`force-unlock` 之前要確認的三件事**，課文照這個順序寫，練習也照這個順序給線索：
  1. 鎖是誰的（`Who` 與 `Operation`）。
  2. 那個工作是不是還在執行（CI 的記錄檔、問本人）。鎖很久了不代表沒有人在用。
  3. 解錯的後果：兩個人同時寫 state，後寫的蓋掉先寫的，帳號裡的資源從此沒有記錄。
- 兩題配成一對：一題的鎖是取消的工作留下的，可以解；**另一題的工作還在執行，正確答案是不解**，等它完成再套用。解開就不通過（`tf-lock` 的 `held`）。
- **`http` backend 的 `force-unlock` 不核對 ID**：它送出的解鎖要求是空的，所以寫錯 ID 一樣會解開。其他 backend（例如 S3）會核對。課文說明 ID 不是保險，要靠上面的三件事。

## 5. 其他行為

- **搬移**：第一次加上 backend 而本機有 state 時，`init` 詢問是否複製，以 `echo yes | terraform init` 回答。搬完之後本機的 `terraform.tfstate` 變成空檔，`.backup` 保留。之後位址改變或拿掉 backend，`init` 要求 `-migrate-state` 或 `-reconfigure`。
  - **第一次搬移回答 `no`，本機的 state 一樣被清空**：遠端是空的，完整的 state 只剩 `terraform.tfstate.backup`，`plan` 會想全部重建。沒有輸入、或兩次都不是 yes／no，也當作 `no`。
  - 搬到沒有 state 的位址會開始新的 `lineage`，`serial` 從 1 開始；搬到已經有 state 的位址是原本的 `lineage`、`serial` 加 1。搬回本機則原封不動。
  - 舊位址的 state 不會被刪除。
  - 拿掉 backend 區塊之後用 `-reconfigure` 沒有作用，下一個指令仍要求 `init`；要用 `-migrate-state`。
- **存好的計畫檔記得自己的 backend**：套用時用計畫裡的，不管資料夾現在的設定。
- **沒有 `init`**：backend 改過，`plan`、`apply`、`state` 一律是 `Backend initialization required…`；模組沒有安裝，是 `Module not installed`。
- **模組的相依**：相依順序穿過模組的變數與輸出。一個環境的 `plan` 只讀自己的 state。
- **`state mv`、`state rm` 的備份檔只有本機 state 才有**（`terraform.tfstate.時間.backup`，時間用模擬環境的時鐘；沒有改變時不寫）。**遠端 state 不會留下備份**，所以課文教先執行 `terraform state pull > 備份檔`。**這個備份檔也有全部的明文，不能進 Git**：練習的 `.gitignore` 要擋住它，檢查沿用 `branch` 的 `never`。
- **`import` 讀得到的只有帳號裡有的資料**。`user_data` 帳號不提供，所以設定裡寫了 `user_data` 的主機，`import` 之後的計畫是重建。課文用它說明：`import` 之後先看計畫，不是 `No changes` 就不要套用。

## 6. 檢查（給練習評分）

| 種類 | 意義 |
|---|---|
| `tf-plan`、`tf-resource`、`tf-config`（擴充） | 讀資料夾設定的 backend；位址可以是 `module.web.egret_vm.main`；`tf-config` 的對象可以是 `module.web`，`uses` 可以是 `module.web.site_ip`。`tf-resource` 的 `id` 用來確認主機沒有被重建 |
| `tf-backend`：`dir`、`address`、`locking?` | state 在這個遠端位址（位址要寫在檔案裡，環境變數不算），有設定鎖定與解鎖，本機沒有留下有內容的 `terraform.tfstate`；`backend` 區塊裡寫了 `password` 也不通過，因為它會跟著設定檔進 Git |
| `tf-lock`：`address`、`held` | 這個 state 現在有（沒有）鎖。「不該解的鎖」被解開就不通過 |
| `tf-module`：`dir`、`name`、`source` | 這個資料夾用了指定的模組 |

檢查讀遠端 state 時不需要密碼，也不受鎖影響：學習者忘了 `export` 或鎖還在，不會讓別的檢查一起失敗。

「`.backup` 與 `state pull` 的備份檔不進 Git」沿用 E42 的 `branch` 檢查的 `never`。

## 7. 邊界、測試與 PR

- `TF_STATE_PROFILE`（RANK 43）。在 `terraform`（RANK 42）以下，`module`、`backend`、`import`、`state` 仍回報「模擬環境不支援」，所以 CLD09、CLD10 與所有已發布的終端機課重播後**逐位元組相同**。
- 新檔案（每個不超過 230 行）：`tf-module`（安裝、展開）、`tf-scope`（範圍與 `sensitive`）、`terraform-init`（從 `terraform.ts` 移出）、`terraform-state`（`state`、`import`）；E43b 的 `tf-remote`（伺服器的回應）、`tf-backend`（設定、讀寫、鎖）、`terraform-backend`（`init` 的搬移、`force-unlock`）、`tf-stop`。
- **重設**：「重設」把檔案、帳號、遠端 state 與鎖全部回到開始的樣子；再做一次，得到的輸出逐位元組相同。測試要涵蓋「解鎖或搬移 state 之後重設」。
- **手機與無障礙**：不做新的元件，沿用終端機課的畫面。E43 的長輸出（鎖的訊息、JSON）在 320、375、390 px 只在終端機裡捲動，不撐寬頁面；200% 文字、只用鍵盤、深色模式與輸出的朗讀區都重新檢查。不以自動測試宣稱符合 WCAG。
- **錯誤隔離**：模擬器的某個指令丟出例外時，只有那一個終端機說明「這個指令在模擬環境出錯」，其他範例、練習與整頁照常，並可以重設；出錯的指令不計入檢查。適用每一堂終端機課（`terminal-lesson.tsx`）。載入失敗的說明沿用 SA 線的 PART-FAILURE 與 TERMINAL-LAZY，不另做。
- 初始 JavaScript：首頁、課綱、區域頁不變。終端機的程式只在終端機課載入（TERMINAL-LAZY，#265），所以增加的量只影響終端機課，數字在 TESTING_STATUS。
- 測試先寫：每個指令的成功與錯誤訊息、每種搬移、鎖定的每個入口、模組的範圍與相依、重播逐位元組相同、每個檢查的失敗訊息，以及一題 CLD11 形式的練習。
- 分成兩個 ＋0 的 PR，各自審得完：**E43a** 本機模組、`state` 子指令、`import`；**E43b** 遠端 state、搬移、鎖定、`force-unlock`。之後 CLD11 一個 PR（＋1）。

## 8. 已決定的事（2026-12-15，coordinator 轉達）

1. **加上 `state pull` 與 `force-unlock`**：同意。兩者只作用在模擬環境。
2. **不做 `moved` 與 `import` 區塊**：同意。課文說明有這兩種區塊、各自的用途，並附官方出處；不能讓學習者以為指令是唯一的做法。
3. **分成 E43a、E43b 兩個 ＋0 的 PR**：同意。`sensitive` 放在 E43a。
4. **CLD12、CLD13 可以先寫**，但依課號順序在 CLD11 之後發布。CLD13 動筆前先說明的兩件事：
   - **`case-analysis` 可以做成本的計算，不用改引擎**：「時數 × 單價 × 台數」是計算欄位（CA7，精確分數，只在顯示時捨入一次），依標籤加總、比例、無條件進位、排名也是現有的查詢；必要標籤用規則（CA9），趨勢用圖表（CA8）。單位元、%、個都在 `CASE_UNIT`。預留與隨需的損益平衡，用各月累計的表讓學習者找出第一個划算的月份。
   - **不和 LLM06 共用**：LLM06 要的是 10²¹ 以上的數量級與對數座標上的曲線，`case-analysis` 的表格數字與圖表做不到，應該放在 LLM 的探索器。兩課只有活動名稱 `cost-calculator` 相同，這個名稱維持不登錄（MIS0 的決定），各課在自己的藍圖指定能力。
5. **使用者補充的要求**：重設、手機與無障礙、元件的錯誤隔離（§7）；`state pull` 的備份檔也有明文（§5）；假的密碼（§3）；`force-unlock` 的三件事與一題不該解的鎖（§4）；`sensitive` 不是加密（§1、§3）。

## 9. 出處

2026-12-15 讀 hashicorp/terraform 標籤 [v1.17.3](https://github.com/hashicorp/terraform/tree/v1.17.3) 的原始碼；HCL 讀 [hashicorp/hcl](https://github.com/hashicorp/hcl/tree/v2.24.0) v2.24.0（Terraform 1.17.3 使用的版本）。

| 內容 | 出處（路徑都在 v1.17.3 之下） |
|---|---|
| `state list／mv／rm／pull` 的輸出、`-dry-run`、找不到位址、目的已存在、備份檔名 | `internal/command/state_list.go`、`state_mv.go`、`state_rm.go`、`state_pull.go`、`state_meta.go` |
| `import` 的進度、成功訊息、缺少 `resource` 區塊、已經在管理、ID 不存在 | `internal/command/import.go`、`views/hook_ui.go`、`internal/terraform/node_resource_import.go` |
| `http` backend 的參數、預設值、鎖定的狀態碼、沒有 `lock_address` 就不鎖 | `internal/backend/remote-state/http/backend.go`、`client.go`；[官方文件](https://developer.hashicorp.com/terraform/language/backend/http) |
| `Error acquiring the state lock` 的全文、`Lock Info:` 的欄位與順序 | `internal/command/clistate/state.go`、`internal/states/statemgr/locker.go` |
| 哪些操作會鎖 | `internal/backend/local/backend_local.go`、`internal/command/import.go`、`state_mv.go`、`state_rm.go`；[State locking](https://developer.hashicorp.com/terraform/language/state/locking) |
| `force-unlock` 的問題、成功與失敗的訊息 | `internal/command/unlock.go` |
| backend 的設定、搬移的問題、改變後的錯誤、搬移後清空本機 state | `internal/command/meta_backend.go`、`meta_backend_migrate.go`、`meta_backend_errors.go` |
| 本機 state 預設有備份檔 | `internal/backend/local/backend.go`、`internal/states/statemgr/filesystem.go` |
| `sensitive`：`(sensitive value)`、`<sensitive>`、`Output refers to sensitive values`、state 的 `sensitive_attributes` | `internal/command/jsonformat/computed/renderers/sensitive.go`、`internal/command/views/output.go`、`internal/terraform/node_output.go`、`internal/states/statefile/version4.go`；[Manage sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data) |
| `init` 的順序 | `internal/command/init_run.go` |
| 模組：`- 名稱 in 路徑`、`Module not installed`、`Unreadable module directory` | `internal/command/hook_module_install.go`、`internal/configs/configload/loader_load.go`、`internal/initwd/module_install.go` |
| `path.module` 是模組的來源資料夾；`Reference to undeclared module` | `internal/terraform/evaluate.go` |
| 模組內的位址；state 的 `module` 欄位 | `internal/addrs/module_instance.go`、`resource.go`、`internal/states/statefile/version4.go` |
| `Variables not allowed`、`Unsupported argument`、`Missing required argument`、`Unsupported attribute` | hcl v2.24.0 `traversal.go`、`hclsyntax/structure.go`、`ops.go` |
| 環境分開時建議用各自的設定與 backend，不用 workspace | [Workspaces](https://developer.hashicorp.com/terraform/cli/workspaces) |

`Variables not allowed`、`Unsupported argument`、`Missing required argument`、`Unsupported attribute` 四個標題在 E42 的 §9 列為「沒有查證到出處」，這次找到了，E42 的那一段已經更正。

`force-unlock` 參數數目不對時的結束狀態是 1，說明印在 stderr：[hashicorp/cli](https://github.com/hashicorp/cli/tree/v1.1.7) v1.1.7 的 `cli.go`（`RunResultHelp`）。`terraform state` 不加子指令時相同。

## 10. 刻意的偏差（E42 §10 以外）

| 真實的 Terraform | 模擬環境 | 理由 |
|---|---|---|
| `http` backend 連到任何伺服器 | 只有虛構的 `state.shirasagi.example`，其他位址回報「模擬環境不支援」 | 不連線 |
| `-lock-timeout` 會等待並重試 | 立刻回報 | 模擬環境的時鐘不會自己走，預先放好的鎖不會解開 |
| 搬移時讀不到**來源**的 state，訊息裡有一處格式錯誤（`%!s(BADINDEX)`） | 印出原因 | 那是 v1.17.3 的錯誤，不教 |
| 搬移詢問時把兩份 state 寫到 `/tmp/terraform…/` | 只印出路徑，不寫檔 | 回答之後真實的檔案也會刪除，模擬環境看不到中間的時刻 |
| `Initializing the backend...` 前後各有一行空白 | 只有 backend 有輸出時，後面才有一行空白 | 沿用 E42 的排版，CLD09、CLD10 的輸出不變 |
| 沒有鍵盤輸入時會等待 | 印出改用 `echo yes \| …` 的寫法，什麼都不改 | 同 E42 |
| 超過 0.4 秒才印出 `Acquiring state lock…` | 不印 | 模擬環境沒有延遲 |
| 鎖的 ID 是隨機的 | 由位址與內容決定 | 重播必須相同 |
| 模組可以有很多層，來源可以是 registry 或 Git | 一層，只有本機路徑 | 課程用不到；不默默忽略 |
| 本機 state 執行時也會鎖檔案 | 不鎖 | 只有一個使用者，看不出差別 |
| 位址可以有索引（`egret_vm.web[0]`） | 回報「模擬環境不支援」 | 沒有 `count` 與 `for_each`，每個資源只有一個 |
| map 或物件只有敏感的那一格不印 | 整個屬性不印 | 課程用到的是整個字串；不會少藏 |
| 輸出只有「敏不敏感」改變時，`apply` 仍會詢問一次 | 當作沒有變更 | 值沒有改變，計畫也沒有東西可以列出 |
| 循環的訊息也列出變數、`locals` 與輸出 | 只列資源，沒有資源時才列名稱 | 資源的位址就足以找到循環 |
| provider 讀回的金鑰文字由各家 provider 決定要不要忽略結尾的換行 | `egret_keypair` 的 `public_key` 比較時忽略頭尾的空白 | `import` 讀回的金鑰沒有結尾的換行，`file()` 有；不忽略就會要求重建 |
| 位址裡有不能用的字元時，是 HCL 的語法錯誤 | 一句自己寫的說明（位址寫成 `TYPE.NAME`，模組的資源前面加 `module.NAME`） | 直接指出寫法；課文與測驗不引用 |
