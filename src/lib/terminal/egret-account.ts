import type { FsNode, FsState } from './fs';
import { clockOf } from './processes';
import { fingerprintOf, readPublicKey } from './ssh';
import type { ShellProfile } from './shell';
import { firstBoot, reboot } from './egret-boot';
import { isPrivate, nextPublic, placeVm, subnetOf } from './egret-network';
import {
  DEFAULT_DISK, diskId, findVm, imageOf, KEY_NAME, label, MAX_DISK, MAX_VMS, MIN_DISK, NAME, privateIpOf, staticIpOf, typeOf, vmId,
  type CloudDisk, type CloudKey, type CloudState, type CloudVm,
} from './egret-model';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §3): the operations on the account, pure functions of the machine's
 * state. The egret CLI (egret.ts) prints their results; engine stage E42 (Terraform) is meant to call the same functions to
 * create, change and destroy resources, so every rule (names, stop before resize, IPs released on stop, root disks deleted
 * on termination unless kept) lives here once. A running VM is a host of state.net named after the VM (ssh, curl and the
 * firewall see it at its public address); a stopped VM's machine is kept in the record.
 */

export type Op<T extends object = object> = ({ state: FsState } & T) | { error: string };
const NO_ACCOUNT = 'no account is configured on this machine';

const now = (s: FsState) => clockOf(s).now;
const put = (s: FsState, c: CloudState): FsState => ({ ...s, cloud: c });
const withVm = (c: CloudState, v: CloudVm): CloudState => ({ ...c, vms: c.vms.map(x => x.id === v.id ? v : x) });
const event = (v: CloudVm, s: FsState, what: CloudVm['events'][number]['what'], detail?: string): CloudVm => ({ ...v, events: [...v.events, { at: now(s), what, ...detail ? { detail } : {} }] });
const hostAt = (s: FsState, v: CloudVm) => s.net?.hosts.findIndex(h => h.host === v.name) ?? -1;
/** The machine of a VM: the running host's state, or a stopped VM's saved one. */
export function vmMachine(s: FsState, v: CloudVm): FsState | undefined {
  const at = hostAt(s, v);
  return v.status === 'running' && at >= 0 ? s.net!.hosts[at].state : v.status === 'stopped' ? v.saved : undefined;
}
/** The files of a VM's root disk: the machine's, or a kept disk's after termination. */
export function diskFiles(s: FsState, v: CloudVm): ReadonlyMap<string, FsNode> | undefined {
  return vmMachine(s, v)?.nodes ?? s.cloud?.disks.find(d => d.id === v.disk)?.files;
}
function addHost(s: FsState, v: CloudVm, address: string, machine: FsState): FsState {
  const net = s.net ?? { address: '10.0.0.10', seed: 'cloud', hosts: [], connections: 0 };
  return { ...s, net: { ...net, hosts: [...net.hosts, { host: v.name, address, aliases: [], passwords: [], state: machine, subnetOnly: true, ...v.subnet ? { vm: v.id } : {} }] } };
}
function removeHost(s: FsState, v: CloudVm): { state: FsState; machine?: FsState } {
  const at = hostAt(s, v);
  if (at < 0) return { state: s };
  return { state: { ...s, net: { ...s.net!, hosts: s.net!.hosts.filter((_, i) => i !== at) } }, machine: s.net!.hosts[at].state };
}
function moveHost(s: FsState, v: CloudVm, address: string): FsState {
  const at = hostAt(s, v);
  return at < 0 ? s : { ...s, net: { ...s.net!, hosts: s.net!.hosts.map((h, i) => i === at ? { ...h, address } : h) } };
}
function vmOf(s: FsState, ref: string): { c: CloudState; v: CloudVm } | { error: string } {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  const v = findVm(c, ref);
  return v ? { c, v } : { error: `no VM named ${ref} (egret vm list shows them)` };
}

