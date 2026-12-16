import type { FsNode, FsState } from './fs';
import type { Seconds } from './clock';
import type { StateServer } from './tf-remote';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md): the account of the made-up provider 白鷺雲 that the egret CLI
 * acts on — machine types and images (teaching prices in 元), key pairs, virtual machines, their root disks and static
 * IPs. Pure data; the operations are egret-account.ts, a running VM's machine is a host of state.net (E7), and E42
 * (Terraform) is meant to create, change and destroy the same records through egret-account.ts.
 *
 * Addresses are documentation ranges: public IPs come from 203.0.113.0/24 (a new one at every start), static IPs from
 * 198.51.100.0/24, private IPs from the account's subnet 10.0.1.0/24 (kept for the VM's whole life).
 */

/** A machine type: vCPUs, memory (GiB), the price per running hour (元, at most one decimal) and what it suits. */
export interface CloudType { name: string; vcpus: number; memory: number; price: number; use: string }
/** An image: its name (egret vm create --image), the OS it installs, the login user and /etc/os-release. */
export interface CloudImage { name: string; os: string; user: string; osRelease: string }
/** An imported key pair: its name and the public key line (ssh-ed25519 AAAA… comment). */
export interface CloudKey { name: string; publicLine: string; fingerprint: string }
export type VmStatus = 'running' | 'stopped' | 'terminated';
/** What happened to a VM, oldest first (checks read it; E42 can too). */
export interface CloudEvent { at: Seconds; what: 'created' | 'stopped' | 'started' | 'terminated' | 'resized'; detail?: string }
export interface CloudVm {
  id: string; name: string; type: string; image: string; key?: string; status: VmStatus;
  /** Kept from creation to termination. */
  privateIp: string;
  /** The ephemeral public IP of a running VM without a static IP. */
  publicIp?: string;
  /** The static IP attached to it (it stays through stop and start). */
  staticIp?: string;
  disk: string; launched: Seconds; tags: readonly (readonly [string, string])[];
  /** The user data's exit status at the first boot (none: the VM had no user data). */
  userData?: { status: number };
  /** What egret vm console prints. */
  console: readonly string[];
  /** The seed of its SSH host key (it keeps the key through stop and start). */
  hostSeed: string;
  events: readonly CloudEvent[];
  /** E44: the subnet it is in and the security groups attached to it (ids). None: the account's own 10.0.1.0/24, as before E44. */
  subnet?: string; groups?: readonly string[];
  /** A stopped VM's machine (its disk and configuration; nothing runs). */
  saved?: FsState;
}
/** A root disk (GB). keep: not deleted when its VM is terminated. A kept disk of a terminated VM is available and keeps its files. */
export interface CloudDisk { id: string; size: number; vm?: string; keep: boolean; created: Seconds; files?: ReadonlyMap<string, FsNode> }
/** A static IP of the account, attached to a VM or idle. */
export interface CloudAddress { address: string; vm?: string }
export interface CloudState {
  account: string; region: string; zone: string;
  types: readonly CloudType[]; images: readonly CloudImage[]; keys: readonly CloudKey[];
  vms: readonly CloudVm[]; disks: readonly CloudDisk[]; addresses: readonly CloudAddress[];
  /** The last numbers handed out (ids, the public and static pools); never reused. */
  counters: { vm: number; disk: number; publicIp: number; staticIp: number };
  /** A new VM's machine before its first boot (built from the lesson machine by egret-lesson.ts). */
  template: FsState;
  /** E43: the states and locks on https://state.shirasagi.example. */
  states?: StateServer;
  /** E44 (docs/curriculum/CLD0_E44_NETWORK.md): networks and what is in them; only an account of the tf-network profile has the slot. */
  networks?: CloudNetworks;
}

/** E44: a private network, its subnets (used: the last address handed out), security groups and the rules that let connections in. */
export interface CloudNetwork { id: string; name: string; cidr: string }
export interface CloudSubnet { id: string; network: string; name: string; cidr: string; zone: string; public: boolean; used: number }
export interface CloudGroup { id: string; network: string; name: string }
/** Who may open a connection to one TCP port of everything the group is attached to: a range or the members of a group. */
export interface CloudRule { id: string; group: string; port: number; cidr?: string; source?: string }
export interface CloudBalancer { id: string; name: string; address: string; subnets: readonly string[]; groups: readonly string[]; targets: readonly string[]; port: number }
export interface CloudDatabase { id: string; name: string; endpoint: string; type: string; subnets: readonly string[]; groups: readonly string[]; multiZone: boolean; encrypted: boolean; backupDays: number; created: Seconds }
export interface CloudNetworks {
  networks: readonly CloudNetwork[]; subnets: readonly CloudSubnet[]; groups: readonly CloudGroup[]; rules: readonly CloudRule[]; balancers: readonly CloudBalancer[]; databases: readonly CloudDatabase[];
  /** The last number of each kind of id; never reused. */
  last: Readonly<Record<string, number>>;
}

