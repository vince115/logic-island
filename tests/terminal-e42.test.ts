import { describe, expect, it, vi } from 'vitest';
import { terminalContentProblems, type TerminalMachine } from '@/lib/terminal/lesson';
import { ALL_COMMANDS, CLOUD_PROFILE, E42_COMMANDS, PROFILES, TERRAFORM_PROFILE } from '@/lib/terminal/shell';
import { session } from './support/cloud-fixture';
import { APPLY, edit, FILES, KEYPAIR, PROVIDER, tf, tfLab, unbox, VARIABLES, VM } from './support/terraform-fixture';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2, §3, §7): the terraform profile and its boundary, init, fmt and
 * validate, and where the value of a variable comes from.
 */
const problems = (m: TerminalMachine) => terminalContentProblems({ machines: [m], examples: [], exercises: [] });
const validate = (files: Record<string, string>) => { const s = tf({ ...FILES, ...files }, 'terraform init', 'terraform validate'); return { status: s.last.status, box: unbox(s.last.err), out: s.last.out, err: s.last.err }; };

describe('the terraform profile and its boundary', () => {
  it('adds terraform above cloud, and only there', () => {
    expect(E42_COMMANDS).toEqual(['terraform']);
    expect([...TERRAFORM_PROFILE.commands].filter(c => !CLOUD_PROFILE.commands.includes(c))).toEqual(['terraform']);
    expect(TERRAFORM_PROFILE.features).toEqual([...CLOUD_PROFILE.features!, 'terraform']);
    expect(ALL_COMMANDS).toContain('terraform');
    expect(Object.values(PROFILES).filter(p => (p.commands as readonly string[]).includes('terraform')).map(p => p.id)).toEqual(['terraform', 'tf-state', 'tf-network']); // E43 and E44 are built on it
  });
  it('is "command not found" below the profile; a lesson machine needs a 白鷺雲 account', () => {
    expect(session({ ...tfLab(), profile: 'cloud' }, CLOUD_PROFILE, 'terraform version').last.err[0]).toMatch(/^bash: terraform: command not found（模擬環境支援：/);
    expect(problems(tfLab())).toEqual([]);
    expect(tf({ ...tfLab(), cloud: undefined }, 'terraform init', 'terraform plan').last).toMatchObject({ status: 1 });
  });
  it('has help, a manual page, and names an unknown subcommand', () => {
    const s = tf(FILES, 'help', 'man terraform', 'terraform -help', 'terraform plan -help', 'terraform', 'terraform plna', 'terraform import egret_vm.web vm-0001');
    expect(s.log[0].out.some(l => l.startsWith('  terraform init|fmt|validate|plan|apply|destroy|output|show'))).toBe(true);
    expect(s.log[1].out[0]).toBe('TERRAFORM(1)        User Commands        TERRAFORM(1)');
    expect(s.log[2]).toMatchObject({ status: 0, err: [] });
    expect(s.log[3].out[0]).toBe('用法：terraform plan [-out=檔案] [-destroy] [-detailed-exitcode] [-var 名稱=值] [-var-file=檔案]');
    expect(s.log[4].status).toBe(127);
    expect(s.log[5]).toEqual({ out: [], err: ['Terraform has no command named "plna". Did you mean "plan"?', '', 'To see all of Terraform\'s top-level commands, run:', '  terraform -help', ''], status: 1 });
    expect(s.log[6]).toEqual({ out: [], err: ['terraform：模擬環境不支援 terraform import（支援：init、fmt、validate、plan、apply、destroy、output、show、version）'], status: 1 });
  });
});

describe('the modules of the stage', () => {
  it('load whichever of them a page asks for first (they and shell.ts import each other)', async () => {
    const files = import.meta.glob('../src/lib/terminal/{hcl-*,tf-*,terraform*,egret*,shell,lesson}.ts');
    expect(Object.keys(files).length).toBeGreaterThan(20);
    for (const [name, load] of Object.entries(files)) {
      vi.resetModules();
      await expect(load().then(() => 'loaded', (e: unknown) => String(e)), name).resolves.toBe('loaded');
    }
  });
});

