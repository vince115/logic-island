import { describe, expect, it } from 'vitest';
import { checkTerminalExercise, describeCheck, terminalContentProblems, type TerminalCheck, type TerminalExercise, type TerminalMachine } from '@/lib/terminal/lesson';
import { cloudLab, CREATE_WEB, IMPORT, SSH, withCloud } from './support/cloud-fixture';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §7): the checks cloud-vm, cloud-disk and cloud-key, the E7 ssh check
 * on a VM, their validation, and a whole exercise (solution, mistakes, a variant) the way CLD03 will write one.
 */
const ex = (checks: TerminalCheck[], solution: string[], more: Partial<TerminalExercise> = {}): TerminalExercise => ({
  id: 'x', title: 'x', machine: cloudLab.id, statement: 'x', checks, solution, mistakes: [{ commands: ['true'], why: 'x' }], hints: [], explanation: 'x', ...more });
const run = (checks: TerminalCheck[], commands: string[], m: TerminalMachine = cloudLab) => checkTerminalExercise(ex(checks, commands), [m], commands).results.map(r => r.ok ? 'ok' : r.message.split('，但')[1]);
const WEB: TerminalCheck = { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-2', image: 'ubuntu-24.04', key: 'mei-laptop', staticIp: false, userData: 'succeeded',
  installed: ['nginx'], active: ['nginx'], http: { path: '/', status: 200, body: 'lighthouse web-1' }, file: { path: '/var/www/html/index.html', contains: 'lighthouse' } };

