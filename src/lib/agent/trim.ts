import type { StoreExplorer } from './store';

/*
 * AE4 `trim` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG08: a long task, request by request. The model remembers nothing, so each request sends
 * again what came before it. What may be done about that: clear old results, sum up, write notes, load only a part. The tokens, and which fact looks
 * important to a summary, are the lesson's own (示意資料); whether a fact is still there follows from them. How much worse a model gets is not shown.
 */
export interface Load { label: string; /** Tokens of the tool's result. */ result: number }
export interface TrimStep extends Load { id: string; /** Instead of the whole: first find where it is, then read that much. */ part?: { find: Load; read: Load } }
/** Something that the answer needs. `summed`: it looked important enough for a summary; `note`: tokens of its line in the notes. */
export interface Fact { id: string; label: string; from: string; summed: boolean; note: number }
export interface TrimSettings {
  /** In how many requests a result is sent in full; a placeholder after that. */ show: 'all' | 1 | 2 | 3;
  /** Over the limit, the model first sums up everything but the last result. */ compact: boolean;
  /** A fact is written down when it has been read; the notes are at the end of every request. */ notes: boolean; load: 'whole' | 'part';
}
export type TrimSwitch = keyof TrimSettings;
export interface TrimData {
  request: string; steps: readonly TrimStep[]; facts: readonly Fact[]; settings: TrimSettings;
  /** Tokens: instructions, tools and request; what the model writes to use a tool; what is left of a cleared result; a summary; the answer. */ model: { base: number; call: number; cleared: number; summary: number; answer: number };
  /** A request longer than this is summed up first, if that is on. */ limit: number; /** A request longer than this is refused. */ window: number;
}
export interface TrimExplorer extends TrimData { view: 'trim'; id: string; title: string; description: string; switches: readonly TrimSwitch[] }
/** What content.agents.memories holds. */
export type MemoryExplorer = TrimExplorer | StoreExplorer;

export type Where = 'unread' | 'full' | 'note' | 'summary' | 'gone';
export const WHERE_WORDS: Readonly<Record<Where, string>> = { unread: '還沒讀到', full: '原文還在', note: '在筆記裡', summary: '在摘要裡', gone: '不在了' };
export type TrimEnd = 'done' | 'over';
export const TRIM_END_WORDS: Readonly<Record<TrimEnd, string>> = { done: '做完了', over: '放不下，停在中間' };
export const SHOWS = ['all', 3, 2, 1] as const;
/** A part of what is sent: kept is what is there anyway, or was written to be kept. */
export interface Piece { id: string; label: string; tokens: number; state: 'kept' | 'full' | 'cleared' }
export interface TrimRequest { kind: 'step' | 'summary' | 'answer'; /** Of a step: what the model asks for. */ label: string; input: number; output: number; pieces: Piece[]; facts: Record<string, Where>; /** It did not fit. */ over?: true }
export interface TrimRun { requests: TrimRequest[]; end: TrimEnd; /** Requests that were answered. */ models: number; tokens: number; peak: number; /** Facts that are there for the answer. */ kept: string[] }

