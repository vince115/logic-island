import { describe, expect, it } from 'vitest';
import { setTags } from '@/lib/terminal/egret-account';
import { KEY } from './support/cloud-fixture';
import { APPLY, edit, FILES, OUTPUTS, STATIC_IP, tf, tfLab, unbox, VM } from './support/terraform-fixture';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §4, §5): plans (create, update in place, replace, destroy), drift,
 * idempotence, order, saved and stale plans, failures part way, and the state file. Layout: hashicorp/terraform v1.17.3,
 * internal/command/jsonformat.
 */
const INIT = 'terraform init';
const RULE = '─'.repeat(77);
const NOTE = ['', RULE, '', 'Note: You didn\'t use the -out option to save this plan, so Terraform can\'t', 'guarantee to take exactly these actions if you run "terraform apply" now.'];
const LEGEND = ['', 'Terraform used the selected providers to generate the following execution', 'plan. Resource actions are indicated with the following symbols:'];
const up = tf(FILES, INIT, APPLY).state;
const summary = (out: readonly string[]) => out.find(l => l.startsWith('Plan: ') || l.startsWith('No changes.'));
const stateOf = (s: typeof up) => JSON.parse(s.nodes.get('/home/mei/infra/terraform.tfstate')!.content!);
const vms = (s: typeof up) => s.cloud!.vms.filter(v => v.status !== 'terminated').map(v => `${v.name} ${v.type}`);