describe('the check cloud-vm', () => {
  it('reads the VM, what its user data did and what its web server answers at its current public IP', () => {
    expect(run([WEB], [IMPORT, CREATE_WEB])).toEqual(['ok']);
    expect(run([WEB], [IMPORT, CREATE_WEB, 'egret vm stop web-1', 'egret vm start web-1'])).toEqual(['ok']);
    expect(run([{ ...WEB, restarted: true }], [IMPORT, CREATE_WEB])).toEqual(['它沒有停止後再啟動過']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', restarted: true, http: { body: 'lighthouse' } }], [IMPORT, CREATE_WEB, 'egret vm stop web-1', 'egret vm start web-1'])).toEqual(['ok']);
    expect(describeCheck(WEB)).toBe('白鷺雲應該有名為 web-1 的虛擬機（狀態 running、機型 std-2、映像 ubuntu-24.04、金鑰對 mei-laptop、沒有綁定固定 IP、初始化腳本執行成功、安裝了 nginx、nginx 在執行、它的公有 IP 的 / 回應 200，內容含有「lighthouse web-1」、磁碟上有 /var/www/html/index.html（含有「lighthouse」））');
  });
  it('says what differs', () => {
    expect(run([WEB], [])).toEqual(['沒有名為 web-1 的虛擬機']);
    expect(run([WEB], [IMPORT, 'egret vm create --name web-1 --image ubuntu-24.04 --type micro-1 --key mei-laptop --user-data init-web.sh'])).toEqual(['它的機型是 micro-1']);
    expect(run([WEB], [IMPORT, 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --user-data init-web.sh'])).toEqual(['它沒有金鑰對']);
    expect(run([WEB], [IMPORT, 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop'])).toEqual(['它建立時沒有初始化腳本']);
    expect(run([WEB], [IMPORT, 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data broken.sh'])).toEqual(['它的初始化腳本以結束狀態 100 失敗']);
    expect(run([{ ...WEB, userData: undefined }], [IMPORT, 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop'])).toEqual(['它沒有安裝 nginx']);
    expect(run([WEB], [IMPORT, CREATE_WEB, 'egret vm stop web-1'])).toEqual(['它是 stopped']);
    expect(run([{ ...WEB, status: undefined }], [IMPORT, CREATE_WEB, `${SSH} ubuntu@203.0.113.10 'sudo systemctl stop nginx'`])).toEqual(['它的 nginx.service 是 inactive']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', http: { body: 'lighthouse' } }], [IMPORT, CREATE_WEB, `${SSH} ubuntu@203.0.113.10 'sudo systemctl stop nginx'`])).toEqual(['203.0.113.10 的 80 埠沒有程式在監聽']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', http: { body: 'welcome' } }], [IMPORT, CREATE_WEB])).toEqual(['http://203.0.113.10/ 的內容沒有「welcome」']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', staticIp: true }], [IMPORT, CREATE_WEB])).toEqual(['它沒有綁定固定 IP']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', installed: ['nginx'] }], [IMPORT, CREATE_WEB, 'egret vm terminate web-1'])).toEqual(['它是 terminated，沒有機器可以檢查']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', absent: true }, { kind: 'cloud-vm', name: 'web-2', absent: true }], [IMPORT, CREATE_WEB])).toEqual(['仍然有名為 web-1 的虛擬機（running）', 'ok']);
    expect(run([{ kind: 'cloud-vm', name: 'web-1', absent: true }], [IMPORT, CREATE_WEB, 'egret vm terminate web-1'])).toEqual(['ok']);
  });
  it('reads the files of a stopped VM and of a kept disk', () => {
    const file: TerminalCheck = { kind: 'cloud-vm', name: 'db-1', file: { path: '/srv/data/orders.txt', contains: 'orders 42' } };
    const create = 'egret vm create --name db-1 --image ubuntu-24.04 --type mem-2 --user-data note.sh';
    expect(run([file], [create, 'egret vm stop db-1'])).toEqual(['ok']);
    expect(run([file], [`${create} --keep-disk`, 'egret vm terminate db-1'])).toEqual(['ok']);
    expect(run([file], [create, 'egret vm terminate db-1'])).toEqual(['它的磁碟上沒有 /srv/data/orders.txt']);
  });
});

describe('the checks cloud-disk and cloud-key, and ssh on a VM', () => {
  it('tells an in-use, a kept and a deleted root disk apart', () => {
    const disk = (status: 'in-use' | 'available' | 'deleted'): TerminalCheck => ({ kind: 'cloud-disk', vm: 'web-1', status });
    const create = 'egret vm create --name web-1 --image ubuntu-24.04 --type micro-1';
    expect(run([disk('in-use'), disk('available')], [create])).toEqual(['ok', '它的根磁碟 disk-0001 是 in-use']);
    expect(run([disk('available'), disk('deleted')], [`${create} --keep-disk`, 'egret vm terminate web-1'])).toEqual(['ok', '它的根磁碟 disk-0001 是 available']);
    expect(run([disk('deleted'), disk('available')], [create, 'egret vm terminate web-1'])).toEqual(['ok', '它的根磁碟 disk-0001 已經刪除']);
    expect(run([disk('available')], [`${create} --keep-disk`, 'egret vm terminate web-1', 'egret disk delete disk-0001'])).toEqual(['它的根磁碟 disk-0001 已經刪除']);
    expect(describeCheck(disk('available'))).toBe('虛擬機 web-1 的根磁碟應該保留下來（available）');
  });
  it('checks a key pair and that it is the learner\'s public key', () => {
    const key: TerminalCheck = { kind: 'cloud-key', name: 'mei-laptop', publicKey: '/home/mei/.ssh/id_ed25519.pub' };
    expect(run([key], [IMPORT])).toEqual(['ok']);
    expect(run([key], ['egret keypair import --name mei-laptop --public-key-file other.pub'])).toEqual(['它的公鑰不是 /home/mei/.ssh/id_ed25519.pub']);
    expect(run([key, { kind: 'cloud-key', name: 'ops', absent: true }], [])).toEqual(['沒有名為 mei-laptop 的金鑰對', 'ok']);
    expect(describeCheck(key)).toBe('白鷺雲應該有名為 mei-laptop 的金鑰對（公鑰是 /home/mei/.ssh/id_ed25519.pub）');
  });
  it('lets the E7 ssh check log in to a VM by its name', () => {
    const ssh: TerminalCheck = { kind: 'ssh', host: 'web-1', user: 'ubuntu', method: 'publickey', allowed: true };
    expect(run([ssh], [IMPORT, CREATE_WEB])).toEqual(['ok']);
    expect(run([ssh], ['egret vm create --name web-1 --image ubuntu-24.04 --type std-2'])[0]).not.toBe('ok');
  });
  it('checks the checks', () => {
    const problems = (c: TerminalCheck, m: TerminalMachine = cloudLab) => terminalContentProblems({ machines: [m], examples: [], exercises: [ex([c], [IMPORT], { machine: m.id })] });
    expect(problems({ kind: 'cloud-vm', name: 'web-1', absent: true, status: 'running' })).toContain('exercise x: a cloud-vm check with absent checks nothing else');
    expect(problems({ kind: 'cloud-vm', name: 'Web 1' })).toContain('exercise x: a cloud-vm check needs a VM name');
    expect(problems({ kind: 'cloud-vm', name: 'web-1', userData: 'ok' as never })).toContain('exercise x: a cloud-vm check\'s userData is succeeded, failed or none');
    expect(problems({ kind: 'cloud-vm', name: 'web-1', status: 'stopped', http: {} })).toContain('exercise x: a cloud-vm check with http needs a running VM');
    expect(problems({ kind: 'cloud-vm', name: 'web-1', file: { path: 'relative' } })).toContain('exercise x: a cloud-vm check\'s file is { path: /…, contains?: text }');
    expect(problems({ kind: 'cloud-disk', vm: 'web-1', status: 'gone' as never })).toContain('exercise x: a cloud-disk check needs a VM name and a status: in-use, available or deleted');
    expect(problems({ kind: 'cloud-key', name: 'k', absent: true, publicKey: '/x.pub' })[0]).toMatch(/a cloud-key check needs a key pair name/);
    expect(problems({ kind: 'cloud-vm', name: 'web-1' }, { ...cloudLab, profile: 'autoscaling', cloud: undefined })).toContain('exercise x: a cloud-vm check needs a cloud machine (engine stage E41)');
    // An E7 ssh check names a VM the exercise creates (not a seeded remote): accepted on a cloud machine only.
    const ssh: TerminalCheck = { kind: 'ssh', host: 'web-1', user: 'ubuntu', method: 'publickey', allowed: true };
    expect(problems(ssh).filter(p => /ssh check/.test(p))).toEqual([]);
    expect(problems({ ...ssh, host: 'Web 1' })).toContain('exercise x: an ssh check needs a remote machine named Web 1 (engine stage E7)');
    expect(problems({ kind: 'known-host', host: 'web-1' } as TerminalCheck).some(p => /known-host check needs a remote machine named web-1/.test(p))).toBe(true);
  });
});

describe('an exercise the way CLD03 writes one', () => {
  const machine = withCloud({ keypairs: [{ name: 'mei-laptop', publicKey: '/home/mei/.ssh/id_ed25519.pub' }], vms: [{ name: 'old-web', type: 'micro-1', image: 'ubuntu-22.04', key: 'mei-laptop' }] });
  const exercise: TerminalExercise = ex([WEB, { kind: 'cloud-vm', name: 'old-web', status: 'stopped' }, { kind: 'cloud-disk', vm: 'old-web', status: 'in-use' }],
    [CREATE_WEB, 'egret vm stop old-web', 'egret vm list'], {
      mistakes: [{ commands: [CREATE_WEB, 'egret vm terminate old-web'], why: '終止會刪除根磁碟' }, { commands: ['egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop', 'egret vm stop old-web'], why: '沒有初始化腳本' }],
      variants: [{ label: '帳號裡已經有兩台虛擬機', files: [], cloud: { ...machine.cloud!, vms: [{ name: 'api', type: 'std-2', image: 'ubuntu-24.04' }, ...machine.cloud!.vms!] } }],
    });
  it('validates: the solution passes on the machine and its variant, every mistake fails', () => {
    expect(terminalContentProblems({ machines: [machine], examples: [], exercises: [exercise] })).toEqual([]);
    const v = checkTerminalExercise(exercise, [machine], exercise.solution);
    expect(v.ok).toBe(true);
    const typed = checkTerminalExercise(exercise, [machine], [CREATE_WEB, 'egret vm stop old-web']);
    expect(typed.ok).toBe(true);
    expect(checkTerminalExercise(exercise, [machine], exercise.mistakes[0].commands).results.map(r => r.ok)).toEqual([true, false, false]);
  });
  it('refuses a variant\'s cloud below the cloud profile', () => {
    const below = { ...cloudLab, profile: 'autoscaling' as const, cloud: undefined };
    const p = terminalContentProblems({ machines: [below], examples: [], exercises: [{ ...ex([{ kind: 'output' } as never], ['true']), variants: [{ label: 'v', files: [], cloud: { account: 'x' } }] }] });
    expect(p).toContain('exercise x: variant v: cloud needs the cloud profile (engine stage E41)');
  });
});
