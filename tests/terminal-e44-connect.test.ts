import { describe, expect, it } from 'vitest';
import { createVm } from '@/lib/terminal/egret-account';
import { setGroups } from '@/lib/terminal/egret-network';
import { TF_NETWORK_PROFILE } from '@/lib/terminal/shell';
import { machineState } from '@/lib/terminal/lesson';
import { IMPORT, NGINX_INIT, SSH } from './support/cloud-fixture';
import { account, net, networkLab, threeTiers, ZONE_A } from './support/network-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §4–§5): ssh, curl, nc and ping to a VM in a subnet follow the same
 * function as the check cloud-reach; load balancers and databases pass no traffic on and say so; egret's commands that
 * only read: sg list, db list, vm show and billing.
 */
/** Three tiers with a bastion in a public subnet; the hosts have the learner's key and run nginx. */
function started() {
  const t = threeTiers(net(machineState(networkLab()), IMPORT).state), { a, subnets, groups } = t;
  const vm = (name: string, subnet: string, attached: string[]) => a.ok(s => { const r = createVm(s, { name, image: 'ubuntu-24.04', type: 'std-2', key: 'mei-laptop', userData: NGINX_INIT, subnet, groups: attached }, TF_NETWORK_PROFILE); return 'error' in r ? r : { state: r.state, id: r.vm.id }; });
  const bastion = a.group(t.n, 'sg-bastion');
  return { ...t, bastion, vms: { bastion: vm('bastion', subnets.publicA, [bastion]), app: vm('app-a-1', subnets.appA, [groups.app]) } };
}
const statuses = (s: ReturnType<typeof net>) => s.log.map(l => l.status);

describe('connections from the learner\'s computer', () => {
  it('reach a VM in a public subnet only on the ports a rule opens', () => {
    const { a, bastion } = started(), tries = ['curl -s -m 2 http://203.0.113.10/', `${SSH} ubuntu@203.0.113.10 hostname`, 'nc -zv -w 2 203.0.113.10 22', 'ssh-keyscan 203.0.113.10', 'ping -c 1 203.0.113.10'];
    const before = net(a.state, ...tries);
    expect(statuses(before)).toEqual([28, 255, 1, 1, 1]);
    expect(before.log[1].err).toEqual(['ssh: connect to host 203.0.113.10 port 22: Connection timed out']);
    a.rule(bastion, 22, '0.0.0.0/0');
    const after = net(a.state, ...tries);
    expect(statuses(after)).toEqual([28, 0, 0, 0, 1]); // 80 has no rule; a rule is for one TCP port, so ping still has none
    expect(after.log[1].out).toEqual(['bastion']);
    a.rule(bastion, 80, '0.0.0.0/0');
    expect(net(a.state, tries[0]).last.out.join()).toContain('lighthouse web-1');
  });
  it('a rule for the private addresses is none for them, and a rule for half of the Internet does not count', () => {
    for (const cidr of ['10.0.0.0/8', '192.168.0.0/16', '0.0.0.0/1']) {
      const { a, bastion } = started();
      a.rule(bastion, 22, cidr);
      expect(net(a.state, `${SSH} ubuntu@203.0.113.10 hostname`).last.status, cidr).toBe(255);
    }
  });
  it('never reach a private address', () => {
    const { a, groups } = started();
    a.rule(groups.app, 22, '0.0.0.0/0');
    const s = net(a.state, `${SSH} ubuntu@10.40.8.4 hostname`, 'curl -s -m 2 http://10.40.8.4/');
    expect(statuses(s)).toEqual([255, 28]);
  });
});

