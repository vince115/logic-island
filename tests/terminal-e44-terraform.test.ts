import { describe, expect, it } from 'vitest';
import { cloudReachFailure } from '@/lib/terminal/egret-reach';
import { unbox } from './support/terraform-fixture';
import { APPLY, idsOf, INIT, put, ROOT, stateLab, stateOf, summary, tfs } from './support/terraform-state-fixture';
import { BALANCER, DATABASE, host, net, NETWORK, networkLab, rule, TIERS, ZONE_A } from './support/network-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §3): the six resources of the tf-network profile and the new
 * arguments of egret_vm — created, changed, replaced and destroyed through the account; sets; what the account refuses;
 * and that nothing of it exists below the profile.
 */
const PLAN = 'terraform plan';
const only = (tf: string) => ({ 'net/main.tf': ROOT, 'net/x.tf': tf });
const errors = (tf: string, ...more: string[]) => unbox(net(only(tf), INIT, ...more.length ? more : ['terraform validate']).last.err);
/** The plan's lines of one resource. */
const planned = (out: readonly string[], address: string) => { const from = out.findIndex(l => l.startsWith(`  # ${address} `)); return out.slice(from, out.indexOf('    }', from) + 1); };
const built = net(networkLab(TIERS), INIT, APPLY);
const changed = (files: Readonly<Record<string, string>>, ...commands: string[]) => net(Object.entries(files).reduce((s, [k, v]) => put(s, k, v), built.state), ...commands);
const replaced = (name: keyof typeof TIERS, from: string | RegExp, to: string, ...commands: string[]) => { const now = TIERS[name].replace(from, to); expect(now).not.toBe(TIERS[name]); return changed({ [name]: now }, ...commands); };

describe('three tiers from Terraform files', () => {
  it('apply builds everything, dependencies first, and a second plan has nothing to do', () => {
    expect(built.last.err).toEqual([]);
    expect(built.last.out.filter(l => l.startsWith('Plan: ') || l.startsWith('Apply complete'))).toEqual(['Plan: 17 to add, 0 to change, 0 to destroy.', 'Apply complete! Resources: 17 added, 0 changed, 0 destroyed.']);
    const order = built.last.out.filter(l => l.includes('Creation complete')).map(l => l.split(':')[0]), at = (x: string) => order.indexOf(x);
    expect(at('egret_network.main')).toBe(0);
    expect(at('egret_database.main')).toBeLessThan(at('egret_vm.app_a')); // the host's script needs the endpoint
    expect(at('egret_vm.app_b')).toBeLessThan(at('egret_load_balancer.main'));
    expect(built.last.out.slice(-1)).toEqual(['address = "203.0.113.10"']);
    expect(summary(net(built.state, PLAN).last.out)).toBe('No changes. Your infrastructure matches the configuration.');
    expect(net(built.state, 'ssh x true').state.cloud!.vms.map(v => v.privateIp)).toEqual(['10.40.8.4', '10.40.12.4']);
  });
  it('is what the check cloud-reach wants', () => {
    const reach = (to: string, port: number, from: string[] | 'anywhere') => cloudReachFailure({ kind: 'cloud-reach', to, port, from }, built.state);
    expect([reach('lb-prod', 443, 'anywhere'), reach('app-a', 8080, ['lb-prod']), reach('app-b', 8080, ['lb-prod']), reach('db-prod', 5432, ['app-a', 'app-b'])]).toEqual([null, null, null, null]);
  });
  it('destroy takes everything away in the opposite order', () => {
    const s = net(built.state, 'terraform destroy -auto-approve'), order = s.last.out.filter(l => l.includes('Destruction complete')).map(l => l.split(':')[0]);
    expect(s.last).toMatchObject({ err: [], status: 0 });
    expect(order).toHaveLength(17);
    expect(order.at(-1)).toBe('egret_network.main');
    expect(order.indexOf('egret_load_balancer.main')).toBeLessThan(order.indexOf('egret_vm.app_a'));
    const { last, ...left } = s.state.cloud!.networks!;
    expect(left).toEqual({ networks: [], subnets: [], groups: [], rules: [], balancers: [], databases: [] });
    expect(last.networks).toBe(1);
    const again = net(s.state, APPLY);
    expect(again.state.cloud!.networks!.networks[0].id).toBe('net-0002'); // ids are not used again
  });
  it('the password is hidden in what Terraform prints and stands in the state', () => {
    for (const command of [PLAN, APPLY]) expect(net(networkLab(TIERS), INIT, command).last.out.join('\n')).not.toContain('FAKE-lighthouse');
    expect(planned(net(networkLab(TIERS), INIT, PLAN).last.out, 'egret_database.main')).toContain('      + password        = (sensitive value)');
    expect(JSON.stringify(stateOf(built.state, 'net'))).toContain('FAKE-lighthouse');
    // Without sensitive on the variable, too: the provider marks the attribute itself.
    const plain = net({ ...TIERS, 'net/variables.tf': 'variable "db_password" {\n  type = string\n}\n' }, INIT, APPLY, 'terraform show', 'egret db list');
    expect(plain.log.slice(1).flatMap(l => l.out).join('\n')).not.toContain('FAKE-');
    expect(plain.log[2].out).toContain('    password        = (sensitive value)');
  });
  it('a saved plan is applied as it was made', () => {
    const s = net(networkLab({ ...TIERS, 'net/more.tf': 'output "where" {\n  value = egret_vm.app_a.subnet\n}\n' }), INIT, `${PLAN} -out=tfplan`, 'terraform apply tfplan');
    expect(s.last.err).toEqual([]);
    expect(s.last.out).toContain('Apply complete! Resources: 17 added, 0 changed, 0 destroyed.');
    expect(s.last.out.at(-1)).toMatch(/^where = "subnet-000\d"$/);
  });
  it('works in a module, with the groups as outputs', () => {
    const child = { 'modules/network/main.tf': `terraform {\n  required_providers {\n    egret = {\n      source = "registry.example/shirasagi/egret"\n    }\n  }\n}\n\n${NETWORK}`, 'modules/network/outputs.tf': 'output "app_subnet" {\n  value = egret_subnet.app_a.id\n}\n\noutput "app_groups" {\n  value = [egret_security_group.app.id]\n}\n' };
    const root = `${ROOT}\nmodule "network" {\n  source = "../modules/network"\n}\n\n${host('app_a', 'app_a').replace('egret_subnet.app_a.id', 'module.network.app_subnet').replace('[egret_security_group.app.id]', 'module.network.app_groups').replace(/ {2}user_data.*\n/, '')}`;
    const s = net({ ...child, 'net/main.tf': root }, INIT, APPLY, PLAN);
    expect(s.log[1].err).toEqual([]);
    expect(s.log[1].out).toContain('Apply complete! Resources: 14 added, 0 changed, 0 destroyed.');
    expect(summary(s.last.out)).toContain('No changes.');
  });
});

