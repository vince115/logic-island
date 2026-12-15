import { describe, expect, it } from 'vitest';
import { machineProblems, machineState } from '@/lib/terminal/lesson';
import { describeServerCheck, serverCheckProblems, type ServerCheck, type ServerLevels } from '@/lib/terminal/server-lesson';
import { terraformCheckFailure, type TerraformCheck } from '@/lib/terminal/terraform-checks';
import type { FsState } from '@/lib/terminal/fs';
import { DEV_URL, http, keptAt, LOCKING, LOGIN, PASSWORD, REMOTE, remoteLab } from './support/terraform-remote-fixture';
import { APPLY, FILES, INFRA, INIT, put, tfs } from './support/terraform-state-fixture';

/* Engine stage E43b (docs/curriculum/CLD0_E43_STATE.md §6): the checks tf-backend and tf-lock, and the E42 ones on a remote state. */
const dir = `${INFRA}/dev`;
const CI = { operation: 'OperationTypeApply', who: 'ci@runner-7', created: '2026-11-22 09:52:10' };
const up = tfs(remoteLab(), LOGIN, INIT, APPLY).state, local = tfs(remoteLab(FILES), INIT, APPLY).state;
const held = machineState(remoteLab(REMOTE, { at: [{ path: 'lighthouse/dev', lock: CI }] }));
const failure = (c: object, s: FsState) => terraformCheckFailure(c as TerraformCheck, s);
const says = (c: object) => describeServerCheck(c as ServerCheck), problem = (c: object, lv: object = { terraform: true, tfState: true }) => serverCheckProblems(c as ServerCheck, lv as ServerLevels, () => true);

describe('tf-backend', () => {
  const c = { kind: 'tf-backend', dir, address: DEV_URL, locking: true };
  it('passes when the state is there, locked when it is used, and none is left in the folder', () => {
    expect(failure(c, up)).toBeNull();
    expect(failure(c, tfs(put(local, 'dev/backend.tf', REMOTE['dev/backend.tf']), LOGIN, 'echo yes | terraform init').state)).toBeNull();
  });
  it('says what is missing', () => {
    const at = (args: Record<string, string>) => tfs(put(up, 'dev/backend.tf', http(args)), 'terraform init -reconfigure').state;
    expect(failure(c, local)).toMatch(/沒有 backend "http"/);
    expect(failure(c, put(local, 'dev/backend.tf', REMOTE['dev/backend.tf']))).toMatch(/還沒有執行 terraform init/);
    expect(failure(c, put(up, 'dev/backend.tf', http({ ...LOCKING, address: `${DEV_URL}x` })))).toMatch(/address 是 .*devx/);
    expect(failure(c, at({ address: DEV_URL }))).toMatch(/沒有設定 lock_address.*不會鎖定/);
    expect(failure(c, at({ address: DEV_URL, lock_address: LOCKING.lock_address }))).toMatch(/沒有設定 unlock_address.*鎖不會解開/);
    expect(failure(c, at({ ...LOCKING, lock_address: 'https://state.shirasagi.example/lighthouse/prod/lock' }))).toMatch(/lock_address 是 .*prod\/lock/);
    expect(failure({ ...c, locking: undefined }, at({ address: DEV_URL }))).toBeNull();
    expect(failure(c, tfs(remoteLab(), LOGIN, INIT).state)).toMatch(/還沒有 state/);
    expect(failure(c, at({ ...LOCKING, username: 'mei', password: PASSWORD }))).toBe('backend 裡寫了密碼，它會跟著設定檔進 Git；改用環境變數 TF_HTTP_PASSWORD');
    expect(failure(c, at({ ...LOCKING, username: 'mei' }))).toBeNull();
    expect(failure(c, put(up, 'dev/backend.tf', http({ ...LOCKING, username: 'mei' })))).toMatch(/改過之後還沒有重新執行 terraform init/);
    expect(failure(c, put(up, 'dev/terraform.tfstate', keptAt(up)!.text!))).toMatch(/本機的 terraform\.tfstate 還有內容/);
    expect(failure(c, put(up, 'dev/backend.tf', 'terraform {'))).toMatch(/設定檔有錯誤/);
  });
});

describe('tf-lock', () => {
  it('tells a lock that is there from one that is not', () => {
    expect(failure({ kind: 'tf-lock', address: DEV_URL, held: true }, held)).toBeNull();
    expect(failure({ kind: 'tf-lock', address: DEV_URL, held: false }, held)).toMatch(/還鎖著.*ci@runner-7/);
    expect(failure({ kind: 'tf-lock', address: DEV_URL, held: true }, up)).toMatch(/沒有鎖/);
    expect(failure({ kind: 'tf-lock', address: DEV_URL, held: false }, up)).toBeNull();
  });
});

