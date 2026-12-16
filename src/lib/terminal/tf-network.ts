import type { FsState } from './fs';
import { isList, type Value } from './hcl-eval';
import { changeBalancer, changeDatabase, createBalancer, createDatabase, createGroup, createNetwork, createRule, createSubnet, remove } from './egret-network';
import type { CloudNetworks } from './egret-model';
import type { Op } from './egret-account';
import { RESOURCES, type Attrs, type AttrSpec, type ResourceSpec } from './tf-provider';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §3): what the provider shirasagi/egret has besides from the
 * tf-network profile on — networks, subnets, security groups, ingress rules, load balancers and databases, and where a VM
 * stands. Like the others, they only translate between arguments and the account's own operations (egret-network.ts).
 */
const computed: AttrSpec = { type: 'string', use: 'computed' }, set: AttrSpec = { type: 'set', use: 'required' };
const text = { type: 'string', use: 'required' } as const, fixed = { ...text, force: true } as const;
const setOf = (ids: readonly string[]): Value => [...ids]; // sorted: the arguments they were made from are (tf-graph.ts, convert)
const idsOf = (v: Value | undefined) => v !== undefined && isList(v) ? v.map(String) : [];
const opt = (v: Value | undefined) => typeof v === 'string' ? v : undefined;

/** A resource that the account keeps under an id: reading finds it there, destroying removes it unless something uses it. */
function kept(attributes: ResourceSpec['attributes'], x: {
  what(a: Attrs): string; find(n: CloudNetworks, id: string, prior: Attrs): Attrs | undefined; create(s: FsState, want: Attrs): Op<{ id: string }>; update?(s: FsState, id: string, want: Attrs): Op; oneOf?: readonly string[];
}): ResourceSpec {
  const said = <T extends object>(doing: string, a: Attrs, r: Op<T>): Op<T> => 'error' in r ? { error: `${doing} ${x.what(a)}: ${r.error}` } : r;
  const find = (s: FsState, prior: Attrs) => s.cloud?.networks && x.find(s.cloud.networks, String(prior.id), prior);
  return {
    attributes: { id: computed, ...attributes }, ...x.oneOf ? { oneOf: x.oneOf } : {},
    read: (s, prior) => find(s, prior) ?? null,
    unsettled: () => [],
    create: (s, want) => said('creating', want, x.create(s, want)),
    update: (s, prior, want) => x.update ? said('changing', prior, x.update(s, String(prior.id), want)) : { state: s },
    destroy: (s, prior) => find(s, prior) ? remove(s, String(prior.id)) : { state: s },
  };
}

