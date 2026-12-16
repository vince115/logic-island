import type { FsState } from './fs';
import { isoText } from './clock';
import type { ShellProfile } from './shell';
import { EGRET_HELP, NETWORK_HELP } from './egret-help';
import {
  allocateIp, attachIp, createVm, deleteDisk, deleteKey, detachIp, importKey, releaseIp, resizeVm, startVm, stopVm, terminateVm, type Op,
} from './egret-account';
import { isPrivate, membersOf, subnetOf } from './egret-network';
import { addressOf, billOf, findVm, HOURS, label, priceText, typeOf, type CloudState, type CloudVm } from './egret-model';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §2): egret, the CLI of the made-up provider 白鷺雲 — its own
 * subcommand syntax (egret vm create --name … --image … --type …), English output like a real CLI, errors as
 * `egret: error: …`, and a help page for every command. It only prints; the account's rules are egret-account.ts.
 */

export interface EgretIo {
  out(line: string): void; err(line: string): void; profile: ShellProfile;
  /** A file of the learner's machine, as the session's user reads it. */
  read(name: string): { text: string } | { error: string };
}
export interface EgretResult { state: FsState; status: number }

const VALUED = ['--name', '--image', '--type', '--key', '--user-data', '--disk-size', '--tag', '--public-key-file', '--vm'];
const BOOLEAN = ['--keep-disk', '--help', '-h'];
interface Parsed { pos: string[]; flags: Map<string, string[]>; on: Set<string> }
function parse(args: readonly string[], allowed: readonly string[]): Parsed | { error: string } {
  const pos: string[] = [], flags = new Map<string, string[]>(), on = new Set<string>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-') || a === '-') { pos.push(a); continue; }
    const eq = a.indexOf('='), flag = eq > 0 ? a.slice(0, eq) : a;
    if (BOOLEAN.includes(flag) && eq < 0) { on.add(flag === '-h' ? '--help' : flag); continue; }
    if (!VALUED.includes(flag) || !allowed.includes(flag)) return { error: `unknown flag: ${flag}` };
    const value = eq > 0 ? a.slice(eq + 1) : args[++i];
    if (value === undefined) return { error: `flag needs an argument: ${flag}` };
    flags.set(flag, [...flags.get(flag) ?? [], value]);
  }
  return { pos, flags, on };
}

/** A table with columns padded by the widest cell (two spaces between columns). */
function table(rows: readonly (readonly string[])[]): string[] {
  const widths = rows[0].map((_, i) => Math.max(...rows.map(r => r[i].length)));
  return rows.map(r => r.map((cell, i) => i === r.length - 1 ? cell : cell.padEnd(widths[i])).join('  ').trimEnd());
}
const kv = (pairs: readonly (readonly [string, string])[]) => { const w = Math.max(...pairs.map(([k]) => k.length)) + 2; return pairs.map(([k, v]) => `${`${k}:`.padEnd(w)}${v}`); };
const NOTE = '（價格是教學用的虛構數字，單位：元）';
const READ_ERRORS: Readonly<Record<string, string>> = { ENOENT: 'no such file or directory', ENOTDIR: 'not a directory', EACCES: 'permission denied', ELOOP: 'too many levels of symbolic links', EISDIR: 'is a directory' };
const readError = (code: string) => READ_ERRORS[code] ?? code;

/** egret's commands and the flags each takes. */
const COMMANDS: Readonly<Record<string, readonly string[]>> = {
  'egret account': [], 'egret vm images': [], 'egret vm types': [], 'egret vm list': [], 'egret vm show': [], 'egret vm stop': [], 'egret vm start': [],
  'egret vm terminate': [], 'egret vm console': [], 'egret vm resize': ['--type'],
  'egret vm create': ['--name', '--image', '--type', '--key', '--user-data', '--disk-size', '--tag'],
  'egret keypair import': ['--name', '--public-key-file'], 'egret keypair list': [], 'egret keypair delete': [],
  'egret disk list': [], 'egret disk delete': [],
  'egret ip allocate': [], 'egret ip list': [], 'egret ip attach': ['--vm'], 'egret ip detach': [], 'egret ip release': [],
  'egret billing': [],
};
/** How many operands each command takes. */
const OPERANDS: Readonly<Record<string, number>> = {
  'egret vm show': 1, 'egret vm stop': 1, 'egret vm start': 1, 'egret vm terminate': 1, 'egret vm console': 1, 'egret vm resize': 1,
  'egret keypair delete': 1, 'egret disk delete': 1, 'egret ip attach': 1, 'egret ip detach': 1, 'egret ip release': 1,
};
const GROUPS = ['vm', 'keypair', 'disk', 'ip'];
/** E44: what an account with networks has besides (only to read: terraform creates them), and the names people try. */
const NETWORK_COMMANDS: typeof COMMANDS = { ...COMMANDS, 'egret sg list': [], 'egret db list': [] }, NETWORK_GROUPS = [...GROUPS, 'sg', 'db'], ONLY_TERRAFORM = ['network', 'subnet', 'lb', 'rule'];

