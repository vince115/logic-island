import { LIMIT, range95, splitChance } from '@/lib/llm/scores';

/*
 * AE6 `benchmark` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG21: one list of tasks, two systems, and the ways a score moves without the system
 * changing: tasks it may have seen, a different environment, a different way of grading. A task is in a group (an environment) and may have been seen.
 * Each system's result on it is 0 (fails), 1 (the last reply is right, the table it should have changed is not: it passes only when the grading is
 * lenient) or 2 (passes whichever way it is graded). Whether a gap between the two systems is more than luck is the sign test of LLM20
 * (src/lib/llm/scores.ts: only the tasks that one of them passes and the other fails count). The tasks and results are the lesson's own (示意資料).
 */
export interface BenchGroup { id: string; label: string }
export interface BenchSystem { id: 'a' | 'b'; label: string }
export type Pass = 0 | 1 | 2;
export interface BenchTask { id: string; group: string; /** It is on public pages, so a system may have learned it. */ seen: boolean; a: Pass; b: Pass }
export interface BenchData { request: string; groups: readonly BenchGroup[]; systems: readonly [BenchSystem, BenchSystem]; tasks: readonly BenchTask[] }
export const SCORINGS = ['strict', 'lenient'] as const;
export type Scoring = (typeof SCORINGS)[number];
export const SCORING_WORDS: Readonly<Record<Scoring, string>> = { strict: '嚴格：資料表最後的狀態要對', lenient: '寬鬆：最後一句回覆對就算' };
export const ALL = 'all';
export interface BenchSettings { /** The tasks that may have been seen are left out. */ unseen: boolean; scoring: Scoring; /** A group's id, or `all`. */ group: string }
export type BenchSwitch = keyof BenchSettings;
export interface BenchExplorer extends BenchData { view: 'benchmark'; id: string; title: string; description: string; settings: BenchSettings; switches: readonly BenchSwitch[] }

export const passes = (v: Pass, scoring: Scoring) => scoring === 'strict' ? v === 2 : v >= 1;
export type BenchVerdict = 'tie' | 'luck' | 'apart';
export const BENCH_WORDS: Readonly<Record<BenchVerdict, string>> = { tie: '兩邊一樣多', luck: '分不出差距是不是運氣', apart: '差距不太像只是運氣' };
export interface BenchScore { right: number; of: number; range: [number, number] }
export interface BenchRun { n: number; seen: number; scores: [BenchScore, BenchScore]; /** Passed by one system only. */ only: [number, number]; chance: number; /** The first minus the second, in tasks. */ gap: number; verdict: BenchVerdict; /** Passed only because the grading is lenient. */ lenient: [number, number] }
export const chosen = (x: BenchData, s: BenchSettings) => x.tasks.filter(t => (!s.unseen || !t.seen) && (s.group === ALL || t.group === s.group));
export function benchRun(x: BenchData, s: BenchSettings): BenchRun {
  if (s.group !== ALL && !x.groups.some(g => g.id === s.group)) throw new Error(`no group ${s.group}`);
  const list = chosen(x, s), n = list.length; if (!n) throw new Error('no task is left');
  const ok = (t: BenchTask, i: 0 | 1) => passes(i ? t.b : t.a, s.scoring), score = (i: 0 | 1): BenchScore => { const right = list.filter(t => ok(t, i)).length; return { right, of: n, range: range95(right, n) }; };
  const only: [number, number] = [list.filter(t => ok(t, 0) && !ok(t, 1)).length, list.filter(t => ok(t, 1) && !ok(t, 0)).length], chance = splitChance(...only), a = score(0), b = score(1);
  return { n, seen: list.filter(t => t.seen).length, scores: [a, b], only, chance, gap: a.right - b.right, verdict: a.right === b.right ? 'tie' : chance < LIMIT ? 'apart' : 'luck', lenient: [list.filter(t => t.a === 1).length, list.filter(t => t.b === 1).length] };
}
/** The same group, every way of leaving tasks out and of grading. */
export const wayOf = (x: BenchData, group: string) => [false, true].flatMap(unseen => SCORINGS.map(scoring => ({ unseen, scoring, run: benchRun(x, { unseen, scoring, group }) })));

