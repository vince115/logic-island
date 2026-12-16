import { formatIpv4, parseIpv4 } from '@/lib/network/ipv4';
import type { FsState } from './fs';
import type { Op } from './egret-account';
import {
  DATABASE_TYPES, label, NAME, publicIpOf,
  type CloudBalancer, type CloudDatabase, type CloudNetworks, type CloudState, type CloudSubnet, type CloudVm,
} from './egret-model';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §3): the operations on an account's networks, subnets, security
 * groups, ingress rules, load balancers and databases — pure functions of the machine's state, as egret-account.ts is for
 * VMs. Every rule of the account is here once: ranges, zones, what may be attached to what, and what is still in use. Who
 * can connect to whom is egret-reach.ts. Only Terraform creates and changes these (egret has commands to read them).
 */

export const NO_NETWORKS: CloudNetworks = { networks: [], subnets: [], groups: [], rules: [], balancers: [], databases: [], last: {} };
const NONE = 'this account has no networks';

/* ---- ranges ---- */

/** The addresses of a range, both ends included. */
export interface Range { from: number; to: number }
/** An IPv4 range in CIDR form (undefined: not one); exact: it is written with its network address. */
export function rangeOf(cidr: string): Range & { prefix: number; exact: boolean } | undefined {
  const m = /^([\d.]+)\/(\d{1,2})$/.exec(cidr), ip = m ? parseIpv4(m[1]) : undefined, prefix = Number(m?.[2]);
  if (ip === undefined || prefix > 32) return undefined;
  const size = 2 ** (32 - prefix), from = Math.floor(ip / size) * size;
  return { from, to: from + size - 1, prefix, exact: from === ip };
}
export const inside = (a: Range, b: Range) => b.from <= a.from && a.to <= b.to;
export const meets = (a: Range, b: Range) => a.from <= b.to && b.from <= a.to;
export const PRIVATE = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'].map(x => rangeOf(x)!);
function badRange(cidr: string): string | null {
  const r = rangeOf(cidr);
  if (!r) return `"${cidr}" is not a range: write an IPv4 network and its prefix length, like 10.40.0.0/16${cidr.includes(':') ? '（模擬環境只有 IPv4）' : ''}`;
  return r.exact ? null : `${cidr} is not the start of its range; the network address is ${formatIpv4(r.from)}/${r.prefix}`;
}
const badSize = (cidr: string, what: string) => { const { prefix } = rangeOf(cidr)!; return prefix >= 16 && prefix <= 28 ? null : `a ${what} has a prefix length from /16 to /28, not /${prefix}`; };

/* ---- what is in the account ---- */

/** How many zones a region has (CLD02's table). */
const ZONES: Readonly<Record<string, number>> = { 'egret-south-2': 2, 'egret-isle-1': 2, 'egret-west-3': 4 };
const zonesOf = (region: string) => ['a', 'b', 'c', 'd'].slice(0, ZONES[region] ?? 3).map(z => region + z);
const and = (list: readonly string[]) => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
const named = (x: { id: string; name: string }) => `${x.id} (${x.name})`;
const networkName = (n: CloudNetworks, id: string) => n.networks.find(x => x.id === id)?.name ?? id;
export const liveVms = (c: CloudState) => c.vms.filter(v => v.status !== 'terminated');
export const subnetOf = (c: CloudState, v: Pick<CloudVm, 'subnet'>): CloudSubnet | undefined => v.subnet === undefined ? undefined : c.networks?.subnets.find(x => x.id === v.subnet);
/** Whether a VM is in a subnet without public addresses. */
export const isPrivate = (c: CloudState, v: Pick<CloudVm, 'subnet'>) => subnetOf(c, v)?.public === false;
/** The mask and gateway that a machine in the subnet has (the provider's router is the first address, as CLD04 says). */
export const routeOf = (x: CloudSubnet) => { const r = rangeOf(x.cidr)!; return { prefix: r.prefix, gateway: formatIpv4(r.from + 1) }; };

/** What a group is attached to, by id and name. */
export const membersOf = (c: CloudState, group: string): { id: string; name: string }[] => [...liveVms(c), ...c.networks!.balancers, ...c.networks!.databases].filter(x => x.groups?.includes(group));

