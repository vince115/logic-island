import { RETRYABLE, retryRun, type Reply } from '@/lib/llm/call';
import { isSeed } from '@/lib/llm/prng';

/*
 * AE1 `faults` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AE1; AG22): one job that calls a tool for several items, a tool that fails on some of its calls, and
 * what the caller does about it: how long it waits, how often it tries again, how long it waits between tries, whether it sends a key that stays the same,
 * whether a spare tool takes over, whether a breaker stops it from calling a tool that keeps failing, and whether it answers plainly when nothing worked.
 * A call fails before the tool did anything, or after the tool did it (the answer is lost, so the caller only sees that it timed out); the tool is busy
 * for a moment, or the request is wrong for good. The waits are the ones of src/lib/llm/call.ts (retryRun), read and not changed there.
 *
 * The tools, the faults and every number are the lesson's own (示意資料): no service was called. The same settings give the same run every time; the
 * jitter comes from a fixed seed. Times are whole milliseconds.
 */
export type Status = Reply['status'];
/** `effect` is what one call does in the world; a tool without one only reads. `keyed`: the server knows a key that comes again. `early`: how long it takes to say no, or to say again what it said. */
export interface FaultTool { id: string; label: string; effect?: string; ms: number; early: number; tokens: number; keyed?: boolean }
/**
 * The `call`th call of the tool in this job (every try counts). `before`: nothing was done. `after`: it was done and the answer is lost. `slow`: it takes `ms`, and is done.
 * Temporary: it goes on for `lasts` calls (1 if it is not said). Permanent: the item of that call is refused (400) every time it comes again. `asks`: Retry-After, in seconds (429).
 */
export interface Fault { tool: string; call: number; when: 'before' | 'after' | 'slow'; kind: 'temporary' | 'permanent'; lasts?: number; ms?: number; asks?: number }
export interface FaultCase { id: string; label: string; text: string; tool: string; /** Does the same thing as `tool`, somewhere else. */ backup?: string; items: string[]; faults: Fault[]; /** What the plain answer says. */ degraded: string }
export interface FaultsSettings {
  /** How long a call is waited for, in ms. */ timeout: number; /** How often a call is tried again. */ retries: number; wait: 'fixed' | 'exponential' | 'jitter'; key: boolean;
  /** Which errors are tried again: those that may pass, or all. */ retry: 'temporary' | 'all'; backup: boolean; /** Calls in a row that failed before the tool is left alone; 0: never. */ breaker: number; degrade: boolean;
}
export type FaultsSwitch = keyof FaultsSettings;
export interface FaultsData {
  tools: FaultTool[]; cases: FaultCase[]; policy: { base: number; cap: number }; seed: number; /** How many callers at once, in the crowd. */ crowd: number;
  timeouts: number[]; retries: number[]; breakers: number[]; /** The instruction, the question and the answer, in tokens. */ base: number; reply: number; /** What an error costs the model to read. */ errorTokens: number; settings: FaultsSettings;
}
export interface FaultsExplorer extends FaultsData { view: 'faults'; id: string; title: string; description: string; case: string; switches: FaultsSwitch[] }

/** Why the tool is left: it answered; the error will not pass; the tries are used up; the breaker is open. */
export type Stop = 'ok' | 'permanent' | 'tries' | 'breaker';
export const STOP_WORDS: Readonly<Record<Stop, string>> = { ok: '呼叫成功', permanent: '遇到不能重試的錯誤，不再試', tries: '重試的次數用完', breaker: '斷路器打開，不再呼叫' };
/** How an item ends. */
export type End = 'ok' | 'backup' | 'degraded' | 'failed';
export const END_WORDS: Readonly<Record<End, string>> = { ok: '完成', backup: '改用備援，完成', degraded: '降級：照實說做不到，事後處理', failed: '失敗，回報錯誤' };
export const STATUS_WORDS: Readonly<Record<string, string>> = { 200: '成功', 400: '400，請求有誤', 401: '401，沒有權限', 429: '429，太忙，請稍後', 500: '500，對方出錯', 503: '503，暫時忙線', timeout: '逾時，沒有收到回答' };
export const statusWord = (s: Status) => STATUS_WORDS[String(s)];