describe('connections between the VMs', () => {
  const from = (command: string) => `ssh ubuntu@203.0.113.10 '${command}'`;
  it('use the private address and the group the VM has', () => {
    const { a, bastion, groups, vms } = started();
    a.rule(bastion, 22, '0.0.0.0/0');
    const first = net(a.state, `${SSH} ubuntu@203.0.113.10 hostname`);
    expect(net(first.state, from('curl -s -m 2 http://10.40.8.4/')).last.status).toBe(28);
    a.state = first.state;
    a.rule(groups.app, 80, bastion);
    expect(net(a.state, from('curl -s -m 2 http://10.40.8.4/')).last.out.join()).toContain('lighthouse web-1');
    a.done(s => setGroups(s, vms.app, [])); // the rule is right, the host does not have the group any more
    expect(net(a.state, from('curl -s -m 2 http://10.40.8.4/')).last.status).toBe(28);
  });
  it('do not cross networks, even when both use the same addresses', () => {
    const { a, bastion } = started();
    a.rule(bastion, 22, '0.0.0.0/0');
    const other = a.network('staging', '10.40.0.0/16'), open = a.group(other, 'open'), app = a.subnet(other, 'app-a', '10.40.8.0/22');
    a.rule(open, 80, '0.0.0.0/0');
    a.ok(s => { const r = createVm(s, { name: 'staging-1', image: 'ubuntu-24.04', type: 'std-2', userData: NGINX_INIT.replace('web-1', 'staging'), subnet: app, groups: [open] }, TF_NETWORK_PROFILE); return 'error' in r ? r : { state: r.state, id: r.vm.id }; });
    const s = net(a.state, `${SSH} ubuntu@203.0.113.10 'curl -s -m 2 http://10.40.8.4/'`);
    expect(s.last).toMatchObject({ status: 28, out: [] }); // production's app-a-1 has that address, and no rule for 80; staging's has one
  });
  it('each network has its own 10.40.8.4, whichever was there first', () => {
    const a = account(net(machineState(networkLab()), IMPORT).state), site = (name: string) => {
      const n = a.network(name, '10.40.0.0/16'), g = a.group(n, 'sg'), open = a.subnet(n, 'open', '10.40.0.0/24', ZONE_A, true), inner = a.subnet(n, 'inner', '10.40.8.0/24');
      a.rule(g, 22, '0.0.0.0/0'); a.rule(g, 80, g);
      for (const [vm, subnet] of [[`${name}-door`, open], [`${name}-web`, inner]]) a.ok(s => { const r = createVm(s, { name: vm, image: 'ubuntu-24.04', type: 'std-2', key: 'mei-laptop', userData: NGINX_INIT.replace('web-1', vm), subnet, groups: [g] }, TF_NETWORK_PROFILE); return 'error' in r ? r : { state: r.state, id: r.vm.id }; });
    };
    site('staging'); site('production');
    const s = net(a.state, ...['203.0.113.10', '203.0.113.11'].map(ip => `${SSH} ubuntu@${ip} 'curl -s -m 2 http://10.40.8.4/'`));
    expect(s.log.map(l => /lighthouse (\S+?-web)/.exec(l.out.join())?.[1])).toEqual(['staging-web', 'production-web']);
  });
  it('over the public address it is an address of the Internet, not the VM it is', () => {
    const { a, subnets, bastion } = started();
    a.rule(bastion, 22, '0.0.0.0/0'); a.rule(bastion, 80, bastion);
    a.ok(s => { const r = createVm(s, { name: 'jump', image: 'ubuntu-24.04', type: 'std-2', key: 'mei-laptop', subnet: subnets.publicB, groups: [bastion] }, TF_NETWORK_PROFILE); return 'error' in r ? r : { state: r.state, id: r.vm.id }; });
    const s = net(a.state, ...['10.40.0.4', '203.0.113.10'].map(ip => `${SSH} ubuntu@203.0.113.11 'curl -s -m 2 http://${ip}/'`));
    expect(statuses(s)).toEqual([0, 28]);
  });
  it('a rule is for TCP: UDP to the same port has none', () => {
    const { a, bastion } = started();
    for (let port = 8080; port < 8090; port++) a.rule(bastion, port, '0.0.0.0/0'); // traceroute counts the port up with every hop
    const s = net(a.state, 'mtr -r -c 2 -n -T -P 8080 203.0.113.10', 'traceroute -n -m 8 -p 8080 203.0.113.10');
    expect(s.log.map(l => l.out.slice(1).some(x => x.includes('203.0.113.10')))).toEqual([true, false]);
  });
  it('a VM without a subnet stays as it was: on its own private network, open to everyone', () => {
    const { a } = started();
    const s = net(a.state, 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data ~/init-web.sh', 'curl -s http://203.0.113.11/', `${SSH} ubuntu@203.0.113.11 'curl -s -m 2 http://10.40.8.4/'`);
    expect(s.log[1].out.join()).toContain('lighthouse web-1');
    expect(s.last.status).toBe(28);
  });
});

describe('load balancers and databases', () => {
  it('say that they pass no traffic on, from the learner\'s computer and from a VM', () => {
    const { a, subnets, groups, bastion, vms } = started();
    a.rule(bastion, 22, '0.0.0.0/0');
    a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb], [vms.app]);
    a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db]);
    const lb = '模擬環境不支援：203.0.113.11 是負載平衡器 lb-prod，這裡的負載平衡器不轉送流量；誰連得到它由安全群組決定（egret sg list）';
    const db = '模擬環境不支援：db-prod.db.egret-north-1.example 是資料庫 db-prod，這裡的資料庫不接受連線與查詢；誰連得到它由安全群組決定（egret sg list）';
    const s = net(a.state, 'curl -s https://203.0.113.11/', 'curl -s http://203.0.113.110/ -m 1', 'nc -zv db-prod.db.egret-north-1.example 5432', 'ssh ubuntu@203.0.113.11 true', `${SSH} ubuntu@203.0.113.10 'nc -zv db-prod.db.egret-north-1.example 5432'`);
    expect(s.log.map(l => [l.err.at(-1), l.status])).toEqual([[`curl: ${lb}`, 1], [undefined, 28], [`nc: ${db}`, 1], [`ssh: ${lb}`, 255], [`nc: ${db}`, 1]]);
  });
});

