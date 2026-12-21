/*
 * AE1 `trace` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AE1; AG24): what one run of an agent left behind, as a tree of spans (the task, every call of the model,
 * every call of a tool), each with a start, a duration, tokens, a short input and output, and a status. From it: the spans in time order, the time and tokens by
 * kind, the slowest span and the fewest spans that take half of the time, the earliest wrong span (the root cause) against the span where an error shows, a
 * failed run set beside the run after the fix, and a set of old cases run again after a fix (which still pass, which break).
 *
 * The spans, the failures and every number are the lesson's own (示意資料): no model and no tool was called. Times are whole milliseconds. This file imports
 * nothing: a lesson page does not carry it (tests/agent-lazy.test.ts).
 */
export const KINDS = ['task', 'model', 'tool'] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_WORDS: Readonly<Record<Kind, string>> = { task: '任務', model: '模型呼叫', tool: '工具呼叫' };
export const FAILS = ['tool', 'args', 'loop', 'early'] as const;
export type Failure = (typeof FAILS)[number];
export const FAIL_WORDS: Readonly<Record<Failure, string>> = { tool: '選錯工具', args: '參數錯誤', loop: '迴圈卡住', early: '提前結束' };
export type Status = 'ok' | 'error';
export const STATUS_WORDS: Readonly<Record<Status, string>> = { ok: '正常', error: '顯示出錯' };
export const FILTERS = ['all', 'model', 'tool', 'error', 'wrong'] as const;
export type Filter = (typeof FILTERS)[number];
export const FILTER_WORDS: Readonly<Record<Filter, string>> = { all: '全部', model: '只看模型呼叫', tool: '只看工具呼叫', error: '只看顯示出錯的', wrong: '只看做得不對的' };
export const SIDES = ['failed', 'fixed'] as const;
export type Side = (typeof SIDES)[number];
export const SIDE_WORDS: Readonly<Record<Side, string>> = { failed: '失敗的那一次', fixed: '修正後的那一次' };
export const SHOWS = ['full', 'masked'] as const;
export type Show = (typeof SHOWS)[number];
export const SHOW_WORDS: Readonly<Record<Show, string>> = { full: '完整的記錄', masked: '遮住證號，並截短' };
export const SCOPES = ['one', 'all'] as const;
export type Scope = (typeof SCOPES)[number];
export const SCOPE_WORDS: Readonly<Record<Scope, string>> = { one: '只重跑這一個案例', all: '整份評估集都重跑' };
export const WHERES = ['prompt', 'tool', 'flow'] as const;
export type Where = (typeof WHERES)[number];
export const WHERE_WORDS: Readonly<Record<Where, string>> = { prompt: '改提示', tool: '改工具', flow: '改流程' };
export type Verdict = 'safe' | 'broken' | 'unknown' | 'notfixed';
export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = { safe: '目標案例過了，舊案例也都沒壞', broken: '目標案例過了，但有舊案例壞了', unknown: '目標案例過了，還不知道有沒有壞掉別的', notfixed: '目標案例還是沒過' };
export type Fate = 'fixed' | 'broken' | 'kept' | 'still';
export const FATE_WORDS: Readonly<Record<Fate, string>> = { fixed: '原來不過，修正後過了', broken: '原來過，修正後壞了', kept: '原來過，修正後還是過', still: '原來不過，修正後還是不過' };
export type TracePart = 'sum' | 'cause' | 'diff' | 'regression';
/** The longest text a masked record keeps, and what hides a card number. */
export const MASK_LIMIT = 24;
const CARD = /L-\d{5}/g;

