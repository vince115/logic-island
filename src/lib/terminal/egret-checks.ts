import type { FsState } from './fs';
import { installedOf } from './packages';
import { probe } from './http';
import type { NetIo } from './sockets';
import { diskFiles, vmMachine } from './egret-account';
import { addressOf, findVm, KEY_NAME, NAME } from './egret-model';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §7): the checks of a 白鷺雲 account.
 *   cloud-vm   a VM (by name) exists or not, with its status, type, image, key pair, a static IP, how its user data ended,
 *              whether it was stopped and started again, packages installed and units active on it, what its web server
 *              answers at its current public address (from the learner's machine), a file on its disk;
 *   cloud-disk the root disk of a VM is in use, available (kept after termination) or deleted;
 *   cloud-key  a key pair exists (with the public key of a file of the learner's machine) or not.
 */

export type CloudCheck =
  | { kind: 'cloud-vm'; name: string; absent?: true; status?: 'running' | 'stopped' | 'terminated'; type?: string; image?: string; key?: string; staticIp?: boolean;
    userData?: 'succeeded' | 'failed' | 'none'; restarted?: true; installed?: string[]; active?: string[]; http?: { path?: string; status?: number; body?: string }; file?: { path: string; contains?: string } }
  | { kind: 'cloud-disk'; vm: string; status: 'in-use' | 'available' | 'deleted' }
  | { kind: 'cloud-key'; name: string; absent?: true; publicKey?: string };

const LINE = (t: unknown, max = 200) => typeof t === 'string' && t.length >= 1 && t.length <= max && !t.includes('\n');
const UNIT = /^[A-Za-z0-9@._-]{1,64}$/;
const PATH = (p: unknown) => typeof p === 'string' && p.startsWith('/') && p.length <= 200 && !p.split('/').includes('..');

export function cloudCheckProblems(c: CloudCheck, cloud: boolean): string | null {
  if (!cloud) return `a ${c.kind} check needs a cloud machine (engine stage E41)`;
  switch (c.kind) {
    case 'cloud-vm': {
      if (!NAME.test(c.name)) return 'a cloud-vm check needs a VM name';
      const more = [c.status, c.type, c.image, c.key, c.staticIp, c.userData, c.restarted, c.installed, c.active, c.http, c.file].some(v => v !== undefined);
      if (c.absent && more) return 'a cloud-vm check with absent checks nothing else';
      if (c.status !== undefined && !['running', 'stopped', 'terminated'].includes(c.status)) return 'a cloud-vm check\'s status is running, stopped or terminated';
      if ((c.type !== undefined && !NAME.test(c.type)) || (c.image !== undefined && !LINE(c.image, 64)) || (c.key !== undefined && !KEY_NAME.test(c.key))) return 'a cloud-vm check\'s type, image and key are names';
      if (c.userData !== undefined && !['succeeded', 'failed', 'none'].includes(c.userData)) return 'a cloud-vm check\'s userData is succeeded, failed or none';
      if ((c.installed !== undefined && (!Array.isArray(c.installed) || !c.installed.every(n => LINE(n, 64)))) || (c.active !== undefined && (!Array.isArray(c.active) || !c.active.every(u => typeof u === 'string' && UNIT.test(u))))) return 'a cloud-vm check\'s installed and active are lists of package and unit names';
      if (c.http !== undefined && (typeof c.http !== 'object' || c.http === null || (c.http.path !== undefined && !(typeof c.http.path === 'string' && c.http.path.startsWith('/') && LINE(c.http.path)))
        || (c.http.status !== undefined && !(Number.isInteger(c.http.status) && c.http.status >= 100 && c.http.status <= 599)) || (c.http.body !== undefined && !LINE(c.http.body)))) return 'a cloud-vm check\'s http is { path?: /…, status?: 100..599, body?: text it contains }';
      if (c.http !== undefined && c.status !== undefined && c.status !== 'running') return 'a cloud-vm check with http needs a running VM';
      if (c.file !== undefined && (!PATH(c.file.path) || (c.file.contains !== undefined && !LINE(c.file.contains)))) return 'a cloud-vm check\'s file is { path: /…, contains?: text }';
      return null;
    }
    case 'cloud-disk':
      if (!NAME.test(c.vm) || !['in-use', 'available', 'deleted'].includes(c.status)) return 'a cloud-disk check needs a VM name and a status: in-use, available or deleted';
      return null;
    case 'cloud-key':
      if (!KEY_NAME.test(c.name) || (c.absent && c.publicKey !== undefined) || (c.publicKey !== undefined && !PATH(c.publicKey))) return 'a cloud-key check needs a key pair name and, unless absent, may name a .pub file of the machine';
      return null;
  }
}

export function describeCloudCheck(c: CloudCheck): string {
  switch (c.kind) {
    case 'cloud-vm': {
      if (c.absent) return `白鷺雲應該沒有名為 ${c.name} 的虛擬機`;
      const more = [c.status ? `狀態 ${c.status}` : '', c.type ? `機型 ${c.type}` : '', c.image ? `映像 ${c.image}` : '', c.key ? `金鑰對 ${c.key}` : '',
        c.staticIp === true ? '綁定固定 IP' : c.staticIp === false ? '沒有綁定固定 IP' : '',
        c.userData === 'succeeded' ? '初始化腳本執行成功' : c.userData === 'failed' ? '初始化腳本執行失敗' : c.userData === 'none' ? '沒有初始化腳本' : '',
        c.restarted ? '停止後再啟動過' : '', c.installed?.length ? `安裝了 ${c.installed.join('、')}` : '', c.active?.length ? `${c.active.join('、')} 在執行` : '',
        c.http ? `它的公有 IP 的 ${c.http.path ?? '/'}${c.http.status !== undefined ? ` 回應 ${c.http.status}` : ''}${c.http.body ? `，內容含有「${c.http.body}」` : ''}` : '',
        c.file ? `磁碟上有 ${c.file.path}${c.file.contains ? `（含有「${c.file.contains}」）` : ''}` : ''].filter(Boolean);
      return `白鷺雲應該有名為 ${c.name} 的虛擬機${more.length ? `（${more.join('、')}）` : ''}`;
    }
    case 'cloud-disk': return `虛擬機 ${c.vm} 的根磁碟應該${c.status === 'in-use' ? '仍在使用中' : c.status === 'available' ? '保留下來（available）' : '已經刪除'}`;
    case 'cloud-key': return c.absent ? `白鷺雲應該沒有名為 ${c.name} 的金鑰對` : `白鷺雲應該有名為 ${c.name} 的金鑰對${c.publicKey ? `（公鑰是 ${c.publicKey}）` : ''}`;
  }
}

export function cloudCheckFailure(c: CloudCheck, end: FsState, resolve: NetIo['resolve']): string | null {
  const cloud = end.cloud;
  if (!cloud) return '這台機器沒有白鷺雲的帳號';
  switch (c.kind) {
    case 'cloud-vm': {
      const v = findVm(cloud, c.name);
      if (c.absent) return v && v.status !== 'terminated' ? `仍然有名為 ${c.name} 的虛擬機（${v.status}）` : null;
      if (!v) return `沒有名為 ${c.name} 的虛擬機`;
      if (c.status && v.status !== c.status) return `它是 ${v.status}`;
      if (c.type && v.type !== c.type) return `它的機型是 ${v.type}`;
      if (c.image && v.image !== c.image) return `它的映像是 ${v.image}`;
      if (c.key && v.key !== c.key) return v.key ? `它的金鑰對是 ${v.key}` : '它沒有金鑰對';
      if (c.staticIp !== undefined && !!v.staticIp !== c.staticIp) return v.staticIp ? `它綁定了固定 IP ${v.staticIp}` : '它沒有綁定固定 IP';
      if (c.userData) {
        const got = !v.userData ? 'none' : v.userData.status === 0 ? 'succeeded' : 'failed';
        if (got !== c.userData) return got === 'none' ? '它建立時沒有初始化腳本' : got === 'failed' ? `它的初始化腳本以結束狀態 ${v.userData!.status} 失敗` : '它的初始化腳本執行成功了';
      }
      if (c.restarted && !v.events.some(e => e.what === 'started')) return '它沒有停止後再啟動過';
      const m = vmMachine(end, v);
      if ((c.installed?.length || c.active?.length) && !m) return `它是 ${v.status}，沒有機器可以檢查`;
      for (const name of c.installed ?? []) if (!m!.packages || !installedOf(m!.packages, name)) return `它沒有安裝 ${name}`;
      for (const unit of c.active ?? []) {
        const name = unit.includes('.') ? unit : `${unit}.service`, got = m!.services?.runtime[name]?.active ?? 'inactive';
        if (got !== 'active') return `它的 ${name} 是 ${got}`;
      }
      if (c.http) {
        const address = addressOf(v);
        if (!address) return `它是 ${v.status}，沒有公有 IP`;
        const r = probe(end, `http://${address}${c.http.path ?? '/'}`, resolve);
        if ('error' in r) return r.error;
        if (c.http.status !== undefined && r.status !== c.http.status) return `http://${address}${c.http.path ?? '/'} 回應 ${r.status}`;
        if (c.http.body !== undefined && !r.body.includes(c.http.body)) return `http://${address}${c.http.path ?? '/'} 的內容沒有「${c.http.body}」`;
      }
      if (c.file) {
        const node = diskFiles(end, v)?.get(c.file.path);
        if (!node || node.kind !== 'file') return `它的磁碟上沒有 ${c.file.path}`;
        if (c.file.contains !== undefined && !(node.content ?? '').includes(c.file.contains)) return `${c.file.path} 沒有「${c.file.contains}」`;
      }
      return null;
    }
    case 'cloud-disk': {
      const v = findVm(cloud, c.vm);
      if (!v) return `沒有名為 ${c.vm} 的虛擬機`;
      const d = cloud.disks.find(x => x.id === v.disk), got = !d ? 'deleted' : d.vm ? 'in-use' : 'available';
      return got === c.status ? null : got === 'deleted' ? `它的根磁碟 ${v.disk} 已經刪除` : `它的根磁碟 ${v.disk} 是 ${got}`;
    }
    case 'cloud-key': {
      const k = cloud.keys.find(x => x.name === c.name);
      if (c.absent) return k ? `仍然有名為 ${c.name} 的金鑰對` : null;
      if (!k) return `沒有名為 ${c.name} 的金鑰對`;
      if (c.publicKey !== undefined) {
        const line = (end.nodes.get(c.publicKey)?.content ?? '').split('\n')[0].trim();
        if (line.split(/\s+/).slice(0, 2).join(' ') !== k.publicLine.split(/\s+/).slice(0, 2).join(' ')) return `它的公鑰不是 ${c.publicKey}`;
      }
      return null;
    }
  }
}
