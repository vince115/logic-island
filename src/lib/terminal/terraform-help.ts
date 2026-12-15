/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2): terraform -help and the help of every subcommand, in
 * Chinese like egret's (the real tool prints English). E43: state, import and force-unlock, from the tf-state profile on.
 */
const COMMANDS: readonly string[] = ['init', 'fmt', 'validate', 'plan', 'apply', 'destroy', 'output', 'show', 'version'];
/** Subcommands that Terraform has and the simulation does not. */
const UNSUPPORTED: readonly string[] = ['console', 'force-unlock', 'get', 'graph', 'import', 'login', 'logout', 'metadata', 'modules', 'providers', 'query', 'refresh', 'stacks', 'state', 'taint', 'test', 'untaint', 'workspace'];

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
  import: ['用法：terraform import [-var 名稱=值] [-var-file=檔案] 位址 ID', '把雲端上已經存在的資源接進 state，不會改變那個資源。要先在 .tf 檔寫好這個位址的 resource 區塊，接完之後用 terraform plan 確認設定和資源一致。', 'ID：egret_vm 用 VM 的 id（vm-0001），egret_keypair 用名稱，egret_static_ip 用 IP 位址。', '', '選項：', ...VARS],
  state: ['用法：terraform state 子指令 [選項] [參數]', '查看與修改 state。這些指令只改 state，不會動到雲端上的資源。', '', '子指令：', '  list        列出 state 裡的資源', '  mv          把資源換到另一個位址，例如改名，或移進模組', '  rm          讓 state 忘記資源，雲端上的資源還在', '  pull        印出整份 state（JSON）', '', '每個子指令都可以加 -help，例如 terraform state mv -help。'],
  'force-unlock': ['用法：terraform force-unlock [-force] 鎖的ID', '解開遠端 state 的鎖，不會改變 state 或資源。鎖的 ID 在取得鎖失敗的錯誤訊息裡。', '先確認持有鎖的那個人或那次 CI 已經結束。它如果還在執行，解開之後兩邊會同時寫入同一份 state。', '模擬環境沒有鍵盤，請寫成 echo yes | terraform force-unlock 鎖的ID。', '', '選項：', '  -force              不詢問就解開'],
  'state list': ['用法：terraform state list [位址...]', '列出 state 裡的資源；有位址時只列出那個模組或資源。'],
  'state mv': ['用法：terraform state mv [-dry-run] 來源 目的', '把 state 裡的資源或整個模組換到另一個位址，資源本身不會重建。要和 .tf 檔的修改一起做。', '改之前的 state 會留在 terraform.tfstate.時間.backup。', '', '選項：', '  -dry-run            只顯示會移動什麼，不修改 state'],
  'state rm': ['用法：terraform state rm [-dry-run] 位址...', '讓 state 忘記資源，不會刪除雲端上的資源。設定裡還有它的話，下一次 apply 會另外建立一個新的。', '改之前的 state 會留在 terraform.tfstate.時間.backup。', '', '選項：', '  -dry-run            只顯示會移除什麼，不修改 state'],
  'state pull': ['用法：terraform state pull', '把目前的 state 印到標準輸出，可以用 > 存成檔案。內容是明文，包括 sensitive 的值。'],
};
const E43 = ['import', 'state', 'force-unlock'], LATER = ['  import      把已經存在的資源接進 state', '  state       查看與修改 state：list、mv、rm、pull', '  force-unlock  解開遠端 state 上沒有解開的鎖'];
/** terraform init from the tf-state profile on. */
const INIT = ['用法：terraform init [-upgrade] [-migrate-state | -reconfigure]', '準備資料夾：設定 backend（state 放在哪裡），安裝 module 區塊呼叫的模組與 required_providers 的 provider，並把選定的版本寫進 .terraform.lock.hcl。可以重複執行。',
  '第一次寫 backend 區塊而且本機已經有 state 時，會詢問要不要複製過去。模擬環境沒有鍵盤，請寫成 echo yes | terraform init。', '', '選項：', '  -upgrade            不管 lock 檔，改選符合版本條件的最新版本', '  -migrate-state      backend 改了之後，詢問要不要把 state 複製到新的地方', '  -reconfigure        backend 改了之後，只記住新的設定，不複製 state'];
/** The help page of a subcommand. */
export const pageOf = (name: string, modules: boolean): readonly string[] => modules && name === 'init' ? INIT : TERRAFORM_HELP[name];
/** The help, the subcommands and the ones that are not simulated, below the tf-state profile and from it on. */
export const helpOf = (modules: boolean): { help: readonly string[]; commands: readonly string[]; missing: readonly string[] } => !modules ? { help: TERRAFORM_HELP[''], commands: COMMANDS, missing: UNSUPPORTED }
  : { help: TERRAFORM_HELP[''].flatMap(l => l.startsWith('  version ') ? [...LATER, l] : [l]), commands: [...COMMANDS.slice(0, -1), ...E43, 'version'], missing: UNSUPPORTED.filter(x => !E43.includes(x)) };