describe('the other checks on a remote state', () => {
  const id = { kind: 'tf-resource', dir, address: 'module.web.egret_vm.main', attributes: { id: 'vm-0001' } };
  it('read the server without a password, and do not need the lock', () => {
    const anon = tfs(up, 'unset TF_HTTP_USERNAME TF_HTTP_PASSWORD').state, locked = { ...up, cloud: { ...up.cloud!, states: { ...up.cloud!.states!, at: up.cloud!.states!.at.map(x => ({ ...x, lock: keptAt(held)!.lock! })) } } };
    for (const s of [up, anon, locked]) { expect(failure(id, s)).toBeNull(); expect(failure({ kind: 'tf-plan', dir }, s)).toBeNull(); }
    expect(failure({ ...id, attributes: { id: 'vm-0002' } }, up)).toMatch(/id 是 "vm-0001"/);
  });
  it('do not read a local state that the folder no longer uses', () => {
    const before = put(local, 'dev/backend.tf', REMOTE['dev/backend.tf']);
    expect(failure({ kind: 'tf-plan', dir }, before)).toMatch(/Backend initialization required/);
    expect(failure(id, tfs(before, LOGIN, 'echo no | terraform init').state)).toMatch(/還沒有 state/);
    expect(failure(id, before)).toBeNull(); // init has not moved it yet: the state is still the local one
  });
});

describe('what a lesson may ask for', () => {
  const problems = (over: object, server: object = {}) => machineProblems({ ...remoteLab(REMOTE, server as never), ...over } as never);
  it('accepts a state server with states and locks', () => {
    expect(problems({}, { at: [{ path: 'lighthouse/dev', state: keptAt(up)!.text, lock: CI }, { path: 'lighthouse/prod' }] })).toEqual([]);
  });
  it('refuses a real-looking password, bad paths, bad states and bad locks', () => {
    const one = (at: object) => problems({}, { at: [at] }).join('\n');
    expect(problems({}, { password: 'hunter2' }).join()).toMatch(/password.*FAKE-/);
    expect(problems({}, { username: undefined }).join()).toMatch(/username and password/);
    expect(one({ path: '/dev' })).toMatch(/path/);
    expect(one({ path: 'dev/lock' })).toMatch(/path/);
    expect(one({ path: 'dev', state: '{' })).toMatch(/state/);
    for (const created of ['yesterday', 'yesterday 10:00:00', '2026-11-22']) expect(one({ path: 'dev', lock: { ...CI, created } })).toMatch(/lock/);
    expect(one({ path: 'dev', lock: { ...CI, operation: 'apply' } })).toMatch(/lock/);
    expect(problems({}, { at: [{ path: 'dev' }, { path: 'dev' }] }).join()).toMatch(/unique/);
    expect(problems({ profile: 'terraform' }).join()).toMatch(/tf-state/);
  });
  it('wants a state address on the simulated server in both checks', () => {
    expect(problem({ kind: 'tf-backend', dir, address: DEV_URL })).toBeNull();
    expect(problem({ kind: 'tf-lock', address: DEV_URL, held: true })).toBeNull();
    expect(problem({ kind: 'tf-backend', dir, address: 'https://state.example.com/dev' })).toMatch(/https:\/\/state\.shirasagi\.example/);
    expect(problem({ kind: 'tf-lock', address: `${DEV_URL}/lock`, held: true })).toMatch(/https:\/\/state\.shirasagi\.example/);
    expect(problem({ kind: 'tf-lock', address: DEV_URL })).toMatch(/held/);
    expect(problem({ kind: 'tf-lock', address: DEV_URL, held: true }, { terraform: true })).toMatch(/tf-state machine/);
  });
  it('describes the checks for the reader', () => {
    expect(says({ kind: 'tf-backend', dir, address: DEV_URL, locking: true })).toBe(`${dir} 的 state 應該放在 ${DEV_URL}，執行時會鎖定，本機不留 state`);
    expect(says({ kind: 'tf-lock', address: DEV_URL, held: true })).toBe(`${DEV_URL} 這份 state 應該還鎖著（別人的工作還沒有結束）`);
    expect(says({ kind: 'tf-lock', address: DEV_URL, held: false })).toBe(`${DEV_URL} 這份 state 應該沒有鎖`);
  });
  it('keeps the made-up password out of what it prints', () => {
    expect(JSON.stringify(tfs(up, 'terraform plan', 'terraform state pull', 'terraform show').log)).not.toContain(PASSWORD);
  });
});