describe('what a change does', () => {
  it('a rule: any change makes it again', () => {
    const s = replaced('net/network.tf', '"0.0.0.0/0"', '"203.0.113.0/24"', APPLY, 'egret sg list');
    expect(planned(s.log[0].out, 'egret_ingress_rule.lb_https')).toEqual([
      '  # egret_ingress_rule.lb_https must be replaced', '-/+ resource "egret_ingress_rule" "lb_https" {', '      ~ cidr           = "0.0.0.0/0" -> "203.0.113.0/24" # forces replacement',
      '      ~ id             = "rule-0003" -> (known after apply)', '        # (2 unchanged attributes hidden)', '    }']);
    expect(s.last.out).toContain('rule-0004  sg-lb   lighthouse  443   203.0.113.0/24');
  });
  it('a host: another group in place, another subnet makes it again', () => {
    const groups = changed({ 'net/hosts.tf': TIERS['net/hosts.tf'].replace('[egret_security_group.app.id]', '[egret_security_group.app.id, egret_security_group.db.id]') }, APPLY, PLAN);
    const { app, db } = { app: idsOf(built.state, 'net')['egret_security_group.app'], db: idsOf(built.state, 'net')['egret_security_group.db'] };
    expect(planned(groups.log[0].out, 'egret_vm.app_a')).toEqual([
      '  # egret_vm.app_a will be updated in-place', '  ~ resource "egret_vm" "app_a" {', '        id              = "vm-0001"', '        name            = "app-a"',
      '      ~ security_groups = [', `          + "${db}",`, '            # (1 unchanged element hidden)', '        ]', '        # (8 unchanged attributes hidden)', '    }']);
    expect(groups.state.cloud!.vms[0].groups).toEqual([app, db].sort());
    expect(summary(groups.last.out)).toContain('No changes.');
    const moved = replaced('net/hosts.tf', 'egret_subnet.app_a.id', 'egret_subnet.app_b.id', PLAN);
    expect(summary(moved.last.out)).toBe('Plan: 1 to add, 1 to change, 1 to destroy.'); // the load balancer's target changes
    expect(planned(moved.last.out, 'egret_load_balancer.main')).toEqual([
      '  # egret_load_balancer.main will be updated in-place', '  ~ resource "egret_load_balancer" "main" {', '        id              = "lb-0001"', '        name            = "lb-prod"',
      '      ~ targets         = [', '          - "vm-0001",', '          - "vm-0002",', '        ] -> (known after apply)', '        # (4 unchanged attributes hidden)', '    }']);
  });
  it('a bigger type for a host in a private subnet: there is no public address that could change', () => {
    const s = replaced('net/hosts.tf', /type( +)= "std-2"/, 'type$1= "std-4"', PLAN), lines = planned(s.last.out, 'egret_vm.app_a');
    expect(lines).toContain('      ~ type            = "std-2" -> "std-4"');
    expect(lines.join()).not.toContain('public_ip');
  });
  it('a database: type, zones and backups in place; encryption makes it again, and it is a new one', () => {
    const inPlace = replaced('net/hosts.tf', /type {12}= "db-std-2"([^}]*)multi_zone {6}= true([^}]*)= 7/, 'type            = "db-micro-1"$1multi_zone      = false$2= 1', APPLY);
    expect(inPlace.last.out).toContain('Apply complete! Resources: 0 added, 1 changed, 0 destroyed.');
    expect(inPlace.state.cloud!.networks!.databases).toEqual([{ ...built.state.cloud!.networks!.databases[0], type: 'db-micro-1', multiZone: false, backupDays: 1 }]);
    const again = replaced('net/hosts.tf', 'encrypted       = true', 'encrypted       = false', PLAN, 'sleep 60', APPLY);
    expect(planned(again.log[0].out, 'egret_database.main')).toContain('      ~ encrypted       = true -> false # forces replacement');
    expect(again.state.cloud!.networks!.databases[0].id).toBe('db-0002');
    expect(again.state.cloud!.networks!.databases[0].created).toBeGreaterThan(built.state.cloud!.networks!.databases[0].created);
  });
  it('another password changes in place without being printed', () => {
    const s = changed({ 'net/terraform.tfvars': 'db_password = "FAKE-other"\n' }, APPLY, PLAN);
    expect(planned(s.log[0].out, 'egret_database.main')).toContain('      ~ password        = (sensitive value)');
    expect(s.log[0].out.join('\n')).not.toContain('FAKE-');
    expect(summary(s.last.out)).toContain('No changes.');
  });
  it('a load balancer: hosts and port in place, its subnets make it again', () => {
    const s = replaced('net/hosts.tf', /targets.*\n {2}target_port {5}= 8080/, 'targets         = [egret_vm.app_b.id]\n  target_port     = 80', APPLY);
    expect(planned(s.last.out, 'egret_load_balancer.main')).toEqual([
      '  # egret_load_balancer.main will be updated in-place', '  ~ resource "egret_load_balancer" "main" {', '        id              = "lb-0001"', '        name            = "lb-prod"',
      '      ~ target_port     = 8080 -> 80', '      ~ targets         = [', '          - "vm-0001",', '            # (1 unchanged element hidden)', '        ]', '        # (3 unchanged attributes hidden)', '    }']);
    expect(s.state.cloud!.networks!.balancers[0]).toMatchObject({ id: 'lb-0001', address: '203.0.113.10', targets: ['vm-0002'], port: 80 });
    const renamed = replaced('net/hosts.tf', '"lb-prod"', '"lb-live"', PLAN);
    expect(planned(renamed.last.out, 'egret_load_balancer.main')).toContain('      ~ name            = "lb-prod" -> "lb-live" # forces replacement');
    const third = 'resource "egret_subnet" "public_c" {\n  network = egret_network.main.id\n  name    = "public-c"\n  cidr    = "10.40.2.0/24"\n  zone    = "egret-north-1c"\n  public  = true\n}\n';
    const more = net(put(put(built.state, 'net/c.tf', third), 'net/hosts.tf', TIERS['net/hosts.tf'].replace('egret_subnet.public_b.id]', 'egret_subnet.public_b.id, egret_subnet.public_c.id]')), APPLY);
    expect(planned(more.last.out, 'egret_load_balancer.main')[0]).toBe('  # egret_load_balancer.main must be replaced');
    expect(more.state.cloud!.networks!.balancers).toEqual([expect.objectContaining({ id: 'lb-0002', subnets: ['subnet-0005', 'subnet-0006', 'subnet-0007'] })]);
  });
  it('a network or a subnet: everything in it goes first', () => {
    const s = replaced('net/network.tf', '"10.40.20.0/26"', '"10.40.21.0/26"', APPLY, PLAN);
    expect(s.log[0]).toMatchObject({ err: [], status: 0 });
    expect(planned(s.log[0].out, 'egret_database.main').join('\n')).toContain('] -> (known after apply) # forces replacement');
    expect(summary(s.last.out)).toContain('No changes.');
  });
  it('a group that is renamed cannot go while hosts still have it, as in a real cloud', () => {
    const s = replaced('net/network.tf', '"sg-app"', '"sg-web"', APPLY);
    expect(unbox(s.last.err).join(' ').replace(/ +/g, ' ')).toContain('destroying egret_security_group.app: sg-0001 (sg-app) is still used by vm-0001 (app-a) and by vm-0002 (app-b)');
    expect(s.last.status).toBe(1);
  });
});