describe('egret', () => {
  it('sg list: the groups, what has them, and every rule', () => {
    const { a, subnets, groups, bastion, vms } = started();
    expect(net(machineState(networkLab()), 'egret sg list').last).toEqual({ out: ['No security groups.'], err: [], status: 0 });
    expect(net(a.state, 'egret sg list').last.out.slice(-2)).toEqual(['', 'No rules: nothing can connect to these groups.']);
    a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb], [vms.app]);
    a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db]);
    a.rule(groups.lb, 443, '0.0.0.0/0'); a.rule(groups.app, 8080, groups.lb); a.rule(groups.db, 5432, groups.app);
    a.done(s => setGroups(s, vms.bastion, [groups.app, bastion]));
    expect(net(a.state, 'egret sg list').last.out).toEqual([
      'ID       NAME        NETWORK     ATTACHED TO', 'sg-0001  sg-lb       lighthouse  lb-prod', 'sg-0002  sg-app      lighthouse  bastion, app-a-1',
      'sg-0003  sg-db       lighthouse  db-prod', 'sg-0004  sg-bastion  lighthouse  bastion', '',
      'RULE       GROUP   NETWORK     PORT  FROM', 'rule-0001  sg-lb   lighthouse  443   0.0.0.0/0', 'rule-0002  sg-app  lighthouse  8080  sg-lb', 'rule-0003  sg-db   lighthouse  5432  sg-app',
    ]);
  });
  it('db list: type, zones, encryption, backups and when it was created', () => {
    const { a, subnets, groups } = threeTiers();
    expect(net(a.state, 'egret db list').last).toEqual({ out: ['No databases.'], err: [], status: 0 });
    a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db], { multiZone: true });
    a.database('db-test', [subnets.dbB], [groups.db], { type: 'db-micro-1', encrypted: false, backupDays: 0 });
    const out = net(a.state, 'egret db list').last.out;
    expect(out[0]).toBe('ID       NAME     TYPE        ZONES                           ENCRYPTED  BACKUPS  CREATED');
    expect(out[1]).toMatch(/^db-0001 {2}db-prod {2}db-std-2 {4}egret-north-1a, egret-north-1b {2}yes {8}7 days {3}\d{4}-\d\d-\d\d [\d:]{8}$/);
    expect(out[2]).toMatch(/^db-0002 {2}db-test {2}db-micro-1 {2}egret-north-1b {18}no {9}none {5}\d{4}-/);
  });
  it('vm show: the subnet\'s zone, the subnet and the groups; stop and start print no IP that is not there', () => {
    const { a } = started(), s = net(a.state, 'egret vm show app-a-1', 'egret vm stop app-a-1', 'egret vm start app-a-1', 'egret vm list', 'egret vm show bastion');
    const shown = (i: number) => Object.fromEntries(s.log[i].out.map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
    expect(shown(0)).toMatchObject({ Zone: 'egret-north-1a', Subnet: 'app-a (10.40.8.0/22, private)', 'Security groups': 'sg-app', 'Public IP': '- (a private subnet has none)', 'Private IP': '10.40.8.4' });
    expect(s.log[1].out).toEqual(['Stopped vm-0002 (app-a-1)']);
    expect(s.log[2].out).toEqual(['Started vm-0002 (app-a-1)', 'Public IP: none (private subnet app-a)']);
    expect(s.log[3].out[2]).toMatch(/^vm-0002 .* running {2}- {13}10\.40\.8\.4$/);
    expect(shown(4)).toMatchObject({ Subnet: 'public-a (10.40.0.0/24, public)', 'Security groups': 'sg-bastion' });
    expect(Object.keys(shown(4))).toEqual(['ID', 'Name', 'Status', 'Type', 'Image', 'Zone', 'Key pair', 'Public IP', 'Private IP', 'Subnet', 'Security groups', 'Root disk', 'User data', 'Launched', 'Tags']);
  });
  it('creates none of them: that is for terraform', () => {
    const s = net({}, 'egret sg create --name x', 'egret db create', 'egret db delete db-1', 'egret sg rule', 'egret network list', 'egret lb list');
    const no = (what: string) => [`egret: error: 模擬環境不支援 ${what}：網路、安全群組、負載平衡器與資料庫在這裡只能用 terraform 建立、修改與刪除；egret 只能看（egret sg list、egret db list）`];
    expect(s.log.map(l => l.err)).toEqual(['egret sg create', 'egret db create', 'egret db delete', 'egret sg rule', 'egret network', 'egret lb'].map(no));
    expect(statuses(s)).toEqual([1, 1, 1, 1, 1, 1]);
  });
  it('help lists the new commands here and only here', () => {
    const s = net({}, 'egret', 'egret sg', 'egret db --help', 'egret sg list --help', 'egret help billing');
    expect(s.log[0].out).toContain('  sg                       安全群組：list');
    expect(s.log[0].out).toContain('  db                       資料庫：list');
    expect([s.log[1].out[0], s.log[2].out[0], s.log[3].out[0]]).toEqual(['用法：egret sg list', '用法：egret db list', '用法：egret sg list']);
    expect(s.log[4].out.join()).toContain('負載平衡器');
    const below = net({ ...machineState(networkLab()), cloud: { ...machineState(networkLab()).cloud!, networks: undefined } }, 'egret', 'egret sg list', 'egret help billing');
    expect(below.log[0].out.join()).not.toContain('安全群組');
    expect(below.log[1].err[0]).toBe('egret: error: unknown command "sg" for "egret"');
    expect(below.log[2].out.join()).not.toContain('負載平衡器');
  });
});