/** `fine`: the step did what it should, given what it was given (a tool that refuses a wrong request is fine; the model that sent the wrong request is not). `status` is only what the trace shows. */
export interface Span { id: string; parent?: string; kind: Kind; name: string; start: number; ms: number; tokens: number; input: string; output: string; status: Status; fine: boolean }
/** `fix`: the one change that was made. `cause`: the failure type of the earliest wrong span. */
export interface TraceCase { id: string; label: string; ask: string; cause: Failure; fix: string; failed: readonly Span[]; fixed: readonly Span[] }
export interface EvalCase { id: string; label: string; base: boolean }
/** `after`: for every case of the evaluation set, whether it passes once this one change is made. */
export interface Fix { id: string; label: string; where: Where; after: Readonly<Record<string, boolean>> }
export interface TraceSettings { case: string; side: Side; filter: Filter; show: Show; mark: string; fix: string; scope: Scope }
export type TraceSwitch = keyof TraceSettings;
export interface TraceExplorer { view: 'trace'; id: string; title: string; description: string; request: string; cases: readonly TraceCase[]; evalSet: readonly EvalCase[]; fixes: readonly Fix[]; target: string; parts: readonly TracePart[]; settings: TraceSettings; switches: readonly TraceSwitch[] }

export const maskOf = (text: string) => { const t = text.replace(CARD, 'L-xxxxx'), all = [...t]; return all.length > MASK_LIMIT ? `${all.slice(0, MASK_LIMIT).join('')}…` : t; };
export const shownOf = (text: string, show: Show) => show === 'masked' ? maskOf(text) : text;
export const privateIn = (s: Span) => /L-\d{5}/.test(s.input) || /L-\d{5}/.test(s.output);

export interface Row { span: Span; depth: number; /** Its own time: without the spans inside it. */ self: number; end: number; /** Where it starts and how wide it is, as a share of the whole task. */ at: number; width: number }
const depthOf = (spans: readonly Span[], s: Span) => { let d = 0, p = s.parent; while (p && d < 50) { d++; p = spans.find(x => x.id === p)?.parent; } return d; };
/** The spans in time order (the one that was listed first, when two start together). */
export function rowsOf(spans: readonly Span[]): Row[] {
  const root = spans.find(s => !s.parent), total = root?.ms || 1;
  return spans.map((span, i) => ({ span, i })).sort((a, b) => a.span.start - b.span.start || a.i - b.i).map(({ span }) => ({
    span, depth: depthOf(spans, span), self: span.ms - spans.filter(c => c.parent === span.id).reduce((n, c) => n + c.ms, 0), end: span.start + span.ms, at: span.start / total, width: span.ms / total }));
}
/** The spans in the order they are done: earlier first, and the one inside before the one around it. */
const byEnd = (spans: readonly Span[]) => spans.map((span, i) => ({ span, i, end: span.start + span.ms, depth: depthOf(spans, span) })).sort((a, b) => a.end - b.end || b.depth - a.depth || a.i - b.i).map(x => x.span);
/** The root cause: the first span that is not fine, in the order they are done. */
export const earliestWrong = (spans: readonly Span[]) => byEnd(spans).find(s => !s.fine);
/** Where an error shows: the first span that says it failed, in the order they are done. */
export const showsError = (spans: readonly Span[]) => byEnd(spans).find(s => s.status === 'error');
export interface Totals { ms: number; tokens: number; spans: number; depth: number; by: Record<Kind, { n: number; ms: number; tokens: number }> }
export function totalsOf(spans: readonly Span[]): Totals {
  const rows = rowsOf(spans), by = { task: { n: 0, ms: 0, tokens: 0 }, model: { n: 0, ms: 0, tokens: 0 }, tool: { n: 0, ms: 0, tokens: 0 } };
  for (const r of rows) { const k = by[r.span.kind]; k.n++; k.ms += r.self; k.tokens += r.span.tokens; }
  return { ms: spans.find(s => !s.parent)?.ms ?? 0, tokens: spans.reduce((n, s) => n + s.tokens, 0), spans: spans.length, depth: Math.max(0, ...rows.map(r => r.depth)), by };
}
/** The span with the most time of its own; the earlier one when two are equal. */
export const slowestOf = (rows: readonly Row[]) => rows.reduce((best, r) => r.self > best.self ? r : best);
/** The fewest spans (most time first) that take at least half of the time. */
export function criticalOf(rows: readonly Row[], total: number): { rows: Row[]; ms: number } {
  const sorted = rows.map((r, i) => ({ r, i })).sort((a, b) => b.r.self - a.r.self || a.i - b.i).map(x => x.r), out: Row[] = []; let ms = 0;
  for (const r of sorted) { if (ms * 2 >= total) break; out.push(r); ms += r.self; }
  return { rows: out, ms };
}

