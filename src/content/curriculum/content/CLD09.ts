import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalCloud, TerminalCloudVm } from '@/lib/terminal/egret-lesson';
import type { TerminalGitCommit } from '@/lib/terminal/git-lesson';
import { keyPair } from '@/lib/terminal/ssh';
import { lockText, pluginFile, stateText } from '@/lib/terminal/tf-state';
import type { LessonContent } from '../schema';

/*
 * CLD09 基礎設施即程式碼 (CLD-4, terminal-sim; the blueprint's pipeline-diagram activity as terminal content). A terminal
 * lesson on the terraform profile (engine stage E42, docs/curriculum/CLD0_E42_TERRAFORM.md) over E41's made-up 白鷺雲
 * account lighthouse-dev: 梅 of the bookshop 「燈塔書房」 moves web-1 from commands typed by hand to a folder ~/infra with
 * a Terraform configuration. Taught: what hand-made servers cost (nobody knows how they were made, two of them differ, none
 * can be made again); imperative steps against a declared end state; idempotence (the second apply has nothing to do);
 * configuration drift (someone resizes web-1 with egret: the plan finds it, what the state does not know it does not find),
 * -detailed-exitcode for a nightly check; code review with Git (the diff and the plan together) and what never goes into
 * Git (.terraform/, the state: it keeps values in plain text); an environment that can be built again and what code does not
 * bring back (data on the disk, steps done by hand over ssh). Reading the configuration is enough here: writing HCL,
 * variables and the order of resources are CLD10's. Every transcript output was produced by replaying it on the engine.
 * The exercises start from a folder that was applied before: its state file is built here with the engine's own writer and
 * matches the seeded account (tests/cloud-capability.test.ts replays a plan on each of them).
 */

const HOME = '/home/mei', INFRA = `${HOME}/infra`;
const dir = (path: string, owner = 'mei', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner: 'mei', content });

/** Mei's key: what ssh-keygen makes on mei-laptop (keySeed cld09-mei). */
const KEY = keyPair(`cld09-mei:mei:${HOME}/.ssh/id_ed25519`, 'mei@mei-laptop');
const HOME_FILES = [dir('/home', 'root'), dir(HOME, 'mei', 0o750), dir(`${HOME}/.ssh`, 'mei', 0o700),
  file(`${HOME}/.ssh/id_ed25519`, KEY.privateText, 0o600), file(`${HOME}/.ssh/id_ed25519.pub`, `${KEY.publicLine}\n`)];
const MEI_KEY = { name: 'mei-laptop', publicKey: `${HOME}/.ssh/id_ed25519.pub` };
const ACCOUNT = 'lighthouse-dev';

const script = (...lines: string[]) => ['#!/bin/bash', 'set -e', ...lines, ''].join('\n');
const HOME_PAGE = 'echo "<h1>Lighthouse Books web-1</h1>" > /var/www/html/index.html';
const INIT = script('apt install -y nginx', HOME_PAGE);
const CREATE = script('egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub',
  'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh --tag owner=mei');
const MAIN = `terraform {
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

resource "egret_keypair" "mei" {
  name       = "mei-laptop"
  public_key = file("~/.ssh/id_ed25519.pub")
}

resource "egret_vm" "web" {
  name      = "web-1"
  image     = "ubuntu-24.04"
  type      = "std-2"
  key       = egret_keypair.mei.name
  user_data = file("init-web.sh")
  tags = {
    owner = "mei"
  }
}

output "web_ip" {
  value = egret_vm.web.public_ip
}
`;
const IGNORE = '.terraform/\nterraform.tfstate\nterraform.tfstate.*\n';

const vm = (name: string, type: string, more: Partial<TerminalCloudVm> = {}): TerminalCloudVm => ({ name, type, image: 'ubuntu-24.04', key: 'mei-laptop', ...more });
const WEB = vm('web-1', 'std-2', { userData: INIT, tags: { owner: 'mei' } });
const cloudOf = (...vms: TerminalCloudVm[]): TerminalCloud => ({ account: ACCOUNT, keypairs: [MEI_KEY], vms });

/** The folder after an earlier terraform apply: the provider, the lock file and the state with the key pair and web-1 (vm-0001). */
const APPLIED = [dir(`${INFRA}/.terraform`), ...pluginFile('1.4.2').split('/').slice(1, -1).map((_, i, all) => dir(`${INFRA}/.terraform/${all.slice(0, i + 1).join('/')}`)),
  file(`${INFRA}/${pluginFile('1.4.2')}`, '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n', 0o755),
  file(`${INFRA}/terraform.tfstate`, stateText({
    serial: 1, lineage: '5d0c1f4e-7a26-4b93-9e58-3f2a6c81d704', outputs: { web_ip: '203.0.113.10' },
    resources: [
      { address: 'egret_keypair.mei', type: 'egret_keypair', name: 'mei', dependencies: [], attrs: { id: 'mei-laptop', name: 'mei-laptop', public_key: `${KEY.publicLine}\n`, fingerprint: KEY.fingerprint } },
      { address: 'egret_vm.web', type: 'egret_vm', name: 'web', dependencies: ['egret_keypair.mei'], attrs: {
        id: 'vm-0001', name: 'web-1', image: 'ubuntu-24.04', type: 'std-2', key: 'mei-laptop', user_data: INIT, disk_size: 20, keep_disk: false, tags: { owner: 'mei' }, private_ip: '10.0.1.11', public_ip: '203.0.113.10', status: 'running' } },
    ],
  }))];
const LOCK = lockText('1.4.2', '~> 1.4.0');
const CODE = [file(`${INFRA}/init-web.sh`, INIT), file(`${INFRA}/main.tf`, MAIN)];
const COMMIT: TerminalGitCommit = { id: 'first', message: 'Describe web-1 as code', time: '2026-12-10 03:00:00', files: { '.terraform.lock.hcl': LOCK, 'init-web.sh': INIT, 'main.tf': MAIN } };

const laptop = (id: string, title: string, files: TerminalFile[], cloud: TerminalCloud, more: Partial<TerminalMachine> = {}): TerminalMachine => ({
  id, title, user: 'mei', host: 'mei-laptop', cwd: INFRA, profile: 'terraform', address: '192.168.1.20', keySeed: 'cld09-mei',
  now: '2026-12-15 10:00:00', boot: '2026-12-15 08:00:00', files: [...HOME_FILES, dir(INFRA), ...files], cloud, ...more,
});
const repository: Partial<TerminalMachine> = { git: { user: { name: 'Mei', email: 'mei@lighthouse.example' }, commits: [COMMIT], repos: [{ path: INFRA, branches: { main: 'first' } }] } };
/** The same repository after the review exercise's lesson was learned: a second commit has the .gitignore. */
const ignoring: Partial<TerminalMachine> = { git: { ...repository.git, commits: [COMMIT, { id: 'ignore', message: 'Keep the state out of Git', time: '2026-12-11 02:00:00', parents: ['first'], files: { '.gitignore': IGNORE } }], repos: [{ path: INFRA, branches: { main: 'ignore' } }] } };