export function egret(state: FsState, args: readonly string[], io: EgretIo): EgretResult {
  const words = ['egret'], networks = !!state.cloud?.networks, commands = networks ? NETWORK_COMMANDS : COMMANDS, pages = networks ? NETWORK_HELP : EGRET_HELP;
  let i = 0;
  if (args[0] === 'help') { const topic = ['egret', ...args.slice(1)].join(' '); (pages[topic] ?? pages.egret).forEach(io.out); return { state, status: 0 }; }
  while (i < args.length && !args[i].startsWith('-') && (words.length === 1 || (words.length === 2 && (networks ? NETWORK_GROUPS : GROUPS).includes(words[1])))) {
    const next = [...words, args[i]].join(' ');
    if (!commands[next] && !pages[next]) break;
    words.push(args[i++]);
  }
  const name = words.join(' '), rest = args.slice(i);
  const usage = (line: string): EgretResult => { io.err(`egret: error: ${line}`); io.err(`Run '${name} --help' for usage.`); return { state, status: 1 }; };
  const help = () => { pages[name].forEach(io.out); return { state, status: 0 }; };
  if (!commands[name]) {
    if (rest.some(a => a === '--help' || a === '-h') || !rest.length) return help();
    if (networks && (name === 'egret sg' || name === 'egret db' || (name === 'egret' && ONLY_TERRAFORM.includes(rest[0])))) {
      io.err(`egret: error: 模擬環境不支援 ${name} ${rest[0]}：網路、安全群組、負載平衡器與資料庫在這裡只能用 terraform 建立、修改與刪除；egret 只能看（egret sg list、egret db list）`);
      return { state, status: 1 };
    }
    return usage(`unknown command "${rest[0]}" for "${name}"`);
  }
  const p = parse(rest, commands[name]);
  if ('error' in p) return usage(p.error);
  if (p.on.has('--help')) return help();
  if (p.on.has('--keep-disk') && name !== 'egret vm create') return usage('unknown flag: --keep-disk');
  const want = OPERANDS[name] ?? 0;
  if (p.pos.length !== want) return usage(want ? `${name.slice(6)} needs ${want === 1 ? 'one argument' : `${want} arguments`}` : `unexpected argument "${p.pos[0]}"`);
  const c = state.cloud;
  if (!c) { io.err('egret: error: no account is configured on this machine（模擬環境：這台機器沒有白鷺雲的帳號資料）'); return { state, status: 1 }; }
  const one = (flag: string) => p.flags.get(flag)?.at(-1);
  const done = <T extends object>(r: Op<T>, print: (x: { state: FsState } & T) => void): EgretResult => {
    if ('error' in r) { io.err(`egret: error: ${r.error}`); return { state, status: 1 }; }
    print(r);
    return { state: r.state, status: 0 };
  };
  switch (name) {
    case 'egret account': kv([['Account', c.account], ['Region', c.region], ['Zone', c.zone]]).forEach(io.out); return { state, status: 0 };
    case 'egret vm images': table([['IMAGE', 'OS', 'LOGIN USER'], ...c.images.map(m => [m.name, m.os, m.user])]).forEach(io.out); return { state, status: 0 };
    case 'egret vm types':
      table([['TYPE', 'VCPU', 'MEMORY', 'PRICE/HR', 'FOR'], ...c.types.map(t => [t.name, String(t.vcpus), `${t.memory} GiB`, priceText(t.price), t.use])]).forEach(io.out);
      io.out(`${NOTE.slice(0, -1)}；停止的虛擬機不收機型的費用）`);
      return { state, status: 0 };
    case 'egret vm list': {
      if (!c.vms.length) { io.out('No VMs.'); return { state, status: 0 }; }
      table([['ID', 'NAME', 'TYPE', 'IMAGE', 'STATUS', 'PUBLIC IP', 'PRIVATE IP'], ...c.vms.map(v => [v.id, v.name, v.type, v.image, v.status, addressOf(v) ?? '-', v.status === 'terminated' ? '-' : v.privateIp])]).forEach(io.out);
      return { state, status: 0 };
    }
    case 'egret vm show': case 'egret vm console': {
      const v = findVm(c, p.pos[0]);
      if (!v) return done({ error: `no VM named ${p.pos[0]} (egret vm list shows them)` }, () => undefined);
      (name === 'egret vm console' ? v.status === 'terminated' ? ['（模擬環境：終止的虛擬機沒有主控台）'] : v.console : showVm(c, v)).forEach(io.out);
      return { state, status: 0 };
    }
    case 'egret vm create': {
      const missing = ['--name', '--image', '--type'].filter(f => !one(f));
      if (missing.length) return usage(`required flag${missing.length > 1 ? 's' : ''} not set: ${missing.join(', ')}`);
      const tags: [string, string][] = [];
      for (const t of p.flags.get('--tag') ?? []) {
        const m = /^([A-Za-z0-9_.:-]{1,64})=(\S{0,128})$/.exec(t);
        if (!m) return usage(`invalid tag "${t}": write key=value`);
        tags.push([m[1], m[2]]);
      }
      const size = one('--disk-size');
      if (size !== undefined && !/^\d+$/.test(size)) return usage(`invalid disk size "${size}": a whole number of GB`);
      let userData: string | undefined;
      const file = one('--user-data');
      if (file !== undefined) {
        const r = io.read(file);
        if ('error' in r) { io.err(`egret: error: cannot read ${file}: ${readError(r.error)}`); return { state, status: 1 }; }
        const why = userDataProblem(r.text);
        if (why) { io.err(`egret: error: ${file}: ${why}`); return { state, status: 1 }; }
        userData = r.text;
      }
      const r = createVm(state, { name: one('--name')!, image: one('--image')!, type: one('--type')!, ...one('--key') !== undefined ? { key: one('--key') } : {}, ...userData !== undefined ? { userData } : {},
        ...size !== undefined ? { diskSize: Number(size) } : {}, ...p.on.has('--keep-disk') ? { keepDisk: true } : {}, tags }, io.profile);
      return done(r, x => {
        const v = x.vm, t = typeOf(x.state.cloud!, v.type)!, user = x.state.cloud!.images.find(m => m.name === v.image)?.user ?? 'ubuntu';
        io.out(`Created ${label(v)} in ${c.zone}`);
        kv([['Type', `${t.name} (${t.vcpus} vCPU, ${t.memory} GiB)`], ['Image', v.image], ['Public IP', v.publicIp!], ['Private IP', v.privateIp],
          ['User data', v.userData ? `exit status ${v.userData.status} (egret vm console ${v.name} shows its output)` : 'none']]).forEach(l => io.out(`  ${l}`));
        io.out(v.key ? `Log in with: ssh ${user}@${v.publicIp}` : 'No key pair: nobody can log in with a key (password login is off in the image).');
      });
    }
    case 'egret vm stop': return done(stopVm(state, p.pos[0]), x => {
      io.out(`Stopped ${label(x.vm)}`);
      if (x.released || x.vm.staticIp) io.out(x.released ? `Released public IP ${x.released}` : `Static IP ${x.vm.staticIp} stays attached`);
    });
    case 'egret vm start': return done(startVm(state, p.pos[0]), x => { io.out(`Started ${label(x.vm)}`); io.out(`Public IP: ${addressOf(x.vm) ?? `none (private subnet ${subnetOf(c, x.vm)?.name})`}${x.vm.staticIp ? ' (static)' : ''}`); });
    case 'egret vm terminate': return done(terminateVm(state, p.pos[0]), x => {
      io.out(`Terminated ${label(x.vm)}`);
      const d = c.disks.find(k => k.id === x.vm.disk);
      io.out(x.disk === 'deleted' ? `Deleted root disk ${x.vm.disk}${d ? ` (${d.size} GB)` : ''}` : `Kept root disk ${x.vm.disk}${d ? ` (${d.size} GB)` : ''}: it is billed until you delete it (egret disk delete ${x.vm.disk})`);
    });
    case 'egret vm resize': {
      const type = one('--type');
      if (!type) return usage('required flag not set: --type');
      return done(resizeVm(state, p.pos[0], type), x => io.out(`Changed ${label(x.vm)} from ${x.from} to ${x.vm.type}`));
    }
    case 'egret keypair import': {
      const keyName = one('--name'), file = one('--public-key-file');
      const missing = [keyName ? '' : '--name', file ? '' : '--public-key-file'].filter(Boolean);
      if (missing.length) return usage(`required flag${missing.length > 1 ? 's' : ''} not set: ${missing.join(', ')}`);
      const r = io.read(file!);
      if ('error' in r) { io.err(`egret: error: cannot read ${file}: ${readError(r.error)}`); return { state, status: 1 }; }
      return done(importKey(state, keyName!, r.text), x => io.out(`Imported key pair ${x.key.name} (ED25519 ${x.key.fingerprint})`));
    }
    case 'egret keypair list':
      if (!c.keys.length) { io.out('No key pairs.'); return { state, status: 0 }; }
      table([['NAME', 'TYPE', 'FINGERPRINT'], ...c.keys.map(k => [k.name, 'ED25519', k.fingerprint])]).forEach(io.out);
      return { state, status: 0 };
    case 'egret keypair delete': return done(deleteKey(state, p.pos[0]), () => io.out(`Deleted key pair ${p.pos[0]}`));
    case 'egret disk list': {
      if (!c.disks.length) { io.out('No disks.'); return { state, status: 0 }; }
      const owner = (id?: string) => { const v = id ? c.vms.find(x => x.id === id) : undefined; return v ? label(v) : '-'; };
      table([['ID', 'SIZE', 'STATUS', 'VM', 'DELETE ON TERMINATION'], ...c.disks.map(d => [d.id, `${d.size} GB`, d.vm ? 'in-use' : 'available', owner(d.vm), d.keep ? 'no' : 'yes'])]).forEach(io.out);
      return { state, status: 0 };
    }
    case 'egret disk delete': return done(deleteDisk(state, p.pos[0]), x => io.out(`Deleted ${x.disk.id} (${x.disk.size} GB)`));
    case 'egret ip allocate': return done(allocateIp(state), x => io.out(`Allocated static IP ${x.address}`));
    case 'egret ip list': {
      if (!c.addresses.length) { io.out('No static IPs.'); return { state, status: 0 }; }
      table([['ADDRESS', 'VM'], ...c.addresses.map(a => { const v = a.vm ? c.vms.find(x => x.id === a.vm) : undefined; return [a.address, v ? `${label(v)} ${v.status}` : '-']; })]).forEach(io.out);
      return { state, status: 0 };
    }
    case 'egret ip attach': {
      const vm = one('--vm');
      if (!vm) return usage('required flag not set: --vm');
      return done(attachIp(state, p.pos[0], vm), x => { io.out(`Attached ${p.pos[0]} to ${label(x.vm)}`); if (x.released) io.out(`Released public IP ${x.released}`); });
    }
    case 'egret ip detach': return done(detachIp(state, p.pos[0]), x => { io.out(`Detached ${p.pos[0]}${x.vm ? ` from ${label(x.vm)}` : ''}`); if (x.ip) io.out(`New public IP: ${x.ip}`); });
    case 'egret ip release': return done(releaseIp(state, p.pos[0]), () => io.out(`Released static IP ${p.pos[0]}`));
    case 'egret sg list': groupList(c).forEach(io.out); return { state, status: 0 };
    case 'egret db list': databaseList(c).forEach(io.out); return { state, status: 0 };
    case 'egret billing': {
      const bill = billOf(c), hour = (m: number) => (m / HOURS).toFixed(2), total = bill.reduce((n, b) => n + b.month, 0);
      table([['RESOURCE', 'STATUS', 'PER HOUR', 'PER MONTH'], ...bill.map(b => [b.resource, b.status, hour(b.month), String(b.month)]), ['TOTAL', '', hour(total), String(total)]]).forEach(io.out);
      io.out(`${NOTE.slice(0, -1)}；一個月以 ${HOURS} 小時計）`);
      return { state, status: 0 };
    }
  }
  return usage(`unknown command "${name}"`);
}

