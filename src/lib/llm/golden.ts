import { meets, type Rule } from './evals';

/*
 * ENG-LLM-D, `regression` and `faults` (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6, D's extension), LLM24: golden questions answered by versions of an application
 * that looks passages up. The passages found, the answers and who supports which sentence are the course's own (示意資料, marked by hand, each with its reason); whether the
 * passages were found, how faithful an answer is, whether it is right, what went wrong and what a change broke are worked out here. `watch`: what is seen of requests once people use it.
 */
export interface Passage { id: string; text: string }
/** A sentence of an answer. `support`: the passage that says so; '' where none does; nothing for a sentence that claims nothing (a refusal). */
export interface Sentence { text: string; support?: string; reason: string }
export interface GoldenCase { id: string; kind: string; question: string; /** The passages needed to answer; none: it must not be answered. */ needs: string[]; expected: string; rules: Rule[]; /** May not be broken by a new version. */ must: boolean }
export interface GoldenRun { passages: string[]; answer: Sentence[] }
export interface AppVersion { id: string; label: string; changed: string; runs: Readonly<Record<string, GoldenRun>> }
interface Golden { id: string; title: string; description: string; passages: Passage[]; cases: GoldenCase[]; versions: AppVersion[]; /** Shown first. */ version: string }
export interface RegressionExplorer extends Golden { view: 'regression'; /** Compared with, at first. */ against: string }
export interface FaultsExplorer extends Golden { view: 'faults' }
/** One request of people using it: how long it took, what it cost (a made-up unit), what became of it, and whether a person who read it afterwards found it right. */
export interface Served { seconds: number; cost: number; state: 'answered' | 'refused' | 'failed'; right: boolean }
export interface WatchLog { id: string; label: string; requests: Served[] }
export interface WatchExplorer { view: 'watch'; id: string; title: string; description: string; logs: WatchLog[]; log: string }
export type GoldenExplorer = RegressionExplorer | FaultsExplorer | WatchExplorer;

/** The shortest time that so many hundredths of the requests are done in (nearest rank). */
export const percentile = (xs: readonly number[], hundredths: number) => [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * hundredths / 100) - 1];
export interface Watched { mean: number; p50: number; p95: number; /** Shares of all requests. */ failed: number; refused: number; cost: number; right: number; /** Cost of a request, and of one that was answered rightly. */ each: number; perRight: number }
export function watched(x: WatchExplorer, id: string): Watched {
  const log = x.logs.find(l => l.id === id); if (!log) throw new Error(`no log ${id}`);
  const r = log.requests, n = r.length, seconds = r.map(q => q.seconds), cost = r.reduce((s, q) => s + q.cost, 0), right = r.filter(q => q.right).length, share = (state: Served['state']) => r.filter(q => q.state === state).length / n;
  return { mean: seconds.reduce((s, v) => s + v, 0) / n, p50: percentile(seconds, 50), p95: percentile(seconds, 95), failed: share('failed'), refused: share('refused'), cost, right, each: cost / n, perRight: cost / right };
}
export const MIN_SERVED = 20, MAX_SERVED = 40;
function watchProblems(x: WatchExplorer): string[] {
  const problems: string[] = []; if (x.logs.length < 2 || new Set(x.logs.map(l => l.id)).size !== x.logs.length || x.logs.some(l => !l.label.trim())) problems.push('there are two or more logs, each with its own id and a name'); if (!x.logs.some(l => l.id === x.log)) problems.push(`no log ${x.log}`);
  for (const l of x.logs) {
    if (l.requests.length < MIN_SERVED || l.requests.length > MAX_SERVED) problems.push(`log ${l.id}: there are ${MIN_SERVED} to ${MAX_SERVED} requests`); if (l.requests.some(q => !(q.seconds > 0) || !Number.isInteger(q.cost) || q.cost < 0)) problems.push(`log ${l.id}: a request takes time, and costs a whole number`);
    if (l.requests.some(q => q.state === 'failed' && q.right)) problems.push(`log ${l.id}: a request that failed cannot be right`); if (!l.requests.some(q => q.right)) problems.push(`log ${l.id}: nothing is right`);
  }
  if (!problems.length && !x.logs.some(l => watched(x, l.id).p95 > 2 * watched(x, l.id).mean)) problems.push('no log has slow requests that the mean hides'); return problems;
}

