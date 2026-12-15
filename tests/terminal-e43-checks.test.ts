import { describe, expect, it } from 'vitest';
import { describeServerCheck, serverCheckProblems, type ServerCheck, type ServerLevels } from '@/lib/terminal/server-lesson';
import { terraformCheckFailure, type TerraformCheck } from '@/lib/terminal/terraform-checks';
import { APPLY, DEV, FILES, INFRA, INIT, MODULE, put, ROOT, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43a (docs/curriculum/CLD0_E43_STATE.md §6): the Terraform checks with the addresses of a module's
 * resources, and tf-module.
 */
const dir = `${INFRA}/dev`, up = tfs(FILES, INIT, APPLY).state;
const levels = { terraform: true, tfState: true } as ServerLevels, below = { terraform: true } as ServerLevels;
const problem = (c: TerraformCheck, lv = levels) => serverCheckProblems(c as ServerCheck, lv, () => true);
const says = (c: TerraformCheck) => describeServerCheck(c as ServerCheck);

describe('what an author may write', () => {
  it('takes addresses in a module from the tf-state profile on', () => {
    const c: TerraformCheck = { kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { type: 'std-2' } };
    expect(problem(c)).toBeNull();
    expect(problem(c, below)).toBe('a tf-resource check needs the address of a resource, like egret_vm.web');
    expect(problem({ kind: 'tf-plan', dir, add: 1, planned: { address: 'module.web.egret_vm.main', attributes: { name: 'dev-web' } } })).toBeNull();
    expect(problem({ kind: 'tf-resource', dir, address: 'module.web' })).toBe('a tf-resource check needs the address of a resource, like egret_vm.web');
    expect(problem({ kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { colour: 'red' } })).toContain('attributes are attributes of egret_vm');
  });
  it('tf-config: a module block\'s argument, and an output of a module as what it uses', () => {
    expect(problem({ kind: 'tf-config', dir, address: 'module.web', argument: 'env', uses: 'var.env' })).toBeNull();
    expect(problem({ kind: 'tf-config', dir, address: 'output.ip', argument: 'value', uses: 'module.web.site_ip' })).toBeNull();
    expect(problem({ kind: 'tf-config', dir, address: 'module.web.egret_vm.main', argument: 'type', uses: 'var.type' })).toBeNull();
    expect(problem({ kind: 'tf-config', dir, address: 'module.web', argument: 'source', uses: 'var.env' })).toBe('a tf-config check needs the name of one of the module\'s variables');
    expect(problem({ kind: 'tf-config', dir, address: 'module.web', argument: 'env', uses: 'var.env' }, below)).toContain('needs the address of a resource or an output');
  });
  it('tf-module needs a name and a local source', () => {
    expect(problem({ kind: 'tf-module', dir, name: 'web', source: '../modules/web' })).toBeNull();
    expect(problem({ kind: 'tf-module', dir, name: 'web', source: '../modules/web' }, below)).toBe('a tf-module check needs a tf-state machine (engine stage E43)');
    expect(problem({ kind: 'tf-module', dir, name: 'a b', source: '../modules/web' })).toBe('a tf-module check needs the name of a module block');
    expect(problem({ kind: 'tf-module', dir, name: 'web', source: 'shirasagi/web/egret' })).toBe('a tf-module check\'s source is a local path that starts with ./ or ../');
  });
  it('says what it looks for', () => {
    expect(says({ kind: 'tf-module', dir, name: 'web', source: '../modules/web' })).toBe(`${dir} 應該用 module "web" 呼叫 ../modules/web，而且已經執行過 terraform init`);
    expect(says({ kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { type: 'std-2' } })).toBe(`${dir} 的 state 應該有 module.web.egret_vm.main（type 是 "std-2"）`);
  });
});

describe('what a check finds', () => {
  const fails = (c: TerraformCheck, s = up) => terraformCheckFailure(c, s);
  it('resources and plans of a module', () => {
    expect(fails({ kind: 'tf-plan', dir })).toBeNull();
    expect(fails({ kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { name: 'dev-web', tags: { env: 'dev' } } })).toBeNull();
    expect(fails({ kind: 'tf-resource', dir, address: 'egret_vm.web' })).toBe('state 裡沒有它');
    const bigger = put(up, 'dev/main.tf', DEV['dev/main.tf'].replace('std-2', 'std-4'));
    expect(fails({ kind: 'tf-plan', dir }, bigger)).toBe('terraform plan 還有變更：module.web.egret_vm.main 要修改');
    expect(fails({ kind: 'tf-plan', dir, change: 1, planned: { address: 'module.web.egret_vm.main', attributes: { type: 'std-4' } } }, bigger)).toBeNull();
  });
  it('references through a module', () => {
    const uses = (address: string, argument: string, of: string, s = up) => fails({ kind: 'tf-config', dir, address, argument, uses: of }, s);
    expect(uses('module.web', 'key', 'egret_keypair.me.name')).toBeNull();
    expect(uses('module.web', 'env', 'var.env')).toBe('它的 env 沒有用到 var.env');
    expect(uses('module.web', 'size', 'var.env')).toBe('它沒有寫 size');
    expect(uses('output.ip', 'value', 'module.web.site_ip')).toBeNull();
    expect(uses('module.web.egret_vm.main', 'type', 'var.type')).toBeNull();
    expect(uses('module.web.egret_vm.main', 'image', 'var.image')).toBe('它的 image 沒有用到 var.image');
    expect(uses('module.db.egret_vm.main', 'type', 'var.type')).toBe('設定裡沒有 module.db.egret_vm.main');
    const inLocal = put(up, 'dev/main.tf', `${DEV['dev/main.tf'].replace('"std-2"', 'local.size')}\nlocals {\n  size = var.size\n}\n\nvariable "size" {\n  default = "std-2"\n}\n`);
    expect(uses('module.web', 'type', 'var.size', inLocal)).toBeNull();
  });
  it('a module that is called and installed', () => {
    const c: TerraformCheck = { kind: 'tf-module', dir, name: 'web', source: '../modules/web' };
    expect(fails(c)).toBeNull();
    expect(fails(c, tfs(FILES, 'true').state)).toBe('還沒有安裝模組（沒有執行過 terraform init）');
    expect(fails(c, put(up, 'dev/main.tf', ROOT))).toBe('設定裡沒有 module "web"');
    expect(fails(c, tfs(up, 'mv ../modules ../parts').state)).toBe('讀不到模組的資料夾');
    expect(fails({ ...c, source: '../modules/db' })).toBe('它的 source 是 ../modules/web');
    expect(fails({ ...c, source: '../modules/./web' })).toBeNull();
    expect(fails(c, put(up, 'modules/web/main.tf', 'resource {'))).toContain('設定檔有錯誤：');
  });
  it('a file of a module with a mistake is named', () => {
    expect(fails({ kind: 'tf-plan', dir }, put(up, 'modules/web/outputs.tf', 'output "site_ip" {\n  value = egret_vm.web.public_ip\n}\n'))).toBe('terraform plan 失敗：Reference to undeclared resource（../modules/web/outputs.tf 第 2 行）');
  });
  it('the exercise of a refactoring: from resources in the folder to a module, without building anything again', () => {
    const flat = { ...MODULE, 'dev/main.tf': `${ROOT}\nresource "egret_vm" "web" {\n  name      = "dev-web"\n  image     = "ubuntu-24.04"\n  type      = "std-2"\n  user_data = file("../modules/web/init-web.sh")\n  tags = {\n    env = "dev"\n  }\n}\n\nresource "egret_static_ip" "web" {\n  vm = egret_vm.web.id\n}\n` };
    const before = tfs(flat, INIT, APPLY).state, changed = put(put(before, 'dev/main.tf', `${ROOT}\nmodule "web" {\n  source = "../modules/web"\n  env    = "dev"\n}\n`), 'modules/web/variables.tf', MODULE['modules/web/variables.tf'].replace('variable "key" {\n  type = string\n', 'variable "key" {\n  type    = string\n  default = null\n'));
    const checks: TerraformCheck[] = [{ kind: 'tf-module', dir, name: 'web', source: '../modules/web' }, { kind: 'tf-plan', dir }, { kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { id: 'vm-0001' } }, { kind: 'tf-resource', dir, address: 'egret_vm.web', absent: true }];
    const lazy = tfs(changed, INIT, APPLY).state, careful = tfs(changed, INIT, 'terraform state mv egret_vm.web module.web.egret_vm.main', 'terraform state mv egret_static_ip.web module.web.egret_static_ip.main', APPLY).state;
    expect(checks.map(c => fails(c, careful))).toEqual([null, null, null, null]);
    expect(checks.map(c => fails(c, lazy))).toEqual([null, null, '它的 id 是 "vm-0002"', null]);
  });
});
