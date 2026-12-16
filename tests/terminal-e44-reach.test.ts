import { describe, expect, it } from 'vitest';
import { decidePacket, parseFirewallRules, type FirewallPacket } from '@/lib/network/firewall';
import { CLD04 } from '@/content/curriculum/content/CLD04';
import { admitted, cloudReachFailure, reachable } from '@/lib/terminal/egret-reach';
import { remove, setGroups } from '@/lib/terminal/egret-network';
import { stopVm, terminateVm } from '@/lib/terminal/egret-account';
import { account, threeTiers, ZONE_A, ZONE_B } from './support/network-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §4, §6): who can open a connection to whom — the same answers as
 * CLD04's packet simulation, the counterexamples of the spec, different ways of writing the same thing, and what a
 * failed check says.
 */
/** CLD04's network with its groups attached: two load balancer nodes, two app hosts, the database and a NAT gateway's stand-in. */
function lesson(appFrom = 'sg-lb', dbFrom = 'sg-app') {
  const t = threeTiers(), { a, subnets, groups } = t, by: Record<string, string> = { 'sg-lb': groups.lb, 'sg-app': groups.app };
  const a1 = a.vm('app-a-1', subnets.appA, [groups.app]), b1 = a.vm('app-b-1', subnets.appB, [groups.app]);
  a.balancer('lb', [subnets.publicA, subnets.publicB], [groups.lb], [a1, b1]);
  a.database('db', [subnets.dbA, subnets.dbB], [groups.db], { multiZone: true });
  a.rule(groups.lb, 443, '0.0.0.0/0');
  a.rule(groups.app, 8080, by[appFrom] ?? appFrom);
  a.rule(groups.db, 5432, by[dbFrom] ?? dbFrom);
  return { ...t, a1, b1 };
}
const names = (a: ReturnType<typeof account>, to: string, port: number) => reachable(a.state.cloud!, to, port).map(o => o.name);
const fails = (a: ReturnType<typeof account>, to: string, port: number, from: string[] | 'anywhere') => cloudReachFailure({ kind: 'cloud-reach', to, port, from }, a.state);

describe('the same answers as CLD04\'s packet simulation', () => {
  const tasks = CLD04.network!.exercises.filter(e => e.task === 'firewall') as unknown as { id: string; reference: string; packets: FirewallPacket[] }[];
  const packets = tasks.flatMap(t => t.packets.map(p => [p.label, t.reference, p] as const));
  it('CLD04 still has its 13 packets', () => { expect(packets).toHaveLength(13); });
  /** Who sends a packet of CLD04 in the E44 account: its groups, and (for the packets from outside the account) only its address. */
  const SENDER: Record<string, 'lb' | 'app-a-1' | 'app-b-1' | 'nat'> = { '10.40.0.10': 'lb', '10.40.1.10': 'lb', '10.40.8.15': 'app-a-1', '10.40.13.77': 'app-b-1', '10.40.1.30': 'nat' };
  const TARGET: Record<string, string> = { '10.40.8.15': 'app-a-1', '10.40.13.77': 'app-b-1', '10.40.20.10': 'db' };
  it.each(packets)('%s', (_label, reference, p) => {
    const want = decidePacket(parseFirewallRules(reference), p).action === 'allow';
    for (const [app, db] of [['sg-lb', 'sg-app'], ['10.40.0.0/23', '10.40.8.0/21']]) { // the groups of CLD04's scenes, the prefixes of its exercises
      const { a, subnets } = lesson(app, db);
      a.vm('nat', subnets.publicB); // no group attached
      if (p.state === 'established') { expect(want).toBe(true); continue; } // rule 4: replies need no rule, so nothing is asked of the account
      const from = SENDER[p.src], got = from ? names(a, TARGET[p.dst], p.port!).includes(from) : admitted(a.state.cloud!, TARGET[p.dst], p.port!, p.src);
      expect(got, `${app} / ${db}`).toBe(want);
    }
  });
});