/** What went wrong: a needed passage was not found; it was, but the answer says something else; or the answer follows the passages and they are wrong. */
export const FAULTS = ['missed', 'ignored', 'source'] as const;
export type Fault = (typeof FAULTS)[number];
export interface Judged { case: GoldenCase; run: GoldenRun; /** Share of the needed passages found; nothing where none is needed. */ recall?: number; /** Share of the claims that a passage supports; nothing without a claim. */ faithful?: number; right: boolean; fault?: Fault }
export function judge(c: GoldenCase, run: GoldenRun): Judged {
  const recall = c.needs.length ? c.needs.filter(id => run.passages.includes(id)).length / c.needs.length : undefined, claims = run.answer.filter(s => s.support !== undefined), faithful = claims.length ? claims.filter(s => s.support).length / claims.length : undefined;
  const text = run.answer.map(s => s.text).join(''), right = c.rules.every(r => meets(r, text));
  return { case: c, run, recall, faithful, right, fault: right ? undefined : recall !== undefined && recall < 1 ? 'missed' : faithful !== undefined && faithful < 1 ? 'ignored' : 'source' };
}
export interface Report { rows: Judged[]; right: number; /** Means over the questions that have one. */ recall: number; faithful: number; faults: Record<Fault, number> }
const mean = (xs: (number | undefined)[]) => { const l = xs.filter(x => x !== undefined); return l.reduce((s, x) => s + x, 0) / l.length; };
export function report(x: Pick<Golden, 'cases' | 'versions'>, id: string): Report {
  const version = x.versions.find(v => v.id === id); if (!version) throw new Error(`no version ${id}`);
  const rows = x.cases.map(c => judge(c, version.runs[c.id])), count = (f: Fault) => rows.filter(r => r.fault === f).length;
  return { rows, right: rows.filter(r => r.right).length, recall: mean(rows.map(r => r.recall)), faithful: mean(rows.map(r => r.faithful)), faults: { missed: count('missed'), ignored: count('ignored'), source: count('source') } };
}
export const MOVES = ['fixed', 'broken', 'wrong', 'right'] as const;
/** Wrong before and right now; the other way round; wrong in both; right in both. */
export type Move = (typeof MOVES)[number];
export interface Regression { before: Report; now: Report; moves: { case: GoldenCase; move: Move }[]; /** The questions that had to stay right and did not. */ blocked: GoldenCase[]; /** None of those, and not fewer right in all. */ release: boolean }
export function regression(x: Pick<Golden, 'cases' | 'versions'>, from: string, to: string): Regression {
  const before = report(x, from), now = report(x, to), moves = x.cases.map((c, i) => { const a = before.rows[i].right, b = now.rows[i].right; return { case: c, move: (a ? b ? 'right' : 'broken' : b ? 'fixed' : 'wrong') as Move }; }), blocked = moves.filter(m => m.move === 'broken' && m.case.must).map(m => m.case);
  return { before, now, moves, blocked, release: !blocked.length && now.right >= before.right };
}
export const movedTo = (r: Regression, move: Move) => r.moves.filter(m => m.move === move).length;
export const MAX_GOLDEN = 16, MAX_APPS = 4;
export function goldenProblems(x: GoldenExplorer): string[] {
  if (x.view === 'watch') return watchProblems(x);
  const problems: string[] = [], passages = new Set(x.passages.map(p => p.id)), ids = new Set(x.cases.map(c => c.id)), distinct = (l: string[]) => new Set(l).size === l.length;
  if (x.cases.length < 5 || x.cases.length > MAX_GOLDEN || ids.size !== x.cases.length) problems.push(`there are 5 to ${MAX_GOLDEN} questions, each with its own id`);
  if (x.versions.length < 2 || x.versions.length > MAX_APPS || !distinct(x.versions.map(v => v.id))) problems.push(`there are 2 to ${MAX_APPS} versions, each with its own id`);
  if (passages.size !== x.passages.length || x.passages.some(p => !p.id || !p.text.trim())) problems.push('a passage has no text, or the id of another');
  for (const id of [x.version, ...x.view === 'regression' ? [x.against] : []]) if (!x.versions.some(v => v.id === id)) problems.push(`no version ${id}`);
  for (const c of x.cases) { if (![c.kind, c.question, c.expected].every(t => t.trim()) || !c.rules.length) problems.push(`question ${c.id} has an empty text or no rule`); if (!distinct(c.needs) || c.needs.some(n => !passages.has(n))) problems.push(`question ${c.id} needs a passage that is not there`); if (!c.rules.every(r => meets(r, c.expected))) problems.push(`question ${c.id}: its own right answer breaks a rule`); }
  for (const v of x.versions) {
    if (!v.label.trim() || !v.changed.trim()) problems.push(`version ${v.id} has an empty text`); for (const id of Object.keys(v.runs)) if (!ids.has(id)) problems.push(`version ${v.id} answers ${id}, which is not there`);
    for (const c of x.cases) { const run = v.runs[c.id]; if (!run?.answer.length) { problems.push(`version ${v.id} has no answer to ${c.id}`); continue; }
      if (!distinct(run.passages) || run.passages.some(p => !passages.has(p))) problems.push(`version ${v.id}, question ${c.id}: it found a passage that is not there`);
      for (const s of run.answer) { if (!s.text.trim() || !s.reason.trim()) problems.push(`version ${v.id}, question ${c.id}: a sentence has no text or no reason`); if (s.support && !run.passages.includes(s.support)) problems.push(`version ${v.id}, question ${c.id}: “${s.text}” rests on a passage that was not found`); } }
  }
  if (problems.length) return problems;
  if (x.view === 'regression') { const r = regression(x, x.against, x.version); if (!movedTo(r, 'broken') || !movedTo(r, 'fixed')) problems.push('the change breaks nothing or mends nothing: the total says it all'); }
  else { const f = report(x, x.version).faults; if (!f.missed || !f.ignored) problems.push('one of the two kinds of mistake is not there: a passage not found, and a passage not followed'); if (!f.source) problems.push('no answer is faithful and still wrong'); }
  return problems;
}
