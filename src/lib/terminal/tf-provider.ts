import type { FsState } from './fs';
import { isList, isMap, isUnknown, same, type Value } from './hcl-eval';
import {
  allocateIp, attachIp, createVm, deleteKey, detachIp, importKey, releaseIp, resizeVm, setTags, startVm, stopVm, terminateVm, type Op,
} from './egret-account';
import { setGroups } from './egret-network';
import { addressOf, DEFAULT_DISK, findVm, type CloudVm } from './egret-model';
import { userDataProblem } from './egret';
import type { ShellProfile } from './shell';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §4): the made-up Terraform provider shirasagi/egret — the
 * arguments and attributes of its three resources, and how each is read, created, changed and destroyed through the
 * account's own operations (egret-account.ts). Nothing about the account is decided here a second time.
 */
export type Attrs = Readonly<Record<string, Value>>;
export interface AttrSpec {
  /** set (E44): of strings; neither the order nor repeated values make a difference. */
  type: 'string' | 'number' | 'bool' | 'map' | 'set';
  /** required: must be written; optional: may be; computed: only the provider sets it. */
  use: 'required' | 'optional' | 'computed';
  /** A change destroys the resource and creates it again. */
  force?: true;
  default?: Value;
  /** White space around the value makes no difference (an imported key has no line end, a file has one). */
  trim?: true;
  /** E44: never printed, whatever the value is made from. */
  secret?: true;
}
export interface ResourceSpec {
  attributes: Readonly<Record<string, AttrSpec>>;
  /** E44: exactly one of these arguments has to be there. */
  oneOf?: readonly string[];
  /** The resource as it is now in the account (null: gone). What the account does not tell is taken from the prior state. */
  read(s: FsState, prior: Attrs): Attrs | null;
  /** Computed attributes that a change in place makes unknown until it is applied. */
  unsettled(s: FsState, prior: Attrs, changed: readonly string[]): readonly string[];
  create(s: FsState, want: Attrs, profile: ShellProfile): Op<{ id: string }>;
  update(s: FsState, prior: Attrs, want: Attrs): Op;
  destroy(s: FsState, prior: Attrs): Op;
}

export const PROVIDER_SOURCE = 'registry.example/shirasagi/egret';
/** The versions the made-up registry offers (the provider behaves the same in each). */
export const PROVIDER_VERSIONS = ['1.2.0', '1.3.1', '1.4.0', '1.4.2', '1.5.0'];

const str = (v: Value | undefined) => typeof v === 'string' ? v : undefined;
const tagsOf = (v: Value | undefined): [string, string][] => v !== undefined && isMap(v) ? Object.entries(v).map(([k, x]) => [k, String(x)]) : [];
const listed = (v: Value | undefined) => v !== undefined && isList(v) ? v.map(String) : [];
const trimmed = (v: Value | undefined) => (str(v) ?? '').trim();
const said = <T extends object>(what: string, r: Op<T>): Op<T> => 'error' in r ? { error: `${what}: ${r.error}` } : r;
const vmAt = (s: FsState, id: Value | undefined): CloudVm | undefined => s.cloud?.vms.find(v => v.id === id && v.status !== 'terminated');

const keypair: ResourceSpec = {
  attributes: {
    id: { type: 'string', use: 'computed' }, name: { type: 'string', use: 'required', force: true }, public_key: { type: 'string', use: 'required', force: true, trim: true },
    fingerprint: { type: 'string', use: 'computed' },
  },
  read(s, prior) {
    const k = s.cloud?.keys.find(x => x.name === prior.id);
    return k ? { id: k.name, name: k.name, public_key: trimmed(prior.public_key) === k.publicLine ? prior.public_key : k.publicLine, fingerprint: k.fingerprint } : null;
  },
  unsettled: () => [],
  create(s, want) {
    const r = said(`importing the key pair ${want.name}`, importKey(s, String(want.name), String(want.public_key)));
    return 'error' in r ? r : { state: r.state, id: r.key.name };
  },
  update: s => ({ state: s }),
  destroy: (s, prior) => s.cloud?.keys.some(k => k.name === prior.id) ? deleteKey(s, String(prior.id)) : { state: s },
};