export interface VmSpec {
  name: string; image: string; type: string; key?: string; userData?: string; diskSize?: number; keepDisk?: boolean; tags?: readonly (readonly [string, string])[];
  /** Files on the disk before the first boot (lesson data only). */
  files?: readonly (readonly [string, FsNode])[];
  /** E44: the subnet it goes into (none: the account's own 10.0.1.0/24) and its security groups, by id. */
  subnet?: string; groups?: readonly string[];
}
/** Creates a VM and boots it: a new id, private IP, public IP and root disk; the key pair in authorized_keys; the user data run once. */
export function createVm(s: FsState, spec: VmSpec, profile: ShellProfile): Op<{ vm: CloudVm }> {
  const c0 = s.cloud;
  if (!c0) return { error: NO_ACCOUNT };
  if (!NAME.test(spec.name)) return { error: `invalid name "${spec.name}": use lowercase letters, digits and hyphens (the name becomes the host name)` };
  if (c0.vms.some(v => v.name === spec.name && v.status !== 'terminated')) return { error: `a VM named ${spec.name} already exists` };
  if (spec.name === (s.host ?? 'logic-island') || (s.net?.hosts ?? []).some(h => h.host === spec.name)) return { error: `the name ${spec.name} is taken by another machine of the network` };
  const image = imageOf(c0, spec.image), type = typeOf(c0, spec.type), key = spec.key === undefined ? undefined : c0.keys.find(k => k.name === spec.key);
  if (!image) return { error: `no image named ${spec.image} (egret vm images lists them)` };
  if (!type) return { error: `no machine type named ${spec.type} (egret vm types lists them)` };
  if (spec.key !== undefined && !key) return { error: `no key pair named ${spec.key} (egret keypair list shows them)` };
  const size = spec.diskSize ?? DEFAULT_DISK;
  if (!Number.isInteger(size) || size < MIN_DISK || size > MAX_DISK) return { error: `the disk size is a whole number of GB from ${MIN_DISK} to ${MAX_DISK}` };
  if (c0.counters.vm >= MAX_VMS) return { error: 'the subnet 10.0.1.0/24 has no free private IP' };
  const place = spec.subnet !== undefined ? placeVm(c0, spec.subnet, spec.groups ?? []) : spec.groups?.length ? { error: 'a VM with security groups needs a subnet' } : undefined;
  if (place && 'error' in place) return place;
  const n = c0.counters.vm + 1, d = c0.counters.disk + 1, { c: c1, ip } = place?.open === false ? { c: place.c, ip: undefined } : nextPublic(s, place?.c ?? c0), t = now(s);
  const draft: CloudVm = {
    id: vmId(n), name: spec.name, type: type.name, image: image.name, ...key ? { key: key.name } : {}, status: 'running', privateIp: place?.ip ?? privateIpOf(n), ...ip ? { publicIp: ip } : {},
    disk: diskId(d), launched: t, tags: [...spec.tags ?? []], console: [], hostSeed: `${c0.account}/${vmId(n)}`, events: [{ at: t, what: 'created' }],
    ...spec.subnet !== undefined ? { subnet: spec.subnet, groups: [...spec.groups ?? []] } : {},
  };
  const c2: CloudState = { ...c1, counters: { ...c1.counters, vm: n, disk: d } };
  const boot = firstBoot(c2, draft, { image, type, ...key ? { key } : {}, ...spec.userData !== undefined ? { userData: spec.userData } : {}, size, ...spec.files ? { files: spec.files } : {} }, t, profile);
  const vm: CloudVm = { ...draft, console: boot.console, ...boot.userData ? { userData: boot.userData } : {} };
  const disk: CloudDisk = { id: draft.disk, size, vm: vm.id, keep: !!spec.keepDisk, created: t };
  return { state: addHost(put(s, { ...c2, vms: [...c2.vms, vm], disks: [...c2.disks, disk] }), vm, ip ?? '', boot.state), vm };
}

