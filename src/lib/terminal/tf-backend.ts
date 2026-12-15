import type { FsState } from './fs';
import { evaluate, isUnknown, refsOf } from './hcl-eval';
import { fault, unsupported } from './hcl-lex';
import { isoText } from './clock';
import { clockOf } from './processes';
import type { Config } from './tf-config';
import { convert } from './tf-graph';
import { getState, lockState, postState, STATE_SERVER, unlockState, type Caller, type StateLock } from './tf-remote';
import { hexOf, idOf, isBare, newLineage, parseState, readState, saveState, stateText, TERRAFORM_VERSION, type Reader, type TfState } from './tf-state';
import { Stop, stop } from './tf-stop';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md §4): where a folder keeps its state — in a file (the local backend) or
 * at an address of the state server (backend "http") — with its lock. Order, texts and the traps (no lock_address: no lock,
 * and nothing says so; no unlock_address: the lock stays) follow hashicorp/terraform v1.17.3, internal/backend/remote-state/http
 * and internal/command/clistate. Moving a state is in terraform-backend.ts.
 */
export type Store = { type: 'local' } | ({ type: 'http'; address: string; lockAddress?: string; unlockAddress?: string } & Caller);
export const LOCAL: Store = { type: 'local' };
/** What the backend block says itself (what comes from TF_HTTP_… is not part of it, and is not saved). */
export type Settings = Readonly<Record<string, string>>;
const HAVE = ['address', 'lock_address', 'password', 'unlock_address', 'username'];
const LATER = ['client_ca_certificate_pem', 'client_certificate_pem', 'client_private_key_pem', 'lock_method', 'retry_max', 'retry_wait_max', 'retry_wait_min', 'skip_cert_verification', 'unlock_method', 'update_method'];