export type DiffState = 'same' | 'changed' | 'failed-only' | 'fixed-only';
export interface DiffRow { id: string; state: DiffState; failed?: Span; fixed?: Span }
export interface Diff { rows: DiffRow[]; first?: DiffRow; changed: number; same: number; failedOnly: number; fixedOnly: number; /** Time and tokens the fix saved (less than 0: it costs more). */ ms: number; tokens: number }
const alike = (a: Span, b: Span) => a.name === b.name && a.input === b.input && a.output === b.output && a.status === b.status;
export function diffOf(c: TraceCase): Diff {
  const rows: DiffRow[] = [...rowsOf(c.failed).map(r => { const fixed = c.fixed.find(s => s.id === r.span.id); return { id: r.span.id, state: !fixed ? 'failed-only' : alike(r.span, fixed) ? 'same' : 'changed', failed: r.span, fixed } as DiffRow; }),
    ...rowsOf(c.fixed).filter(r => !c.failed.some(s => s.id === r.span.id)).map((r): DiffRow => ({ id: r.span.id, state: 'fixed-only', fixed: r.span }))];
  const first = byEnd(c.failed).map(s => rows.find(r => r.id === s.id)!).find(r => r.state !== 'same') ?? rows.find(r => r.state !== 'same');
  const n = (s: DiffState) => rows.filter(r => r.state === s).length, a = totalsOf(c.failed), b = totalsOf(c.fixed);
  return { rows, first, changed: n('changed'), same: n('same'), failedOnly: n('failed-only'), fixedOnly: n('fixed-only'), ms: a.ms - b.ms, tokens: a.tokens - b.tokens };
}

export interface Regression { fixed: string[]; broken: string[]; kept: string[]; still: string[]; before: number; passed: number; total: number; /** The cases that were run again. */ seen: string[]; /** The broken cases that were run again, so that someone could see them. */ brokenSeen: string[]; verdict: Verdict; fate: Record<string, Fate> }
const fixOf = (x: TraceExplorer, id: string) => x.fixes.find(f => f.id === id) ?? fail(`no fix ${id}`);
function fail(what: string): never { throw new Error(what); }
export function regressionRun(x: TraceExplorer, fixId: string, scope: Scope): Regression {
  const f = fixOf(x, fixId), fate: Record<string, Fate> = {}, ids = (s: Fate) => x.evalSet.filter(e => fate[e.id] === s).map(e => e.id);
  for (const e of x.evalSet) fate[e.id] = e.base ? (f.after[e.id] ? 'kept' : 'broken') : (f.after[e.id] ? 'fixed' : 'still');
  const broken = ids('broken'), seen = scope === 'all' ? x.evalSet.map(e => e.id) : [x.target], brokenSeen = broken.filter(id => seen.includes(id));
  const verdict: Verdict = !f.after[x.target] ? 'notfixed' : scope === 'one' ? 'unknown' : broken.length ? 'broken' : 'safe';
  return { fixed: ids('fixed'), broken, kept: ids('kept'), still: ids('still'), before: x.evalSet.filter(e => e.base).length, passed: x.evalSet.filter(e => f.after[e.id]).length, total: x.evalSet.length, seen, brokenSeen, verdict, fate };
}