export interface FaultCall {
  item: string; tool: string; /** The number of the call to this tool, from 1. */ n: number; /** The try for this item, from 1. */ attempt: number; start: number; ms: number; status: Status;
  /** It did the thing in the world. */ effect: boolean; /** The server knew the key and said again what it had said. */ replay: boolean; tokens: number; /** The wait after it, and why. */ wait?: { ms: number; by: 'policy' | 'server' };
}
export interface FaultItem { item: string; end: End; stop: Stop; /** Times the thing was done in the world. */ world: number; calls: number }
export interface FaultsRun {
  calls: FaultCall[]; items: FaultItem[]; /** Items that came to an end that is done. */ done: number; world: number; /** Done more than once. */ doubled: number; /** Done, and told that it was not. */ lost: number; ms: number; tokens: number;
}

const fail = (what: string): never => { throw new Error(what); };
const toolOf = (x: FaultsData, id: string) => x.tools.find(t => t.id === id) ?? fail(`no tool ${id}`), caseOf = (x: FaultsData, id: string) => x.cases.find(c => c.id === id) ?? fail(`no case ${id}`);
interface Out { status: Status; ms: number; effect: boolean; replay: boolean; after?: number }
/** What one call comes to. `refused` and `seen` are what the servers remember of this job. */
function attempt(tool: FaultTool, faults: readonly Fault[], item: string, n: number, set: FaultsSettings, refused: Set<string>, seen: Set<string>): Out {
  const hit = faults.find(f => f.tool === tool.id && (f.kind === 'permanent' ? f.call === n : n >= f.call && n < f.call + (f.lasts ?? 1)));
  if (hit?.kind === 'permanent') refused.add(`${tool.id} ${item}`);
  if (refused.has(`${tool.id} ${item}`)) return { status: 400, ms: tool.early, effect: false, replay: false };
  if (hit?.when === 'before') return { status: hit.asks !== undefined ? 429 : 503, ms: tool.early, effect: false, replay: false, ...hit.asks !== undefined ? { after: hit.asks } : {} };
  const key = `${tool.id} ${item}`, replay = set.key && !!tool.keyed && seen.has(key), work = replay ? tool.early : hit?.when === 'slow' ? hit.ms! : tool.ms, effect = tool.effect !== undefined && !replay;
  if (effect) seen.add(key);
  if (hit?.when === 'after' || work > set.timeout) return { status: 'timeout', ms: set.timeout, effect, replay };
  return { status: 200, ms: work, effect, replay };
}
/** The wait after the failed tries so far: the algorithm of call.ts, with every failure counted as one that may pass (it is the caller's choice to try again). */
function waitAfter(x: FaultsData, failed: readonly Out[], set: FaultsSettings): { ms: number; by: 'policy' | 'server' } {
  const replies: Reply[] = failed.map(o => ({ status: RETRYABLE.has(o.status) ? o.status : 503, took: o.ms, ...o.after !== undefined ? { after: o.after } : {} }) as Reply);
  return retryRun(replies, { attempts: replies.length + 1, wait: set.wait, base: x.policy.base, cap: x.policy.cap }, x.seed).attempts[replies.length - 1].wait!;
}
export function faultsRun(x: FaultsData, caseId: string, patch: Partial<FaultsSettings> = {}): FaultsRun {
  const set = { ...x.settings, ...patch }, c = caseOf(x, caseId), calls: FaultCall[] = [], items: FaultItem[] = [], counts: Record<string, number> = {}, refused = new Set<string>(), seen = new Set<string>();
  let now = 0, streak = 0, open = false;
  const send = (tool: FaultTool, item: string, attempts: number): Out => {
    const n = counts[tool.id] = (counts[tool.id] ?? 0) + 1, out = attempt(tool, c.faults, item, n, set, refused, seen);
    calls.push({ item, tool: tool.id, n, attempt: attempts, start: now, ms: out.ms, status: out.status, effect: out.effect, replay: out.replay, tokens: out.status === 200 ? tool.tokens : x.errorTokens }); now += out.ms; return out;
  };
  const primary = toolOf(x, c.tool), spare = c.backup === undefined ? undefined : toolOf(x, c.backup);
  for (const item of c.items) {
    let stop: Stop = open ? 'breaker' : 'ok', end: End = 'ok'; const failed: Out[] = [];
    if (!open) for (let tries = 1; ; tries++) {
      const out = send(primary, item, tries); if (out.status === 200) { streak = 0; break; }
      failed.push(out); const may = RETRYABLE.has(out.status); if (may) streak++;
      if (set.breaker > 0 && streak >= set.breaker) { open = true; stop = 'breaker'; break; }
      if (!may && set.retry === 'temporary') { stop = 'permanent'; break; }
      if (tries > set.retries) { stop = 'tries'; break; }
      const wait = waitAfter(x, failed, set); calls[calls.length - 1].wait = wait; now += wait.ms;
    }
    if (stop !== 'ok') {
      // A spare is for a tool that is in trouble; a request that is wrong would be refused there too.
      const trouble = stop === 'breaker' || stop === 'tries' && RETRYABLE.has(failed.at(-1)!.status);
      if (set.backup && spare && trouble && send(spare, item, 1).status === 200) end = 'backup'; else end = set.degrade ? 'degraded' : 'failed';
    }
    items.push({ item, end, stop, world: calls.filter(k => k.item === item && k.effect).length, calls: calls.filter(k => k.item === item).length });
  }
  const done = items.filter(i => i.end === 'ok' || i.end === 'backup').length, over = (i: FaultItem) => i.end === 'ok' || i.end === 'backup';
  return { calls, items, done, world: items.reduce((n, i) => n + i.world, 0), doubled: items.reduce((n, i) => n + Math.max(0, i.world - 1), 0), lost: items.filter(i => !over(i) && i.world > 0).length, ms: now, tokens: x.base + calls.reduce((n, k) => n + k.tokens, 0) + x.reply };
}