describe('terraform init', () => {
  it('installs the provider, writes the lock file and says what comes next', () => {
    const s = tf(FILES, 'terraform init', 'cat .terraform.lock.hcl', 'terraform init', 'terraform version');
    expect(s.log[0].out.slice(0, 5)).toEqual([
      'Initializing the backend...', 'Initializing provider plugins...', '- Finding registry.example/shirasagi/egret versions matching "~> 1.4.0"...',
      '- Installing registry.example/shirasagi/egret v1.4.2...', expect.stringMatching(/^- Installed registry\.example\/shirasagi\/egret v1\.4\.2 \(self-signed, key ID [0-9A-F]{16}\)$/),
    ]);
    expect(s.log[0].out).toContain('Terraform has been successfully initialized!');
    expect(s.log[0].out.join('\n')).toContain('Terraform has created a lock file .terraform.lock.hcl to record the provider\nselections it made above.');
    expect(s.log[1].out.slice(0, 6)).toEqual(['# This file is maintained automatically by "terraform init".', '# Manual edits may be lost in future updates.', '', 'provider "registry.example/shirasagi/egret" {', '  version     = "1.4.2"', '  constraints = "~> 1.4.0"']);
    expect(s.log[2].out.slice(2, 4)).toEqual(['- Reusing previous version of registry.example/shirasagi/egret from the dependency lock file', '- Using previously-installed registry.example/shirasagi/egret v1.4.2']);
    expect(s.log[2].out.join('\n')).not.toContain('created a lock file');
    expect(s.log[3].out).toEqual(['Terraform v1.17.3', 'on linux_amd64', '+ provider registry.example/shirasagi/egret v1.4.2']);
  });
  it('is needed before plan, apply and validate — also after a clone that has only the lock file', () => {
    const s = tf(FILES, 'terraform plan', 'terraform validate', 'terraform init', 'rm -r .terraform', 'terraform plan');
    expect(unbox(s.log[0].err)).toEqual(['Error: Inconsistent dependency lock file', '', 'The following dependency selections recorded in the lock file are', 'inconsistent with the current configuration:',
      '  - provider registry.example/shirasagi/egret: required by this configuration but no version is selected', '', 'To make the initial dependency selections that will initialize the', 'dependency lock file, run:', '  terraform init']);
    expect(s.log[0].status).toBe(1);
    for (const i of [1, 4]) { expect(unbox(s.log[i].err)[0]).toBe('Error: Missing required provider'); expect(unbox(s.log[i].err).at(-1)).toBe('  terraform init'); }
  });
  it('explains a provider that is not declared, a constraint no version meets and an empty folder', () => {
    const none = tf({ 'main.tf': KEYPAIR }, 'terraform init').last;
    expect(unbox(none.err).slice(0, 5).join(' ')).toMatch(/^Error: Failed to query available provider packages {2}Could not retrieve the list of available versions for provider hashicorp\/egret:/);
    const high = tf({ 'main.tf': PROVIDER.replace('~> 1.4.0', '>= 2.0') }, 'terraform init').last;
    expect(unbox(high.err).join(' ')).toContain('no available releases match the given constraints >= 2.0');
    expect(tf({}, 'terraform init').last.out.join('\n')).toContain('Terraform initialized in an empty directory!');
    expect(unbox(tf({}, 'terraform plan').last.err)[0]).toBe('Error: No configuration files');
  });
  it('asks for -upgrade when the constraint no longer matches the lock file', () => {
    const s = tf(FILES, 'terraform init'), later = edit(s.state, 'main.tf', FILES['main.tf'].replace('~> 1.4.0', '~> 1.5'));
    expect(unbox(tf(later, 'terraform plan').last.err).at(-1)).toBe('  terraform init -upgrade');
    const up = tf(later, 'terraform init', 'terraform init -upgrade', 'grep version .terraform.lock.hcl');
    expect(up.log.map(l => l.status)).toEqual([1, 0, 0]);
    expect(up.last.out).toEqual(['  version     = "1.5.0"']);
  });
});

