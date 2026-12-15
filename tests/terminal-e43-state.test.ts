import { describe, expect, it } from 'vitest';
import { CREATE_WEB, IMPORT } from './support/cloud-fixture';
import { unbox } from './support/terraform-fixture';
import { APPLY, DEV, FILES, idsOf, INFRA, INIT, KEYPAIR, MODULE, put, ROOT, stateLab, stateOf, summary, textOf, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43a (docs/curriculum/CLD0_E43_STATE.md §2, §5): terraform state list, mv, rm and pull, and terraform
 * import. Texts and statuses: hashicorp/terraform v1.17.3, internal/command/state_*.go and import.go.
 */
const VM = `resource "egret_vm" "web" {
  name  = "web-1"
  image = "ubuntu-24.04"
  type  = "std-2"
  key   = egret_keypair.me.name
}
`;
/** One folder whose VM is a resource of its own (no module yet). */
const FLAT = { ...MODULE, 'dev/main.tf': `${ROOT}\n${KEYPAIR}\n${VM}` };
const flat = tfs(FLAT, INIT, APPLY).state, up = tfs(FILES, INIT, APPLY).state;
const NO_STATE = ['No state file was found!', '', 'State management commands require a state file. Run this command', 'in a directory where Terraform has been run or use the -state flag', 'to point the command to a specific state location.'];
const backups = (s: typeof up) => [...s.nodes.keys()].filter(p => /terraform\.tfstate\.\d+\.backup$/.test(p)).map(p => p.slice(`${INFRA}/dev/`.length));

describe('terraform state list', () => {
  it('lists the addresses, a module\'s or one resource\'s', () => {
    const s = tfs(up, 'terraform state list', 'terraform state list module.web', 'terraform state list module.web.egret_vm.main egret_keypair.me');
    expect(s.log.map(l => l.out)).toEqual([['egret_keypair.me', 'module.web.egret_static_ip.main', 'module.web.egret_vm.main'], ['module.web.egret_static_ip.main', 'module.web.egret_vm.main'], ['module.web.egret_vm.main', 'egret_keypair.me']]);
    expect(s.log.every(l => l.status === 0 && !l.err.length)).toBe(true);
  });
  it('says what is not there', () => {
    const s = tfs(up, 'terraform state list egret_vm.web', 'terraform state list module.db', 'terraform state list egret_vm', 'cd ../prod', 'terraform state list');
    expect(unbox(s.log[0].err)).toEqual(['Error: Unknown resource', '', 'The current state contains no resource egret_vm.web. If you\'ve just added', 'this resource to the configuration, you must run "terraform apply" first to', 'create the resource\'s entry in the state.']);
    expect(unbox(s.log[1].err).slice(0, 3)).toEqual(['Error: Unknown module', '', 'The current state contains no module at module.db. If you\'ve just added']);
    expect(unbox(s.log[2].err)).toEqual(['Error: Invalid address', '', '  on  line 1:', '  (source code not available)', '', 'Resource specification must include a resource type and name.']);
    expect(s.log[4]).toEqual({ out: [], err: NO_STATE, status: 1 });
  });
});

describe('terraform state mv', () => {
  it('a resource moved into a module is not built again', () => {
    const moved = put(put(flat, 'dev/main.tf', `${ROOT}\n${KEYPAIR}\nmodule "web" {\n  source = "../modules/web"\n}\n`), 'modules/web/main.tf', `${FILES['modules/web/main.tf'].split('\nresource')[0]}\n${VM.replace('egret_keypair.me.name', '"mei-laptop"')}`);
    const files = put(put(moved, 'modules/web/variables.tf', ''), 'modules/web/outputs.tf', '');
    const s = tfs(files, INIT, 'terraform plan', 'terraform state mv egret_vm.web module.web.egret_vm.web', 'terraform plan');
    expect(summary(s.log[1].out)).toBe('Plan: 1 to add, 0 to change, 1 to destroy.');
    expect(s.log[2]).toEqual({ status: 0, err: [], out: ['Move "egret_vm.web" to "module.web.egret_vm.web"', 'Successfully moved 1 object(s).'] });
    expect(summary(s.log[3].out)).toBe('No changes. Your infrastructure matches the configuration.');
    expect(idsOf(s.state)).toEqual({ 'egret_keypair.me': 'mei-laptop', 'module.web.egret_vm.web': 'vm-0001' });
  });
  it('raises the serial by one and keeps the state as it was in a file with the time', () => {
    const s = tfs(flat, 'terraform state mv egret_vm.web egret_vm.site'), names = backups(s.state);
    expect(names).toEqual([`terraform.tfstate.${flat.clock!.now}.backup`]);
    expect(textOf(s.state, `dev/${names[0]}`)).toBe(textOf(flat, 'dev/terraform.tfstate'));
    expect(stateOf(s.state)).toMatchObject({ serial: stateOf(flat).serial + 1, lineage: stateOf(flat).lineage });
    expect(textOf(s.state, 'dev/terraform.tfstate.backup')).toBe(textOf(flat, 'dev/terraform.tfstate.backup'));
  });
  it('a dry run only says it', () => {
    const s = tfs(flat, 'terraform state mv -dry-run egret_vm.web egret_vm.site');
    expect(s.last).toEqual({ status: 0, err: [], out: ['Would move "egret_vm.web" to "egret_vm.site"'] });
    expect(s.state.nodes).toEqual(flat.nodes);
  });
  it('renames a whole module, and forgets the dependencies on what moved until the next apply', () => {
    const s = tfs(up, 'terraform state mv module.web module.site', 'terraform state list');
    expect(s.log[0].out).toEqual(['Move "module.web" to "module.site"', 'Successfully moved 1 object(s).']);
    expect(s.log[1].out).toEqual(['egret_keypair.me', 'module.site.egret_static_ip.main', 'module.site.egret_vm.main']);
    expect(stateOf(s.state).resources.map((r: { instances: { dependencies?: string[] }[] }) => r.instances[0].dependencies)).toEqual([undefined, undefined, ['egret_keypair.me']]);
    const key = tfs(up, 'terraform state mv egret_keypair.me egret_keypair.laptop').state;
    expect(stateOf(key).resources.map((r: { instances: { dependencies?: string[] }[] }) => r.instances[0].dependencies)).toEqual([undefined, undefined, undefined]);
  });
  it('refuses a source that is not there, a target that is taken, another type, and one address', () => {
    const s = tfs(up, 'terraform state mv egret_vm.x egret_vm.y', 'terraform state mv module.web.egret_vm.main egret_keypair.me', 'terraform state mv module.web egret_vm.main', 'terraform state mv module.web.egret_vm.main module.web', 'terraform state mv egret_keypair.me', 'cd ../prod', 'terraform state mv a.b c.d'), text = (i: number) => unbox(s.log[i].err).join(' ').replace(/ +/g, ' ');
    expect(text(0)).toBe('Error: Invalid source address Cannot move egret_vm.x: does not match anything in the current state.');
    expect(text(1)).toContain('Error: Invalid state move request Cannot move module.web.egret_vm.main to egret_keypair.me: resource types don\'t match.');
    expect(text(1)).toContain('Error: Invalid target address Cannot move to egret_keypair.me: there is already a resource instance at that address in the current state.');
    expect(text(2)).toBe('Error: Invalid target address Cannot move module.web to egret_vm.main: the target must also be a module.');
    expect(text(3)).toBe('Error: Invalid target address Cannot move module.web.egret_vm.main to module.web: the target must also be a resource instance.');
    expect(text(4)).toBe('Error: Required argument missing Exactly two arguments expected: the source and destination addresses.');
    expect(s.log[6].err).toEqual(NO_STATE);
    expect(s.log.filter((_, i) => i !== 5).map(l => l.status)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(backups(s.state)).toEqual([]);
    const two = tfs(put(up, 'dev/terraform.tfstate', textOf(up, 'dev/terraform.tfstate')!.replace('"module": "module.web"', '"module": "module.site"')), 'terraform state mv module.web module.site');
    expect(two.last.err).toEqual(['Error moving state: destination module already exists', '', 'Please ensure your addresses and state paths are valid. No', 'state was persisted. Your existing states are untouched.']);
  });
});

describe('terraform state rm', () => {
  it('lets go of a resource without deleting it', () => {
    const s = tfs(flat, 'terraform state rm egret_vm.web', 'terraform state list', 'egret vm list', 'terraform plan');
    expect(s.log[0]).toEqual({ status: 0, err: [], out: ['Removed egret_vm.web', 'Successfully removed 1 resource instance(s).'] });
    expect(s.log[1].out).toEqual(['egret_keypair.me']);
    expect(s.log[2].out.join('\n')).toContain('vm-0001');
    expect(summary(s.log[3].out)).toBe('Plan: 1 to add, 0 to change, 0 to destroy.');
    expect(backups(s.state)).toHaveLength(1);
  });
  it('a module at once, several addresses, and a dry run', () => {
    expect(tfs(up, 'terraform state rm module.web').last.out).toEqual(['Removed module.web.egret_static_ip.main', 'Removed module.web.egret_vm.main', 'Successfully removed 2 resource instance(s).']);
    expect(tfs(up, 'terraform state rm egret_keypair.me module.web.egret_vm.main').last.out.at(-1)).toBe('Successfully removed 2 resource instance(s).');
    const s = tfs(up, 'terraform state rm -dry-run module.web.egret_vm.main', 'terraform state rm -dry-run egret_vm.x');
    expect(s.log.map(l => l.out)).toEqual([['Would remove module.web.egret_vm.main'], ['Would have removed nothing.']]);
    expect(s.state.nodes).toEqual(up.nodes);
  });
  it('says when nothing matches', () => {
    const s = tfs(up, 'terraform state rm egret_vm.x', 'terraform state rm');
    expect(unbox(s.log[0].err).slice(0, 3)).toEqual(['Error: Invalid target address', '', 'No matching objects found. To view the available instances, use "terraform']);
    expect(unbox(s.log[1].err)).toEqual(['Error: Required argument missing', '', 'At least one address is required.']);
    expect(s.state.nodes).toEqual(up.nodes);
  });
});

describe('terraform state pull and the rest of terraform state', () => {
  it('prints the state as it is, which a redirection keeps', () => {
    const s = tfs(up, 'terraform state pull', 'terraform state pull > before.json', 'cat before.json', 'cd ../prod', 'terraform state pull');
    expect(`${s.log[0].out.join('\n')}`).toBe(`${textOf(up, 'dev/terraform.tfstate')}`);
    expect(JSON.parse(textOf(s.state, 'dev/before.json')!)).toEqual(stateOf(up));
    expect(s.log[4]).toEqual({ out: [], err: [], status: 0 });
  });
  it('without a subcommand prints its help on stderr with status 1; the ones that are not simulated are named', () => {
    const s = tfs(up, 'terraform state', 'terraform state show egret_keypair.me', 'terraform state push x', 'terraform state lst', 'terraform state list -id=x', 'terraform state list -x');
    expect(s.log[0]).toMatchObject({ status: 1, out: [] });
    expect(s.log[0].err[0]).toBe('用法：terraform state 子指令 [選項] [參數]');
    expect(s.log[1].err).toEqual(['terraform：模擬環境不支援 terraform state show（支援：list、mv、rm、pull）']);
    expect(s.log[2].err).toEqual(['terraform：模擬環境不支援 terraform state push（支援：list、mv、rm、pull）']);
    expect(s.log[3]).toMatchObject({ status: 1, out: [] });
    expect(s.log[4].err).toEqual(['terraform state list：模擬環境不支援選項 -id（支援的選項：terraform state list -help）']);
    expect(unbox(s.log[5].err)).toEqual(['Error: Failed to parse command-line flags', '', 'flag provided but not defined: -x']);
  });
  it('does not change a state that the user may not write', () => {
    const nodes = new Map(flat.nodes), path = `${INFRA}/dev/terraform.tfstate`;
    nodes.set(path, { ...nodes.get(path)!, owner: 'root' });
    const s = tfs({ ...flat, nodes }, 'terraform state rm egret_vm.web', 'terraform state mv egret_vm.web egret_vm.x');
    expect(s.log.map(l => l.status)).toEqual([1, 1]);
    expect(unbox(s.log[0].err).join('\n')).toContain('permission denied');
    expect(s.state.nodes).toEqual(nodes);
  });
});

describe('terraform import', () => {
  const lost = tfs(flat, 'rm terraform.tfstate').state;
  it('takes back what a lost state managed: the plan has no changes, and the id is the same', () => {
    const s = tfs(lost, 'terraform plan', 'terraform import egret_keypair.me mei-laptop', 'terraform import egret_vm.web vm-0001', 'terraform plan');
    expect(summary(s.log[0].out)).toBe('Plan: 2 to add, 0 to change, 0 to destroy.');
    expect(s.log[2]).toEqual({ status: 0, err: [], out: [
      'egret_vm.web: Importing from ID "vm-0001"...', 'egret_vm.web: Import prepared!', '  Prepared egret_vm for import', 'egret_vm.web: Refreshing state... [id=vm-0001]', '',
      'Import successful!', '', 'The resources that were imported are shown above. These resources are now in', 'your Terraform state and will henceforth be managed by Terraform.', '',
    ] });
    expect(summary(s.log[3].out)).toBe('No changes. Your infrastructure matches the configuration.');
    expect(idsOf(s.state)).toEqual({ 'egret_keypair.me': 'mei-laptop', 'egret_vm.web': 'vm-0001' });
  });
  it('a VM made by hand, into a module; the account does not tell its user data, so a plan would build it again', () => {
    const made = tfs(FILES, IMPORT.replace('init-web.sh', ''), CREATE_WEB.replace('init-web.sh', '../modules/web/init-web.sh').replace('web-1', 'dev-web'), 'egret vm tag dev-web env=dev', INIT).state;
    const s = tfs(made, 'terraform import egret_keypair.me mei-laptop', 'terraform import module.web.egret_vm.main vm-0001', 'terraform plan');
    expect(s.log.map(l => l.status)).toEqual([0, 0, 0]);
    expect(stateOf(s.state).resources[1]).toMatchObject({ module: 'module.web', instances: [{ attributes: { id: 'vm-0001', user_data: null } }] });
    expect(s.log[2].out).toContain('  # module.web.egret_vm.main must be replaced');
    expect(s.log[2].out).toContain('      + user_data  = <<-EOT # forces replacement');
  });
  it('needs the resource in the configuration, an object that exists, and an address that is free', () => {
    const s = tfs(lost, 'terraform import egret_vm.db vm-0001', 'terraform import module.db.egret_vm.main vm-0001', 'terraform import egret_vm.web vm-0099', 'terraform import egret_keypair.me mei-laptop', 'terraform import egret_keypair.me mei-laptop', 'terraform import egret_vm.web', 'terraform import egret_vm vm-0001');
    expect(s.log.map(l => l.status)).toEqual([1, 1, 1, 0, 1, 1, 1]);
    expect(s.log[0].err).toEqual(['Error: resource address "egret_vm.db" does not exist in the configuration.', '', 'Before importing this resource, please create its configuration in the root module. For example:', '', 'resource "egret_vm" "db" {', '  # (resource arguments)', '}', '']);
    expect(unbox(s.log[1].err)).toEqual(['Error: Import to non-existent module', '', 'module.db is not defined in the configuration. Please add configuration for', 'this module before importing into it.']);
    expect(unbox(s.log[2].err).slice(0, 4)).toEqual(['Error: Cannot import non-existent remote object', '', 'While attempting to import an existing object to "egret_vm.web", the', 'provider detected that no object exists with the given id. Only']);
    expect(s.log[2].out).toEqual(['egret_vm.web: Importing from ID "vm-0099"...', 'egret_vm.web: Import prepared!', '  Prepared egret_vm for import', 'egret_vm.web: Refreshing state... [id=vm-0099]']);
    expect(unbox(s.log[4].err).slice(0, 4)).toEqual(['Error: Resource already managed by Terraform', '', 'Terraform is already managing a remote object for egret_keypair.me. To', 'import to this address you must first remove the existing object from the']);
    expect(unbox(s.log[5].err)).toEqual(['Error: Wrong number of arguments', '', 'The import command expects two arguments: ADDR and ID.']);
    expect(unbox(s.log[6].err)[0]).toBe('Error: Invalid address');
    const whole = tfs(lost, 'terraform import module.web vm-0001').last;
    expect(unbox(whole.err)).toEqual(['Error: Invalid address', '', '  on <import-address> line 1:', '   1: module.web', '', 'A resource instance address is required here. The module path must be', 'followed by a resource instance specification.']);
    expect(whole.out).toEqual(['For information on valid syntax, see:', 'https://developer.hashicorp.com/terraform/cli/state/resource-addressing']);
  });
  it('needs init, the variables\' values and .tf files, like a plan', () => {
    expect(unbox(tfs(FLAT, 'terraform import egret_keypair.me mei-laptop').last.err)[0]).toBe('Error: Inconsistent dependency lock file');
    const ask = { ...FLAT, 'dev/v.tf': 'variable "x" {}\n' };
    expect(unbox(tfs(ask, INIT, 'terraform import egret_keypair.me mei-laptop').last.err)[0]).toBe('Error: No value for required variable');
    expect(tfs(ask, IMPORT, INIT, 'terraform import -var x=1 egret_keypair.me mei-laptop').last.status).toBe(0);
    expect(unbox(tfs(stateLab({ 'dev/readme.txt': '' }), 'terraform import egret_vm.web vm-0001').last.err)[0]).toBe('Error: No Terraform configuration files');
  });
  it('is part of a round trip: rm, then import, leaves the same plan', () => {
    const s = tfs(flat, 'terraform state rm egret_vm.web', 'terraform import egret_vm.web vm-0001', 'terraform plan');
    expect(summary(s.last.out)).toBe('No changes. Your infrastructure matches the configuration.');
    expect(DEV['dev/outputs.tf']).toContain('module.web');
  });
});
