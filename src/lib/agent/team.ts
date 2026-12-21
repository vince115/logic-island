/*
 * AE2 `team` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG15: one piece of research, done by one agent, by a lead with helpers, by a hand-over from
 * agent to agent, or by a group that talks it through. Every call reads what it is given and writes what it writes, and tokens, seconds, what reaches
 * the report and what goes wrong are worked out from that. A call that is given too much loses the oldest of it. The jobs, the numbers and the one
 * source that is out of date are the lesson's own (示意資料): no model was asked, and no real window is this small.
 */
export type Arch = 'single' | 'team' | 'handoff' | 'group';
export const ARCHS: readonly Arch[] = ['single', 'team', 'handoff', 'group'];
export const ARCH_WORDS: Readonly<Record<Arch, string>> = { single: '單一 Agent', team: '協調者加子 Agent', handoff: '交接', group: '群組協作' };
export const BRIEF_WORDS = { full: '寫完整', one: '只寫一句' } as const;
export const FORMAT_WORDS = { fixed: '固定格式', free: '自由寫' } as const;
/** `reads`: tokens of the pages it reads; `writes`: of the notes it writes in a fixed format; `needs`: an earlier job whose result it uses; `gap`: a detail that is only looked for when the brief says so. */
export interface TeamTask { id: string; label: string; reads: number; seconds: number; writes: number; needs?: string; gap?: string }
/** What `b` reads again when it is only told one sentence: it is what `a` read already. */
export interface Overlap { a: string; b: string; reads: number; seconds: number }
/** `size`: the share of what the jobs read, in percent (and of the seconds they take); `stale`: the job whose source is out of date. */
export interface TeamCase { id: string; label: string; tasks: readonly string[]; size?: number; stale?: string }
/** `full`, `one`: tokens of a brief written out or in a sentence; `more`: how many percent longer the notes are when they are free. */
export interface TeamModel { base: number; full: number; one: number; request: number; report: number; pick: number; check: number; seconds: number; window: number; more: number }
export interface TeamData { request: string; model: TeamModel; tasks: readonly TeamTask[]; overlaps: readonly Overlap[]; cases: readonly TeamCase[] }
export interface TeamSettings { arch: Arch; brief: keyof typeof BRIEF_WORDS; format: keyof typeof FORMAT_WORDS; check: boolean }
export type TeamSwitch = keyof TeamSettings;
export interface TeamExplorer extends TeamData { view: 'team'; id: string; title: string; description: string; case: string; settings: TeamSettings; switches: readonly TeamSwitch[] }

/** right, fixed: reaches the report as it should; stale: out-of-date and in the report; passed: a job that used a wrong result; early: did not wait for what it needs; thin: a detail left out; lost: no longer in the context that wrote the report. */
export type Fate = 'right' | 'fixed' | 'stale' | 'passed' | 'early' | 'thin' | 'lost';
export const FATE_WORDS: Readonly<Record<Fate, string>> = { right: '正確，傳到報告', fixed: '查核發現問題，重做後正確', stale: '用了舊資料，錯的寫進報告', passed: '用了前一件錯的結果，錯誤傳了下來', early: '沒有等到需要的結果，自己猜的', thin: '只查了一部分，漏了細節', lost: '上下文放不下，沒有傳到報告' };
export type Who = 'lead' | 'agent' | 'pick' | 'merge' | 'check' | 'redo';
export const WHO_WORDS: Readonly<Record<Who, string>> = { lead: '協調者分配工作', agent: '做一件工作', pick: '選下一位發言', merge: '合成報告', check: '查核', redo: '重做' };
/** none: no check; blind: made, but the notes have nothing to compare; clean: nothing wrong; caught: something was found and done again. */
export type Checked = 'none' | 'blind' | 'clean' | 'caught';
export const CHECKED_WORDS: Readonly<Record<Checked, string>> = { none: '沒有查核', blind: '查核了，但是自由寫的筆記沒有東西可以比對', clean: '查核過，沒有問題', caught: '查核發現問題，已經重做' };
/** `at` and `to` are seconds from the start. */
export interface TeamEvent { who: Who; tasks: string[]; input: number; output: number; at: number; to: number }
export interface TeamRun { events: TeamEvent[]; fates: { task: string; fate: Fate; /** The job whose wrong result it used. */ from?: string }[]; done: boolean; /** Facts that are in the report as they should be. */ reported: number; tokens: number; seconds: number; /** The longest context of any call. */ peak: number; calls: number; /** Pages that two helpers both read. */ repeated: number; checked: Checked }

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0), unique = <T,>(list: readonly T[]) => [...new Set(list)];
/** The latest of the items that fit in the room, and how many tokens they are; the ones before them are out. */
function tail(sizes: readonly number[], room: number) { let used = 0, from = sizes.length; while (from > 0 && used + sizes[from - 1] <= room) { used += sizes[from - 1]; from--; } return { from, used }; }
const notesOf = (x: TeamData, format: TeamSettings['format'], writes: number) => format === 'free' ? Math.ceil(writes * (100 + x.model.more) / 100) : writes;
const scaled = (n: number, size = 100) => Math.ceil(n * size / 100);