describe('a first plan and apply', () => {
  it('shows what will be created, with the values that only the apply can tell', () => {
    const s = tf({ ...FILES, 'init.sh': '#!/bin/bash\napt install -y nginx\n' }, INIT, 'terraform plan');
    expect(s.last).toEqual({ status: 0, err: [], out: [
      ...LEGEND, '  + create', '', 'Terraform will perform the following actions:', '',
      '  # egret_keypair.me will be created', '  + resource "egret_keypair" "me" {',
      '      + fingerprint = (known after apply)', '      + id          = (known after apply)', '      + name        = "mei-laptop"',
      '      + public_key  = <<-EOT', `            ${KEY.publicLine}`, '        EOT', '    }', '',
      '  # egret_vm.web will be created', '  + resource "egret_vm" "web" {',
      '      + disk_size  = 20', '      + id         = (known after apply)', '      + image      = "ubuntu-24.04"', '      + keep_disk  = false', '      + key        = "mei-laptop"',
      '      + name       = "web-1"', '      + private_ip = (known after apply)', '      + public_ip  = (known after apply)', '      + status     = (known after apply)',
      '      + tags       = {', '          + "env" = "dev"', '        }', '      + type       = "std-2"',
      '      + user_data  = <<-EOT', '            #!/bin/bash', '            apt install -y nginx', '        EOT', '    }', '',
      'Plan: 2 to add, 0 to change, 0 to destroy.', '', 'Changes to Outputs:', '  + ip = (known after apply)', ...NOTE,
    ] });
    expect(s.state.cloud!.vms).toEqual([]);
  });
  it('asks before it acts: only yes is accepted', () => {
    const s = tf(FILES, INIT, 'echo no | terraform apply', 'terraform apply', 'echo yes | terraform apply', 'curl -s http://203.0.113.10');
    expect(s.log[1].out.slice(-7)).toEqual(['', 'Do you want to perform these actions?', '  Terraform will perform the actions described above.', '  Only \'yes\' will be accepted to approve.', '', '  Enter a value: ', 'Apply cancelled.']);
    expect(s.log[1].status).toBe(1);
    expect(s.log[2]).toMatchObject({ status: 1, err: ['（模擬環境沒有鍵盤可以回答；請寫成 echo yes | terraform apply，或加上 -auto-approve）'] });
    expect(s.log[3]).toMatchObject({ status: 0, err: [] });
    expect(s.log[3].out.slice(s.log[3].out.indexOf('  Enter a value: '))).toEqual([
      '  Enter a value: ', 'egret_keypair.me: Creating...', 'egret_keypair.me: Creation complete after 0s [id=mei-laptop]', 'egret_vm.web: Creating...', 'egret_vm.web: Creation complete after 0s [id=vm-0001]', '',
      'Apply complete! Resources: 2 added, 0 changed, 0 destroyed.', '', 'Outputs:', '', 'ip = "203.0.113.10"',
    ]);
    expect(s.log[4].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(vms(s.state)).toEqual(['web-1 std-2']);
    for (const answer of ['y', 'YES', '']) expect(tf(FILES, INIT, `echo "${answer}" | terraform apply`).last).toMatchObject({ status: 1, out: expect.arrayContaining(['Apply cancelled.']) });
  });
  it('is idempotent: the next plan has nothing to do', () => {
    const s = tf(up, 'terraform plan', 'terraform plan -detailed-exitcode', APPLY, 'terraform plan -detailed-exitcode -var type=std-4', 'terraform plan -detailed-exitcode -var nope=1');
    expect(s.log[0]).toEqual({ status: 0, err: [], out: [
      'egret_keypair.me: Refreshing state... [id=mei-laptop]', 'egret_vm.web: Refreshing state... [id=vm-0001]', '',
      'No changes. Your infrastructure matches the configuration.', '', 'Terraform has compared your real infrastructure against your configuration', 'and found no differences, so no changes are needed.',
    ] });
    expect(s.log.map(l => l.status)).toEqual([0, 0, 0, 2, 1]);
    expect(s.log[2].out.slice(-6)).toEqual(['', 'Apply complete! Resources: 0 added, 0 changed, 0 destroyed.', '', 'Outputs:', '', 'ip = "203.0.113.10"']);
    expect(stateOf(s.state)).toEqual(stateOf(up));
  });
});

describe('changes', () => {
  it('updates the machine type and the tags in place', () => {
    const s = tf(up, 'terraform plan -var type=std-4 -var env=prod', `${APPLY} -var type=std-4 -var env=prod`);
    expect(s.log[0].out.slice(2)).toEqual([
      ...LEGEND, '  ~ update in-place', '', 'Terraform will perform the following actions:', '',
      '  # egret_vm.web will be updated in-place', '  ~ resource "egret_vm" "web" {', '        id         = "vm-0001"', '        name       = "web-1"',
      '      ~ public_ip  = "203.0.113.10" -> (known after apply)', '      ~ tags       = {', '          ~ "env" = "dev" -> "prod"', '        }', '      ~ type       = "std-2" -> "std-4"',
      '        # (7 unchanged attributes hidden)', '    }', '', 'Plan: 0 to add, 1 to change, 0 to destroy.', '', 'Changes to Outputs:', '  ~ ip = "203.0.113.10" -> (known after apply)', ...NOTE,
    ]);
    expect(s.log[1].out).toContain('egret_vm.web: Modifying... [id=vm-0001]');
    expect(s.log[1].out).toContain('egret_vm.web: Modifications complete after 0s [id=vm-0001]');
    expect(s.log[1].out.at(-1)).toBe('ip = "203.0.113.11"');
    expect(s.state.cloud!.vms[0]).toMatchObject({ id: 'vm-0001', type: 'std-4', tags: [['env', 'prod']], status: 'running' });
    expect(s.state.cloud!.vms[0].events.map(e => e.what)).toEqual(['created', 'stopped', 'resized', 'started']);
  });
  it('knows the public IP beforehand when the new type does not change it: a stopped VM has none, a static IP stays', () => {
    const stopped = tf(up, 'egret vm stop web-1', 'terraform plan -var type=std-4').last.out;
    expect(stopped).toContain('      ~ type       = "std-2" -> "std-4"');
    expect(stopped.slice(stopped.indexOf('Terraform will perform the following actions:')).filter(l => l.includes('public_ip') || l.includes('(known after apply)'))).toEqual([]);
    const fixed = tf({ ...FILES, 'ip.tf': STATIC_IP }, INIT, APPLY, APPLY, 'terraform plan -var type=std-4', `${APPLY} -var type=std-4`);
    expect(fixed.log[3].out.filter(l => l.includes('(known after apply)'))).toEqual([]);
    expect(fixed.last.out.at(-1)).toBe('ip = "198.51.100.20"');
    expect(fixed.state.cloud!.vms[0]).toMatchObject({ type: 'std-4', staticIp: '198.51.100.20' });
  });
  it('replaces a VM when an argument cannot change in place, and says which one', () => {
    const later = edit(up, 'main.tf', FILES['main.tf'].replace('ubuntu-24.04', 'ubuntu-22.04')), s = tf(later, 'terraform plan', APPLY);
    const out = s.log[0].out;
    expect(out).toContain('-/+ destroy and then create replacement');
    expect(out).toContain('  # egret_vm.web must be replaced');
    expect(out).toContain('-/+ resource "egret_vm" "web" {');
    expect(out).toContain('      ~ id         = "vm-0001" -> (known after apply)');
    expect(out).toContain('      ~ image      = "ubuntu-24.04" -> "ubuntu-22.04" # forces replacement');
    expect(summary(out)).toBe('Plan: 1 to add, 0 to change, 1 to destroy.');
    const done = s.log[1].out.filter(l => l.startsWith('egret_vm.web: ') && !l.includes('Refreshing'));
    expect(done).toEqual(['egret_vm.web: Destroying... [id=vm-0001]', 'egret_vm.web: Destruction complete after 0s', 'egret_vm.web: Creating...', 'egret_vm.web: Creation complete after 0s [id=vm-0002]']);
    expect(s.log[1].out).toContain('Apply complete! Resources: 1 added, 0 changed, 1 destroyed.');
  });
  it('shows the changed lines of a multi-line value', () => {
    const out = tf(edit(up, 'init.sh', '#!/bin/bash\napt install -y nginx\necho "<h1>v2</h1>" > /var/www/html/index.html\n'), 'terraform plan').last.out;
    const at = out.findIndex(l => l.includes('user_data'));
    expect(out.slice(at, at + 6)).toEqual(['      ~ user_data  = <<-EOT # forces replacement', '            #!/bin/bash', '            apt install -y nginx', '          - echo "<h1>lighthouse web-1</h1>" > /var/www/html/index.html', '          + echo "<h1>v2</h1>" > /var/www/html/index.html', '        EOT']);
  });
  it('destroys what is no longer in the configuration', () => {
    const s = tf(edit(edit(up, 'main.tf', FILES['main.tf'].replace(VM, '')), 'outputs.tf', ''), 'terraform plan', APPLY, 'terraform output');
    const at = s.log[0].out.indexOf('  # egret_vm.web will be destroyed');
    expect(s.log[0].out.slice(at, at + 4)).toEqual(['  # egret_vm.web will be destroyed', '  # (because egret_vm.web is not in configuration)', '  - resource "egret_vm" "web" {', '      - disk_size  = 20 -> null']);
    expect(s.log[0].out).toContain('      - tags       = {');
    expect(s.log[0].out).toContain('          - "env" = "dev"');
    expect(s.log[0].out).toContain('        } -> null');
    expect(s.log[0].out).toContain('  - ip = "203.0.113.10" -> null');
    expect(vms(s.state)).toEqual([]);
    expect(s.log[2].out.join('\n')).toContain('Warning: No outputs found');
  });
  it('reports a change of outputs only, and saves it', () => {
    const s = tf(edit(up, 'outputs.tf', `${OUTPUTS}\noutput "url" {\n  value = "http://\${egret_vm.web.public_ip}/"\n}\n`), 'terraform plan -detailed-exitcode', APPLY, 'terraform output -raw url');
    expect(s.log[0].out.slice(2)).toEqual(['', 'Changes to Outputs:', '  + url = "http://203.0.113.10/"', '', 'You can apply this plan to save these new output values to the Terraform', 'state, without changing any real infrastructure.', ...NOTE]);
    expect(s.log[0].status).toBe(2);
    expect(s.log[2].out).toEqual(['http://203.0.113.10/']);
    expect(tf({ 'main.tf': 'output "a" {\n  value = 1\n}\n' }, APPLY, 'terraform output', APPLY).log.map(l => [l.status, l.out.at(-1)])).toEqual([[0, 'a = 1'], [0, 'a = 1'], [0, 'a = 1']]);
  });
});

describe('drift: the account changed behind Terraform\'s back', () => {
  const CHANGE = ['egret vm stop web-1', 'egret vm resize web-1 --type std-4', 'egret vm start web-1'];
  it('sees a machine type changed with egret, and plans to change it back', () => {
    const s = tf(edit(up, 'outputs.tf', ''), APPLY, ...CHANGE, 'terraform plan', APPLY, 'terraform plan');
    const out = s.log[4].out;
    expect(out).toContain('      ~ type       = "std-4" -> "std-2"');
    expect(summary(out)).toBe('Plan: 0 to add, 1 to change, 0 to destroy.');
    expect(out.join('\n')).not.toContain('Objects have changed outside of Terraform');
    expect(vms(s.state)).toEqual(['web-1 std-2']);
    expect(summary(s.last.out)).toMatch(/^No changes/);
  });
  it('adds the note when an output depends on what changed', () => {
    const s = tf(up, ...CHANGE, 'terraform plan');
    const out = s.last.out, at = out.indexOf('Note: Objects have changed outside of Terraform');
    expect(out.slice(at, at + 14)).toEqual([
      'Note: Objects have changed outside of Terraform', '', 'Terraform detected the following changes made outside of Terraform since the', 'last "terraform apply" which may have affected this plan:', '',
      '  # egret_vm.web has changed', '  ~ resource "egret_vm" "web" {', '        id         = "vm-0001"', '        name       = "web-1"', '      ~ public_ip  = "203.0.113.10" -> "203.0.113.11"', '        tags       = {', '            "env" = "dev"', '        }', '        # (8 unchanged attributes hidden)',
    ]);
    expect(out.join('\n')).toContain('Unless you have made equivalent changes to your configuration, or ignored the\nrelevant attributes using ignore_changes');
  });
  it('builds a terminated VM again, and the same environment after everything is gone', () => {
    const s = tf(up, 'egret vm terminate web-1', 'egret keypair delete mei-laptop', 'terraform plan', APPLY, 'terraform plan', 'curl -s http://203.0.113.11');
    expect(summary(s.log[2].out)).toBe('Plan: 2 to add, 0 to change, 0 to destroy.');
    expect(summary(s.log[4].out)).toMatch(/^No changes/);
    expect(s.log[5].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(vms(s.state)).toEqual(['web-1 std-2']);
  });
});

describe('order, destroy and static IPs', () => {
  const files = { ...FILES, 'ip.tf': STATIC_IP, 'outputs.tf': 'output "ip" {\n  value = egret_static_ip.web.address\n}\n' };
  const built = tf(files, INIT, APPLY);
  it('creates in dependency order, whatever the file says, and destroys in reverse', () => {
    const order = (out: readonly string[], what: string) => out.filter(l => l.includes(what)).map(l => l.split(':')[0]);
    expect(order(built.last.out, 'Creating...')).toEqual(['egret_keypair.me', 'egret_vm.web', 'egret_static_ip.web']);
    expect(built.last.out.at(-1)).toBe('ip = "198.51.100.20"');
    const s = tf(built.state, 'echo no | terraform destroy', 'echo yes | terraform destroy', 'terraform plan -destroy', 'egret billing');
    expect(s.log[0].out).toEqual(expect.arrayContaining(['Do you really want to destroy all resources?', '  Terraform will destroy all your managed infrastructure, as shown above.', '  There is no undo. Only \'yes\' will be accepted to confirm.', 'Destroy cancelled.']));
    expect(order(s.log[1].out, 'Destroying...')).toEqual(['egret_static_ip.web', 'egret_vm.web', 'egret_keypair.me']);
    expect(s.log[1].out.at(-1)).toBe('Destroy complete! Resources: 3 destroyed.');
    expect(summary(s.log[2].out)).toBe('No changes. No objects need to be destroyed.');
    expect(s.state.cloud).toMatchObject({ keys: [], disks: [], addresses: [] });
    expect(stateOf(s.state)).toMatchObject({ outputs: {}, resources: [] });
  });
  it('obeys depends_on', () => {
    const extra = 'resource "egret_static_ip" "a" {\n  depends_on = [egret_vm.web]\n}\n';
    const s = tf({ ...FILES, 'a.tf': extra }, INIT, APPLY);
    expect(s.last.out.filter(l => l.endsWith('Creating...')).map(l => l.split(':')[0])).toEqual(['egret_keypair.me', 'egret_vm.web', 'egret_static_ip.a']);
  });
  it('keeps the static IP when the VM behind it is replaced', () => {
    const s = tf(edit(built.state, 'main.tf', FILES['main.tf'].replace('ubuntu-24.04', 'ubuntu-22.04')), 'terraform plan', APPLY, 'terraform plan');
    expect(s.log[0].out).toContain('      ~ vm      = "vm-0001" -> (known after apply)');
    expect(summary(s.log[0].out)).toBe('Plan: 1 to add, 1 to change, 1 to destroy.');
    expect(s.state.cloud!.addresses).toEqual([{ address: '198.51.100.20', vm: 'vm-0002' }]);
    expect(summary(s.log[2].out)).toMatch(/^No changes/);
  });
});

describe('saved plans', () => {
  it('applies exactly the saved plan without asking', () => {
    const s = tf(up, 'terraform plan -out=big.tfplan -var type=std-4', 'terraform show big.tfplan', 'terraform apply big.tfplan', 'terraform apply big.tfplan');
    expect(s.log[0].out.slice(-7)).toEqual(['', RULE, '', 'Saved the plan to: big.tfplan', '', 'To perform exactly these actions, run the following command to apply:', '    terraform apply "big.tfplan"']);
    expect(s.log[1].out).toEqual(s.log[0].out.slice(2, -7));
    expect(s.log[1].out).toContain('  ~ ip = "203.0.113.10" -> (known after apply)');
    expect(s.log[2].out[0]).toBe('egret_vm.web: Modifying... [id=vm-0001]');
    expect(vms(s.state)).toEqual(['web-1 std-4']);
    expect(unbox(s.log[3].err)).toEqual(['Error: Saved plan is stale', '', 'The given plan file can no longer be applied because the state was changed', 'by another operation after the plan was created.']);
    expect(s.log[3].status).toBe(1);
  });
  it('refuses a file that is not a plan', () => {
    expect(unbox(tf(up, 'terraform apply main.tf').last.err)[0]).toBe('Error: Failed to load "main.tf" as a plan file');
    expect(tf(up, 'terraform apply -auto-approve -var type=std-4 no.tfplan').last.status).toBe(1);
  });
  it('saves a destroy plan', () => {
    const s = tf(up, 'terraform plan -destroy -out=bye.tfplan', 'terraform apply bye.tfplan');
    expect(summary(s.log[0].out)).toBe('Plan: 0 to add, 0 to change, 2 to destroy.');
    expect(s.last.out.at(-1)).toBe('Apply complete! Resources: 0 added, 0 changed, 2 destroyed.');
    expect(vms(s.state)).toEqual([]);
  });
});

describe('a failure part way', () => {
  it('keeps what was created in the state, and the next apply goes on from there', () => {
    const s = tf(FILES, INIT, `${APPLY} -var type=huge`, 'terraform show', APPLY);
    expect(s.log[1].status).toBe(1);
    expect(s.log[1].out).toContain('egret_keypair.me: Creation complete after 0s [id=mei-laptop]');
    expect(unbox(s.log[1].err)).toEqual(['Error: creating the VM web-1: no machine type named huge (egret vm types lists them)', '', '  with egret_vm.web,', '  on main.tf line 19, in resource "egret_vm" "web":', '  19: resource "egret_vm" "web" {', '']);
    expect(s.log[2].out[0]).toBe('# egret_keypair.me:');
    expect(s.log[2].out.join('\n')).not.toContain('egret_vm');
    expect(s.log[3].out).toContain('Apply complete! Resources: 1 added, 0 changed, 0 destroyed.');
  });
  it('goes on with the resources that do not depend on the one that failed', () => {
    const s = tf({ ...FILES, 'ip.tf': `${STATIC_IP}\nresource "egret_static_ip" "spare" {\n}\n` }, INIT, `${APPLY} -var type=huge`);
    expect(stateOf(s.state).resources.map((r: { type: string; name: string }) => `${r.type}.${r.name}`)).toEqual(['egret_keypair.me', 'egret_static_ip.spare']);
  });
});

describe('the state file', () => {
  it('is an ordinary JSON file with every value in plain text, and the previous one is the backup', () => {
    const s = tf({ ...FILES, 'init.sh': '#!/bin/bash\necho "DB_PASSWORD=s3cret" > /etc/app.env\n' }, INIT, APPLY, 'grep -c s3cret terraform.tfstate', `${APPLY} -var env=prod`, 'ls -a');
    expect(s.log[2].out).toEqual(['1']);
    expect(s.log[4].out.join(' ')).toMatch(/terraform\.tfstate +terraform\.tfstate\.backup/);
    const now = stateOf(s.state), before = JSON.parse(s.state.nodes.get('/home/mei/infra/terraform.tfstate.backup')!.content!);
    expect(now).toMatchObject({ version: 4, terraform_version: '1.17.3', serial: 2, lineage: before.lineage, outputs: { ip: { value: '203.0.113.10', type: 'string' } } });
    expect(now.lineage).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    expect(now.resources[1]).toMatchObject({ mode: 'managed', type: 'egret_vm', name: 'web', provider: 'provider["registry.example/shirasagi/egret"]', instances: [{ attributes: { id: 'vm-0001', name: 'web-1', tags: { env: 'prod' } }, dependencies: ['egret_keypair.me'] }] });
    expect(before).toMatchObject({ serial: 1 });
  });
  it('keeps everything a resource depends on, through other resources too', () => {
    const { resources } = stateOf(tf({ ...FILES, 'ip.tf': STATIC_IP }, INIT, APPLY).state);
    expect(resources.map((r: { type: string; instances: { dependencies?: string[] }[] }) => [r.type, r.instances[0].dependencies])).toEqual([['egret_keypair', undefined], ['egret_static_ip', ['egret_keypair.me', 'egret_vm.web']], ['egret_vm', ['egret_keypair.me']]]);
  });
  it('is what Terraform knows: without it, the same configuration wants to build everything again', () => {
    const s = tf(up, 'rm terraform.tfstate', 'terraform plan', APPLY);
    expect(summary(s.log[1].out)).toBe('Plan: 2 to add, 0 to change, 0 to destroy.');
    expect(unbox(s.log[2].err)[0]).toBe('Error: importing the key pair mei-laptop: a key pair named mei-laptop already exists');
  });
  it('is read by output and show', () => {
    const s = tf(up, 'terraform output', 'terraform output ip', 'terraform output -raw ip', 'terraform output nope', 'terraform output -json', 'terraform show');
    expect(s.log[0].out).toEqual(['ip = "203.0.113.10"']);
    expect(s.log[1].out).toEqual(['"203.0.113.10"']);
    expect(s.log[2].out).toEqual(['203.0.113.10']);
    expect(unbox(s.log[3].err)[0]).toBe('Error: Output "nope" not found');
    expect(s.log[3].status).toBe(1);
    expect(JSON.parse(s.log[4].out.join('\n'))).toEqual({ ip: { sensitive: false, type: 'string', value: '203.0.113.10' } });
    expect(s.log[5].out.slice(0, 3)).toEqual(['# egret_keypair.me:', 'resource "egret_keypair" "me" {', expect.stringMatching(/^ {4}fingerprint = "SHA256:/)]);
    expect(s.log[5].out.slice(-5)).toEqual(['', '', 'Outputs:', '', 'ip = "203.0.113.10"']);
    expect(tf(FILES, 'terraform show').last.out).toEqual(['No state.']);
  });
  it('prints lists, maps and several lines the way terraform output does (internal/repl/format.go), show with four columns', () => {
    const outputs = 'output "all" {\n  value = { ports = [80, 443], "b-c" = "x", none = [] }\n}\noutput "text" {\n  value = "a\\nb\\n"\n}\n';
    const s = tf({ ...FILES, 'outputs.tf': outputs }, INIT, APPLY, 'terraform output', 'terraform output all', 'terraform show', 'terraform output -raw all');
    const all = ['{', '  "b-c" = "x"', '  "none" = []', '  "ports" = [', '    80,', '    443,', '  ]', '}'], text = ['text = <<EOT', 'a', 'b', '', 'EOT'];
    expect(s.log[2].out).toEqual([`all = ${all[0]}`, ...all.slice(1), ...text]);
    expect(s.log[1].out.slice(s.log[1].out.indexOf('Outputs:') + 2)).toEqual(s.log[2].out);
    expect(s.log[3].out).toEqual(all);
    expect(s.log[4].out.slice(s.log[4].out.indexOf('Outputs:') + 2, -4)).toEqual(['all = {', '    "b-c"   = "x"', '    "none"  = []', '    "ports" = [', '        80,', '        443,', '    ]', '}']);
    expect(unbox(s.log[5].err).slice(0, 4)).toEqual(['Error: Unsupported value for raw output', '', 'The -raw option only supports strings, numbers, and boolean values, but', 'output value "all" is object.']);
  });
  it('is refused when somebody broke it', () => {
    expect(tf(edit(up, 'terraform.tfstate', '{ "version": 4,'), 'terraform plan').last).toMatchObject({ status: 1 });
  });
});

describe('the account', () => {
  it('must be the provider\'s region, and a VM sees its key and user data', () => {
    const wrong = tf({ ...FILES, 'main.tf': FILES['main.tf'].replace('egret-north-1', 'egret-south-9') }, INIT, 'terraform plan').last;
    expect(unbox(wrong.err)[0]).toBe('Error: the account lighthouse-dev has no region egret-south-9');
    const s = tf(up, 'ssh -o StrictHostKeyChecking=accept-new ubuntu@203.0.113.10 hostname');
    expect(s.last.out.at(-1)).toBe('web-1');
  });
  it('accepts the VM of a static IP by its name too, without a change in every plan', () => {
    const s = tf({ ...FILES, 'ip.tf': STATIC_IP.replace('egret_vm.web.id', 'egret_vm.web.name'), 'outputs.tf': '' }, INIT, APPLY, 'terraform plan');
    expect(s.state.cloud!.addresses).toEqual([{ address: '198.51.100.20', vm: 'vm-0001' }]);
    expect(summary(s.last.out)).toMatch(/^No changes/);
  });
  it('refuses new tags for a terminated VM', () => {
    expect(setTags(tf(up, 'egret vm terminate web-1').state, 'vm-0001', [['env', 'x']])).toEqual({ error: 'vm-0001 (web-1) is terminated' });
  });
  it('keeps a static IP attached to a VM that an output names by its public IP', () => {
    const s = tf(tfLab({ ...FILES, 'ip.tf': STATIC_IP }), INIT, APPLY, 'terraform plan');
    expect(s.last.out).toContain('  ~ ip = "203.0.113.10" -> "198.51.100.20"');
  });
});