export function trimRun(x: TrimData, changed: Partial<TrimSettings> = {}): TrimRun {
  const set = { ...x.settings, ...changed }, m = x.model, requests: TrimRequest[] = [];
  const steps = x.steps.flatMap(s => set.load === 'part' && s.part ? [{ id: `${s.id}-find`, ...s.part.find }, { id: s.id, ...s.part.read }] : [{ id: s.id, label: s.label, result: s.result }]), from = (f: Fact) => steps.findIndex(s => s.id === f.from);
  /** The first step that no summary has swallowed, and the facts in the summary. */
  let first = 0, summary: Set<string> | undefined;
  const cleared = (j: number, done: number) => set.show !== 'all' && done - j > set.show, noted = (f: Fact, done: number) => set.notes && from(f) <= done - 2;
  const where = (f: Fact, done: number): Where => { const j = from(f); return j >= done ? 'unread' : j >= first && !cleared(j, done) ? 'full' : noted(f, done) ? 'note' : summary?.has(f.id) ? 'summary' : 'gone'; };
  /** Sends what there is after so many steps; false if it does not fit. */
  const send = (done: number, kind: TrimRequest['kind'], label: string, output: number) => {
    const notes = x.facts.filter(f => noted(f, done)).reduce((n, f) => n + f.note, 0), pieces: Piece[] = [{ id: 'base', label: '', tokens: m.base, state: 'kept' }, ...summary ? [{ id: 'summary', label: '', tokens: m.summary, state: 'kept' } as const] : [],
      ...steps.slice(first, done).map((s, i): Piece => cleared(first + i, done) ? { id: s.id, label: s.label, tokens: m.call + m.cleared, state: 'cleared' } : { id: s.id, label: s.label, tokens: m.call + s.result, state: 'full' }), ...notes ? [{ id: 'notes', label: '', tokens: notes, state: 'kept' } as const] : []];
    const input = pieces.reduce((n, p) => n + p.tokens, 0), over = input > x.window, facts = Object.fromEntries(x.facts.map(f => [f.id, where(f, done)]));
    requests.push({ kind, label, input, output: over ? 0 : output, pieces, facts, ...over ? { over } : {} }); return !over;
  };
  const long = (done: number) => { send(done, 'step', '', 0); return requests.pop()!.input > x.limit; };
  let end: TrimEnd = 'done';
  for (let done = 0; done <= steps.length; done++) {
    if (set.compact && done - first > 1 && long(done)) {
      if (!send(done, 'summary', '', m.summary)) { end = 'over'; break; }
      summary = new Set(x.facts.filter(f => f.summed && ['full', 'summary'].includes(where(f, done))).map(f => f.id)); first = done - 1;
    }
    const writes = set.notes ? x.facts.filter(f => from(f) === done - 1).reduce((n, f) => n + f.note, 0) : 0, last = done === steps.length;
    if (!send(done, last ? 'answer' : 'step', last ? '' : steps[done].label, last ? m.answer : m.call + writes)) { end = 'over'; break; }
  }
  const read = requests.filter(r => !r.over); return { requests, end, models: read.length, tokens: read.reduce((n, r) => n + r.input + r.output, 0), peak: Math.max(...requests.map(r => r.input)), kept: end === 'done' ? x.facts.filter(f => requests.at(-1)!.facts[f.id] !== 'gone').map(f => f.id) : [] };
}
/** In how many answered requests the result of a step was sent in full. */
export const sentInFull = (run: TrimRun, step: string) => run.requests.filter(r => !r.over && r.pieces.some(p => p.id === step && p.state === 'full')).length;

const BOTH = [false, true] as const, LOADS = ['whole', 'part'] as const;
/** What is wrong with the task; trimProblems adds the explorer around it. */
export function trimDataProblems(x: TrimData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly string[]) => new Set(list).size !== list.length, loads = x.steps.flatMap(s => [s as Load, ...s.part ? [s.part.find, s.part.read] : []]);
  if (again(x.steps.flatMap(s => s.part ? [s.id, `${s.id}-find`] : [s.id]))) fail('two steps have the same id'); if (again(x.facts.map(f => f.id))) fail('two facts have the same id'); if (x.steps.length < 3 || x.steps.length > 12) fail('there are 3 to 12 steps'); if (!x.facts.length) fail('there is no fact');
  if ([...Object.values(x.model), x.limit, x.window, ...loads.map(l => l.result), ...x.facts.map(f => f.note)].some(n => !Number.isInteger(n) || n < 1)) fail('tokens are whole numbers above 0');
  if (![x.request, ...loads.map(l => l.label), ...x.facts.map(f => f.label)].every(t => t.trim())) fail('a text is empty'); for (const f of x.facts) if (!x.steps.some(s => s.id === f.from)) fail(`no step ${f.from}`);
  for (const s of x.steps) { if (s.part && s.part.find.result + s.part.read.result >= s.result) fail(`loading a part of ${s.id} is no shorter`); if (Math.min(s.result, s.part?.find.result ?? Infinity, s.part?.read.result ?? Infinity) <= x.model.cleared) fail(`what is left of a result is no shorter than ${s.id}`); }
  if (x.limit >= x.window) fail('the limit is not below the window'); if (problems.length) return problems;
  const runs = SHOWS.flatMap(show => BOTH.flatMap(compact => BOTH.flatMap(notes => LOADS.map(load => trimRun(x, { show, compact, notes, load }))))).filter(r => r.end === 'done');
  if (!runs.some(r => r.kept.length === x.facts.length)) fail('no setting keeps every fact'); if (!runs.some(r => r.kept.length < x.facts.length)) fail('no setting loses a fact'); return problems;
}
export function trimProblems(x: TrimExplorer): string[] {
  const problems = trimDataProblems(x); if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (problems.length) return problems;
  const values: { [K in TrimSwitch]: readonly TrimSettings[K][] } = { show: SHOWS, compact: BOTH, notes: BOTH, load: LOADS };
  return x.switches.filter(s => new Set(values[s].map(v => JSON.stringify(trimRun(x, { [s]: v }).requests))).size < 2).map(s => `the switch ${s} changes nothing`);
}
