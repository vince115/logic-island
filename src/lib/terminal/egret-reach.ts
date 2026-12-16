import { formatIpv4, parseIpv4 } from '@/lib/network/ipv4';
import type { FsState } from './fs';
import { inside, liveVms, meets, PRIVATE, rangeOf, subnetOf, type Range } from './egret-network';
import { NAME, type CloudNetworks, type CloudRule, type CloudState, type CloudVm } from './egret-model';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §4): who can open a connection to whom in an account's networks,
 * as CLD04 and CLD05 teach it. Nobody can unless a rule of one of the target's security groups lets them in; the rules of
 * all its groups count together; a rule's source is a range or the hosts that a group is attached to; replies need no
 * rule; the Internet only reaches public addresses, a database has none; two networks do not reach each other.
 *   internet   every public address. Not sampled: the ranges of the rules are put together, and it is let in when they
 *              cover all of it, not let in when they cover none of it, and "in part" otherwise;
 *   network    another host of the network without a group, somewhere no host or load balancer is yet: a rule for the
 *              whole network (or for everyone) shows here even when every host that exists is meant to connect.
 * The check cloud-reach (a list of sources is exact), and ssh and curl to a VM in a subnet, ask the same function.
 */

export type ReachCheck = { kind: 'cloud-reach'; to: string; port: number; from: string[] | 'anywhere' };
/** network: the one it is in (the Internet: none); off: the state of a VM that is not running. */
interface Origin { name: string; id?: string; kind: 'internet' | 'network' | 'vm' | 'balancer'; network?: string; ranges: readonly Range[]; groups: readonly string[]; off?: string }
interface Target { id: string; name: string; network: string; groups: readonly string[]; open: boolean; down?: string }
/** An origin, whether the target's rules let it in (part: some of its addresses), the rules that do, and the addresses they leave out. */
export interface Way extends Origin { gets: 'all' | 'part' | 'none'; by: readonly CloudRule[]; rest: readonly Range[] }

