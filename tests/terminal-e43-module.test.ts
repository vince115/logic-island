import { describe, expect, it, vi } from 'vitest';
import { terminalContentProblems, type TerminalMachine } from '@/lib/terminal/lesson';
import { PROFILES, TERRAFORM_PROFILE, TF_STATE_PROFILE } from '@/lib/terminal/shell';
import { tf, tfLab, unbox } from './support/terraform-fixture';
import { APPLY, DEV, FILES, idsOf, INIT, KEYPAIR, MODULE, put, REQUIRED, ROOT, stateLab, stateOf, summary, textOf, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43a (docs/curriculum/CLD0_E43_STATE.md §3, §5, §7): the tf-state profile and its boundary, and local
 * modules — installing them, their variables, outputs and files, plans whose order goes through them, and what is wrong
 * with a module block. Texts: hashicorp/terraform v1.17.3.
 */
const problems = (m: TerminalMachine) => terminalContentProblems({ machines: [m], examples: [], exercises: [] });
const up = tfs(FILES, INIT, APPLY).state;
const main = (text: string) => ({ ...FILES, 'dev/main.tf': text });
const web = (args: string, more = '') => main(`${ROOT}\nmodule "web" {\n  source = "../modules/web"\n${args}}\n${more}`);
const validate = (files: Record<string, string>) => { const s = tfs(files, INIT, 'terraform validate'); return { ...s.last, box: unbox(s.last.err) }; };

describe('the tf-state profile and its boundary', () => {
  it('has the commands of the terraform profile and one more feature', () => {
    expect(TF_STATE_PROFILE).toEqual({ id: 'tf-state', commands: TERRAFORM_PROFILE.commands, features: [...TERRAFORM_PROFILE.features!, 'tf-state'] });
    expect(PROFILES['tf-state']).toBe(TF_STATE_PROFILE);
    expect(problems(stateLab())).toEqual([]);
  });
  it('is not simulated below the profile: module, sensitive, state and import are named, never skipped', () => {
    const s = tf({ 'main.tf': `${ROOT}\nmodule "web" {\n  source = "./web"\n}\n` }, INIT, 'terraform state list', 'terraform import egret_vm.web vm-0001');
    expect(unbox(s.log[0].err)[0]).toBe('Error: 模擬環境不支援 module');
    expect(s.log[1].err).toEqual(['terraform：模擬環境不支援 terraform state（支援：init、fmt、validate、plan、apply、destroy、output、show、version）']);
    expect(s.log[2].err).toEqual(['terraform：模擬環境不支援 terraform import（支援：init、fmt、validate、plan、apply、destroy、output、show、version）']);
    expect(unbox(tf({ 'main.tf': `${ROOT}\nvariable "p" {\n  sensitive = true\n}\n` }, INIT).last.err)[0]).toBe('Error: 模擬環境不支援 sensitive');
    expect(unbox(tf({ 'main.tf': `${ROOT}\noutput "x" {\n  value = module.web.ip\n}\n` }, INIT, 'terraform validate').last.err)[0]).toBe('Error: 模擬環境不支援 module 的參照');
  });
  it('prints the same as the terraform profile for a folder without modules', () => {
    const commands = [INIT, 'terraform plan', APPLY, 'terraform show', 'terraform output', 'terraform plan -out=p.tfplan', 'cat p.tfplan', 'terraform destroy -auto-approve', 'cat terraform.tfstate.backup'];
    expect(tfs({ ...tfLab(), profile: 'tf-state' }, ...commands).log).toEqual(tf(tfLab(), ...commands).log);
  });
  it('has its own help and manual page; the terraform profile keeps the old ones', () => {
    const s = tfs(FILES, 'terraform -help', 'terraform import -help', 'terraform state mv -help', 'man terraform'), old = tf(tfLab(), 'terraform -help', 'man terraform');
    expect(s.log[0].out).toContain('  state       查看與修改 state：list、mv、rm、pull');
    expect(s.log[0].out).toContain('  import      把已經存在的資源接進 state');
    expect(s.log[1].out[0]).toBe('用法：terraform import [-var 名稱=值] [-var-file=檔案] 位址 ID');
    expect(s.log[2].out[0]).toBe('用法：terraform state mv [-dry-run] 來源 目的');
    expect(s.log[3].out.join('\n')).toContain('terraform state');
    expect(old.log.flatMap(l => l.out).join('\n')).not.toMatch(/terraform state|import {2}/);
  });
  it('loads whichever of its files a page asks for first', async () => {
    const files = import.meta.glob('../src/lib/terminal/{hcl-*,tf-*,terraform*,shell,lesson}.ts');
    for (const [name, load] of Object.entries(files)) {
      vi.resetModules();
      await expect(load().then(() => 'loaded', (e: unknown) => String(e)), name).resolves.toBe('loaded');
    }
  });
});

describe('installing modules', () => {
  it('init installs the module between the backend and the provider, and keeps a manifest', () => {
    const s = tfs(FILES, INIT, 'cat .terraform/modules/modules.json', INIT);
    expect(s.log[0].out.slice(0, 5)).toEqual(['Initializing the backend...', 'Initializing modules...', '- web in ../modules/web', 'Initializing provider plugins...', '- Finding registry.example/shirasagi/egret versions matching "~> 1.4.0"...']);
    expect(s.log[0]).toMatchObject({ status: 0, err: [] });
    expect(s.log[1].out).toEqual(['{"Modules":[{"Key":"","Source":"","Dir":"."},{"Key":"web","Source":"../modules/web","Dir":"../modules/web"}]}']);
    expect(s.log[2].out.slice(0, 3)).toEqual(['Initializing the backend...', 'Initializing modules...', 'Initializing provider plugins...']);
  });
  it('a module added after init has to be installed first; another source too', () => {
    const before = tfs({ ...FILES, 'dev/main.tf': `${ROOT}\n${KEYPAIR}`, 'dev/outputs.tf': '' }, INIT).state;
    const s = tfs(put(before, 'dev/main.tf', DEV['dev/main.tf']), 'terraform plan', 'terraform validate', INIT, 'terraform validate');
    expect(unbox(s.log[0].err)).toEqual(['Error: Module not installed', '', '  on main.tf line 19:', '  19: module "web" {', '', 'This module is not yet installed. Run "terraform init" to install all', 'modules required by this configuration.']);
    expect(s.log.map(l => l.status)).toEqual([1, 1, 0, 0]);
    const moved = tfs(put(up, 'dev/main.tf', DEV['dev/main.tf'].replace('../modules/web', './web')), 'mkdir web', 'touch web/main.tf').state;
    expect(unbox(tfs(moved, 'terraform plan').last.err)).toEqual(['Error: Module source has changed', '', '  on main.tf line 20, in module "web":', '  20:   source = "./web"', '', 'The source address was changed since this module was installed. Run', '"terraform init" to install all modules required by this configuration.']);
    expect(tfs(moved, INIT).last.out).toContain('- web in web');
  });
  it('a folder that is not there: both errors, as Terraform prints them', () => {
    const s = tfs(main(DEV['dev/main.tf'].replace('../modules/web', '../modules/wbe')), INIT);
    expect(s.last.status).toBe(1);
    expect(unbox(s.last.err)).toEqual(['Error: Unreadable module directory', '', 'Unable to evaluate directory symlink: lstat ../modules/wbe: no such file or', 'directory',
      'Error: Unreadable module directory', '', 'The directory  could not be read for module "web" at main.tf:19.']);
  });
  it('an installed module whose folder has gone is named where it is called', () => {
    expect(unbox(tfs(FILES, INIT, 'mv ../modules ../parts', 'terraform plan').last.err)).toEqual(['Error: Module not installed', '', '  on main.tf line 19:', '  19: module "web" {', '',
      'This module\'s local cache directory ../modules/web could not be read. Run', '"terraform init" to install all modules required by this configuration.']);
  });
  it('reads a changed module without another init', () => {
    const s = tfs(put(up, 'modules/web/main.tf', MODULE['modules/web/main.tf'].replace('env = var.env\n  }', 'env  = var.env\n    team = "web"\n  }')), 'terraform plan');
    expect(summary(s.last.out)).toBe('Plan: 0 to add, 1 to change, 0 to destroy.');
    expect(s.last.out).toContain('          + "team" = "web"');
  });
  it('every module that uses the provider has to say where it comes from', () => {
    const s = tfs({ ...FILES, 'modules/web/main.tf': MODULE['modules/web/main.tf'].replace(REQUIRED, '') }, INIT);
    expect(s.last.status).toBe(1);
    expect(unbox(s.last.err).join('\n')).toContain('模組 module.web（../modules/web）沒有 required_providers');
  });
  it('joins the version constraints of the modules: each once, by version', () => {
    const s = tfs({ ...FILES, 'modules/web/main.tf': MODULE['modules/web/main.tf'].replace('egret"\n    }', 'egret"\n      version = ">= 1.3.0"\n    }') }, INIT, 'cat .terraform.lock.hcl');
    expect(s.log[0].out).toContain('- Finding registry.example/shirasagi/egret versions matching ">= 1.3.0, ~> 1.4.0"...');
    expect(s.log[1].out).toContain('  constraints = ">= 1.3.0, ~> 1.4.0"');
    const no = tfs({ ...FILES, 'modules/web/main.tf': MODULE['modules/web/main.tf'].replace('egret"\n    }', 'egret"\n      version = ">= 2.0.0"\n    }') }, INIT);
    expect(unbox(no.last.err).join(' ')).toContain('no available releases match the given constraints ~> 1.4.0, >= 2.0.0');
  });
});

describe('plans and applies with a module', () => {
  it('shows the module in the address, not in the block, and reads its own files', () => {
    const { out, err, status } = tfs(FILES, INIT, 'terraform plan').last, at = out.indexOf('  # module.web.egret_vm.main will be created');
    expect({ err, status }).toEqual({ err: [], status: 0 });
    expect(out.slice(at, at + 2)).toEqual(['  # module.web.egret_vm.main will be created', '  + resource "egret_vm" "main" {']);
    expect(out).toContain('      + name       = "dev-web"');
    expect(out).toContain('            apt install -y nginx');
    expect(summary(out)).toBe('Plan: 3 to add, 0 to change, 0 to destroy.');
    expect(out.filter(l => l.startsWith('  # '))).toEqual(['  # egret_keypair.me will be created', '  # module.web.egret_static_ip.main will be created', '  # module.web.egret_vm.main will be created']);
  });
  it('goes by the references through the variables and outputs of the module', () => {
    const s = tfs(FILES, INIT, APPLY, 'curl -s http://198.51.100.20', 'terraform destroy -auto-approve');
    expect(s.log[1].out.slice(s.log[1].out.indexOf('Plan: 3 to add, 0 to change, 0 to destroy.') + 4)).toEqual([
      'egret_keypair.me: Creating...', 'egret_keypair.me: Creation complete after 0s [id=mei-laptop]',
      'module.web.egret_vm.main: Creating...', 'module.web.egret_vm.main: Creation complete after 0s [id=vm-0001]',
      'module.web.egret_static_ip.main: Creating...', 'module.web.egret_static_ip.main: Creation complete after 0s [id=198.51.100.20]', '',
      'Apply complete! Resources: 3 added, 0 changed, 0 destroyed.', '', 'Outputs:', '', 'ip = "198.51.100.20"',
    ]);
    expect(s.log[2].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[3].out.filter(l => l.includes('Destroying...')).map(l => l.split(':')[0])).toEqual(['module.web.egret_static_ip.main', 'module.web.egret_vm.main', 'egret_keypair.me']);
    expect(s.state.cloud!.keys).toEqual([]);
  });
  it('depends_on: a module waits for a resource, and a resource for everything in a module', () => {
    const vm = (name: string, more = '') => `\nresource "egret_vm" "${name}" {\n  name  = "${name.replace('_', '-')}"\n  image = "ubuntu-24.04"\n  type  = "std-2"\n${more}}\n`;
    const main = `${DEV['dev/main.tf'].replace('egret_keypair.me.name\n}', 'egret_keypair.me.name\n  depends_on = [egret_vm.z_first]\n}')}${vm('z_first')}${vm('a_last', '  depends_on = [module.web]\n')}`;
    const s = tfs({ ...FILES, 'dev/main.tf': main }, INIT, APPLY);
    expect(s.last.err).toEqual([]);
    expect(s.last.out.filter(l => l.includes(': Creating...')).map(l => l.split(':')[0])).toEqual(['egret_keypair.me', 'egret_vm.z_first', 'module.web.egret_vm.main', 'module.web.egret_static_ip.main', 'egret_vm.a_last']);
    expect(stateOf(s.state).resources.find((r: { name: string }) => r.name === 'a_last').instances[0].dependencies).toEqual(['egret_keypair.me', 'egret_vm.z_first', 'module.web.egret_static_ip.main', 'module.web.egret_vm.main']);
  });
  it('writes the module and the whole addresses of what a resource depends on into the state', () => {
    const { resources, outputs } = stateOf(up);
    expect(resources.map((r: { module?: string; type: string }) => [r.module, r.type])).toEqual([[undefined, 'egret_keypair'], ['module.web', 'egret_static_ip'], ['module.web', 'egret_vm']]);
    expect(Object.keys(resources[1])).toEqual(['module', 'mode', 'type', 'name', 'provider', 'instances']);
    expect(resources[1].instances[0].dependencies).toEqual(['egret_keypair.me', 'module.web.egret_vm.main']);
    expect(resources[2].instances[0].dependencies).toEqual(['egret_keypair.me']);
    expect(outputs).toEqual({ ip: { value: '198.51.100.20', type: 'string' } });
  });
  it('is idempotent, and terraform show separates the module', () => {
    const s = tfs(up, 'terraform plan', 'terraform show');
    expect(s.log[0].out.slice(0, 5)).toEqual(['egret_keypair.me: Refreshing state... [id=mei-laptop]', 'module.web.egret_static_ip.main: Refreshing state... [id=198.51.100.20]', 'module.web.egret_vm.main: Refreshing state... [id=vm-0001]', '', 'No changes. Your infrastructure matches the configuration.']);
    const at = s.log[1].out.indexOf('# module.web.egret_static_ip.main:');
    expect(s.log[1].out.slice(at - 3, at + 2)).toEqual(['}', '', '', '# module.web.egret_static_ip.main:', 'resource "egret_static_ip" "main" {']);
  });
  it('two folders use one module with their own values and their own state', () => {
    const s = tfs(up, 'cd ../prod', INIT, APPLY, 'terraform state list', 'terraform output -raw ip', 'cd ../dev', 'terraform state list');
    expect(s.log[2].status).toBe(0);
    expect(s.state.cloud!.vms.map(v => `${v.name} ${v.type}`)).toEqual(['dev-web std-2', 'prod-web std-4']);
    expect(s.log[3].out).toEqual(['module.web.egret_static_ip.main', 'module.web.egret_vm.main']);
    expect(s.log[6].out).toEqual(['egret_keypair.me', 'module.web.egret_static_ip.main', 'module.web.egret_vm.main']);
    const changed = put(s.state, 'modules/web/variables.tf', MODULE['modules/web/variables.tf']), both = tfs(put(changed, 'modules/web/main.tf', MODULE['modules/web/main.tf'].replace('env = var.env\n', 'env = upper(var.env)\n')), 'terraform plan', 'cd ../prod', 'terraform plan');
    expect([both.log[0], both.log[2]].map(l => summary(l.out))).toEqual(['Plan: 0 to add, 1 to change, 0 to destroy.', 'Plan: 0 to add, 1 to change, 0 to destroy.']);
  });
  it('says why something goes: the module is no longer called, or the resource is not in it', () => {
    const none = tfs(put(put(up, 'dev/main.tf', `${ROOT}\n${KEYPAIR}`), 'dev/outputs.tf', ''), 'terraform plan').last.out;
    expect(none.slice(none.indexOf('  # module.web.egret_vm.main will be destroyed')).slice(0, 2)).toEqual(['  # module.web.egret_vm.main will be destroyed', '  # (because module.web is not in configuration)']);
    const less = tfs(put(put(up, 'modules/web/main.tf', MODULE['modules/web/main.tf'].split('\nresource "egret_static_ip"')[0]), 'modules/web/outputs.tf', 'output "site_ip" {\n  value = egret_vm.main.public_ip\n}\n'), 'terraform plan').last.out;
    expect(less).toContain('  # (because egret_static_ip.main is not in configuration)');
  });
  it('applies a saved plan with the module as it was', () => {
    const planned = tfs(FILES, INIT, 'terraform plan -out=p.tfplan').state;
    const s = tfs(put(planned, 'modules/web/main.tf', 'broken {'), 'terraform apply p.tfplan');
    expect(s.last).toMatchObject({ status: 0, err: [] });
    expect(idsOf(s.state)).toEqual({ 'egret_keypair.me': 'mei-laptop', 'module.web.egret_static_ip.main': '198.51.100.20', 'module.web.egret_vm.main': 'vm-0001' });
  });
  it('names the resource and the module\'s file when the provider refuses', () => {
    const s = tfs(web('  env = "dev"\n  key = "nobody"\n'), INIT, APPLY), box = unbox(s.last.err);
    expect(s.last.status).toBe(1);
    expect(box.slice(1, 5)).toEqual(['', '  with module.web.egret_vm.main,', '  on ../modules/web/main.tf line 9, in resource "egret_vm" "main":', '   9: resource "egret_vm" "main" {']);
  });
});

describe('what is wrong with a module block', () => {
  it('needs the arguments of the variables without a default, and takes no others', () => {
    expect(validate(web('  env = "dev"\n')).box).toEqual(['Error: Missing required argument', '', '  on main.tf line 14, in module "web":', '  14: module "web" {', '', 'The argument "key" is required, but no definition was found.']);
    expect(validate(web('  env  = "dev"\n  key  = "k"\n  size = 2\n')).box).toEqual(['Error: Unsupported argument', '', '  on main.tf line 18, in module "web":', '  18:   size = 2', '', 'An argument named "size" is not expected here.']);
    expect(validate(web('  env = "dev"\n  key = ["k"]\n')).box).toEqual(['Error: Invalid value for input variable', '', '  on main.tf line 17, in module "web":', '  17:   key = ["k"]', '', 'The given value is not suitable for module.web.var.key declared at', '../modules/web/variables.tf:10,1-15: string required.']);
  });
  it('outside, only the outputs can be used', () => {
    const args = '  env = "dev"\n  key = "k"\n', out = (value: string) => validate({ ...web(args), 'dev/outputs.tf': `output "x" {\n  value = ${value}\n}\n` }).box;
    expect(out('module.web.egret_vm.main.id')).toEqual(['Error: Unsupported attribute', '', '  on outputs.tf line 2, in output "x":', '   2:   value = module.web.egret_vm.main.id', '', 'This object does not have an attribute named "egret_vm".']);
    expect(out('module.wbe.site_ip').slice(0, 1).concat(out('module.wbe.site_ip').at(-1)!)).toEqual(['Error: Reference to undeclared module', 'No module call named "wbe" is declared in the root module.']);
    expect(out('egret_vm.main.id').slice(-2).join(' ')).toBe('A managed resource "egret_vm" "main" has not been declared in the root module.');
  });
  it('checks the module with its own names', () => {
    const inner = validate({ ...FILES, 'modules/web/outputs.tf': 'output "site_ip" {\n  value = egret_vm.web.public_ip\n}\n' });
    expect(inner.box).toEqual(['Error: Reference to undeclared resource', '', '  on ../modules/web/outputs.tf line 2, in output "site_ip":', '   2:   value = egret_vm.web.public_ip', '', 'A managed resource "egret_vm" "web" has not been declared in module.web.']);
    const rule = MODULE['modules/web/variables.tf'].replace('default = "std-2"\n', 'default = "std-2"\n\n  validation {\n    condition     = var.type != "std-4"\n    error_message = "太大了。"\n  }\n');
    const s = tfs({ ...FILES, 'modules/web/variables.tf': rule, 'dev/main.tf': DEV['dev/main.tf'].replace('std-2', 'std-4') }, INIT, 'terraform plan');
    expect(unbox(s.last.err).slice(0, 7)).toEqual(['Error: Invalid value for variable', '', '  on main.tf line 22, in module "web":', '  22:   type   = "std-4"', '    ├────────────────', '    │ var.type is "std-4"', '']);
  });
  it('finds a cycle that goes through a module', () => {
    const s = validate({ ...FILES, 'dev/main.tf': DEV['dev/main.tf'].replace('"dev"', 'module.web.site_ip') });
    expect(s.status).toBe(1);
    expect(s.box[0]).toMatch(/^Error: Cycle: .*module\.web/);
  });
  it('names what the simulation does not have, with the line', () => {
    const first = (files: Record<string, string>) => unbox(tfs(files, INIT).last.err).filter(l => /^Error|^ {2}on/.test(l)).slice(0, 2);
    expect(first(main(DEV['dev/main.tf'].replace('../modules/web', 'shirasagi/web/egret')))).toEqual(['Error: 模擬環境不支援 shirasagi/web/egret 這個來源（只有 ./ 或 ../ 開頭的本機路徑）', '  on main.tf line 20, in module "web":']);
    for (const arg of ['count', 'for_each', 'version', 'providers']) expect(first(web(`  ${arg} = 1\n`))[0]).toBe(`Error: 模擬環境不支援 ${arg}`);
    expect(first({ ...FILES, 'modules/web/more.tf': 'module "db" {\n  source = "../db"\n}\n' })).toEqual(['Error: 模擬環境不支援模組裡的 module 區塊（只有一層模組）', '  on ../modules/web/more.tf line 1:']);
    expect(first({ ...FILES, 'modules/web/more.tf': 'provider "egret" {\n  region = "egret-north-1"\n}\n' })[0]).toBe('Error: 模擬環境不支援模組裡的 provider 區塊');
    expect(first(main('module "web" {\n}\n'))[0]).toBe('Error: Missing required argument');
    expect(first(main(`${DEV['dev/main.tf']}\nmodule "web" {\n  source = "../modules/web"\n}\n`))[0]).toBe('Error: Duplicate module call');
  });
  it('plays back the same, byte for byte', () => {
    const run = () => tfs(FILES, INIT, 'terraform plan', APPLY, 'terraform show', 'cat terraform.tfstate');
    expect(run().log).toEqual(run().log);
    expect(textOf(run().state, 'dev/terraform.tfstate')).toBe(textOf(up, 'dev/terraform.tfstate'));
  });
});