/** What is wrong with the spans of one trace, in words; nothing when they hold together. */
function spanProblems(spans: readonly Span[], what: string): string[] {
  const out: string[] = [], bad = (m: string) => { if (!out.includes(m)) out.push(m); }, ids = spans.map(s => s.id), roots = spans.filter(s => !s.parent);
  if (new Set(ids).size !== ids.length) bad(`${what}: two spans have the same id`);
  if (roots.length !== 1 || roots[0].kind !== 'task' || spans.some(s => s.parent && s.kind === 'task')) bad(`${what}: exactly one task, the root, and nothing else is a task`);
  if (spans.some(s => s.parent && !ids.includes(s.parent) || s.parent === s.id)) bad(`${what}: a span whose parent is not there`);
  if (spans.some(s => !Number.isInteger(s.start) || s.start < 0 || !Number.isInteger(s.ms) || s.ms < 1 || !Number.isInteger(s.tokens) || s.tokens < 0)) bad(`${what}: a start, a time and tokens that are whole numbers, the time at least 1`);
  if (spans.some(s => !s.name.trim() || !s.input.trim() || !s.output.trim() || !KINDS.includes(s.kind) || (s.status !== 'ok' && s.status !== 'error'))) bad(`${what}: a text is empty, or a kind or status is not one`);
  if (out.length) return out;
  if (roots[0].start !== 0) bad(`${what}: the task starts at 0`);
  for (const s of spans) { const p = spans.find(x => x.id === s.parent); if (p && (s.start < p.start || s.start + s.ms > p.start + p.ms)) bad(`${what}: every span is inside its parent`); }
  for (const s of spans) for (const t of spans) if (s.id < t.id && s.parent === t.parent && s.start < t.start + t.ms && t.start < s.start + s.ms) bad(`${what}: spans next to each other do not overlap`);
  return out;
}
export function traceProblems(x: TraceExplorer): string[] {
  const problems: string[] = [], bad = (m: string) => { if (!problems.includes(m)) problems.push(m); };
  if (!x.request.trim() || x.cases.some(c => !c.label.trim() || !c.ask.trim() || !c.fix.trim())) bad('a text is empty');
  if (new Set(x.cases.map(c => c.id)).size !== x.cases.length) bad('two cases have the same id');
  if (x.cases.length < 2) bad('there are at least two cases');
  if (x.cases.some(c => !FAILS.includes(c.cause))) bad('a case has a failure type that is not one');
  for (const c of x.cases) for (const p of [...spanProblems(c.failed, `case ${c.id}, failed`), ...spanProblems(c.fixed, `case ${c.id}, fixed`)]) bad(p);
  if (problems.length) return problems;
  for (const c of x.cases) {
    if (!earliestWrong(c.failed)) bad('a failed trace has a wrong span');
    if (c.fixed.some(s => !s.fine || s.status === 'error')) bad('after the fix every span is right and none shows an error');
    if (problems.length) continue;
    const d = diffOf(c); if (d.first?.id !== earliestWrong(c.failed)!.id) bad('the first change is not the earliest wrong span');
  }
  if (new Set(x.switches).size !== x.switches.length) bad('a switch is offered twice');
  const s = x.settings;
  if (!x.cases.some(c => c.id === s.case) || !SIDES.includes(s.side) || !FILTERS.includes(s.filter) || !SHOWS.includes(s.show) || !SCOPES.includes(s.scope) || s.mark !== '' || (x.parts.includes('regression') && !x.fixes.some(f => f.id === s.fix))) bad('the start setting is one that is offered, with nothing marked');
  if (x.parts.includes('regression')) {
    const ids = x.evalSet.map(e => e.id), t = x.evalSet.find(e => e.id === x.target);
    if (new Set(ids).size !== ids.length || new Set(x.fixes.map(f => f.id)).size !== x.fixes.length || x.fixes.some(f => !f.label.trim() || !WHERES.includes(f.where)) || x.evalSet.some(e => !e.label.trim())) bad('two cases or two fixes have the same id, or a text is empty');
    if (!t || t.base || x.evalSet.filter(e => e.base).length < 2) bad('the target is an old case that fails, and at least two others pass');
    if (x.fixes.some(f => Object.keys(f.after).length !== ids.length || ids.some(id => typeof f.after[id] !== 'boolean'))) bad('a fix says what happens to the cases of the set, and only those');
    if (!problems.length) {
      const runs = x.fixes.map(f => regressionRun(x, f.id, 'all'));
      if (!runs.some(r => r.broken.length && r.fixed.length)) bad('one fix breaks an old case');
      if (!runs.some(r => r.verdict === 'safe')) bad('one fix that mends the target and breaks nothing');
      if (!runs.some(r => r.verdict === 'notfixed')) bad('one fix that does not mend the target');
    }
  }
  return problems;
}