export const DEFAULT_REGION = 'egret-north-1';
/** The default machine types (CLD02: a standard host is 12.0 元 an hour in egret-north-1). */
export const DEFAULT_TYPES: readonly CloudType[] = [
  { name: 'micro-1', vcpus: 1, memory: 1, price: 1.5, use: '測試、流量很小的網站' },
  { name: 'std-2', vcpus: 2, memory: 8, price: 12, use: '一般網站與應用程式（CPU 與記憶體平衡）' },
  { name: 'std-4', vcpus: 4, memory: 16, price: 24, use: '流量較大的網站' },
  { name: 'cpu-4', vcpus: 4, memory: 8, price: 20, use: '影像轉檔、批次運算（CPU 密集）' },
  { name: 'mem-2', vcpus: 2, memory: 16, price: 16, use: '快取、記憶體內資料庫（記憶體密集）' },
];
const release = (version: string, codename: string, full: string) =>
  `PRETTY_NAME="Ubuntu ${full}"\nNAME="Ubuntu"\nVERSION_ID="${version}"\nVERSION="${full} (${codename[0].toUpperCase()}${codename.slice(1)} ${codename === 'noble' ? 'Numbat' : 'Jellyfish'})"\nVERSION_CODENAME=${codename}\nID=ubuntu\nID_LIKE=debian\n`;
export const DEFAULT_IMAGES: readonly CloudImage[] = [
  { name: 'ubuntu-24.04', os: 'Ubuntu 24.04 LTS', user: 'ubuntu', osRelease: release('24.04', 'noble', '24.04.1 LTS') },
  { name: 'ubuntu-22.04', os: 'Ubuntu 22.04 LTS', user: 'ubuntu', osRelease: release('22.04', 'jammy', '22.04.5 LTS') },
];
/** 元 per GB of disk a month, 元 per hour of an idle static IP (attached to a stopped VM or to none); a month is 730 hours. */
export const DISK_PRICE = 3, IDLE_IP_PRICE = 0.5, HOURS = 730;
/** E44: 元 per hour of a load balancer and of one copy of a database (CLD13's prices: 2 and 15). */
export const BALANCER_PRICE = 2, DATABASE_TYPES: Readonly<Record<string, number>> = { 'db-micro-1': 4, 'db-std-2': 15, 'db-std-4': 30 };
export const DEFAULT_DISK = 20, MIN_DISK = 8, MAX_DISK = 1000;
export const SUBNET = '10.0.1.0/24', GATEWAY = '10.0.1.1';
/** At most this many VMs an account ever creates (private IPs 10.0.1.11 … 10.0.1.250). */
export const MAX_VMS = 240;
export const NAME = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export const KEY_NAME = /^[A-Za-z0-9._-]{1,64}$/;

export const vmId = (n: number) => `vm-${String(n).padStart(4, '0')}`;
export const diskId = (n: number) => `disk-${String(n).padStart(4, '0')}`;
export const privateIpOf = (n: number) => `10.0.1.${10 + n}`;
/** The n-th public IP of the pool (203.0.113.10 … 203.0.113.250, then around again). */
export const publicIpOf = (n: number) => `203.0.113.${10 + ((n - 1) % 241)}`;
export const staticIpOf = (n: number) => `198.51.100.${19 + n}`;

/** The VM a name or id means: an id exactly, else the newest VM of that name that is not terminated, else the newest of that name. */
export function findVm(c: CloudState, ref: string): CloudVm | undefined {
  const byId = c.vms.find(v => v.id === ref);
  if (byId) return byId;
  const named = c.vms.filter(v => v.name === ref);
  return named.filter(v => v.status !== 'terminated').at(-1) ?? named.at(-1);
}
export const typeOf = (c: CloudState, name: string) => c.types.find(t => t.name === name);
export const imageOf = (c: CloudState, name: string) => c.images.find(i => i.name === name);
/** The public address a VM answers on: its static IP, else its ephemeral one (none when it is not running). */
export const addressOf = (v: CloudVm) => v.status === 'running' ? v.staticIp ?? v.publicIp : undefined;
export const label = (v: CloudVm) => `${v.id} (${v.name})`;
export const priceText = (n: number) => n.toFixed(1);

/** One line of the bill: what it is, its status and its cost a month (whole 元; an hour is the month ÷ 730). */
export interface BillLine { resource: string; status: string; month: number }
/** The account's cost as it stands: running VMs by type, every disk by size, idle static IPs, load balancers and the copies of databases. */
export function billOf(c: CloudState): BillLine[] {
  const out: BillLine[] = [];
  for (const v of c.vms.filter(x => x.status !== 'terminated')) {
    const t = typeOf(c, v.type);
    out.push({ resource: `${v.id} ${v.name} (${v.type})`, status: v.status, month: v.status === 'running' && t ? Math.round(t.price * HOURS) : 0 });
  }
  for (const d of c.disks) out.push({ resource: `${d.id} (${d.size} GB)`, status: d.vm ? 'in-use' : 'available', month: d.size * DISK_PRICE });
  for (const a of c.addresses) {
    const v = a.vm ? c.vms.find(x => x.id === a.vm) : undefined;
    out.push({ resource: a.address, status: v ? `${v.name} (${v.status})` : 'idle', month: v?.status === 'running' ? 0 : Math.round(IDLE_IP_PRICE * HOURS) });
  }
  for (const b of c.networks?.balancers ?? []) out.push({ resource: `${b.id} ${b.name}`, status: 'running', month: BALANCER_PRICE * HOURS });
  for (const d of c.networks?.databases ?? []) out.push({ resource: `${d.id} ${d.name} (${d.type})`, status: d.multiZone ? 'two zones' : 'one zone', month: DATABASE_TYPES[d.type] * HOURS * (d.multiZone ? 2 : 1) });
  return out;
}
