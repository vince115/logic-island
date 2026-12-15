import { describe, expect, it } from 'vitest';
import { machineState } from '@/lib/terminal/lesson';
import { unbox } from './support/terraform-fixture';
import { DEV_URL, HOST, http, keptAt, LOCKING, LOGIN, REMOTE, remoteIds, remoteLab, remoteState } from './support/terraform-remote-fixture';
import { APPLY, FILES, INIT, put, summary, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43b (docs/curriculum/CLD0_E43_STATE.md §4): the lock of a state on a server, and terraform force-unlock.
 * Texts: hashicorp/terraform v1.17.3, internal/command/clistate/state.go, internal/states/statemgr/locker.go, unlock.go.
 */
const err = (l: { err: string[] }) => unbox(l.err).join(' ').replace(/ +/g, ' ').trim();
const ID = '5c1f3b52-8d0e-4a6f-9a27-0f6f2d1f7c11';
const CI = { id: ID, operation: 'OperationTypeApply', who: 'ci@runner-7', created: '2026-11-22 09:52:10' };
const up = tfs(remoteLab(), LOGIN, INIT, APPLY).state;
/** The same state with somebody else's lock on it. */
const held = (from = up, lock: object = CI) => ({ ...from, cloud: { ...from.cloud!, states: { ...from.cloud!.states!, at: from.cloud!.states!.at.map(x => x.address === DEV_URL ? { ...x, lock: machineLock(lock) } : x) } } });
const machineLock = (lock: object) => machineState(remoteLab(REMOTE, { at: [{ path: 'lighthouse/dev', lock: lock as typeof CI }] })).cloud!.states!.at[0].lock!;
const locked = held();
const MESSAGE = ['Error: Error acquiring the state lock', '', 'Error message: HTTP remote state already locked:', `ID=${ID}`, 'Lock Info:', `  ID:        ${ID}`, '  Path:', '  Operation: OperationTypeApply', '  Who:       ci@runner-7', '  Version:   1.17.3',
  '  Created:   2026-11-22 09:52:10 +0000 UTC', '  Info:', '', '', 'Terraform acquires a state lock to protect the state from being written'];

describe('a state that somebody else has locked', () => {
  it('stops whatever would change it, and says who holds it, since when and for what', () => {
    const s = tfs(locked, 'terraform plan', APPLY, 'terraform destroy -auto-approve', 'terraform state mv module.web module.site', 'terraform state rm egret_keypair.me', 'terraform state rm module.web.egret_static_ip.main');
    for (const l of s.log) { expect(unbox(l.err).slice(0, MESSAGE.length)).toEqual(MESSAGE); expect(l.status).toBe(1); expect(l.out).toEqual([]); }
    expect(err(s.log[0])).toContain('For most commands, you can disable locking with the "-lock=false" flag, but this is not recommended.');
    expect(s.state.cloud).toEqual(locked.cloud);
    const gone = held(tfs(up, 'terraform state rm module.web.egret_static_ip.main').state);
    expect(unbox(tfs(gone, 'terraform import module.web.egret_static_ip.main 198.51.100.20').last.err)[0]).toBe(MESSAGE[0]);
  });
  it('can still be read', () => {
    const s = tfs(locked, 'terraform state list', 'terraform state pull', 'terraform output', 'terraform show', 'terraform validate', INIT);
    expect(s.log.map(l => [l.status, l.err])).toEqual(s.log.map(() => [0, []]));
  });
  it('is found before what is wrong in the files, and after a password that is missing', () => {
    expect(unbox(tfs(put(locked, 'dev/outputs.tf', 'output "ip" {\n  value = var.nothing\n}\n'), 'terraform plan').last.err)[0]).toBe(MESSAGE[0]);
    expect(err(tfs(locked, 'unset TF_HTTP_PASSWORD TF_HTTP_USERNAME', 'terraform plan').last)).toContain('requires auth');
  });
  it('is written all the same with -lock=false: nothing protects it then', () => {
    const s = tfs(locked, 'terraform plan -lock=false', 'terraform state rm -lock=false module.web.egret_static_ip.main');
    expect(s.log.map(l => l.status)).toEqual([0, 0]);
    expect(remoteState(s.state).serial).toBe(remoteState(up).serial + 1);
    expect(keptAt(s.state)!.lock).toEqual(keptAt(locked)!.lock);
  });
  it('does not stop a folder whose backend has no lock_address — and nothing says so', () => {
    const open = put(locked, 'dev/backend.tf', http({ address: DEV_URL })), s = tfs(open, 'terraform init -reconfigure', APPLY, 'terraform state rm module.web.egret_static_ip.main');
    expect(s.log.map(l => [l.status, l.err])).toEqual([[0, []], [0, []], [0, []]]);
    expect(Object.keys(remoteIds(s.state))).toHaveLength(2);
    expect(s.log.flatMap(l => l.out).join('\n')).not.toMatch(/lock(?! file)/i);
  });
  it('refuses the move of a local state', () => {
    const lab = tfs(remoteLab(FILES, { at: [{ path: 'lighthouse/dev', lock: CI }] }), INIT, APPLY).state, s = tfs(put(lab, 'dev/backend.tf', REMOTE['dev/backend.tf']), LOGIN, 'echo yes | terraform init');
    expect(unbox(s.last.err)[0]).toBe(MESSAGE[0]);
    expect(s.last.status).toBe(1);
    expect(s.state.nodes.get('/home/mei/infra/dev/terraform.tfstate')!.content).not.toBe('');
    expect(s.state.cloud).toEqual(lab.cloud);
    const all = tfs(put(lab, 'dev/backend.tf', REMOTE['dev/backend.tf']), LOGIN, 'echo yes | terraform init -lock=false');
    expect(all.last.status).toBe(0);
    expect(Object.keys(remoteIds(all.state))).toHaveLength(3);
    expect(keptAt(all.state)!.lock).toEqual(keptAt(lab)!.lock);
  });
});

describe('the lock of one\'s own command', () => {
  it('is released when the command ends, also with an error', () => {
    const s = tfs(up, 'terraform plan', 'terraform plan -var nothing=1', 'terraform state mv egret_vm.x egret_vm.y', 'echo no | terraform destroy', 'terraform state rm module.web.egret_static_ip.main');
    expect(s.log.map(l => l.status)).toEqual([0, 1, 1, 1, 0]);
    expect(keptAt(s.state)!.lock).toBeUndefined();
    const more = tfs(s.state, 'terraform import module.web.egret_static_ip.main 198.51.100.20', 'terraform state mv -dry-run module.web module.site', 'terraform plan -out=p', 'terraform apply p');
    expect(more.log.map(l => l.status)).toEqual([0, 0, 0, 0]);
    expect(keptAt(more.state)!.lock).toBeUndefined();
  });
  it('stays when the backend has a lock_address but no unlock_address: the next command meets it', () => {
    const { unlock_address: _u, ...half } = LOCKING;
    void _u;
    const s = tfs(put(up, 'dev/backend.tf', http(half)), 'terraform init -reconfigure', 'terraform plan', 'terraform plan');
    expect(s.log.map(l => l.status)).toEqual([0, 0, 1]);
    expect(unbox(s.log[2].err).slice(0, 9)).toEqual([MESSAGE[0], '', MESSAGE[2], expect.stringMatching(/^ID=[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/), 'Lock Info:', expect.stringMatching(/^ {2}ID: {8}[0-9a-f-]{36}$/), '  Path:', '  Operation: OperationTypePlan', '  Who:       mei@mei-laptop']);
    const again = tfs(put(up, 'dev/backend.tf', http(half)), 'terraform init -reconfigure', 'terraform plan', 'terraform plan');
    expect(again.log).toEqual(s.log);
  });
  it('fails at an address that is no lock, before anything is done and after', () => {
    const at = (args: object) => tfs(put(up, 'dev/backend.tf', http({ ...LOCKING, ...args })), 'terraform init -reconfigure', 'terraform state rm egret_keypair.me');
    const lock = at({ lock_address: `${HOST}/locks/dev` }), unlock = at({ unlock_address: `${HOST}/locks/dev` });
    expect(err(lock.last)).toContain('Error: Error acquiring the state lock Error message: Unexpected HTTP response code 404 Terraform acquires a state lock');
    expect(lock.state.cloud).toEqual(up.cloud);
    expect(err(unlock.last)).toContain('Error: Error releasing the state lock Error message: Unexpected HTTP response code 404 Terraform acquires a lock when accessing your state');
    expect(err(unlock.last)).toContain('In this scenario, please call the "force-unlock" command to unlock the state manually.');
    expect(Object.keys(remoteIds(unlock.state))).toHaveLength(2);
    expect(keptAt(unlock.state)!.lock).toMatchObject({ operation: 'state-rm' });
  });
  it('of another address locks that one: dev with prod\'s lock', () => {
    const wrong = { ...LOCKING, lock_address: `${HOST}/lighthouse/prod/lock` }, s = tfs(put(up, 'dev/backend.tf', http(wrong)), 'terraform init -reconfigure', 'terraform plan');
    expect(keptAt(s.state, `${HOST}/lighthouse/prod`)).toMatchObject({ lock: { operation: 'OperationTypePlan' } });
    expect(keptAt(s.state)!.lock).toBeUndefined();
    expect(s.last.status).toBe(1); // and its own unlock_address has no lock to release
  });
});

describe('terraform force-unlock', () => {
  const ASK = ['Do you really want to force-unlock?', '  Terraform will remove the lock on the remote state.', '  This will allow local Terraform commands to modify this state, even though it', '  may still be in use. Only \'yes\' will be accepted to confirm.', '', '  Enter a value: '];
  const DONE = ['Terraform state has been successfully unlocked!', '', 'The state has been unlocked, and Terraform commands should now be able to', 'obtain a new lock on the remote state.'];
  it('asks first, then removes the lock and changes nothing else', () => {
    const s = tfs(locked, `echo yes | terraform force-unlock ${ID}`, 'terraform plan');
    expect(s.log[0]).toEqual({ out: [...ASK, ...DONE], err: [], status: 0 });
    expect(keptAt(s.state)).toEqual(keptAt(up));
    expect(summary(s.log[1].out)).toMatch(/^No changes\./);
    expect(tfs(locked, `terraform force-unlock -force ${ID}`).last).toEqual({ out: DONE, err: [], status: 0 });
  });
  it('is cancelled by any other answer, and by none', () => {
    const s = tfs(locked, `echo no | terraform force-unlock ${ID}`, `echo YES | terraform force-unlock ${ID}`, `terraform force-unlock ${ID}`);
    expect(s.log[0]).toEqual({ out: [...ASK, 'force-unlock cancelled.'], err: [], status: 1 });
    expect(s.log[1].out.at(-1)).toBe('force-unlock cancelled.');
    expect(s.log[2].status).toBe(1);
    expect(s.log[2].err.join(' ')).toContain(`echo yes | terraform force-unlock ${ID}`);
    expect(s.state.cloud).toEqual(locked.cloud);
  });
  it('does not compare the ID: the http backend never sends it', () => {
    expect(keptAt(tfs(locked, 'terraform force-unlock -force 1234').state)!.lock).toBeUndefined();
  });
  it('wants one argument, a lock and a state on a server', () => {
    const none = tfs(locked, 'terraform force-unlock').last;
    expect(none.err[0]).toBe('Expected a single argument: LOCK_ID');
    expect(none.err[1]).toMatch(/^用法：terraform force-unlock/);
    expect(none.status).toBe(1);
    expect(tfs(up, `terraform force-unlock -force ${ID}`).last).toEqual({ out: [], err: ['Failed to unlock state: Unexpected HTTP response code 409'], status: 1 });
    const local = tfs(FILES, INIT, APPLY, `echo yes | terraform force-unlock ${ID}`, `terraform force-unlock -force ${ID}`);
    expect(local.log[2]).toEqual({ out: [], err: ['Local state cannot be unlocked by another process'], status: 1 });
    expect(local.log[3]).toEqual({ out: [], err: ['Failed to unlock state: LocalState not locked'], status: 1 });
  });
  it('says it has worked when there is no unlock_address, and the lock is still there', () => {
    const { unlock_address: _u, ...half } = LOCKING;
    void _u;
    const s = tfs(put(locked, 'dev/backend.tf', http(half)), 'terraform init -reconfigure', `terraform force-unlock -force ${ID}`);
    expect(s.last).toEqual({ out: DONE, err: [], status: 0 });
    expect(keptAt(s.state)!.lock).toEqual(keptAt(locked)!.lock);
  });
  it('has a help page, and the list of commands names it', () => {
    const s = tfs(up, 'terraform force-unlock -help', 'terraform -help', 'terraform init -help');
    expect(s.log[0].out[0]).toBe('用法：terraform force-unlock [-force] 鎖的ID');
    expect(s.log[0].out.join('\n')).toMatch(/還在執行/);
    expect(s.log[1].out.join('\n')).toMatch(/force-unlock/);
    expect(s.log[2].out.join('\n')).toMatch(/-migrate-state[\s\S]*-reconfigure/);
  });
});