/** Why a file cannot be user data (the simulation runs #!/bin/bash and #!/bin/sh scripts), or null. */
export function userDataProblem(text: string): string | null {
  const first = text.split('\n')[0];
  if (first.startsWith('#cloud-config')) return 'user data must be a shell script starting with #!/bin/bash or #!/bin/sh（模擬環境不處理 #cloud-config，只在課文說明）';
  if (!/^#!\s*(\/usr\/bin\/env\s+(bash|sh)|\/(usr\/)?bin\/(bash|sh))\s*$/.test(first)) return 'user data must be a shell script starting with #!/bin/bash or #!/bin/sh';
  return null;
}

/** E44: the security groups and what has them, then every rule (which group's members or which addresses it lets in). */
function groupList(c: CloudState): string[] {
  const n = c.networks!, net = (id: string) => n.networks.find(x => x.id === id)?.name ?? id, group = (id: string) => n.groups.find(x => x.id === id)!;
  if (!n.groups.length) return ['No security groups.'];
  return [...table([['ID', 'NAME', 'NETWORK', 'ATTACHED TO'], ...n.groups.map(g => [g.id, g.name, net(g.network), membersOf(c, g.id).map(x => x.name).join(', ') || '-'])]), '',
    ...n.rules.length ? table([['RULE', 'GROUP', 'NETWORK', 'PORT', 'FROM'], ...n.rules.map(r => [r.id, group(r.group).name, net(group(r.group).network), String(r.port), r.cidr ?? group(r.source!).name])]) : ['No rules: nothing can connect to these groups.']];
}
/** E44: the databases; one without multi_zone is in the zone of its first subnet. */
function databaseList(c: CloudState): string[] {
  const n = c.networks!;
  if (!n.databases.length) return ['No databases.'];
  return table([['ID', 'NAME', 'TYPE', 'ZONES', 'ENCRYPTED', 'BACKUPS', 'CREATED'], ...n.databases.map(d => {
    const zones = [...new Set(d.subnets.map(id => n.subnets.find(x => x.id === id)!.zone))].slice(0, d.multiZone ? 2 : 1);
    return [d.id, d.name, d.type, zones.join(', '), d.encrypted ? 'yes' : 'no', d.backupDays ? `${d.backupDays} day${d.backupDays > 1 ? 's' : ''}` : 'none', isoText(d.created)];
  })]);
}

function showVm(c: CloudState, v: CloudVm): string[] {
  const at = subnetOf(c, v), groups = (v.groups ?? []).map(id => c.networks!.groups.find(g => g.id === id)?.name ?? id);
  const t = typeOf(c, v.type), img = c.images.find(m => m.name === v.image), d = c.disks.find(x => x.id === v.disk);
  const ip = isPrivate(c, v) ? '- (a private subnet has none)' : v.status !== 'running' ? v.staticIp ? `${v.staticIp} (static, attached)` : '- (a stopped VM has none; it gets a new one when it starts)'
    : v.staticIp ? `${v.staticIp} (static)` : `${v.publicIp} (ephemeral: it changes when the VM is stopped and started)`;
  const disk = d ? `${d.id}, ${d.size} GB, ${d.keep ? 'kept' : 'deleted'} on termination` : `${v.disk} (deleted)`;
  return kv([
    ['ID', v.id], ['Name', v.name], ['Status', v.status], ['Type', t ? `${t.name} (${t.vcpus} vCPU, ${t.memory} GiB, ${priceText(t.price)}/hr)` : v.type],
    ['Image', img ? `${img.name} (${img.os})` : v.image], ['Zone', at?.zone ?? c.zone], ['Key pair', v.key ?? '-'], ['Public IP', v.status === 'terminated' ? '-' : ip],
    ['Private IP', v.status === 'terminated' ? '-' : v.privateIp], ...at ? [['Subnet', `${at.name} (${at.cidr}, ${at.public ? 'public' : 'private'})`], ['Security groups', groups.join(', ') || '-']] as const : [], ['Root disk', disk],
    ['User data', v.userData ? `${v.userData.status === 0 ? 'succeeded' : 'failed'} at the first boot (exit status ${v.userData.status})` : 'none'],
    ['Launched', isoText(v.launched)], ['Tags', v.tags.length ? v.tags.map(([k, x]) => `${k}=${x}`).join(', ') : '-'],
  ]);
}
