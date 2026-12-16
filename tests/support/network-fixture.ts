import type { TerminalMachine } from '@/lib/terminal/lesson';
import { machineState } from '@/lib/terminal/lesson';
import { TF_NETWORK_PROFILE } from '@/lib/terminal/shell';
import { createVm, type Op } from '@/lib/terminal/egret-account';
import { createBalancer, createDatabase, createGroup, createNetwork, createRule, createSubnet } from '@/lib/terminal/egret-network';
import type { FsState } from '@/lib/terminal/fs';
import { cloudLab, session } from './cloud-fixture';
import { INFRA, ROOT } from './terraform-state-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md): the E41 laptop in the tf-network profile; a three-tier network
 * built step by step through the account's own operations; and the same thing as .tf files in ~/infra/net.
 */
export const ZONE_A = 'egret-north-1a', ZONE_B = 'egret-north-1b';
export function networkLab(files: Readonly<Record<string, string>> = {}, cloud: TerminalMachine['cloud'] = cloudLab.cloud): TerminalMachine {
  const dirs = new Set(['net', ...Object.keys(files).flatMap(f => f.split('/').slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join('/')))]);
  return {
    ...cloudLab, id: 'cld-44', profile: 'tf-network', cwd: `${INFRA}/net`, cloud,
    files: [...cloudLab.files!, ...[INFRA, ...[...dirs].sort().map(d => `${INFRA}/${d}`)].map(path => ({ path, kind: 'dir' as const, mode: 0o755, owner: 'mei' })),
      ...Object.entries(files).map(([name, content]) => ({ path: `${INFRA}/${name}`, kind: 'file' as const, mode: 0o644, owner: 'mei', content }))],
  };
}
/** Runs commands in ~/infra/net, from files, a lab or a state. */
export const net = (from: Readonly<Record<string, string>> | TerminalMachine | FsState, ...commands: string[]) =>
  session('nodes' in from || Array.isArray((from as TerminalMachine).files) ? from as FsState | TerminalMachine : networkLab(from as Readonly<Record<string, string>>), TF_NETWORK_PROFILE, ...commands);

/** An account that is changed step by step; ok: the step has to succeed and gives its id, no: it has to be refused and gives the reason. */
export function account(state: FsState = machineState(networkLab())) {
  let s = state;
  const ok = (r: Op<{ id: string }>) => { if ('error' in r) throw new Error(r.error); s = r.state; return r.id; };
  const a = {
    get state() { return s; }, set state(x: FsState) { s = x; },
    ok: (go: (s: FsState) => Op<{ id: string }>) => ok(go(s)),
    done: (go: (s: FsState) => Op) => { const r = go(s); if ('error' in r) throw new Error(r.error); s = r.state; },
    no: (go: (s: FsState) => Op) => { const r = go(s); if (!('error' in r)) throw new Error('the account did not refuse it'); return r.error; },
    network: (name: string, cidr: string) => ok(createNetwork(s, { name, cidr })),
    subnet: (network: string, name: string, cidr: string, zone = ZONE_A, open = false) => ok(createSubnet(s, { network, name, cidr, zone, public: open })),
    group: (network: string, name: string) => ok(createGroup(s, { network, name })),
    rule: (group: string, port: number, from: string) => ok(createRule(s, { group, port, ...from.startsWith('sg-') ? { source: from } : { cidr: from } })),
    vm: (name: string, subnet?: string, groups: string[] = []) => { const r = createVm(s, { name, image: 'ubuntu-24.04', type: 'std-2', ...subnet ? { subnet, groups } : {} }, TF_NETWORK_PROFILE); return ok('error' in r ? r : { state: r.state, id: r.vm.id }); },
    balancer: (name: string, subnets: string[], groups: string[], targets: string[] = [], port = 8080) => ok(createBalancer(s, { name, subnets, groups, targets, port })),
    database: (name: string, subnets: string[], groups: string[], more: Partial<Parameters<typeof createDatabase>[1]> = {}) => ok(createDatabase(s, { name, type: 'db-std-2', subnets, groups, password: 'FAKE-lighthouse', multiZone: false, encrypted: true, backupDays: 7, ...more })),
  };
  return a;
}
/** Three tiers in two zones: a load balancer open to everyone, two app hosts that only it reaches, a database that only they reach. */
export function threeTiers(state?: FsState) {
  const a = account(state), n = a.network('lighthouse', '10.40.0.0/16');
  const subnets = {
    publicA: a.subnet(n, 'public-a', '10.40.0.0/24', ZONE_A, true), publicB: a.subnet(n, 'public-b', '10.40.1.0/24', ZONE_B, true),
    appA: a.subnet(n, 'app-a', '10.40.8.0/22', ZONE_A), appB: a.subnet(n, 'app-b', '10.40.12.0/22', ZONE_B),
    dbA: a.subnet(n, 'db-a', '10.40.20.0/26', ZONE_A), dbB: a.subnet(n, 'db-b', '10.40.20.64/26', ZONE_B),
  };
  const groups = { lb: a.group(n, 'sg-lb'), app: a.group(n, 'sg-app'), db: a.group(n, 'sg-db') };
  return { a, n, subnets, groups };
}

