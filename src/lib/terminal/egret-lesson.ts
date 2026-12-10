import type { FsNode, FsState } from './fs';
import { readPublicKey } from './ssh';
import { expandWeb } from './web-lesson';
import type { Program } from './services';
import type { PackageFile } from './packages';
import type { TerminalFile, TerminalMachine, TerminalPackages, TerminalProcess, TerminalRemote, TerminalService } from './lesson';
import type { ShellProfile } from './shell';
import { allocateIp, attachIp, createVm, importKey, stopVm, terminateVm } from './egret-account';
import { userDataProblem } from './egret';
import {
  DEFAULT_DISK, DEFAULT_IMAGES, DEFAULT_REGION, DEFAULT_TYPES, KEY_NAME, MAX_DISK, MIN_DISK, NAME,
  type CloudImage, type CloudState, type CloudType,
} from './egret-model';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §6): a lesson machine's 白鷺雲 account. The lesson names the
 * account and may change the region and zone, the machine types and images, what the VMs' package mirror offers (default:
 * nginx), and seed key pairs, VMs (running, stopped or terminated, with their own files and user data) and static IPs.
 * New VMs boot from one template: an Ubuntu-like server with OpenSSH, built once from the lesson machine like an E7 remote.
 */

/** A VM that exists when the lesson starts; it was created (its user data ran) at the machine's clock, then stopped or terminated. */
export interface TerminalCloudVm {
  name: string; type: string; image: string; key?: string; status?: 'running' | 'stopped' | 'terminated';
  keepDisk?: boolean; diskSize?: number;
  /** A #!/bin/bash (or #!/bin/sh) script run at its first boot. */
  userData?: string;
  /** Files on its disk before the first boot (parents are made, root's, 755). */
  files?: TerminalFile[];
  tags?: Record<string, string>;
}
export interface TerminalCloud {
  /** The account's name, e.g. lighthouse-dev. */
  account: string;
  /** Default egret-north-1 and its zone a (egret-north-1a). */
  region?: string; zone?: string;
  /** Replace the default machine types / images. An image's login user is always ubuntu. */
  types?: CloudType[];
  images?: { name: string; os: string; osRelease?: string }[];
  /** What the VMs' package mirror offers (default: nginx 1.24.0-2ubuntu7). */
  packages?: TerminalPackages;
  /** Key pairs: an OpenSSH ed25519 public key line, or the path of a .pub file of the lesson machine. */
  keypairs?: { name: string; publicKey: string }[];
  vms?: TerminalCloudVm[];
  /** Static IPs, allocated in order (198.51.100.20, .21 …); vm: attached to that seeded VM. */
  addresses?: { vm?: string }[];
}

const MIRROR = { name: 'egret-mirror', url: 'http://mirror.egret-north-1.example/ubuntu', suite: 'noble', components: ['main', 'universe'] };
/** nginx's package: the files an E14 machine has for it (expandWeb), but the enable link (Debian's postinst makes it). */
function nginxPackage(): TerminalPackages {
  const files: PackageFile[] = [], programs: Program[] = [], procs: TerminalProcess[] = [], services: TerminalService[] = [];
  expandWeb({ id: 'nginx', title: 'nginx', user: 'root', cwd: '/', files: [], nginx: 'stopped' }, { tls: true, nginx: true },
    { file: f => { files.push({ path: f.path, kind: f.kind, mode: f.mode, ...f.content !== undefined ? { content: f.content } : {}, ...f.target !== undefined ? { target: f.target } : {} }); }, dir: () => undefined, listed: () => false },
    procs, programs, services, p => p);
  const own = files.filter(f => /^\/(etc\/nginx\/|var\/www\/|var\/log\/nginx\/|usr\/sbin\/nginx$|usr\/lib\/systemd\/system\/nginx\.service$)/.test(f.path));
  return {
    repositories: [MIRROR],
    available: [{ name: 'nginx', version: '1.24.0-2ubuntu7', repo: MIRROR.name, component: 'main', section: 'httpd', description: 'small, powerful, scalable web/proxy server', files: own }],
  };
}
/** The program nginx's unit runs (the template knows it before the package is installed). */
function nginxProgram(): Program {
  const programs: Program[] = [];
  expandWeb({ id: 'nginx', title: 'nginx', user: 'root', cwd: '/', files: [], nginx: 'stopped' }, { tls: true, nginx: true }, { file: () => undefined, dir: () => undefined, listed: () => false }, [], programs, [], p => p);
  return programs.find(p => p.path === '/usr/sbin/nginx')!;
}

