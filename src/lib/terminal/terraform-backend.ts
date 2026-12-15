import type { FsState } from './fs';
import { clockOf } from './processes';
import { acquire, LOCAL, loadState, post, release, sameSettings, SAVED, savedBackend, savedText, settingsOf, storeOf, type Settings, type Store } from './tf-backend';
import type { Config } from './tf-config';
import { hexOf, isBare, STATE_FILE, stateText, write, writable, type Reader, type TfState } from './tf-state';
import { Stop, stop } from './tf-stop';
import type { Workspace } from './tf-workspace';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md §4): what terraform init does with a backend block — the first one, a
 * changed one and one that is gone — with the question before a state is copied; and terraform force-unlock. Order and texts:
 * hashicorp/terraform v1.17.3, internal/command/meta_backend.go, meta_backend_migrate.go and unlock.go.
 */
export interface Asking { out(line: string): void; err(line: string): void; stdin: string | null; env: Readonly<Record<string, string>> }
/** lock: false with -lock=false. */
export interface InitMode { upgrade: boolean; migrate: boolean; reconfigure: boolean; lock: boolean }

/** The question as the terminal shows it, with the text under it. */
const ask = (io: Asking, query: string, about: string) => [query, ...about.split('\n').map(l => `  ${l}`), '', '  Enter a value: '].forEach(io.out);
/** There is no keyboard: the remark that says how to answer, instead of an answer. */
const unanswered = (command: string) => new Stop([], `（模擬環境沒有鍵盤可以回答；請寫成 echo yes | ${command}）`);
/** terraform's yes or no: any other answer is asked for once more, and then counts as no. */
function confirmed(io: Asking, command: string, query: string, about: string): boolean {
  if (io.stdin === null) { ask(io, query, about); throw unanswered(command); }
  for (const line of [0, 1].map(i => io.stdin!.split('\n')[i] ?? '')) {
    ask(io, query, about);
    if (/^(yes|no)$/i.test(line.trim())) return /^yes$/i.test(line.trim());
  }
  return false;
}

const same = (a: TfState, b: TfState) => a.lineage === b.lineage && stateText({ ...a, serial: 0 }) === stateText({ ...b, serial: 0 });
/** Copies a state to another store when there is one to copy and the answer is yes. */
function migrate(s: FsState, from: Store, to: Store, read: Reader, mode: InitMode, io: Asking): FsState {
  const load = (store: Store) => {
    const r = loadState(s, store, read);
    return 'state' in r ? r.state : stop(`Error loading state:
    ${r.failed}

Terraform failed to load the default state from the "${store.type}" backend.
State migration cannot occur unless the state can be loaded.
State migration has been aborted. The state in both the
source and the destination remain unmodified. Please resolve the
above error and try again.`);
  };
  const source = load(from);
  if (!source || isBare(source)) return s;
  const there = load(to);
  if (there && same(source, there)) return s;
  const take = (now: FsState, store: Store, what: string) => mode.lock ? acquire(now, store, what) : { state: now };
  const a: ReturnType<typeof acquire> = take(s, from, 'migration source state'), b: ReturnType<typeof acquire> = take(a.state, to, 'migration destination state');
  const intro = `Pre-existing state was found while migrating the previous "${from.type}" backend to the\nnewly configured "${to.type}" backend.`, folder = `/tmp/terraform${parseInt(hexOf(`${s.cwd}/${clockOf(s).now}`).slice(0, 8), 16)}`;
  const yes = confirmed(io, `terraform init${mode.migrate ? ' -migrate-state' : ''}`, 'Do you want to copy existing state to the new backend?', !there || isBare(there) ? `${intro} No existing state was found in the newly
configured "${to.type}" backend. Do you want to copy this state to the new "${to.type}"
backend? Enter "yes" to copy and "no" to start with an empty state.` : `${intro} An existing non-empty state already exists in
the new backend. The two states have been saved to temporary files that will be
removed after responding to this query.

Previous (backend "${from.type}"): ${folder}/1-${from.type}.tfstate
New      (backend "${to.type}"): ${folder}/2-${to.type}.tfstate

Do you want to overwrite the state in the new backend with the previous state?
Enter "yes" to copy and "no" to start with the existing state in the newly
configured "${to.type}" backend.`);
  let next = b.state;
  if (yes) next = to.type === 'http' ? post(next, to, source, there) : write(next, [...there ? [[`${STATE_FILE}.backup`, stateText(there)] as const] : [], [STATE_FILE, stateText(source)]]);
  for (const [store, id] of mode.lock ? [[to, b.id], [from, a.id]] as const : []) { const r = release(next, store, id); if ('state' in r) next = r.state; }
  return next;
}