describe('options', () => {
  const one = (line: string) => tf(FILES, 'terraform init', line).last;
  it('says that the simulation lacks an option of the real tool, and never ignores it silently', () => {
    for (const [line, name] of [['terraform fmt -diff', '-diff'], ['terraform fmt -recursive', '-recursive'], ['terraform plan -target=egret_vm.web', '-target'], ['terraform plan -refresh-only', '-refresh-only'], ['terraform apply -auto-approve -replace egret_vm.web', '-replace'], ['terraform validate -json', '-json'], ['terraform validate -var type=micro-1', '-var'], ['terraform init -backend-config=x', '-backend-config']])
      expect(one(line), line).toEqual({ out: [], err: [`terraform ${line.split(' ')[1]}：模擬環境不支援選項 ${name}（支援的選項：terraform ${line.split(' ')[1]} -help）`], status: 1 });
    expect(one('terraform -chdir=infra plan')).toEqual({ out: [], err: ['terraform：模擬環境不支援選項 -chdir（請先用 cd 換到那個資料夾）'], status: 1 });
  });
  it('refuses an option that the real tool does not have either', () => {
    expect(unbox(one('terraform plan -fast').err)).toEqual(['Error: Failed to parse command-line flags', '', 'flag provided but not defined: -fast']);
    expect(unbox(one('terraform output -target=x').err)[2]).toBe('flag provided but not defined: -target');
  });
});

