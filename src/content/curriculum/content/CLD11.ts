import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalCloud, TerminalCloudVm, TerminalState } from '@/lib/terminal/egret-lesson';
import type { TerminalGitCommit } from '@/lib/terminal/git-lesson';
import { keyPair } from '@/lib/terminal/ssh';
import { SAVED, savedText } from '@/lib/terminal/tf-backend';
import { manifest, MODULES_FILE } from '@/lib/terminal/tf-module';
import { lockText, pluginFile, stateText, type StateResource } from '@/lib/terminal/tf-state';
import type { LessonContent } from '../schema';

/*
 * CLD11 Terraform State 與模組 (CLD-5, terminal-sim; the blueprint's deployment-simulator activity as terminal content). A
 * terminal lesson on the tf-state profile (engine stage E43, docs/curriculum/CLD0_E43_STATE.md) over E41's made-up 白鷺雲
 * account and its made-up state server. The bookshop 「燈塔書房」 has more than one person and more than one environment now:
 * what the state is for and what losing it means (and terraform import); a state on a server, what stays behind on the
 * laptop, and that sensitive hides a value on the screen but not in the state; the lock, and the three things to find out
 * before force-unlock (one exercise's lock must stay); a module for two environments with a state each; state mv and rm, so
 * that moving code does not rebuild a server. Every transcript output was produced by replaying it on the engine. The
 * folders that were applied before carry states built with the engine's own writers, matching the seeded account
 * (tests/cloud-capability.test.ts replays a plan on each of them). Passwords are made up and say so (FAKE-…).
 */

const HOME = '/home/mei', INFRA = `${HOME}/infra`;
const dir = (path: string, owner = 'mei', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner: 'mei', content });

/** Mei's key: what ssh-keygen makes on mei-laptop (keySeed cld11-mei). */
const KEY = keyPair(`cld11-mei:mei:${HOME}/.ssh/id_ed25519`, 'mei@mei-laptop');
const MEI_KEY = { name: 'mei-laptop', publicKey: `${HOME}/.ssh/id_ed25519.pub` };
/** The state server's login, kept outside ~/infra; every password of this lesson is made up. */
const SERVER = 'https://state.shirasagi.example/lighthouse', LOGIN = { username: 'mei', password: 'FAKE-state-password-for-class' };
const DB_PASSWORD = 'FAKE-db-password-for-class';
const HOME_FILES = [dir('/home', 'root'), dir(HOME, 'mei', 0o750), dir(`${HOME}/.ssh`, 'mei', 0o700),
  file(`${HOME}/.ssh/id_ed25519`, KEY.privateText, 0o600), file(`${HOME}/.ssh/id_ed25519.pub`, `${KEY.publicLine}\n`),
  file(`${HOME}/state.env`, `export TF_HTTP_USERNAME=${LOGIN.username}\nexport TF_HTTP_PASSWORD=${LOGIN.password}\n`, 0o600)];

/* ---- configurations ---- */

const REQUIRED = (...lines: string[]) => `terraform {
  required_providers {
    egret = {
${lines.map(l => `      ${l}\n`).join('')}    }
  }
}
`;
const PROVIDER = `${REQUIRED('source  = "registry.example/shirasagi/egret"', 'version = "~> 1.4.0"')}
provider "egret" {
  region = "egret-north-1"
}
`;
const KEYPAIR = `resource "egret_keypair" "mei" {
  name       = "mei-laptop"
  public_key = file("~/.ssh/id_ed25519.pub")
}
`;
const server = (name: string, o: { label?: string; type?: string; key?: string; env?: string; userData?: string } = {}) => {
  const all = { name, image: '"ubuntu-24.04"', type: o.type ?? '"std-2"', key: o.key ?? '"mei-laptop"', ...o.userData ? { user_data: o.userData } : {} }, width = o.userData ? 9 : 5;
  return `resource "egret_vm" "${o.label ?? 'web'}" {\n${Object.entries(all).map(([k, v]) => `  ${k.padEnd(width)} = ${v}\n`).join('')}  tags = {\n    env = ${o.env ?? '"prod"'}\n  }\n}\n`;
};
const address = (label = 'web') => `resource "egret_static_ip" "${label}" {
  vm = egret_vm.${label}.id
}
`;
const output = (value: string) => `output "site_ip" {
  value = ${value}
}
`;
const backend = (env: string) => `terraform {
  backend "http" {
    address        = "${SERVER}/${env}"
    lock_address   = "${SERVER}/${env}/lock"
    unlock_address = "${SERVER}/${env}/lock"
  }
}
`;
const call = (env: string, type: string) => `module "web" {
  source = "../modules/web"
  env    = "${env}"
  type   = "${type}"
  key    = "mei-laptop"
}
`;
const MODULE = {
  main: `${REQUIRED('source = "registry.example/shirasagi/egret"')}
${server('"${var.env}-web"', { label: 'main', type: 'var.type', key: 'var.key', env: 'var.env' })}
${address('main')}`,
  variables: `variable "env" {
  type        = string
  description = "環境名稱：dev 或 prod"
}

variable "type" {
  type        = string
  description = "網站主機的機型"
  default     = "micro-1"
}

variable "key" {
  type        = string
  description = "金鑰對的名稱"
}
`,
  outputs: output('egret_static_ip.main.address'),
};

/* ---- folders that were applied before ---- */

const PLUGIN = pluginFile('1.4.2');
/** What terraform init leaves in a folder: the provider, the lock file, and for E43 the backend and the modules. */
const installed = (folder: string, o: { env?: string; module?: true } = {}) => [dir(`${folder}/.terraform`), ...PLUGIN.split('/').slice(1, -1).map((_, i, all) => dir(`${folder}/.terraform/${all.slice(0, i + 1).join('/')}`)),
  file(`${folder}/${PLUGIN}`, '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n', 0o755), file(`${folder}/.terraform.lock.hcl`, lockText('1.4.2', '~> 1.4.0')),
  ...o.env ? [file(`${folder}/${SAVED}`, savedText({ address: `${SERVER}/${o.env}`, lock_address: `${SERVER}/${o.env}/lock`, unlock_address: `${SERVER}/${o.env}/lock` }))] : [],
  ...o.module ? [dir(`${folder}/.terraform/modules`), file(`${folder}/${MODULES_FILE}`, manifest([{ name: 'web', source: '../modules/web' }]))] : []];
const vm = (name: string, type: string, more: Partial<TerminalCloudVm> = {}): TerminalCloudVm => ({ name, type, image: 'ubuntu-24.04', key: 'mei-laptop', tags: { env: name.startsWith('dev') ? 'dev' : 'prod' }, ...more });
const KEY_STATE: StateResource = { address: 'egret_keypair.mei', type: 'egret_keypair', name: 'mei', dependencies: [], attrs: { id: 'mei-laptop', name: 'mei-laptop', public_key: `${KEY.publicLine}\n`, fingerprint: KEY.fingerprint } };
/** The state of a web server (the account's n-th VM) with its static IP; at: the module it is in. */
const webState = (n: number, m: TerminalCloudVm, o: { at?: 'module.web.'; ip?: string; dependsOn?: string[]; sensitive?: true } = {}): StateResource[] => {
  const name = o.at ? 'main' : 'web', at = o.at ?? '', id = `vm-000${n}`, ip = o.ip ?? '198.51.100.20';
  return [
    { address: `${at}egret_static_ip.${name}`, type: 'egret_static_ip', name, dependencies: [...o.dependsOn ?? [], `${at}egret_vm.${name}`], attrs: { id: ip, address: ip, vm: id } },
    { address: `${at}egret_vm.${name}`, type: 'egret_vm', name, dependencies: o.dependsOn ?? [], ...o.sensitive ? { sensitive: ['user_data'] } : {}, attrs: { id, name: m.name, image: m.image, type: m.type, key: 'mei-laptop', user_data: m.userData ?? null, disk_size: 20, keep_disk: false, tags: m.tags ?? null, private_ip: `10.0.1.1${n}`, public_ip: ip, status: 'running' } },
  ];
};
const state = (lineage: string, resources: StateResource[], ip = '198.51.100.20') => stateText({ serial: 4, lineage, outputs: { site_ip: ip }, resources });

const laptop = (id: string, title: string, cwd: string, files: TerminalFile[], cloud: TerminalCloud, more: Partial<TerminalMachine> = {}): TerminalMachine => ({
  id, title, user: 'mei', host: 'mei-laptop', cwd, profile: 'tf-state', address: '192.168.1.20', keySeed: 'cld11-mei',
  now: '2026-12-17 10:00:00', boot: '2026-12-17 08:00:00', files: [...HOME_FILES, dir(INFRA), ...files], cloud, ...more,
});
const cloudOf = (vms: TerminalCloudVm[], addresses: TerminalCloud['addresses'], at: TerminalState[] = []): TerminalCloud => ({ account: 'lighthouse-dev', keypairs: [MEI_KEY], vms, addresses, states: { ...LOGIN, at } });
const tf = (folder: string, files: Record<string, string>) => Object.entries(files).map(([name, text]) => file(`${folder}/${name}`, text));
const DEV = `${INFRA}/dev`, PROD = `${INFRA}/prod`, WEB = `${INFRA}/modules/web`;