/** Sets up the backend of the files; said: it has printed something. A failure leaves everything as it was. */
export function setUpBackend(s0: FsState, c: Config, read: Reader, mode: InitMode, io: Asking): { state: FsState; said: boolean } {
  const saved = mode.reconfigure ? undefined : savedBackend(read), now = c.backend && settingsOf(c.backend), nothing = { state: s0, said: false };
  if (!now && !saved) return nothing;
  const to = now ? storeOf(now, io.env) : LOCAL;
  if (saved && now && sameSettings(saved, now)) return nothing;
  if (saved && !mode.migrate) stop('Backend configuration changed', 'A change in the backend configuration has been detected, which may require migrating existing state.\n\nIf you wish to attempt automatic migration of the state, run "terraform init -migrate-state".\nIf you wish to store the current configuration with no changes to the state, run "terraform init -reconfigure".');
  if (!writable(s0, STATE_FILE)) stop('Failed to save state', `open ${STATE_FILE}: permission denied`);
  const save = (s: FsState, of: Settings | undefined) => write(s, [[SAVED, savedText(of)]]);
  let s = s0;
  if (!now) {
    io.out('Terraform has detected you\'re unconfiguring your previously set "http" backend.');
    s = save(migrate(s, storeOf(saved!, io.env), LOCAL, read, mode, io), undefined);
    ['', '', 'Successfully unset the backend "http". Terraform will now operate locally.'].forEach(io.out);
    return { state: s, said: true };
  }
  if (saved) {
    ['Backend configuration changed!', '', 'Terraform has detected that the configuration specified for the backend', 'has changed. Terraform will now check for existing state in the backends.', ''].forEach(io.out);
    s = migrate(s, storeOf(saved, io.env), to, read, mode, io);
  } else {
    const local = loadState(s, LOCAL, read), old = 'state' in local ? local.state : null;
    // whatever the answer is, the folder's own state is emptied, and only the backup still has it
    if (old && !isBare(old)) s = write(migrate(s, LOCAL, to, read, mode, io), [[`${STATE_FILE}.backup`, stateText(old)], [STATE_FILE, '']]);
  }
  s = save(s, now);
  ['', 'Successfully configured the backend "http"! Terraform will automatically', 'use this backend unless the backend configuration changes.'].forEach(io.out);
  return { state: s, said: true };
}

/** terraform force-unlock: removes the lock of the folder's state, whoever holds it. */
export function forceUnlock(s: FsState, w: Workspace, args: readonly string[], force: boolean, help: readonly string[], io: Asking): { state: FsState; status: number } {
  const fail = (...lines: readonly string[]) => { lines.forEach(io.err); return { state: s, status: 1 }; };
  if (args.length !== 1) return fail('Expected a single argument: LOCK_ID', ...help);
  const store = w.store(), got = w.fetch();
  if ('failed' in got) return fail(`Failed to load state: ${got.failed}`);
  if (!force) {
    if (store.type === 'local') return fail('Local state cannot be unlocked by another process');
    ask(io, 'Do you really want to force-unlock?', 'Terraform will remove the lock on the remote state.\nThis will allow local Terraform commands to modify this state, even though it\nmay still be in use. Only \'yes\' will be accepted to confirm.');
    if (io.stdin === null) throw unanswered(`terraform force-unlock ${args[0]}`);
    if (io.stdin.split('\n')[0].trim() !== 'yes') { io.out('force-unlock cancelled.'); return { state: s, status: 1 }; }
  }
  const r = store.type === 'local' ? { failed: 'LocalState not locked' } : release(s, store);
  if ('failed' in r) return fail(`Failed to unlock state: ${r.failed}`);
  ['Terraform state has been successfully unlocked!', '', 'The state has been unlocked, and Terraform commands should now be able to', 'obtain a new lock on the remote state.'].forEach(io.out);
  return { state: r.state, status: 0 };
}