describe('three tiers', () => {
  it('everyone reaches the load balancer, only it the app hosts, only they the database', () => {
    const { a } = lesson();
    expect(names(a, 'lb', 443)).toEqual(['internet', 'network', 'app-a-1', 'app-b-1']);
    expect(names(a, 'app-a-1', 8080)).toEqual(['lb']);
    expect(names(a, 'db', 5432)).toEqual(['app-a-1', 'app-b-1']);
    expect([fails(a, 'lb', 443, 'anywhere'), fails(a, 'app-a-1', 8080, ['lb']), fails(a, 'app-b-1', 8080, ['lb']), fails(a, 'db', 5432, ['app-b-1', 'app-a-1'])]).toEqual([null, null, null, null]);
    expect([names(a, 'app-a-1', 22), names(a, 'db', 5433), names(a, 'lb', 80)]).toEqual([[], [], []]);
    expect(fails(a, 'app-a-1', 22, [])).toBeNull();
  });
  it('passes whichever way the same thing is written', () => {
    const ways: [string, (t: ReturnType<typeof lesson>) => void][] = [
      ['groups', () => {}],
      ['the app subnets\' ranges', t => { t.a.done(s => remove(s, 'rule-0003')); t.a.rule(t.groups.db, 5432, '10.40.8.0/22'); t.a.rule(t.groups.db, 5432, '10.40.12.0/22'); }],
      ['one range over both', t => { t.a.done(s => remove(s, 'rule-0003')); t.a.rule(t.groups.db, 5432, '10.40.8.0/21'); }],
      ['the hosts\' own addresses', t => { t.a.done(s => remove(s, 'rule-0003')); t.a.rule(t.groups.db, 5432, '10.40.8.4/32'); t.a.rule(t.groups.db, 5432, '10.40.12.4/32'); }],
      ['rules in two groups', t => { const more = t.a.group(t.n, 'more'); t.a.done(s => remove(s, 'rule-0003')); t.a.rule(more, 5432, t.groups.app); t.a.database('db-2', [t.subnets.dbA], [t.groups.db, more]); t.a.done(s => remove(s, 'db-0001')); }],
      ['a rule that changes nothing', t => { t.a.rule(t.groups.db, 5432, '10.40.8.4/32'); t.a.rule(t.groups.db, 5433, t.groups.lb); }],
    ];
    for (const [what, change] of ways) { const t = lesson(); change(t); expect(fails(t.a, what === 'rules in two groups' ? 'db-2' : 'db', 5432, ['app-a-1', 'app-b-1']), what).toBeNull(); }
  });
  it('a rule for a range that nobody is in lets nobody in', () => {
    const { a, groups } = lesson();
    a.rule(groups.db, 5432, '10.40.64.0/18');
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBeNull();
  });
  it('a network without room for another subnet has no other hosts: its whole range is then the same as its subnets', () => {
    const a = account(), n = a.network('small', '10.60.0.0/24'), [low, high] = [a.subnet(n, 'low', '10.60.0.0/25'), a.subnet(n, 'high', '10.60.0.128/25', ZONE_B)], db = a.group(n, 'sg-db');
    a.vm('app-1', low); a.vm('app-2', high); a.database('db', [low, high], [db]); a.rule(db, 5432, '10.60.0.0/24');
    expect(fails(a, 'db', 5432, ['app-1', 'app-2'])).toBeNull();
  });
  it('anywhere: two halves are everything, too', () => {
    const { a, groups } = lesson();
    a.done(s => remove(s, 'rule-0001')); a.rule(groups.lb, 443, '0.0.0.0/1'); a.rule(groups.lb, 443, '128.0.0.0/1');
    expect(fails(a, 'lb', 443, 'anywhere')).toBeNull();
  });
});