/** The template as an E7 remote of the lesson machine: user ubuntu (uid 1000, in sudo and adm), password login off. */
export function templateRemote(): TerminalRemote {
  return {
    host: 'egret-template', address: '10.0.1.10', hostKey: 'egret-template', programs: [nginxProgram()],
    accounts: { users: [{ name: 'ubuntu', uid: 1000, shell: '/bin/bash', comment: 'Ubuntu' }], groups: [{ name: 'sudo', members: ['ubuntu'] }, { name: 'adm', members: ['ubuntu'] }] },
    files: [
      { path: '/etc', kind: 'dir', mode: 0o755, owner: 'root' }, { path: '/etc/ssh', kind: 'dir', mode: 0o755, owner: 'root' },
      { path: '/etc/ssh/sshd_config.d', kind: 'dir', mode: 0o755, owner: 'root' },
      { path: '/etc/ssh/sshd_config.d/60-cloudimg-settings.conf', kind: 'file', mode: 0o644, owner: 'root', content: 'PasswordAuthentication no\n' },
      { path: '/etc/sudoers.d', kind: 'dir', mode: 0o750, owner: 'root' },
      { path: '/etc/sudoers.d/90-cloud-init-users', kind: 'file', mode: 0o440, owner: 'root', content: '# Created by cloud-init\nubuntu ALL=(ALL) NOPASSWD:ALL\n' },
      { path: '/home', kind: 'dir', mode: 0o755, owner: 'root' }, { path: '/home/ubuntu', kind: 'dir', mode: 0o750, owner: 'ubuntu' },
      { path: '/var', kind: 'dir', mode: 0o755, owner: 'root' }, { path: '/var/lib', kind: 'dir', mode: 0o755, owner: 'root' },
      { path: '/var/lib/cloud', kind: 'dir', mode: 0o755, owner: 'root' }, { path: '/var/log', kind: 'dir', mode: 0o755, owner: 'root' },
    ],
  };
}
export function templatePackages(c: TerminalCloud): TerminalPackages { return c.packages ?? nginxPackage(); }

const toNode = (f: TerminalFile): FsNode => ({
  kind: f.kind, mode: f.kind === 'link' ? 0o777 : f.mode, owner: f.owner, ...f.group !== undefined ? { group: f.group } : {},
  ...f.kind === 'file' ? { content: f.content ?? '' } : {}, ...f.kind === 'link' ? { target: f.target ?? '' } : {},
});
const imageOf = (i: { name: string; os: string; osRelease?: string }): CloudImage => ({ name: i.name, os: i.os, user: 'ubuntu', osRelease: i.osRelease ?? `PRETTY_NAME="${i.os}"\nNAME="${i.os}"\n` });
const keyText = (state: FsState, k: string) => k.startsWith('/') ? state.nodes.get(k)?.content ?? '' : k;

/**
 * The machine's state with its account: the template (built by the caller from templateRemote and templatePackages),
 * then the seeded key pairs, VMs and static IPs through the same operations egret uses.
 */
export function cloudState(m: TerminalMachine, state: FsState, template: FsState, profile: ShellProfile): FsState {
  const c = m.cloud;
  if (!c || cloudProblems(m, true).length) return state;
  const region = c.region ?? DEFAULT_REGION;
  const account: CloudState = {
    account: c.account, region, zone: c.zone ?? `${region}a`, types: c.types ?? DEFAULT_TYPES, images: c.images?.map(imageOf) ?? DEFAULT_IMAGES,
    keys: [], vms: [], disks: [], addresses: [], counters: { vm: 0, disk: 0, publicIp: 0, staticIp: 0 }, template,
  };
  let s: FsState = { ...state, cloud: account };
  const step = (r: { state: FsState } | { error: string }) => { if ('state' in r) s = r.state; };
  for (const k of c.keypairs ?? []) step(importKey(s, k.name, keyText(state, k.publicKey)));
  for (const v of c.vms ?? []) {
    step(createVm(s, {
      name: v.name, image: v.image, type: v.type, ...v.key !== undefined ? { key: v.key } : {}, ...v.userData !== undefined ? { userData: v.userData } : {},
      ...v.diskSize !== undefined ? { diskSize: v.diskSize } : {}, ...v.keepDisk ? { keepDisk: true } : {}, tags: Object.entries(v.tags ?? {}),
      ...v.files ? { files: v.files.map(f => [f.path, toNode(f)] as const) } : {},
    }, profile));
  }
  for (const a of c.addresses ?? []) {
    const r = allocateIp(s);
    if (!('state' in r)) continue;
    s = r.state;
    if (a.vm) step(attachIp(s, r.address, a.vm));
  }
  for (const v of c.vms ?? []) {
    if (v.status === 'stopped') step(stopVm(s, v.name));
    if (v.status === 'terminated') step(terminateVm(s, v.name));
  }
  return s;
}