const NEW: Readonly<Record<string, ResourceSpec>> = {
  egret_network: kept({ name: fixed, cidr: fixed }, {
    what: a => `the network ${a.name}`,
    find: (n, id) => { const o = n.networks.find(y => y.id === id); return o && { id, name: o.name, cidr: o.cidr }; },
    create: (s, a) => createNetwork(s, { name: String(a.name), cidr: String(a.cidr) }),
  }),
  egret_subnet: kept({ network: fixed, name: fixed, cidr: fixed, zone: fixed, public: { type: 'bool', use: 'optional', force: true, default: false } }, {
    what: a => `the subnet ${a.name}`,
    find: (n, id) => { const o = n.subnets.find(y => y.id === id); return o && { id, network: o.network, name: o.name, cidr: o.cidr, zone: o.zone, public: o.public }; },
    create: (s, a) => createSubnet(s, { network: String(a.network), name: String(a.name), cidr: String(a.cidr), zone: String(a.zone), public: a.public === true }),
  }),
  egret_security_group: kept({ network: fixed, name: fixed }, {
    what: a => `the security group ${a.name}`,
    find: (n, id) => { const o = n.groups.find(y => y.id === id); return o && { id, network: o.network, name: o.name }; },
    create: (s, a) => createGroup(s, { network: String(a.network), name: String(a.name) }),
  }),
  egret_ingress_rule: kept({
    security_group: fixed, port: { type: 'number', use: 'required', force: true }, cidr: { type: 'string', use: 'optional', force: true }, source_group: { type: 'string', use: 'optional', force: true },
  }, {
    oneOf: ['cidr', 'source_group'],
    what: a => `the ingress rule of ${a.security_group} for port ${a.port}`,
    find: (n, id) => { const o = n.rules.find(y => y.id === id); return o && { id, security_group: o.group, port: o.port, cidr: o.cidr ?? null, source_group: o.source ?? null }; },
    create: (s, a) => createRule(s, { group: String(a.security_group), port: Number(a.port), cidr: opt(a.cidr), source: opt(a.source_group) }),
  }),
  egret_load_balancer: kept({ address: computed, name: fixed, subnets: { ...set, force: true }, security_groups: set, targets: set, target_port: { type: 'number', use: 'required' } }, {
    what: a => `the load balancer ${a.name}`,
    find: (n, id) => {
      const o = n.balancers.find(y => y.id === id);
      return o && { id, address: o.address, name: o.name, subnets: setOf(o.subnets), security_groups: setOf(o.groups), targets: setOf(o.targets), target_port: o.port };
    },
    create: (s, a) => createBalancer(s, { name: String(a.name), subnets: idsOf(a.subnets), groups: idsOf(a.security_groups), targets: idsOf(a.targets), port: Number(a.target_port) }),
    update: (s, id, a) => changeBalancer(s, id, { groups: idsOf(a.security_groups), targets: idsOf(a.targets), port: Number(a.target_port) }),
  }),
  egret_database: kept({
    endpoint: computed, name: fixed, type: text, subnets: { ...set, force: true }, security_groups: set, password: { ...text, secret: true },
    multi_zone: { type: 'bool', use: 'optional', default: false }, encrypted: { type: 'bool', use: 'optional', force: true, default: false }, backup_days: { type: 'number', use: 'optional', default: 0 },
  }, {
    what: a => `the database ${a.name}`,
    find: (n, id, prior) => {
      const o = n.databases.find(y => y.id === id); // the account never tells the password: what the state has stays
      return o && { id, endpoint: o.endpoint, name: o.name, type: o.type, subnets: setOf(o.subnets), security_groups: setOf(o.groups), password: prior.password ?? null, multi_zone: o.multiZone, encrypted: o.encrypted, backup_days: o.backupDays };
    },
    create: (s, a) => createDatabase(s, { name: String(a.name), subnets: idsOf(a.subnets), encrypted: a.encrypted === true, ...settings(a) }),
    update: (s, id, a) => changeDatabase(s, id, settings(a)),
  }),
};
/** What can change while the database stays. */
const settings = (a: Attrs) => ({ type: String(a.type), groups: idsOf(a.security_groups), password: String(a.password), multiZone: a.multi_zone === true, backupDays: Number(a.backup_days) });

/** egret_vm with its subnet and security groups (egret_vm itself passes them on to the account when they are there). */
function placedVm(vm: ResourceSpec): ResourceSpec {
  return {
    ...vm, attributes: { ...vm.attributes, subnet: { type: 'string', use: 'optional', force: true }, security_groups: { type: 'set', use: 'optional' } },
    read(s, prior) {
      const a = vm.read(s, prior), v = a && s.cloud!.vms.find(x => x.id === a.id)!;
      return v ? { ...a, subnet: v.subnet ?? null, security_groups: v.groups?.length || (prior.security_groups !== undefined && isList(prior.security_groups)) ? setOf(v.groups ?? []) : null } : null;
    },
  };
}

let all: Readonly<Record<string, ResourceSpec>> | undefined;
/** The provider's resources: with networks from the tf-network profile on (made on first use: the engine's files import each other). */
export const resourcesOf = (networks: boolean): Readonly<Record<string, ResourceSpec>> => networks ? all ??= { ...RESOURCES, egret_vm: placedVm(RESOURCES.egret_vm), ...NEW } : RESOURCES;
export const resourcesIn = (s: Pick<FsState, 'cloud'>) => resourcesOf(!!s.cloud?.networks);
