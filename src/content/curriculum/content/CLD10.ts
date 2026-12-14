import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalCloud, TerminalCloudVm } from '@/lib/terminal/egret-lesson';
import { keyPair } from '@/lib/terminal/ssh';
import { lockText, pluginFile, stateText, type StateResource } from '@/lib/terminal/tf-state';
import type { LessonContent } from '../schema';

/*
 * CLD10 Terraform 入門 (CLD-4, terminal-sim; the blueprint's deployment-simulator activity as terminal content). A terminal
 * lesson on the terraform profile (engine stage E42, docs/curriculum/CLD0_E42_TERRAFORM.md) over E41's made-up 白鷺雲
 * account. CLD09 read a finished configuration; here 梅 writes one for the bookshop 「燈塔書房」: the provider and its
 * version, resources with a local name, references instead of copied values, init → fmt → validate → plan → apply; the
 * four signs of a plan and what forces a replacement; a saved plan; the order that follows from references, in both
 * directions, and what a failure leaves behind; variables with .tfvars files for environments (one state stands for one
 * environment: CLD11 separates them); outputs for people and scripts. Every transcript output was produced by replaying it
 * on the engine. The folders that were applied before carry a state file built with the engine's own writer, matching the
 * seeded account (tests/cloud-capability.test.ts replays a plan on each of them).
 */

const HOME = '/home/mei', INFRA = `${HOME}/infra`;
const dir = (path: string, owner = 'mei', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner: 'mei', content });

/** Mei's key: what ssh-keygen makes on mei-laptop (keySeed cld10-mei). */
const KEY = keyPair(`cld10-mei:mei:${HOME}/.ssh/id_ed25519`, 'mei@mei-laptop');
const HOME_FILES = [dir('/home', 'root'), dir(HOME, 'mei', 0o750), dir(`${HOME}/.ssh`, 'mei', 0o700),
  file(`${HOME}/.ssh/id_ed25519`, KEY.privateText, 0o600), file(`${HOME}/.ssh/id_ed25519.pub`, `${KEY.publicLine}\n`)];
const MEI_KEY = { name: 'mei-laptop', publicKey: `${HOME}/.ssh/id_ed25519.pub` };

const INIT = `#!/bin/bash
set -e
apt install -y nginx
echo "<h1>Lighthouse Books</h1>" > /var/www/html/index.html
`;
const PROVIDER = `terraform {
  required_providers {
    egret = {
      source  = "registry.example/shirasagi/egret"
      version = "~> 1.4.0"
    }
  }
}

provider "egret" {
  region = "egret-north-1"
}
`;
const KEYPAIR = `resource "egret_keypair" "mei" {
  name       = "mei-laptop"
  public_key = file("~/.ssh/id_ed25519.pub")
}
`;
const web = (type: string, more: { name?: string; image?: string; env?: string } = {}) => `resource "egret_vm" "web" {
  name      = ${more.name ?? '"web-1"'}
  image     = "${more.image ?? 'ubuntu-24.04'}"
  type      = ${type}
  key       = egret_keypair.mei.name
  user_data = file("init-web.sh")
  tags = {
    env = ${more.env ?? '"prod"'}
  }
}
`;
const ADDRESS = `resource "egret_static_ip" "web" {
  vm = egret_vm.web.id
}
`;
const SITE_IP = `output "site_ip" {
  value       = egret_static_ip.web.address
  description = "網站的固定 IP"
}
`;
const VARIABLES = `variable "env" {
  type        = string
  description = "環境名稱：dev 或 prod"
}

variable "vm_type" {
  type        = string
  default     = "micro-1"
  description = "網站主機的機型"
}
`;
const ENV_NAME = '"web-${var.env}"';

/** Applied folders: the provider, the lock file and a state that matches the seeded account. */
const PLUGIN = pluginFile('1.4.2');
const INSTALLED = [dir(`${INFRA}/.terraform`), ...PLUGIN.split('/').slice(1, -1).map((_, i, all) => dir(`${INFRA}/.terraform/${all.slice(0, i + 1).join('/')}`)),
  file(`${INFRA}/${PLUGIN}`, '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n', 0o755), file(`${INFRA}/.terraform.lock.hcl`, lockText('1.4.2', '~> 1.4.0'))];
const KEY_STATE: StateResource = { address: 'egret_keypair.mei', type: 'egret_keypair', name: 'mei', dependencies: [], attrs: { id: 'mei-laptop', name: 'mei-laptop', public_key: `${KEY.publicLine}\n`, fingerprint: KEY.fingerprint } };
const vmState = (name: string, n: number, vm: TerminalCloudVm, publicIp: string): StateResource => ({
  address: `egret_vm.${name}`, type: 'egret_vm', name, dependencies: ['egret_keypair.mei'], attrs: {
    id: `vm-000${n}`, name: vm.name, image: vm.image, type: vm.type, key: 'mei-laptop', user_data: vm.userData ?? null, disk_size: 20, keep_disk: false,
    tags: vm.tags ?? null, private_ip: `10.0.1.1${n}`, public_ip: publicIp, status: 'running',
  },
});
const IP_STATE: StateResource = { address: 'egret_static_ip.web', type: 'egret_static_ip', name: 'web', dependencies: ['egret_keypair.mei', 'egret_vm.web'], attrs: { id: '198.51.100.20', address: '198.51.100.20', vm: 'vm-0001' } };
const stateFile = (resources: StateResource[], outputs: Record<string, string>) => file(`${INFRA}/terraform.tfstate`, stateText({ serial: 1, lineage: '8e2b7d90-41c3-4f6a-a5d8-c07e93b1f264', outputs, resources }));

const vm = (name: string, type: string, more: Partial<TerminalCloudVm> = {}): TerminalCloudVm => ({ name, type, image: 'ubuntu-24.04', key: 'mei-laptop', ...more });
const cloudOf = (vms: TerminalCloudVm[], addresses: TerminalCloud['addresses'] = [{ vm: 'web-1' }]): TerminalCloud => ({ account: 'lighthouse-dev', keypairs: [MEI_KEY], vms, addresses });
const laptop = (id: string, title: string, files: TerminalFile[], cloud: TerminalCloud): TerminalMachine => ({
  id, title, user: 'mei', host: 'mei-laptop', cwd: INFRA, profile: 'terraform', address: '192.168.1.20', keySeed: 'cld10-mei',
  now: '2026-12-16 10:00:00', boot: '2026-12-16 08:00:00', files: [...HOME_FILES, dir(INFRA), ...files], cloud,
});
const tf = (name: string, text: string) => file(`${INFRA}/${name}`, text);
const EMPTY: TerminalCloud = { account: 'lighthouse-dev' };