/** What an exercise may ask of a trace explorer; `side`: failed unless it says. */
interface OfTrace { explorer: string; case: string; side?: Side }
interface OfSet { explorer: string; fix: string; scope?: Scope }
export type TraceQuery =
  | ({ of: 'trace-spans' | 'trace-ms' | 'trace-tokens' | 'trace-depth' | 'trace-slowest' | 'trace-slowest-ms' | 'trace-critical' | 'trace-critical-ms' | 'trace-cause' | 'trace-cause-at' | 'trace-cause-type' | 'trace-error-at' | 'trace-wrong' | 'trace-private' } & OfTrace)
  | ({ of: 'trace-kind-count' | 'trace-kind-ms' | 'trace-kind-tokens'; kind: Kind } & OfTrace)
  | ({ of: 'trace-span-ms' | 'trace-span-start'; span: string } & OfTrace)
  /** Failed against fixed: the first span that changed, how many changed, and the time and tokens the fix saved. */
  | { of: 'trace-diff-first' | 'trace-diff-changed' | 'trace-diff-saved' | 'trace-diff-tokens'; explorer: string; case: string }
  | ({ of: 'trace-fixed' | 'trace-broken' | 'trace-kept' | 'trace-still' | 'trace-passed' | 'trace-seen' | 'trace-verdict' } & OfSet)
  /** What became of one case of the evaluation set. */
  | ({ of: 'trace-cases'; case: string } & OfSet);
export function traceValue(q: TraceQuery, list: readonly TraceExplorer[]): string | number {
  const x = list.find(k => k.id === q.explorer) ?? fail(`no trace ${q.explorer}`);
  if ('fix' in q) {
    const r = regressionRun(x, q.fix, q.scope ?? 'all');
    if (q.of === 'trace-verdict') return VERDICT_WORDS[r.verdict];
    if (q.of === 'trace-cases') return FATE_WORDS[r.fate[q.case] ?? fail(`no case ${q.case}`)];
    return q.of === 'trace-passed' ? r.passed : q.of === 'trace-seen' ? r.seen.length : r[q.of.slice(6) as 'fixed' | 'broken' | 'kept' | 'still'].length;
  }
  const c = x.cases.find(k => k.id === q.case) ?? fail(`no case ${q.case}`);
  if (q.of === 'trace-diff-first' || q.of === 'trace-diff-changed' || q.of === 'trace-diff-saved' || q.of === 'trace-diff-tokens') {
    const d = diffOf(c); if (q.of === 'trace-diff-changed') return d.changed; if (q.of === 'trace-diff-saved') return d.ms; if (q.of === 'trace-diff-tokens') return d.tokens;
    const f = d.first ?? fail('nothing changed'); return (f.failed ?? f.fixed!).name;
  }
  const spans = 'side' in q && q.side === 'fixed' ? c.fixed : c.failed, rows = rowsOf(spans), t = totalsOf(spans);
  if ('span' in q) { const s = spans.find(k => k.id === q.span) ?? fail(`no span ${q.span}`); return q.of === 'trace-span-ms' ? s.ms : s.start; }
  if ('kind' in q) return t.by[q.kind][q.of === 'trace-kind-count' ? 'n' : q.of === 'trace-kind-ms' ? 'ms' : 'tokens'];
  const cause = earliestWrong(spans), err = showsError(spans), crit = criticalOf(rows, t.ms);
  switch (q.of) {
    case 'trace-spans': return t.spans; case 'trace-ms': return t.ms; case 'trace-tokens': return t.tokens; case 'trace-depth': return t.depth;
    case 'trace-slowest': return slowestOf(rows).span.name; case 'trace-slowest-ms': return slowestOf(rows).self;
    case 'trace-critical': return crit.rows.length; case 'trace-critical-ms': return crit.ms;
    case 'trace-cause': return (cause ?? fail('no wrong span')).name; case 'trace-cause-at': return rows.findIndex(r => r.span === (cause ?? fail('no wrong span'))) + 1; case 'trace-cause-type': return FAIL_WORDS[c.cause];
    case 'trace-error-at': return err?.name ?? '沒有'; case 'trace-wrong': return spans.filter(s => !s.fine).length; case 'trace-private': return spans.filter(privateIn).length;
  }
}