type Kind = Exclude<keyof CloudNetworks, 'last'>;
const PREFIX = { networks: 'net', subnets: 'subnet', groups: 'sg', rules: 'rule', balancers: 'lb', databases: 'db' } as const satisfies Record<Kind, string>;
/** The account with one more record, which gets the next id of its kind. */
function add<K extends Kind>(s: FsState, c: CloudState, kind: K, make: (id: string) => CloudNetworks[K][number]): { state: FsState; id: string } {
  const n = c.networks!, last = (n.last[kind] ?? 0) + 1, id = `${PREFIX[kind]}-${String(last).padStart(4, '0')}`;
  return { state: { ...s, cloud: { ...c, networks: { ...n, [kind]: [...n[kind], make(id)], last: { ...n.last, [kind]: last } } } }, id };
}
const replace = <T extends { id: string }>(s: FsState, kind: Kind, x: T): FsState => ({ ...s, cloud: { ...s.cloud!, networks: { ...s.cloud!.networks!, [kind]: (s.cloud!.networks![kind] as readonly { id: string }[]).map(o => o.id === x.id ? x : o) } } });
const badName = (name: string) => NAME.test(name) ? null : `invalid name "${name}": use lowercase letters, digits and hyphens`;
const badPort = (port: number) => Number.isInteger(port) && port >= 1 && port <= 65535 ? null : `a port is a whole number from 1 to 65535, not ${port}`;
/** The first thing that is wrong, as an operation's answer. */
const refused = (...why: (string | null | undefined | false)[]): { error: string } | undefined => { const error = why.find(Boolean); return error ? { error } : undefined; };
/** Why these groups cannot be attached to something in the network. */
function badGroups(n: CloudNetworks, network: string, ids: readonly string[]): string | null {
  for (const id of ids) {
    const g = n.groups.find(x => x.id === id);
    if (!g) return `no security group ${id}`;
    if (g.network !== network) return `the security group ${named(g)} belongs to another network (${networkName(n, g.network)})`;
  }
  return null;
}
function subnetsOf(n: CloudNetworks, ids: readonly string[]): { of: CloudSubnet[]; network: string; zones: string[] } | { error: string } {
  const of: CloudSubnet[] = [];
  for (const id of ids) { const x = n.subnets.find(y => y.id === id); if (!x) return { error: `no subnet ${id}` }; of.push(x); }
  const far = of.find(x => x.network !== of[0].network);
  if (far) return { error: `the subnets belong to different networks: ${of[0].name} (${networkName(n, of[0].network)}) and ${far.name} (${networkName(n, far.network)})` };
  return { of, network: of[0]?.network ?? '', zones: [...new Set(of.map(x => x.zone))] };
}
const twoZones = (what: string, x: { zones: string[] }) => x.zones.length > 1 ? null : `${what} in at least two zones${x.zones.length ? `; these are all in ${x.zones[0]}` : ''}`;

/* ---- networks, subnets, groups and rules ---- */

export function createNetwork(s: FsState, x: { name: string; cidr: string }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const no = refused(badName(x.name), n.networks.some(o => o.name === x.name) && `a network named ${x.name} already exists`, badRange(x.cidr))
    ?? refused(badSize(x.cidr, 'network'), !PRIVATE.some(p => inside(rangeOf(x.cidr)!, p)) && 'the range of a network is private: inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16');
  return no ?? add(s, c!, 'networks', id => ({ id, name: x.name, cidr: x.cidr }));
}
export function createSubnet(s: FsState, x: { network: string; name: string; cidr: string; zone: string; public: boolean }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const net = n.networks.find(o => o.id === x.network), zones = zonesOf(c!.region), beside = n.subnets.filter(o => o.network === x.network);
  if (!net) return { error: `no network ${x.network}` };
  const no = refused(badName(x.name), beside.some(o => o.name === x.name) && `a subnet named ${x.name} already exists in ${net.name}`, badRange(x.cidr));
  if (no) return no;
  const range = rangeOf(x.cidr)!, over = beside.find(o => meets(range, rangeOf(o.cidr)!));
  return refused(!inside(range, rangeOf(net.cidr)!) && `${x.cidr} is outside the network ${net.name} (${net.cidr})`, badSize(x.cidr, 'subnet'), over && `${x.cidr} overlaps the subnet ${over.name} (${over.cidr})`,
    !zones.includes(x.zone) && `no zone ${x.zone} in ${c!.region} (its zones are ${and(zones)})`)
    ?? add(s, c!, 'subnets', id => ({ id, network: net.id, name: x.name, cidr: x.cidr, zone: x.zone, public: x.public, used: 3 }));
}
export function createGroup(s: FsState, x: { network: string; name: string }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const net = n.networks.find(o => o.id === x.network);
  if (!net) return { error: `no network ${x.network}` };
  return refused(badName(x.name), n.groups.some(o => o.network === net.id && o.name === x.name) && `a security group named ${x.name} already exists in ${net.name}`) ?? add(s, c!, 'groups', id => ({ id, network: net.id, name: x.name }));
}
export function createRule(s: FsState, x: { group: string; port: number; cidr?: string; source?: string }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const g = n.groups.find(o => o.id === x.group), old = n.rules.find(o => o.group === x.group && o.port === x.port && o.cidr === x.cidr && o.source === x.source);
  if (!g) return { error: `no security group ${x.group}` };
  return refused(badPort(x.port), x.cidr === undefined && x.source === undefined && 'a rule needs a source: a range (cidr) or a security group (source_group)',
    x.cidr !== undefined && x.source !== undefined && 'a rule has one source: a range (cidr) or a security group (source_group), not both',
    x.cidr !== undefined && badRange(x.cidr), x.source !== undefined && badGroups(n, g.network, [x.source]), old && `${named(g)} already has this rule (${old.id})`)
    ?? add(s, c!, 'rules', id => ({ id, group: g.id, port: x.port, ...x.cidr !== undefined ? { cidr: x.cidr } : { source: x.source } }));
}