/** The same three tiers as Terraform files: network.tf (with the groups and rules) and hosts.tf (load balancer, hosts, database). */
const subnet = (key: string, cidr: string, zone: string, open: boolean) => `resource "egret_subnet" "${key}" {
  network = egret_network.main.id
  name    = "${key.replace('_', '-')}"
  cidr    = "${cidr}"
  zone    = "${zone}"
${open ? '  public  = true\n' : ''}}
`;
const group = (key: string) => `resource "egret_security_group" "${key}" {
  network = egret_network.main.id
  name    = "sg-${key}"
}
`;
export const rule = (key: string, of: string, port: number, from: string) => `resource "egret_ingress_rule" "${key}" {
  security_group = egret_security_group.${of}.id
  port           = ${port}
  ${from.includes('/') ? `cidr           = "${from}"` : `source_group   = egret_security_group.${from}.id`}
}
`;
export const NETWORK = [
  `resource "egret_network" "main" {\n  name = "lighthouse"\n  cidr = "10.40.0.0/16"\n}\n`,
  subnet('public_a', '10.40.0.0/24', ZONE_A, true), subnet('public_b', '10.40.1.0/24', ZONE_B, true), subnet('app_a', '10.40.8.0/22', ZONE_A, false), subnet('app_b', '10.40.12.0/22', ZONE_B, false),
  subnet('db_a', '10.40.20.0/26', ZONE_A, false), subnet('db_b', '10.40.20.64/26', ZONE_B, false), group('lb'), group('app'), group('db'),
  rule('lb_https', 'lb', 443, '0.0.0.0/0'), rule('app_http', 'app', 8080, 'lb'), rule('db_postgres', 'db', 5432, 'app'),
].join('\n');
export const host = (key: string, at: string) => `resource "egret_vm" "${key}" {
  name            = "${key.replace('_', '-')}"
  image           = "ubuntu-24.04"
  type            = "std-2"
  subnet          = egret_subnet.${at}.id
  security_groups = [egret_security_group.app.id]
  user_data       = "#!/bin/bash\\necho \${egret_database.main.endpoint} > /etc/lighthouse.conf\\n"
}
`;
export const BALANCER = `resource "egret_load_balancer" "main" {
  name            = "lb-prod"
  subnets         = [egret_subnet.public_a.id, egret_subnet.public_b.id]
  security_groups = [egret_security_group.lb.id]
  targets         = [egret_vm.app_a.id, egret_vm.app_b.id]
  target_port     = 8080
}
`;
export const DATABASE = `resource "egret_database" "main" {
  name            = "db-prod"
  type            = "db-std-2"
  subnets         = [egret_subnet.db_a.id, egret_subnet.db_b.id]
  security_groups = [egret_security_group.db.id]
  password        = var.db_password
  multi_zone      = true
  encrypted       = true
  backup_days     = 7
}
`;
export const TIERS: Readonly<Record<string, string>> = {
  'net/main.tf': ROOT, 'net/network.tf': NETWORK, 'net/hosts.tf': [host('app_a', 'app_a'), host('app_b', 'app_b'), BALANCER, DATABASE].join('\n'),
  'net/variables.tf': 'variable "db_password" {\n  type      = string\n  sensitive = true\n}\n', 'net/terraform.tfvars': 'db_password = "FAKE-lighthouse"\n',
  'net/outputs.tf': 'output "address" {\n  value = egret_load_balancer.main.address\n}\n',
};