/** The same job done by `crowd` callers at once, each with its own jitter: the calls that go to the tool, the tries among them, and the most tries within one tenth of a second. */
export function faultsCrowd(x: FaultsData, caseId: string, patch: Partial<FaultsSettings> = {}): { calls: number; retries: number; peak: number } {
  const tool = caseOf(x, caseId).tool, windows = new Map<number, number>(); let calls = 0, retries = 0;
  for (let i = 0; i < x.crowd; i++) for (const k of faultsRun({ ...x, seed: x.seed + i }, caseId, patch).calls) if (k.tool === tool) { calls++; if (k.attempt > 1) { retries++; windows.set(Math.floor(k.start / 100), (windows.get(Math.floor(k.start / 100)) ?? 0) + 1); } }
  return { calls, retries, peak: Math.max(0, ...windows.values()) };
}

/** The switches, as the explorer and the lesson's exercises name them. */
export const WAYS = ['fixed', 'exponential', 'jitter'] as const;
export const WAIT_WORDS: Readonly<Record<FaultsSettings['wait'], string>> = { fixed: '每次等一樣久', exponential: '一次比一次久（指數退避）', jitter: '指數退避，再隨機取一個值（抖動）' };
/** What a setting is, as the explorer's buttons say it; `text` and `with` go from one to the other. */
export function faultsFields(x: FaultsData): { id: FaultsSwitch; label: string; options: { value: string; label: string }[] }[] {
  const yes = (a: string, b: string) => [{ value: 'yes', label: a }, { value: 'no', label: b }];
  return [
    { id: 'timeout', label: '每次最多等多久', options: x.timeouts.map(v => ({ value: String(v), label: `${v / 1000} 秒` })) }, { id: 'retries', label: '失敗以後最多再試幾次', options: x.retries.map(v => ({ value: String(v), label: v ? `${v} 次` : '不重試' })) },
    { id: 'wait', label: '兩次之間等多久', options: WAYS.map(value => ({ value, label: WAIT_WORDS[value] })) }, { id: 'key', label: '重送的時候', options: yes('帶同一把冪等鍵', '不帶鍵') },
    { id: 'retry', label: '哪些錯誤要再試', options: [{ value: 'temporary', label: '只試暫時的（忙線、逾時）' }, { value: 'all', label: '每一種都試' }] }, { id: 'backup', label: '試完還是不行', options: yes('改用備援工具', '不用備援') },
    { id: 'breaker', label: '斷路器', options: x.breakers.map(v => ({ value: String(v), label: v ? `連續失敗 ${v} 次就不再呼叫` : '不設斷路器' })) }, { id: 'degrade', label: '全部都不行的時候', options: yes('降級：照實說，事後處理', '回報失敗') },
  ];
}
export const faultsText = (set: FaultsSettings, id: FaultsSwitch): string => { const v = set[id]; return typeof v === 'boolean' ? v ? 'yes' : 'no' : String(v); };
export const faultsWith = (id: FaultsSwitch, value: string): Partial<FaultsSettings> => (id === 'key' || id === 'backup' || id === 'degrade' ? { [id]: value === 'yes' } : id === 'timeout' || id === 'retries' || id === 'breaker' ? { [id]: Number(value) } : { [id]: value }) as Partial<FaultsSettings>;
const values = (x: FaultsData, id: FaultsSwitch): FaultsSettings[FaultsSwitch][] => faultsFields(x).find(f => f.id === id)!.options.map(o => Object.values(faultsWith(id, o.value))[0]);