describe('terraform fmt and validate', () => {
  it('rewrites the files that need it and prints their names; -check only says so', () => {
    const ugly = { ...FILES, 'outputs.tf': 'output "ip" {\nvalue=egret_vm.web.public_ip\n}\n' };
    const s = tf(ugly, 'terraform fmt -check', 'cat outputs.tf', 'terraform fmt', 'cat outputs.tf', 'terraform fmt -check');
    expect(s.log[0]).toEqual({ out: ['outputs.tf'], err: [], status: 3 });
    expect(s.log[1].out[1]).toBe('value=egret_vm.web.public_ip');
    expect(s.log[2]).toEqual({ out: ['outputs.tf'], err: [], status: 0 });
    expect(s.log[3].out[1]).toBe('  value = egret_vm.web.public_ip');
    expect(s.log[4]).toEqual({ out: [], err: [], status: 0 });
    expect(tf({ 'a.tf': 'x = "a\n' }, 'terraform fmt').last.status).toBe(2);
  });
  it('accepts a good configuration', () => {
    expect(validate({})).toEqual({ status: 0, box: [], out: ['Success! The configuration is valid.', ''], err: [] });
  });
  it('shows an error in a box with its file, line, block and source line', () => {
    const r = validate({ 'outputs.tf': 'output "ip" {\n  value = egret_vm.api.public_ip\n}\n' });
    expect(r.status).toBe(1);
    expect(r.err).toEqual(['╷', '│ Error: Reference to undeclared resource', '│ ', '│   on outputs.tf line 2, in output "ip":', '│    2:   value = egret_vm.api.public_ip', '│ ', '│ A managed resource "egret_vm" "api" has not been declared in the root', '│ module.', '╵']);
  });
  it('finds undeclared names, unknown and missing arguments, wrong types and duplicates', () => {
    const at = (files: Record<string, string>) => { const b = validate(files).box; return [b[0], b.find(l => l.startsWith('  on '))?.trim()]; };
    const vm = (text: string) => ({ 'main.tf': `${PROVIDER}\n${KEYPAIR}\n${text}` });
    expect(at({ 'outputs.tf': 'output "ip" {\n  value = var.nope\n}\n' })).toEqual(['Error: Reference to undeclared input variable', 'on outputs.tf line 2, in output "ip":']);
    expect(at({ 'outputs.tf': 'output "ip" {\n  value = local.nope\n}\n' })).toEqual(['Error: Reference to undeclared local value', 'on outputs.tf line 2, in output "ip":']);
    expect(at({ 'outputs.tf': 'output "ip" {\n  value = egret_vm.web.ip\n}\n' })).toEqual(['Error: Unsupported attribute', 'on outputs.tf line 2, in output "ip":']);
    expect(at({ 'outputs.tf': 'output "ip" {\n  value = web\n}\n' })).toEqual(['Error: Invalid reference', 'on outputs.tf line 2, in output "ip":']);
    expect(at(vm(VM.replace('type  ', 'size  ')))).toEqual(['Error: Missing required argument', 'on main.tf line 19, in resource "egret_vm" "web":']);
    expect(validate(vm(VM.replace('type  ', 'size  '))).box).toContain('An argument named "size" is not expected here.');
    expect(at(vm(VM.replace('"web-1"', '["web-1"]')))).toEqual(['Error: Incorrect attribute value type', 'on main.tf line 20, in resource "egret_vm" "web":']);
    expect(at(vm(VM.replace('"egret_vm"', '"egret_vmm"')))).toEqual(['Error: Invalid resource type', 'on main.tf line 19, in resource "egret_vmm" "web":']);
    expect(at(vm(`${VM}\n${VM}`))).toEqual(['Error: Duplicate resource "egret_vm" configuration', 'on main.tf line 30:']);
    expect(at({ 'variables.tf': `${VARIABLES}\nvariable "env" {}\n` })[0]).toBe('Error: Duplicate variable declaration');
    expect(at(vm(VM.replace('"web-1"', 'file("nope.txt")')))[0]).toBe('Error: Invalid function argument');
  });
  it('reports a cycle', () => {
    const cycle = 'resource "egret_vm" "a" {\n  name  = egret_vm.b.name\n  image = "ubuntu-24.04"\n  type  = "std-2"\n}\nresource "egret_vm" "b" {\n  name  = local.n\n  image = "ubuntu-24.04"\n  type  = "std-2"\n}\nlocals {\n  n = egret_vm.a.name\n}\nresource "egret_static_ip" "a" {\n  vm = egret_vm.a.id\n}\n';
    expect(validate({ 'main.tf': `${PROVIDER}${cycle}`, 'outputs.tf': '' }).box[0]).toBe('Error: Cycle: egret_vm.a, egret_vm.b');
  });
  it('names what the simulation does not have, with the line, instead of skipping it', () => {
    const one = (line: string) => validate({ 'main.tf': `${PROVIDER}\n${KEYPAIR}\n${VM.replace('  tags', `  ${line}\n  tags`)}` }).box;
    for (const [line, name] of [['count = 2', 'count'], ['for_each = toset(["a"])', 'for_each'], ['lifecycle {\n    prevent_destroy = true\n  }', 'lifecycle'], ['provisioner "local-exec" {\n    command = "ls"\n  }', 'provisioner'], ['dynamic "x" {\n  }', 'dynamic']]) {
      expect(one(line)[0], line).toBe(`Error: 模擬環境不支援 ${name}`);
      expect(one(line)[2], line).toBe('  on main.tf line 25, in resource "egret_vm" "web":');
    }
    const top = (text: string) => validate({ 'extra.tf': text }).box.slice(0, 3);
    expect(top('module "net" {\n  source = "./net"\n}\n')).toEqual(['Error: 模擬環境不支援 module', '', '  on extra.tf line 1:']);
    expect(top('data "egret_vm" "x" {\n}\n')[0]).toBe('Error: 模擬環境不支援 data');
    expect(top('terraform {\n  backend "s3" {\n  }\n}\n')[0]).toBe('Error: 模擬環境不支援 backend');
    expect(top('output "k" {\n  value     = "x"\n  sensitive = true\n}\n')).toEqual(['Error: 模擬環境不支援 sensitive', '', '  on extra.tf line 3, in output "k":']);
    expect(top('variable "k" {\n  sensitive = true\n}\n')[0]).toBe('Error: 模擬環境不支援 sensitive');
    expect(top('resorce "egret_vm" "x" {\n}\n')[0]).toBe('Error: Unsupported block type');
  });
  it('refuses the JSON files that Terraform reads by itself, instead of leaving them out', () => {
    // terraform.io: a module is a collection of .tf and .tf.json files; terraform.tfvars.json and *.auto.tfvars.json load by themselves.
    const commands = ['terraform init', 'terraform validate', 'terraform plan', 'terraform apply -auto-approve', 'terraform destroy -auto-approve'];
    const s = tf({ ...FILES, 'extra.tf.json': '{}' }, ...commands);
    for (const [i, l] of s.log.entries()) {
      expect(l.status, commands[i]).toBe(1);
      expect(unbox(l.err).join(''), commands[i]).toBe('Error: 模擬環境不支援 extra.tf.json真正的 terraform 會把 .tf.json 和 .tf 一起當成設定讀取；模擬環境只讀 .tf。請改寫成 .tf 檔，或把它移出這個資料夾。');
    }
    for (const name of ['terraform.tfvars.json', 'a.auto.tfvars.json']) {
      const v = tf({ ...FILES, [name]: '{ "type": "std-4" }' }, 'terraform init', 'terraform validate', 'terraform plan', 'terraform apply -auto-approve');
      expect(v.log.map(l => l.status), name).toEqual([0, 0, 1, 1]);
      for (const l of v.log.slice(2)) expect(unbox(l.err).join(''), name).toBe(`Error: 模擬環境不支援 ${name}真正的 terraform 讀得懂 JSON 的變數檔；模擬環境只讀 .tfvars。請改寫成 .tfvars 檔，或把它移出這個資料夾。`);
    }
  });
  it('refuses a JSON file given with -var-file, and leaves alone the ones Terraform does not read', () => {
    const s = tf({ ...FILES, 'prod.tfvars.json': '{ "type": "std-4" }', 'package.json': '{}' }, 'terraform init', 'terraform plan', 'terraform plan -var-file=prod.tfvars.json', 'terraform plan -var-file=no.tfvars.json');
    expect(s.log.map(l => l.status)).toEqual([0, 0, 1, 1]);
    expect(unbox(s.log[2].err)[0]).toBe('Error: 模擬環境不支援 prod.tfvars.json');
    expect(unbox(s.log[3].err)).toEqual(['Error: Failed to read variables file', '', 'Given variables file no.tfvars.json does not exist.']);
  });
});