/* ---- VMs in a subnet ---- */

/** Where a new VM goes: its private address, and whether the subnet gives it a public one. */
export function placeVm(c: CloudState, id: string, groups: readonly string[]): { c: CloudState; ip: string; open: boolean } | { error: string } {
  const n = c.networks, x = n?.subnets.find(o => o.id === id);
  if (!n) return { error: NONE };
  if (!x) return { error: `no subnet ${id}` };
  const no = badGroups(n, x.network, groups), { from, to } = rangeOf(x.cidr)!, taken = new Set(liveVms(c).filter(v => v.subnet === id).map(v => v.privateIp)), size = to - from - 4; // not the network and broadcast addresses, nor the three after the first that the provider keeps (CLD04)
  if (no) return { error: no };
  for (let i = 1; i <= size; i++) {
    const at = 4 + (x.used - 4 + i + size) % size, ip = formatIpv4(from + at);
    if (!taken.has(ip)) return { c: { ...c, networks: { ...n, subnets: n.subnets.map(o => o.id === x.id ? { ...x, used: at } : o) } }, ip, open: x.public };
  }
  return { error: `the subnet ${x.name} (${x.cidr}) has no free address` };
}
/** The next public address of the pool that nothing uses (a VM's old address is never handed straight back). */
export function nextPublic(s: FsState, c: CloudState): { c: CloudState; ip: string } {
  const used = new Set([...c.vms.map(v => v.publicIp), ...(s.net?.hosts ?? []).map(h => h.address), ...(c.networks?.balancers ?? []).map(b => b.address)]);
  let n = c.counters.publicIp, ip: string;
  do ip = publicIpOf(++n); while (used.has(ip) && n < c.counters.publicIp + 241);
  return { c: { ...c, counters: { ...c.counters, publicIp: n } }, ip };
}
/** Replaces the security groups of a VM (a running one, too). */
export function setGroups(s: FsState, id: string, groups: readonly string[]): Op {
  const c = s.cloud, n = c?.networks, v = c && liveVms(c).find(x => x.id === id);
  if (!n) return { error: NONE };
  if (!v) return { error: `no VM ${id}` };
  const at = subnetOf(c!, v), no = at ? badGroups(n, at.network, groups) : 'a VM with security groups needs a subnet';
  return no ? { error: no } : { state: { ...s, cloud: { ...c!, vms: c!.vms.map(x => x.id === id ? { ...v, groups: [...groups] } : x) } } };
}

/* ---- load balancers and databases ---- */

