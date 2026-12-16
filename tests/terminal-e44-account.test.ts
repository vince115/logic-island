import { describe, expect, it } from 'vitest';
import { attachIp, allocateIp, createVm, startVm, stopVm, terminateVm } from '@/lib/terminal/egret-account';
import { changeBalancer, changeDatabase, createBalancer, createDatabase, createGroup, createNetwork, createRule, createSubnet, remove, setGroups } from '@/lib/terminal/egret-network';
import { addressOf, billOf, findVm } from '@/lib/terminal/egret-model';
import { CLOUD_PROFILE, TF_NETWORK_PROFILE } from '@/lib/terminal/shell';
import { machineState } from '@/lib/terminal/lesson';
import { cloudLab } from './support/cloud-fixture';
import { account, networkLab, threeTiers, ZONE_A, ZONE_B } from './support/network-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §3): networks, subnets, security groups, ingress rules, load
 * balancers and databases of the 白鷺雲 account, and what the account refuses.
 */
const VM = { image: 'ubuntu-24.04', type: 'std-2' };

describe('networks and subnets', () => {
  it('are there only from the tf-network profile on', () => {
    expect(machineState(cloudLab).cloud!.networks).toBeUndefined();
    expect(machineState(networkLab()).cloud!.networks).toMatchObject({ networks: [], subnets: [], groups: [], rules: [], balancers: [], databases: [] });
    const below = machineState(cloudLab);
    expect(createNetwork(below, { name: 'x', cidr: '10.0.0.0/16' })).toEqual({ error: 'this account has no networks' });
    expect(createVm(below, { name: 'w', ...VM, subnet: 'subnet-0001' }, CLOUD_PROFILE)).toEqual({ error: 'this account has no networks' });
  });
  it('get ids of their own kind', () => {
    const a = account(), n = a.network('lighthouse', '10.40.0.0/16');
    expect(n).toBe('net-0001');
    expect(a.subnet(n, 'app-a', '10.40.8.0/22')).toBe('subnet-0001');
    expect(a.network('other', '10.50.0.0/16')).toBe('net-0002');
    expect(a.subnet(n, 'app-b', '10.40.12.0/22', ZONE_B)).toBe('subnet-0002');
  });
  it.each([
    ['10.40.0.0', '"10.40.0.0" is not a range: write an IPv4 network and its prefix length, like 10.40.0.0/16'],
    ['10.40.0/16', '"10.40.0/16" is not a range: write an IPv4 network and its prefix length, like 10.40.0.0/16'],
    ['::/0', '"::/0" is not a range: write an IPv4 network and its prefix length, like 10.40.0.0/16（模擬環境只有 IPv4）'],
    ['10.40.5.0/16', '10.40.5.0/16 is not the start of its range; the network address is 10.40.0.0/16'],
    ['10.40.0.0/8', '10.40.0.0/8 is not the start of its range; the network address is 10.0.0.0/8'],
    ['10.0.0.0/8', 'a network has a prefix length from /16 to /28, not /8'],
    ['10.40.0.0/29', 'a network has a prefix length from /16 to /28, not /29'],
    ['203.0.113.0/24', 'the range of a network is private: inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16'],
  ])('refuse the range %s', (cidr, why) => { expect(account().no(s => createNetwork(s, { name: 'lighthouse', cidr }))).toBe(why); });
  it('refuse a subnet that is outside its network or overlaps another one', () => {
    const a = account(), n = a.network('lighthouse', '10.40.0.0/16');
    a.subnet(n, 'app-a', '10.40.8.0/22');
    const no = (cidr: string, zone = ZONE_A) => a.no(s => createSubnet(s, { network: n, name: 'x', cidr, zone, public: false }));
    expect(no('10.41.0.0/24')).toBe('10.41.0.0/24 is outside the network lighthouse (10.40.0.0/16)');
    expect(no('10.40.10.0/24')).toBe('10.40.10.0/24 overlaps the subnet app-a (10.40.8.0/22)');
    expect(no('10.40.0.0/20')).toBe('10.40.0.0/20 overlaps the subnet app-a (10.40.8.0/22)');
    expect(no('10.40.12.0/22', 'egret-central-1a')).toBe('no zone egret-central-1a in egret-north-1 (its zones are egret-north-1a, egret-north-1b and egret-north-1c)');
    expect(no('10.40.12.0/22', 'a')).toContain('no zone a in egret-north-1');
    expect(a.no(s => createSubnet(s, { network: 'net-0009', name: 'x', cidr: '10.40.12.0/22', zone: ZONE_A, public: false }))).toBe('no network net-0009');
  });
  it('refuse a second one of the same name, and a name that is no name', () => {
    const a = account(), n = a.network('lighthouse', '10.40.0.0/16');
    a.subnet(n, 'app', '10.40.8.0/22');
    expect(a.no(s => createNetwork(s, { name: 'lighthouse', cidr: '10.41.0.0/16' }))).toBe('a network named lighthouse already exists');
    expect(a.no(s => createSubnet(s, { network: n, name: 'app', cidr: '10.40.12.0/22', zone: ZONE_A, public: false }))).toBe('a subnet named app already exists in lighthouse');
    expect(a.no(s => createNetwork(s, { name: 'Light House', cidr: '10.41.0.0/16' }))).toBe('invalid name "Light House": use lowercase letters, digits and hyphens');
  });
  it('are deleted only when nothing is in them', () => {
    const { a, n, subnets } = threeTiers();
    expect(a.no(s => remove(s, n))).toBe('net-0001 (lighthouse) still has subnets or security groups');
    const vm = a.vm('app-a-1', subnets.appA);
    expect(a.no(s => remove(s, subnets.appA))).toBe(`${subnets.appA} (app-a) is still used by ${vm} (app-a-1)`);
    a.done(s => terminateVm(s, 'app-a-1'));
    a.done(s => remove(s, subnets.appA));
    expect(a.state.cloud!.networks!.subnets.map(x => x.name)).not.toContain('app-a');
  });
  it('a network with only a group in it, and a subnet with a load balancer or a database in it, are not deleted either', () => {
    const { a, subnets, groups } = threeTiers(), bare = a.network('bare', '10.50.0.0/16'), only = a.group(bare, 'sg-x');
    expect(a.no(s => remove(s, bare))).toBe(`${bare} (bare) still has subnets or security groups`);
    a.done(s => remove(s, only));
    a.done(s => remove(s, bare));
    a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb]);
    a.database('db-prod', [subnets.dbA], [groups.db]);
    expect(a.no(s => remove(s, subnets.publicB))).toBe(`${subnets.publicB} (public-b) is still used by lb-0001 (lb-prod)`);
    expect(a.no(s => remove(s, subnets.dbA))).toBe(`${subnets.dbA} (db-a) is still used by db-0001 (db-prod)`);
  });
});