/** Stops a running VM: its machine is kept with the disk, the ephemeral public IP goes back to the pool (a static IP stays attached). */
export function stopVm(s: FsState, ref: string): Op<{ vm: CloudVm; released?: string }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  const { c, v } = f;
  if (v.status !== 'running') return { error: `${label(v)} is ${v.status}` };
  const r = removeHost(s, v), released = v.publicIp;
  const { publicIp: _p, ...rest } = v;
  void _p;
  const vm = event({ ...rest, status: 'stopped', ...r.machine ? { saved: r.machine } : {} }, s, 'stopped', released);
  return { state: put(r.state, withVm(c, vm)), vm, ...released ? { released } : {} };
}
/** Starts a stopped VM: the same disk boots again with a new public IP (or its static IP); the user data does not run again. */
export function startVm(s: FsState, ref: string): Op<{ vm: CloudVm }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  const { c: c0, v } = f;
  if (v.status !== 'stopped' || !v.saved) return { error: `${label(v)} is ${v.status}` };
  const fresh = v.staticIp || isPrivate(c0, v) ? { c: c0, ip: v.staticIp } : nextPublic(s, c0), size = c0.disks.find(d => d.id === v.disk)?.size ?? 20;
  const b = reboot(fresh.c, v, v.saved, size, now(s));
  const { saved: _s, ...rest } = v;
  void _s;
  const vm = event({ ...rest, status: 'running', ...v.staticIp || !fresh.ip ? {} : { publicIp: fresh.ip }, console: [...v.console, ...b.console].slice(-200) }, s, 'started', fresh.ip);
  return { state: addHost(put(s, withVm(fresh.c, vm)), vm, fresh.ip ?? '', b.state), vm };
}
/** Terminates a VM (running or stopped): it is gone; its root disk is deleted unless it was created with keep, then it stays available with its files. */
export function terminateVm(s: FsState, ref: string): Op<{ vm: CloudVm; disk: 'deleted' | 'kept'; released?: string }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  const { c, v } = f;
  if (v.status === 'terminated') return { error: `${label(v)} is already terminated` };
  const r = removeHost(s, v), machine = r.machine ?? v.saved, d = c.disks.find(x => x.id === v.disk);
  const keep = !!d?.keep, released = v.publicIp;
  const disks = keep ? c.disks.map(x => x.id === v.disk ? { id: x.id, size: x.size, keep: x.keep, created: x.created, ...machine ? { files: machine.nodes } : {} } : x) : c.disks.filter(x => x.id !== v.disk);
  const { publicIp: _p, saved: _s, staticIp: _i, ...rest } = v;
  void _p; void _s; void _i;
  const vm = event({ ...rest, status: 'terminated' }, s, 'terminated', keep ? 'disk kept' : 'disk deleted');
  const addresses = c.addresses.map(a => a.vm === v.id ? { address: a.address } : a);
  return { state: put(r.state, { ...withVm(c, vm), disks, addresses }), vm, disk: keep ? 'kept' : 'deleted', ...released ? { released } : {} };
}
/** Changes a stopped VM's machine type (the next start has its CPUs and memory). */
export function resizeVm(s: FsState, ref: string, type: string): Op<{ vm: CloudVm; from: string }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  const { c, v } = f;
  if (!typeOf(c, type)) return { error: `no machine type named ${type} (egret vm types lists them)` };
  if (v.status === 'terminated') return { error: `${label(v)} is terminated` };
  if (v.status !== 'stopped') return { error: `stop ${label(v)} before changing its type (it is ${v.status})` };
  if (v.type === type) return { error: `${label(v)} is already ${type}` };
  const vm = event({ ...v, type }, s, 'resized', `${v.type} → ${type}`);
  return { state: put(s, withVm(c, vm)), vm, from: v.type };
}

/** Replaces a VM's tags (E42: Terraform changes them in place). */
export function setTags(s: FsState, ref: string, tags: readonly (readonly [string, string])[]): Op<{ vm: CloudVm }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  if (f.v.status === 'terminated') return { error: `${label(f.v)} is terminated` };
  const vm: CloudVm = { ...f.v, tags: [...tags] };
  return { state: put(s, withVm(f.c, vm)), vm };
}

/** Imports a public key (an OpenSSH ed25519 line) as a key pair. */
export function importKey(s: FsState, name: string, line: string): Op<{ key: CloudKey }> {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  if (!KEY_NAME.test(name)) return { error: `invalid key pair name "${name}": 1..64 letters, digits, dots, underscores or hyphens` };
  if (c.keys.some(k => k.name === name)) return { error: `a key pair named ${name} already exists` };
  const first = line.split('\n').find(l => l.trim()) ?? '', pub = readPublicKey(first);
  if (!pub || !first.trim().startsWith('ssh-ed25519 ')) return { error: 'the file is not an OpenSSH public key (ssh-ed25519 AAAA… comment); import the .pub file, never the private key' };
  const key: CloudKey = { name, publicLine: first.trim(), fingerprint: fingerprintOf(pub.blob) };
  return { state: put(s, { ...c, keys: [...c.keys, key] }), key };
}
/** Deletes a key pair (VMs created with it keep the key in their authorized_keys). */
export function deleteKey(s: FsState, name: string): Op {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  if (!c.keys.some(k => k.name === name)) return { error: `no key pair named ${name}` };
  return { state: put(s, { ...c, keys: c.keys.filter(k => k.name !== name) }) };
}