type BalancerWants = Pick<CloudBalancer, 'groups' | 'targets' | 'port'>;
function badBalancer(c: CloudState, network: string, x: BalancerWants): string | null {
  const n = c.networks!, vms = liveVms(c), gone = x.targets.find(t => !vms.some(v => v.id === t)), far = vms.find(v => x.targets.includes(v.id) && subnetOf(c, v)?.network !== network);
  return badGroups(n, network, x.groups) ?? (gone ? `no VM ${gone}` : far ? `${label(far)} is not in the network ${networkName(n, network)}` : badPort(x.port));
}
export function createBalancer(s: FsState, x: BalancerWants & { name: string; subnets: readonly string[] }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const at = subnetsOf(n, x.subnets);
  if ('error' in at) return at;
  const closed = at.of.find(o => !o.public);
  const no = refused(badName(x.name), n.balancers.some(o => o.name === x.name) && `a load balancer named ${x.name} already exists`, closed && `a load balancer needs public subnets; ${closed.name} is private`, twoZones('a load balancer needs public subnets', at), badBalancer(c!, at.network, x));
  if (no) return no;
  const { c: next, ip } = nextPublic(s, c!);
  return add(s, next, 'balancers', id => ({ id, name: x.name, address: ip, subnets: [...x.subnets], groups: [...x.groups], targets: [...x.targets], port: x.port }));
}
export function changeBalancer(s: FsState, id: string, x: BalancerWants): Op {
  const old = s.cloud?.networks?.balancers.find(o => o.id === id);
  if (!old) return { error: `no load balancer ${id}` };
  return refused(badBalancer(s.cloud!, s.cloud!.networks!.subnets.find(o => o.id === old.subnets[0])!.network, x)) ?? { state: replace(s, 'balancers', { ...old, groups: [...x.groups], targets: [...x.targets], port: x.port }) };
}
type DatabaseWants = Pick<CloudDatabase, 'type' | 'groups' | 'multiZone' | 'backupDays'> & { password: string };
function badDatabase(n: CloudNetworks, at: { network: string; zones: string[] }, x: DatabaseWants): string | null {
  return Object.hasOwn(DATABASE_TYPES, x.type) ? badGroups(n, at.network, x.groups) ?? (x.multiZone ? twoZones('multi_zone needs subnets', at) : null)
    ?? (Number.isInteger(x.backupDays) && x.backupDays >= 0 && x.backupDays <= 35 ? null : `backup_days is a whole number from 0 to 35, not ${x.backupDays}`)
    ?? (x.password.startsWith('FAKE-') ? null : 'the password must start with FAKE-（模擬環境的規定：不要把真的密碼寫進練習）')
    : `no database type named ${x.type} (${Object.keys(DATABASE_TYPES).join(', ')})`;
}
/** Creates an empty database. The account never shows its password again, so it is not kept. */
export function createDatabase(s: FsState, x: DatabaseWants & { name: string; subnets: readonly string[]; encrypted: boolean }): Op<{ id: string }> {
  const c = s.cloud, n = c?.networks;
  if (!n) return { error: NONE };
  const at = subnetsOf(n, x.subnets);
  if ('error' in at) return at;
  return refused(badName(x.name), n.databases.some(o => o.name === x.name) && `a database named ${x.name} already exists`, !at.of.length && 'a database needs at least one subnet', badDatabase(n, at, x))
    ?? add(s, c!, 'databases', id => ({ id, name: x.name, endpoint: `${x.name}.db.${c!.region}.example`, type: x.type, subnets: [...x.subnets], groups: [...x.groups], multiZone: x.multiZone, encrypted: x.encrypted, backupDays: x.backupDays, created: s.clock!.now }));
}
export function changeDatabase(s: FsState, id: string, x: DatabaseWants): Op {
  const n = s.cloud?.networks, old = n?.databases.find(o => o.id === id), at = old && subnetsOf(n!, old.subnets);
  if (!old || !at || 'error' in at) return { error: `no database ${id}` };
  return refused(badDatabase(n!, at, x)) ?? { state: replace(s, 'databases', { ...old, type: x.type, groups: [...x.groups], multiZone: x.multiZone, backupDays: x.backupDays }) };
}

/* ---- deleting ---- */

/** Deletes a network, a subnet, a group, a rule, a load balancer or a database by its id, unless something still uses it. */
export function remove(s: FsState, id: string): Op {
  const c = s.cloud, n = c?.networks, kind = n && (Object.keys(PREFIX) as Kind[]).find(k => n[k].some(x => x.id === id));
  if (!n || !kind) return { error: `no resource ${id}` };
  const gone = (x: CloudNetworks): Op => ({ state: { ...s, cloud: { ...c!, networks: { ...x, [kind]: (x[kind] as readonly { id: string }[]).filter(o => o.id !== id) } } } });
  const used = (what: { id: string; name: string }, by: string[]) => refused(by.length > 0 && `${named(what)} is still used by ${by.join(' and by ')}`);
  if (kind === 'networks') return refused([...n.subnets, ...n.groups].some(x => x.network === id) && `${named(n.networks.find(x => x.id === id)!)} still has subnets or security groups`) ?? gone(n);
  if (kind === 'subnets') return used(n.subnets.find(x => x.id === id)!, [...liveVms(c!).filter(v => v.subnet === id), ...[...n.balancers, ...n.databases].filter(x => x.subnets.includes(id))].map(named)) ?? gone(n);
  if (kind !== 'groups') return gone(n);
  const from = n.rules.filter(r => r.source === id && r.group !== id).map(r => n.groups.find(g => g.id === r.group)!);
  return used(n.groups.find(x => x.id === id)!, [...membersOf(c!, id).map(named), ...[...new Set(from)].map(g => `a rule of ${named(g)}`)]) ?? gone({ ...n, rules: n.rules.filter(r => r.group !== id) });
}