describe('a VM in a subnet', () => {
  it('has a private address of the subnet, and a public one only in a public subnet', () => {
    const { a, subnets, groups } = threeTiers();
    a.vm('app-a-1', subnets.appA, [groups.app]); a.vm('app-a-2', subnets.appA); a.vm('bastion', subnets.publicB);
    const vm = (name: string) => findVm(a.state.cloud!, name)!;
    expect(vm('app-a-1')).toMatchObject({ privateIp: '10.40.8.4', subnet: subnets.appA, groups: [groups.app] }); // the first three are the provider's (CLD04)
    expect(vm('app-a-2').privateIp).toBe('10.40.8.5');
    expect(addressOf(vm('app-a-1'))).toBeUndefined();
    expect(vm('bastion')).toMatchObject({ privateIp: '10.40.1.4', publicIp: '203.0.113.10' });
  });
  it('knows its own address, its subnet\'s mask and its gateway', () => {
    const { a, subnets } = threeTiers();
    a.vm('app-b-1', subnets.appB);
    expect(a.state.net!.hosts.at(-1)!.state.sockets).toMatchObject({ interfaces: [{ name: 'eth0', address: '10.40.12.4', prefix: 22 }], gateway: '10.40.12.1' });
  });
  it('stays as it was without a subnet', () => {
    const a = account(), b = account(machineState({ ...networkLab(), profile: 'cloud' }));
    a.vm('web-1'); b.vm('web-1');
    const { networks, ...rest } = a.state.cloud!;
    expect(networks).toBeDefined();
    expect(rest.vms).toEqual(b.state.cloud!.vms);
    expect(a.state.net).toEqual(b.state.net);
  });
  it('keeps its private address and gets no public one through stop and start in a private subnet', () => {
    const { a, subnets } = threeTiers();
    a.vm('app-a-1', subnets.appA);
    const stopped = stopVm(a.state, 'app-a-1');
    expect(stopped).not.toHaveProperty('released');
    a.done(() => stopped); a.done(s => startVm(s, 'app-a-1'));
    const v = findVm(a.state.cloud!, 'app-a-1')!;
    expect([v.status, v.privateIp, v.publicIp]).toEqual(['running', '10.40.8.4', undefined]);
  });
  it('is refused in a subnet that is not there or is full, with a group of another network, and groups without a subnet', () => {
    const { a, subnets, groups } = threeTiers(), other = a.network('other', '10.50.0.0/16'), foreign = a.group(other, 'sg-app');
    const tiny = a.subnet(other, 'tiny', '10.50.0.0/28');
    const no = (more: object) => a.no(s => createVm(s, { name: 'x', ...VM, ...more }, TF_NETWORK_PROFILE));
    expect(no({ subnet: 'subnet-0099' })).toBe('no subnet subnet-0099');
    expect(no({ subnet: subnets.appA, groups: [foreign] })).toBe(`the security group ${foreign} (sg-app) belongs to another network (other)`);
    expect(no({ subnet: subnets.appA, groups: ['sg-0099'] })).toBe('no security group sg-0099');
    expect(no({ groups: [groups.app] })).toBe('a VM with security groups needs a subnet');
    for (let i = 1; i <= 11; i++) a.vm(`t-${i}`, tiny); // 16 addresses, less the first four and the last one
    expect(no({ subnet: tiny })).toBe('the subnet tiny (10.50.0.0/28) has no free address');
    a.done(s => terminateVm(s, 't-3'));
    a.vm('again', tiny);
    expect(findVm(a.state.cloud!, 'again')!.privateIp).toBe('10.50.0.6');
  });
  it('takes a static IP only in a public subnet', () => {
    const { a, subnets } = threeTiers();
    a.vm('app-a-1', subnets.appA); a.vm('bastion', subnets.publicA);
    a.done(allocateIp);
    expect(a.no(s => attachIp(s, '198.51.100.20', 'app-a-1'))).toBe('vm-0001 (app-a-1) is in the private subnet app-a and cannot have a public address');
    a.done(s => attachIp(s, '198.51.100.20', 'bastion'));
  });
  it('changes its security groups in place', () => {
    const { a, subnets, groups } = threeTiers(), vm = a.vm('app-a-1', subnets.appA, [groups.app]);
    a.done(s => setGroups(s, vm, [groups.lb, groups.db]));
    expect(findVm(a.state.cloud!, vm)!.groups).toEqual([groups.lb, groups.db]);
    expect(a.no(s => setGroups(s, vm, ['sg-0099']))).toBe('no security group sg-0099');
    const bare = a.vm('web-1');
    expect(a.no(s => setGroups(s, bare, [groups.app]))).toBe('a VM with security groups needs a subnet');
  });
});

