import { childrenOf, parentOf, type FsNode, type FsState } from './fs';
import type { Seconds } from './clock';
import { hostKey, readSshdConfig } from './ssh';
import { macFor } from './sockets';
import { MAX_JOURNAL, setUpUnits } from './services';
import { applyConfig, masterOf, testConfig } from './nginx';
import { asUser, runText } from './script';
import type { ShellProfile } from './shell';
import { routeOf, subnetOf } from './egret-network';
import { GATEWAY, type CloudImage, type CloudKey, type CloudState, type CloudType, type CloudVm } from './egret-model';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §4): a VM's machine. The account's template (an Ubuntu-like server
 * with OpenSSH, built once by the lesson) becomes the VM at its first boot: its name as the host name, its private IP on
 * eth0, its own SSH host key, the type's CPUs and memory, the image's /etc/os-release, the key pair in the login user's
 * authorized_keys, and then cloud-init runs the user data once, as root, with the E8 interpreter (apt, systemctl… of the
 * VM). A later start boots the same disk again: the processes of the template, then every unit enabled at boot.
 */

const USER_DATA = '/var/lib/cloud/instance/user-data.txt', PART = '/var/lib/cloud/instance/scripts/part-001', OUTPUT_LOG = '/var/log/cloud-init-output.log';
const MAX_CONSOLE = 200, MAX_LOG = 4000;

/** A copy of the nodes with the folders of path made (root's, 755) and the node written. */
function put(nodes: Map<string, FsNode>, path: string, node: FsNode): void {
  const parts = parentOf(path).split('/').filter(Boolean);
  for (let i = 1; i <= parts.length; i++) {
    const p = `/${parts.slice(0, i).join('/')}`;
    if (!nodes.has(p)) nodes.set(p, { kind: 'dir', mode: 0o755, owner: 'root' });
  }
  nodes.set(path, node);
}
const file = (content: string, mode = 0o644, owner = 'root', group?: string): FsNode => ({ kind: 'file', mode, owner, ...group ? { group } : {}, content });

/** /etc/hosts of a VM (Ubuntu's, with its host name). */
const hostsText = (name: string) => ['127.0.0.1 localhost', `127.0.1.1 ${name}`, '', '# The following lines are desirable for IPv6 capable hosts', '::1 localhost ip6-localhost ip6-loopback', 'ff02::1 ip6-allnodes', 'ff02::2 ip6-allrouters', ''].join('\n');

/** The VM's identity on a machine: host name, eth0 with its private IP, the gateway, its own host key. */
function withIdentity(s: FsState, c: CloudState, v: CloudVm): FsState {
  const nodes = new Map(s.nodes);
  nodes.set('/etc/hostname', file(`${v.name}\n`));
  nodes.set('/etc/hosts', file(hostsText(v.name)));
  const at = subnetOf(c, v), { prefix, gateway } = at ? routeOf(at) : { prefix: 24, gateway: GATEWAY }; // E44: its own subnet's
  const eth0 = { name: 'eth0', address: v.privateIp, prefix, mac: macFor(`${c.account}/${v.id}/eth0`) };
  return {
    ...s, nodes, host: v.name,
    ...s.sockets ? { sockets: { ...s.sockets, interfaces: [eth0], gateway, connections: [] } } : {},
    ...s.sshd ? { sshd: { ...s.sshd, ...hostKey(v.hostSeed, v.name) } } : {},
  };
}
/** The type's CPUs and memory, the clock at boot and the root disk's size (df). */
function withHardware(s: FsState, t: CloudType | undefined, size: number, now: Seconds): FsState {
  const clock = s.clock!;
  return {
    ...s, clock: { ...clock, now, boot: now, load: [0, 0, 0], cpus: t?.vcpus ?? clock.cpus, memory: { total: (t?.memory ?? 2) * 1024, cache: 256, swap: 0 } },
    mounts: [{ path: '/', device: '/dev/vda1', type: 'ext4', size: size * 1048576 - 262144, used: 2202009 }],
  };
}
const journalOf = (s: FsState, now: Seconds, entries: { id: string; message: string }[]): FsState =>
  s.journal ? { ...s, journal: [...s.journal, ...entries.map(e => ({ time: now, id: e.id, priority: 6, message: e.message }))].slice(-MAX_JOURNAL) } : s;

/** E14: an nginx master started by a package or at boot reads its configuration (the template's nginx data has no applied one). */
export function settleNginx(s: FsState): FsState {
  if (!s.nginx || s.nginx.applied || !masterOf(s)) return s;
  const t = testConfig(s);
  return 'conf' in t ? applyConfig(s, t.conf) : s;
}

const fingerprintLines = (s: FsState, name: string) => ['-----BEGIN SSH HOST KEY FINGERPRINTS-----', `256 ${s.sshd?.fingerprint ?? ''} root@${name} (ED25519)`, '-----END SSH HOST KEY FINGERPRINTS-----'];