/** The sections' machines: an empty account; the site applied with its static IP; the same site with variables. */
const LAB = laptop('cld10-lab', '梅的筆電 mei-laptop（~/infra 有 provider 與金鑰對，帳號是空的）', [tf('init-web.sh', INIT), tf('keypair.tf', KEYPAIR), tf('provider.tf', PROVIDER)], EMPTY);
const PROD_WEB = vm('web-1', 'std-2', { userData: INIT, tags: { env: 'prod' } });
const SITE_FILES = [tf('init-web.sh', INIT), tf('keypair.tf', KEYPAIR), tf('outputs.tf', SITE_IP), tf('provider.tf', PROVIDER)];
const SITE = laptop('cld10-site', '梅的筆電 mei-laptop（web-1 與固定 IP 已經套用過）', [...SITE_FILES, tf('web.tf', `${web('"std-2"')}\n${ADDRESS}`), ...INSTALLED,
  stateFile([KEY_STATE, IP_STATE, vmState('web', 1, PROD_WEB, '198.51.100.20')], { site_ip: '198.51.100.20' })], cloudOf([PROD_WEB]));
const ENVS = laptop('cld10-env', '梅的筆電 mei-laptop（設定用變數區分環境，帳號是空的）', [tf('dev.tfvars', 'env = "dev"\n'), tf('init-web.sh', INIT), tf('main.tf', `${KEYPAIR}\n${web('var.vm_type', { name: ENV_NAME, env: 'var.env' })}`),
  tf('prod.tfvars', 'env     = "prod"\nvm_type = "std-2"\n'), tf('provider.tf', PROVIDER), tf('variables.tf', VARIABLES)], EMPTY);

/** The exercises' machines. */
const WRITE = laptop('cld10-write-lab', '梅的筆電 mei-laptop（~/infra 還沒有網站主機）', [tf('init-web.sh', INIT), tf('keypair.tf', KEYPAIR), tf('provider.tf', PROVIDER)], EMPTY);
const ORDERS = 'order,title,qty\n1042,Winter Tides,2\n1043,The Lamp Room,1\n';
const OLD_WEB = vm('web-1', 'std-2', { image: 'ubuntu-22.04', userData: INIT, tags: { env: 'prod' }, files: [{ path: '/srv/orders.csv', kind: 'file', mode: 0o644, owner: 'root', content: ORDERS }] });
const PLAN = laptop('cld10-plan-lab', '梅的筆電 mei-laptop（同事改好了 web.tf，還沒套用）', [...SITE_FILES, tf('web.tf', `${web('"std-4"')}\n${ADDRESS}`), ...INSTALLED,
  stateFile([KEY_STATE, IP_STATE, vmState('web', 1, OLD_WEB, '198.51.100.20')], { site_ip: '198.51.100.20' })], cloudOf([OLD_WEB]));
const HARDCODED = laptop('cld10-vars-lab', '梅的筆電 mei-laptop（main.tf 的值都寫死了，帳號是空的）', [tf('init-web.sh', INIT), tf('main.tf', `${KEYPAIR}\n${web('"micro-1"', { name: '"web-dev"', env: '"dev"' })}`), tf('provider.tf', PROVIDER)], EMPTY);
const REPORT = vm('report-1', 'mem-2', { tags: { env: 'prod' } });
const REPORT_TF = `resource "egret_vm" "report" {
  name  = "report-1"
  image = "ubuntu-24.04"
  type  = "mem-2"
  key   = egret_keypair.mei.name
  tags = {
    env = "prod"
  }
}
`;
const REPORT_IP = `output "report_ip" {
  value = egret_vm.report.public_ip
}
`;
const REMOVE = laptop('cld10-remove-lab', '梅的筆電 mei-laptop（報表主機 report-1 已經沒有人用）', [...SITE_FILES.filter(f => !f.path.endsWith('/outputs.tf')), tf('outputs.tf', `${SITE_IP}\n${REPORT_IP}`), tf('report.tf', REPORT_TF), tf('web.tf', `${web('"std-2"')}\n${ADDRESS}`), ...INSTALLED,
  stateFile([KEY_STATE, IP_STATE, vmState('report', 2, REPORT, '203.0.113.11'), vmState('web', 1, PROD_WEB, '198.51.100.20')], { report_ip: '203.0.113.11', site_ip: '198.51.100.20' })], cloudOf([PROD_WEB, REPORT]));