describe('sets', () => {
  it('order and repeated values are no change', () => {
    const s = replaced('net/hosts.tf', '[egret_vm.app_a.id, egret_vm.app_b.id]', '[egret_vm.app_b.id, egret_vm.app_a.id, egret_vm.app_b.id]', PLAN);
    expect(summary(s.last.out)).toBe('No changes. Your infrastructure matches the configuration.');
  });
  it('one unknown value makes the whole set unknown, and a text is no set', () => {
    const out = net(networkLab(TIERS), INIT, PLAN).last.out;
    expect(planned(out, 'egret_load_balancer.main')).toContain('      + targets         = (known after apply)');
    expect(errors(BALANCER.replace(/targets .*\n/, 'targets = "vm-0001"\n').replace(/egret_\w+\.\w+\.id/g, '"x"')).join('\n')).toContain('Inappropriate value for attribute "targets": set of string required.');
  });
  it('terraform show and the state have them sorted', () => {
    const s = net(built.state, 'terraform show');
    expect(s.last.out).toEqual(expect.arrayContaining(['    targets         = [', '        "vm-0001",', '        "vm-0002",', '    ]']));
  });
});

describe('what is refused', () => {
  it('a rule with no source or two: known before anything is asked of the account', () => {
    const bare = (more: string) => errors(`resource "egret_ingress_rule" "x" {\n  security_group = "sg-0001"\n  port           = 443\n${more}}\n`).join(' ').replace(/ +/g, ' ');
    expect(bare('')).toContain('Error: Invalid Attribute Combination');
    expect(bare('')).toContain('No attribute specified when one (and only one) of [cidr,source_group] is required');
    expect(bare('  cidr         = "0.0.0.0/0"\n  source_group = "sg-0002"\n')).toContain('2 attributes specified when one (and only one) of [cidr,source_group] is required');
    expect(bare('  cidr         = "0.0.0.0/0"\n  source_group = null\n')).toBe('');
  });
  it('when the value is only known with the plan, the plan says it', () => {
    const tf = 'variable "from" {\n  type = string\n}\n\nresource "egret_ingress_rule" "x" {\n  security_group = "sg-0001"\n  port           = 443\n  cidr           = var.from\n  source_group   = "sg-0002"\n}\n';
    const s = net(only(tf), INIT, 'terraform validate', "terraform plan -var 'from=0.0.0.0/0'");
    expect(s.log[1].status).toBe(0);
    expect(unbox(s.last.err).join(' ').replace(/ +/g, ' ')).toContain('2 attributes specified when one (and only one) of [cidr,source_group] is required');
  });
  it('with a group that does not exist yet, only the account can tell', () => {
    const s = net(only(`${NETWORK}\n${rule('both', 'db', 22, 'app').replace('}', '  cidr           = "0.0.0.0/0"\n}')}`), INIT, 'terraform validate', APPLY);
    expect(s.log[1].status).toBe(0);
    expect(unbox(s.last.err).join(' ').replace(/ +/g, ' ')).toContain('creating the ingress rule of sg-0002 for port 22: a rule has one source');
    expect(s.last.out.join('\n')).toContain('egret_ingress_rule.db_postgres: Creation complete'); // the others are there
  });
  it.each([
    ['the range of a subnet', NETWORK.replace('"10.40.20.64/26"', '"10.40.20.0/24"'), 'creating the subnet db-b: 10.40.20.0/24 overlaps the subnet db-a (10.40.20.0/26)'],
    ['a zone of another region', NETWORK.replace(ZONE_A, 'egret-central-1a'), 'creating the subnet public-a: no zone egret-central-1a in egret-north-1'],
    ['a network range', NETWORK.replace('10.40.0.0/16', '10.40.0.0/12'), 'creating the network lighthouse: 10.40.0.0/12 is not the start of its range; the network address is 10.32.0.0/12'],
  ])('%s', (_what, tf, why) => { expect(errors(tf, APPLY).join(' ').replace(/ +/g, ' ')).toContain(why); });
  it('one resource that fails stops only what needs it: the rest of the three tiers is built', () => {
    const s = net({ ...TIERS, 'net/terraform.tfvars': 'db_password = "hunter2"\n' }, INIT, APPLY, 'terraform state list', PLAN);
    expect(s.log[1].status).toBe(1);
    expect(unbox(s.log[1].err).join(' ')).toContain('creating the database db-prod: the password must start with FAKE-');
    const there = s.log[2].out, waits = ['egret_database.main', 'egret_vm.app_a', 'egret_vm.app_b', 'egret_load_balancer.main'];
    expect(there).toHaveLength(17 - waits.length); // the hosts' script needs the endpoint, the load balancer needs the hosts
    for (const address of waits) expect(there).not.toContain(address);
    expect(summary(s.last.out)).toBe('Plan: 4 to add, 0 to change, 0 to destroy.');
  });
  it('a password that is not made up, and IPv6', () => {
    expect(changed({ 'net/terraform.tfvars': 'db_password = "hunter2"\n' }, APPLY).last.err.join('')).toContain('the password must start with FAKE-');
    expect(errors(NETWORK.replace('"0.0.0.0/0"', '"::/0"'), APPLY).join('')).toContain('模擬環境只有 IPv4');
  });
  it('missing and unknown arguments, as for every resource', () => {
    const out = errors('resource "egret_database" "x" {\n  name   = "db"\n  engine = "postgres"\n}\n').join('\n');
    for (const name of ['type', 'subnets', 'security_groups', 'password']) expect(out).toContain(`The argument "${name}" is required, but no definition was found.`);
    expect(out).toContain('An argument named "engine" is not expected here.');
  });
});