describe('addresses', () => {
  it('a private address that was just given back is not the next one handed out', () => {
    const { a, subnets } = threeTiers(), at = (name: string) => findVm(a.state.cloud!, name)!.privateIp;
    a.vm('app-1', subnets.appA);
    expect(at('app-1')).toBe('10.40.8.4');
    a.done(s => terminateVm(s, 'app-1'));
    a.vm('app-2', subnets.appA);
    expect(at('app-2')).toBe('10.40.8.5');
  });
  it('a VM never gets the public address of a load balancer, even when the pool starts over', () => {
    const { a, subnets, groups } = threeTiers();
    a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb]);
    const c = a.state.cloud!;
    a.state = { ...a.state, cloud: { ...c, counters: { ...c.counters, publicIp: 241 } } }; // 241 addresses later
    a.vm('bastion', subnets.publicA);
    expect([c.networks!.balancers[0].address, findVm(a.state.cloud!, 'bastion')!.publicIp]).toEqual(['203.0.113.10', '203.0.113.11']);
  });
});

describe('security groups and their rules', () => {
  it('a rule lets one port in from a range or from another group of the same network', () => {
    const { a, groups } = threeTiers();
    expect(a.rule(groups.lb, 443, '0.0.0.0/0')).toBe('rule-0001');
    expect(a.rule(groups.app, 8080, groups.lb)).toBe('rule-0002');
    expect(a.state.cloud!.networks!.rules).toEqual([{ id: 'rule-0001', group: groups.lb, port: 443, cidr: '0.0.0.0/0' }, { id: 'rule-0002', group: groups.app, port: 8080, source: groups.lb }]);
  });
  it('refuses a rule without a source, with two, with a bad range or port, twice, or from another network', () => {
    const { a, groups } = threeTiers(), foreign = a.group(a.network('other', '10.50.0.0/16'), 'sg-x');
    const no = (x: { port?: number; cidr?: string; source?: string; group?: string }) => a.no(s => createRule(s, { group: groups.db, port: 5432, ...x }));
    expect(no({})).toBe('a rule needs a source: a range (cidr) or a security group (source_group)');
    expect(no({ cidr: '10.40.0.0/16', source: groups.app })).toBe('a rule has one source: a range (cidr) or a security group (source_group), not both');
    expect(no({ cidr: '10.40.1.0/16' })).toBe('10.40.1.0/16 is not the start of its range; the network address is 10.40.0.0/16');
    expect(no({ cidr: 'anywhere' })).toContain('"anywhere" is not a range');
    expect(no({ port: 0, cidr: '0.0.0.0/0' })).toBe('a port is a whole number from 1 to 65535, not 0');
    expect(no({ port: 70000, cidr: '0.0.0.0/0' })).toBe('a port is a whole number from 1 to 65535, not 70000');
    expect(no({ source: foreign })).toBe(`the security group ${foreign} (sg-x) belongs to another network (other)`);
    expect(no({ source: 'sg-0099' })).toBe('no security group sg-0099');
    expect(no({ group: 'sg-0099', cidr: '0.0.0.0/0' })).toBe('no security group sg-0099');
    a.rule(groups.db, 5432, groups.app);
    expect(no({ source: groups.app })).toBe(`${groups.db} (sg-db) already has this rule (rule-0001)`);
  });
  it('a group that something uses cannot be deleted', () => {
    const { a, n, subnets, groups } = threeTiers(), vm = a.vm('app-a-1', subnets.appA, [groups.app]);
    a.rule(groups.db, 5432, groups.app);
    expect(a.no(s => remove(s, groups.app))).toBe(`${groups.app} (sg-app) is still used by ${vm} (app-a-1) and by a rule of ${groups.db} (sg-db)`);
    a.done(s => setGroups(s, vm, []));
    expect(a.no(s => remove(s, groups.app))).toBe(`${groups.app} (sg-app) is still used by a rule of ${groups.db} (sg-db)`);
    a.done(s => remove(s, 'rule-0001'));
    a.done(s => remove(s, groups.app));
    expect(a.no(s => createGroup(s, { network: n, name: 'sg-db' }))).toBe('a security group named sg-db already exists in lighthouse');
  });
  it('its own rules go with it, one that names the group itself, too', () => {
    const { a, groups } = threeTiers();
    a.rule(groups.app, 7946, groups.app); a.rule(groups.app, 8080, groups.lb); a.rule(groups.lb, 443, '0.0.0.0/0');
    a.done(s => remove(s, groups.app));
    expect(a.state.cloud!.networks!.rules.map(r => r.group)).toEqual([groups.lb]);
  });
});