/** One folder with a local state: the key pair, web-1 and its IP; report-1 was made by hand and is in no configuration. */
const FLAT = { 'keypair.tf': KEYPAIR, 'outputs.tf': output('egret_static_ip.web.address'), 'provider.tf': PROVIDER, 'web.tf': `${server('"web-1"', { key: 'egret_keypair.mei.name' })}\n${address()}` };
const WEB_1 = vm('web-1', 'std-2');
const SITE = laptop('cld11-site', '梅的筆電 mei-laptop（~/infra 套用過，state 在本機）', INFRA, [...tf(INFRA, FLAT), ...installed(INFRA),
  file(`${INFRA}/terraform.tfstate`, state('8e2b7d90-41c3-4f6a-a5d8-c07e93b1f264', [KEY_STATE, ...webState(1, WEB_1, { dependsOn: ['egret_keypair.mei'] })]))], cloudOf([WEB_1, vm('report-1', 'micro-1')], [{ vm: 'web-1' }]));
/** The same folder after somebody has deleted the state: web-1 is the account's second VM. */
const ORDERS = 'order,title,qty\n1042,Winter Tides,2\n1043,The Lamp Room,1\n';
const orders = { files: [{ path: '/srv/orders.csv', kind: 'file' as const, mode: 0o644, owner: 'root', content: ORDERS }] };
const LOST = laptop('cld11-lost-lab', '梅的筆電 mei-laptop（terraform.tfstate 被刪掉了）', INFRA, [...tf(INFRA, FLAT), ...installed(INFRA)], cloudOf([vm('kai-test', 'micro-1', { tags: { env: 'dev' } }), { ...WEB_1, ...orders }], [{ vm: 'web-1' }]));

/** The shop's server gets a password in its first-boot script; the folder is in Git, its state is not ignored yet. */
const SHOP_INIT = "#!/bin/bash\necho 'DB_PASSWORD=${var.db_password}' > /etc/shop.env\n";
const SHOP = { 'outputs.tf': output('egret_static_ip.web.address'), 'provider.tf': PROVIDER, 'variables.tf': `variable "db_password" {
  type        = string
  description = "網站連資料庫用的密碼"
  sensitive   = true
}
`, 'web.tf': `${server('"shop-1"', { userData: JSON.stringify(SHOP_INIT) })}\n${address()}` };
const SHOP_1 = vm('shop-1', 'std-2', { userData: SHOP_INIT.replace('${var.db_password}', DB_PASSWORD) });
const SHOP_IGNORE = '.terraform/\nsecrets.auto.tfvars\n';
const SHOP_COMMIT: TerminalGitCommit = { id: 'first', message: 'Describe the shop as code', time: '2026-12-14 03:00:00', files: { '.gitignore': SHOP_IGNORE, '.terraform.lock.hcl': lockText('1.4.2', '~> 1.4.0'), ...SHOP } };
const TEAM = laptop('cld11-team-lab', '梅的筆電 mei-laptop（~/infra 在 Git 裡，state 還在本機）', INFRA, [...installed(INFRA).filter(f => !f.path.endsWith('.lock.hcl')), file(`${INFRA}/secrets.auto.tfvars`, `db_password = "${DB_PASSWORD}"\n`, 0o600),
  file(`${INFRA}/terraform.tfstate`, state('2c9d41ae-7b05-4e83-9f16-5ad0c3e8b724', webState(1, SHOP_1, { sensitive: true })))], cloudOf([SHOP_1], [{ vm: 'shop-1' }]),
  { git: { user: { name: 'Mei', email: 'mei@lighthouse.example' }, commits: [SHOP_COMMIT], repos: [{ path: INFRA, branches: { main: 'first' } }] } });
/** Two environments with a state each, both locked by CI: dev's job was cancelled, prod's is still running. */
const env = (name: 'dev' | 'prod', type: string) => ({ 'backend.tf': backend(name), 'outputs.tf': output('egret_static_ip.web.address'), 'provider.tf': PROVIDER, 'web.tf': `${server(`"${name}-web"`, { type: `"${type}"`, env: `"${name}"` })}\n${address()}` });
const DEV_VM = vm('dev-web', 'micro-1'), PROD_VM = vm('prod-web', 'std-2'), BOTH_IPS = [{ vm: 'dev-web' }, { vm: 'prod-web' }];
const DEV_LINEAGE = '61f0a3c8-92de-4b57-8a14-e7c25d90b3f6', PROD_LINEAGE = 'b47e08d1-3c6f-49a2-b5e0-19d8f7a26c43';
/** The locks' IDs, as the server tells them. */
const DEV_LOCK = '3f9c7a52-0d1e-8b46-a7c3-5e2f90b81d64', PROD_LOCK = 'a816d4e0-7b35-2c9f-4e08-d1f6c5a37b29';
const DEV_LOG = `2026-12-17T09:41:02Z 工作 #218 deploy-dev 開始，執行機器 ci@runner-7
2026-12-17T09:41:30Z $ terraform apply -auto-approve
2026-12-17T09:41:32Z Error: timeout while waiting for the egret API
2026-12-17T09:43:10Z 工作 #218 由 kai 取消（推錯分支）
2026-12-17T09:43:11Z 執行機器 runner-7 已關閉
`;
const PROD_LOG = `2026-12-17T09:12:12Z 工作 #214 deploy-prod 開始，執行機器 ci@runner-3
2026-12-17T09:12:44Z $ terraform apply -auto-approve
2026-12-17T09:12:47Z egret_vm.web: Modifying... [id=vm-0002]
2026-12-17T09:59:47Z egret_vm.web: Still modifying... [id=vm-0002, 47m00s elapsed]
`;
const LOCKED = laptop('cld11-lock-lab', '梅的筆電 mei-laptop（dev 與 prod 的 state 都被 CI 鎖著）', DEV, [dir(`${HOME}/ci`), file(`${HOME}/ci/deploy-dev-218.log`, DEV_LOG), file(`${HOME}/ci/deploy-prod-214.log`, PROD_LOG),
  dir(DEV), ...tf(DEV, env('dev', 'std-2')), ...installed(DEV, { env: 'dev' }), dir(PROD), ...tf(PROD, env('prod', 'std-4')), ...installed(PROD, { env: 'prod' })], cloudOf([DEV_VM, PROD_VM], BOTH_IPS, [
  { path: 'lighthouse/dev', state: state(DEV_LINEAGE, webState(1, DEV_VM)), lock: { operation: 'OperationTypeApply', id: DEV_LOCK, who: 'ci@runner-7', created: '2026-12-17 09:41:31' } },
  { path: 'lighthouse/prod', state: state(PROD_LINEAGE, webState(2, PROD_VM, { ip: '198.51.100.21' }), '198.51.100.21'), lock: { operation: 'OperationTypeApply', id: PROD_LOCK, who: 'ci@runner-3', created: '2026-12-17 09:12:45' } },
]));

/** dev uses the module modules/web; prod has only its provider so far. */
const IN_MODULE = (n: number, m: TerminalCloudVm) => webState(n, m, { at: 'module.web.' });
const DEV_STD = vm('dev-web', 'micro-1');
const MODULAR = laptop('cld11-module-lab', '梅的筆電 mei-laptop（dev 用了模組 modules/web，prod 還是空的）', DEV, [dir(`${INFRA}/modules`), dir(WEB), ...tf(WEB, { 'main.tf': MODULE.main, 'outputs.tf': MODULE.outputs, 'variables.tf': MODULE.variables }),
  dir(DEV), ...tf(DEV, { 'backend.tf': backend('dev'), 'main.tf': call('dev', 'micro-1'), 'outputs.tf': output('module.web.site_ip'), 'provider.tf': PROVIDER }), ...installed(DEV, { env: 'dev', module: true }),
  dir(PROD), ...tf(PROD, { 'provider.tf': PROVIDER })], cloudOf([DEV_STD], [{ vm: 'dev-web' }], [{ path: 'lighthouse/dev', state: state(DEV_LINEAGE, IN_MODULE(1, DEV_STD)) }]));

/** dev before there was a module: the server has orders on its disk. */
const DEV_ORDERS = { ...DEV_STD, ...orders };
const MOVE = laptop('cld11-move-lab', '梅的筆電 mei-laptop（dev 還沒有用模組，dev-web 上有訂單檔）', DEV, [dir(DEV), ...tf(DEV, env('dev', 'micro-1')), ...installed(DEV, { env: 'dev' })],
  cloudOf([DEV_ORDERS], [{ vm: 'dev-web' }], [{ path: 'lighthouse/dev', state: state(DEV_LINEAGE, webState(1, DEV_ORDERS)) }]));

