import type { RecoveryOption } from '@/lib/ops/sim';
import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalCloud, TerminalState } from '@/lib/terminal/egret-lesson';
import { SAVED, savedText } from '@/lib/terminal/tf-backend';
import { manifest, MODULES_FILE } from '@/lib/terminal/tf-module';
import { lockText, pluginFile, stateText, type StateResource } from '@/lib/terminal/tf-state';
import type { LessonContent } from '../schema';

const HOME = '/home/mei', ROOT = `${HOME}/consign`, PROD = `${ROOT}/prod`, TEST = `${ROOT}/test`, PLATFORM = `${ROOT}/modules/platform`;
const dir = (path: string, owner = 'mei', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner: 'mei', content });

/** The state server's login and the databases' passwords are made up, and say so. */
const SERVER = 'https://state.shirasagi.example/consign', LOGIN = { username: 'mei', password: 'FAKE-state-password-for-class' };
const PASSWORD = { prod: 'FAKE-prod-db-password', test: 'FAKE-test-db-password' } as const;

/* ---- what the company wrote down ---- */

const REQUIREMENTS = `# 二手書寄售平台 需求（consign）

R1 會員的個人資料只能存放在境內的區域。
R2 全國顧客的平均延遲要在 50 ms 以內；都符合時選比較便宜的區域。
R3 一個可用區故障時，網站與資料庫都要能繼續服務。
R4 網際網路只能連到負載平衡器的 443；應用主機只接受負載平衡器
   連到 8080；資料庫只接受應用主機連到 5432。
R5 資料庫要加密，自動備份保留 14 天。
R6 測試與正式分開：不同的網路、不同的 state。測試環境不必撐過
   可用區故障，備份保留 1 天。
R7 測試環境就算整個月不關，也不能超過 8,000 元。
R8 整個區域故障或資料被誤刪時，要有寫下來的復原計畫。
`;
const ADDRESSES = `# 公司的私有位址（登記之後才能使用）

192.168.50.0/24  辦公室，經 VPN 連到各個網路
10.40.0.0/16     書店網站 正式
10.41.0.0/16     書店網站 測試
10.42.0.0/16     寄售平台 正式（consign prod）
10.43.0.0/16     寄售平台 測試（consign test）
`;

/* ---- the module platform, one file a stage ---- */

const REQUIRED = (...lines: string[]) => `terraform {
  required_providers {
    egret = {
${lines.map(l => `      ${l}\n`).join('')}    }
  }
}
`;
const PROVIDER = `${REQUIRED('source  = "registry.example/shirasagi/egret"', 'version = "~> 1.4.0"')}
provider "egret" {
  region = "egret-central-1"
}
`;
const variable = (name: string, type: string, description: string, more = '') => `variable "${name}" {\n  type        = ${type}\n  description = "${description}"\n${more}}\n`;
const NETWORK_VARIABLES = [
  variable('env', 'string', '環境名稱：prod 或 test'), variable('prefix', 'string', '網路位址的前兩段，例如 10.42'),
  variable('zone_a', 'string', '第一個可用區'), variable('zone_b', 'string', '第二個可用區'),
].join('\n');
const SERVICE_VARIABLES = [
  variable('type', 'string', '應用主機的機型'), variable('db_type', 'string', '資料庫的機型'),
  variable('multi_zone', 'bool', '資料庫是否在第二個可用區有備用'), variable('backup_days', 'number', '自動備份保留幾天'),
  variable('db_password', 'string', '資料庫的密碼', '  sensitive   = true\n'),
].join('\n');
const subnet = (key: string, range: string, zone: 'a' | 'b', open = false) => `resource "egret_subnet" "${key}" {
  network = egret_network.main.id
  name    = "${key.replace('_', '-')}"
  cidr    = "\${var.prefix}.${range}"
  zone    = var.zone_${zone}
${open ? '  public  = true\n' : ''}}
`;
const group = (key: string) => `resource "egret_security_group" "${key}" {
  network = egret_network.main.id
  name    = "sg-${key}"
}
`;
const NETWORK = [
  `${REQUIRED('source = "registry.example/shirasagi/egret"')}\nresource "egret_network" "main" {\n  name = "consign-\${var.env}"\n  cidr = "\${var.prefix}.0.0/16"\n}\n`,
  subnet('public_a', '0.0/24', 'a', true), subnet('public_b', '1.0/24', 'b', true), subnet('app_a', '8.0/22', 'a'), subnet('app_b', '12.0/22', 'b'),
  subnet('db_a', '20.0/26', 'a'), subnet('db_b', '20.64/26', 'b'), group('lb'), group('app'), group('db'),
].join('\n');
const rule = (key: string, of: string, port: number, from: string) => `resource "egret_ingress_rule" "${key}" {
  security_group = egret_security_group.${of}.id
  port           = ${port}
  ${from.includes('/') ? `cidr           = "${from}"` : `source_group   = egret_security_group.${from}.id`}
}
`;
const RULES = [rule('lb_https', 'lb', 443, '0.0.0.0/0'), rule('app_http', 'app', 8080, 'lb'), rule('db_postgres', 'db', 5432, 'app')];
const USER_DATA = '  user_data       = "#!/bin/bash\\necho \'DB_HOST=${egret_database.main.endpoint}\' > /etc/consign.conf\\n"\n';
const host = (key: 'app_a' | 'app_b', at: string) => `resource "egret_vm" "${key}" {
  name            = "\${var.env}-${key.replace('_', '-')}"
  image           = "ubuntu-24.04"
  type            = var.type
  subnet          = egret_subnet.${at}.id
  security_groups = [egret_security_group.app.id]
${USER_DATA}}
`;
const BALANCER = `resource "egret_load_balancer" "main" {
  name            = "\${var.env}-lb"
  subnets         = [egret_subnet.public_a.id, egret_subnet.public_b.id]
  security_groups = [egret_security_group.lb.id]
  targets         = [egret_vm.app_a.id, egret_vm.app_b.id]
  target_port     = 8080
}
`;
const database = (encrypted: boolean) => `resource "egret_database" "main" {
  name            = "\${var.env}-db"
  type            = var.db_type
  subnets         = [egret_subnet.db_a.id, egret_subnet.db_b.id]
  security_groups = [egret_security_group.db.id]
  password        = var.db_password
  encrypted       = ${encrypted}
  multi_zone      = var.multi_zone
  backup_days     = var.backup_days
}
`;
/** service.tf as Kai drafted it, and as it is after stage 3. */
const DRAFT = [host('app_a', 'app_a'), host('app_b', 'app_a'), BALANCER, database(false)].join('\n');
const SERVICE = [host('app_a', 'app_a'), host('app_b', 'app_b'), BALANCER, database(true)].join('\n');
const MODULE_OUTPUT = 'output "site_address" {\n  value = egret_load_balancer.main.address\n}\n';

/* ---- the environments ---- */

type Env = 'prod' | 'test';
const call = (env: Env, o: { prefix?: string; type?: string; db?: string; zones?: boolean; days?: number; network?: true } = {}) => `module "platform" {
  source = "../modules/platform"
  env    = "${env}"
  prefix = "${o.prefix ?? (env === 'prod' ? '10.42' : '10.43')}"
  zone_a = "egret-central-1a"
  zone_b = "egret-central-1b"
${o.network ? '' : `
  type        = "${o.type ?? (env === 'prod' ? 'std-2' : 'micro-1')}"
  db_type     = "${o.db ?? (env === 'prod' ? 'db-std-2' : 'db-micro-1')}"
  multi_zone  = ${o.zones ?? env === 'prod'}
  backup_days = ${o.days ?? (env === 'prod' ? 14 : 1)}
  db_password = var.db_password
`}}
`;
const backend = (env: Env) => `terraform {
  backend "http" {
    address        = "${SERVER}/${env}"
    lock_address   = "${SERVER}/${env}/lock"
    unlock_address = "${SERVER}/${env}/lock"
  }
}
`;
const OUTPUT = 'output "site_address" {\n  value = module.platform.site_address\n}\n';
const SECRET = variable('db_password', 'string', '資料庫的密碼，值放在 secrets.auto.tfvars', '  sensitive   = true\n');
const environment = (env: Env, main?: string, remote = false): TerminalFile[] => {
  const at = `${ROOT}/${env}`;
  return [dir(at), file(`${at}/provider.tf`, PROVIDER), file(`${at}/variables.tf`, SECRET), file(`${at}/secrets.auto.tfvars`, `db_password = "${PASSWORD[env]}"\n`, 0o600),
    ...main ? [file(`${at}/main.tf`, main), file(`${at}/outputs.tf`, OUTPUT)] : [], ...remote ? [file(`${at}/backend.tf`, backend(env))] : []];
};
const platform = (files: Readonly<Record<string, string>>): TerminalFile[] => [dir(`${ROOT}/modules`), dir(PLATFORM), ...Object.entries(files).map(([name, text]) => file(`${PLATFORM}/${name}`, text))];

/* ---- the machines ---- */

const PLUGIN = pluginFile('1.4.2');
/** What terraform init leaves in an environment's folder. */
const installed = (env: Env) => { const at = `${ROOT}/${env}`; return [dir(`${at}/.terraform`), ...PLUGIN.split('/').slice(1, -1).map((_, i, all) => dir(`${at}/.terraform/${all.slice(0, i + 1).join('/')}`)),
  file(`${at}/${PLUGIN}`, '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n', 0o755), file(`${at}/.terraform.lock.hcl`, lockText('1.4.2', '~> 1.4.0')),
  file(`${at}/${SAVED}`, savedText({ address: `${SERVER}/${env}`, lock_address: `${SERVER}/${env}/lock`, unlock_address: `${SERVER}/${env}/lock` })),
  dir(`${at}/.terraform/modules`), file(`${at}/${MODULES_FILE}`, manifest([{ name: 'platform', source: '../modules/platform' }]))]; };
/** The prices of egret-central-1 (CLD02, CLD13: std-2 is 11 元 an hour there). */
const TYPES: TerminalCloud['types'] = [
  { name: 'micro-1', vcpus: 1, memory: 1, price: 1.4, use: '測試、流量很小的網站' }, { name: 'std-2', vcpus: 2, memory: 8, price: 11, use: '一般網站與應用程式（CPU 與記憶體平衡）' },
  { name: 'std-4', vcpus: 4, memory: 16, price: 22, use: '流量較大的網站' },
];
const laptop = (id: string, title: string, cwd: string, files: TerminalFile[], at: TerminalState[] = []): TerminalMachine => ({
  id, title, user: 'mei', host: 'mei-laptop', cwd, profile: 'tf-network', address: '192.168.50.20', keySeed: 'cld15-mei', now: '2026-12-21 10:00:00', boot: '2026-12-21 08:30:00',
  files: [dir('/home', 'root'), dir(HOME, 'mei', 0o750), file(`${HOME}/state.env`, `export TF_HTTP_USERNAME=${LOGIN.username}\nexport TF_HTTP_PASSWORD=${LOGIN.password}\n`, 0o600), dir(ROOT),
    file(`${ROOT}/REQUIREMENTS.md`, REQUIREMENTS), file(`${ROOT}/ADDRESSES.md`, ADDRESSES), ...files],
  cloud: { account: 'lighthouse-consign', region: 'egret-central-1', types: TYPES, states: { ...LOGIN, at } },
});
const ALL_VARIABLES = `${NETWORK_VARIABLES}\n${SERVICE_VARIABLES}`;
const PLAN = laptop('cld15-plan', '梅的筆電 mei-laptop（模組裡只有網路）', PROD, [...platform({ 'network.tf': NETWORK, 'variables.tf': NETWORK_VARIABLES }), dir(PROD), file(`${PROD}/provider.tf`, PROVIDER)]);
const RULES_LAB = laptop('cld15-rules', '梅的筆電 mei-laptop（凱放了 service.tf 的草稿，還沒有連線規則）', PROD, [...platform({ 'network.tf': NETWORK, 'outputs.tf': MODULE_OUTPUT, 'service.tf': DRAFT, 'variables.tf': ALL_VARIABLES }), ...environment('prod', call('prod', { zones: false, days: 1 }))]);
const SERVICE_LAB = laptop('cld15-service', '梅的筆電 mei-laptop（連線規則完成，service.tf 還是草稿）', PROD, [...platform({ 'network.tf': NETWORK, 'outputs.tf': MODULE_OUTPUT, 'rules.tf': RULES.join('\n'), 'service.tf': DRAFT, 'variables.tf': ALL_VARIABLES }), ...environment('prod', call('prod', { zones: false, days: 1 }))]);
const DONE = platform({ 'network.tf': NETWORK, 'outputs.tf': MODULE_OUTPUT, 'rules.tf': RULES.join('\n'), 'service.tf': SERVICE, 'variables.tf': ALL_VARIABLES });
const ENVS = laptop('cld15-envs', '梅的筆電 mei-laptop（模組完成，test 還是空的）', TEST, [...DONE, ...environment('prod', call('prod'), true), ...environment('test')]);