describe('load balancers', () => {
  it('has a public address and keeps it through changes', () => {
    const { a, subnets, groups } = threeTiers(), one = a.vm('app-a-1', subnets.appA, [groups.app]), two = a.vm('app-b-1', subnets.appB, [groups.app]);
    const id = a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb], [one]);
    expect(a.state.cloud!.networks!.balancers).toEqual([{ id: 'lb-0001', name: 'lb-prod', address: '203.0.113.10', subnets: [subnets.publicA, subnets.publicB], groups: [groups.lb], targets: [one], port: 8080 }]);
    a.done(s => changeBalancer(s, id, { groups: [groups.app], targets: [one, two], port: 80 }));
    expect(a.state.cloud!.networks!.balancers[0]).toMatchObject({ address: '203.0.113.10', groups: [groups.app], targets: [one, two], port: 80 });
    a.vm('bastion', subnets.publicA);
    expect(findVm(a.state.cloud!, 'bastion')!.publicIp).toBe('203.0.113.11'); // never the load balancer's
  });
  it('needs public subnets in two zones, and hosts of its own network', () => {
    const { a, subnets, groups } = threeTiers(), bare = a.vm('web-1');
    const no = (x: object) => a.no(s => createBalancer(s, { name: 'lb', subnets: [subnets.publicA, subnets.publicB], groups: [groups.lb], targets: [], port: 8080, ...x }));
    expect(no({ subnets: [subnets.publicA] })).toBe('a load balancer needs public subnets in at least two zones; these are all in egret-north-1a');
    expect(no({ subnets: [subnets.publicA, subnets.appB] })).toBe('a load balancer needs public subnets; app-b is private');
    expect(no({ subnets: [] })).toBe('a load balancer needs public subnets in at least two zones');
    expect(no({ targets: [bare] })).toBe(`${bare} (web-1) is not in the network lighthouse`);
    expect(no({ targets: ['vm-0099'] })).toBe('no VM vm-0099');
    expect(no({ port: 0 })).toBe('a port is a whole number from 1 to 65535, not 0');
    const other = a.network('other', '10.50.0.0/16'), far = a.subnet(other, 'far', '10.50.0.0/24', ZONE_B, true);
    expect(no({ subnets: [subnets.publicA, far] })).toBe('the subnets belong to different networks: public-a (lighthouse) and far (other)');
  });
});