const heredoc = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}EOF`;
const SUMMARY = "grep -E '^  # |^Plan|^No changes'";
const WHO = "terraform plan 2>&1 | grep -E 'ID=|Who:|Created:'";
const APPLY = 'terraform apply -auto-approve', LOG_IN = 'source ~/state.env', QUIET_INIT = 'terraform init > /dev/null', MOVE_STATE = 'echo yes | terraform init';
const REPORT = `resource "egret_vm" "report" {
  name  = "report-1"
  image = "ubuntu-24.04"
  type  = "micro-1"
  key   = egret_keypair.mei.name
  tags = {
    env = "prod"
  }
}
`;
const PULL_BACKUP = 'terraform state pull > ~/before-move.tfstate';
const WITH_BACKEND = heredoc('backend.tf', backend('shop'));
const IGNORE_STATE = `printf 'terraform.tfstate*\\n' >> .gitignore`;
const COMMIT_BACKEND = "git add . && git commit -qm 'Keep the state on the server'";
const PROD_BACKEND = 'sed s/dev/prod/ ../dev/backend.tf > backend.tf', PROD_MAIN = heredoc('main.tf', call('prod', 'std-4')), PROD_OUTPUT = 'cp ../dev/outputs.tf .';
const MODULE_FILES = ['mkdir -p ../modules/web', heredoc('../modules/web/variables.tf', MODULE.variables), heredoc('../modules/web/main.tf', MODULE.main), heredoc('../modules/web/outputs.tf', MODULE.outputs)];
const USE_MODULE = ['rm web.tf', heredoc('main.tf', call('dev', 'micro-1')), heredoc('outputs.tf', output('module.web.site_ip'))];
const MOVE_VM = 'terraform state mv egret_vm.web module.web.egret_vm.main', MOVE_IP = 'terraform state mv egret_static_ip.web module.web.egret_static_ip.main';

export const CLD11: LessonContent = {
  lessonId: 'CLD11',
  motivation: '燈塔書房的基礎設施已經寫成程式碼，不過到目前為止只有梅一個人、一台筆電在執行 Terraform。接下來，凱也要能修改，合併之後由 CI 自動套用，測試與正式環境還要各自獨立。問題馬上出現：Terraform 靠一個叫 state 的檔案記得「設定檔裡的哪一段，是帳號裡的哪一台主機」，這個檔案在梅的筆電上，裡面還有資料庫密碼。檔案弄丟了怎麼辦？兩個人同時套用，聽誰的？兩個環境的設定有九成相同，要複製一份嗎？這一課把 state 搬到大家共用的地方並加上鎖定，學會判斷一個鎖能不能解開，再把重複的設定抽成模組，而且過程中一台主機都不重建。',
  sections: [
    {
      id: 'cld11-s-state', title: 'state 記得哪一段設定是哪一台主機',
      blocks: [
        { type: 'p', text: '設定檔寫的是 `egret_vm.web`，雲端帳號裡看得到的是 `vm-0001`。兩者的對應關係不在設定檔裡，也不在帳號裡，只記在 state。`terraform plan` 先用 state 找到每個資源的 ID，向帳號查詢現在的狀況，再和設定檔比較。下面把 state 暫時移走，看看少了它會怎樣：' },
        { type: 'example', id: 'cld11-state' },
        { type: 'p', text: '主機還在執行，設定檔也沒有改，計畫卻要新增三個資源，因為 Terraform 已經不知道它們存在。這時套用會有兩種結果：名稱不能重複的資源（例如金鑰對）會失敗；允許重複的資源則會多出一份，開始計費，舊的那一份從此沒有人管理。把檔案放回去，計畫就恢復成沒有變更。' },
        { type: 'table', head: ['state 裡有什麼', '用途'], rows: [
          ['資源的位址與 ID，例如 `egret_vm.web` 與 `vm-0001`', '知道設定檔的哪一段對應帳號裡的哪一個資源'],
          ['每個屬性上次的值', '計算差異，列出要修改的參數'],
          ['資源之間的相依關係', '設定已經刪掉時，仍然知道刪除的順序'],
          ['輸出值', '`terraform output` 不用重新查詢帳號'],
          ['`serial` 與 `lineage`', '分辨哪一份比較新、是不是同一份 state 的後代'],
        ] },
        { type: 'callout', tone: 'warning', title: '不要手動編輯 state', text: 'state 是文字檔，看起來可以直接修改，但是少一個逗號或改錯一個 ID，下一次套用就可能刪錯資源。要改它，用 `terraform state` 的子指令：它會檢查位址，state 在本機時還會先留下備份。' },
      ],
    },
    {
      id: 'cld11-s-import', title: '把已經存在的資源接進來',
      blocks: [
        { type: 'p', text: 'state 真的救不回來，或是帳號裡本來就有手動建立的主機，都不需要刪掉重建。`terraform import 位址 ID` 把一個已經存在的資源登記到 state。順序是先在設定檔寫好 `resource` 區塊，再匯入，最後看計畫：' },
        { type: 'example', id: 'cld11-import' },
        { type: 'p', text: '匯入只改 state，不會修改主機，也不會幫你寫設定檔。所以匯入之後的計畫就是檢查表：`No changes` 代表設定檔寫的和實際的主機完全一樣；出現 `~`，是設定檔有一個值和現況不同，決定要改哪一邊；出現 `must be replaced`，先不要套用，通常是匯入了錯誤的 ID，或是映像、名稱這類不能原地修改的參數寫錯了。' },
        { type: 'callout', tone: 'note', title: '有些值查不到', text: '匯入時，provider 只能填入雲端帳號查得到的屬性。白鷺雲不提供建立時的初始化腳本，所以設定檔若寫了 `user_data`，匯入後的計畫會是重建。真實的 provider 也有類似的情況，文件通常會列出哪些參數不會讀回來。遇到時先查文件，不要為了讓計畫通過就直接套用。' },
        { type: 'p', text: '匯入也可以寫成設定檔裡的 `import` 區塊，指明 `to`（位址）與 `id`，下一次計畫會列出要匯入的資源，套用時才真的執行。一次要接進很多資源，或是需要別人審查時，用區塊比較合適；官方說明在 `developer.hashicorp.com` 的「import block reference」。模擬環境只有指令的形式。' },
      ],
    },
    {
      id: 'cld11-s-remote', title: '把 state 搬到大家共用的地方',
      blocks: [
        { type: 'p', text: '既然 state 這麼重要，能不能放進 Git？不行，原因有兩個。第一，它包含密碼這類資料的明文；第二，Git 不會阻止兩個人同時套用，合併兩份 state 也沒有意義。先看第一點。燈塔書房的主機在第一次開機時，會把資料庫密碼寫進設定，變數已經標上 `sensitive = true`：' },
        { type: 'example', id: 'cld11-secret' },
        { type: 'p', text: '`sensitive` 讓計畫、套用與 `show` 在畫面上印出 `(sensitive value)`，避免密碼留在 CI 的記錄裡。但它不是加密：同一個值在 state 檔案裡是明文，能讀 state 的人就看得到密碼。所以 state 要放在有權限控管、傳輸與儲存都加密的地方，而且只讓需要的人讀取。' },
        { type: 'p', text: '`backend` 區塊告訴 Terraform 把 state 放在哪裡。這裡用 `http` 這一種，放在團隊的 state 伺服器；真實的環境更常用雲端的物件儲存，例如 `s3`、`azurerm`、`gcs`，參數不同，流程一樣。加上區塊之後要重新執行 `terraform init`，由它把現有的 state 搬過去：' },
        { type: 'example', id: 'cld11-remote' },
        { type: 'p', text: '`backend` 區塊不能使用變數，帳號密碼也不要寫進去，因為設定檔會進 Git。這裡改用環境變數 `TF_HTTP_USERNAME` 與 `TF_HTTP_PASSWORD`，放在 `~/state.env`，不在專案資料夾裡。搬完之後，所有指令都直接讀寫伺服器上的 state，要看內容則用 `terraform state pull`。' },
        { type: 'callout', tone: 'warning', title: '搬完之後，筆電上還留著一份明文', text: '本機的 `terraform.tfstate` 變成 0 個位元組，但是 `terraform.tfstate.backup` 仍然是搬移前的完整內容，密碼也在裡面。確認遠端的 state 正常之後，把這個檔案刪掉，並且用 `.gitignore` 排除 `terraform.tfstate*`。自己用 `terraform state pull > 檔案` 留下的備份也是明文，一樣不能進 Git。' },
        { type: 'p', text: '`init` 問要不要複製時，回答 `no` 會從空的 state 開始，本機的檔案一樣會被清空，只剩 `.backup`。若下一次計畫突然想把所有資源重新建立一次，先檢查是不是這一步答錯了，不要套用。' },
      ],
    },
    {
      id: 'cld11-s-lock', title: '鎖定：一次只有一個人能改',
      blocks: [
        { type: 'p', text: '兩個人同時套用時，兩邊都讀到同一份舊的 state，各自修改，後寫入的就蓋掉先寫入的：帳號裡多了一台主機，state 卻沒有記錄。鎖定可以避免這種情況。backend 設定了 `lock_address` 與 `unlock_address` 之後，`apply`、`import`、`state mv` 這類會寫入 state 的指令在開始時先上鎖，結束時解鎖，其他人這段時間會被擋下。`plan` 不會修改資源，但也會上鎖，以免依照別人正在修改的 state 計算：' },
        { type: 'example', id: 'cld11-locked' },
        { type: 'p', text: '訊息裡的 `Lock Info` 說明是誰（`Who`）、在做什麼（`Operation`）、從什麼時候開始（`Created`，世界標準時間）。`state list` 與 `output` 只讀取資料，不需要鎖，所以照常可以執行。大部分的時候，正確的做法就是等對方做完。' },
        { type: 'p', text: '如果執行 Terraform 的程式突然中斷，例如 CI 的執行機器被關掉，就沒有人來解鎖，鎖會一直留著。這時才用 `terraform force-unlock 鎖的ID`。它不會檢查對方是不是還在執行，所以動手之前，依序確認三件事：' },
        { type: 'table', head: ['要確認的事', '怎麼確認'], rows: [
          ['1. 這個鎖是誰的？', '看 `Who` 與 `Operation`，找到對應的人或 CI 工作'],
          ['2. 那個工作真的已經停了嗎？', '看工作的記錄，或直接問本人；只看鎖存在多久並不可靠，大型的變更可能要一個小時'],
          ['3. 如果判斷錯了會怎樣？', '兩邊同時寫入 state，後寫的蓋掉先寫的，帳號裡的資源從此沒有記錄。承擔不起就繼續等'],
        ] },
        { type: 'p', text: '指令裡的 ID 不是保險。本課用的 `http` backend 不核對 ID，決定解開哪一個鎖的是你所在的資料夾：在 `prod` 的資料夾貼上 `dev` 的 ID，解開的是 `prod` 的鎖。有些 backend 會核對，例如 S3，ID 不符就拒絕。所以先用 `pwd` 確認自己在哪個資料夾，再確認上面三件事。' },
        { type: 'callout', tone: 'warning', title: '沒有設定鎖定，也不會提醒你', text: '`http` backend 只有寫了 `lock_address` 才會鎖定；沒有寫就不鎖，而且不會有任何訊息。其他種類的 backend 也不是每一種都支援，要看各自的文件。另外，鎖只擋得住同樣會上鎖的人：同事的設定少了這一行，或是在指令加上 `-lock=false`，一樣寫得進去。所以 backend 的設定要一起放在 Git，讓每個人與 CI 用同一份。' },
      ],
    },
    {
      id: 'cld11-s-module', title: '用模組讓兩個環境共用同一份設定',
      blocks: [
        { type: 'p', text: 'CLD10 的最後留下一個問題：同一份 state 裡，`egret_vm.web` 只能是一台主機，換一組變數會把測試環境改成正式環境。要讓兩個環境並存，做法是一個環境一個資料夾，各有自己的 backend 位址，也就有自己的 state。共同的部分放進模組，不用複製。模組就是一個放了 `.tf` 檔案的資料夾：' },
        { type: 'example', id: 'cld11-module' },
        { type: 'table', head: ['檔案或寫法', '作用'], rows: [
          ['`modules/web/variables.tf`', '模組的輸入：呼叫的人要給哪些值'],
          ['`modules/web/main.tf`', '模組管理的資源；裡面只用自己的變數，看不到外面的資源'],
          ['`modules/web/outputs.tf`', '模組的輸出：外面用 `module.web.site_ip` 取用，沒有輸出的就拿不到'],
          ['`module "web" { source = "../modules/web" … }`', '呼叫模組；除了 `source`，其他參數就是模組的變數'],
        ] },
        { type: 'p', text: '模組裡的資源在 state 中的位址，前面會加上模組的名稱，例如 `module.web.egret_vm.main`。新增一個 `module` 區塊或改了 `source` 之後，要再執行一次 `terraform init`。改模組的內容不用重新執行，但是每個使用它的環境都要各自計畫與套用，所以可以先在 dev 套用，確認沒有問題，再到 prod。' },
        { type: 'callout', tone: 'tip', title: '什麼值得抽成模組？', text: '同樣的一組資源至少出現兩次，而且應該一起改變，才值得抽出來。只用一次的資源直接寫在資料夾裡，比較容易讀。變數也不用把每個參數都開放：讓環境之間真的不同的值（名稱、機型）成為變數，其他的固定在模組裡，兩個環境才會保持一致。' },
        { type: 'p', text: 'Terraform 另外有 `workspace` 指令，可以在同一個資料夾切換好幾份 state。官方文件不建議用它區隔需要不同權限的環境，因為所有的 workspace 共用同一個 backend，也容易忘記自己正在哪一個。分開的資料夾一眼就看得出來。' },
      ],
    },
    {
      id: 'cld11-s-move', title: '重新整理設定，但不重建主機',
      blocks: [
        { type: 'p', text: '把資源改名或搬進模組，對人來說只是整理，對 Terraform 卻是「舊的位址不見了，多了一個新的位址」，計畫會是刪一台、建一台。`terraform state mv 舊位址 新位址` 告訴它這兩個是同一個資源：' },
        { type: 'example', id: 'cld11-move' },
        { type: 'p', text: '改完位址，計畫就沒有變更，主機的 ID 也沒有變。整理的原則是：設定與 state 一起改，直到計畫是 `No changes`，中間不要套用。先用 `-dry-run` 看看會改什麼；state 在本機時，指令會留下備份檔，遠端的 state 不會，所以先執行 `terraform state pull > ~/before-move.tfstate` 自己留一份，用完刪除。' },
        { type: 'table', head: ['你想做的事', '指令', '帳號裡的資源'], rows: [
          ['資源改名、搬進或搬出模組', '`terraform state mv 舊 新`', '不變'],
          ['不再用這份設定管理，但主機要留著', '`terraform state rm 位址`，並移除設定裡的區塊', '不變，從此要用別的方式管理'],
          ['真的不要這台主機了', '移除設定裡的區塊，再 `terraform apply`', '刪除'],
        ] },
        { type: 'p', text: '搬移也可以寫在設定檔裡：`moved` 區塊用 `from` 與 `to` 記下舊位址與新位址，計畫時 Terraform 會自動改用新的位址。它跟著程式碼一起審查，每個環境下一次計畫都會套用到，不用逐一執行指令；模組給很多人使用時，這是比較好的做法。不再管理的資源則有對應的 `removed` 區塊。說明在 `developer.hashicorp.com` 的「moved block reference」與「removed block reference」。' },
        { type: 'callout', tone: 'note', title: '模擬環境的範圍', text: '這裡的 Terraform 比照 1.17 版的指令與訊息。白鷺雲、state 伺服器與密碼都是課程虛構的，不會連線。`moved`、`import`、`removed` 區塊，registry 或 Git 來源的模組，巢狀的模組與 `workspace` 在這裡會回報「模擬環境不支援」，在真實的 Terraform 都可以使用。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  terminal: {
    machines: [SITE, TEAM, LOCKED, MODULAR, LOST, MOVE],
    examples: [
      {
        id: 'cld11-state', title: '少了 state，Terraform 就不認得主機', machine: 'cld11-site',
        description: '列出 state 裡的資源，把檔案移走再計畫與套用，最後放回去。',
        steps: [
          { command: 'terraform state list', output: "egret_keypair.mei\negret_static_ip.web\negret_vm.web" },
          { command: `grep '"id"' terraform.tfstate`, output: "            \"id\": \"mei-laptop\",\n            \"id\": \"198.51.100.20\",\n            \"id\": \"vm-0001\"," },
          { command: 'mv terraform.tfstate ~/lost.tfstate', output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_keypair.mei will be created\n  # egret_static_ip.web will be created\n  # egret_vm.web will be created\nPlan: 3 to add, 0 to change, 0 to destroy." },
          { command: `${APPLY} 2>&1 | grep Error`, output: "│ Error: importing the key pair mei-laptop: a key pair named mei-laptop already exists" },
          { command: 'mv ~/lost.tfstate terraform.tfstate', output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "No changes. Your infrastructure matches the configuration." },
        ],
      },
      {
        id: 'cld11-import', title: '接手一台手動建立的主機', machine: 'cld11-site',
        description: 'report-1 是用 egret 手動建立的。寫好設定、匯入、確認計畫沒有變更。',
        steps: [
          { command: 'egret vm list', output: "ID       NAME      TYPE     IMAGE         STATUS   PUBLIC IP      PRIVATE IP\nvm-0001  web-1     std-2    ubuntu-24.04  running  198.51.100.20  10.0.1.11\nvm-0002  report-1  micro-1  ubuntu-24.04  running  203.0.113.11   10.0.1.12" },
          { command: heredoc('report.tf', REPORT), output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_vm.report will be created\nPlan: 1 to add, 0 to change, 0 to destroy." },
          { command: 'terraform import egret_vm.report vm-0002', output: "egret_vm.report: Importing from ID \"vm-0002\"...\negret_vm.report: Import prepared!\n  Prepared egret_vm for import\negret_vm.report: Refreshing state... [id=vm-0002]\n\nImport successful!\n\nThe resources that were imported are shown above. These resources are now in\nyour Terraform state and will henceforth be managed by Terraform.\n" },
          { command: `terraform plan | ${SUMMARY}`, output: "No changes. Your infrastructure matches the configuration." },
        ],
      },
      {
        id: 'cld11-secret', title: 'sensitive 只藏在畫面上', machine: 'cld11-team-lab',
        description: '看變數的宣告與畫面上的輸出，再直接看 state 檔案。密碼是課程虛構的。',
        steps: [
          { command: 'cat variables.tf', output: "variable \"db_password\" {\n  type        = string\n  description = \"網站連資料庫用的密碼\"\n  sensitive   = true\n}" },
          { command: "terraform show | grep -E 'name|user_data'", output: "    name       = \"shop-1\"\n    user_data  = (sensitive value)" },
          { command: "grep -o 'FAKE-[a-z-]*' terraform.tfstate", output: "FAKE-db-password-for-class" },
        ],
      },
      {
        id: 'cld11-remote', title: '把本機的 state 搬到伺服器', machine: 'cld11-team-lab',
        description: '寫 backend 區塊，設定登入用的環境變數，重新 init 並回答 yes，再看本機剩下什麼。',
        steps: [
          { command: WITH_BACKEND, output: "" },
          { command: 'terraform plan 2>&1 | head -n 4', output: "╷\n│ Error: Backend initialization required, please run \"terraform init\"\n│ \n│ Reason: Initial configuration of the requested backend \"http\"" },
          { command: LOG_IN, output: "" },
          { command: `${MOVE_STATE} | head -n 12`, output: "Initializing the backend...\nDo you want to copy existing state to the new backend?\n  Pre-existing state was found while migrating the previous \"local\" backend to the\n  newly configured \"http\" backend. No existing state was found in the newly\n  configured \"http\" backend. Do you want to copy this state to the new \"http\"\n  backend? Enter \"yes\" to copy and \"no\" to start with an empty state.\n\n  Enter a value: \n\nSuccessfully configured the backend \"http\"! Terraform will automatically\nuse this backend unless the backend configuration changes.\n" },
          { command: 'terraform state list', output: "egret_static_ip.web\negret_vm.web" },
          { command: `terraform plan | ${SUMMARY}`, output: "No changes. Your infrastructure matches the configuration." },
          { command: 'wc -c terraform.tfstate terraform.tfstate.backup', output: "   0 terraform.tfstate\n1706 terraform.tfstate.backup\n1706 total" },
          { command: "grep -c 'FAKE-' terraform.tfstate.backup", output: "1" },
        ],
      },
      {
        id: 'cld11-locked', title: '別人正在套用時', machine: 'cld11-lock-lab',
        description: 'dev 的 state 被 CI 鎖著：計畫被擋下，讀取的指令照常執行。',
        steps: [
          { command: LOG_IN, output: "" },
          { command: 'grep address backend.tf', output: "    address        = \"https://state.shirasagi.example/lighthouse/dev\"\n    lock_address   = \"https://state.shirasagi.example/lighthouse/dev/lock\"\n    unlock_address = \"https://state.shirasagi.example/lighthouse/dev/lock\"" },
          { command: 'terraform plan', output: "╷\n│ Error: Error acquiring the state lock\n│ \n│ Error message: HTTP remote state already locked:\n│ ID=3f9c7a52-0d1e-8b46-a7c3-5e2f90b81d64\n│ Lock Info:\n│   ID:        3f9c7a52-0d1e-8b46-a7c3-5e2f90b81d64\n│   Path:      \n│   Operation: OperationTypeApply\n│   Who:       ci@runner-7\n│   Version:   1.17.3\n│   Created:   2026-12-17 09:41:31 +0000 UTC\n│   Info:      \n│ \n│ \n│ Terraform acquires a state lock to protect the state from being written\n│ by multiple users at the same time. Please resolve the issue above and try\n│ again. For most commands, you can disable locking with the \"-lock=false\"\n│ flag, but this is not recommended.\n╵" },
          { command: 'terraform state list', output: "egret_static_ip.web\negret_vm.web" },
        ],
      },
      {
        id: 'cld11-module', title: '模組的內容，與使用它的 dev', machine: 'cld11-module-lab',
        description: '讀模組的三個檔案與 dev 的呼叫，再看資源在 state 裡的位址。',
        steps: [
          { command: 'ls .. ../modules/web', output: "..:\ndev/  modules/  prod/\n\n../modules/web:\nmain.tf  outputs.tf  variables.tf" },
          { command: 'cat ../modules/web/main.tf', output: "terraform {\n  required_providers {\n    egret = {\n      source = \"registry.example/shirasagi/egret\"\n    }\n  }\n}\n\nresource \"egret_vm\" \"main\" {\n  name  = \"${var.env}-web\"\n  image = \"ubuntu-24.04\"\n  type  = var.type\n  key   = var.key\n  tags = {\n    env = var.env\n  }\n}\n\nresource \"egret_static_ip\" \"main\" {\n  vm = egret_vm.main.id\n}" },
          { command: 'cat ../modules/web/variables.tf', output: "variable \"env\" {\n  type        = string\n  description = \"環境名稱：dev 或 prod\"\n}\n\nvariable \"type\" {\n  type        = string\n  description = \"網站主機的機型\"\n  default     = \"micro-1\"\n}\n\nvariable \"key\" {\n  type        = string\n  description = \"金鑰對的名稱\"\n}" },
          { command: 'cat ../modules/web/outputs.tf main.tf outputs.tf', output: "output \"site_ip\" {\n  value = egret_static_ip.main.address\n}\nmodule \"web\" {\n  source = \"../modules/web\"\n  env    = \"dev\"\n  type   = \"micro-1\"\n  key    = \"mei-laptop\"\n}\noutput \"site_ip\" {\n  value = module.web.site_ip\n}" },
          { command: LOG_IN, output: "" },
          { command: 'terraform state list', output: "module.web.egret_static_ip.main\nmodule.web.egret_vm.main" },
          { command: 'terraform output', output: "site_ip = \"198.51.100.20\"" },
        ],
      },
      {
        id: 'cld11-move', title: '改本地名稱，不重建主機', machine: 'cld11-site',
        description: '把 egret_vm.web 改名為 egret_vm.shop：先看計畫，再改 state，最後確認沒有變更。',
        steps: [
          { command: `sed -i 's/"egret_vm" "web"/"egret_vm" "shop"/; s/egret_vm.web/egret_vm.shop/' web.tf`, output: "" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # egret_static_ip.web will be updated in-place\n  # egret_vm.shop will be created\n  # egret_vm.web will be destroyed\n  # (because egret_vm.web is not in configuration)\nPlan: 1 to add, 1 to change, 1 to destroy." },
          { command: 'terraform state mv -dry-run egret_vm.web egret_vm.shop', output: "Would move \"egret_vm.web\" to \"egret_vm.shop\"" },
          { command: 'terraform state mv egret_vm.web egret_vm.shop', output: "Move \"egret_vm.web\" to \"egret_vm.shop\"\nSuccessfully moved 1 object(s)." },
          { command: `terraform plan | ${SUMMARY}`, output: "No changes. Your infrastructure matches the configuration." },
          { command: 'ls terraform.tfstate*', output: "terraform.tfstate  terraform.tfstate.1797501600.backup" },
        ],
      },
    ],
    exercises: [
      {
        id: 'cld11-ex-import', title: '把弄丟的 state 接回來', machine: 'cld11-lost-lab',
        statement: '有人清理資料夾時刪掉了 `~/infra` 的 `terraform.tfstate`，也沒有備份。帳號裡的主機都還在執行，web-1 的磁碟上有訂單檔 `/srv/orders.csv`，所以不可以重建。請用 `egret` 找出現有資源的 ID，把設定檔裡的三個資源（`egret_keypair.mei`、`egret_vm.web`、`egret_static_ip.web`）匯入 state。金鑰對的 ID 就是它的名稱，固定 IP 的 ID 就是它的位址。完成後 `terraform plan` 沒有變更；帳號裡另一台 kai-test 不歸這份設定管理，不要動它。輸出值 `site_ip` 也要回到 state。',
        checks: [
          { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', staticIp: true, file: { path: '/srv/orders.csv', contains: '1043' } },
          { kind: 'cloud-vm', name: 'kai-test', status: 'running' },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.web', attributes: { id: 'vm-0002' } },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_keypair.mei', attributes: { id: 'mei-laptop' } },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_static_ip.web', attributes: { vm: 'vm-0002' } },
          { kind: 'tf-plan', dir: INFRA },
        ],
        solution: ['egret vm list', 'egret ip list', 'terraform import egret_keypair.mei mei-laptop', 'terraform import egret_vm.web vm-0002', 'terraform import egret_static_ip.web 198.51.100.20', "terraform plan | grep -A 1 -E '^  # |^Plan|^Changes'", APPLY],
        mistakes: [
          { commands: [APPLY], why: '沒有匯入就套用：金鑰對的名稱已經存在而失敗，state 裡還是沒有 web-1' },
          { commands: ['terraform import egret_vm.web vm-0001'], why: 'vm-0001 是 kai-test：匯入成功，計畫卻要把它換成 web-1，套用就會刪掉別人的主機' },
          { commands: ['terraform import egret_keypair.mei mei-laptop', 'terraform import egret_vm.web vm-0002', `terraform plan | ${SUMMARY}`], why: '少了固定 IP：計畫會想再申請一個新的位址' },
          { commands: ['egret vm terminate web-1', 'egret keypair delete mei-laptop', APPLY], why: '刪掉重建讓計畫乾淨了，但是主機換了一台，訂單檔也沒有了' },
        ],
        hints: [
          '`egret vm list` 列出 ID 與名稱，`egret ip list` 列出固定 IP 綁在哪一台。注意 web-1 不是第一台。',
          '指令的順序是「位址、ID」：`terraform import egret_vm.web vm-0002`。每個資源執行一次。',
          '三個都匯入之後，計畫只剩輸出值 `site_ip` 要寫回 state，資源都沒有變更；這時 `terraform apply -auto-approve` 是安全的。',
        ],
        explanation: '設定檔與主機都沒有問題，缺的只是兩者的對應，所以用匯入補回來，帳號裡的東西一樣都不用動。匯入後先看計畫，沒有任何資源要新增、修改或刪除，才套用，把輸出值寫回 state。vm-0001 是 kai-test，這也是為什麼要先列出主機：匯入錯誤的 ID 不會失敗，要到計畫出現 `must be replaced` 才看得出來。之後把 state 放到有備份、有鎖定的遠端，這種事故就不容易再發生。',
      },
      {
        id: 'cld11-ex-remote', title: '搬到遠端，並確認密碼不會進 Git', machine: 'cld11-team-lab',
        statement: `把 \`~/infra\` 的 state 搬到團隊的伺服器：在 \`backend.tf\` 寫 \`http\` backend，位址是 \`${SERVER}/shop\`，鎖定與解鎖的位址都是它後面加上 \`/lock\`。登入用的帳號密碼在 \`~/state.env\`，用 \`source ~/state.env\` 載入，不要寫進設定檔。搬移之後 \`terraform plan\` 要沒有變更。state 與它的備份有密碼的明文，不能進 Git：更新 \`.gitignore\`，再把 \`backend.tf\` 與 \`.gitignore\` 提交到 main，讓 \`git status\` 是乾淨的。`,
        checks: [
          { kind: 'tf-backend', dir: INFRA, address: `${SERVER}/shop`, locking: true },
          { kind: 'tf-plan', dir: INFRA },
          { kind: 'tf-resource', dir: INFRA, address: 'egret_vm.web', attributes: { id: 'vm-0001' } },
          { kind: 'tf-lock', address: `${SERVER}/shop`, held: false },
          { kind: 'branch', repo: INFRA, name: 'main', file: { path: 'backend.tf', includes: 'lock_address' }, never: ['terraform.tfstate', 'terraform.tfstate.backup', 'secrets.auto.tfvars', '.terraform'] },
          { kind: 'worktree', repo: INFRA, clean: true },
        ],
        solution: [WITH_BACKEND, LOG_IN, MOVE_STATE, `terraform plan | ${SUMMARY}`, IGNORE_STATE, 'rm terraform.tfstate.backup', 'git status --short', COMMIT_BACKEND],
        mistakes: [
          { commands: [WITH_BACKEND, LOG_IN, MOVE_STATE, COMMIT_BACKEND], why: '沒有先更新 .gitignore：terraform.tfstate.backup 跟著進了 Git，密碼從此留在歷史裡' },
          { commands: [WITH_BACKEND, LOG_IN, 'echo no | terraform init', IGNORE_STATE, COMMIT_BACKEND], why: '回答 no：遠端是空的，本機的檔案也清空了，計畫想重新建立所有資源' },
          { commands: [heredoc('backend.tf', `terraform {\n  backend "http" {\n    address = "${SERVER}/shop"\n  }\n}\n`), LOG_IN, MOVE_STATE, IGNORE_STATE, COMMIT_BACKEND], why: '沒有寫 lock_address：搬移成功，也沒有任何警告，但是兩個人可以同時套用' },
          { commands: [heredoc('backend.tf', backend('shop').replace('    address ', `    username       = "${LOGIN.username}"\n    password       = "${LOGIN.password}"\n    address `)), MOVE_STATE, IGNORE_STATE, COMMIT_BACKEND], why: '密碼寫進 backend.tf 也能用，但是它就這樣提交到 Git 了' },
          { commands: [WITH_BACKEND, MOVE_STATE, IGNORE_STATE, COMMIT_BACKEND], why: '忘了載入 ~/state.env：伺服器拒絕連線，state 還在本機' },
        ],
        hints: [
          '`backend "http" { … }` 寫在 `terraform { … }` 裡面，三個參數是 `address`、`lock_address`、`unlock_address`。範例裡有完整的寫法。',
          '`init` 會問要不要複製現有的 state，用 `echo yes | terraform init` 回答。',
          '`git status --short` 會列出還沒有被忽略的檔案。`.gitignore` 加上一行 `terraform.tfstate*`，就包含 state 與它的備份。',
        ],
        explanation: '搬移分成兩件事：讓 Terraform 改用遠端，以及清理留在本機的內容。`backend.tf` 可以放心提交，因為它只有位址；帳號密碼從環境變數取得。`terraform.tfstate.backup` 是最容易漏掉的：`init` 沒有提到它，裡面卻有搬移前的所有明文。Git 的歷史會一直保留，提交之後才刪除並沒有用，那組密碼就必須更換。',
      },
      {
        id: 'cld11-ex-unlock', title: '解開一個沒有人在用的鎖', machine: 'cld11-lock-lab',
        statement: '梅把 `~/infra/dev` 的網站主機從 micro-1 改成 std-2，套用時卻被鎖擋下。CI 工作的記錄在 `~/ci/`。請依照三件事判斷 dev 的鎖：是誰的、那個工作是不是已經停了、解錯了會怎樣。確認可以解開之後，解開 dev 的鎖，看過計畫再套用。只處理 dev：prod 的鎖不要動。',
        checks: [
          { kind: 'tf-lock', address: `${SERVER}/dev`, held: false },
          { kind: 'tf-lock', address: `${SERVER}/prod`, held: true },
          { kind: 'cloud-vm', name: 'dev-web', status: 'running', type: 'std-2', staticIp: true },
          { kind: 'cloud-vm', name: 'prod-web', status: 'running', type: 'std-2' },
          { kind: 'tf-plan', dir: DEV },
        ],
        solution: [LOG_IN, WHO, 'cat ~/ci/deploy-dev-218.log', `echo yes | terraform force-unlock ${DEV_LOCK}`, `terraform plan | ${SUMMARY}`, APPLY],
        mistakes: [
          { commands: [LOG_IN, `${APPLY} -lock=false`], why: '略過鎖定雖然套用成功，留下的鎖還在，下一個人照樣被擋下；養成這個習慣，鎖就失去作用' },
          { commands: [LOG_IN, `terraform force-unlock ${DEV_LOCK}`, APPLY], why: '沒有回答 yes：鎖沒有解開，套用也被擋下' },
          { commands: [LOG_IN, `echo yes | terraform force-unlock ${DEV_LOCK}`], why: '鎖解開了，但是變更還沒有套用，dev-web 仍然是 micro-1' },
          { commands: [LOG_IN, `echo yes | terraform force-unlock ${DEV_LOCK}`, APPLY, 'cd ../prod', `echo yes | terraform force-unlock ${PROD_LOCK}`], why: '順手把 prod 的鎖也解開了，而 prod 的部署還在進行' },
        ],
        hints: [
          '先 `source ~/state.env`，再執行 `terraform plan`，從 `Lock Info` 抄下 `ID` 與 `Who`。',
          '`Who` 是 `ci@runner-7`。在 `~/ci/` 找到由 runner-7 執行的工作，看最後幾行：它結束了嗎？',
          '解鎖需要回答 yes：`echo yes | terraform force-unlock 鎖的ID`。解開之後先看計畫，再 `terraform apply -auto-approve`。',
        ],
        explanation: '鎖是 `ci@runner-7` 的，對應工作 #218；記錄寫著工作已經取消，執行機器也關閉了，不會有人回來寫入 state，所以可以解開。解開之後還要再看一次計畫：中斷的工作可能已經做了一部分。這裡的計畫只有機型的原地修改，代表 #218 沒有改到任何東西。取消 CI 工作之前，先讓 Terraform 正常結束，它就會自己解鎖。',
      },
      {
        id: 'cld11-ex-wait', title: '這個鎖可以解嗎？', machine: 'cld11-lock-lab',
        statement: '同一台筆電，這次輪到 prod。`~/infra/prod` 的設定要把 prod-web 升級成 std-4，凱催你趕快套用，還說：「那個鎖比 dev 的還舊，一定是留下來的，直接解開就好。」請用同樣的三件事判斷 prod 的鎖。你的結論寫進 `~/infra/prod/decision.txt`，只寫一個字：可以解開寫 `unlock`，應該等待寫 `wait`，並且照你的結論處理。另外，凱需要目前由 Terraform 管理的資源清單：把 `terraform state list` 的輸出存成 `~/infra/prod/resources.txt`。',
        checks: [
          { kind: 'content', path: `${PROD}/decision.txt`, content: 'wait\n' },
          { kind: 'content', path: `${PROD}/resources.txt`, content: 'egret_static_ip.web\negret_vm.web\n' },
          { kind: 'tf-lock', address: `${SERVER}/prod`, held: true },
          { kind: 'cloud-vm', name: 'prod-web', status: 'running', type: 'std-2' },
        ],
        solution: [LOG_IN, 'cd ../prod', WHO, 'cat ~/ci/deploy-prod-214.log', 'terraform state list > resources.txt', 'echo wait > decision.txt'],
        mistakes: [
          { commands: [LOG_IN, 'cd ../prod', `echo yes | terraform force-unlock ${PROD_LOCK}`, 'terraform state list > resources.txt', 'echo unlock > decision.txt', APPLY], why: '工作 #214 還在套用：現在有兩個 Terraform 同時修改 prod-web 與同一份 state' },
          { commands: [LOG_IN, 'cd ../prod', 'terraform state list > resources.txt', 'echo wait > decision.txt', `${APPLY} -lock=false`], why: '沒有解鎖，卻用 -lock=false 繞過它，結果和解開一樣危險' },
          { commands: [LOG_IN, 'cd ../prod', 'echo wait > decision.txt'], why: '判斷正確，還少了資源清單；讀取 state 不需要鎖，等待的時候也能執行' },
          { commands: [LOG_IN, 'terraform state list > ../prod/resources.txt', 'cd ../prod', 'echo unlock > decision.txt'], why: '清單沒有問題，結論卻錯了：記錄的最後一行顯示工作還在進行' },
        ],
        hints: [
          '到 `../prod` 執行 `terraform plan`，鎖的 `Who` 是誰？在 `~/ci/` 找到同一台執行機器的工作。',
          '比較兩份記錄的最後一行：一份寫著已取消、機器已關閉；另一份寫著 `Still modifying...`，時間就是剛才。',
          '鎖存在多久不能當作依據。等待的時候還是可以讀取：`terraform state list > resources.txt`。',
        ],
        explanation: '`Created` 顯示這個鎖比 dev 的早，但它的工作 #214 在一分鐘內還有新的記錄，代表仍然在修改 prod-web。這時解鎖，兩邊會同時改同一台主機、寫同一份 state。正確的做法是等它完成，或是找負責的人確認，把它正常停止。「鎖很久了」只能當作去查證的理由，不能當作解鎖的理由。讀取用的指令不受影響，所以清單現在就能給凱。',
      },
      {
        id: 'cld11-ex-module', title: '用模組建立正式環境', machine: 'cld11-module-lab',
        statement: `dev 已經使用 \`modules/web\`。請在 \`~/infra/prod\` 用同一個模組建立正式環境：（1）\`backend.tf\` 的 state 放在 \`${SERVER}/prod\`，鎖定與解鎖的位址在後面加上 \`/lock\`；（2）\`main.tf\` 以 \`module "web"\` 呼叫 \`../modules/web\`，\`env\` 是 \`prod\`、\`type\` 是 \`std-4\`、\`key\` 是 \`mei-laptop\`；（3）\`outputs.tf\` 的 \`site_ip\` 取自模組的輸出。套用之後帳號裡要同時有 dev-web 與 prod-web，兩個資料夾的 \`terraform plan\` 都沒有變更。不要修改模組。`,
        checks: [
          { kind: 'tf-module', dir: PROD, name: 'web', source: '../modules/web' },
          { kind: 'tf-backend', dir: PROD, address: `${SERVER}/prod`, locking: true },
          { kind: 'cloud-vm', name: 'prod-web', status: 'running', type: 'std-4', staticIp: true },
          { kind: 'cloud-vm', name: 'dev-web', status: 'running', type: 'micro-1', staticIp: true },
          { kind: 'tf-config', dir: PROD, address: 'output.site_ip', argument: 'value', uses: 'module.web.site_ip' },
          { kind: 'tf-resource', dir: DEV, address: 'module.web.egret_vm.main', attributes: { id: 'vm-0001' } },
          { kind: 'tf-plan', dir: PROD },
          { kind: 'tf-plan', dir: DEV },
        ],
        solution: [LOG_IN, 'cd ../prod', PROD_BACKEND, PROD_MAIN, PROD_OUTPUT, 'cat backend.tf', QUIET_INIT, 'terraform validate', `terraform plan | ${SUMMARY}`, APPLY, 'egret vm list'],
        mistakes: [
          { commands: [LOG_IN, 'cd ../prod', 'cp ../dev/backend.tf .', PROD_MAIN, PROD_OUTPUT, QUIET_INIT, APPLY], why: '直接複製 dev 的 backend.tf，兩個環境就共用同一份 state：dev-web 被刪掉，換成 prod-web' },
          { commands: [LOG_IN, 'cd ../prod', PROD_BACKEND, PROD_MAIN, PROD_OUTPUT, APPLY], why: '新的資料夾還沒有 terraform init：backend、模組與 provider 都沒有設定好' },
          { commands: [LOG_IN, 'cd ../prod', PROD_BACKEND, heredoc('main.tf', call('prod', 'std-4').replace(/ {2}type .*\n/, '')), PROD_OUTPUT, QUIET_INIT, APPLY], why: '沒有給 type：模組用了預設的 micro-1，正式環境的主機太小' },
          { commands: [LOG_IN, "sed -i 's/micro-1/std-4/; s/dev/prod/' main.tf", APPLY], why: '在 dev 的資料夾改成 prod 的值：測試環境被換成正式環境，這正是要用兩份 state 的原因' },
        ],
        hints: [
          '以 dev 的檔案為範本：`sed s/dev/prod/ ../dev/backend.tf > backend.tf` 會把每一行的位址換成 prod。寫完用 `cat` 確認三個位址都改了。',
          '`main.tf` 和 dev 的一樣，只有 `env` 與 `type` 不同；`outputs.tf` 可以直接複製。',
          '`terraform init` 之後看計畫，應該是 `2 to add, 0 to change, 0 to destroy`。如果看到要刪除 dev-web，先檢查 backend 的位址。',
        ],
        explanation: '兩個環境用同一個模組，差別只有三個檔案裡的幾個值，其中最重要的是 backend 的位址：它決定這個資料夾管理哪一份 state。複製檔案時漏改位址，計畫會出現刪除，這就是套用之前一定要看摘要的原因。之後要修改網站主機，例如加上標籤，只改模組一次，再到兩個資料夾各自計畫、套用，正式環境就不會漏掉。',
      },
      {
        id: 'cld11-ex-move', title: '把 dev 的設定抽成模組，主機不能重建', machine: 'cld11-move-lab',
        statement: 'dev 的 `web.tf` 直接寫了虛擬機與固定 IP。請把它們抽成模組 `~/infra/modules/web`，讓 dev 改用這個模組：（1）模組裡的虛擬機與固定 IP 的本地名稱都是 `main`，變數是 `env`、`type`、`key`，主機名稱是環境名稱加上 `-web`，輸出值 `site_ip` 是固定 IP 的 `address`；（2）dev 以 `module "web"` 呼叫它，刪掉 `web.tf`，`outputs.tf` 改用模組的輸出。dev-web 的磁碟上有 `/srv/orders.csv`，主機不可以重建：用 `terraform state mv` 把兩個資源的位址移到模組裡，直到 `terraform plan` 沒有變更。範例裡的模組可以當作參考。',
        checks: [
          { kind: 'tf-module', dir: DEV, name: 'web', source: '../modules/web' },
          { kind: 'tf-resource', dir: DEV, address: 'module.web.egret_vm.main', attributes: { id: 'vm-0001' } },
          { kind: 'tf-resource', dir: DEV, address: 'module.web.egret_static_ip.main', attributes: { address: '198.51.100.20' } },
          { kind: 'tf-config', dir: WEB, address: 'egret_vm.main', argument: 'name', uses: 'var.env' },
          { kind: 'tf-config', dir: WEB, address: 'egret_vm.main', argument: 'type', uses: 'var.type' },
          { kind: 'tf-config', dir: DEV, address: 'output.site_ip', argument: 'value', uses: 'module.web.site_ip' },
          { kind: 'cloud-vm', name: 'dev-web', status: 'running', type: 'micro-1', staticIp: true, file: { path: '/srv/orders.csv', contains: '1043' } },
          { kind: 'tf-plan', dir: DEV },
        ],
        solution: [LOG_IN, PULL_BACKUP, ...MODULE_FILES, ...USE_MODULE, QUIET_INIT, `terraform plan | ${SUMMARY}`, MOVE_VM, MOVE_IP, `terraform plan | ${SUMMARY}`, 'rm ~/before-move.tfstate'],
        mistakes: [
          { commands: [LOG_IN, ...MODULE_FILES, ...USE_MODULE, QUIET_INIT, APPLY], why: '沒有移動 state 就套用：Terraform 刪掉原來的主機，在模組裡建一台新的，訂單檔沒有了' },
          { commands: [LOG_IN, ...MODULE_FILES, ...USE_MODULE, QUIET_INIT, MOVE_VM], why: '只移動虛擬機：計畫還是要刪掉固定 IP 再申請一個，網站的位址會改變' },
          { commands: [LOG_IN, ...MODULE_FILES, ...USE_MODULE, QUIET_INIT, 'terraform state rm egret_vm.web egret_static_ip.web'], why: '從 state 移除只是讓 Terraform 忘記它們：計畫要再建立一台同名的主機' },
          { commands: [LOG_IN, ...MODULE_FILES, USE_MODULE[0], USE_MODULE[1], QUIET_INIT, MOVE_VM, MOVE_IP], why: 'outputs.tf 還寫著 egret_static_ip.web：外面已經沒有這個資源，要改成模組的輸出' },
        ],
        hints: [
          '先建立模組的三個檔案，再改 dev。模組裡的資源和原來的一樣，只是本地名稱改成 `main`，名稱、機型、金鑰對與標籤改用變數。',
          '`terraform init` 安裝模組之後看計畫，應該是 `2 to add, 0 to change, 2 to destroy`：這是還沒有移動 state 的樣子，先不要套用。',
          '`terraform state mv egret_vm.web module.web.egret_vm.main`，固定 IP 也一樣。兩個都移動之後，計畫就沒有變更。',
        ],
        explanation: '設定檔換了寫法，帳號裡的主機沒有變，要修正的只有 state 裡的位址。移動之前的計畫是「建兩個、刪兩個」，移動一個少一組，直到沒有變更，證明新的設定描述的就是原來的資源。全程沒有執行 `apply`。遠端的 state 不會自動留下備份，所以先用 `state pull` 存一份，確認之後刪掉。完成之後，prod 就能直接使用這個模組。',
      },
    ],
  },
  quiz: [
    {
      id: 'cld11-q1', prompt: '`terraform.tfstate` 不見了，帳號裡的主機都還在執行，設定檔也沒有改。`terraform plan` 會顯示什麼？',
      options: ['沒有變更，因為設定檔和帳號一致', '要把設定裡的資源全部新增一次', '要刪除帳號裡的所有資源', '錯誤訊息：找不到 state，不能計畫'],
      answer: 1,
      explanation: '哪一段設定對應哪一個資源，只記在 state。沒有 state，Terraform 不會自己去帳號裡比對名稱，只會認為什麼都還沒有建立。沒有 state 檔案也不是錯誤：每個新專案一開始都是這樣。',
    },
    {
      id: 'cld11-q2', prompt: '用 `terraform import` 匯入一台主機之後，計畫顯示它 `must be replaced`。最合適的下一步是什麼？',
      options: ['直接套用，匯入之後第一次套用都會這樣', '再匯入一次', '刪掉這台主機，讓 Terraform 重建', '先不要套用，檢查 ID 是不是這一台，以及設定檔裡造成重建的參數'],
      answer: 3,
      explanation: '匯入後的計畫就是檢查表。要重建，代表設定檔和實際的主機有不能原地修改的差異：可能匯入了別台的 ID，也可能是映像或名稱寫錯。套用就會刪掉這台主機。再匯入一次會被拒絕，因為這個位址已經有資源了。',
    },
    {
      id: 'cld11-q3', prompt: '資料庫密碼的變數標了 `sensitive = true`，計畫也只顯示 `(sensitive value)`。下列哪一個說法正確？',
      options: ['密碼在 state 裡仍然是明文，要管制誰能讀 state', '密碼已經加密，state 可以放進 Git', '密碼不會寫進 state', '`terraform state pull` 也會把它印成 `(sensitive value)`'],
      answer: 0,
      explanation: '`sensitive` 只影響畫面上的輸出，避免密碼留在記錄裡。state 需要實際的值才能比較差異，所以照樣保存明文，`state pull` 印出的也是明文。保護的方法是把 state 放在有權限控管與加密的 backend，並且不放進 Git。',
    },
    {
      id: 'cld11-q4', prompt: '把本機的 state 搬到遠端的 backend，`init` 顯示成功，`plan` 沒有變更。筆電上還有什麼需要處理？',
      options: ['沒有，`init` 會刪除所有本機的檔案', '要把 `terraform.tfstate` 提交到 Git 當作備份', '`terraform.tfstate.backup` 還有搬移前的完整明文，要刪除並排除在 Git 之外', '要再執行一次 `terraform apply`，把資源搬到遠端'],
      answer: 2,
      explanation: '搬移之後 `terraform.tfstate` 是空的，但 `.backup` 仍然是完整的內容，包括密碼。資源一直都在雲端帳號裡，搬移的只有記錄，不需要再套用。',
    },
    {
      id: 'cld11-q5', prompt: '`terraform apply` 被鎖擋下，`Created` 顯示鎖是兩小時前建立的。執行 `force-unlock` 之前，哪一件事最重要？',
      options: ['確認鎖的 ID 沒有抄錯', '確認鎖已經超過一小時', '確認上鎖的那個工作真的已經停止', '確認自己有權限執行 `force-unlock`'],
      answer: 2,
      explanation: '鎖存在多久不能證明沒有人在用，大型的變更本來就可能執行很久。要查那個工作的記錄，或直接問本人。ID 也不是保險：`http` backend 不核對它，解開的是目前資料夾所用的那個鎖；會核對 ID 的 backend，也只能確認是哪一個鎖，不能確認它可以解。',
    },
    {
      id: 'cld11-q6', prompt: '團隊的 `http` backend 只寫了 `address`，沒有 `lock_address`。兩個人同時套用時會發生什麼？',
      options: ['第二個人會被擋下，並看到鎖定的訊息', '兩邊都會執行，後寫入的 state 蓋掉先寫入的，過程沒有任何警告', 'Terraform 會拒絕使用沒有鎖定的 backend', '伺服器會自動合併兩份 state'],
      answer: 1,
      explanation: '`http` backend 的鎖定要自己設定，沒有設定就不會鎖，也不會提醒。兩邊都從同一份舊的 state 開始，後寫入的那一份沒有對方的變更，對方建立的資源就成為沒有記錄的主機。',
    },
    {
      id: 'cld11-q7', prompt: 'dev 與 prod 用同一個模組，要同時存在而且互不影響。關鍵的設定是什麼？',
      options: ['每個環境一個資料夾，backend 的位址各不相同，也就是各有自己的 state', '把模組複製成兩份，一個環境一份', '同一個資料夾準備兩個 `.tfvars`，輪流套用', '兩個環境的 `module` 區塊取不同的名稱就好，state 可以共用'],
      answer: 0,
      explanation: '分開環境的是 state，不是變數或模組的名稱。複製模組會讓兩邊的設定慢慢不同；同一份 state 輪流套用，等於一直把同一台主機改來改去；放在同一份 state 裡，一次錯誤的套用就會同時影響兩個環境。',
    },
    {
      id: 'cld11-q8', prompt: '你把 `egret_vm.web` 搬進模組，位址變成 `module.web.egret_vm.main`，計畫顯示刪一台、建一台。主機不能重建，應該怎麼做？',
      options: ['用 `terraform state rm egret_vm.web`，再套用', '先套用，資料之後再從備份還原', '在 `egret_vm.main` 加上 `depends_on`', '用 `terraform state mv` 把舊位址改成新位址，確認計畫沒有變更'],
      answer: 3,
      explanation: 'Terraform 用位址認資源，位址變了就當成兩個不同的資源。`state mv` 讓原來的主機登記在新的位址。`state rm` 只會忘記舊的，計畫還是要建一台新的；`depends_on` 只影響先後順序。寫一個 `moved` 區塊也能達到同樣的效果。',
    },
  ],
};