/** Stage 5: what Kai's change did to the module and to test. */
const PULL_REQUEST = `# 寄售平台：加上產生縮圖的批次主機

- 新增 batch.tf：批次主機 test-batch，從鷺倉讀書封、把縮圖寫回鷺倉。
  它不需要連資料庫，也沒有其他主機需要連到它。
- 為了方便測試，順便調整了幾個設定。測試環境先用和正式一樣的
  資料庫，跑起來比較快。

  — 凱
`;
const OPEN_RULES = [RULES[0], rule('app_http', 'app', 8080, '0.0.0.0/0'), rule('db_postgres', 'db', 5432, '0.0.0.0/0')].join('\n');
const OPEN_SERVICE = [host('app_a', 'public_a'), host('app_b', 'public_b'), BALANCER, database(true)].join('\n');
const BATCH = `${group('batch')}
resource "egret_vm" "batch" {
  name            = "\${var.env}-batch"
  image           = "ubuntu-24.04"
  type            = var.type
  subnet          = egret_subnet.app_a.id
  security_groups = [egret_security_group.app.id]
}
`;
const REVIEW = laptop('cld15-review', '梅的筆電 mei-laptop（凱的改動，還沒有套用）', TEST, [file(`${ROOT}/PULL_REQUEST.md`, PULL_REQUEST),
  ...platform({ 'batch.tf': BATCH, 'network.tf': NETWORK, 'outputs.tf': MODULE_OUTPUT, 'rules.tf': OPEN_RULES, 'service.tf': OPEN_SERVICE, 'variables.tf': ALL_VARIABLES }),
  ...environment('test', call('test', { db: 'db-std-2' }), true), ...installed('test')]);

/**
 * Stage 6: prod's state as it was before everything in the account was deleted (what terraform apply writes for DONE and
 * prod's main.tf in an empty account; tests/cloud-capability.test.ts compares them).
 */
const before = (type: string, name: string, attrs: StateResource['attrs'], needs: string[], sensitive?: string[]): StateResource =>
  ({ address: `module.platform.egret_${type}.${name}`, type: `egret_${type}`, name, attrs, dependencies: needs.map(n => `module.platform.egret_${n}`), ...sensitive ? { sensitive } : {} });
const NET = 'network.main', GROUPS = ['security_group.app', 'security_group.db'], DB_SUBNETS = ['subnet.db_a', 'subnet.db_b'], ENDPOINT = 'prod-db.db.egret-central-1.example';
const SITE = '203.0.113.10';
const STATE = stateText({ serial: 1, lineage: 'c5b0e7a4-19d2-4f38-8e6b-72a1d03f9c55', outputs: { site_address: SITE }, resources: [
  before('database', 'main', { backup_days: 14, encrypted: true, endpoint: ENDPOINT, id: 'db-0001', multi_zone: true, name: 'prod-db', password: PASSWORD.prod, security_groups: ['sg-0002'], subnets: ['subnet-0003', 'subnet-0004'], type: 'db-std-2' }, [NET, 'security_group.db', ...DB_SUBNETS], ['password']),
  ...([['app_http', 'rule-0002', 8080, 'sg-0001', null, 'sg-0003', ['app', 'lb']], ['db_postgres', 'rule-0001', 5432, 'sg-0002', null, 'sg-0001', ['app', 'db']], ['lb_https', 'rule-0003', 443, 'sg-0003', '0.0.0.0/0', null, ['lb']]] as const)
    .map(([name, id, port, security_group, cidr, source_group, of]) => before('ingress_rule', name, { cidr, id, port, security_group, source_group }, [NET, ...of.map(g => `security_group.${g}`)])),
  before('load_balancer', 'main', { address: SITE, id: 'lb-0001', name: 'prod-lb', security_groups: ['sg-0003'], subnets: ['subnet-0005', 'subnet-0006'], target_port: 8080, targets: ['vm-0001', 'vm-0002'] },
    ['database.main', NET, ...GROUPS, 'security_group.lb', 'subnet.app_a', 'subnet.app_b', ...DB_SUBNETS, 'subnet.public_a', 'subnet.public_b', 'vm.app_a', 'vm.app_b']),
  before('network', 'main', { cidr: '10.42.0.0/16', id: 'net-0001', name: 'consign-prod' }, []),
  ...(['app', 'db', 'lb'] as const).map((g, i) => before('security_group', g, { id: `sg-000${i + 1}`, name: `sg-${g}`, network: 'net-0001' }, [NET])),
  ...([['app_a', '8.0/22', 'a'], ['app_b', '12.0/22', 'b'], ['db_a', '20.0/26', 'a'], ['db_b', '20.64/26', 'b'], ['public_a', '0.0/24', 'a'], ['public_b', '1.0/24', 'b']] as const)
    .map(([key, range, zone], i) => before('subnet', key, { cidr: `10.42.${range}`, id: `subnet-000${i + 1}`, name: key.replace('_', '-'), network: 'net-0001', public: key.startsWith('public'), zone: `egret-central-1${zone}` }, [NET])),
  ...([['app_a', 'vm-0001', '10.42.8.4', 'subnet-0001'], ['app_b', 'vm-0002', '10.42.12.4', 'subnet-0002']] as const).map(([key, id, private_ip, at]) => before('vm', key, {
    disk_size: 20, id, image: 'ubuntu-24.04', keep_disk: false, key: null, name: `prod-${key.replace('_', '-')}`, private_ip, public_ip: null, security_groups: ['sg-0001'], status: 'running', subnet: at, tags: null, type: 'std-2',
    user_data: `#!/bin/bash\necho 'DB_HOST=${ENDPOINT}' > /etc/consign.conf\n`,
  }, ['database.main', NET, ...GROUPS, `subnet.${key}`, ...DB_SUBNETS])),
] });
const DRILL = laptop('cld15-drill', '梅的筆電 mei-laptop（演練：帳號裡的資源全部消失了）', PROD, [...DONE, ...environment('prod', call('prod'), true), ...installed('prod')], [{ path: 'consign/prod', state: STATE }]);