/** The sections' machines: two servers made by hand; the empty account with the script and the configuration; the applied folder in Git. */
const HAND = laptop('cld09-hand', '梅的筆電 mei-laptop（帳號裡有兩台手動建立的網站主機）', [], cloudOf(WEB, vm('web-2', 'mem-2', { image: 'ubuntu-22.04', userData: script('apt install -y nginx', 'echo "<h1>Lighthouse Books web-2</h1>" > /var/www/html/index.html') })));
const LAB = laptop('cld09-lab', '梅的筆電 mei-laptop（~/infra 裡有腳本與 Terraform 設定，帳號是空的）', [file(`${INFRA}/create-web.sh`, CREATE, 0o755), ...CODE], { account: ACCOUNT });
const TEAM = laptop('cld09-team', '梅的筆電 mei-laptop（~/infra 在 Git 裡，web-1 已經套用過）', APPLIED, cloudOf(WEB), repository);

/** The exercises' machines. The account of 「drift」 was changed by hand after the last apply. */
const DRIFT = laptop('cld09-drift-lab', '梅的筆電 mei-laptop（帳單變高了，有人改過 web-1）', APPLIED, cloudOf({ ...WEB, type: 'std-4' }), repository);
const REVIEW = laptop('cld09-review-lab', '梅的筆電 mei-laptop（~/infra 在 Git 裡，還沒有 .gitignore）', APPLIED, cloudOf(WEB), repository);
const EVENTS = '<h1>Winter reading night 12/20</h1>';
const byHand = { ...WEB, files: [{ path: '/var/www/html/events.html', kind: 'file' as const, mode: 0o644, owner: 'root', content: `${EVENTS}\n` }] };
const REBUILD = laptop('cld09-rebuild-lab', '梅的筆電 mei-laptop（web-1 上有一個手動放上去的活動頁）', APPLIED, cloudOf(byHand), ignoring);

const SSH = 'ssh -o StrictHostKeyChecking=accept-new';
const QUIET_INIT = 'terraform init > /dev/null';
const APPLY = 'terraform apply -auto-approve';
const IGNORE_COMMAND = `printf '${IGNORE.replaceAll('\n', '\\n')}' > .gitignore`;
const TO_STD4 = "sed -i 's/std-2/std-4/' main.tf";
const ADD_EVENTS = `echo 'echo "${EVENTS}" > /var/www/html/events.html' >> init-web.sh`;
const COMMIT_EVENTS = "git commit -am 'Write the events page on the first boot'";