describe('changes made outside, and import', () => {
  it('a rule that was deleted outside is planned again', () => {
    const gone = { ...built.state, cloud: { ...built.state.cloud!, networks: { ...built.state.cloud!.networks!, rules: built.state.cloud!.networks!.rules.slice(1) } } };
    expect(summary(net(gone, PLAN).last.out)).toBe('Plan: 1 to add, 0 to change, 0 to destroy.');
    const saved = net(built.state, `${PLAN} -destroy -out=tfplan`).state; // a saved plan does not look again: what is gone is gone
    expect(net({ ...saved, cloud: gone.cloud }, 'terraform apply tfplan').last).toMatchObject({ err: [], status: 0 });
  });
  it('a network that is there can be imported', () => {
    const s = net(built.state, 'terraform state rm egret_network.main', 'terraform import egret_network.main net-0001', PLAN);
    expect(s.log[1]).toMatchObject({ err: [], status: 0 });
    expect(summary(s.last.out)).toContain('No changes.');
  });
});

describe('below the profile', () => {
  it('none of the six resources and neither argument of the VM is known', () => {
    const below = tfs(stateLab({ 'dev/main.tf': `${ROOT}\n${NETWORK}\n${BALANCER}\n${DATABASE}\n${host('app_a', 'app_a')}` }), INIT, 'terraform validate');
    const text = unbox(below.last.err).join(' ').replace(/ +/g, ' ');
    for (const type of ['network', 'subnet', 'security_group', 'ingress_rule', 'load_balancer', 'database']) expect(text).toContain(`does not support resource type "egret_${type}"`);
    expect(text).toContain('An argument named "subnet" is not expected here.');
    expect(text).toContain('An argument named "security_groups" is not expected here.');
  });
  it('a VM without the new arguments plans the same lines in both profiles, two more hidden ones apart', () => {
    const files = (dir: string) => ({ [`${dir}/main.tf`]: `${ROOT}\nresource "egret_vm" "web" {\n  name  = "web-1"\n  image = "ubuntu-24.04"\n  type  = "std-2"\n}\n` });
    expect(net(files('net'), INIT, PLAN).log).toEqual(tfs(files('dev'), INIT, PLAN).log);
  });
});