export function teamRun(x: TeamData, id: string, s: TeamSettings): TeamRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const m = x.model, list = c.tasks.map(t => { const k = x.tasks.find(j => j.id === t); if (!k) throw new Error(`no task ${t}`); return { ...k, reads: scaled(k.reads, c.size), seconds: scaled(k.seconds, c.size) }; }), ids = list.map(t => t.id);
  const notes = (t: { writes: number }) => notesOf(x, s.format, t.writes), brief = s.brief === 'full' ? m.full : m.one, events: TeamEvent[] = []; let clock = 0;
  const add = (who: Who, tasks: string[], input: number, output: number, secs: number, at = clock) => { const e = { who, tasks, input, output, at, to: at + secs }; events.push(e); return e; };
  const next = (e: TeamEvent) => { clock = e.to; return e; };
  const needed = (t: typeof list[number]) => list.find(k => k.id === t.needs);
  // What each job comes to, from its source, from what it was given and from what it was told.
  const fate = new Map<string, Fate>(), from = new Map<string, string>(), loose = s.brief === 'one';
  for (const t of list) {
    const up = needed(t), upFate = up && fate.get(up.id), early = s.arch === 'team' && loose && !!up, bad = (f?: Fate) => f === 'stale' || f === 'passed' || f === 'early';
    fate.set(t.id, c.stale === t.id ? 'stale' : early ? 'early' : bad(upFate) ? 'passed' : loose && (s.arch === 'team' || s.arch === 'handoff') && t.gap ? 'thin' : 'right'); if (fate.get(t.id) === 'passed') from.set(t.id, up!.id);
  }
  let repeated = 0, out = 0;
  if (s.arch === 'single') {
    const sizes: number[] = [];
    list.forEach((t, i) => { const last = i === list.length - 1, { from: f, used } = tail([...sizes, t.reads], m.window - m.base - m.request); next(add('agent', [t.id], m.base + m.request + used, notes(t) + (last ? m.report : 0), m.seconds + t.seconds)); sizes.push(t.reads + notes(t)); if (last) out = f; });
  }
  if (s.arch === 'handoff') {
    const sizes: number[] = [];
    list.forEach((t, i) => { const last = i === list.length - 1, { from: f, used } = tail([...sizes, t.reads], m.window - m.base - brief); next(add('agent', [t.id], m.base + brief + used, notes(t) + (last ? m.report : m.pick), m.seconds + t.seconds)); sizes.push(s.format === 'fixed' ? notes(t) : t.reads + notes(t)); if (last) out = f; });
  }
  if (s.arch === 'group') {
    const sizes: number[] = [];
    list.forEach((t, i) => {
      const last = i === list.length - 1; next(add('pick', [], m.base + m.request + tail(sizes, m.window - m.base - m.request).used, m.pick, m.seconds));
      const { from: f, used } = tail([...sizes, t.reads], m.window - m.base - m.request - brief); next(add('agent', [t.id], m.base + m.request + brief + used, notes(t) + (last ? m.report : 0), m.seconds + t.seconds)); sizes.push(t.reads + notes(t)); if (last) out = f;
    });
  }
  if (s.arch === 'team') {
    next(add('lead', ids, m.base + m.request, list.length * brief, m.seconds));
    const wave = new Map<string, number>(); for (const t of list) wave.set(t.id, !loose && t.needs && wave.has(t.needs) ? wave.get(t.needs)! + 1 : 0);
    for (let w = 0; w <= Math.max(...wave.values()); w++) {
      const start = clock; let end = start;
      for (const t of list.filter(k => wave.get(k.id) === w)) {
        const twice = loose ? x.overlaps.filter(o => o.b === t.id && ids.includes(o.a)) : [], more = sum(twice.map(o => scaled(o.reads, c.size))), up = needed(t); repeated += twice.length;
        end = Math.max(end, add('agent', [t.id], m.base + brief + (!loose && up ? notes(up) : 0) + t.reads + more, notes(t), m.seconds + t.seconds + sum(twice.map(o => scaled(o.seconds, c.size))), start).to);
      }
      clock = end;
    }
    next(add('merge', ids, m.base + m.request + sum(list.map(notes)), m.report, m.seconds));
  }
  // What was dropped from the context that wrote the report never reached it.
  for (const t of list.slice(0, out)) fate.set(t.id, 'lost');
  let checked: Checked = 'none';
  if (s.check) {
    next(add('check', ids, m.base + m.request + m.report + sum(list.map(notes)), m.check, m.seconds)); const bad = list.filter(t => fate.get(t.id) !== 'right');
    checked = s.format === 'free' ? 'blind' : bad.length ? 'caught' : 'clean';
    if (checked === 'caught') { for (const t of bad) { const up = needed(t); next(add('redo', [t.id], m.base + m.full + (up ? notes(up) : 0) + t.reads, notes(t), m.seconds + t.seconds)); fate.set(t.id, 'fixed'); } next(add('merge', ids, m.base + m.request + sum(list.map(notes)), m.report, m.seconds)); }
  }
  const fates = list.map(t => ({ task: t.id, fate: fate.get(t.id)!, ...from.has(t.id) && fate.get(t.id) === 'passed' ? { from: from.get(t.id)! } : {} })), reported = fates.filter(f => f.fate === 'right' || f.fate === 'fixed').length;
  return { events, fates, done: reported === list.length, reported, tokens: sum(events.map(e => e.input + e.output)), seconds: Math.max(...events.map(e => e.to)), peak: Math.max(...events.map(e => e.input)), calls: events.length, repeated, checked };
}
/** Every case with one set of settings: how many come out right, the tokens of all, the seconds of the slowest. */
export function teamTotals(x: TeamData, s: TeamSettings) { const runs = x.cases.map(c => teamRun(x, c.id, s)); return { right: runs.filter(r => r.done).length, tokens: sum(runs.map(r => r.tokens)), slowest: Math.max(...runs.map(r => r.seconds)) }; }