/** Allocates a static IP (billed while it is not attached to a running VM). */
export function allocateIp(s: FsState): Op<{ address: string }> {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  if (c.addresses.length >= 5) return { error: 'the account has 5 static IPs, the limit' };
  const n = c.counters.staticIp + 1, address = staticIpOf(n);
  return { state: put(s, { ...c, counters: { ...c.counters, staticIp: n }, addresses: [...c.addresses, { address }] }), address };
}
const ipOf = (c: CloudState, address: string) => c.addresses.find(a => a.address === address);
/** Attaches a static IP to a VM: a running VM answers on it at once and its ephemeral public IP is released. */
export function attachIp(s: FsState, address: string, ref: string): Op<{ vm: CloudVm; released?: string }> {
  const f = vmOf(s, ref);
  if ('error' in f) return f;
  const { c, v } = f, a = ipOf(c, address);
  if (!a) return { error: `no static IP ${address} in the account (egret ip list shows them)` };
  if (a.vm) { const o = c.vms.find(x => x.id === a.vm); return { error: `${address} is attached to ${o ? label(o) : a.vm}; detach it first` }; }
  if (v.status === 'terminated') return { error: `${label(v)} is terminated` };
  if (v.staticIp) return { error: `${label(v)} already has the static IP ${v.staticIp}` };
  if (isPrivate(c, v)) return { error: `${label(v)} is in the private subnet ${subnetOf(c, v)!.name} and cannot have a public address` };
  const released = v.publicIp, { publicIp: _p, ...rest } = v;
  void _p;
  const vm: CloudVm = { ...rest, staticIp: address };
  const next = put(v.status === 'running' ? moveHost(s, v, address) : s, { ...withVm(c, vm), addresses: c.addresses.map(x => x.address === address ? { address, vm: v.id } : x) });
  return { state: next, vm, ...released ? { released } : {} };
}
/** Detaches a static IP: a running VM gets a new ephemeral public IP. */
export function detachIp(s: FsState, address: string): Op<{ vm?: CloudVm; ip?: string }> {
  const c0 = s.cloud;
  if (!c0) return { error: NO_ACCOUNT };
  const a = ipOf(c0, address);
  if (!a) return { error: `no static IP ${address} in the account (egret ip list shows them)` };
  if (!a.vm) return { error: `${address} is not attached` };
  const v = c0.vms.find(x => x.id === a.vm)!, running = v.status === 'running';
  const fresh = running ? nextPublic(s, c0) : undefined, c = fresh?.c ?? c0;
  const { staticIp: _i, ...rest } = v;
  void _i;
  const vm: CloudVm = { ...rest, ...fresh ? { publicIp: fresh.ip } : {} };
  const next = put(fresh ? moveHost(s, v, fresh.ip) : s, { ...withVm(c, vm), addresses: c.addresses.map(x => x.address === address ? { address } : x) });
  return { state: next, vm, ...fresh ? { ip: fresh.ip } : {} };
}
/** Releases an idle static IP back to the provider. */
export function releaseIp(s: FsState, address: string): Op {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  const a = ipOf(c, address);
  if (!a) return { error: `no static IP ${address} in the account (egret ip list shows them)` };
  if (a.vm) return { error: `${address} is attached to a VM; detach it first` };
  return { state: put(s, { ...c, addresses: c.addresses.filter(x => x.address !== address) }) };
}
/** Deletes an available disk (a kept root disk after its VM was terminated) and its files. */
export function deleteDisk(s: FsState, id: string): Op<{ disk: CloudDisk }> {
  const c = s.cloud;
  if (!c) return { error: NO_ACCOUNT };
  const d = c.disks.find(x => x.id === id);
  if (!d) return { error: `no disk ${id} (egret disk list shows them)` };
  if (d.vm) { const v = c.vms.find(x => x.id === d.vm); return { error: `${id} is the root disk of ${v ? label(v) : d.vm}; terminate the VM to free it` }; }
  return { state: put(s, { ...c, disks: c.disks.filter(x => x.id !== id) }), disk: d };
}