export interface FirstBoot { state: FsState; console: string[]; userData?: { status: number } }
/**
 * The first boot of VM v: the template with its identity, the image, the key pair and the files the lesson put on its disk;
 * then the user data (a #! script) run once by cloud-init as root in /, its output in /var/log/cloud-init-output.log.
 */
export function firstBoot(c: CloudState, v: CloudVm, o: { image: CloudImage; type?: CloudType; key?: CloudKey; userData?: string; size: number; files?: readonly (readonly [string, FsNode])[] }, now: Seconds, profile: ShellProfile): FirstBoot {
  const t = c.template, user = o.image.user;
  let s: FsState = withHardware(withIdentity({ ...t, processes: (t.processes ?? []).map(p => ({ ...p, start: now })) }, c, v), o.type, o.size, now);
  const nodes = new Map(s.nodes);
  nodes.set('/etc/os-release', file(o.image.osRelease));
  const home = `/home/${user}`;
  if (o.key) {
    put(nodes, `${home}/.ssh`, { kind: 'dir', mode: 0o700, owner: user });
    nodes.set(`${home}/.ssh/authorized_keys`, file(`${o.key.publicLine}\n`, 0o600, user));
  }
  for (const [path, node] of o.files ?? []) put(nodes, path, node);
  const console = [`Booting ${o.image.os} on ${v.type} (${o.type?.vcpus ?? '?'} vCPU, ${o.type?.memory ?? '?'} GiB)`, `cloud-init: set the host name to ${v.name}`,
    o.key ? `cloud-init: added key pair ${o.key.name} to ${home}/.ssh/authorized_keys` : 'cloud-init: no key pair (nobody can log in with a key)'];
  s = journalOf({ ...s, nodes }, now, [{ id: 'cloud-init', message: `Cloud-init: set hostname ${v.name}` }]);
  console.push(...fingerprintLines(s, v.name));
  if (o.userData === undefined) {
    console.push('cloud-init: no user data', `${v.name} login:`);
    return { state: s, console };
  }
  const n2 = new Map(s.nodes);
  put(n2, USER_DATA, file(o.userData, 0o600));
  put(n2, PART, file(o.userData, 0o700));
  s = { ...s, nodes: n2 };
  const x = asUser(s, 'root', '/', st => runText(st, o.userData!, profile, { name: PART }));
  const output = x.events.map(e => e.data).join('');
  const lines = output.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const head = `cloud-init: running user data (${PART})`, tail = `cloud-init: user data finished with exit status ${x.status}`;
  const n3 = new Map(x.state.nodes), log = [head, ...lines, tail, ''].join('\n');
  put(n3, OUTPUT_LOG, file(log.length > MAX_LOG ? `${log.slice(0, MAX_LOG - 40)}\n…（模擬環境：其餘省略）\n` : log, 0o640, 'root', 'adm'));
  s = journalOf(settleNginx({ ...x.state, nodes: n3, user: 'root', home: '/root', cwd: '/root' }), now, [{ id: 'cloud-init', message: `Cloud-init: user data finished with exit status ${x.status}` }]);
  console.push(head, ...lines, tail, `${v.name} login:`);
  return { state: s, console: console.slice(-MAX_CONSOLE), userData: { status: x.status } };
}

/** The units a disk starts at boot (links in multi-user.target.wants), but the ones the template already runs. */
function enabledUnits(s: FsState, t: FsState): string[] {
  const running = t.services?.runtime ?? {};
  return childrenOf(s.nodes, '/etc/systemd/system/multi-user.target.wants').map(p => p.slice(p.lastIndexOf('/') + 1))
    .filter(n => n.endsWith('.service') && running[n]?.active !== 'active');
}
/** A start after a stop: the same disk with the template's processes, every unit enabled at boot started, the type's hardware, sshd's configuration read again. */
export function reboot(c: CloudState, v: CloudVm, saved: FsState, size: number, now: Seconds): { state: FsState; console: string[] } {
  const t = c.template;
  const { nginx: _n, jobs: _j, ...rest } = saved;
  void _n; void _j;
  let s: FsState = {
    ...rest, processes: (t.processes ?? []).map(p => ({ ...p, start: now })), lastPid: t.lastPid, status: 0,
    ...saved.services ? { services: { ...saved.services, runtime: { ...t.services?.runtime ?? {} } } } : {},
    ...t.nginx ? { nginx: { ...t.nginx } } : {},
    ...saved.sshd ? { sshd: { ...saved.sshd, applied: readSshdConfig(saved.nodes, !!saved.sshd.forwarding).options } } : {},
  };
  s = withHardware(withIdentity(s, c, v), c.types.find(x => x.name === v.type), size, now);
  s = settleNginx(setUpUnits(s, enabledUnits(s, t), () => undefined));
  const console = [`Booting ${c.images.find(i => i.name === v.image)?.os ?? v.image} on ${v.type}`, 'cloud-init: user data runs only at the first boot (not again)', ...fingerprintLines(s, v.name), `${v.name} login:`];
  return { state: journalOf(s, now, [{ id: 'systemd', message: 'Startup finished.' }]), console };
}