describe('databases', () => {
  it('has an endpoint, the time it was created and no password in the account', () => {
    const { a, subnets, groups } = threeTiers(), id = a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db], { multiZone: true });
    const db = a.state.cloud!.networks!.databases[0];
    expect([id, db.endpoint, db.multiZone, db.encrypted, db.backupDays]).toEqual(['db-0001', 'db-prod.db.egret-north-1.example', true, true, 7]);
    expect(db.created).toBe(a.state.clock!.now);
    expect(JSON.stringify(a.state.cloud!.networks)).not.toContain('FAKE-');
  });
  it('is refused with one zone for two copies, a wrong type, backups out of range and a password that is not made up', () => {
    const { a, subnets, groups } = threeTiers();
    const no = (x: object) => a.no(s => createDatabase(s, { name: 'db', type: 'db-std-2', subnets: [subnets.dbA], groups: [groups.db], password: 'FAKE-x', multiZone: false, encrypted: false, backupDays: 0, ...x }));
    expect(no({ multiZone: true })).toBe('multi_zone needs subnets in at least two zones; these are all in egret-north-1a');
    expect(no({ subnets: [] })).toBe('a database needs at least one subnet');
    expect(no({ type: 'std-2' })).toBe('no database type named std-2 (db-micro-1, db-std-2, db-std-4)');
    expect(no({ backupDays: 36 })).toBe('backup_days is a whole number from 0 to 35, not 36');
    expect(no({ backupDays: 1.5 })).toBe('backup_days is a whole number from 0 to 35, not 1.5');
    expect(no({ password: 'hunter2-hunter2' })).toBe('the password must start with FAKE-（模擬環境的規定：不要把真的密碼寫進練習）');
  });
  it('changes in place and stays the same database', () => {
    const { a, subnets, groups } = threeTiers(), id = a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db]);
    const before = a.state.cloud!.networks!.databases[0];
    a.done(s => changeDatabase(s, id, { type: 'db-std-4', groups: [], password: 'FAKE-new', multiZone: true, backupDays: 14 }));
    expect(a.state.cloud!.networks!.databases[0]).toEqual({ ...before, type: 'db-std-4', groups: [], multiZone: true, backupDays: 14 });
    expect(a.no(s => changeDatabase(s, id, { type: 'db-std-4', groups: [], password: 'secret', multiZone: true, backupDays: 14 }))).toContain('must start with FAKE-');
    a.done(s => remove(s, id));
    expect(a.no(s => remove(s, id))).toBe('no resource db-0001');
  });
});

describe('the bill', () => {
  it('has the load balancer and every copy of the database (prices of CLD13)', () => {
    const { a, subnets, groups } = threeTiers();
    a.balancer('lb-prod', [subnets.publicA, subnets.publicB], [groups.lb]);
    a.database('db-prod', [subnets.dbA, subnets.dbB], [groups.db], { multiZone: true });
    a.database('db-test', [subnets.dbA], [groups.db], { type: 'db-micro-1' });
    expect(billOf(a.state.cloud!)).toEqual([
      { resource: 'lb-0001 lb-prod', status: 'running', month: 1460 }, { resource: 'db-0001 db-prod (db-std-2)', status: 'two zones', month: 21900 },
      { resource: 'db-0002 db-test (db-micro-1)', status: 'one zone', month: 2920 },
    ]);
  });
});
