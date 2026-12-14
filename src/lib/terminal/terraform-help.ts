/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2): terraform -help and the help of every subcommand, in
 * Chinese like egret's (the real tool prints English).
 */
export const COMMANDS: readonly string[] = ['init', 'fmt', 'validate', 'plan', 'apply', 'destroy', 'output', 'show', 'version'];
/** Subcommands that Terraform has and the simulation does not. */
export const UNSUPPORTED: readonly string[] = ['console', 'force-unlock', 'get', 'graph', 'import', 'login', 'logout', 'metadata', 'modules', 'providers', 'query', 'refresh', 'stacks', 'state', 'taint', 'test', 'untaint', 'workspace'];

const VARS = ['  -var 名稱=值        設定一個輸入變數，可以重複', '  -var-file=檔案      從 .tfvars 檔案讀取輸入變數，可以重複', '', '輸入變數的優先順序，後面的蓋過前面的：default、TF_VAR_名稱、terraform.tfvars、*.auto.tfvars、-var 與 -var-file（依寫的順序）。'];
export const TERRAFORM_HELP: Readonly<Record<string, readonly string[]>> = {
  '': ['用法：terraform 子指令 [選項]', '依照目前資料夾裡的 .tf 檔案，建立、修改與刪除資源。', '', '主要的子指令：', '  init        準備資料夾：安裝 provider、寫出 .terraform.lock.hcl', '  validate    檢查設定是否正確', '  plan        顯示套用之後會有哪些變更，不會動到任何資源', '  apply       建立或更新資源', '  destroy     刪除這份設定建立的所有資源', '',
    '其他子指令：', '  fmt         把 .tf 檔案排成標準格式', '  output      顯示 state 裡的輸出值', '  show        顯示 state，或一個存好的計畫檔', '  version     顯示版本', '', '每個子指令都可以加 -help，例如 terraform plan -help。', '（模擬環境：Terraform 的指令與輸出格式比照真實工具；provider、白鷺雲與價格是虛構的。）'],
  init: ['用法：terraform init [-upgrade]', '讀取 required_providers，把 provider 安裝到 .terraform/，並把選定的版本寫進 .terraform.lock.hcl。可以重複執行。', '', '選項：', '  -upgrade            不管 lock 檔，改選符合版本條件的最新版本'],
  fmt: ['用法：terraform fmt [-check]', '把目前資料夾的 .tf 與 .tfvars 排成標準格式，並印出改過的檔名。', '', '選項：', '  -check              只檢查：有檔案需要排版時印出檔名，結束狀態是 3'],
  validate: ['用法：terraform validate', '檢查語法、參照、參數與型別，不需要變數的值，也不會連到雲端。要先執行 terraform init。'],
  plan: ['用法：terraform plan [-out=檔案] [-destroy] [-detailed-exitcode] [-var 名稱=值] [-var-file=檔案]', '讀取資源的現況，和設定比較，列出要新增、修改與刪除的資源。不會改變任何資源。', '', '選項：', '  -out=檔案           把計畫存成檔案，之後用 terraform apply 檔案 執行', '  -destroy            計畫刪除所有資源', '  -detailed-exitcode  結束狀態：0 沒有變更、1 錯誤、2 有變更', ...VARS],
  apply: ['用法：terraform apply [-auto-approve] [-var 名稱=值] [-var-file=檔案] [計畫檔]', '先顯示計畫，回答 yes 之後執行；指定計畫檔時直接執行那份計畫，不再詢問。', '模擬環境沒有鍵盤，請寫成 echo yes | terraform apply。', '', '選項：', '  -auto-approve       不詢問就執行', '  -destroy            刪除所有資源，和 terraform destroy 相同', ...VARS],
  destroy: ['用法：terraform destroy [-auto-approve] [-var 名稱=值] [-var-file=檔案]', '刪除這份設定建立的所有資源，先刪依賴別人的。等於 terraform apply -destroy。', '', '選項：', '  -auto-approve       不詢問就執行', ...VARS],
  output: ['用法：terraform output [-json | -raw] [名稱]', '顯示 state 裡的輸出值；指定名稱時只顯示那一個。', '', '選項：', '  -raw                只印出值，沒有引號與換行，適合給其他指令使用', '  -json               以 JSON 顯示'],
  show: ['用法：terraform show [計畫檔]', '顯示 state 裡的資源與輸出；指定計畫檔時顯示那份計畫。'],
  version: ['用法：terraform version', '顯示 Terraform 與已選定的 provider 版本。'],
};