/** What is wrong with the jobs, the cases and the numbers; teamProblems adds the explorer around them. */
export function teamDataProblems(x: TeamData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, m = x.model, known = (t: string, by: string) => { const found = x.tasks.find(k => k.id === t); if (!found) fail(`${by}no task ${t}`); return found; };
  if (unique(x.tasks.map(t => t.id)).length !== x.tasks.length) fail('two tasks have the same id'); if (unique(x.cases.map(c => c.id)).length !== x.cases.length) fail('two cases have the same id'); if (x.tasks.length < 2 || !x.cases.length) fail('there are at least two jobs and one case');
  if ([...Object.values(m), ...x.tasks.flatMap(t => [t.reads, t.seconds, t.writes]), ...x.overlaps.flatMap(o => [o.reads, o.seconds])].some(n => !Number.isInteger(n) || n < 1)) fail('tokens and seconds are whole numbers above 0');
  if (![x.request, ...x.tasks.flatMap(t => [t.label, ...t.gap === undefined ? [] : [t.gap]]), ...x.cases.map(c => c.label)].every(t => t.trim())) fail('a text is empty');
  if (m.one >= m.full) fail('a brief in a sentence is shorter than one written out');
  for (const t of x.tasks) if (t.needs && (t.needs === t.id || !x.tasks.some(k => k.id === t.needs))) fail(`task ${t.id}: no task ${t.needs}`);
  for (const o of x.overlaps) { if (o.a === o.b) fail('an overlap is between two different jobs'); else for (const t of [o.a, o.b]) known(t, `overlap ${o.a}/${o.b}: `); }
  for (const c of x.cases) {
    const by = `case ${c.id}: `; if (!c.tasks.length || unique(c.tasks).length !== c.tasks.length) fail(`${by}it has jobs, each once`); if (c.size !== undefined && (!Number.isInteger(c.size) || c.size < 1 || c.size > 100)) fail(`${by}the size is a whole number of percent from 1 to 100`);
    for (const [i, t] of c.tasks.entries()) { const found = known(t, by); if (found?.needs && x.tasks.some(k => k.id === found.needs) && !c.tasks.slice(0, i).includes(found.needs)) fail(`${by}${t} needs ${found.needs}, which is not before it`); }
    if (c.stale !== undefined && !c.tasks.includes(c.stale)) fail(`${by}${c.stale} is out of date, and is not one of its jobs`);
  }
  for (const t of x.tasks) if (!x.cases.some(c => c.tasks.includes(t.id))) fail(`no case has the task ${t.id}`);
  if (problems.length) return problems;
  // Whatever the settings, one call has to fit in the window: the lead's, the merge, and each helper's with everything it can be given.
  const free = (writes: number) => notesOf(x, 'free', writes), most = Math.max(...x.cases.map(c => c.tasks.length));
  if (m.base + m.request + m.report + Math.max(m.check, 0) + sum(x.tasks.map(t => free(t.writes))) > m.window || m.base + m.request + most * m.full > m.window) fail('the instructions and the report do not fit in the window');
  for (const t of x.tasks) { const up = x.tasks.find(k => k.id === t.needs), twice = sum(x.overlaps.filter(o => o.b === t.id).map(o => o.reads)); if (m.base + m.full + (up ? free(up.writes) : 0) + t.reads + twice > m.window) fail(`task ${t.id} does not fit in the window`); }
  return problems;
}
const FIRST: TeamSettings = { arch: 'single', brief: 'full', format: 'fixed', check: false };
export function teamProblems(x: TeamExplorer): string[] {
  const problems = teamDataProblems(x); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (unique(x.switches).length !== x.switches.length || x.switches.some(k => !(k in FIRST))) problems.push('the switches are each there once');
  if (!ARCHS.includes(x.settings.arch) || !(x.settings.brief in BRIEF_WORDS) || !(x.settings.format in FORMAT_WORDS) || typeof x.settings.check !== 'boolean') problems.push('the start setting is not one that is offered');
  if (problems.length) return problems;
  const together = (a: string, b: string) => x.cases.some(c => c.tasks.includes(a) && c.tasks.includes(b));
  if (!x.cases.some(c => c.stale)) problems.push('no case has a source that is out of date'); if (!x.tasks.some(t => t.gap !== undefined && x.cases.some(c => c.tasks.includes(t.id)))) problems.push('no job has a detail that is easy to miss'); if (!x.overlaps.some(o => together(o.a, o.b))) problems.push('no two jobs read the same material');
  // At the same settings for all: a case that one agent does for the fewest tokens, and a case that it does not do and another way does.
  const runs = x.cases.map(c => ARCHS.map(arch => ({ arch, run: teamRun(x, c.id, { ...FIRST, arch }) })));
  if (!runs.some(r => r[0].run.done && r.slice(1).every(o => !o.run.done || o.run.tokens > r[0].run.tokens))) problems.push('there is no case in which one agent is the cheapest that gets every fact');
  if (!runs.some(r => !r[0].run.done && r.slice(1).some(o => o.run.done))) problems.push('there is no case in which one agent leaves a fact out that a team gets');
  return problems;
}