describe('where a variable\'s value comes from', () => {
  const type = (files: Record<string, string>, command: string) => {
    const s = tf({ ...FILES, ...files }, 'terraform init', command), line = s.last.out.find(l => /^ {6}\+ type /.test(l));
    return line?.split('= ')[1] ?? s.last;
  };
  it('follows Terraform\'s order: default, environment, terraform.tfvars, *.auto.tfvars, then the command line', () => {
    const t = (v: string) => `type = "${v}"\n`;
    expect(type({}, 'terraform plan')).toBe('"std-2"');
    expect(type({}, 'TF_VAR_type=micro-1 terraform plan')).toBe('"micro-1"');
    expect(type({ 'terraform.tfvars': t('std-4') }, 'TF_VAR_type=micro-1 terraform plan')).toBe('"std-4"');
    expect(type({ 'terraform.tfvars': t('std-4'), 'b.auto.tfvars': t('mem-2'), 'a.auto.tfvars': t('cpu-4') }, 'terraform plan')).toBe('"mem-2"');
    expect(type({ 'a.auto.tfvars': t('cpu-4'), 'prod.tfvars': t('std-4') }, 'terraform plan -var-file=prod.tfvars')).toBe('"std-4"');
    expect(type({ 'prod.tfvars': t('std-4') }, 'terraform plan -var-file prod.tfvars -var type=micro-1')).toBe('"micro-1"');
    expect(type({ 'prod.tfvars': t('std-4') }, 'terraform plan -var type=micro-1 -var-file=prod.tfvars')).toBe('"std-4"');
  });
  it('converts by the declared type, and refuses what does not fit', () => {
    const size = { 'variables.tf': `${VARIABLES}\nvariable "size" {\n  type = number\n}\n`, 'main.tf': FILES['main.tf'].replace('  tags', '  disk_size = var.size\n  tags') };
    const s = tf({ ...FILES, ...size }, 'terraform init', 'terraform plan -var size=30', 'terraform plan -var size=big', 'terraform plan');
    expect(s.log[1].out.some(l => /\+ disk_size += 30$/.test(l))).toBe(true);
    expect(unbox(s.log[2].err)).toEqual(['Error: Invalid value for input variable', '', '  on variables.tf line 12:', '  12: variable "size" {', '', 'Unsuitable value for var.size set using -var="size=...": a number is', 'required.']);
    expect(unbox(s.log[3].err).slice(0, 4)).toEqual(['Error: No value for required variable', '', '  on variables.tf line 12:', '  12: variable "size" {']);
    expect(s.log[3].err.at(-1)).toMatch(/模擬環境沒有鍵盤/);
  });
  it('takes lists and maps', () => {
    const tags = { 'variables.tf': `${VARIABLES}\nvariable "tags" {\n  type    = map(string)\n  default = {}\n}\n`, 'main.tf': FILES['main.tf'].replace(/tags = \{[^}]*\}/, 'tags = var.tags'), 'x.tfvars': 'tags = {\n  team = "web"\n}\n' };
    const s = tf({ ...FILES, ...tags }, 'terraform init', 'terraform plan -var-file=x.tfvars', 'terraform plan -var \'tags={ team = "ops" }\'');
    expect(s.log[1].out).toContain('          + "team" = "web"');
    expect(s.log[2].out).toContain('          + "team" = "ops"');
  });
  it('checks the validation rules, and says where the rule is', () => {
    const rule = { 'variables.tf': VARIABLES.replace('  default = "dev"\n', '  default = "dev"\n\n  validation {\n    condition     = var.env == "dev" || var.env == "prod"\n    error_message = "env 只能是 dev 或 prod。"\n  }\n') };
    const s = tf({ ...FILES, ...rule }, 'terraform init', 'terraform plan -var env=prod', 'terraform plan -var env=test');
    expect(s.log[1].status).toBe(0);
    expect(s.log[2].status).toBe(1);
    expect(unbox(s.log[2].err)).toEqual(['Error: Invalid value for variable', '', '  on variables.tf line 7:', '   7: variable "env" {', '    ├────────────────', '    │ var.env is "test"', '', 'env 只能是 dev 或 prod。', '', 'This was checked by the validation rule at variables.tf:11,3-13.']);
  });
  it('warns about an undeclared name in a file, and refuses it on the command line', () => {
    const s = tf({ ...FILES, 'x.tfvars': 'tpye = "std-4"\n' }, 'terraform init', 'terraform plan -var-file=x.tfvars', 'terraform plan -var tpye=std-4', 'terraform plan -var type', 'terraform plan -var-file=no.tfvars');
    expect(s.log[1].status).toBe(0);
    expect(s.log[1].out.join('\n')).toContain('│ Warning: Value for undeclared variable');
    expect(unbox(s.log[2].err)[0]).toBe('Error: Value for undeclared variable');
    expect(unbox(s.log[3].err)[0]).toBe('Error: Invalid -var option');
    expect(unbox(s.log[4].err)).toEqual(['Error: Failed to read variables file', '', 'Given variables file no.tfvars does not exist.']);
    expect(s.log.slice(2).map(l => l.status)).toEqual([1, 1, 1]);
  });
  it('gives the same output every time', () => {
    const a = tf(FILES, 'terraform init', APPLY, 'cat terraform.tfstate'), b = tf(FILES, 'terraform init', APPLY, 'cat terraform.tfstate');
    expect(a.log).toEqual(b.log);
  });
});
