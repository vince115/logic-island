import { machineState, type TerminalMachine } from '@/lib/terminal/lesson';
import { CLOUD_PROFILE, run, type ShellProfile } from '@/lib/terminal/shell';
import { keyPair } from '@/lib/terminal/ssh';
import type { FsState } from '@/lib/terminal/fs';
import type { TerminalCloud } from '@/lib/terminal/egret-lesson';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md): a learner's laptop with an ed25519 key pair (E7), init scripts for
 * --user-data and a 白鷺雲 account, and a session helper like the other stages' fixtures.
 */
export const KEY = keyPair('e41:mei', 'mei@mei-laptop');
export const OTHER_KEY = keyPair('e41:other', 'ops@lighthouse');
const dir = (path: string, owner = 'root', mode = 0o755) => ({ path, kind: 'dir' as const, mode, owner });
const file = (path: string, content: string, owner = 'mei', mode = 0o644) => ({ path, kind: 'file' as const, mode, owner, content });
export const NGINX_INIT = ['#!/bin/bash', 'apt install -y nginx', 'echo "<h1>lighthouse web-1</h1>" > /var/www/html/index.html', ''].join('\n');
export const BROKEN_INIT = ['#!/bin/bash', 'set -e', 'apt install -y nginxx', 'echo never', ''].join('\n');
export const NOTE_INIT = ['#!/bin/bash', 'echo "booted by cloud-init" > /root/first-boot.txt', 'mkdir -p /srv/data', 'echo "orders 42" > /srv/data/orders.txt', ''].join('\n');

export const cloudLab: TerminalMachine = {
  id: 'cld-41', title: '梅的筆電', user: 'mei', host: 'mei-laptop', cwd: '/home/mei', profile: 'cloud', address: '192.168.1.20',
  files: [
    dir('/home'), dir('/home/mei', 'mei', 0o750), dir('/home/mei/.ssh', 'mei', 0o700),
    file('/home/mei/.ssh/id_ed25519', KEY.privateText, 'mei', 0o600), file('/home/mei/.ssh/id_ed25519.pub', `${KEY.publicLine}\n`),
    file('/home/mei/init-web.sh', NGINX_INIT), file('/home/mei/broken.sh', BROKEN_INIT), file('/home/mei/note.sh', NOTE_INIT),
    file('/home/mei/cloud.yaml', '#cloud-config\npackages:\n  - nginx\n'), file('/home/mei/other.pub', `${OTHER_KEY.publicLine}\n`),
  ],
  cloud: { account: 'lighthouse-dev' },
};
export const withCloud = (cloud: Partial<TerminalCloud>, m: TerminalMachine = cloudLab): TerminalMachine => ({ ...m, cloud: { ...m.cloud!, ...cloud } });

export interface Logged { out: string[]; err: string[]; status: number }
export function session(from: FsState | TerminalMachine, profile: ShellProfile = CLOUD_PROFILE, ...commands: string[]) {
  let state = 'files' in from ? machineState(from) : from;
  const log: Logged[] = [];
  for (const cmd of commands) {
    const r = run(state, cmd, profile);
    state = r.state;
    log.push({ out: r.lines.filter(l => l.kind === 'out').map(l => l.text), err: r.lines.filter(l => l.kind === 'err').map(l => l.text), status: r.state.status ?? 0 });
  }
  return { state, log, last: log.at(-1)! };
}
export const lab = (...commands: string[]) => session(cloudLab, CLOUD_PROFILE, ...commands);
export const IMPORT = 'egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub';
export const CREATE_WEB = 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh';
/** ssh options that accept a new host key (the first connection to a new VM). */
export const SSH = 'ssh -o StrictHostKeyChecking=accept-new';
