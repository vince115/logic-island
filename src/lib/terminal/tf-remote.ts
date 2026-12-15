import type { FsState } from './fs';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md §4): the made-up state server https://state.shirasagi.example, as the
 * account keeps it: a text and a lock for each address, and one user name and password. These functions are the server's
 * answers (the status codes that Terraform's http backend reads); what terraform does with them is in tf-backend.ts.
 *   GET  address        200 with the text, 404: there is none; 401 without a user name, 403 with a wrong password
 *   POST address        writes the text. The server does not look at the lock: only terraform does, when it is set up to
 *   LOCK address/lock   200, or 423 with the lock that is there; UNLOCK: 200, 409 when there is none or it is another one
 */
export const STATE_SERVER = 'https://state.shirasagi.example/';
/** The address of a state on the server: names with slashes between them, and not the address of a lock. */
export const isStateAddress = (address: string) => address.startsWith(STATE_SERVER) && address.length <= 160 && /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*$/.test(address.slice(STATE_SERVER.length)) && !/(^|\/)lock$/.test(address);
export interface StateLock { id: string; operation: string; who: string; version: string; created: number; info: string }
export interface KeptState { address: string; text?: string; lock?: StateLock }
export interface StateServer { username?: string; password?: string; at: readonly KeptState[] }
/** Who asks. trusted: the practice checks, which look without a password. */
export interface Caller { username?: string; password?: string; trusted?: true }
export type Answer<T> = { ok: T } | { status: number };

const serverOf = (s: FsState): StateServer => s.cloud?.states ?? { at: [] };
export const keptAt = (s: FsState, address: string): KeptState => serverOf(s).at.find(x => x.address === address) ?? { address };
function refused(s: FsState, c: Caller): number | undefined {
  const { username, password } = serverOf(s);
  return username === undefined || c.trusted ? undefined : !c.username ? 401 : c.username !== username || c.password !== password ? 403 : undefined;
}
function keep(s: FsState, k: KeptState): FsState {
  const server = serverOf(s), at = [...server.at.filter(x => x.address !== k.address), k].sort((a, b) => a.address < b.address ? -1 : 1);
  return { ...s, cloud: { ...s.cloud!, states: { ...server, at } } };
}
const LOCK = '/lock', stateOfLock = (address: string) => address.endsWith(LOCK) ? address.slice(0, -LOCK.length) : undefined;

export function getState(s: FsState, address: string, c: Caller): Answer<string | undefined> {
  const no = refused(s, c);
  return no ? { status: no } : { ok: keptAt(s, address).text };
}
export function postState(s: FsState, address: string, text: string, c: Caller): Answer<FsState> {
  const no = refused(s, c);
  return no ? { status: no } : { ok: keep(s, { ...keptAt(s, address), text }) };
}
export function lockState(s: FsState, lockAddress: string, lock: StateLock, c: Caller): Answer<FsState> | { status: 423; held: StateLock } {
  const no = refused(s, c), address = stateOfLock(lockAddress);
  if (no || address === undefined) return { status: no ?? 404 };
  const k = keptAt(s, address);
  return k.lock ? { status: 423, held: k.lock } : { ok: keep(s, { ...k, lock }) };
}
/** id: the lock the caller took; terraform force-unlock does not send one, and the server then removes any lock. */
export function unlockState(s: FsState, unlockAddress: string, id: string | undefined, c: Caller): Answer<FsState> {
  const no = refused(s, c), address = stateOfLock(unlockAddress);
  if (no || address === undefined) return { status: no ?? 404 };
  const { lock, ...k } = keptAt(s, address);
  return !lock || (id !== undefined && id !== lock.id) ? { status: 409 } : { ok: keep(s, k) };
}