/** What is wrong with the tools, the cases and the numbers. */
export function faultsDataProblems(x: FaultsData): string[] {
  const problems: string[] = [], bad = (what: string) => { if (!problems.includes(what)) problems.push(what); }, whole = (v: number, least = 0) => Number.isInteger(v) && v >= least, up = (l: readonly number[]) => l.every((v, i) => i === 0 || v > l[i - 1]);
  if (new Set(x.tools.map(t => t.id)).size !== x.tools.length || new Set(x.cases.map(c => c.id)).size !== x.cases.length) bad('two things have the same id');
  for (const t of x.tools) {
    if (!t.label.trim() || t.effect !== undefined && !t.effect.trim()) bad(`tool ${t.id} needs a label`); if (!whole(t.ms, 1) || !whole(t.early, 1) || t.early >= t.ms || !whole(t.tokens, 1)) bad(`tool ${t.id}: the times are whole milliseconds, saying no is quicker than doing, and the tokens are above 0`);
    if (t.keyed && t.effect === undefined) bad(`tool ${t.id}: only a tool that does something knows a key`);
  }
  if (!whole(x.policy.base, 1) || !whole(x.policy.cap, 1) || x.policy.cap < x.policy.base) bad('the waits are whole milliseconds, the longest not below the first'); if (!isSeed(x.seed)) bad(`seed ${x.seed}`);
  if (!whole(x.crowd, 2) || ![x.base, x.reply, x.errorTokens].every(v => whole(v, 1))) bad('the crowd is two or more, and the tokens are whole numbers above 0');
  const slowest = Math.max(...x.tools.map(t => t.early));
  if (!x.timeouts.length || !x.timeouts.every(v => whole(v, 1)) || !up(x.timeouts) || x.timeouts.some(v => v <= slowest) || !x.timeouts.includes(x.settings.timeout)) bad('a timeout is above the time a tool takes to say no, the ones offered go up, with the one shown among them');
  if (!x.retries.length || !x.retries.every(v => whole(v) && v <= 8) || !up(x.retries) || !x.retries.includes(x.settings.retries)) bad('the retries offered are whole numbers from 0 to 8, going up, with the one shown among them');
  if (!x.breakers.length || x.breakers[0] !== 0 || !x.breakers.every(v => whole(v) && v <= 8) || !up(x.breakers) || !x.breakers.includes(x.settings.breaker)) bad('the breakers offered start with 0 (none), go up to 8, with the one shown among them');
  for (const c of x.cases) {
    const at = `case ${c.id}`, tool = x.tools.find(t => t.id === c.tool), spare = c.backup === undefined ? undefined : x.tools.find(t => t.id === c.backup); if (!tool) { bad(`${at}: no tool ${c.tool}`); continue; }
    if (![c.label, c.text, c.degraded].every(t => t.trim()) || !c.items.length || c.items.some(i => !i.trim()) || new Set(c.items).size !== c.items.length) bad(`${at}: needs texts and items, each item once`);
    if (c.backup !== undefined && (!spare || spare === tool || spare.effect !== tool.effect)) bad(`${at}: the spare does the same thing as the tool`);
    for (const f of c.faults) {
      const t = x.tools.find(k => k.id === f.tool); if (!t || ![c.tool, c.backup].includes(f.tool)) { bad(`${at}: a fault is on its tool or its spare`); continue; }
      if (!whole(f.call, 1) || f.lasts !== undefined && !whole(f.lasts, 1)) bad(`${at}: a fault is at a call from 1`);
      if (f.when === 'after' && t.effect === undefined) bad(`${at}: only a tool that does something can lose its answer`);
      if (f.kind === 'permanent' && (f.when !== 'before' || f.lasts !== undefined || f.asks !== undefined)) bad(`${at}: a request that is wrong is refused before it is done`);
      if (f.when === 'slow' && (f.ms === undefined || !whole(f.ms, t.ms + 1) || t.effect === undefined)) bad(`${at}: a slow call is slower than the tool, and the tool does something`);
      if (f.asks !== undefined && (f.when !== 'before' || !whole(f.asks, 1))) bad(`${at}: Retry-After is whole seconds, before the tool did anything`);
    }
  }
  return problems;
}
export function faultsProblems(x: FaultsExplorer): string[] {
  const problems = faultsDataProblems(x), all = faultsFields(x).map(f => f.id); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`); if (new Set(x.switches).size !== x.switches.length || x.switches.some(s => !all.includes(s))) problems.push('a switch is offered twice, or is not one');
  if (problems.length) return problems;
  // Only what is offered is changed; the rest stays as the explorer starts.
  const grid = x.switches.reduce<Partial<FaultsSettings>[]>((list, s) => list.flatMap(base => values(x, s).map(v => ({ ...base, [s]: v }))), [{}]), bases = [{}, ...grid];
  const shown = (set: Partial<FaultsSettings>) => JSON.stringify(x.cases.map(c => { const r = faultsRun(x, c.id, set); return [r.items.map(i => [i.end, i.stop, i.world]), r.calls.length, r.ms, r.tokens]; }));
  for (const s of x.switches) if (!bases.some(b => values(x, s).some(v => shown({ ...b, [s]: v }) !== shown({ ...b, [s]: values(x, s)[0] })))) problems.push(`the switch ${s} changes nothing`);
  const seeing = (what: (set: Partial<FaultsSettings>, id: string) => boolean) => bases.some(b => x.cases.some(c => what(b, c.id)));
  if (x.switches.includes('key') && !seeing((b, id) => faultsRun(x, id, { ...b, key: false }).doubled > 0 && faultsRun(x, id, { ...b, key: true }).doubled === 0)) problems.push('no case duplicates without a key and not with one');
  if (x.switches.includes('retry') && !seeing((b, id) => faultsRun(x, id, { ...b, retry: 'all' }).calls.length > faultsRun(x, id, { ...b, retry: 'temporary' }).calls.length)) problems.push('no case where trying a refused request again costs more');
  return problems;
}
/** Milliseconds as seconds, as the page says them: 6100 is `6.1`, 673 is `0.67`. */
export const secondsOf = (ms: number) => `${+(ms / 1000).toFixed(2)}`;

/** What the lesson's exercises ask of a `faults` explorer: a job as set, and what comes of it. Items and calls are counted from 1. */
interface OfFaults { explorer: string; case: string; settings?: Partial<FaultsSettings> }
export type FaultsQuery =
  | ({ of: 'faults-calls' | 'faults-done' | 'faults-world' | 'faults-doubled' | 'faults-lost' | 'faults-seconds' | 'faults-tokens' } & OfFaults)
  | ({ of: 'faults-status' | 'faults-wait'; call: number } & OfFaults) | ({ of: 'faults-stop' | 'faults-end'; item: number } & OfFaults)
  | ({ of: 'faults-crowd-calls' | 'faults-crowd-retries' | 'faults-crowd-peak' } & OfFaults);
export function faultsValue(q: FaultsQuery, list: readonly FaultsExplorer[]): string | number {
  const x = list.find(k => k.id === q.explorer) ?? fail(`no faults ${q.explorer}`); if (!x.cases.some(c => c.id === q.case)) fail(`no case ${q.case}`);
  for (const [id, v] of Object.entries(q.settings ?? {})) { const f = faultsFields(x).find(k => k.id === id); if (!f || !f.options.some(o => Object.values(faultsWith(f.id, o.value))[0] === v)) fail(`${id} ${v} is not offered by ${q.explorer}`); }
  if (q.of.startsWith('faults-crowd-')) return faultsCrowd(x, q.case, q.settings)[q.of.slice(13) as 'calls' | 'retries' | 'peak'];
  const run = faultsRun(x, q.case, q.settings);
  if (q.of === 'faults-status' || q.of === 'faults-wait') { const k = run.calls[q.call - 1] ?? fail(`no call ${q.call}`); return q.of === 'faults-status' ? statusWord(k.status) : (k.wait?.ms ?? 0) / 1000; }
  if (q.of === 'faults-stop' || q.of === 'faults-end') { const i = run.items[q.item - 1] ?? fail(`no item ${q.item}`); return q.of === 'faults-stop' ? STOP_WORDS[i.stop] : END_WORDS[i.end]; }
  return q.of === 'faults-calls' ? run.calls.length : q.of === 'faults-seconds' ? run.ms / 1000 : run[q.of.slice(7) as 'done' | 'world' | 'doubled' | 'lost' | 'tokens'];
}