const LINE = (t: unknown, max = 200) => typeof t === 'string' && t.length >= 1 && t.length <= max && !t.includes('\n');
const ZONE = /^[a-z][a-z0-9-]{0,30}[a-z0-9]$/;
/** E41: the problems of a machine's cloud data (cloud: whether its profile has engine stage E41). */
export function cloudProblems(m: TerminalMachine, cloud: boolean): string[] {
  const c = m.cloud;
  if (c === undefined) return [];
  if (!cloud) return ['cloud needs the cloud profile (engine stage E41)'];
  const problems: string[] = [], fail = (what: string) => problems.push(`cloud: ${what}`);
  if (typeof c !== 'object' || c === null || !LINE(c.account, 64) || !ZONE.test(c.account)) return ['cloud: needs an account name (lowercase letters, digits and hyphens)'];
  if ((c.region !== undefined && !ZONE.test(c.region)) || (c.zone !== undefined && !ZONE.test(c.zone))) fail('region and zone are lowercase names such as egret-north-1 and egret-north-1a');
  const types = c.types ?? DEFAULT_TYPES, images = c.images ?? DEFAULT_IMAGES;
  if (c.types !== undefined && (!Array.isArray(c.types) || !c.types.length || c.types.length > 12)) fail('types is a list of 1..12 machine types');
  else for (const t of c.types ?? []) {
    if (!NAME.test(t.name) || !Number.isInteger(t.vcpus) || t.vcpus < 1 || t.vcpus > 64 || !Number.isInteger(t.memory) || t.memory < 1 || t.memory > 512
      || typeof t.price !== 'number' || t.price <= 0 || t.price > 1000 || Math.round(t.price * 10) !== t.price * 10 || !LINE(t.use, 40)) fail(`type ${String(t.name)}: needs a name, 1..64 vCPUs, 1..512 GiB, a price above 0 with at most one decimal and a use`);
  }
  if (c.images !== undefined && (!Array.isArray(c.images) || !c.images.length || c.images.length > 8)) fail('images is a list of 1..8 images');
  else for (const i of c.images ?? []) if (!NAME.test(i.name.replace(/\./g, '-')) || !LINE(i.os, 60) || (i.osRelease !== undefined && (typeof i.osRelease !== 'string' || i.osRelease.length > 600))) fail(`image ${String(i.name)}: needs a name, an os and an os-release of at most 600 characters`);
  const unique = (what: string, names: readonly string[]) => { if (new Set(names).size !== names.length) fail(`${what} names must be unique`); };
  unique('type', types.map(t => t.name)); unique('image', images.map(i => i.name));
  const keys = c.keypairs ?? [];
  unique('key pair', keys.map(k => k.name));
  for (const k of keys) {
    const line = k.publicKey.startsWith('/') ? m.files.find(f => f.path === k.publicKey)?.content?.split('\n')[0] ?? '' : k.publicKey;
    if (!KEY_NAME.test(k.name) || !line.startsWith('ssh-ed25519 ') || !readPublicKey(line)) fail(`key pair ${String(k.name)}: needs a name and an ssh-ed25519 public key line (or the path of a .pub file of the machine)`);
  }
  const vms = c.vms ?? [];
  if (vms.length > 8) fail('at most 8 seeded VMs');
  const live = vms.filter(v => v.status !== 'terminated').map(v => v.name);
  unique('running and stopped VM', live);
  for (const v of vms) {
    const at = `vm ${String(v.name)}`;
    if (!NAME.test(v.name) || v.name === (m.host ?? 'logic-island') || (m.remotes ?? []).some(r => r.host === v.name)) fail(`${at}: needs a name of lowercase letters, digits and hyphens that no other machine has`);
    if (!types.some(t => t.name === v.type)) fail(`${at}: unknown type ${String(v.type)}`);
    if (!images.some(i => i.name === v.image)) fail(`${at}: unknown image ${String(v.image)}`);
    if (v.key !== undefined && !keys.some(k => k.name === v.key)) fail(`${at}: unknown key pair ${String(v.key)}`);
    if (v.status !== undefined && !['running', 'stopped', 'terminated'].includes(v.status)) fail(`${at}: status is running, stopped or terminated`);
    if (v.diskSize !== undefined && (!Number.isInteger(v.diskSize) || v.diskSize < MIN_DISK || v.diskSize > MAX_DISK)) fail(`${at}: diskSize is ${MIN_DISK}..${MAX_DISK} GB (default ${DEFAULT_DISK})`);
    if (v.userData !== undefined && (typeof v.userData !== 'string' || v.userData.length > 4000 || userDataProblem(v.userData))) fail(`${at}: userData is a #!/bin/bash or #!/bin/sh script of at most 4000 characters`);
    if (v.files !== undefined && (!Array.isArray(v.files) || v.files.length > 40 || v.files.some(f => typeof f.path !== 'string' || !f.path.startsWith('/') || f.path.split('/').includes('..') || !['dir', 'file', 'link'].includes(f.kind)))) fail(`${at}: files are at most 40 files with absolute paths`);
    if (v.tags !== undefined && Object.entries(v.tags).some(([k, x]) => !/^[A-Za-z0-9_.:-]{1,64}$/.test(k) || typeof x !== 'string' || !/^\S{0,128}$/.test(x))) fail(`${at}: tags are key=value without spaces`);
  }
  const addresses = c.addresses ?? [];
  if (addresses.length > 5) fail('at most 5 static IPs');
  const attached = addresses.flatMap(a => a.vm === undefined ? [] : [a.vm]);
  unique('attached VM', attached);
  for (const name of attached) if (!live.includes(name)) fail(`a static IP is attached to ${name}, which is not a running or stopped seeded VM`);
  return problems;
}