const whole = (v: number) => Number.isInteger(v) && v > 0;
export function benchDataProblems(x: BenchData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, ids = x.groups.map(g => g.id);
  if (![x.request, ...x.groups.map(g => g.label), ...x.systems.map(s => s.label)].every(t => t.trim())) fail('a text is empty');
  if (new Set(ids).size !== ids.length || ids.includes(ALL) || x.systems[0].id === x.systems[1].id || new Set(x.tasks.map(t => t.id)).size !== x.tasks.length) fail('two groups, systems or tasks have the same id, or a group is called all');
  if (x.groups.length < 2 || x.tasks.length < 24 || x.tasks.length > 60) fail('there are at least 2 groups and 24 to 60 tasks');
  if (x.tasks.some(t => !ids.includes(t.group) || ![t.a, t.b].every(v => v === 0 || v === 1 || v === 2))) fail('every task is in a group that is there, and each result is 0, 1 or 2');
  if (problems.length) return problems;
  for (const g of x.groups) if (x.tasks.filter(t => t.group === g.id).length < 8) fail(`group ${g.id} has fewer than 8 tasks`);
  for (const g of x.groups) if (x.tasks.filter(t => t.group === g.id && !t.seen).length < 4) fail(`group ${g.id} has fewer than 4 tasks that were not seen`);
  const seen = x.tasks.filter(t => t.seen).length; if (seen < 6 || x.tasks.length - seen < 12) fail('at least 6 tasks may have been seen and at least 12 have not');
  return problems;
}
export function benchProblems(x: BenchExplorer): string[] {
  const problems = benchDataProblems(x), { settings } = x, group = (id: string) => x.groups.some(g => g.id === id);
  if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice');
  if (!SCORINGS.includes(settings.scoring) || (settings.group !== ALL && !group(settings.group))) problems.push('the start setting is one that is offered');
  if (problems.length) return problems;
  const all = wayOf(x, ALL), at = (unseen: boolean, scoring: Scoring) => all.find(w => w.unseen === unseen && w.scoring === scoring)!.run;
  if (!(at(false, 'strict').gap >= 3 && at(false, 'strict').verdict === 'luck')) problems.push('with everything counted, the first system leads by at least 3 tasks, and that is not more than luck');
  if (!(at(true, 'strict').gap < at(false, 'strict').gap - 3)) problems.push('leaving out the tasks that may have been seen takes at least 3 tasks off the lead');
  if (!all.some(w => w.scoring === 'lenient' && w.run.lenient.some(v => v > 0))) problems.push('some result passes only when the grading is lenient');
  if (!x.groups.some(g => wayOf(x, g.id).some(w => w.run.verdict === 'apart'))) problems.push('no group tells the systems apart');
  if (x.switches.includes('group') && !x.groups.some(g => benchRun(x, { ...settings, group: g.id }).gap !== benchRun(x, { ...settings, group: ALL }).gap)) problems.push('the group changes nothing');
  return problems;
}

interface OfBench { explorer: string; settings?: Partial<BenchSettings> }
export type BenchQuery =
  | ({ of: 'bench-n' | 'bench-seen' | 'bench-gap' | 'bench-chance' | 'bench-verdict' } & OfBench)
  /** One system's score as a share, the tasks it passes, the tasks only it passes, and those it passes only because the grading is lenient. */
  | ({ of: 'bench-score' | 'bench-right' | 'bench-only' | 'bench-lenient' | 'bench-low' | 'bench-high'; system: 'a' | 'b' } & OfBench);
export function benchValue(q: BenchQuery, x: BenchExplorer): string | number {
  const run = benchRun(x, { ...x.settings, ...q.settings });
  if (!('system' in q)) return q.of === 'bench-n' ? run.n : q.of === 'bench-seen' ? run.seen : q.of === 'bench-gap' ? run.gap : q.of === 'bench-chance' ? run.chance : BENCH_WORDS[run.verdict];
  const i = q.system === 'a' ? 0 : 1;
  return q.of === 'bench-score' ? run.scores[i].right / run.n : q.of === 'bench-right' ? run.scores[i].right : q.of === 'bench-only' ? run.only[i] : q.of === 'bench-lenient' ? run.lenient[i] : q.of === 'bench-low' ? run.scores[i].range[0] : run.scores[i].range[1];
}

/**
 * A benchmark of one's own, put together from the tasks there are: with or without the tasks that may have been seen, graded one way, from one group or
 * from all. It has to be made of tasks of the group the work is in (`need`), none that may have been seen, none that pass on a reply alone, at least `most`
 * tasks, and it has to tell the two systems apart.
 */
export interface BenchDesign { data: BenchData; need: string; most: number }
export function benchFields(t: BenchDesign): { id: string; label: string; options: { value: string; label: string }[] }[] {
  return [{ id: 'unseen', label: '可能被看過的題目', options: [{ value: 'no', label: '留著' }, { value: 'yes', label: '拿掉' }] }, { id: 'scoring', label: '評分方式', options: SCORINGS.map(value => ({ value, label: SCORING_WORDS[value] })) },
    { id: 'group', label: '題目從哪裡來', options: [{ value: ALL, label: '全部' }, ...t.data.groups.map(g => ({ value: g.id, label: g.label }))] }];
}
export function benchFaults(t: BenchDesign, said: (key: string) => string): string[] {
  const missing = benchFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
  const s: BenchSettings = { unseen: said('unseen') === 'yes', scoring: said('scoring') as Scoring, group: said('group') }, list = chosen(t.data, s), faults: string[] = [], label = (id: string) => t.data.groups.find(g => g.id === id)!.label;
  const away = list.filter(k => k.group !== t.need).length, seen = list.filter(k => k.seen).length, thin = list.filter(k => k.a === 1 || k.b === 1).length;
  if (away) faults.push(`有 ${away} 題不是「${label(t.need)}」的題目，和你的工作不一樣。`);
  if (seen) faults.push(`有 ${seen} 題可能被看過，分數會比真實的高。`);
  if (s.scoring === 'lenient' && thin) faults.push(`寬鬆的評分讓 ${thin} 題只靠最後一句回覆就算過，資料表其實沒有改對。`);
  if (list.length < t.most) faults.push(`只剩 ${list.length} 題，少於 ${t.most} 題。`);
  if (list.length >= 1 && !faults.length) { const r = benchRun(t.data, s); if (r.verdict !== 'apart') faults.push(`用這份題目，${BENCH_WORDS[r.verdict]}：兩個系統只有一邊答對的題目，一邊是 ${r.only[0]} 題，一邊是 ${r.only[1]} 題。`); }
  return faults;
}
export function benchDesignProblems(t: BenchDesign): string[] {
  const problems = benchDataProblems(t.data);
  if (problems.length) return problems;
  if (!t.data.groups.some(g => g.id === t.need)) problems.push(`no group ${t.need}`); if (!whole(t.most)) problems.push('the least number of tasks is a whole number');
  return problems;
}