describe('what it catches', () => {
  it('1: a database open to the whole Internet, in one rule or in two halves, although it has no public address', () => {
    const one = lesson('sg-lb', '0.0.0.0/0'), by = '安全群組 sg-db 的規則 rule-0003，5432，來源 0.0.0.0/0';
    expect(fails(one.a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBe(`同一個網路裡沒有掛安全群組的其他主機也連得到（${by}）；lb 也連得到（${by}）`);
    const two = lesson('sg-lb', '0.0.0.0/1');
    two.a.rule(two.groups.db, 5432, '128.0.0.0/1');
    expect(fails(two.a, 'db', 5432, ['app-a-1', 'app-b-1'])).toContain('同一個網路裡沒有掛安全群組的其他主機也連得到');
    const whole = lesson('sg-lb', '10.40.0.0/16');
    expect(fails(whole.a, 'db', 5432, ['app-a-1', 'app-b-1'])).toContain('同一個網路裡沒有掛安全群組的其他主機也連得到（安全群組 sg-db 的規則 rule-0003，5432，來源 10.40.0.0/16）');
  });
  it('2: an app host in a public subnet whose port is open to the Internet', () => {
    const { a, subnets, groups } = lesson();
    a.vm('app-c', subnets.publicA, [groups.app]);
    expect(fails(a, 'app-c', 8080, ['lb'])).toBeNull();
    a.rule(groups.app, 8080, '0.0.0.0/0');
    expect(fails(a, 'app-c', 8080, ['lb'])).toContain('網際網路也連得到（安全群組 sg-app 的規則 rule-0004，8080，來源 0.0.0.0/0）');
    expect(names(a, 'app-a-1', 8080)).not.toContain('internet'); // the same rule, but no public address
  });
  it('3: the app hosts\' group attached to another host', () => {
    const { a, subnets, groups } = lesson(), batch = a.vm('batch', subnets.dbA, [groups.app]);
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBe('batch 也連得到（安全群組 sg-db 的規則 rule-0003，5432，來源 sg-app）');
    a.done(s => setGroups(s, batch, []));
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBeNull();
  });
  it('4: a load balancer that lets nobody in', () => {
    const { a, groups } = lesson();
    a.done(s => remove(s, 'rule-0001'));
    expect(fails(a, 'lb', 443, 'anywhere')).toBe('網際網路連不到：沒有規則放行它；同一個網路裡沒有掛安全群組的其他主機連不到：沒有規則放行它；app-a-1 連不到：沒有規則放行它；app-b-1 連不到：沒有規則放行它');
    a.rule(groups.lb, 443, groups.app);
    expect(fails(a, 'lb', 443, 'anywhere')).toBe('網際網路連不到：沒有規則放行它；同一個網路裡沒有掛安全群組的其他主機連不到：沒有規則放行它');
  });
  it('5: the app hosts\' rule names their own group instead of the load balancer\'s', () => {
    const { a } = lesson('sg-app');
    expect(fails(a, 'app-a-1', 8080, ['lb'])).toBe('app-b-1 也連得到（安全群組 sg-app 的規則 rule-0002，8080，來源 sg-app）；lb 連不到：沒有規則放行它');
  });
  it('6: a load balancer open to half of the Internet', () => {
    const { a, groups } = lesson();
    a.done(s => remove(s, 'rule-0001')); a.rule(groups.lb, 443, '0.0.0.0/1');
    expect(fails(a, 'lb', 443, 'anywhere')).toBe('網際網路只有一部分連得到：128.0.0.0–255.255.255.255 沒有放行');
    expect(fails(a, 'lb', 443, ['network', 'app-a-1', 'app-b-1'])).toBe('網際網路的一部分也連得到（安全群組 sg-lb 的規則 rule-0004，443，來源 0.0.0.0/1）');
    a.rule(groups.lb, 443, '192.0.0.0/2');
    expect(fails(a, 'lb', 443, 'anywhere')).toBe('網際網路只有一部分連得到：128.0.0.0–191.255.255.255 沒有放行');
  });
  it('6b: private ranges do not count as parts of the Internet', () => {
    const { a, groups } = lesson();
    a.done(s => remove(s, 'rule-0001')); a.rule(groups.lb, 443, '10.0.0.0/8');
    expect(names(a, 'lb', 443)).toEqual(['network', 'app-a-1', 'app-b-1']);
  });
  it('7: names that are not there, that two resources have, and a database as a source', () => {
    const { a, subnets } = lesson();
    expect(fails(a, 'dbb', 5432, ['app-a-1'])).toBe('帳號裡沒有名為 dbb 的主機、負載平衡器或資料庫');
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-c'])).toBe('帳號裡沒有名為 app-c 的主機、負載平衡器或資料庫');
    expect(fails(a, 'app-a-1', 8080, ['db'])).toBe('db 是資料庫，不會主動連線，不能當成來源');
    a.vm('lb', subnets.publicA);
    expect(fails(a, 'app-a-1', 8080, ['lb'])).toBe('名為 lb 的資源不只一個（vm-0003、lb-0001）');
    a.vm('web-1');
    expect(fails(a, 'web-1', 80, [])).toBe('web-1 沒有放在子網路裡（沒有寫 subnet）');
  });
  it('a host that is stopped or gone', () => {
    const { a } = lesson();
    a.done(s => stopVm(s, 'app-b-1'));
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBe('app-b-1 連不到：它是 stopped');
    expect(fails(a, 'app-b-1', 8080, ['lb'])).toBe('lb 連不到：app-b-1 是 stopped');
    a.done(s => terminateVm(s, 'app-b-1'));
    expect(fails(a, 'db', 5432, ['app-a-1', 'app-b-1'])).toBe('帳號裡沒有名為 app-b-1 的主機、負載平衡器或資料庫');
  });
  it('nothing attached refuses everyone, and networks do not reach each other', () => {
    const { a, subnets } = lesson(), far = a.network('far', '10.50.0.0/16'), open = a.group(far, 'open'), away = a.subnet(far, 'away', '10.50.0.0/24', ZONE_B);
    a.vm('bare', subnets.appA);
    expect(fails(a, 'bare', 22, ['lb'])).toBe('lb 連不到：bare 沒有掛安全群組，預設拒絕所有連線');
    a.rule(open, 5432, '0.0.0.0/0'); a.database('db-far', [away], [open]); a.vm('near-far', away);
    expect(names(a, 'db-far', 5432)).toEqual(['network', 'near-far']);
    expect(fails(a, 'db-far', 5432, ['network', 'near-far', 'app-a-1'])).toBe('app-a-1 連不到：它在另一個網路（lighthouse）');
    expect(fails(a, 'db-far', 5432, ['internet', 'network', 'near-far'])).toBe('網際網路連不到：db-far 沒有公有位址');
  });
  it('a load balancer whose rule covers only one of its subnets', () => {
    const { a } = lesson('10.40.0.0/24');
    expect(fails(a, 'app-a-1', 8080, ['lb'])).toBe('lb 只有一部分連得到：它在 10.40.1.0/24 的位址沒有放行');
  });
  it('needs an account with networks', () => {
    const a = account();
    expect(fails(a, 'db', 5432, [])).toBe('帳號裡沒有名為 db 的主機、負載平衡器或資料庫');
    expect(cloudReachFailure({ kind: 'cloud-reach', to: 'db', port: 5432, from: [] }, { ...a.state, cloud: undefined })).toBe('這台機器沒有白鷺雲的帳號');
    expect(ZONE_A).toBe('egret-north-1a');
  });
});