const vm: ResourceSpec = {
  attributes: {
    id: { type: 'string', use: 'computed' }, name: { type: 'string', use: 'required', force: true }, image: { type: 'string', use: 'required', force: true },
    type: { type: 'string', use: 'required' }, key: { type: 'string', use: 'optional', force: true }, user_data: { type: 'string', use: 'optional', force: true },
    disk_size: { type: 'number', use: 'optional', force: true, default: DEFAULT_DISK }, keep_disk: { type: 'bool', use: 'optional', force: true, default: false },
    tags: { type: 'map', use: 'optional' }, private_ip: { type: 'string', use: 'computed' }, public_ip: { type: 'string', use: 'computed' }, status: { type: 'string', use: 'computed' },
  },
  read(s, prior) {
    const v = vmAt(s, prior.id), disk = v && s.cloud!.disks.find(d => d.id === v.disk);
    if (!v) return null;
    return {
      id: v.id, name: v.name, image: v.image, type: v.type, key: v.key ?? null, user_data: prior.user_data ?? null, disk_size: disk?.size ?? null, keep_disk: disk?.keep ?? null,
      tags: v.tags.length ? Object.fromEntries(v.tags) : prior.tags !== undefined && isMap(prior.tags) ? {} : null, private_ip: v.privateIp, public_ip: addressOf(v) ?? null, status: v.status,
    };
  },
  unsettled(s, prior, changed) {
    const v = vmAt(s, prior.id);
    return changed.includes('type') && v?.status === 'running' && v.publicIp ? ['public_ip'] : []; // a static IP stays, a VM in a private subnet (E44) has none
  },
  create(s, want, profile) {
    const data = str(want.user_data), why = data === undefined ? null : userDataProblem(data), what = `creating the VM ${want.name}`;
    if (why) return { error: `${what}: ${why}` };
    const r = said(what, createVm(s, {
      name: String(want.name), image: String(want.image), type: String(want.type), ...str(want.key) !== undefined ? { key: str(want.key) } : {}, ...data !== undefined ? { userData: data } : {},
      ...str(want.subnet) !== undefined ? { subnet: str(want.subnet) } : {}, ...listed(want.security_groups).length ? { groups: listed(want.security_groups) } : {}, // E44
      diskSize: Number(want.disk_size), ...want.keep_disk === true ? { keepDisk: true } : {}, tags: tagsOf(want.tags),
    }, profile));
    return 'error' in r ? r : { state: r.state, id: r.vm.id };
  },
  update(s0, prior, want) {
    const id = String(prior.id), what = `changing the VM ${prior.name}`, v = vmAt(s0, id);
    let s = s0;
    const steps: ((x: FsState) => Op)[] = [];
    if (v && v.type !== want.type) steps.push(...v.status === 'running' ? [(x: FsState) => stopVm(x, id)] : [], x => resizeVm(x, id, String(want.type)), ...v.status === 'running' ? [(x: FsState) => startVm(x, id)] : []);
    if (!same(prior.tags, want.tags)) steps.push(x => setTags(x, id, tagsOf(want.tags)));
    if (!same([...listed(prior.security_groups)], [...listed(want.security_groups)])) steps.push(x => setGroups(x, id, listed(want.security_groups))); // E44
    for (const step of steps) {
      const r = said(what, step(s));
      if ('error' in r) return r;
      s = r.state;
    }
    return { state: s };
  },
  destroy: (s, prior) => vmAt(s, prior.id) ? terminateVm(s, String(prior.id)) : { state: s },
};

const staticIp: ResourceSpec = {
  attributes: { id: { type: 'string', use: 'computed' }, vm: { type: 'string', use: 'optional' }, address: { type: 'string', use: 'computed' } },
  read(s, prior) {
    const a = s.cloud?.addresses.find(x => x.address === prior.id);
    if (!a) return null;
    const named = str(prior.vm), at = a.vm ? named !== undefined && findVm(s.cloud!, named)?.id === a.vm ? named : a.vm : null;
    return { id: a.address, address: a.address, vm: at };
  },
  unsettled: () => [],
  create(s, want) {
    const r = said('allocating a static IP', allocateIp(s));
    if ('error' in r) return r;
    const on = typeof want.vm === 'string' ? said(`attaching ${r.address}`, attachIp(r.state, r.address, want.vm)) : r;
    return 'error' in on ? on : { state: on.state, id: r.address };
  },
  update(s, prior, want) {
    const address = String(prior.id), a = s.cloud?.addresses.find(x => x.address === address), what = `attaching ${address}`;
    const off = a?.vm ? said(what, detachIp(s, address)) : { state: s };
    return 'error' in off || typeof want.vm !== 'string' ? off : said(what, attachIp(off.state, address, want.vm));
  },
  destroy(s, prior) {
    const address = String(prior.id), a = s.cloud?.addresses.find(x => x.address === address);
    const off = a?.vm ? detachIp(s, address) : { state: s };
    return !a || 'error' in off ? off : releaseIp(off.state, address);
  },
};

export const RESOURCES: Readonly<Record<string, ResourceSpec>> = { egret_keypair: keypair, egret_vm: vm, egret_static_ip: staticIp };

/** The arguments of a resource that differ between what the account has and what the configuration wants. */
export const changedArguments = (spec: ResourceSpec, before: Attrs, after: Attrs) =>
  Object.entries(spec.attributes).filter(([k, a]) => a.use !== 'computed' && (isUnknown(after[k]) || !same(before[k] ?? null, after[k])) && !(a.trim && typeof after[k] === 'string' && trimmed(before[k]) === trimmed(after[k]))).map(([k]) => k);