const ALL: Range = { from: 0, to: 2 ** 32 - 1 };
/** What is no public address: "this network", private, shared, loopback, link-local, multicast and reserved ranges. */
const SPECIAL = [...['0.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '224.0.0.0/3'].map(x => rangeOf(x)!), ...PRIVATE];
/** What is left of some ranges without others, in order. */
function without(ranges: readonly Range[], cut: readonly Range[]): Range[] {
  let left = [...ranges].sort((a, b) => a.from - b.from);
  for (const c of cut) left = left.flatMap(r => c.to < r.from || r.to < c.from ? [r] : [{ from: r.from, to: c.from - 1 }, { from: c.to + 1, to: r.to }].filter(x => x.from <= x.to));
  return left;
}
const PUBLIC = without([ALL], SPECIAL);
const addressRange = (ip: string): Range => { const n = parseIpv4(ip)!; return { from: n, to: n }; };

/** Everything in the account's networks that has this name. */
function found(c: CloudState, name: string): { vms: CloudVm[]; balancers: CloudNetworks['balancers']; databases: CloudNetworks['databases'] } {
  const of = <T extends { name: string }>(list: readonly T[] | undefined) => (list ?? []).filter(x => x.name === name);
  return { vms: of(liveVms(c)), balancers: of(c.networks?.balancers), databases: of(c.networks?.databases) };
}
const networkAt = (c: CloudState, subnet: string | undefined) => c.networks?.subnets.find(x => x.id === subnet)?.network ?? '';
/** The one resource of this name that connections can go to, or why there is none. */
function targetOf(c: CloudState, name: string): Target | { error: string } {
  const { vms, balancers, databases } = found(c, name), all = [...vms, ...balancers, ...databases];
  if (!all.length) return { error: `帳號裡沒有名為 ${name} 的主機、負載平衡器或資料庫` };
  if (all.length > 1) return { error: `名為 ${name} 的資源不只一個（${all.map(x => x.id).join('、')}）` };
  const [v] = vms, at = v && subnetOf(c, v);
  if (v) return at ? { id: v.id, name, network: at.network, groups: v.groups ?? [], open: at.public, ...v.status !== 'running' ? { down: v.status } : {} } : { error: `${name} 沒有放在子網路裡（沒有寫 subnet）` };
  const [x] = [...balancers, ...databases];
  return { id: x.id, name, network: networkAt(c, x.subnets[0]), groups: x.groups, open: balancers.length > 0 };
}
/** Every origin of the account, whatever network it is in; the two fixed ones are of the target's network. */
function originsFor(c: CloudState, t: Pick<Target, 'id' | 'network'>): Origin[] {
  const n = c.networks!, vms = liveVms(c).filter(v => v.subnet !== undefined), lines = (ids: readonly string[]) => n.subnets.filter(x => ids.includes(x.id)).map(x => rangeOf(x.cidr)!);
  const taken = lines([...vms.map(v => v.subnet!), ...n.balancers.flatMap(b => b.subnets)]), whole = n.networks.filter(x => x.id === t.network).map(x => rangeOf(x.cidr)!);
  const fixed: Origin[] = [{ name: 'internet', kind: 'internet', ranges: PUBLIC, groups: [] }, { name: 'network', kind: 'network', network: t.network, ranges: without(whole, taken), groups: [] }];
  return [
    ...fixed,
    ...vms.map((v): Origin => ({ name: v.name, id: v.id, kind: 'vm', network: networkAt(c, v.subnet), ranges: [addressRange(v.privateIp)], groups: v.groups ?? [], ...v.status !== 'running' ? { off: v.status } : {} })),
    ...n.balancers.map((b): Origin => ({ name: b.name, id: b.id, kind: 'balancer', network: networkAt(c, b.subnets[0]), ranges: lines(b.subnets), groups: b.groups })),
  ].filter(o => o.id === undefined || o.id !== t.id);
}
const rulesFor = (c: CloudState, t: Target, port: number) => c.networks!.rules.filter(r => t.groups.includes(r.group) && r.port === port);
/** What a target's rules say about one origin (its place in the networks is not looked at). */
function letIn(rules: readonly CloudRule[], o: Origin): Pick<Way, 'gets' | 'by' | 'rest'> {
  const member = rules.filter(r => r.source !== undefined && o.groups.includes(r.source));
  if (member.length) return { gets: 'all', by: member, rest: [] };
  const by = rules.filter(r => r.cidr !== undefined && o.ranges.some(x => meets(x, rangeOf(r.cidr!)!))), rest = without(o.ranges, by.map(r => rangeOf(r.cidr!)!));
  return { gets: !by.length ? 'none' : rest.length ? 'part' : 'all', by, rest };
}
/** Every origin and how far the account lets it connect to a port of the target. */
function waysTo(c: CloudState, t: Target, port: number): Way[] {
  const rules = rulesFor(c, t, port), none = { gets: 'none', by: [], rest: [] } as const;
  return originsFor(c, t).map(o => {
    const way = t.down || o.off || (o.kind === 'internet' ? !t.open : o.network !== t.network) ? none : letIn(rules, o);
    return { ...o, ...way, ...o.kind === 'network' && way.gets === 'part' ? none : {} }; // a range that has no host in it yet lets no host in
  });
}
/** The sources that can open a connection to a port of the resource with this name (the Internet counts when all of it can). */
export function reachable(c: CloudState, to: string, port: number): Way[] {
  const t = targetOf(c, to);
  return 'error' in t ? [] : waysTo(c, t, port).filter(w => w.gets === 'all');
}
/** Whether the target's rules let in an address that is no resource of the account (a private one beyond the network, say). */
export function admitted(c: CloudState, to: string, port: number, address: string): boolean {
  const t = targetOf(c, to);
  return !('error' in t) && letIn(rulesFor(c, t, port), { name: address, kind: 'network', ranges: [addressRange(address)], groups: [] }).gets === 'all';
}

/* ---- ssh, curl and the other programs of the machines ---- */

const accountOf = (s: FsState) => s.cloud ?? s.net?.hosts.find(h => h.state.cloud)?.state.cloud;
const vmNamed = (c: CloudState, s: FsState) => s.cloud ? undefined : liveVms(c).find(v => v.subnet !== undefined && v.name === s.host);
/** Whether a private address of a cloud VM leads there from this machine: only inside one network (undefined: neither of them is in one, the older rule decides). */
export function leadsTo(s: FsState, vm: string | undefined): boolean | undefined {
  const c = accountOf(s), from = c?.networks && vmNamed(c, s), to = c?.networks && liveVms(c).find(v => v.id === vm);
  return !from && vm === undefined ? undefined : !!from && !!to && networkAt(c, from.subnet) === networkAt(c, to.subnet);
}
/** Whether the account lets this machine connect to a VM in a subnet: over the private address as the VM it is, over the public one as the Internet. */
export function lets(s: FsState, vm: string, address: string, port: number): boolean {
  const c = accountOf(s), v = c?.vms.find(x => x.id === vm), t = v && targetOf({ ...c!, networks: { ...c!.networks!, balancers: [], databases: [] }, vms: [v] }, v.name);
  if (!t || 'error' in t) return false;
  const me = address === v!.privateIp ? vmNamed(c!, s)?.id : undefined;
  return waysTo(c!, t, port).some(w => w.gets === 'all' && (me !== undefined ? w.id === me : w.kind === 'internet'));
}

/** Why a command cannot talk to what one of its arguments names: a load balancer or a database passes nothing on here. */
export function noTraffic(s: FsState, args: readonly string[]): string | undefined {
  const n = accountOf(s)?.networks, named = (address: string) => args.some(a => ` ${a} `.split(address).some((x, i, all) => i + 1 < all.length && !/[\w.-]$/.test(x) && !/^[\w.-]*\w/.test(all[i + 1])));
  const lb = n?.balancers.find(b => named(b.address)), db = n?.databases.find(d => named(d.endpoint)), who = '；誰連得到它由安全群組決定（egret sg list）';
  return lb ? `模擬環境不支援：${lb.address} 是負載平衡器 ${lb.name}，這裡的負載平衡器不轉送流量${who}` : db ? `模擬環境不支援：${db.endpoint} 是資料庫 ${db.name}，這裡的資料庫不接受連線與查詢${who}` : undefined;
}

/* ---- the check ---- */

export function reachCheckProblems(c: ReachCheck, networks: boolean): string | null {
  if (!networks) return 'a cloud-reach check needs a tf-network machine (engine stage E44)';
  if (typeof c.to !== 'string' || !NAME.test(c.to)) return 'a cloud-reach check needs to: the name of a VM, a load balancer or a database';
  if (!Number.isInteger(c.port) || c.port < 1 || c.port > 65535) return 'a cloud-reach check needs a port from 1 to 65535';
  return c.from === 'anywhere' || (Array.isArray(c.from) && c.from.every(n => typeof n === 'string' && NAME.test(n)) && new Set(c.from).size === c.from.length && !c.from.includes(c.to)) ? null
    : 'a cloud-reach check needs from: "anywhere", or a list of the names that can connect (internet: every public address; network: any other host of the network)';
}
const SAID: Readonly<Record<string, string>> = { internet: '網際網路', network: '同一個網路裡沒有掛安全群組的其他主機' };
const say = (name: string) => SAID[name] ?? name;
/** The names of the list; none for 'anywhere', and for what reachCheckProblems refuses (the solution is replayed even then). */
const sourcesOf = (c: ReachCheck): readonly string[] => Array.isArray(c.from) ? c.from : [];
export function describeReachCheck(c: ReachCheck): string {
  const from = sourcesOf(c), at = `${c.to} 的 TCP ${c.port}`;
  return c.from === 'anywhere' ? `任何來源都應該連得到 ${at}` : from.length ? `應該只有 ${from.map(say).join('、')} 連得到 ${at}`.replace(/([一-鿿]) (?=[一-鿿])/g, '$1') : `應該沒有任何來源連得到 ${at}`;
}
const spell = (r: Range) => r.from === r.to ? formatIpv4(r.from) : `${formatIpv4(r.from)}–${formatIpv4(r.to)}`;
export function cloudReachFailure(check: ReachCheck, end: FsState): string | null {
  const c = end.cloud;
  if (!c) return '這台機器沒有白鷺雲的帳號';
  const t = targetOf(c, check.to);
  if ('error' in t) return t.error;
  const from = sourcesOf(check);
  for (const name of from.filter(x => !SAID[x])) {
    const o = targetOf(c, name);
    if ('error' in o) return o.error;
    if (found(c, name).databases.length) return `${name} 是資料庫，不會主動連線，不能當成來源`;
  }
  const n = c.networks!, ways = waysTo(c, t, check.port), here = (o: Origin) => o.kind === 'internet' || o.network === t.network;
  const wanted = (w: Way) => check.from === 'anywhere' ? here(w) && (w.kind !== 'network' || w.ranges.length > 0) : from.includes(w.name), group = (id: string) => n.groups.find(g => g.id === id)?.name ?? id;
  const rule = (r: CloudRule) => `安全群組 ${group(r.group)} 的規則 ${r.id}，${r.port}，來源 ${r.cidr ?? group(r.source!)}`;
  const extra = ways.filter(w => !wanted(w) && w.gets !== 'none').map(w => `${say(w.name)}${w.gets === 'all' ? ' ' : w.kind === 'internet' ? '的一部分' : ' 的一部分位址'}也連得到（${rule(w.by[0])}）`.replace(/([一-鿿]) 也/, '$1也'));
  const missing = ways.filter(w => wanted(w) && w.gets !== 'all').map(w => {
    if (w.gets === 'part') return w.kind === 'internet' ? `網際網路只有一部分連得到：${leftOut(w.by)} 沒有放行` : `${w.name} 只有一部分連得到：它在 ${n.subnets.filter(x => w.rest.some(r => inside(r, rangeOf(x.cidr)!))).map(x => x.cidr).join('、')} 的位址沒有放行`;
    const why = t.down ? `${t.name} 是 ${t.down}` : w.off ? `它是 ${w.off}` : w.kind === 'internet' && !t.open ? `${t.name} 沒有公有位址` : !here(w) ? `它在另一個網路（${n.networks.find(x => x.id === w.network)?.name}）`
      : !t.groups.length ? `${t.name} 沒有掛安全群組，預設拒絕所有連線` : '沒有規則放行它';
    return `${say(w.name)}${SAID[w.name] ? '' : ' '}連不到：${why}`;
  });
  return [...extra, ...missing].join('；') || null;
}
/** The parts of the whole address space, as the rules leave them out, that have public addresses in them. */
function leftOut(by: readonly CloudRule[]): string {
  const left = without([ALL], by.map(r => rangeOf(r.cidr!)!)).filter(r => PUBLIC.some(p => p.from <= r.to && r.from <= p.to));
  return left.slice(0, 2).map(spell).join('、') + (left.length > 2 ? ` 等 ${left.length} 段` : '');
}