const heredoc = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}EOF`;
const QUIET_INIT = 'terraform init > /dev/null';
const APPLY = 'terraform apply -auto-approve';
const SUMMARY = "grep -E '^  # |forces replacement|^Plan'";
const WRITE_WEB = heredoc('web.tf', `${web('"std-2"')}\n${ADDRESS}\n${SITE_IP}`);
const KEEP_IMAGE = "sed -i 's/ubuntu-24.04/ubuntu-22.04/' web.tf";
const WITH_VARIABLES = heredoc('main.tf', `${KEYPAIR}\n${web('var.vm_type', { name: ENV_NAME, env: 'var.env' })}`);
const DECLARE = heredoc('variables.tf', VARIABLES);
const DEV_FILE = `printf 'env = "dev"\\n' > dev.tfvars`;
const PROD_FILE = `printf 'env     = "prod"\\nvm_type = "std-2"\\n' > prod.tfvars`;
const PROD_PLAN = "terraform plan -var-file=prod.tfvars | grep -E '(name|type) +='";
const ONLY_SITE = heredoc('outputs.tf', SITE_IP);

export const CLD10: LessonContent = {
  lessonId: 'CLD10',
  motivation: '上一課讀懂了別人寫好的設定檔，也看過計畫怎麼指出差異。這一課換你動手：燈塔書房的網站需要一台虛擬機、一組登入用的金鑰對，以及一個停機再啟動也不會變的固定 IP，三樣東西彼此相依。你會從空的帳號開始，把它們寫成幾個 `.tf` 檔案，讓工具自己排出建立的順序。接著是更常遇到的工作：改一個參數之前，先從計畫判斷這是「原地修改」還是「刪掉重建」。同樣是改一行，換機型只停機一下，換映像卻會讓主機上的資料全部消失，而計畫在動手之前就已經寫明了。最後用變數讓同一份設定產生測試與正式兩種環境。',
  sections: [
    {
      id: 'cld10-s-write', title: '設定檔由區塊組成',
      blocks: [
        { type: 'p', text: 'Terraform 讀取資料夾裡所有的 `.tf` 檔案，檔名與順序都沒有影響，分成幾個檔案是為了好找。語言叫 HCL，基本單位是區塊：開頭的字是種類，後面引號裡的字是區塊標籤（和資源的 `tags` 參數是兩回事），大括號裡是「參數 = 值」。下面兩個檔案包含了三種區塊：' },
        { type: 'example', id: 'cld10-blocks' },
        { type: 'table', head: ['區塊與作用', '範例裡的內容'], rows: [
          ['`terraform`：這個資料夾對 Terraform 本身的要求', '需要名為 `egret` 的 provider，以及它的來源與版本條件'],
          ['`provider`：設定這個 provider', '`provider "egret"` 寫在哪一個區域建立資源'],
          ['`resource`：要有的一個資源', '`resource "egret_keypair" "mei"` 的種類是 `egret_keypair`，本地名稱是 `mei`'],
        ] },
        { type: 'p', text: 'provider 是讓 Terraform 認識某一家服務的外掛：`egret_` 開頭的資源種類，都由白鷺雲的 provider 提供。換成真實的雲端，資源的種類與參數都不同，語法與流程則相同。`~> 1.4.0` 的意思是「1.4 系列裡 1.4.0 以上的版本」，所以 `terraform init` 選了 1.4.2，不會自動跳到 1.5.0；選定的版本記在 `.terraform.lock.hcl`。' },
        { type: 'callout', tone: 'note', title: '資源有兩個名字', text: '`mei` 是本地名稱，只有 Terraform 認得（設定檔、計畫與 state），雲端帳號裡看不到，完整的寫法是 `egret_keypair.mei`。`name = "mei-laptop"` 是參數，是雲端帳號裡看得到的名稱。改本地名稱，Terraform 會當成「舊的不要了、要一個新的」；改 `name` 則要看 provider 支不支援改名。兩個名字可以相同，但不要混為一談。' },
      ],
    },
    {
      id: 'cld10-s-refer', title: '用參照連接資源，順序由相依關係決定',
      blocks: [
        { type: 'p', text: '接著寫網站主機與它的固定 IP。`key = egret_keypair.mei.name` 是參照：取用另一個資源的屬性，而不是把 `"mei-laptop"` 再抄一次。`cat > web.tf <<\'EOF\'` 把後面幾行寫進檔案，直到單獨一行的 `EOF`：' },
        { type: 'example', id: 'cld10-first' },
        { type: 'p', text: '寫好之後照順序執行：`fmt` 把縮排與等號對齊（沒有輸出代表原本就整齊），`validate` 檢查語法、參數與參照，`plan` 看會發生什麼，`apply` 執行。`validate` 只看檔案，不會連到帳號，所以它通過不代表套用一定成功，例如名稱已經被別人用掉，要到建立時才知道。' },
        { type: 'p', text: '設定檔沒有寫先後，`apply` 卻依照金鑰對、虛擬機、固定 IP 的順序建立。因為虛擬機參照了金鑰對，固定 IP 又參照了 `egret_vm.web.id`，Terraform 由這些參照排出相依關係：被參照的先建立。刪除時順序相反。上一課計畫裡的 `(known after apply)` 就是這樣來的：虛擬機還沒建立，就不知道它的 ID，要等前一步做完才能填入。' },
        { type: 'table', head: ['寫法', '結果'], rows: [
          ['`vm = egret_vm.web.id`（參照）', '知道要先有虛擬機；虛擬機換掉時，固定 IP 會跟著改綁到新的那一台'],
          ['`vm = "vm-0001"`（把值抄下來）', 'Terraform 看不出相依關係；重建之後 ID 不同，設定就指向不存在的主機'],
        ] },
        { type: 'callout', tone: 'tip', title: '什麼時候需要 depends_on？', text: '參照已經包含相依關係，大部分的情況都不用另外寫。只有「需要先後，但沒有用到對方的任何屬性」時，才在區塊裡加上 `depends_on = [egret_vm.web]`，並且用註解說明原因。能用參照表達的就用參照。' },
      ],
    },
    {
      id: 'cld10-s-plan', title: '讀懂計畫的四種動作',
      blocks: [
        { type: 'p', text: '修改設定之後，有變更的資源會是四種動作之一，計畫以開頭的符號標示：' },
        { type: 'table', head: ['符號與動作', '該注意什麼'], rows: [
          ['`+` 新增', '名稱與機型是不是你要的；會開始計費'],
          ['`~` 原地修改，資源還是同一個', '過程會不會中斷服務，例如換機型要停機'],
          ['`-/+` 先刪除，再建立一個新的', 'ID 會變，主機磁碟上的資料會消失'],
          ['`-` 刪除', '設定裡已經沒有這個區塊；確定不再需要嗎？'],
        ] },
        { type: 'p', text: '是原地修改還是重建，由 provider 依照每個參數能不能改來決定，不是由你選擇。下面對同一台 web-1 分別改三個地方，每次看完計畫就改回來：' },
        { type: 'example', id: 'cld10-signs' },
        { type: 'p', text: '改標籤與機型都是 `1 to change`。換映像則出現 `must be replaced`，並且在那個參數後面標出 `# forces replacement`，摘要變成 `1 to add, 1 to change, 1 to destroy`：web-1 刪掉重建，固定 IP 改綁到新的主機。最後把固定 IP 的設定移走，計畫就要刪除它。在設定檔裡，「刪掉區塊」的意思就是「我不要這個資源了」。' },
        { type: 'callout', tone: 'warning', title: '先看摘要，再看每一個要刪除的資源', text: '讀計畫的第一步，是看 `Plan:` 開頭的摘要，`to destroy` 是不是 0。不是 0 的時候，往上找 `must be replaced` 與 `will be destroyed` 的資源，確認它們的資料不需要保留。訂單、使用者上傳的檔案這類資料，本來就不該只放在虛擬機的磁碟上；放在託管資料庫與物件儲存，重建主機才不會變成事故。' },
      ],
    },
    {
      id: 'cld10-s-apply', title: '套用看過的那一份計畫',
      blocks: [
        { type: 'p', text: '`plan` 的最後有一段提醒：沒有用 `-out` 存下計畫，就不保證 `apply` 時做的是同一件事，因為兩個指令之間，設定檔或帳號都可能被別人改過。把計畫存成檔案，審查的是它，執行的也是它：' },
        { type: 'example', id: 'cld10-saved' },
        { type: 'p', text: '`terraform apply web.tfplan` 不再詢問，因為計畫檔代表已經看過的內容。同一份計畫不能用第二次：套用之後 state 已經改變，Terraform 會以 `Saved plan is stale` 拒絕。計畫檔裡同樣有資源的值，不要放進 Git。' },
        { type: 'p', text: '套用到一半也可能失敗，例如名稱重複、權限不足、超過帳號的上限。Terraform 不會把已經完成的部分復原：完成的留在帳號與 state 裡，相依於失敗資源的就不執行。修正原因之後再執行一次 `apply`，只會做剩下的部分，這就是上一課說的冪等。' },
        { type: 'p', text: '單一資源也可能只做到一半，例如固定 IP 已經配置，綁定到主機時卻失敗。真實的 Terraform 會把只建立了一部分的資源標成 tainted（受損），下一次計畫就把它刪掉重建。模擬環境沒有這一段：一個資源不是全部完成，就是完全沒有改變。所以在真實的帳號遇到失敗時，先看下一次的計畫，不要假設沒有留下東西。' },
      ],
    },
    {
      id: 'cld10-s-variables', title: '用變數區分環境',
      blocks: [
        { type: 'p', text: '測試環境與正式環境應該是同一份設定，只有幾個值不同。把會變的值宣告成變數：`variable` 區塊寫型別、說明與預設值，沒有預設值的變數就一定要給值；設定裡用 `var.名稱` 取用，在字串中間則寫 `${var.名稱}`。每個環境的值放在各自的 `.tfvars` 檔案：' },
        { type: 'example', id: 'cld10-variables' },
        { type: 'p', text: '`env` 沒有預設值，不給值就不能計畫，這是刻意的：忘記指定環境時應該停下來，而不是默默用某一個。`vm_type` 有預設值 micro-1，`dev.tfvars` 不寫就用它，`prod.tfvars` 則改成 std-2。同一個變數在很多地方都給了值時，後面的蓋過前面的：' },
        { type: 'table', head: ['順序', '來源', '適合放什麼'], rows: [
          ['1', '`default`', '大部分環境都適用的值'],
          ['2', '環境變數 `TF_VAR_名稱`', '自動化流程提供的值'],
          ['3', '`terraform.tfvars`、`*.auto.tfvars`（自動讀取）', '這個資料夾固定使用的值'],
          ['4', '`-var-file=檔案` 與 `-var 名稱=值`（依指令上的順序）', '這一次執行要用的環境'],
        ] },
        { type: 'callout', tone: 'warning', title: '一份 state 只代表一個環境', text: '範例的最後，套用 dev 之後改用 `prod.tfvars` 計畫，結果不是「多一套正式環境」，而是要把 web-dev 刪掉、換成 web-prod。因為 state 記著 `egret_vm.web` 就是 web-dev，換了變數就是改同一個資源。要讓兩個環境同時存在，每個環境要有自己的 state，例如放在不同的資料夾；CLD11 會說明做法。變數解決的是「值不同」，不是「各自獨立」。' },
      ],
    },
    {
      id: 'cld10-s-output', title: '輸出值，以及看懂錯誤訊息',
      blocks: [
        { type: 'p', text: '`output` 區塊把建立之後才知道的值交給人或其他程式。`terraform output` 列出全部，`-raw 名稱` 只印出值本身，沒有引號，適合放進腳本：' },
        { type: 'example', id: 'cld10-output' },
        { type: 'p', text: '出錯時，訊息會寫出檔案、行號、那一行的內容與原因。常見的有三種，下面是 `validate` 找得到的兩種，第三種在上一節的範例出現過：' },
        { type: 'example', id: 'cld10-errors' },
        { type: 'table', head: ['訊息', '原因', '做法'], rows: [
          ['`Missing required argument`', '少寫了必填的參數', '補上訊息裡的那個參數'],
          ['`Reference to undeclared resource`', '參照的資源不存在，多半是本地名稱打錯', '和 `resource` 的第二個區塊標籤逐字比對'],
          ['`No value for required variable`', '變數沒有預設值，也沒有給值', '加上 `-var-file` 或 `-var`'],
        ] },
        { type: 'p', text: '前兩種 `validate` 就能發現，不用連到帳號，所以很適合放進合併前的自動檢查：先用 `terraform init` 安裝 provider，`terraform fmt -check` 與 `terraform validate` 都通過，才進入人工審查計畫的步驟。' },
        { type: 'callout', tone: 'note', title: '模擬環境的範圍', text: '這裡的 Terraform 比照 1.17 版的指令、格式與錯誤訊息；白鷺雲、它的 provider 與版本是課程虛構的，不會連線。真實的 Terraform 還有迴圈（`count`、`for_each`）、模組、資料來源等語法，這裡用到會回報「模擬環境不支援」；模組留到 CLD11。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  terminal: {
    machines: [LAB, SITE, ENVS, WRITE, PLAN, HARDCODED, REMOVE],
    examples: [
      {
        id: 'cld10-blocks', title: 'provider 與第一個資源', machine: 'cld10-lab',
        description: '讀兩個設定檔，執行 init，看選定的 provider 版本。',
        steps: [
          { command: 'ls', output: "init-web.sh  keypair.tf  provider.tf" },
          { command: 'cat provider.tf keypair.tf', output: "terraform {\n  required_providers {\n    egret = {\n      source  = \"registry.example/shirasagi/egret\"\n      version = \"~> 1.4.0\"\n    }\n  }\n}\n\nprovider \"egret\" {\n  region = \"egret-north-1\"\n}\nresource \"egret_keypair\" \"mei\" {\n  name       = \"mei-laptop\"\n  public_key = file(\"~/.ssh/id_ed25519.pub\")\n}" },
          { command: "terraform init | grep '^- '", output: "- Finding registry.example/shirasagi/egret versions matching \"~> 1.4.0\"...\n- Installing registry.example/shirasagi/egret v1.4.2...\n- Installed registry.example/shirasagi/egret v1.4.2 (self-signed, key ID B39A147D38B92523)" },
          { command: 'head -n 6 .terraform.lock.hcl', output: "# This file is maintained automatically by \"terraform init\".\n# Manual edits may be lost in future updates.\n\nprovider \"registry.example/shirasagi/egret\" {\n  version     = \"1.4.2\"\n  constraints = \"~> 1.4.0\"" },
        ],
      },
      {
        id: 'cld10-first', title: '寫網站主機與固定 IP，從檢查到套用', machine: 'cld10-lab',
        description: '把虛擬機、固定 IP 與輸出值寫進 web.tf；排版、檢查、計畫、套用，再用 curl 確認首頁。',
        steps: [
          { command: WRITE_WEB, output: "" },
          { command: "terraform init | grep 'Installed'", output: "- Installed registry.example/shirasagi/egret v1.4.2 (self-signed, key ID B39A147D38B92523)" },
          { command: 'terraform fmt', output: "" },
          { command: 'terraform validate', output: "Success! The configuration is valid.\n" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_keypair.mei will be created\n  # egret_static_ip.web will be created\n  # egret_vm.web will be created\nPlan: 3 to add, 0 to change, 0 to destroy." },
          { command: `${APPLY} | grep -vE '^ |^$' | tail -n 10`, output: "Changes to Outputs:\negret_keypair.mei: Creating...\negret_keypair.mei: Creation complete after 0s [id=mei-laptop]\negret_vm.web: Creating...\negret_vm.web: Creation complete after 0s [id=vm-0001]\negret_static_ip.web: Creating...\negret_static_ip.web: Creation complete after 0s [id=198.51.100.20]\nApply complete! Resources: 3 added, 0 changed, 0 destroyed.\nOutputs:\nsite_ip = \"198.51.100.20\"" },
          { command: 'curl -s http://$(terraform output -raw site_ip)/', output: "<h1>Lighthouse Books</h1>" },
        ],
      },
      {
        id: 'cld10-signs', title: '改標籤、改機型、換映像、拿掉固定 IP', machine: 'cld10-site',
        description: '每次只改一個地方，看計畫的動作與摘要；都沒有套用。',
        steps: [
          { command: "sed -i 's/env = \"prod\"/env = \"live\"/' web.tf", output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_vm.web will be updated in-place\nPlan: 0 to add, 1 to change, 0 to destroy." },
          { command: "sed -i 's/env = \"live\"/env = \"prod\"/; s/std-2/std-4/' web.tf", output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_vm.web will be updated in-place\nPlan: 0 to add, 1 to change, 0 to destroy." },
          { command: "sed -i 's/std-4/std-2/; s/ubuntu-24.04/ubuntu-22.04/' web.tf", output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_static_ip.web will be updated in-place\n  # egret_vm.web must be replaced\n      ~ image      = \"ubuntu-24.04\" -> \"ubuntu-22.04\" # forces replacement\nPlan: 1 to add, 1 to change, 1 to destroy." },
          { command: "sed -i 's/ubuntu-22.04/ubuntu-24.04/; /static_ip/,$d' web.tf", output: "" },
          { command: 'rm outputs.tf', output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_static_ip.web will be destroyed\n  # (because egret_static_ip.web is not in configuration)\nPlan: 0 to add, 0 to change, 1 to destroy." },
        ],
      },
      {
        id: 'cld10-saved', title: '存下計畫，再執行它', machine: 'cld10-site',
        description: '換機型的計畫存成 web.tfplan 並套用；第二次使用同一份計畫被拒絕。',
        steps: [
          { command: "sed -i 's/std-2/std-4/' web.tf", output: "" },
          { command: 'terraform plan -out=web.tfplan | tail -n 5', output: "\nSaved the plan to: web.tfplan\n\nTo perform exactly these actions, run the following command to apply:\n    terraform apply \"web.tfplan\"" },
          { command: `terraform show web.tfplan | ${SUMMARY}`, output: "  # egret_vm.web will be updated in-place\nPlan: 0 to add, 1 to change, 0 to destroy." },
          { command: 'terraform apply web.tfplan', output: "egret_vm.web: Modifying... [id=vm-0001]\negret_vm.web: Modifications complete after 0s [id=vm-0001]\n\nApply complete! Resources: 0 added, 1 changed, 0 destroyed.\n\nOutputs:\n\nsite_ip = \"198.51.100.20\"" },
          { command: 'terraform apply web.tfplan', output: "╷\n│ Error: Saved plan is stale\n│ \n│ The given plan file can no longer be applied because the state was changed\n│ by another operation after the plan was created.\n╵" },
        ],
      },
      {
        id: 'cld10-variables', title: '同一份設定，兩個環境的值', machine: 'cld10-env',
        description: '看變數的宣告與兩個 .tfvars；沒有給值會報錯；套用 dev 之後，用 prod 的值計畫會重建同一台主機。',
        steps: [
          { command: 'cat variables.tf', output: "variable \"env\" {\n  type        = string\n  description = \"環境名稱：dev 或 prod\"\n}\n\nvariable \"vm_type\" {\n  type        = string\n  default     = \"micro-1\"\n  description = \"網站主機的機型\"\n}" },
          { command: 'cat main.tf', output: "resource \"egret_keypair\" \"mei\" {\n  name       = \"mei-laptop\"\n  public_key = file(\"~/.ssh/id_ed25519.pub\")\n}\n\nresource \"egret_vm\" \"web\" {\n  name      = \"web-${var.env}\"\n  image     = \"ubuntu-24.04\"\n  type      = var.vm_type\n  key       = egret_keypair.mei.name\n  user_data = file(\"init-web.sh\")\n  tags = {\n    env = var.env\n  }\n}" },
          { command: 'head dev.tfvars prod.tfvars', output: "==> dev.tfvars <==\nenv = \"dev\"\n\n==> prod.tfvars <==\nenv     = \"prod\"\nvm_type = \"std-2\"" },
          { command: QUIET_INIT, output: "" },
          { command: 'terraform plan', output: "╷\n│ Error: No value for required variable\n│ \n│   on variables.tf line 1:\n│    1: variable \"env\" {\n│ \n│ The root module input variable \"env\" is not set, and has no default value.\n│ Use a -var or -var-file command line argument to provide a value for this\n│ variable.\n╵\n（真正的 terraform 會在終端機詢問 env 的值；模擬環境沒有鍵盤，請用 -var、-var-file 或 terraform.tfvars 給值）" },
          { command: `terraform apply -auto-approve -var-file=dev.tfvars | tail -n 1`, output: "Apply complete! Resources: 2 added, 0 changed, 0 destroyed." },
          { command: 'egret vm list', output: "ID       NAME     TYPE     IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-dev  micro-1  ubuntu-24.04  running  203.0.113.10  10.0.1.11" },
          { command: `terraform plan -var-file=prod.tfvars | grep -E '^  # |forces replacement| type |^Plan'`, output: "  # egret_vm.web must be replaced\n      ~ name       = \"web-dev\" -> \"web-prod\" # forces replacement\n      ~ type       = \"micro-1\" -> \"std-2\"\nPlan: 1 to add, 0 to change, 1 to destroy." },
        ],
      },
      {
        id: 'cld10-output', title: '讀輸出值', machine: 'cld10-site',
        description: '列出全部的輸出值，再取出單一的值放進其他指令。',
        steps: [
          { command: 'cat outputs.tf', output: "output \"site_ip\" {\n  value       = egret_static_ip.web.address\n  description = \"網站的固定 IP\"\n}" },
          { command: 'terraform output', output: "site_ip = \"198.51.100.20\"" },
          { command: 'terraform output -raw site_ip', output: "198.51.100.20" },
          { command: 'curl -sI http://$(terraform output -raw site_ip)/ | head -n 1', output: "HTTP/1.1 200 OK" },
        ],
      },
      {
        id: 'cld10-errors', title: '兩種 validate 找得到的錯誤', machine: 'cld10-site',
        description: '刪掉必填的 image，再把參照的名稱打錯。',
        steps: [
          { command: "sed -i '/image/d; s/egret_keypair.mei/egret_keypair.may/' web.tf", output: "" },
          { command: 'terraform validate', output: "╷\n│ Error: Missing required argument\n│ \n│   on web.tf line 1, in resource \"egret_vm\" \"web\":\n│    1: resource \"egret_vm\" \"web\" {\n│ \n│ The argument \"image\" is required, but no definition was found.\n╵\n╷\n│ Error: Reference to undeclared resource\n│ \n│   on web.tf line 4, in resource \"egret_vm\" \"web\":\n│    4:   key       = egret_keypair.may.name\n│ \n│ A managed resource \"egret_keypair\" \"may\" has not been declared in the root\n│ module.\n╵" },
        ],
      },
    ],
    exercises: [
      {
        id: 'cld10-ex-write', title: '寫出網站主機與固定 IP', machine: 'cld10-write-lab',
        statement: '`~/infra` 已經有 `provider.tf`、`keypair.tf` 與初始化腳本 `init-web.sh`，帳號是空的。請新增 `web.tf`，描述：（1）一台虛擬機，本地名稱 `web`，名稱 `web-1`、映像 `ubuntu-24.04`、機型 `std-2`、標籤 `env = "prod"`，金鑰對參照 `keypair.tf` 的資源，初始化腳本用 `file("init-web.sh")`；（2）一個固定 IP，本地名稱 `web`，參照這台虛擬機；（3）一個輸出值 `site_ip`，內容是固定 IP 的 `address`。套用之後網站首頁要有回應，`terraform plan` 沒有變更。',
        checks: [
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', image: 'ubuntu-24.04', key: 'mei-laptop', staticIp: true, userData: 'succeeded', http: { path: '/', status: 200, body: 'Lighthouse Books' } },
          { kind: 'tf-config', dir: INFRA, address: 'egret_vm.web', argument: 'key', uses: 'egret_keypair.mei.name' },
          { kind: 'tf-config', dir: INFRA, address: 'egret_static_ip.web', argument: 'vm', uses: 'egret_vm.web.id' },
          { kind: 'tf-config', dir: INFRA, address: 'output.site_ip', argument: 'value', uses: 'egret_static_ip.web.address' },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.web', attributes: { tags: { env: 'prod' } } },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: [WRITE_WEB, QUIET_INIT, 'terraform validate', `terraform plan | ${SUMMARY}`, APPLY, 'terraform plan'],
        mistakes: [
          { commands: [WRITE_WEB, QUIET_INIT, 'terraform plan'], why: '只有計畫，沒有套用：帳號裡還是空的' },
          { commands: [heredoc('web.tf', `${web('"std-2"')}\n${ADDRESS.replace('egret_vm.web.id', '"web-1"')}\n${SITE_IP}`), QUIET_INIT, APPLY], why: '把名稱抄進固定 IP：Terraform 看不出它要等虛擬機，先去建立固定 IP，結果找不到 web-1' },
          { commands: [heredoc('web.tf', `${web('"std-2"').replace('egret_keypair.mei.name', '"mei-laptop"')}\n${ADDRESS}\n${SITE_IP}`), QUIET_INIT, APPLY], why: '金鑰對的名稱寫死了：這次剛好會成功，但設定裡看不出虛擬機需要那組金鑰對' },
          { commands: [WRITE_WEB, APPLY], why: '新的資料夾還沒有 terraform init：provider 沒有安裝，validate、plan、apply 都不能執行' },
          { commands: ['egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub', 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh --tag env=prod'], why: '用 egret 建立的主機不在設定檔，也不在 state；之後 Terraform 想建立同名的資源還會失敗' },
        ],
        hints: [
          '虛擬機的開頭是 `resource "egret_vm" "web" {`，裡面六個參數：`name`、`image`、`type`、`key`、`user_data`、`tags`。`tags` 的值是另一組大括號。',
          '參照不加引號：`key = egret_keypair.mei.name`、`vm = egret_vm.web.id`、`value = egret_static_ip.web.address`。',
          '寫完先 `terraform init`，再 `terraform validate`：訊息會指出第幾行少了什麼。通過之後 `terraform apply -auto-approve`。',
        ],
        explanation: '三個資源靠兩個參照連在一起：虛擬機用了金鑰對的 `name`，固定 IP 用了虛擬機的 `id`，所以建立的順序是金鑰對、虛擬機、固定 IP，檔案裡怎麼排都一樣。`id` 要等虛擬機建立之後才知道，計畫裡寫成 `(known after apply)`。輸出值取自固定 IP，而不是虛擬機的 `public_ip`，因為主機將來重建時，固定 IP 會改綁到新的主機，網址不用換。',
      },
      {
        id: 'cld10-ex-plan', title: '升級機型，但不能重建主機', machine: 'cld10-plan-lab',
        statement: '同事改好了 `web.tf`，說是「把 web-1 升級成 std-4」，請你審查後套用。web-1 的磁碟上有還沒備份的 `/srv/orders.csv`，所以主機不可以被重建。請先看計畫：它除了升級機型，還會做什麼、是哪一個參數造成的？修正 `web.tf`，讓計畫只剩原地修改，再套用。完成後 web-1 要是 std-4、仍然是原來的那一台、訂單檔還在，`terraform plan` 沒有變更。（映像的升級另外安排。）',
        checks: [
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-4', image: 'ubuntu-22.04', staticIp: true, file: { path: '/srv/orders.csv', contains: '1043' } },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.web', attributes: { id: 'vm-0001', type: 'std-4' } },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: [`terraform plan | ${SUMMARY}`, KEEP_IMAGE, `terraform plan | ${SUMMARY}`, APPLY, 'terraform plan'],
        variants: [{ label: '帳號裡還有一台別人的測試機', files: [], cloud: cloudOf([OLD_WEB, vm('kai-test', 'micro-1')]) }],
        mistakes: [
          { commands: [APPLY], why: '沒有看計畫就套用：主機被刪掉重建，機型對了，訂單檔沒有了' },
          { commands: [KEEP_IMAGE, "sed -i 's/std-4/std-2/' web.tf", APPLY], why: '把所有修改都還原：主機沒有重建，但也沒有升級' },
          { commands: ['egret vm stop web-1', 'egret vm resize web-1 --type std-4', 'egret vm start web-1'], why: '手動升級避開了重建，設定檔裡的映像卻還是 24.04：下一個人套用時主機照樣會被刪掉' },
          { commands: [KEEP_IMAGE, `terraform plan | ${SUMMARY}`], why: '設定改對了，但還沒有套用，web-1 還是 std-2' },
        ],
        hints: [
          '計畫的摘要裡 `to destroy` 不是 0。用 `terraform plan | grep "forces replacement"` 找出是哪一行造成的。',
          '箭頭左邊是現在的映像，右邊是設定檔寫的。這次不換映像，就讓設定檔寫現在的值。',
          '`sed -i \'s/ubuntu-24.04/ubuntu-22.04/\' web.tf`，再看一次計畫：應該是 `0 to add, 1 to change, 0 to destroy`。',
        ],
        explanation: '計畫寫著 `egret_vm.web must be replaced`，`# forces replacement` 標在 `image` 後面：同事順手把映像從 ubuntu-22.04 改成 ubuntu-24.04，而映像只能在建立時決定。改回現在的映像之後，剩下的 `type` 可以原地修改，過程是停機、換機型、啟動，磁碟不動，所以 ID 還是 vm-0001，訂單檔也在。這個練習也說明為什麼程式碼的差異與計畫要一起審查：差異只有兩行，看起來一樣輕微，計畫才看得出其中一行會刪掉主機。',
      },
      {
        id: 'cld10-ex-variables', title: '把寫死的值換成變數', machine: 'cld10-vars-lab',
        statement: '`main.tf` 只能建立測試環境，因為名稱、機型與標籤都寫死了。請改成用變數：（1）`variables.tf` 宣告 `env`（字串，沒有預設值）與 `vm_type`（字串，預設 `micro-1`）；（2）`main.tf` 的虛擬機名稱改成 `web-` 加上環境名稱，機型用 `vm_type`，標籤 `env` 用 `env`；（3）`dev.tfvars` 設定 `env` 為 `dev`，`prod.tfvars` 設定 `env` 為 `prod`、`vm_type` 為 `std-2`。只套用 dev：`terraform apply -auto-approve -var-file=dev.tfvars`。最後用 `terraform plan -var-file=prod.tfvars` 確認正式環境的名稱與機型，但不要套用它。',
        checks: [
          { kind: 'tf-config', dir: INFRA, address: 'egret_vm.web', argument: 'name', uses: 'var.env' },
          { kind: 'tf-config', dir: INFRA, address: 'egret_vm.web', argument: 'type', uses: 'var.vm_type' },
          { kind: 'tf-config', dir: INFRA, address: 'egret_vm.web', argument: 'tags', uses: 'var.env' },
          { kind: 'cloud-vm', name: 'web-dev', status: 'running', type: 'micro-1', http: { path: '/', status: 200 } },
          { kind: 'tf-plan', dir: INFRA, varFile: 'dev.tfvars' },
          { kind: 'tf-plan', dir: INFRA, varFile: 'prod.tfvars', replace: 1, planned: { address: 'egret_vm.web', attributes: { name: 'web-prod', type: 'std-2', tags: { env: 'prod' } } } },
        ],
        solution: [DECLARE, WITH_VARIABLES, DEV_FILE, PROD_FILE, QUIET_INIT, 'terraform validate', 'terraform apply -auto-approve -var-file=dev.tfvars', PROD_PLAN],
        mistakes: [
          { commands: [DECLARE, WITH_VARIABLES, DEV_FILE, PROD_FILE, QUIET_INIT, APPLY], why: '沒有用 -var-file 指定環境：env 沒有預設值，所以停在 No value for required variable' },
          { commands: [DECLARE, WITH_VARIABLES, DEV_FILE, PROD_FILE, QUIET_INIT, 'terraform apply -auto-approve -var-file=dev.tfvars', 'terraform apply -auto-approve -var-file=prod.tfvars'], why: '把 prod 也套用在同一份 state：web-dev 被刪掉換成 web-prod，測試環境不見了' },
          { commands: [DECLARE, DEV_FILE, PROD_FILE, QUIET_INIT, 'terraform apply -auto-approve -var-file=dev.tfvars'], why: '宣告了變數，main.tf 卻沒有用它：不管給什麼值，名稱都是 web-dev' },
          { commands: [DECLARE, WITH_VARIABLES, DEV_FILE, `printf 'env = "prod"\\n' > prod.tfvars`, QUIET_INIT, 'terraform apply -auto-approve -var-file=dev.tfvars', PROD_PLAN], why: 'prod.tfvars 沒有寫 vm_type：正式環境會用預設的 micro-1，計畫裡的名稱與標籤會變，機型卻沒有變成 std-2' },
        ],
        hints: [
          '宣告的形式是 `variable "env" {`、`type = string`、`}`；預設值寫 `default = "micro-1"`。',
          '字串中間放變數：`name = "web-${var.env}"`。整個值就是變數時不用引號：`type = var.vm_type`。',
          '`.tfvars` 一行一個 `名稱 = 值`，字串要有引號，例如 `printf \'env = "dev"\\n\' > dev.tfvars`。',
        ],
        explanation: '設定檔現在描述的是「一個環境該有什麼」，`dev.tfvars` 與 `prod.tfvars` 才說是哪一個環境。`env` 刻意不給預設值，忘記指定時會停下來。最後的計畫顯示名稱要從 web-dev 變成 web-prod、機型從 micro-1 變成 std-2，而且是重建：同一份 state 裡，`egret_vm.web` 只能是一台主機。所以這個資料夾只能拿來管理 dev；正式環境用同一份設定、另一份 state，這是 CLD11 的內容。',
      },
      {
        id: 'cld10-ex-remove', title: '刪除一台不再使用的主機', machine: 'cld10-remove-lab',
        statement: '報表主機 report-1 已經停用，每小時還在計費。請從設定移除它，並用 Terraform 刪除這一台，網站 web-1 與它的固定 IP 不能受影響，`outputs.tf` 裡網站的輸出值 `site_ip` 也要保留。刪掉一個資源之後，其他檔案可能還參照著它：`terraform validate` 會指出是哪一行。套用前確認計畫只有 1 個刪除。完成後 `terraform plan` 沒有變更。',
        checks: [
          { kind: 'cloud-vm', name: 'report-1', status: 'terminated' },
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', staticIp: true, http: { path: '/', status: 200, body: 'Lighthouse Books' } },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.report', absent: true },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.web', attributes: { id: 'vm-0001' } },
          { kind: 'tf-config', dir: INFRA, address: 'output.site_ip', argument: 'value', uses: 'egret_static_ip.web.address' },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: ['grep -n report *.tf', 'rm report.tf', ONLY_SITE, 'terraform validate', `terraform plan | ${SUMMARY}`, APPLY, 'terraform plan'],
        mistakes: [
          { commands: ['rm report.tf', 'terraform validate', APPLY], why: 'outputs.tf 還參照著 egret_vm.report：設定有錯誤，計畫與套用都不會執行' },
          { commands: ['terraform destroy -auto-approve'], why: 'destroy 刪除這份設定管理的所有資源，網站與固定 IP 也沒有了' },
          { commands: ['egret vm terminate report-1'], why: '主機刪掉了，設定檔還說要有這台：下一次套用會把它建回來' },
          { commands: ['rm report.tf', 'rm outputs.tf', APPLY], why: '把整個 outputs.tf 刪掉，網站的 site_ip 也不見了；只要移除 report_ip 那一段' },
          { commands: ['rm report.tf', ONLY_SITE, 'terraform plan'], why: '設定改好了，但沒有套用，report-1 還在計費' },
        ],
        hints: [
          'report-1 的設定全部在 `report.tf`，可以整個檔案刪掉。',
          '`validate` 會說 `outputs.tf` 的 `report_ip` 參照了不存在的資源：移除那個 `output` 區塊，保留 `site_ip`。可以用 `sed -i \'/report_ip/,$d\' outputs.tf`。',
          '`terraform plan` 的摘要應該是 `0 to add, 0 to change, 1 to destroy`，再 `terraform apply -auto-approve`。',
        ],
        explanation: '要刪除一個資源，做法是讓設定檔不再描述它：計畫比較之後得到 `egret_vm.report will be destroyed`，原因是設定裡已經沒有這個資源。`validate` 先擋下忘記清理的參照，避免留下壞掉的輸出值。`terraform destroy` 的範圍是整份設定，適合拆掉整個測試環境，不適合只拿掉其中一台；直接用 `egret` 終止則會造成漂移，下一次套用又建回來。',
      },
    ],
  },
  quiz: [
    {
      id: 'cld10-q1', prompt: '設定檔寫著 `resource "egret_vm" "web" { name = "web-1" … }`。固定 IP 的設定要參照這台主機的 ID，正確的寫法是哪一個？',
      options: ['`vm = "web-1"`', '`vm = web.id`', '`vm = egret_vm.web.id`', '`vm = egret_vm.web-1.id`'],
      answer: 2,
      explanation: '參照的形式是「種類.本地名稱.屬性」，本地名稱是第二個區塊標籤 `web`，不是雲端上的名稱 web-1。寫成 `"web-1"` 只是一段文字，Terraform 看不出相依關係；少了種類的 `web.id` 沒有意義。',
    },
    {
      id: 'cld10-q2', prompt: '計畫的摘要是 `Plan: 1 to add, 1 to change, 1 to destroy.`，而你只打算升級一台主機的機型。套用之前最該做什麼？',
      options: ['找出標著 `# forces replacement` 的參數，確認為什麼主機要重建', '直接套用，數字加起來是 3 代表三個步驟', '執行 `terraform destroy`，再重新套用', '刪掉 state，讓計畫重新計算'],
      answer: 0,
      explanation: '升級機型應該是原地修改，`to destroy` 不該是 1。有某個參數造成重建，而重建會失去磁碟上的資料，所以要先找出那個參數，判斷是不是誤改。這三個數字是新增、修改、刪除的資源數，重建的主機同時算在新增與刪除裡，不是三個步驟；destroy 與刪 state 都只會讓情況更糟。',
    },
    {
      id: 'cld10-q3', prompt: '`web.tf` 先寫固定 IP，再寫虛擬機，固定 IP 參照虛擬機的 ID。`terraform apply` 會怎麼做？',
      options: ['失敗，因為要先寫被參照的資源', '依照檔案的順序，先建立固定 IP', '兩個同時建立，再補上綁定', '先建立虛擬機，再建立固定 IP，因為參照決定了先後'],
      answer: 3,
      explanation: '設定檔描述的是結果，順序由相依關係決定：固定 IP 需要虛擬機的 ID，所以虛擬機先建立。檔案裡的先後、放在哪一個 `.tf` 檔案都沒有影響。刪除時則相反，先處理固定 IP，再刪虛擬機。',
    },
    {
      id: 'cld10-q4', prompt: '`variable "env"` 沒有寫 `default`。在自動化流程裡執行 `terraform plan -input=false`，也沒有用任何方式給值，會發生什麼？',
      options: ['`env` 是空字串，照常計畫', '以 `No value for required variable` 失敗', '使用上一次套用時的值', '自動讀取 `prod.tfvars`'],
      answer: 1,
      explanation: '沒有預設值的變數是必填的，沒有給值就不能計畫，這可以避免在沒說清楚環境的時候動到資源。Terraform 不會沿用上一次的值；會自動讀取的只有 `terraform.tfvars` 與 `*.auto.tfvars`，`prod.tfvars` 要用 `-var-file` 指定。',
    },
    {
      id: 'cld10-q5', prompt: '同一個資料夾先用 `dev.tfvars` 套用，建立了 web-dev。接著用 `prod.tfvars` 套用，名稱會變成 web-prod。結果是什麼？',
      options: ['web-dev 與 web-prod 同時存在', '失敗，因為一個資料夾只能有一個 `.tfvars`', 'web-dev 被刪除，換成 web-prod', '什麼都不會發生，因為資源已經存在'],
      answer: 2,
      explanation: 'state 記著 `egret_vm.web` 就是 web-dev，換一組變數等於修改同一個資源，而名稱不能原地修改，所以是先刪除再建立。要讓兩個環境並存，需要各自的 state；變數只負責提供不同的值。',
    },
    {
      id: 'cld10-q6', prompt: '`terraform apply` 建立三個資源時，第二個因為名稱已經被用掉而失敗，第三個相依於第二個。帳號與 state 現在是什麼情況？',
      options: ['第一個已經建立並記在 state，第二、第三個沒有', '三個都沒有，Terraform 會自動復原', '第一與第三個已經建立', '第一個已經建立，但 state 是空的，要手動刪除'],
      answer: 0,
      explanation: 'Terraform 不會自動復原：完成的部分留在帳號，也記在 state；相依於失敗資源的就不執行。修正名稱之後再套用一次，計畫只會新增剩下的兩個。',
    },
    {
      id: 'cld10-q7', prompt: '部署腳本需要網站的 IP，要放進 `curl http://…/` 裡。最合適的做法是什麼？',
      options: ['從 `terraform.tfstate` 裡用 `grep` 找出來', '把目前的 IP 寫死在腳本裡', '解析 `terraform plan` 的輸出', '宣告 `output`，用 `terraform output -raw 名稱` 取值'],
      answer: 3,
      explanation: '輸出值是設定對外提供的資料，`-raw` 只印出值本身，可以直接放進其他指令。state 的格式是 Terraform 內部使用的，裡面還有其他敏感的值；寫死的 IP 換掉之後，腳本就連不到網站；`plan` 的輸出是給人看的，不一定會列出需要的值。',
    },
    {
      id: 'cld10-q8', prompt: '要刪除設定裡的其中一台虛擬機，其他資源都保留。應該怎麼做？',
      options: ['執行 `terraform destroy`', '移除它的 `resource` 區塊與對它的參照，確認計畫只刪一個，再套用', '在雲端主控台刪除它，設定檔不用改', '把它從 `terraform.tfstate` 裡刪掉，再套用'],
      answer: 1,
      explanation: '設定檔不再描述它，計畫就會刪除它。`destroy` 會刪除整份設定管理的資源；只在主控台刪除，下一次套用會把它建回來；從 state 刪掉則讓 Terraform 忘記它，主機繼續存在並計費，而設定裡還有它的話，又會想再建立一台。',
    },
  ],
};