export const CLD09: LessonContent = {
  lessonId: 'CLD09',
  motivation: '燈塔書房的 web-1 是梅當初用十幾個指令建立起來的，途中順手改了什麼，現在沒有人說得出來。上個月同事為了應付促銷，在命令列把它換成大一倍的機型，促銷結束後忘了改回來，月底帳單才發現；想再開一台一模一樣的測試機時，開出來的主機又和 web-1 差了好幾處。這些問題的共同原因，是「主機應該長什麼樣子」只存在某個人的記憶與指令歷史裡。這一課把它寫進檔案：用 Terraform 的設定檔描述要有哪些資源，讓工具比較「設定」與「實際」的差別，再決定要不要改。你會看到同一份設定執行第二次什麼都不會發生、有人私下改過時計畫會指出來，也會看到哪些東西就算寫成程式碼也救不回來。',
  sections: [
    {
      id: 'cld09-s-hand', title: '手動設定留下的問題',
      blocks: [
        { type: 'p', text: 'CLD03 用 `egret` 一行一行建立虛擬機。開一台試用機，這樣最快；但是正式在用的主機會活好幾年，會有很多人經手。下面是開發帳號裡兩台「應該一樣」的網站主機，web-2 是另一位同事照著記憶建立的。逐欄比較 `egret vm show` 的輸出：' },
        { type: 'example', id: 'cld09-hand' },
        { type: 'p', text: '除了名稱、編號、位址這些本來就不同的欄位，映像、機型與標籤也不一樣：web-2 是舊的 Ubuntu 22.04，機型是每小時貴 4 元的 mem-2，也沒有標上負責人。兩台主機都正常執行，沒有任何錯誤訊息提醒你。手動設定的風險可以分成三類：' },
        { type: 'table', head: ['風險', '發生的事', '什麼時候才發現'], rows: [
          ['沒有紀錄', '主機為什麼是這個設定、誰改的、改之前是什麼，都沒有留下來', '出問題要查原因時，或建立它的人離職之後'],
          ['不一致', '測試機與正式機、第一台與第二台各有差異', '正式環境出錯，測試環境卻一切正常的時候'],
          ['不能重建', '主機壞掉或要換區域時，沒有人知道完整的步驟', '最急著要它回來的時候'],
        ] },
        { type: 'p', text: '基礎設施即程式碼（infrastructure as code，IaC）的做法，是把「應該有哪些資源、各是什麼設定」寫成純文字的檔案，和應用程式的原始碼一樣放進版本控制、經過審查，再由工具照著檔案建立與修改資源。重點不只是自動化：檔案本身就是紀錄。' },
      ],
    },
    {
      id: 'cld09-s-declare', title: '命令式與宣告式',
      blocks: [
        { type: 'p', text: '把 `egret` 指令收進腳本，至少步驟有了紀錄。但腳本寫的是「做哪些動作」，這叫命令式（imperative）。它假設執行前的狀態是空的，第二次執行就不成立了：' },
        { type: 'example', id: 'cld09-imperative' },
        { type: 'p', text: '第二次執行在匯入金鑰對時失敗，因為金鑰對已經存在。如果第一次執行到一半斷線，腳本也不知道該從哪裡接下去。要讓它每次都能執行，就得在每個動作前面加上「先檢查有沒有」的判斷：有就跳過、設定不同就修改、多出來的要刪除。資源一多，腳本裡大部分的程式都在做這些比較。' },
        { type: 'p', text: '宣告式（declarative）反過來，只寫「最後要是什麼樣子」，由工具比較現況、算出要做哪些動作。Terraform 就是這類工具，它的設定檔副檔名是 `.tf`。下面這份 `main.tf` 描述和腳本相同的東西：' },
        { type: 'example', id: 'cld09-declare' },
        { type: 'p', text: '這一課只要看得懂設定檔，怎麼寫留到 CLD10。`resource "egret_vm" "web"` 是一台虛擬機，大括號裡是它該有的設定；`terraform init` 準備這個資料夾（安裝操作白鷺雲的外掛，也就是 provider）；`terraform plan` 比較之後列出計畫，`+` 是要新增，`(known after apply)` 是建立之後才知道的值，例如公有 IP。最後的 `output "web_ip"` 是輸出值，套用之後會把公有 IP 印出來。`plan` 只看不做，這時候帳號裡還什麼都沒有。' },
        { type: 'table', head: ['', '命令式（腳本）', '宣告式（設定檔）'], rows: [
          ['寫的是', '要做的動作與順序', '最後該有的樣子'],
          ['執行第二次', '可能失敗，或多做出一份', '已經符合就什麼都不做'],
          ['想改機型', '另外寫停止、改機型、啟動的指令', '改檔案裡的一個值'],
          ['想知道現在該是什麼樣子', '把所有跑過的腳本依序想一遍', '讀檔案'],
          ['適合', '一次性的操作、主機裡面的安裝步驟', '長期存在、會被修改的資源'],
        ] },
        { type: 'callout', tone: 'note', title: '模擬環境的範圍', text: 'Terraform 是真實的工具，這裡的指令、輸出格式與錯誤訊息比照它的 1.17 版；白鷺雲、它的 provider（`registry.example/shirasagi/egret`）、版本與價格是課程虛構的，不會連線，也不會安裝任何東西。資源的建立是瞬間完成的，所以進度都寫 `0s`。只有課程用得到的語法與子指令，其他的會回報「模擬環境不支援」。' },
      ],
    },
    {
      id: 'cld09-s-idempotent', title: '冪等：執行幾次，結果都一樣',
      blocks: [
        { type: 'p', text: '`terraform apply` 會先算出計畫、問你要不要執行，回答 `yes` 才動手；`-auto-approve` 略過詢問，直接執行當下算出的計畫，只適合練習與開發帳號。套用之後再執行一次：' },
        { type: 'example', id: 'cld09-idempotent' },
        { type: 'p', text: '套用之後的 `plan` 是 `No changes.`，第二次 `apply` 是 `0 added, 0 changed, 0 destroyed`，帳號裡仍然只有一台 web-1。同一個操作執行一次和執行很多次，結果都相同，這個性質叫冪等（idempotent）。它的實際好處是：不確定上次有沒有做完，就再執行一次；做到一半失敗，修好原因後再執行一次，已經完成的不會重做。' },
        { type: 'p', text: 'Terraform 怎麼知道 `egret_vm.web` 就是帳號裡的 `vm-0001`？第一次套用時它把這個對應寫進同一個資料夾的 `terraform.tfstate`，稱為 state。每次計畫都有三方：設定檔說該是什麼、state 記得上次做了什麼、帳號現在實際是什麼。`Refreshing state...` 那兩行就是在讀帳號的現況。' },
        { type: 'callout', tone: 'warning', title: '冪等說的是資源，不是主機裡面的一切', text: 'web-1 的初始化腳本只在第一次開機執行（CLD03），第二次 `apply` 不會重跑它，也不會檢查主機裡 nginx 的設定檔有沒有被人改過。Terraform 管的是「有哪些資源、資源的設定」；作業系統裡面的狀態，要靠初始化腳本、映像或組態管理工具處理。' },
      ],
    },
    {
      id: 'cld09-s-drift', title: '組態漂移：實際和設定不一樣了',
      blocks: [
        { type: 'p', text: '寫成程式碼之後，還是有人可以直接用 `egret` 或網頁主控台改資源。實際的狀態慢慢離開設定檔描述的樣子，叫做組態漂移（configuration drift）。下面模擬同事在促銷時把 web-1 換成 std-4，又順手開了一台 tmp-1，再由梅執行 `plan`：' },
        { type: 'example', id: 'cld09-drift' },
        { type: 'p', text: '計畫分成兩段。前一段 `Objects have changed outside of Terraform` 說明有人在 Terraform 以外改過資源，但只列出被其他地方參照到的變化：輸出值 `web_ip` 用到公有 IP，而公有 IP 因為停止再啟動而換了，所以列出來；機型沒有被參照，要看後一段。後一段是要做的動作：`~` 是原地修改，`type = "std-4" -> "std-2"` 表示要把機型改回檔案寫的 std-2。發現漂移之後有兩條路，差別在於哪一邊才是對的：' },
        { type: 'table', head: ['情況', '做法'], rows: [
          ['私下的修改是錯的，或只是暫時的', '不動檔案，執行 `apply`，讓實際回到設定的樣子'],
          ['私下的修改是對的，以後都要這樣', '把檔案改成新的值、經過審查，再執行 `apply`（資源不會動，只把新的值記進 state 與輸出值）'],
        ] },
        { type: 'p', text: '兩條路的終點相同：`plan` 沒有變更。最糟的是兩條都不走，讓差異留著，因為下一個人為了別的事執行 `apply` 時，會連這個差異一起改回去。web-1 換機型要停機，發生在促銷當天就是事故，所以套用之前一定要讀完計畫。' },
        { type: 'p', text: '`-detailed-exitcode` 讓 `plan` 的結束狀態說明結果：0 是沒有變更，1 是執行失敗，2 是有變更。把它放進每天晚上的排程（LNX14），結束狀態是 2 時通知團隊，漂移就不會等到月底的帳單才被發現。' },
        { type: 'callout', tone: 'warning', title: '沒有寫進設定的資源，計畫看不到', text: '範例裡手動建立的 tmp-1 沒有出現在計畫裡：它不在設定檔，也不在 state，Terraform 不知道它存在，當然也不會刪掉它。「`plan` 沒有變更」的意思是「它管理的資源都符合設定」，不是「帳號裡沒有別的東西」。要找出沒有人管的資源，仍然要看 `egret vm list` 與帳單，並用 CLD05 的權限限制誰可以直接在正式帳號建立資源。' },
      ],
    },
    {
      id: 'cld09-s-review', title: '放進 Git，讓修改經過審查',
      blocks: [
        { type: 'p', text: '設定是純文字，所以可以用 Git（版本控制工具）保存每一次修改。流程和改應用程式一樣：改檔案、看差異、請同事審查、合併，最後才套用。先決定哪些檔案要進 Git。下面的 `~/infra` 已經是一個 Git 儲存庫，也套用過一次：' },
        { type: 'example', id: 'cld09-git' },
        { type: 'p', text: '`git status` 把 `.terraform/` 與 `terraform.tfstate` 列為未追蹤的檔案，順手 `git add .` 就會一起提交。`.gitignore` 列出不要追蹤的檔案，寫好之後它們就不再出現。`git diff` 的 `-` 與 `+` 各一行，審查的人一眼就看到這次修改是把 std-2 換成 std-4；再附上 `terraform plan` 的結果，就知道它會原地修改一台主機，公有 IP 會換。程式碼的差異說明「改了什麼」，計畫說明「會發生什麼」，審查時兩個都要看。' },
        { type: 'table', head: ['檔案', '要不要進 Git'], rows: [
          ['設定檔與初始化腳本', '要：`*.tf` 是設定本身，`init-web.sh` 也是主機設定的一部分'],
          ['lock 檔', '要：`.terraform.lock.hcl` 記著選定的 provider 版本，讓每個人用同一版'],
          ['下載的外掛', '不要：`init` 放進 `.terraform/` 的檔案很大，隨時可以重新產生'],
          ['state 檔與它的備份', '不要：`terraform.tfstate` 與 `terraform.tfstate.backup` 以明文保存資源的值，而且每次套用都會變'],
        ] },
        { type: 'callout', tone: 'warning', title: 'state 裡的值都是明文', text: '範例最後在 `terraform.tfstate` 裡找到整份初始化腳本與公鑰。公鑰可以公開，但如果腳本裡寫了資料庫密碼，或資源的屬性有存取金鑰，它們也會原封不動出現在 state。Terraform 的官方文件（Manage sensitive data）因此要求把 state 當成敏感資料保護。提交到公開的 Git 之後，就算下一個 commit 刪掉，歷史裡仍然讀得到，只能當作已經外洩，更換那些密碼。多人共用 state 的正確做法（遠端 state 與鎖定）是 CLD11 的主題。' },
      ],
    },
    {
      id: 'cld09-s-rebuild', title: '可重建的環境，與重建不回來的東西',
      blocks: [
        { type: 'p', text: '測試環境晚上沒有人用，卻整天計費。既然設定都在檔案裡，就可以下班前全部刪除、隔天早上再建回來。`terraform destroy` 刪除這份設定建立的所有資源（只刪它自己建立的），再 `apply` 一次：' },
        { type: 'example', id: 'cld09-rebuild' },
        { type: 'p', text: '新的 web-1 有相同的機型、映像、標籤與首頁，因為這些都寫在檔案裡。但它是另一台虛擬機：ID 與公有 IP 換了，梅之前用 ssh 寫在主機上的 `notes.txt` 也沒有回來。所以「可重建」要分兩類看：' },
        { type: 'table', head: ['', '重建之後', '該怎麼處理'], rows: [
          ['資源的設定（機型、映像、標籤）', '相同', '寫在 `.tf` 裡'],
          ['主機裡的安裝步驟', '步驟相同；沒有指定版本的套件，可能裝到較新的版本', '寫在初始化腳本裡，不要 ssh 進去手動裝'],
          ['手動改過的檔案', '消失', '補進初始化腳本，或放進應用程式的部署流程'],
          ['訂單、上傳的圖片等資料', '消失', '放在主機以外：託管資料庫（CLD07）、物件儲存（CLD06），並且備份'],
          ['ID 與臨時的公有 IP', '改變', '用輸出值或固定 IP，不要把位址抄到別處'],
        ] },
        { type: 'callout', tone: 'warning', title: '正式環境的 destroy', text: '`destroy` 和 `apply` 一樣先算出計畫再執行，差別只在計畫的內容。執行前先看 `Plan:` 開頭的摘要，例如 `Plan: 0 to add, 0 to change, 2 to destroy.`，確認自己在哪一個帳號、哪一個資料夾。正式環境通常把套用的權限只給自動化流程，並且要求另一個人核准計畫；人直接在筆電上 `-auto-approve` 只適合開發帳號。' },
        { type: 'callout', tone: 'tip', title: '怎麼知道真的能重建？', text: '最可靠的方法是定期真的重建一次：在開發帳號用同一份設定建立一套新的環境，確認網站能用，再刪掉它。第一次做常常會發現漏掉的手動步驟，最後一個練習就是這種情況。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  terminal: {
    machines: [HAND, LAB, TEAM, DRIFT, REVIEW, REBUILD],
    examples: [
      {
        id: 'cld09-hand', title: '兩台「應該一樣」的主機', machine: 'cld09-hand',
        description: '列出手動建立的 web-1 與 web-2，再逐欄比較兩台的詳細資料。',
        steps: [
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  running  203.0.113.10  10.0.1.11\nvm-0002  web-2  mem-2  ubuntu-22.04  running  203.0.113.11  10.0.1.12" },
          { command: 'egret vm show web-1', output: "ID:         vm-0001\nName:       web-1\nStatus:     running\nType:       std-2 (2 vCPU, 8 GiB, 12.0/hr)\nImage:      ubuntu-24.04 (Ubuntu 24.04 LTS)\nZone:       egret-north-1a\nKey pair:   mei-laptop\nPublic IP:  203.0.113.10 (ephemeral: it changes when the VM is stopped and started)\nPrivate IP: 10.0.1.11\nRoot disk:  disk-0001, 20 GB, deleted on termination\nUser data:  succeeded at the first boot (exit status 0)\nLaunched:   2026-12-15 10:00:00\nTags:       owner=mei" },
          { command: 'egret vm show web-2', output: "ID:         vm-0002\nName:       web-2\nStatus:     running\nType:       mem-2 (2 vCPU, 16 GiB, 16.0/hr)\nImage:      ubuntu-22.04 (Ubuntu 22.04 LTS)\nZone:       egret-north-1a\nKey pair:   mei-laptop\nPublic IP:  203.0.113.11 (ephemeral: it changes when the VM is stopped and started)\nPrivate IP: 10.0.1.12\nRoot disk:  disk-0002, 20 GB, deleted on termination\nUser data:  succeeded at the first boot (exit status 0)\nLaunched:   2026-12-15 10:00:00\nTags:       -" },
        ],
      },
      {
        id: 'cld09-imperative', title: '建立主機的腳本，執行兩次', machine: 'cld09-lab',
        description: '第一次執行建立了金鑰對與 web-1；第二次在第一個指令就失敗。',
        steps: [
          { command: 'cat create-web.sh', output: "#!/bin/bash\nset -e\negret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub\negret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh --tag owner=mei" },
          { command: './create-web.sh', output: "Imported key pair mei-laptop (ED25519 SHA256:Amuu6hdycUmFA/L2qkbFxz690umI0dUXuV7OV4JtWoU)\nCreated vm-0001 (web-1) in egret-north-1a\n  Type:       std-2 (2 vCPU, 8 GiB)\n  Image:      ubuntu-24.04\n  Public IP:  203.0.113.10\n  Private IP: 10.0.1.11\n  User data:  exit status 0 (egret vm console web-1 shows its output)\nLog in with: ssh ubuntu@203.0.113.10" },
          { command: './create-web.sh; echo "exit $?"', output: "egret: error: a key pair named mei-laptop already exists\nexit 1" },
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  running  203.0.113.10  10.0.1.11" },
        ],
      },
      {
        id: 'cld09-declare', title: '同一台主機的設定檔與計畫', machine: 'cld09-lab',
        description: '讀 main.tf，準備資料夾，看 plan 打算新增哪些資源；這時帳號裡還沒有任何虛擬機。',
        steps: [
          { command: 'cat main.tf', output: "terraform {\n  required_providers {\n    egret = {\n      source  = \"registry.example/shirasagi/egret\"\n      version = \"~> 1.4.0\"\n    }\n  }\n}\n\nprovider \"egret\" {\n  region = \"egret-north-1\"\n}\n\nresource \"egret_keypair\" \"mei\" {\n  name       = \"mei-laptop\"\n  public_key = file(\"~/.ssh/id_ed25519.pub\")\n}\n\nresource \"egret_vm\" \"web\" {\n  name      = \"web-1\"\n  image     = \"ubuntu-24.04\"\n  type      = \"std-2\"\n  key       = egret_keypair.mei.name\n  user_data = file(\"init-web.sh\")\n  tags = {\n    owner = \"mei\"\n  }\n}\n\noutput \"web_ip\" {\n  value = egret_vm.web.public_ip\n}" },
          { command: "terraform init | grep '^- '", output: "- Finding registry.example/shirasagi/egret versions matching \"~> 1.4.0\"...\n- Installing registry.example/shirasagi/egret v1.4.2...\n- Installed registry.example/shirasagi/egret v1.4.2 (self-signed, key ID B39A147D38B92523)" },
          { command: 'terraform plan', output: "\nTerraform used the selected providers to generate the following execution\nplan. Resource actions are indicated with the following symbols:\n  + create\n\nTerraform will perform the following actions:\n\n  # egret_keypair.mei will be created\n  + resource \"egret_keypair\" \"mei\" {\n      + fingerprint = (known after apply)\n      + id          = (known after apply)\n      + name        = \"mei-laptop\"\n      + public_key  = <<-EOT\n            ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIIGQne82oxLYDxUbp42e+xkyT4thJhsLKrc5z4HYTjq mei@mei-laptop\n        EOT\n    }\n\n  # egret_vm.web will be created\n  + resource \"egret_vm\" \"web\" {\n      + disk_size  = 20\n      + id         = (known after apply)\n      + image      = \"ubuntu-24.04\"\n      + keep_disk  = false\n      + key        = \"mei-laptop\"\n      + name       = \"web-1\"\n      + private_ip = (known after apply)\n      + public_ip  = (known after apply)\n      + status     = (known after apply)\n      + tags       = {\n          + \"owner\" = \"mei\"\n        }\n      + type       = \"std-2\"\n      + user_data  = <<-EOT\n            #!/bin/bash\n            set -e\n            apt install -y nginx\n            echo \"<h1>Lighthouse Books web-1</h1>\" > /var/www/html/index.html\n        EOT\n    }\n\nPlan: 2 to add, 0 to change, 0 to destroy.\n\nChanges to Outputs:\n  + web_ip = (known after apply)\n\n─────────────────────────────────────────────────────────────────────────────\n\nNote: You didn't use the -out option to save this plan, so Terraform can't\nguarantee to take exactly these actions if you run \"terraform apply\" now." },
          { command: 'egret vm list', output: "No VMs." },
        ],
      },
      {
        id: 'cld09-idempotent', title: '套用兩次', machine: 'cld09-lab',
        description: '第一次套用新增兩個資源；再計畫、再套用，都沒有變更。',
        steps: [
          { command: QUIET_INIT, output: "" },
          { command: `${APPLY} | tail -n 10`, output: "egret_keypair.mei: Creating...\negret_keypair.mei: Creation complete after 0s [id=mei-laptop]\negret_vm.web: Creating...\negret_vm.web: Creation complete after 0s [id=vm-0001]\n\nApply complete! Resources: 2 added, 0 changed, 0 destroyed.\n\nOutputs:\n\nweb_ip = \"203.0.113.10\"" },
          { command: 'terraform plan', output: "egret_keypair.mei: Refreshing state... [id=mei-laptop]\negret_vm.web: Refreshing state... [id=vm-0001]\n\nNo changes. Your infrastructure matches the configuration.\n\nTerraform has compared your real infrastructure against your configuration\nand found no differences, so no changes are needed." },
          { command: `${APPLY} | tail -n 5`, output: "Apply complete! Resources: 0 added, 0 changed, 0 destroyed.\n\nOutputs:\n\nweb_ip = \"203.0.113.10\"" },
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  running  203.0.113.10  10.0.1.11" },
          { command: 'ls -a', output: ".  ..  .terraform/  .terraform.lock.hcl  create-web.sh  init-web.sh  main.tf  terraform.tfstate" },
        ],
      },
      {
        id: 'cld09-drift', title: '有人私下改了 web-1', machine: 'cld09-team',
        description: '同事用 egret 換了機型、開了 tmp-1；plan 以結束狀態 2 指出差異，套用之後 web-1 回到 std-2，tmp-1 還在。',
        steps: [
          { command: 'egret vm stop web-1', output: "Stopped vm-0001 (web-1)\nReleased public IP 203.0.113.10" },
          { command: 'egret vm resize web-1 --type std-4', output: "Changed vm-0001 (web-1) from std-2 to std-4" },
          { command: 'egret vm start web-1', output: "Started vm-0001 (web-1)\nPublic IP: 203.0.113.11" },
          { command: 'egret vm create --name tmp-1 --image ubuntu-24.04 --type micro-1 --key mei-laptop | head -n 1', output: "Created vm-0002 (tmp-1) in egret-north-1a" },
          { command: 'terraform plan -detailed-exitcode > plan.txt; echo "exit $?"', output: "exit 2" },
          { command: 'cat plan.txt', output: "egret_keypair.mei: Refreshing state... [id=mei-laptop]\negret_vm.web: Refreshing state... [id=vm-0001]\n\nNote: Objects have changed outside of Terraform\n\nTerraform detected the following changes made outside of Terraform since the\nlast \"terraform apply\" which may have affected this plan:\n\n  # egret_vm.web has changed\n  ~ resource \"egret_vm\" \"web\" {\n        id         = \"vm-0001\"\n        name       = \"web-1\"\n      ~ public_ip  = \"203.0.113.10\" -> \"203.0.113.11\"\n        tags       = {\n            \"owner\" = \"mei\"\n        }\n        # (8 unchanged attributes hidden)\n    }\n\n\nUnless you have made equivalent changes to your configuration, or ignored the\nrelevant attributes using ignore_changes, the following plan may include\nactions to undo or respond to these changes.\n\n─────────────────────────────────────────────────────────────────────────────\n\nTerraform used the selected providers to generate the following execution\nplan. Resource actions are indicated with the following symbols:\n  ~ update in-place\n\nTerraform will perform the following actions:\n\n  # egret_vm.web will be updated in-place\n  ~ resource \"egret_vm\" \"web\" {\n        id         = \"vm-0001\"\n        name       = \"web-1\"\n      ~ public_ip  = \"203.0.113.11\" -> (known after apply)\n        tags       = {\n            \"owner\" = \"mei\"\n        }\n      ~ type       = \"std-4\" -> \"std-2\"\n        # (7 unchanged attributes hidden)\n    }\n\nPlan: 0 to add, 1 to change, 0 to destroy.\n\nChanges to Outputs:\n  ~ web_ip = \"203.0.113.10\" -> (known after apply)\n\n─────────────────────────────────────────────────────────────────────────────\n\nNote: You didn't use the -out option to save this plan, so Terraform can't\nguarantee to take exactly these actions if you run \"terraform apply\" now." },
          { command: `${APPLY} | tail -n 8`, output: "egret_vm.web: Modifying... [id=vm-0001]\negret_vm.web: Modifications complete after 0s [id=vm-0001]\n\nApply complete! Resources: 0 added, 1 changed, 0 destroyed.\n\nOutputs:\n\nweb_ip = \"203.0.113.13\"" },
          { command: 'terraform plan -detailed-exitcode > plan.txt; echo "exit $?"', output: "exit 0" },
          { command: 'egret vm list', output: "ID       NAME   TYPE     IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-1  std-2    ubuntu-24.04  running  203.0.113.13  10.0.1.11\nvm-0002  tmp-1  micro-1  ubuntu-24.04  running  203.0.113.12  10.0.1.12" },
        ],
      },
      {
        id: 'cld09-git', title: '哪些檔案進 Git，修改怎麼審查', machine: 'cld09-team',
        description: '寫 .gitignore 排除 state 與外掛；改機型之後看 git diff 與計畫；最後看 state 裡有什麼。',
        steps: [
          { command: 'git log --oneline', output: "ad73155 (HEAD -> main) Describe web-1 as code" },
          { command: 'git status --short', output: "?? .terraform/\n?? terraform.tfstate" },
          { command: IGNORE_COMMAND, output: "" },
          { command: 'git status --short', output: "?? .gitignore" },
          { command: TO_STD4, output: "" },
          { command: 'git diff', output: "diff --git a/main.tf b/main.tf\nindex a5ade42..67e7047 100644\n--- a/main.tf\n+++ b/main.tf\n@@ -19,7 +19,7 @@ resource \"egret_keypair\" \"mei\" {\n resource \"egret_vm\" \"web\" {\n   name      = \"web-1\"\n   image     = \"ubuntu-24.04\"\n-  type      = \"std-2\"\n+  type      = \"std-4\"\n   key       = egret_keypair.mei.name\n   user_data = file(\"init-web.sh\")\n   tags = {" },
          { command: "terraform plan | grep -E '^  [#~]|type|public_ip|^Plan'", output: "  ~ update in-place\n  # egret_vm.web will be updated in-place\n  ~ resource \"egret_vm\" \"web\" {\n      ~ public_ip  = \"203.0.113.10\" -> (known after apply)\n      ~ type       = \"std-2\" -> \"std-4\"\nPlan: 0 to add, 1 to change, 0 to destroy.\n  ~ web_ip = \"203.0.113.10\" -> (known after apply)" },
          { command: 'git add .', output: "" },
          { command: "git commit -m 'Move web-1 to std-4'", output: "[main 869f56c] Move web-1 to std-4\n 2 files changed, 4 insertions(+), 1 deletion(-)\n create mode 100644 .gitignore" },
          { command: `grep -nE '"(public_key|user_data)"' terraform.tfstate`, output: "25:            \"public_key\": \"ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIIGQne82oxLYDxUbp42e+xkyT4thJhsLKrc5z4HYTjq mei@mei-laptop\\n\"\n53:            \"user_data\": \"#!/bin/bash\\nset -e\\napt install -y nginx\\necho \\\"<h1>Lighthouse Books web-1</h1>\\\" > /var/www/html/index.html\\n\"" },
        ],
      },
      {
        id: 'cld09-rebuild', title: '全部刪除，再建回來', machine: 'cld09-team',
        description: '在主機上手動留一個檔案，destroy 之後再 apply：設定與首頁回來了，手動的檔案沒有。',
        steps: [
          { command: `${SSH} ubuntu@203.0.113.10 'echo "winter list draft" > notes.txt; ls'`, output: "Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts.\nnotes.txt" },
          { command: 'terraform destroy -auto-approve | tail -n 7', output: "  - web_ip = \"203.0.113.10\" -> null\negret_vm.web: Destroying... [id=vm-0001]\negret_vm.web: Destruction complete after 0s\negret_keypair.mei: Destroying... [id=mei-laptop]\negret_keypair.mei: Destruction complete after 0s\n\nDestroy complete! Resources: 2 destroyed." },
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS      PUBLIC IP  PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  terminated  -          -" },
          { command: `${APPLY} | tail -n 5`, output: "Apply complete! Resources: 2 added, 0 changed, 0 destroyed.\n\nOutputs:\n\nweb_ip = \"203.0.113.11\"" },
          { command: "egret vm show web-1 | grep -E '^(ID|Type|Image|Tags):'", output: "ID:         vm-0002\nType:       std-2 (2 vCPU, 8 GiB, 12.0/hr)\nImage:      ubuntu-24.04 (Ubuntu 24.04 LTS)\nTags:       owner=mei" },
          { command: 'curl -s http://203.0.113.11/', output: "<h1>Lighthouse Books web-1</h1>" },
          { command: `${SSH} ubuntu@203.0.113.11 'ls notes.txt'`, output: "Warning: Permanently added '203.0.113.11' (ED25519) to the list of known hosts.\nls: cannot access 'notes.txt': No such file or directory" },
        ],
      },
    ],
    exercises: [
      {
        id: 'cld09-ex-drift', title: '帳單為什麼變高了', machine: 'cld09-drift-lab',
        statement: '開發帳號這個月的費用比預期高。`~/infra/main.tf` 是團隊審查過的設定，內容沒有問題；懷疑有人私下用 `egret` 改了資源。請先用 `terraform plan` 找出實際與設定不同的地方，確認計畫要做的事之後，讓帳號回到 `main.tf` 描述的樣子。不要修改 `main.tf`。完成後 `terraform plan` 應該說沒有變更。終端機沒有鍵盤可以回答問題：用 `terraform apply -auto-approve`，或 `echo yes | terraform apply`。',
        checks: [
          { kind: 'unchanged', path: `${INFRA}/main.tf` },
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', http: { path: '/', status: 200, body: 'Lighthouse Books web-1' } },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: ['terraform plan', APPLY, 'terraform plan'],
        variants: [
          { label: '改成的是 cpu-4，標籤也換了人', files: [], cloud: cloudOf({ ...WEB, type: 'cpu-4', tags: { owner: 'kai' } }) },
          { label: 'web-1 被人終止了', files: [], cloud: cloudOf({ ...WEB, status: 'terminated' }) },
        ],
        mistakes: [
          { commands: ['terraform plan'], why: 'plan 只列出差異，不會修改任何東西：web-1 還是 std-4' },
          { commands: [TO_STD4, APPLY], why: '把設定改成 std-4，是接受了沒有審查過的修改：計畫沒有變更了，帳單還是一樣高，而且題目說 main.tf 沒有問題' },
          { commands: ['egret vm stop web-1', 'egret vm resize web-1 --type std-2', 'egret vm start web-1'], why: '手動改回來：機型對了，但公有 IP 又換了一次，state 裡記的輸出值 web_ip 還是舊的；被終止的主機用這個方法也救不回來' },
          { commands: ['rm terraform.tfstate', APPLY], why: '刪掉 state，Terraform 就忘了 vm-0001 是它建立的，想全部重新建立一份，結果卡在名稱已經存在' },
          { commands: ['terraform destroy -auto-approve'], why: 'destroy 刪除設定裡的所有資源，網站也跟著不見了；要讓實際符合設定，用的是 apply' },
        ],
        hints: [
          '`terraform plan` 的最後一段是要做的動作：找 `~ type` 那一行，箭頭左邊是現在的值，右邊是設定檔的值。',
          '設定檔是對的，所以不用改任何檔案：讓 Terraform 把實際改成設定的樣子就好。',
          '`terraform apply -auto-approve`，再執行一次 `terraform plan` 確認是 `No changes.`。',
        ],
        explanation: '計畫指出 `egret_vm.web` 的 type 要從 std-4 改回 std-2：有人私下換了機型，每小時從 12 元變成 24 元（教學用的虛構價格）。設定檔是審查過的，所以正確的方向是改實際、不改檔案：`apply` 停止 web-1、換回機型再啟動，並更新 state 與輸出值。同一個指令在主機被終止時也適用，Terraform 會發現它不見了而重新建立，這就是只描述「最後該是什麼樣子」的好處。把檔案改成 std-4 也能讓計畫變乾淨，卻是把一個沒人審查過的決定寫成了正式設定。',
      },
      {
        id: 'cld09-ex-review', title: '讓升級機型經過程式碼', machine: 'cld09-review-lab',
        statement: '團隊決定 web-1 從現在起改用 std-4，這次要留下紀錄。`~/infra` 是 Git 儲存庫，資料夾裡有上次套用留下的 state，但還沒有 `.gitignore`。請：（1）寫 `.gitignore`，讓 `.terraform/`、`terraform.tfstate` 與它的備份（`terraform.tfstate.backup`）都不會進 Git；（2）把 `main.tf` 裡 web-1 的機型改成 `std-4`；（3）把這兩個修改提交到 `main` 分支；（4）看過計畫之後套用。完成後 `git status` 應該沒有未提交的變更，`terraform plan` 也沒有變更。',
        checks: [
          { kind: 'branch', repo: INFRA, name: 'main', file: { path: 'main.tf', includes: '"std-4"' } },
          { kind: 'branch', repo: INFRA, name: 'main', file: { path: '.gitignore', includes: 'tfstate' }, never: ['terraform.tfstate', 'terraform.tfstate.backup', '.terraform'] },
          { kind: 'worktree', repo: INFRA, clean: true },
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-4' },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: [IGNORE_COMMAND, TO_STD4, 'git diff', 'git add .gitignore main.tf', "git commit -m 'Move web-1 to std-4 and ignore the state'", 'terraform plan', APPLY, 'git status'],
        variants: [{ label: '帳號裡還有一台別人的測試機', files: [], cloud: cloudOf(WEB, vm('kai-test', 'micro-1')) }],
        mistakes: [
          { commands: [TO_STD4, 'git add .', "git commit -m 'Move web-1 to std-4'", IGNORE_COMMAND, 'git rm -r -q --cached .terraform terraform.tfstate', 'git add .gitignore', "git commit -m 'Ignore the state'", APPLY], why: '先 git add . 才寫 .gitignore：之後再取消追蹤，最新的版本裡沒有 state 了，但前一個 commit 還留著它，有儲存庫的人都讀得到' },
          { commands: ['egret vm stop web-1', 'egret vm resize web-1 --type std-4', 'egret vm start web-1'], why: '主機改了，檔案沒有改：這正是組態漂移，下一次 apply 會把它改回 std-2' },
          { commands: [IGNORE_COMMAND, TO_STD4, APPLY], why: '套用了卻沒有提交：實際已經是 std-4，Git 裡的紀錄還是 std-2，同事拿到的設定是舊的' },
          { commands: [IGNORE_COMMAND, TO_STD4, 'git add .', "git commit -m 'Move web-1 to std-4'"], why: '提交了卻沒有套用：檔案只描述該有的樣子，web-1 還是 std-2' },
          { commands: ["printf '.terraform/\\nterraform.tfstate\\n' > .gitignore", TO_STD4, 'git add .', "git commit -m 'Move web-1 to std-4'", APPLY], why: '.gitignore 漏了備份檔：套用之後多出 terraform.tfstate.backup，它同樣是明文的 state' },
        ],
        hints: [
          '`.gitignore` 一行寫一個規則：資料夾結尾加 `/`，`terraform.tfstate` 自己一行，備份檔再用一行 `terraform.tfstate.*`。寫完先用 `git status --short` 看還剩下哪些檔案。',
          '改機型可以用 `sed -i \'s/std-2/std-4/\' main.tf`，改完用 `git diff` 確認只動到一行。',
          '提交只放 `.gitignore` 與 `main.tf`：`git add .gitignore main.tf`，再 `git commit -m \'說明\'`；最後 `terraform plan`、`terraform apply -auto-approve`。',
        ],
        explanation: '順序是重點：先寫 `.gitignore`，再 `git add`，state 才不會進到歷史；`terraform.tfstate.*` 把套用後才出現的備份檔也涵蓋進去。機型只改檔案裡的一個值，`git diff` 就是審查的內容。提交與套用是兩件事：只提交，實際沒有變；只套用，紀錄沒有變；兩件都做完，檔案、Git 與帳號三方才一致，`plan` 沒有變更，`git status` 也是乾淨的。真實團隊會在分支上提出修改、附上計畫、合併之後才由自動化流程套用（CICD 島）。',
      },
      {
        id: 'cld09-ex-rebuild', title: '把手動的步驟補進程式碼', machine: 'cld09-rebuild-lab',
        statement: `團隊要確認 web-1 隨時能從 \`~/infra\` 重建。檢查時發現網站的活動頁 \`/events.html\` 是同事用 ssh 手動放上去的，初始化腳本 \`init-web.sh\` 裡沒有它：主機一重建，這一頁就會消失。請把它補進 \`init-web.sh\`，讓腳本在第一次開機時把 \`/var/www/html/events.html\` 寫成 \`${EVENTS}\`（首頁維持不變），把修改提交到 \`main\`，再用 Terraform 讓 web-1 換成由新腳本建立的主機。先看計畫：它要重建哪一個資源？完成後 \`/\` 與 \`/events.html\` 都要有正確的內容，\`terraform plan\` 沒有變更，\`git status\` 是乾淨的。主機上沒有其他需要保留的資料。`,
        checks: [
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', userData: 'succeeded', http: { path: '/events.html', status: 200, body: EVENTS } },
          { kind: 'cloud-vm', name: 'web-1', http: { path: '/', status: 200, body: 'Lighthouse Books web-1' } },
          { kind: 'tf-plan', dir: INFRA },
          { kind: 'branch', repo: INFRA, name: 'main', file: { path: 'init-web.sh', includes: 'events.html' } },
          { kind: 'worktree', repo: INFRA, clean: true },
        ],
        solution: [ADD_EVENTS, 'git diff', COMMIT_EVENTS, "terraform plan | grep -E '^  # |forces replacement|^Plan'", APPLY, 'curl -s http://$(terraform output -raw web_ip)/events.html', 'terraform plan'],
        variants: [{ label: '沒有人手動放過活動頁', files: [], cloud: cloudOf(WEB) }],
        mistakes: [
          { commands: [ADD_EVENTS, COMMIT_EVENTS], why: '只改了檔案，沒有套用：web-1 還是用舊腳本建立的那一台，計畫有一個資源要重建' },
          { commands: [`${SSH} ubuntu@203.0.113.10 'echo "${EVENTS}" | sudo tee /var/www/html/events.html'`], why: '又一次手動修改：這台主機看起來對了，下次重建還是會少掉活動頁' },
          { commands: [`echo 'echo "${EVENTS}" > /var/www/html/index.html' >> init-web.sh`, COMMIT_EVENTS, APPLY], why: '寫到 index.html 去了：首頁被活動頁蓋掉，/events.html 是 404' },
          { commands: [ADD_EVENTS.replace(' >> ', ' > '), COMMIT_EVENTS, APPLY], why: '`>` 把整份腳本換成一行，第一行不再是 #!/bin/bash，白鷺雲不接受；而舊的 web-1 已經先刪除，網站就停在這裡' },
          { commands: [ADD_EVENTS, COMMIT_EVENTS, 'egret vm stop web-1', 'egret vm start web-1'], why: '初始化腳本只在第一次開機執行，停止再啟動不會重跑；要用新的腳本就要換一台新的主機' },
        ],
        hints: [
          `在 \`init-web.sh\` 的最後加一行：\`echo "${EVENTS}" > /var/www/html/events.html\`。用 \`>>\` 附加到檔案結尾，外面用單引號包住整行。`,
          '`terraform plan` 裡 `# forces replacement` 標在哪個參數後面？`-/+` 表示先刪除再建立。',
          '`terraform apply -auto-approve` 之後公有 IP 會換，用 `curl -s http://$(terraform output -raw web_ip)/events.html` 確認。',
        ],
        explanation: '計畫把 `egret_vm.web` 標成 `-/+`：初始化腳本只在第一次開機執行，白鷺雲的 provider 因此規定改了它就要換一台新的主機（其他 provider 不一定），`user_data` 後面寫著 `# forces replacement`。套用之後 vm-0001 被刪除，vm-0002 由新腳本建立，首頁與活動頁都在，而且以後每次重建都會在。用 ssh 再放一次檔案，眼前的網站一樣正常，問題卻留到下一次重建；「只要有一步是手動的，就不算能重建」，所以發現手動步驟時，要修的是程式碼，不是那台主機。',
      },
    ],
  },
  quiz: [
    {
      id: 'cld09-q1', prompt: '同事說：「我把建立主機的 `egret` 指令都存成腳本了，所以我們已經是基礎設施即程式碼。」和 Terraform 的設定檔相比，這份腳本最主要還缺什麼？',
      options: ['腳本不能放進 Git，設定檔可以', '腳本寫的是動作，不會比較現況；再執行一次可能失敗或多做一份', '腳本一定比較慢，因為要一個一個執行', '腳本不能設定機型，只能用預設值'],
      answer: 1,
      explanation: '命令式的腳本記錄了步驟，比口耳相傳好，但它假設執行前是空的：第二次執行時金鑰對與主機已經存在，就會失敗。宣告式的設定檔描述最後的樣子，由工具比較現況再決定動作，所以可以重複執行，也能看出差異。腳本一樣可以放進 Git、可以指定機型；速度不是差別所在。',
    },
    {
      id: 'cld09-q2', prompt: '梅執行 `terraform apply` 成功之後，不確定有沒有完成，又執行了一次，中間沒有人改過任何東西。第二次會發生什麼？',
      options: ['再建立一台名稱相同的 web-1', '先刪除原本的資源，再重新建立一次', '失敗，因為資源已經存在', '沒有變更，新增、修改、刪除都是 0'],
      answer: 3,
      explanation: '實際已經符合設定，計畫是空的，這就是冪等：執行一次和執行很多次的結果相同。因為名稱已經存在而失敗，是命令式腳本的行為；Terraform 靠 state 知道 vm-0001 就是設定裡的 egret_vm.web，所以不會重複建立，也不需要先刪除。',
    },
    {
      id: 'cld09-q3', prompt: '`terraform plan` 顯示 `~ type = "std-4" -> "std-2"`，而設定檔從上次套用成功之後沒有人改過。這表示什麼？',
      options: ['有人在 Terraform 以外把實際的機型改成 std-4，套用會改回 std-2', '設定檔寫的是 std-4，套用後會變成 std-2', 'Terraform 建議換成比較便宜的 std-2', '上一次套用失敗了，資源停在一半'],
      answer: 0,
      explanation: '箭頭左邊是現在實際的值，右邊是設定檔要的值。設定檔沒有變，實際卻不同，就是組態漂移。Terraform 不會評估價格，只比較兩邊；接下來要先弄清楚那次修改是不是刻意的，再決定要套用，還是把設定檔改成 std-4。',
    },
    {
      id: 'cld09-q4', prompt: '團隊每天晚上用排程執行 `terraform plan -detailed-exitcode`，今天早上看到結束狀態是 2。最合適的下一步是什麼？',
      options: ['忽略它，只有 1 才需要處理', '馬上執行 `terraform apply -auto-approve`，讓它回到 0', '看計畫列出哪些差異、問清楚是誰為什麼改的，再決定要改實際或改設定', '刪掉 state 檔再執行一次，讓 Terraform 重新學習現況'],
      answer: 2,
      explanation: '2 表示計畫成功而且有變更；1 才是執行失敗。有變更不等於可以直接套用：換機型要停機，那次修改也可能是緊急處理、應該補進設定檔。刪掉 state 會讓 Terraform 忘記它管理的資源，下一次計畫會想把全部再建立一份。',
    },
    {
      id: 'cld09-q5', prompt: '`terraform plan` 說沒有變更。可以下什麼結論？',
      options: ['帳號裡沒有任何多餘的資源', '這份設定管理的資源，實際狀態都符合設定', '主機裡面的檔案都沒有被人改過', '網站一定可以正常連線'],
      answer: 1,
      explanation: '計畫只比較設定與 state 裡的資源。手動建立、沒有寫進設定的虛擬機不會出現在計畫裡；主機作業系統裡的檔案、網站的程式是否正常，也不在比較範圍。要找沒有人管的資源，得看資源清單與帳單；要確認網站，得實際連線或監控。',
    },
    {
      id: 'cld09-q6', prompt: '下列哪一組檔案應該提交到 Git？',
      options: ['`main.tf`、`init-web.sh`、`.terraform.lock.hcl`', '`main.tf`、`terraform.tfstate`、`.terraform/`', '只有 `main.tf`，其他都可以重新產生', '整個資料夾，這樣別人才能直接使用'],
      answer: 0,
      explanation: '設定檔、初始化腳本與 lock 檔（選定的 provider 版本）共同決定會建立出什麼，都要保存。`.terraform/` 是 `init` 可以重新下載的外掛；`terraform.tfstate` 以明文保存資源的值，不要放進 Git。只提交 `main.tf` 的話，少了初始化腳本，別人就建不出相同的主機。',
    },
    {
      id: 'cld09-q7', prompt: '有人不小心把 `terraform.tfstate` 提交到公開的儲存庫，裡面有資料庫的密碼。他馬上再提交一次，把檔案刪掉並加進 `.gitignore`。還需要做什麼？',
      options: ['不用，檔案已經不在儲存庫了', '不用，state 裡的密碼是加密過的', '更換那個密碼，因為歷史裡仍然讀得到舊的檔案', '執行 `terraform destroy`，把所有資源刪掉'],
      answer: 2,
      explanation: 'state 以明文保存值，Git 的歷史又會保留每一個版本，刪除檔案的 commit 不會抹掉先前的內容，公開過的時間裡也可能已經被複製。唯一可靠的做法是把密碼當成已經外洩而更換。刪除所有資源不能收回已經公開的資料，也讓服務中斷。',
    },
    {
      id: 'cld09-q8', prompt: '測試環境用 `terraform destroy` 全部刪除，隔天再 `terraform apply` 建回來。下列哪一項會和昨天不同？',
      options: ['虛擬機的機型與映像', '初始化腳本安裝的 nginx', '標籤 `owner = "mei"`', '昨天用 ssh 登入後手動修改的設定檔'],
      answer: 3,
      explanation: '寫在設定檔與初始化腳本裡的東西，重建時會照著再做一次：機型、映像與標籤相同，nginx 也會重新安裝（腳本沒有指定版本，隔久了可能裝到較新的版本）。手動登入改的檔案只存在於被刪除的那顆根磁碟上，重建不會帶回來；同樣會消失的還有存在主機上的資料，以及臨時的公有 IP。',
    },
  ],
};