/** The values of a backend block: no names and no functions, as it is read before anything else. */
export function settingsOf(b: NonNullable<Config['backend']>): Settings {
  if (b.type !== 'http') throw new Stop([{ severity: 'error', summary: `The backend "${b.type}" could not be found.`, detail: 'This is the backend specified in your Terraform configuration file.\nThis error could be a simple typo in your configuration, but it can also\nbe caused by using a Terraform version that doesn\'t support the specified\nbackend type. Please check your configuration and your Terraform version.\n\nIf you\'d like to run Terraform and store state locally, you can fix this\nerror by removing the backend configuration from your configuration.' }]);
  return Object.fromEntries(b.block.attrs.map(a => {
    if (LATER.includes(a.name)) unsupported(a.at, a.name);
    if (!HAVE.includes(a.name)) fault(a.at, 'Unsupported argument', `An argument named "${a.name}" is not expected here.`);
    const ref = refsOf(a.expr)[0];
    if (ref) fault(ref.at, 'Variables not allowed', 'Variables may not be used here.');
    if (a.expr.k === 'call') fault(a.expr.at, 'Function calls not allowed', 'Functions may not be called here.');
    const r = evaluate(a.expr, { ref: () => ({ value: null }), file: () => ({ error: '' }) } as unknown as Parameters<typeof evaluate>[1]);
    if ('error' in r) throw new Stop([r.error]);
    const text = isUnknown(r.value) ? { error: '' } : convert(r.value, 'string');
    if ('error' in text) return fault(a.expr.at, 'Incorrect attribute value type', `Inappropriate value for attribute "${a.name}": string required.`);
    return [a.name, text.value as string] as const;
  }).filter(([, v]) => v !== null));
}
/** The backend that these settings and the environment make (trusted: for the practice checks). */
export function storeOf(of: Settings, env: Readonly<Record<string, string>>, trusted?: true): Store {
  const value = (name: string) => of[name] ?? (env[`TF_HTTP_${name.toUpperCase()}`] || undefined), address = value('address'), lockAddress = value('lock_address'), unlockAddress = value('unlock_address'), username = value('username'), password = value('password');
  if (!address) return stop('address argument is required');
  for (const [name, url] of [['address', address], ['lock_address', lockAddress], ['unlock_address', unlockAddress]] as const) {
    if (url === undefined) continue;
    if (!/^https?:\/\//.test(url)) stop(`${name} must be HTTP or HTTPS`);
    if (!url.startsWith(STATE_SERVER)) stop(`模擬環境不支援 ${url}`, `模擬環境不連到網路，只有一台虛構的 state 伺服器：${STATE_SERVER} 開頭的位址。`);
  }
  return { type: 'http', address, ...lockAddress ? { lockAddress } : {}, ...unlockAddress ? { unlockAddress } : {}, ...username ? { username } : {}, ...password !== undefined ? { password } : {}, ...trusted ? { trusted } : {} };
}

/* ---- the backend that init has set up, which Terraform keeps under .terraform ---- */

export const SAVED = '.terraform/terraform.tfstate';
export function savedText(of: Settings | undefined): string {
  const config = of && Object.fromEntries([...HAVE, ...LATER].sort().map(k => [k, of[k] ?? null]));
  return JSON.stringify({ version: 3, terraform_version: TERRAFORM_VERSION, ...config ? { backend: { type: 'http', config, hash: parseInt(hexOf(JSON.stringify(config)).slice(0, 8), 16) } } : {} }, null, 2);
}
export function savedBackend(read: Reader): Settings | undefined {
  const r = read(SAVED);
  if ('error' in r) return undefined;
  try {
    const config = JSON.parse(r.text).backend?.config as Record<string, string | null> | undefined;
    return config && Object.fromEntries(Object.entries(config).filter((e): e is [string, string] => typeof e[1] === 'string'));
  } catch { return stop('Failed to load the backend state file', `${SAVED} 讀不出來。（模擬環境的訊息：刪除它，再執行 terraform init。）`); }
}
export const sameSettings = (a: Settings, b: Settings) => HAVE.every(k => a[k] === b[k]);

/** The store of a folder; every command but init stops here when init has not set up what the files say now. */
export function storeFor(c: Config, read: Reader, env: Readonly<Record<string, string>>, trusted?: true): Store {
  const b = c.backend, saved = savedBackend(read);
  const first = (reason: string) => stop('Backend initialization required, please run "terraform init"', `Reason: ${reason}

The "backend" is the interface that Terraform uses to store state,
perform operations, etc. If this message is showing up, it means that the
Terraform configuration you're using is using a custom configuration for
the Terraform backend.

Changes to backend configurations require reinitialization. This allows
Terraform to set up the new configuration, copy existing state, etc. Please run
"terraform init" with either the "-reconfigure" or "-migrate-state" flags to
use the current configuration.

If the change reason above is incorrect, please verify your configuration
hasn't changed and try again. At this point, no changes to your existing
configuration or state have been made.`);
  if (!b) return saved ? first('Unsetting the previously set backend "http"') : LOCAL;
  if (!saved) return first(`Initial configuration of the requested backend "${b.type}"`);
  if (b.type !== 'http') return first(`Backend type changed from "http" to "${b.type}"`);
  let now: Settings | undefined;
  try { now = settingsOf(b); } catch { /* a block that cannot be read has changed: init says what is wrong with it */ }
  return now && sameSettings(now, saved) ? storeOf(saved, env, trusted) : first('Backend configuration block has changed');
}

/* ---- the state ---- */

const WORDS: Readonly<Record<number, string>> = { 401: 'HTTP remote state endpoint requires auth', 403: 'HTTP remote state endpoint invalid auth' };
const wordsOf = (status: number) => WORDS[status] ?? `Unexpected HTTP response code ${status}`;
/** The state at the store; failed: what the server answered instead (each command puts its own words before it). */
export function loadState(s: FsState, store: Store, read: Reader): { state: TfState | null } | { failed: string } {
  let r: ReturnType<typeof readState>;
  if (store.type === 'local') r = readState(read);
  else {
    if (!s.cloud) stop('no account is configured on this machine', '（模擬環境：這台機器沒有白鷺雲的帳號資料。）');
    const got = getState(s, store.address, store);
    if ('status' in got) return { failed: wordsOf(got.status) };
    r = parseState(got.ok ?? '', store.address);
  }
  if ('error' in r) throw new Stop([r.error]);
  return r;
}
/** Writes what a command has changed (before: what is there now). A server keeps no backup file. */
export function storeState(s: FsState, store: Store, before: TfState | null, after: Omit<TfState, 'serial' | 'lineage'>): FsState {
  if (store.type === 'local') return saveState(s, before, after);
  const next = { serial: 0, lineage: '', ...before, sensitive: undefined, ...after };
  return (before ? stateText(next) === stateText(before) : isBare(next)) ? s : post(s, store, next, before);
}
/** Sends a state (there: what is at the address now). An address without one starts its own lineage, also for a state that is moved there. */
export function post(s: FsState, store: Extract<Store, { type: 'http' }>, state: TfState, there: TfState | null): FsState {
  const r = postState(s, store.address, stateText(there ? { ...state, serial: state.serial + 1 } : { ...state, serial: 1, lineage: newLineage(s, store.address) }), store);
  return 'ok' in r ? r.ok : stop('Failed to save state', `HTTP error: ${r.status}`);
}

/* ---- its lock ---- */

/** Who and what a lock is for, as terraform prints it (Created is Go's way to write a time). */
const lockText = (l: StateLock) => `Lock Info:\n  ID:        ${l.id}\n  Path:      \n  Operation: ${l.operation}\n  Who:       ${l.who}\n  Version:   ${l.version}\n  Created:   ${isoText(l.created)} +0000 UTC\n  Info:      ${l.info}\n`;
/** Takes the lock (id: the one to release); without a lock_address there is none to take. */
export function acquire(s: FsState, store: Store, operation: string): { state: FsState; id?: string } {
  if (store.type === 'local' || !store.lockAddress) return { state: s };
  const created = clockOf(s).now, id = idOf(`lock/${store.lockAddress}/${operation}/${created}/${s.user}`);
  const r = lockState(s, store.lockAddress, { id, operation, who: `${s.user}@${s.host ?? 'logic-island'}`, version: TERRAFORM_VERSION, created, info: '' }, store);
  if ('ok' in r) return { state: r.ok, id };
  return stop('Error acquiring the state lock', `Error message: ${'held' in r ? `HTTP remote state already locked: ID=${r.held.id}\n${lockText(r.held)}` : wordsOf(r.status)}

Terraform acquires a state lock to protect the state from being written
by multiple users at the same time. Please resolve the issue above and try
again. For most commands, you can disable locking with the "-lock=false"
flag, but this is not recommended.`);
}
/** Releases it; without an unlock_address nothing is sent, and the lock stays. failed: what the server answered instead. */
export function release(s: FsState, store: Store, id?: string): { state: FsState } | { failed: string } {
  if (store.type === 'local' || !store.unlockAddress) return { state: s };
  const r = unlockState(s, store.unlockAddress, id, store);
  return 'ok' in r ? { state: r.ok } : { failed: `Unexpected HTTP response code ${r.status}` };
}
export const releaseFailed = (why: string) => new Stop([{ severity: 'error', summary: 'Error releasing the state lock', detail: `Error message: ${why}

Terraform acquires a lock when accessing your state to prevent others
running Terraform to potentially modify the state at the same time. An
error occurred while releasing this lock. This could mean that the lock
did or did not release properly. If the lock didn't release properly,
Terraform may not be able to run future commands since it'll appear as if
the lock is held.

In this scenario, please call the "force-unlock" command to unlock the
state manually. This is a very dangerous operation since if it is done
erroneously it could result in two people modifying state at the same time.
Only call this command if you're certain that the unlock above failed and
that no one else is holding a lock.` }]);