const heredoc = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}EOF`;
const SUMMARY = "grep -E '^  # |^Plan|^No changes'", COUNT = "grep -E '^Plan|^No changes'";
const APPLY = 'terraform apply -auto-approve', APPLIED = `${APPLY} | grep -E '^Apply|^site'`, LOG_IN = 'source ~/state.env', QUIET_INIT = 'terraform init > /dev/null';
const RULES_FILE = '../modules/platform/rules.tf', SERVICE_FILE = '../modules/platform/service.tf', BATCH_FILE = '../modules/platform/batch.tf';
const append = (path: string, text: string) => `cat >> ${path} <<'EOF'\n${text}EOF`;
/** A rule's or a host's block of a file, for sed. */
const within = (file: string, block: string, edit: string) => `sed -i '/"${block}"/,/^}/ ${edit}' ${file}`;

/** Stage 6: what each plan adds to prod's two-zone database; made-up prices, and times as the text's table gives them. */
const OUTAGE: RecoveryOption['survives'] = ['host', 'zone', 'region'];
const FOUND = { label: '發現與決定', minutes: 30 }, CHECKED = { label: '驗證與切換', minutes: 30 }, BY_CODE = { label: '以 Terraform 建立環境', minutes: 40 };
const PLANS: RecoveryOption[] = [
  { id: 'same', name: '同區快照與日誌', monthly: 600, every: 5, arrives: 0, survives: ['host', 'zone', 'delete'], steps: [FOUND, { label: '還原並重播日誌', minutes: 100 }, CHECKED] },
  { id: 'daily', name: '跨區快照，每天一份', monthly: 1200, every: 1440, arrives: 90, survives: [...OUTAGE, 'delete'], steps: [FOUND, BY_CODE, { label: '還原快照', minutes: 40 }, CHECKED] },
  { id: 'hand', name: '跨區快照加日誌，依文件手動建立環境', monthly: 1500, every: 15, arrives: 10, survives: [...OUTAGE, 'delete'], steps: [FOUND, { label: '手動建立環境', minutes: 150 }, { label: '還原並重播日誌', minutes: 100 }, CHECKED] },
  { id: 'code', name: '跨區快照加日誌，以 Terraform 建立環境', monthly: 1900, every: 15, arrives: 10, survives: [...OUTAGE, 'delete'], steps: [FOUND, BY_CODE, { label: '還原並重播日誌', minutes: 100 }, CHECKED] },
  { id: 'replica', name: '跨區複本，主機平時不開', monthly: 11500, every: 0, arrives: 1, survives: OUTAGE, steps: [FOUND, { label: '提升複本', minutes: 10 }, { label: '啟動主機', minutes: 20 }, CHECKED] },
];
/** The same plans after the drill: what it measured, and two that were added. */
const MEASURED_CODE = { label: '以 Terraform 建立環境', minutes: 55 };
const AFTER_DRILL: RecoveryOption[] = [
  { id: 'same', name: '同區快照與日誌', monthly: 600, every: 5, arrives: 0, survives: ['host', 'zone', 'delete'], steps: [FOUND, { label: '還原並重播日誌', minutes: 110 }, CHECKED] },
  { id: 'code', name: '跨區快照每天一份，加日誌', monthly: 1900, every: 15, arrives: 10, survives: [...OUTAGE, 'delete'], steps: [FOUND, MEASURED_CODE, { label: '還原並重播日誌', minutes: 110 }, CHECKED] },
  { id: 'often', name: '跨區快照每 6 小時一份，加日誌', monthly: 2600, every: 15, arrives: 10, survives: [...OUTAGE, 'delete'], steps: [FOUND, MEASURED_CODE, { label: '還原並重播日誌', minutes: 50 }, CHECKED] },
  { id: 'replica', name: '跨區複本，主機平時不開', monthly: 11500, every: 0, arrives: 1, survives: OUTAGE, steps: [FOUND, { label: '提升複本', minutes: 10 }, { label: '啟動主機', minutes: 20 }, CHECKED] },
  { id: 'both', name: '跨區複本，加每 6 小時一份的跨區快照與日誌', monthly: 14100, every: 15, arrives: 10, survives: [...OUTAGE, 'delete'], steps: [FOUND, MEASURED_CODE, { label: '還原並重播日誌', minutes: 50 }, CHECKED] },
];

export const CLD15: LessonContent = {
  lessonId: 'CLD15',
  motivation: '燈塔書房要開一個新服務：二手書寄售平台 consign。讀者上傳書況、訂定價格，書店代為保管與出貨。這座島的每一課都只看一件事，例如區域、網路、權限、資料庫、Terraform、state、費用、備份；這一次沒有人告訴你該用哪一個，只有一張寫著八條需求的紙。你要和梅一起，把需求變成一套可以重建、可以檢查、出事時知道怎麼復原的架構：選區域與位址，寫出誰能連到誰，讓它撐得過一個可用區故障，分出測試與正式環境，審查同事的改動，最後面對一個全部被刪光的帳號，把它建回來，並且誠實地說出哪些東西建不回來。',
  sections: [
    {
      id: 'cld15-s-overview', title: 'consign：從八條需求到一套架構',
      blocks: [
        { type: 'p', text: '需求寫在 `~/consign/REQUIREMENTS.md`，代號是 R1 到 R8。先把它們對應到架構的每一個部分，之後每做一個決定，都能回答「這是為了哪一條」。寫不出理由的零件，多半可以拿掉。' },
        { type: 'table', head: ['架構的部分', '這次的決定', '為了哪一條需求'], rows: [
          ['區域', '主要區域一個，備份放在另一個境內的區域', 'R1 境內、R2 延遲與費用、R8 復原'],
          ['網路', '每個環境一個網路；公開、應用、資料庫三層，各跨兩個可用區', 'R3 可用區故障、R6 分開'],
          ['安全群組', '負載平衡器、應用主機、資料庫各一個，規則以群組為來源', 'R4 只開需要的連線'],
          ['應用主機與負載平衡器', '兩台主機分在兩個可用區，前面一個負載平衡器', 'R3'],
          ['受管資料庫', '正式環境有第二個可用區的備用，加密，自動備份 14 天', 'R3、R5'],
          ['Terraform 模組與 state', '一個模組，兩個環境各自呼叫，各有一份遠端的 state', 'R6'],
          ['復原計畫', '先訂 RPO 與 RTO，再選方案，並且演練', 'R8'],
        ] },
        { type: 'p', text: '工作分成六關。每一關的機器就是那個時刻的樣子，前面的關卡已經照課文完成，所以可以單獨練習，也可以隨時重設：' },
        { type: 'table', head: ['關卡', '要做的事', '交出的成果', '對應的課'], rows: [
          ['1. 需求與區域', '選區域、登記位址、建立網路', 'prod 的網路與六個子網路', 'CLD02、CLD04'],
          ['2. 連線規則', '只開需要的三種連線', '三條以群組為來源的規則', 'CLD04、CLD05'],
          ['3. 主機與資料庫', '找出草稿撐不過可用區故障的地方', '跨兩個可用區、加密的服務', 'CLD03、CLD07'],
          ['4. 兩個環境', '用同一個模組建立 test，state 分開', '兩個環境的計畫都沒有變更', 'CLD09–CLD11'],
          ['5. 安全與成本檢查', '審查同事的改動，修好再套用', '通過檢查表的計畫', 'CLD05、CLD13'],
          ['6. 災難演練', '重建被刪光的環境，訂出目標與方案', '復原計畫與每月費用', 'CLD08、CLD14'],
        ] },
        { type: 'callout', tone: 'note', title: '模擬環境的範圍', text: '白鷺雲、帳號、state 伺服器、密碼與所有價格都是課程虛構的，不會連線，也不會真的計費。Terraform 的指令與訊息比照 1.17 版。資源都在瞬間建立完成；負載平衡器不轉送流量，資料庫也不接受查詢，所以「誰連得到誰」由安全群組的規則判斷。真實的環境還需要的東西，整理在最後一節。' },
      ],
    },
    {
      id: 'cld15-s-network', title: '第一關：先決定那些改不動的事',
      blocks: [
        { type: 'p', text: '架構裡有些決定之後可以慢慢調整，例如機型；有些一改就要重建，例如區域、網路的位址範圍、子網路所在的可用區。先把時間花在後面這一種。候選的區域沿用 CLD02 的資料（虛構），平均延遲是北部 60%、南部 40% 的顧客加權計算：' },
        { type: 'table', head: ['區域', '所在地', '可用區', '平均延遲', 'std-2 每小時', '判斷'], rows: [
          ['`egret-central-1`', '境內', '3', '17.2 ms', '11 元', '符合 R1 與 R2，比較便宜：主要區域'],
          ['`egret-north-1`', '境內', '3', '16.8 ms', '12 元', '符合，貴一點：放備份，第六關會用到'],
          ['`egret-isle-1`', '境內', '2', '54.4 ms', '9 元', '延遲超過 50 ms，不能服務顧客'],
          ['`egret-east-1`', '境外', '3', '39.0 ms', '7.5 元', '最便宜，但是個人資料不能放在境外'],
        ] },
        { type: 'p', text: '接著是位址。燈塔書房替每個網路登記一段 /16，寫在 `~/consign/ADDRESSES.md`。模組 `modules/platform` 已經把一個網路切成六個子網路，呼叫它的人只給前兩段數字 `prefix` 與兩個可用區：' },
        { type: 'table', head: ['子網路', '範圍（prefix 之後）', '可用區', '放什麼'], rows: [
          ['`public-a`、`public-b`', '`0.0/24`、`1.0/24`', '第一個、第二個', '負載平衡器；只有這兩個是公開的'],
          ['`app-a`、`app-b`', '`8.0/22`、`12.0/22`', '第一個、第二個', '應用主機，沒有公有位址'],
          ['`db-a`、`db-b`', '`20.0/26`、`20.64/26`', '第一個、第二個', '資料庫'],
        ] },
        { type: 'p', text: '同事順手從書店網站複製了一份設定，`prefix` 寫成 `10.40`。看看 Terraform 會不會發現：' },
        { type: 'example', id: 'cld15-overlap' },
        { type: 'p', text: '語法正確，計畫也成功，因為 Terraform 只知道這個帳號裡的事。`10.40.0.0/16` 是另一個帳號裡書店網站正在使用的範圍。哪一天兩個網路要互連，或是員工從辦公室的 VPN 同時連到兩邊，同一個位址就會指向兩台主機，路由沒有辦法分辨。那時唯一的解法是換掉其中一個網路的範圍，裡面的所有資源都要重建。' },
        { type: 'callout', tone: 'tip', title: '位址也要留給以後', text: '每個應用子網路用 /22，約一千個位址，現在只放一台主機。子網路的範圍不能原地修改，而私有位址不用錢，所以寧可多留。資料庫子網路用 /26 就夠，因為資料庫的數量成長得很慢。' },
      ],
    },
    {
      id: 'cld15-s-rules', title: '第二關：只開需要的連線',
      blocks: [
        { type: 'p', text: '同事凱在模組裡加了 `service.tf` 的草稿：兩台應用主機、負載平衡器與資料庫，三個安全群組也都掛上了。梅先在帳號裡試著套用一次：' },
        { type: 'example', id: 'cld15-closed' },
        { type: 'p', text: '資源都建立了，卻沒有任何人連得進來：安全群組沒有規則時，所有連入的連線都被擋下。這是好的起點，因為每開一條，都要說得出理由。R4 換成規則只有三條：' },
        { type: 'table', head: ['目標', '埠', '來源', '寫法'], rows: [
          ['負載平衡器 `sg-lb`', '443', '所有人', '`cidr = "0.0.0.0/0"`'],
          ['應用主機 `sg-app`', '8080', '負載平衡器', '`source_group = egret_security_group.lb.id`'],
          ['資料庫 `sg-db`', '5432', '應用主機', '`source_group = egret_security_group.app.id`'],
        ] },
        { type: 'p', text: '後兩條的來源寫群組，不寫位址範圍。意思是「掛著 `sg-app` 的主機」，不管它在哪個子網路、位址是多少，主機增加或換掉時規則都不用改。如果寫成兩個應用子網路的範圍 `10.42.8.0/21`，今天的結果看起來一樣，但是以後任何人在這個子網路放一台主機，它就自動連得到資料庫。第五關就會出現這樣一台主機。' },
        { type: 'p', text: '沒有開 22 也是刻意的。主機由 Terraform 建立，壞了就換一台，平常不需要登入。真的要登入調查時，另外加一條只允許辦公室 VPN 範圍的規則，用完刪掉，兩次修改都會留在版本紀錄裡。' },
        { type: 'callout', tone: 'note', title: '真實的雲端還要注意兩件事', text: '第一，安全群組也有連出的規則。這裡連出全部放行；有的雲端用 Terraform 建立安全群組時，會拿掉預設的「允許所有連出」，要自己寫回來，否則主機連不到資料庫，也下載不了套件。第二，`0.0.0.0/0` 只包含 IPv4。檢查「有沒有對所有人開放」時，IPv6 的 `::/0` 也要一起看。' },
      ],
    },
    {
      id: 'cld15-s-service', title: '第三關：撐得過一個可用區故障嗎？',
      blocks: [
        { type: 'p', text: '規則驗證完，梅用 `terraform destroy` 把試驗的資源刪掉，不讓它們繼續計費。凱的草稿跑得起來，問題是它符不符合 R3 與 R5。再建立一次，這次看資源放在哪裡：' },
        { type: 'example', id: 'cld15-draft' },
        { type: 'p', text: '兩台主機的私有位址都是 `10.42.8.x`，也就是同一個子網路 `app-a`、同一個可用區。負載平衡器橫跨兩個可用區，它後面的主機卻沒有。那個可用區一停電，兩台主機和資料庫會同時消失。「有兩台」不等於「撐得過故障」，要看它們會不會一起壞掉。' },
        { type: 'table', head: ['草稿', '出事的時候', '改成', '上線之後才改的代價'], rows: [
          ['兩台主機都在 `app-a`', '一個可用區故障，網站全停', '第二台放到 `app-b`', '重建那一台主機'],
          ['`multi_zone = false`', '資料庫停止，要從備份還原', '`true`，在第二個可用區有備用', '可以原地修改，費用變成兩倍'],
          ['`encrypted = false`', '拿到磁碟或快照的人就能讀', '`true`', '重建資料庫：資料要先搬出來'],
          ['`backup_days = 1`', '兩天後才發現誤刪，已經沒有備份', '`14`', '可以原地修改，但是過去的備份補不回來'],
        ] },
        { type: 'p', text: '最後一欄說明了為什麼要現在改。加密只能在建立時決定，現在資料庫是空的，重建沒有損失；一年之後再改，同樣的一行會變成一次要停機的資料搬移。範例最後的計畫就是這種情況：`encrypted` 標著 `forces replacement`，資料庫要重建；兩台主機開機時寫進了資料庫的位址，也跟著一起重建。' },
        { type: 'callout', tone: 'warning', title: '套用成功不代表符合需求', text: 'Terraform 檢查的是「寫得對不對」與「建不建得起來」，不會說「你只有一個可用區」。需求要由人一條一條核對，或是寫成自動檢查。這一課的練習就是這樣評分的：檢查的是誰連得到誰、資源放在哪裡，不是檔案長得像不像答案。' },
      ],
    },
    {
      id: 'cld15-s-environments', title: '第四關：同一個模組，兩個環境，兩份 state',
      blocks: [
        { type: 'p', text: 'R6 要求測試與正式分開。兩個資料夾 `prod` 與 `test` 呼叫同一個模組，架構因此保持一致，差別只剩幾個值：' },
        { type: 'table', head: ['參數', 'prod', 'test', '為什麼可以不同'], rows: [
          ['`prefix`', '`10.42`', '`10.43`', '各自登記的範圍，不重複'],
          ['`type`', '`std-2`', '`micro-1`', '測試的流量很小'],
          ['`db_type`', '`db-std-2`', '`db-micro-1`', '同上；壓力測試時才暫時調大'],
          ['`multi_zone`', '`true`', '`false`', 'R6：測試環境不必撐過可用區故障'],
          ['`backup_days`', '`14`', '`1`', '測試資料可以重新產生'],
          ['`backend` 的位址', '`…/consign/prod`', '`…/consign/test`', '各有一份 state'],
        ] },
        { type: 'p', text: '最後一列最短，也最危險。下面假設 prod 已經上線，有人建立 test 時把 `backend.tf` 直接複製過去，忘了改位址：' },
        { type: 'example', id: 'cld15-shared' },
        { type: 'p', text: '`17 to add, 17 to destroy`。test 的資料夾讀到的是 prod 的 state，所以 Terraform 認為「要把 prod 這些資源換成 test 的樣子」。這時套用，正式環境的主機與資料庫會被刪除。發現的方法只有一個：建立新環境時，計畫裡不應該有任何刪除。' },
        { type: 'p', text: '改好位址之後，因為資料夾已經用舊的位址初始化過，`init` 會要求選擇。這裡用 `terraform init -reconfigure`，意思是改用新的位址，不搬任何東西；`-migrate-state` 則會把目前的 state，也就是 prod 的那一份，複製到 test 的位址，問題原封不動地搬了過去。' },
        { type: 'callout', tone: 'tip', title: '先 test，再 prod', text: '模組改了之後，兩個環境都要各自計畫與套用。固定先在 test 套用，確認服務正常，再到 prod。兩邊用的是同一個模組，test 才能替 prod 擋下問題；如果 test 是另外手動拼出來的，它通過了也不能說明什麼。' },
      ],
    },
    {
      id: 'cld15-s-review', title: '第五關：套用之前的安全與成本檢查',
      blocks: [
        { type: 'p', text: '凱要加一台產生縮圖的批次主機，改動說明在 `~/consign/PULL_REQUEST.md`。測試環境每天下班後刪除、早上重新建立，所以計畫會列出全部的資源。只看摘要，會覺得沒有問題：' },
        { type: 'example', id: 'cld15-review' },
        { type: 'p', text: '`0 to destroy` 只代表不會刪除東西，沒有說新增的是什麼。往下看每條規則的 `cidr`，兩條原本以群組為來源的規則變成了 `0.0.0.0/0`。審查計畫時，照著同一張檢查表逐項看，比憑印象可靠：' },
        { type: 'table', head: ['要問的問題', '看哪裡', '合格的樣子'], rows: [
          ['有沒有東西會消失？', '摘要的 `destroy`；`must be replaced`', '資料庫與網路不在裡面；有的話，先知道原因'],
          ['誰連得進來？', '每條規則的 `cidr` 與 `source_group`', '只有負載平衡器的 443 對所有人開放'],
          ['主機放在哪裡？', '主機的 `subnet`', '公開子網路裡只有負載平衡器'],
          ['它拿到了誰的權限？', '主機的 `security_groups`', '每種角色一個群組；不需要連資料庫的，不掛 `sg-app`'],
          ['密碼有沒有寫出來？', '`sensitive` 的變數；設定檔裡的字串', '計畫只顯示 `(sensitive value)`，密碼的檔案不進 Git'],
          ['每個月多少錢？', '機型、資料庫機型、`multi_zone`', '在預算以內，而且說得出每一筆的理由'],
        ] },
        { type: 'p', text: '第四個問題最容易漏掉。批次主機掛上 `sg-app`，是因為「這樣就能用」；但是掛上群組，就等於拿到那個群組的所有連線，包括資料庫。它自己需要一個群組，而且不需要任何連入的規則。' },
        { type: 'p', text: '費用用 `egret billing` 看。正式環境依第四關的設定是這樣：' },
        { type: 'example', id: 'cld15-cost' },
        { type: 'p', text: '一半以上是跨兩個可用區的資料庫，這是 R3 的代價，有理由就不是浪費。測試環境改回小機型之後，包含批次主機是每小時 10.45 元，整個月不關是 7,626 元，在 R7 的 8,000 元以內；只在上班時間開 220 小時，大約是 2,300 元。價格都是虛構的，而且少了真實帳單的幾個項目：流量、NAT 閘道、記錄的保存。' },
        { type: 'callout', tone: 'warning', title: '「先這樣，之後再改」', text: '凱的說明寫著「為了方便測試」。把資料庫暫時對所有人開放，自動掃描的程式很快就會找到它；而測試環境裡經常有從正式環境複製過來的資料。審查時不用爭論誰對誰錯，指出是哪一條需求、哪一行計畫，並且附上替代的做法，就夠了。' },
      ],
    },
    {
      id: 'cld15-s-drill', title: '第六關：帳號被刪光之後',
      blocks: [
        { type: 'p', text: '最後一關是演練。情境是：有人取得了帳號的權限，把正式環境的資源全部刪除。設定檔與 state 不在這個帳號裡，所以都還在。先看 Terraform 怎麼描述這個狀況：' },
        { type: 'example', id: 'cld15-gone' },
        { type: 'p', text: 'state 記得 17 個資源，帳號裡一個都沒有，計畫於是把它們全部重新建立。手動做這件事要翻文件、回想每一條規則，現在只要一個指令。這就是把架構寫成程式碼，最後得到的保障。' },
        { type: 'p', text: '但是要看清楚它建回了什麼。網路、規則、主機與資料庫都是從設定檔來的；會員與訂單從來不在設定檔裡，也不在 state 裡。重建出來的是一個名稱相同、密碼相同、裡面什麼都沒有的資料庫。資料只能從備份還原，而且備份必須放在帳號被入侵時也刪不掉的地方（CLD14）。' },
        { type: 'table', head: ['壞掉的東西', '還剩下什麼', '怎麼復原'], rows: [
          ['一台主機', '其他的全部', '`terraform apply` 補上；另一個可用區的主機繼續服務'],
          ['一個可用區', '另一個可用區的主機，與資料庫的備用', '自動切換；等可用區恢復'],
          ['帳號裡的所有資源', '設定檔、state、別處的備份', '重建資源，再從備份還原資料'],
          ['只有 state 不見', '帳號裡的資源、設定檔', '把資源逐一 `import` 回來（CLD11），不要直接套用'],
          ['整個主要區域', '設定檔、另一個區域的備份；state 伺服器如果也在這個區域，就跟著停擺', '改用另一個區域的 state 副本或新的 state，在那裡建立環境並還原'],
          ['資料被誤刪', '所有資源都正常', 'Terraform 幫不上忙；還原到誤刪之前的時間點'],
        ] },
        { type: 'p', text: '倒數第二列要特別注意。如果 state 伺服器和正式環境在同一個區域，區域停擺時兩個會一起消失，`terraform init` 連線失敗，什麼都做不了。所以 state 要有另一個區域的副本，設定檔、模組、密碼與這份復原計畫也一樣。計畫書如果放在停擺的那個區域裡，出事時就沒有人讀得到。' },
        { type: 'p', text: '接下來輪到你訂目標。consign 白天每小時約有 60 筆寄售與訂單；遺失的紀錄可以用寄給會員的通知信人工補登，一小時的量大約要兩個人做半天。網站停止時，讀者還可以到門市寄售，但是超過半天就會影響當天的出貨。先想好你的 RPO 與 RTO，再用下面的模擬器試試看，哪個方案達到目標又最便宜。目標收緊或放寬一級，費用差多少？' },
        { type: 'example', id: 'cld15-plans' },
        { type: 'p', text: '目標沒有標準答案，但是要說得出理由。下面是梅交出去的版本，可以和你的比較：' },
        { type: 'table', head: ['項目', '參考答案', '理由'], rows: [
          ['RPO', '60 分鐘', '最多補登約 60 筆，兩個人半天做得完'],
          ['RTO', '4 小時（240 分鐘）', '半天以內恢復，當天還能出貨'],
          ['要應付的故障', '區域故障、資料被誤刪', 'R8'],
          ['方案', '跨區快照加日誌，以 Terraform 建立環境', '最多遺失 25 分鐘，恢復 200 分鐘，是達標之中最便宜的'],
          ['費用', '每月 1,900 元，加上正式環境的 39,540 元，共 41,440 元', '約多 5%'],
          ['沒有選的', '手動建立環境：每月少 400 元，但是要 310 分鐘。跨區複本：90 分鐘恢復，但是每月 11,500 元，而且誤刪會跟著複寫過去', '前者超過 RTO；後者應付不了誤刪'],
          ['前提', 'state、設定檔與密碼在 `egret-north-1` 有副本；每季演練一次', '沒有演練過的數字只是估計'],
        ] },
        { type: 'p', text: '如果你把 RTO 訂成 2 小時，會發現五個方案都不能單獨達標：夠快的複本救不了誤刪。這時有三條路：同時採用兩個方案、縮短還原的時間，或是回去和業務重新討論目標。費用與取捨要一起交出去，由負責業務的人決定。' },
        { type: 'callout', tone: 'note', title: '模擬器的時間是怎麼來的', text: '「以 Terraform 建立環境」算 40 分鐘，是因為真實的資料庫要好幾分鐘才建得起來，還要改區域、確認配額與切換 state。這裡的模擬環境瞬間就建好了，不要把它當成估計的依據。要知道自己的環境需要多久，只有實際演練一次。' },
      ],
    },
    {
      id: 'cld15-s-recap', title: '回頭看：每一關留下了什麼',
      blocks: [
        { type: 'table', head: ['關卡', '守住的事', '靠什麼'], rows: [
          ['需求與區域', '資料在境內，位址不重複', '需求單、位址登記表、模組的 `prefix`'],
          ['連線規則', '每一條連線都有理由', '以群組為來源的三條規則'],
          ['主機與資料庫', '一個可用區故障時還在服務', '兩個子網路、`multi_zone`、`encrypted`、14 天備份'],
          ['兩個環境', '測試不會碰到正式', '同一個模組、兩個 `backend` 位址'],
          ['檢查', '有問題的改動在套用之前停下來', '逐項看計畫的檢查表、`egret billing`'],
          ['災難演練', '知道建得回來的是什麼、建不回來的是什麼', '設定檔、別處的備份、寫下來的目標與演練'],
        ] },
        { type: 'p', text: '這套架構還不能直接搬到真實的雲端上線。下面是模擬環境省略、真實環境必須補上的部分：' },
        { type: 'table', head: ['還沒有做的事', '為什麼需要'], rows: [
          ['NAT 閘道或套件鏡像站、路由表', '私有子網路的主機沒有公有位址，開機時要下載套件就需要它；NAT 閘道另外計費（CLD04）'],
          ['負載平衡器的監聽器、憑證與健康檢查', 'HTTPS 需要憑證；沒有健康檢查，流量會繼續送給已經故障的主機'],
          ['安全群組的連出規則與 IPv6', '限制被入侵的主機能連到哪裡；`::/0` 也要檢查'],
          ['IAM 角色與 CI 的權限', '由 CI 套用，主機以角色取得權限，不發放長期的金鑰（CLD05）'],
          ['自動擴縮與 DNS', '流量變化時增減主機；切換區域時要改 DNS 的指向'],
          ['監控、告警與記錄', '沒有監控，就不知道「發現故障」要多久'],
        ] },
        { type: 'callout', tone: 'tip', title: '架構是一連串寫下來的理由', text: '換一家雲端，資源的名稱會不同，價格也會不同，這六關的順序卻不會變：先決定改不動的事，只開需要的連線，確認它們不會一起壞掉，把環境分開，套用之前檢查，最後實際演練一次。下次看到一張架構圖，試著替每個零件說出它是為了哪一條需求；說不出來的地方，就是該提問的地方。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  visualization: {
    kind: 'challenge-stages', title: 'consign：設計一套雲端架構的六個關卡',
    stages: [
      { title: '需求與區域', concepts: ['CLD02', 'CLD04'], goal: '依需求選出境內、延遲足夠又比較便宜的區域，從登記表取得不重複的位址範圍，用模組建立 prod 的網路與六個子網路。', detail: '先決定改了就要重建的事；Terraform 不知道別的帳號用了哪些位址；子網路分三層、跨兩個可用區。' },
      { title: '連線規則', concepts: ['CLD04', 'CLD05'], goal: '寫出三條規則：所有人到負載平衡器的 443、負載平衡器到應用主機的 8080、應用主機到資料庫的 5432。', detail: '沒有規則就沒有人連得進來；來源寫群組而不是位址範圍；不開 22；連出規則與 IPv6 的提醒。' },
      { title: '主機與資料庫', concepts: ['CLD03', 'CLD07'], goal: '修好草稿：兩台主機分在兩個可用區，資料庫有備用、加密、備份 14 天。', detail: '兩台不等於撐得過故障；加密要在有資料之前決定；哪些能原地修改、哪些會重建。' },
      { title: '兩個環境', concepts: ['CLD09', 'CLD10', 'CLD11'], goal: '用同一個模組建立 test，換掉位址、機型與 backend，再套用 prod，兩邊的計畫都沒有變更。', detail: '共用 state 時計畫會出現 17 to destroy；-reconfigure 與 -migrate-state 的差別；先 test 再 prod。' },
      { title: '安全與成本檢查', concepts: ['CLD05', 'CLD13'], goal: '審查同事的改動，找出對外開放的規則、放錯子網路的主機、共用的群組與過大的資料庫，修好再套用。', detail: '摘要不夠，要看每個值；六個問題的檢查表；費用要說得出理由。' },
      { title: '災難演練', concepts: ['CLD08', 'CLD14'], goal: '從設定檔與 state 重建被刪光的帳號，判斷資料有沒有回來，再訂出 RPO、RTO、方案與每月費用。', detail: '重建的是資源，不是資料；state 伺服器可能和主機一起故障；目標由業務決定，演練才知道實際的時間。' },
    ],
  },
  quiz: [
    {
      id: 'cld15-q-region', prompt: 'consign 的會員資料只能放在境內（R1），平均延遲要在 50 ms 以內，都符合時選便宜的（R2）。同事說 `egret-east-1` 每小時只要 7.5 元，延遲 39 ms，應該選它。怎麼回答？',
      options: ['同意，它最便宜，延遲也符合', '不行，它在境外；先用 R1 排除，再比較延遲與價格', '不行，39 ms 太慢了', '可以，只要把資料庫加密'],
      answer: 1,
      explanation: '所在地是不能用價格交換的條件，要先用它排除，剩下的才比較延遲與費用。39 ms 其實在 50 ms 以內。加密保護的是內容，不會改變資料存放的地點。',
    },
    {
      id: 'cld15-q-overlap', prompt: '`prefix` 寫成別的帳號正在使用的 `10.40`，`terraform plan` 與 `apply` 都成功。為什麼這仍然是錯的？',
      options: ['`10.40.0.0/16` 不是私有位址', 'Terraform 會在下一次計畫時報錯', '子網路的數量會不夠', '兩個網路以後不能互連，從 VPN 也分不出要連到哪一邊，而改範圍要重建整個網路'],
      answer: 3,
      explanation: 'Terraform 只看得到這個帳號，不知道別處用了哪些範圍，所以要靠登記表。重複的範圍在各自獨立時看不出問題，等到要互連時，唯一的解法是重建其中一個網路與裡面的所有資源。',
    },
    {
      id: 'cld15-q-source', prompt: '資料庫的規則，來源寫 `source_group = egret_security_group.app.id`，而不是兩個應用子網路的範圍 `10.42.8.0/21`。主要的好處是什麼？',
      options: ['同一個子網路裡不是應用主機的機器，不會自動連得到資料庫', '連線會被加密', '規則的費用比較低', '資料庫可以使用其他的埠'],
      answer: 0,
      explanation: '以群組為來源，放行的是「掛著這個群組的主機」。寫位址範圍的話，以後任何人在那個子網路放一台批次主機或測試機，都會連得到資料庫。兩種寫法都不影響加密、費用或埠。',
    },
    {
      id: 'cld15-q-zones', prompt: '負載平衡器橫跨兩個可用區，後面有兩台應用主機，都在 `app-a`；資料庫的 `multi_zone` 是 `true`。`app-a` 所在的可用區停電，會發生什麼事？',
      options: ['沒有影響，因為有兩台主機', '沒有影響，因為負載平衡器在另一個可用區還在', '網站停止：兩台主機一起消失，負載平衡器沒有地方可以送', '資料庫停止，要從備份還原'],
      answer: 2,
      explanation: '備用的零件要不會一起壞掉才有用。負載平衡器與資料庫在另一個可用區都還能運作，中間的應用主機卻全部在故障的那一邊，所以整個網站還是停了。',
    },
    {
      id: 'cld15-q-destroy', prompt: '在全新的 `test` 資料夾第一次計畫，看到 `Plan: 17 to add, 0 to change, 17 to destroy.` 最可能的原因是什麼？',
      options: ['第一次計畫都會這樣', '`backend.tf` 的位址還是 prod 的，讀到了 prod 的 state', '`prefix` 和 prod 的重複', '忘了執行 `terraform init`'],
      answer: 1,
      explanation: '新環境什麼都還沒有，計畫不應該有任何刪除。要刪除的 17 個資源來自 prod 的 state，因為兩個資料夾指向同一個位址。沒有執行 `init` 會直接顯示錯誤，不會產生計畫；位址重複則不會有任何提示。',
    },
    {
      id: 'cld15-q-summary', prompt: '審查一個改動，計畫的摘要是 `19 to add, 0 to change, 0 to destroy`。可以核准了嗎？',
      options: ['可以，沒有刪除就是安全的', '可以，只要 `terraform validate` 也通過', '不行，新增的資源超過 10 個就要拆開', '還不行，要看新增的規則對誰開放、主機放在哪裡、機型多大'],
      answer: 3,
      explanation: '摘要只回答「有沒有東西會消失」。對所有人開放的資料庫、放在公開子網路的主機、過大的機型，全部都是「新增」。`validate` 檢查語法與參數，不懂你的需求。',
    },
    {
      id: 'cld15-q-data', prompt: '帳號裡的資源全部被刪除，你用設定檔與 state 重新套用，`terraform plan` 顯示 `No changes`。會員與訂單的資料呢？',
      options: ['要另外從備份還原，重建出來的資料庫是空的', '跟著資料庫一起回來了，因為 state 記錄了所有內容', '回來了，因為資料庫設定了 `multi_zone = true`', '再套用一次就會回來'],
      answer: 0,
      explanation: '`No changes` 的意思是資源的設定與設定檔一致，和資料表裡有什麼無關。state 記的是資料庫的名稱、機型這類屬性。第二個可用區的備用在刪除資料庫時一起消失了，它不是備份。',
    },
    {
      id: 'cld15-q-state-region', prompt: 'state 伺服器和正式環境都在 `egret-central-1`，復原計畫是「在 `egret-north-1` 用 Terraform 重建」。區域停擺時，哪裡會先卡住？',
      options: ['不會卡住，設定檔在筆電上就夠了', '資料庫的密碼會失效', '`terraform init` 連不到 state 伺服器，要先有另一個區域的副本或改用新的 state', '`egret-north-1` 不能使用同一個模組'],
      answer: 2,
      explanation: '復原要用到的東西，不能和要復原的東西放在一起。state 伺服器跟著區域停擺，`init` 與 `plan` 都會失敗。事先在另一個區域準備副本，或是在計畫裡寫清楚怎麼改用新的 state，並且實際演練過。',
    },
  ],
  ops: {
    backups: [], replication: [],
    plans: [
      {
        id: 'cld15-plans', title: 'consign 的五個方案：先訂目標，再看費用',
        description: '每個方案都是加在正式環境之上的費用，價格是虛構的。一開始的目標很嚴格；改成你自己訂的 RPO 與 RTO，看最便宜的達標方案是哪一個。要應付的故障是區域停擺與資料被誤刪。',
        options: PLANS, target: { rpo: 15, rto: 120, against: ['region', 'delete'] }, rpos: [15, 60, 240, 1440], rtos: [120, 240, 480, 1440],
      },
    ],
    exercises: [
      {
        id: 'cld15-ex-recovery', title: '第六關（下）：演練之後，重新選一次', task: 'choose-plan', options: AFTER_DRILL, target: { rpo: 60, rto: 180, against: ['region', 'delete'] },
        statement: '演練量出了實際的時間：在另一個區域以 Terraform 建立環境要 55 分鐘，不是估計的 40 分鐘；從每天一份的快照還原並重播日誌要 110 分鐘。同時業務把 RTO 收緊到 3 小時（180 分鐘），RPO 仍然是 60 分鐘，區域故障與資料被誤刪都要應付得了。從下面五個方案裡，選出達到全部目標之中最便宜的一個。最多遺失的資料是副本的間隔加上送達的時間；恢復的時間是所有步驟的總和。',
        hints: [
          '先看「應付得了哪些故障」：同區的副本遇到區域停擺會怎樣？複本遇到誤刪會怎樣？',
          '把「跨區快照每天一份，加日誌」的四個步驟加起來，和 180 分鐘比較。',
          '剩下兩個達標的方案，比較月費。',
        ],
        explanation: '「同區快照與日誌」應付不了區域停擺，「跨區複本」會把誤刪也複寫過去，先排除。原本選的「每天一份，加日誌」現在要 30 ＋ 55 ＋ 110 ＋ 30 ＝ 225 分鐘，超過 180 分鐘。快照改成每 6 小時一份，要重播的日誌變少，還原只要 50 分鐘，總共 165 分鐘，最多遺失 15 ＋ 10 ＝ 25 分鐘。再加上複本也達標，但是每月多 11,500 元，換來目標沒有要求的速度。所以選每月 2,600 元的方案；加上正式環境的 39,540 元，每月一共 42,140 元。這也說明了為什麼要演練：照著估計的數字，你會交出一份做不到的計畫。',
        mistakes: [
          { answer: { plan: 'code' }, why: '沿用演練之前的選擇：照實際量到的時間是 225 分鐘，超過新的 RTO。' },
          { answer: { plan: 'replica' }, why: '只看恢復最快：誤刪會在一分鐘內傳到複本，這個方案應付不了誤刪。' },
          { answer: { plan: 'same' }, why: '只看最便宜：快照和資料庫在同一個區域，區域停擺時一起用不到。' },
          { answer: { plan: 'both' }, why: '達標，但是每月多付 11,500 元；題目要的是達標之中最便宜的。' },
          { answer: { plan: 'none' }, why: '有兩個方案達標：把快照做得更密，還原時間就縮短到 50 分鐘。' },
        ],
      },
    ],
  },
  terminal: {
    machines: [PLAN, RULES_LAB, SERVICE_LAB, ENVS, REVIEW, DRILL],
    examples: [
      {
        id: 'cld15-overlap', title: '重複的位址，Terraform 不會發現', machine: 'cld15-plan',
        description: '用書店網站的範圍寫 main.tf，驗證、計畫，再看公司的位址登記表。',
        steps: [
          { command: heredoc('main.tf', call('prod', { prefix: '10.40', network: true })), output: "" },
          { command: QUIET_INIT, output: "" },
          { command: 'terraform validate', output: "Success! The configuration is valid.\n" },
          { command: `terraform plan | ${SUMMARY}`, output: "  # module.platform.egret_network.main will be created\n  # module.platform.egret_security_group.app will be created\n  # module.platform.egret_security_group.db will be created\n  # module.platform.egret_security_group.lb will be created\n  # module.platform.egret_subnet.app_a will be created\n  # module.platform.egret_subnet.app_b will be created\n  # module.platform.egret_subnet.db_a will be created\n  # module.platform.egret_subnet.db_b will be created\n  # module.platform.egret_subnet.public_a will be created\n  # module.platform.egret_subnet.public_b will be created\nPlan: 10 to add, 0 to change, 0 to destroy." },
          { command: 'cat ../ADDRESSES.md', output: "# 公司的私有位址（登記之後才能使用）\n\n192.168.50.0/24  辦公室，經 VPN 連到各個網路\n10.40.0.0/16     書店網站 正式\n10.41.0.0/16     書店網站 測試\n10.42.0.0/16     寄售平台 正式（consign prod）\n10.43.0.0/16     寄售平台 測試（consign test）" },
        ],
      },
      {
        id: 'cld15-closed', title: '沒有規則的安全群組', machine: 'cld15-rules',
        description: '套用凱的草稿，再列出安全群組與規則。',
        steps: [
          { command: QUIET_INIT, output: "" },
          { command: APPLIED, output: "Apply complete! Resources: 14 added, 0 changed, 0 destroyed.\nsite_address = \"203.0.113.10\"" },
          { command: 'egret sg list', output: "ID       NAME    NETWORK       ATTACHED TO\nsg-0001  sg-app  consign-prod  prod-app-a, prod-app-b\nsg-0002  sg-db   consign-prod  prod-db\nsg-0003  sg-lb   consign-prod  prod-lb\n\nNo rules: nothing can connect to these groups." },
        ],
      },
      {
        id: 'cld15-draft', title: '草稿把東西放在哪裡', machine: 'cld15-service',
        description: '套用之後看主機與資料庫，再看看事後才打開加密會怎樣。',
        steps: [
          { command: `${QUIET_INIT}; ${APPLIED}`, output: "Apply complete! Resources: 17 added, 0 changed, 0 destroyed.\nsite_address = \"203.0.113.10\"" },
          { command: 'egret vm list', output: "ID       NAME        TYPE   IMAGE         STATUS   PUBLIC IP  PRIVATE IP\nvm-0001  prod-app-a  std-2  ubuntu-24.04  running  -          10.42.8.4\nvm-0002  prod-app-b  std-2  ubuntu-24.04  running  -          10.42.8.5" },
          { command: 'egret db list', output: "ID       NAME     TYPE      ZONES             ENCRYPTED  BACKUPS  CREATED\ndb-0001  prod-db  db-std-2  egret-central-1a  no         1 day    2026-12-21 10:00:00" },
          { command: `sed -i 's/encrypted       = false/encrypted       = true/' ${SERVICE_FILE}`, output: "" },
          { command: "terraform plan | grep -E 'must be|forces|^Plan'", output: "  # module.platform.egret_database.main must be replaced\n      ~ encrypted       = false -> true # forces replacement\n  # module.platform.egret_vm.app_a must be replaced\n      ~ user_data       = \"#!/bin/bash\\necho 'DB_HOST=prod-db.db.egret-central-1.example' > /etc/consign.conf\\n\" -> (known after apply) # forces replacement\n  # module.platform.egret_vm.app_b must be replaced\n      ~ user_data       = \"#!/bin/bash\\necho 'DB_HOST=prod-db.db.egret-central-1.example' > /etc/consign.conf\\n\" -> (known after apply) # forces replacement\nPlan: 3 to add, 1 to change, 3 to destroy." },
        ],
      },
      {
        id: 'cld15-shared', title: '忘了改 backend 的位址', machine: 'cld15-envs',
        description: '先讓 prod 上線，再到 test 複製 prod 的 backend.tf，只改 main.tf。',
        steps: [
          { command: LOG_IN, output: "" },
          { command: `cd ../prod; ${QUIET_INIT}; ${APPLIED}`, output: "Apply complete! Resources: 17 added, 0 changed, 0 destroyed.\nsite_address = \"203.0.113.10\"" },
          { command: 'cd ../test; cp ../prod/backend.tf ../prod/outputs.tf .', output: "" },
          { command: heredoc('main.tf', call('test')), output: "" },
          { command: `${QUIET_INIT}; terraform plan | ${COUNT}`, output: "Plan: 17 to add, 0 to change, 17 to destroy." },
          { command: "terraform plan | grep -E 'vm.app|database.main m'", output: "module.platform.egret_vm.app_a: Refreshing state... [id=vm-0001]\nmodule.platform.egret_vm.app_b: Refreshing state... [id=vm-0002]\n  # module.platform.egret_database.main must be replaced\n  # module.platform.egret_vm.app_a must be replaced\n  # module.platform.egret_vm.app_b must be replaced" },
        ],
      },
      {
        id: 'cld15-review', title: '摘要看不出來的事', machine: 'cld15-review',
        description: '讀改動說明，看計畫的摘要，再看每條規則的內容。',
        steps: [
          { command: 'cat ../PULL_REQUEST.md', output: "# 寄售平台：加上產生縮圖的批次主機\n\n- 新增 batch.tf：批次主機 test-batch，從鷺倉讀書封、把縮圖寫回鷺倉。\n  它不需要連資料庫，也沒有其他主機需要連到它。\n- 為了方便測試，順便調整了幾個設定。測試環境先用和正式一樣的\n  資料庫，跑起來比較快。\n\n  — 凱" },
          { command: LOG_IN, output: "" },
          { command: `terraform plan | ${COUNT}`, output: "Plan: 19 to add, 0 to change, 0 to destroy." },
          { command: "terraform plan | grep -A 3 'resource \"egret_ingress_rule\"'", output: "  + resource \"egret_ingress_rule\" \"app_http\" {\n      + cidr           = \"0.0.0.0/0\"\n      + id             = (known after apply)\n      + port           = 8080\n--\n  + resource \"egret_ingress_rule\" \"db_postgres\" {\n      + cidr           = \"0.0.0.0/0\"\n      + id             = (known after apply)\n      + port           = 5432\n--\n  + resource \"egret_ingress_rule\" \"lb_https\" {\n      + cidr           = \"0.0.0.0/0\"\n      + id             = (known after apply)\n      + port           = 443" },
        ],
      },
      {
        id: 'cld15-cost', title: '正式環境每個月的費用', machine: 'cld15-envs',
        description: '套用 prod 的設定，再看帳單的估算。',
        steps: [
          { command: `${LOG_IN}; cd ../prod; ${QUIET_INIT}; ${APPLIED}`, output: "Apply complete! Resources: 17 added, 0 changed, 0 destroyed.\nsite_address = \"203.0.113.10\"" },
          { command: 'egret billing', output: "RESOURCE                    STATUS     PER HOUR  PER MONTH\nvm-0001 prod-app-a (std-2)  running    11.00     8030\nvm-0002 prod-app-b (std-2)  running    11.00     8030\ndisk-0001 (20 GB)           in-use     0.08      60\ndisk-0002 (20 GB)           in-use     0.08      60\nlb-0001 prod-lb             running    2.00      1460\ndb-0001 prod-db (db-std-2)  two zones  30.00     21900\nTOTAL                                  54.16     39540\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
        ],
      },
      {
        id: 'cld15-gone', title: 'state 還在，資源都不見了', machine: 'cld15-drill',
        description: '看帳號裡剩下什麼、state 記得什麼，再看計畫。',
        steps: [
          { command: 'egret vm list; egret db list', output: "No VMs.\nNo databases." },
          { command: LOG_IN, output: "" },
          { command: 'terraform state list | wc -l', output: "17" },
          { command: "terraform plan | grep -E 'vm.app_a|database.main|^Plan'", output: "module.platform.egret_database.main: Refreshing state... [id=db-0001]\nmodule.platform.egret_vm.app_a: Refreshing state... [id=vm-0001]\n  # module.platform.egret_database.main has been deleted\n  # module.platform.egret_vm.app_a has been deleted\n  # module.platform.egret_database.main will be created\n  # module.platform.egret_vm.app_a will be created\nPlan: 17 to add, 0 to change, 0 to destroy." },
        ],
      },
    ],
    exercises: [
      {
        id: 'cld15-ex-network', title: '第一關：建立正式環境的網路', machine: 'cld15-plan',
        statement: '在 `~/consign/prod` 寫 `main.tf`，用 `module "platform"` 呼叫 `../modules/platform`，建立 prod 的網路。`env` 是 `prod`；`prefix` 從 `~/consign/ADDRESSES.md` 查出寄售平台正式環境登記的範圍；`zone_a` 與 `zone_b` 依序是 `egret-central-1a` 與 `egret-central-1b`。初始化並套用，完成後 `terraform plan` 沒有變更。不要修改模組。',
        checks: [
          { kind: 'tf-module', dir: PROD, name: 'platform', source: '../modules/platform' },
          { kind: 'tf-resource', dir: PROD, address: 'module.platform.egret_network.main', attributes: { name: 'consign-prod', cidr: '10.42.0.0/16' } },
          { kind: 'tf-resource', dir: PROD, address: 'module.platform.egret_subnet.app_a', attributes: { zone: 'egret-central-1a' } },
          { kind: 'tf-resource', dir: PROD, address: 'module.platform.egret_subnet.app_b', attributes: { zone: 'egret-central-1b' } },
          { kind: 'unchanged', path: PLATFORM },
          { kind: 'tf-plan', dir: PROD },
        ],
        solution: ['cat ../ADDRESSES.md', 'cat ../modules/platform/variables.tf', heredoc('main.tf', call('prod', { network: true })), QUIET_INIT, `terraform plan | ${SUMMARY}`, APPLY],
        mistakes: [
          { commands: [heredoc('main.tf', call('prod', { prefix: '10.40', network: true })), QUIET_INIT, APPLY], why: '用了書店網站的範圍：套用成功，但是兩個網路以後不能互連' },
          { commands: [heredoc('main.tf', call('prod', { prefix: '10.43', network: true })), QUIET_INIT, APPLY], why: '10.43 是測試環境登記的範圍，第四關會重複' },
          { commands: [heredoc('main.tf', call('prod', { network: true }).replace('egret-central-1b', 'egret-central-1a')), QUIET_INIT, APPLY], why: '兩個可用區寫成同一個：六個子網路都在一個可用區裡' },
          { commands: [heredoc('main.tf', call('prod', { network: true })), QUIET_INIT, `terraform plan | ${SUMMARY}`], why: '只看了計畫，還沒有套用' },
        ],
        hints: [
          '`variables.tf` 列出模組要的四個值：`env`、`prefix`、`zone_a`、`zone_b`。`prefix` 只寫前兩段數字，例如 `"10.99"`。',
          '範例裡有完整的 `module` 區塊，差別只在 `prefix`。登記表裡「寄售平台 正式」是哪一段？',
          '`terraform init` 之後，計畫應該是 `10 to add`：一個網路、六個子網路、三個安全群組。',
        ],
        explanation: '登記表寫著寄售平台的正式環境是 `10.42.0.0/16`，所以 `prefix` 是 `10.42`。六個子網路的範圍由模組計算，正式與測試環境的切法因此完全相同。工具只能確認範圍寫得合法、子網路在網路裡面；有沒有和別人重複，要靠登記表與審查的人。',
      },
      {
        id: 'cld15-ex-rules', title: '第二關：寫出三條連線規則', machine: 'cld15-rules',
        statement: '凱的 `service.tf` 已經在模組裡，還沒有任何連線規則。在 `~/consign/modules/platform/rules.tf` 寫三條 `egret_ingress_rule`，讓 R4 成立：所有人連得到負載平衡器的 443；只有負載平衡器連得到應用主機的 8080；只有應用主機連得到資料庫的 5432。三條規則的本地名稱依序是 `lb_https`、`app_http`、`db_postgres`；後兩條的來源用安全群組，不用位址範圍。三個安全群組在 `network.tf` 裡，叫做 `lb`、`app`、`db`。寫好之後在 `~/consign/prod` 初始化並套用，計畫沒有變更。',
        checks: [
          { kind: 'cloud-reach', to: 'prod-lb', port: 443, from: 'anywhere' },
          { kind: 'cloud-reach', to: 'prod-app-a', port: 8080, from: ['prod-lb'] },
          { kind: 'cloud-reach', to: 'prod-app-b', port: 8080, from: ['prod-lb'] },
          { kind: 'cloud-reach', to: 'prod-db', port: 5432, from: ['prod-app-a', 'prod-app-b'] },
          { kind: 'cloud-reach', to: 'prod-app-a', port: 22, from: [] },
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_ingress_rule.app_http', argument: 'source_group', uses: 'egret_security_group.lb.id' },
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_ingress_rule.db_postgres', argument: 'source_group', uses: 'egret_security_group.app.id' },
          { kind: 'tf-plan', dir: PROD },
        ],
        solution: [heredoc(RULES_FILE, RULES[0]), append(RULES_FILE, RULES[1]), append(RULES_FILE, RULES[2]), QUIET_INIT, `terraform plan | ${COUNT}`, APPLY, 'egret sg list'],
        mistakes: [
          { commands: [heredoc(RULES_FILE, RULES[0]), append(RULES_FILE, rule('app_http', 'app', 8080, '0.0.0.0/0')), append(RULES_FILE, RULES[2]), QUIET_INIT, APPLY], why: '應用主機對所有來源開放：同一個網路裡的任何主機都能繞過負載平衡器' },
          { commands: [heredoc(RULES_FILE, RULES[0]), append(RULES_FILE, RULES[1]), append(RULES_FILE, rule('db_postgres', 'db', 5432, '10.42.0.0/16')), QUIET_INIT, APPLY], why: '資料庫對整個網路開放：負載平衡器與以後的任何主機都連得到' },
          { commands: [heredoc(RULES_FILE, RULES[0]), append(RULES_FILE, RULES[1]), append(RULES_FILE, rule('db_postgres', 'db', 5432, '10.42.8.0/21')), QUIET_INIT, APPLY], why: '範圍剛好是兩個應用子網路：今天沒有差別，以後放進這裡的任何主機都會連得到資料庫' },
          { commands: [heredoc(RULES_FILE, RULES[0]), append(RULES_FILE, RULES[1]), append(RULES_FILE, rule('db_postgres', 'db', 5432, 'lb')), QUIET_INIT, APPLY], why: '來源寫成負載平衡器的群組：應用主機反而連不到資料庫' },
          { commands: [heredoc(RULES_FILE, rule('lb_https', 'lb', 80, '0.0.0.0/0')), append(RULES_FILE, RULES[1]), append(RULES_FILE, RULES[2]), QUIET_INIT, APPLY], why: '開的是 80，不是 443：沒有人能用 HTTPS 連進來' },
        ],
        hints: [
          '每條規則有三個參數：`security_group`（要保護的群組）、`port`，以及來源。來源用 `cidr` 或 `source_group`，只能選一個。',
          '負載平衡器的那一條是 `security_group = egret_security_group.lb.id`、`port = 443`、`cidr = "0.0.0.0/0"`。另外兩條把來源換成 `source_group`。',
          '套用後用 `egret sg list` 看下半部：`FROM` 那一欄應該是 `0.0.0.0/0`、`sg-lb`、`sg-app` 各一次。',
        ],
        explanation: '每一層只接受前一層：網際網路 → 負載平衡器 → 應用主機 → 資料庫。後兩條以群組為來源，所以主機換了位址、增加到十台，規則都不用改，其他主機也不會因為在同一個網路裡就連得進來。沒有寫的就是不允許，22 因此對任何人都不開放。',
      },
      {
        id: 'cld15-ex-service', title: '第三關：讓草稿撐得過可用區故障', machine: 'cld15-service',
        statement: '規則已經完成，`service.tf` 還是凱的草稿。依照 R3 與 R5 修改：（1）第二台應用主機 `app_b` 放到第二個可用區的應用子網路；（2）資料庫在第二個可用區有備用、有加密、自動備份保留 14 天。加密寫在模組的 `service.tf`，另外兩個值由 `~/consign/prod/main.tf` 傳進模組。之後在 `~/consign/prod` 初始化並套用，計畫沒有變更，連線規則維持不變。',
        checks: [
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_vm.app_a', argument: 'subnet', uses: 'egret_subnet.app_a.id' },
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_vm.app_b', argument: 'subnet', uses: 'egret_subnet.app_b.id' },
          { kind: 'tf-resource', dir: PROD, address: 'module.platform.egret_database.main', attributes: { type: 'db-std-2', multi_zone: true, encrypted: true, backup_days: 14 } },
          { kind: 'cloud-vm', name: 'prod-app-b', status: 'running', type: 'std-2' },
          { kind: 'cloud-reach', to: 'prod-db', port: 5432, from: ['prod-app-a', 'prod-app-b'] },
          { kind: 'cloud-reach', to: 'prod-app-b', port: 8080, from: ['prod-lb'] },
          { kind: 'tf-plan', dir: PROD },
        ],
        solution: [`cat ${SERVICE_FILE}`, within(SERVICE_FILE, 'app_b', 's/subnet.app_a/subnet.app_b/'), `sed -i 's/encrypted       = false/encrypted       = true/' ${SERVICE_FILE}`, "sed -i 's/multi_zone  = false/multi_zone  = true/; s/backup_days = 1/backup_days = 14/' main.tf", QUIET_INIT, `terraform plan | ${COUNT}`, APPLY, 'egret vm list', 'egret db list'],
        mistakes: [
          { commands: [`sed -i 's/encrypted       = false/encrypted       = true/' ${SERVICE_FILE}`, "sed -i 's/multi_zone  = false/multi_zone  = true/; s/backup_days = 1/backup_days = 14/' main.tf", QUIET_INIT, APPLY], why: '資料庫改好了，兩台主機還在同一個可用區，網站一樣會停' },
          { commands: [within(SERVICE_FILE, 'app_b', 's/subnet.app_a/subnet.public_b/'), `sed -i 's/encrypted       = false/encrypted       = true/' ${SERVICE_FILE}`, "sed -i 's/multi_zone  = false/multi_zone  = true/; s/backup_days = 1/backup_days = 14/' main.tf", QUIET_INIT, APPLY], why: '放到公開子網路：可用區對了，但是應用主機有了公有位址' },
          { commands: [within(SERVICE_FILE, 'app_b', 's/subnet.app_a/subnet.app_b/'), "sed -i 's/multi_zone  = false/multi_zone  = true/; s/backup_days = 1/backup_days = 14/' main.tf", QUIET_INIT, APPLY], why: '漏了加密：現在不改，以後要重建資料庫' },
          { commands: [QUIET_INIT, APPLY, within(SERVICE_FILE, 'app_b', 's/subnet.app_a/subnet.app_b/'), `sed -i 's/encrypted       = false/encrypted       = true/' ${SERVICE_FILE}`, "sed -i 's/multi_zone  = false/multi_zone  = true/; s/backup_days = 1/backup_days = 14/' main.tf"], why: '先套用了草稿，檔案改好之後沒有再套用一次' },
        ],
        hints: [
          '`service.tf` 裡 `app_b` 的 `subnet` 現在是 `egret_subnet.app_a.id`。第二個可用區的應用子網路叫什麼？',
          '`encrypted` 在 `service.tf` 的 `egret_database` 區塊；`multi_zone` 與 `backup_days` 是模組的變數，值寫在 `prod/main.tf`。可以用 `sed -i \'s/舊/新/\' 檔案` 修改。',
          '套用後 `egret vm list` 的兩個私有位址應該分別在 `10.42.8.x` 與 `10.42.12.x`，`egret db list` 的 `ZONES` 有兩個可用區。',
        ],
        explanation: '三層現在都跨兩個可用區：負載平衡器的兩個公開子網路、兩個應用子網路各一台主機、資料庫的主要與備用。加密對所有環境都一樣，所以寫死在模組裡；要不要備用、備份幾天，每個環境不同，所以是變數。這次的計畫只有新增，因為帳號裡什麼都沒有；如果先套用草稿再改，資料庫與兩台主機都會重建。',
      },
      {
        id: 'cld15-ex-environments', title: '第四關：建立測試環境，再套用正式環境', machine: 'cld15-envs',
        statement: `模組與 prod 的設定都完成了，兩個環境都還沒有套用。\`~/consign/test\` 已經有 provider、變數與密碼，請補上三個檔案：（1）\`backend.tf\`，state 放在 \`${SERVER}/test\`，鎖定與解鎖的位址在後面加上 \`/lock\`；（2）\`main.tf\`，以 \`module "platform"\` 呼叫同一個模組：\`env\` 是 \`test\`、\`prefix\` 是 \`10.43\`、可用區和 prod 相同、\`type\` 是 \`micro-1\`、\`db_type\` 是 \`db-micro-1\`、沒有備用、備份 1 天、密碼用 \`var.db_password\`；（3）\`outputs.tf\`，和 prod 的一樣。先套用 test，再套用 prod。最後兩個環境並存，兩邊的計畫都沒有變更。`,
        checks: [
          { kind: 'tf-backend', dir: TEST, address: `${SERVER}/test`, locking: true },
          { kind: 'tf-module', dir: TEST, name: 'platform', source: '../modules/platform' },
          { kind: 'tf-resource', dir: TEST, address: 'module.platform.egret_network.main', attributes: { name: 'consign-test', cidr: '10.43.0.0/16' } },
          { kind: 'tf-resource', dir: TEST, address: 'module.platform.egret_database.main', attributes: { type: 'db-micro-1', multi_zone: false, encrypted: true, backup_days: 1 } },
          { kind: 'cloud-vm', name: 'test-app-a', status: 'running', type: 'micro-1' },
          { kind: 'tf-backend', dir: PROD, address: `${SERVER}/prod`, locking: true },
          { kind: 'cloud-vm', name: 'prod-app-a', status: 'running', type: 'std-2' },
          { kind: 'tf-plan', dir: TEST },
          { kind: 'tf-plan', dir: PROD },
        ],
        solution: [LOG_IN, 'cp ../prod/outputs.tf .', 'sed s/prod/test/ ../prod/backend.tf > backend.tf', 'cat backend.tf', heredoc('main.tf', call('test')), QUIET_INIT, `terraform plan | ${COUNT}`, APPLY, 'cd ../prod', QUIET_INIT, `terraform plan | ${COUNT}`, APPLY, 'egret vm list'],
        mistakes: [
          { commands: [LOG_IN, 'cp ../prod/outputs.tf ../prod/backend.tf .', heredoc('main.tf', call('test')), QUIET_INIT, APPLY, 'cd ../prod', QUIET_INIT, APPLY], why: '兩個資料夾指向同一份 state：套用 prod 的時候，剛建好的 test 被刪掉了' },
          { commands: [LOG_IN, 'cp ../prod/outputs.tf .', 'sed s/prod/test/ ../prod/backend.tf > backend.tf', "sed 's/\"prod\"/\"test\"/' ../prod/main.tf > main.tf", QUIET_INIT, APPLY, 'cd ../prod', QUIET_INIT, APPLY], why: '只改了 env：測試環境用了 prod 的位址範圍、機型與兩個可用區的資料庫' },
          { commands: [LOG_IN, 'cp ../prod/outputs.tf .', 'sed s/prod/test/ ../prod/backend.tf > backend.tf', heredoc('main.tf', call('test')), QUIET_INIT, APPLY], why: 'test 完成了，prod 還沒有套用' },
          { commands: ['cp ../prod/outputs.tf .', 'sed s/prod/test/ ../prod/backend.tf > backend.tf', heredoc('main.tf', call('test')), QUIET_INIT, APPLY], why: '忘了載入 ~/state.env：state 伺服器拒絕連線，什麼都沒有建立' },
        ],
        hints: [
          '先 `source ~/state.env`。`sed s/prod/test/ ../prod/backend.tf > backend.tf` 會把三個位址都換成 test，寫完用 `cat` 確認。',
          '`main.tf` 可以參考 `../prod/main.tf`：九個值裡，兩個可用區與密碼相同，其他六個都不同。',
          '兩邊第一次的計畫都應該是 `17 to add, 0 to change, 0 to destroy`。看到要刪除東西就停下來，檢查 `backend.tf`。',
        ],
        explanation: '兩個環境用同一個模組，所以有相同的六個子網路、相同的三條規則，加密也都打開；不同的只有寫在各自 `main.tf` 的值。分開的 `backend` 位址讓兩份 state 互不相干，在 test 做任何事都碰不到 prod。測試環境整個月不關是 6,544 元，在 R7 的預算以內。',
      },
      {
        id: 'cld15-ex-review', title: '第五關：修好凱的改動再套用', machine: 'cld15-review',
        statement: '讀 `~/consign/PULL_REQUEST.md`，用課文的檢查表審查凱對模組與 test 的改動，把不符合需求的地方修好，再在 `~/consign/test` 套用。完成後：R4 的三種連線恢復原狀；應用主機不在公開子網路；批次主機 `test-batch` 用自己的安全群組，沒有人連得到它，它也連不到資料庫；測試環境整個月的費用在 8,000 元以內；計畫沒有變更。批次主機要保留。這個資料夾已經初始化過。',
        checks: [
          { kind: 'cloud-reach', to: 'test-db', port: 5432, from: ['test-app-a', 'test-app-b'] },
          { kind: 'cloud-reach', to: 'test-app-a', port: 8080, from: ['test-lb'] },
          { kind: 'cloud-reach', to: 'test-app-b', port: 8080, from: ['test-lb'] },
          { kind: 'cloud-reach', to: 'test-lb', port: 443, from: 'anywhere' },
          { kind: 'cloud-reach', to: 'test-batch', port: 8080, from: [] },
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_vm.app_a', argument: 'subnet', uses: 'egret_subnet.app_a.id' },
          { kind: 'tf-config', dir: PLATFORM, address: 'egret_vm.app_b', argument: 'subnet', uses: 'egret_subnet.app_b.id' },
          { kind: 'tf-resource', dir: TEST, address: 'module.platform.egret_database.main', attributes: { type: 'db-micro-1', multi_zone: false } },
          { kind: 'cloud-vm', name: 'test-batch', status: 'running', type: 'micro-1' },
          { kind: 'tf-plan', dir: TEST },
        ],
        solution: [
          'cat ../PULL_REQUEST.md', LOG_IN, `cat ${RULES_FILE} ${BATCH_FILE}`, `grep subnet ${SERVICE_FILE}`,
          within(RULES_FILE, 'app_http', 's|cidr .*|source_group   = egret_security_group.lb.id|'), within(RULES_FILE, 'db_postgres', 's|cidr .*|source_group   = egret_security_group.app.id|'),
          within(SERVICE_FILE, 'app_a', 's/subnet.public_a/subnet.app_a/'), within(SERVICE_FILE, 'app_b', 's/subnet.public_b/subnet.app_b/'),
          `sed -i 's/security_group.app/security_group.batch/' ${BATCH_FILE}`, "sed -i 's/db-std-2/db-micro-1/' main.tf", `terraform plan | ${COUNT}`, APPLY, 'egret sg list', 'egret billing',
        ],
        mistakes: [
          { commands: [LOG_IN, APPLY], why: '摘要沒有刪除就直接套用：資料庫對任何主機開放' },
          { commands: [LOG_IN, within(RULES_FILE, 'app_http', 's|cidr .*|source_group   = egret_security_group.lb.id|'), within(RULES_FILE, 'db_postgres', 's|cidr .*|source_group   = egret_security_group.app.id|'), within(SERVICE_FILE, 'app_a', 's/subnet.public_a/subnet.app_a/'), within(SERVICE_FILE, 'app_b', 's/subnet.public_b/subnet.app_b/'), "sed -i 's/db-std-2/db-micro-1/' main.tf", APPLY], why: '規則看起來都對，但是批次主機還掛著 sg-app，所以連得到資料庫' },
          { commands: [LOG_IN, within(RULES_FILE, 'app_http', 's|cidr .*|source_group   = egret_security_group.lb.id|'), within(RULES_FILE, 'db_postgres', 's|cidr .*|source_group   = egret_security_group.app.id|'), `sed -i 's/security_group.app/security_group.batch/' ${BATCH_FILE}`, "sed -i 's/db-std-2/db-micro-1/' main.tf", APPLY], why: '應用主機還在公開子網路：現在靠規則擋著，以後一條寫錯的規則就會直接對外' },
          { commands: [LOG_IN, within(RULES_FILE, 'app_http', 's|cidr .*|source_group   = egret_security_group.lb.id|'), within(RULES_FILE, 'db_postgres', 's|cidr .*|source_group   = egret_security_group.app.id|'), within(SERVICE_FILE, 'app_a', 's/subnet.public_a/subnet.app_a/'), within(SERVICE_FILE, 'app_b', 's/subnet.public_b/subnet.app_b/'), `sed -i 's/security_group.app/security_group.batch/' ${BATCH_FILE}`, APPLY], why: '安全的部分都修好了，資料庫仍是 db-std-2：整個月要 15,656 元' },
        ],
        hints: [
          '五個地方要改：`rules.tf` 的兩條規則、`service.tf` 的兩個 `subnet`、`batch.tf` 的 `security_groups`，以及 `test/main.tf` 的 `db_type`（兩台主機的子網路算一個地方）。',
          '`batch.tf` 已經建立了 `sg-batch`，主機卻沒有用它。把 `egret_security_group.app.id` 換成 `egret_security_group.batch.id`。',
          '套用後用 `egret sg list` 看 `ATTACHED TO`：`test-batch` 應該只在 `sg-batch` 那一列。再用 `egret billing` 看 `TOTAL`。',
        ],
        explanation: '計畫的摘要從頭到尾都是 `19 to add, 0 to destroy`，修改前後一模一樣，所以只看數量看不出任何問題。最不明顯的是批次主機：規則沒有寫錯，是它掛了不該掛的群組，而那個群組連得到資料庫。費用從 15,656 元降到 7,626 元，差別就在資料庫的機型。這些檢查可以寫成自動化的規則，在 CI 裡每次都執行。',
      },
      {
        id: 'cld15-ex-drill', title: '第六關（上）：重建，並說出少了什麼', machine: 'cld15-drill',
        statement: '帳號裡的資源全部被刪除了，設定檔與 state 都還在。（1）在 `~/consign/prod` 用 Terraform 把正式環境建回來，state 仍然放在伺服器上，計畫沒有變更；（2）用 `egret db list` 看資料庫是什麼時候建立的，判斷原本的會員與訂單資料在不在裡面，在 `~/consign/drill.txt` 寫一行：在的話寫 `data=yes`，不在的話寫 `data=no`。現在的時間可以用 `date` 查看。',
        checks: [
          { kind: 'tf-resource', dir: PROD, address: 'module.platform.egret_database.main', attributes: { type: 'db-std-2', multi_zone: true, encrypted: true, backup_days: 14 } },
          { kind: 'cloud-vm', name: 'prod-app-a', status: 'running', type: 'std-2' },
          { kind: 'cloud-vm', name: 'prod-app-b', status: 'running', type: 'std-2' },
          { kind: 'cloud-reach', to: 'prod-db', port: 5432, from: ['prod-app-a', 'prod-app-b'] },
          { kind: 'tf-backend', dir: PROD, address: `${SERVER}/prod`, locking: true },
          { kind: 'tf-plan', dir: PROD },
          { kind: 'content', path: `${ROOT}/drill.txt`, content: 'data=no\n' },
        ],
        solution: [LOG_IN, `terraform plan | ${COUNT}`, APPLY, `terraform plan | ${COUNT}`, 'egret db list', 'date', 'echo data=no > ../drill.txt'],
        mistakes: [
          { commands: [LOG_IN, APPLY, 'echo data=yes > ../drill.txt'], why: '計畫沒有變更，就以為資料也回來了：資料庫是剛剛才建立的' },
          { commands: [LOG_IN, 'terraform state list > ../resources.txt', 'echo data=no > ../drill.txt'], why: 'state 裡有 17 個資源，不代表帳號裡有：還沒有套用' },
          { commands: [APPLY, 'echo data=no > ../drill.txt'], why: '忘了載入 ~/state.env：state 伺服器拒絕連線，什麼都沒有重建' },
          { commands: [LOG_IN, 'rm backend.tf', 'echo no | terraform init -migrate-state > /dev/null', APPLY, 'echo data=no > ../drill.txt'], why: '拿掉 backend，從空的 state 重建：資源有了，紀錄卻只在這台筆電上，其他人與 CI 都看不到' },
        ],
        hints: [
          '先 `source ~/state.env`，看計畫的摘要：要新增幾個、刪除幾個？確認之後套用。',
          '`egret db list` 的 `CREATED` 是資料庫建立的時間，和 `date` 比較。',
          '剛建立的資料庫裡有沒有幾個月來的訂單？把結論用 `echo data=… > ../drill.txt` 寫下來。',
        ],
        explanation: '17 個資源用一個指令就建回來了，計畫也沒有變更；但是 `CREATED` 是剛才的時間，這是一個空的資料庫。Terraform 管理的是資料庫這個資源，不是裡面的資料。下一步是從另一個區域的快照與日誌還原，那才是恢復時間裡最長的一段，也是接下來要選方案的原因。',
      },
    ],
  },
};
