import { meets, type EvalCase } from './evals';

/*
 * ENG-LLM-D, `scores` and `judge` (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 D), LLM20: two models on the same questions, how far such a score can be trusted,
 * and a model as the judge of two answers, asked in both orders. The answers and the choices are the course's own (示意資料); who is right, the range and the
 * comparison are worked out here. Only + − × ÷ and √, so every machine gives the same numbers.
 */
/** `seen`: the question is on public pages, so a model may have learned its answer. */
export interface ScoreCase extends EvalCase { seen: boolean }
export interface ScoredModel { id: string; label: string; answers: Readonly<Record<string, string>> }
export interface ScoresExplorer { view: 'scores'; id: string; title: string; description: string; /** What the two kinds of questions are called, where they differ in something else than being public (LLM23). */ kinds?: { seen: string; unseen: string }; cases: ScoreCase[]; models: [ScoredModel, ScoredModel] }
/** Which questions are counted. */
export const SCORE_SETS = ['all', 'unseen'] as const;
export type ScoreSet = (typeof SCORE_SETS)[number];

/** 95% of a normal distribution is within so many standard deviations. */
export const Z95 = 1.959963984540054;
/** Wilson's 95% range of a share, from k right of n. */
export function range95(k: number, n: number): [number, number] {
  if (!(n > 0) || k < 0 || k > n) throw new Error(`${k} of ${n} is not a share`);
  const p = k / n, zz = Z95 * Z95, mid = p + zz / (2 * n), half = Z95 * Math.sqrt(p * (1 - p) / n + zz / (4 * n * n)), down = 1 + zz / n;
  // With none or all right the end is exactly 0 or 1; the subtraction would leave a rounding error there.
  return [k === 0 ? 0 : (mid - half) / down, k === n ? 1 : (mid + half) / down];
}
/** Two models on the same questions: were there no difference, how often the questions that only one of them gets right would split at least this unevenly (the sign test, both sides). */
export function splitChance(a: number, b: number): number {
  const n = a + b, few = Math.min(a, b); let ways = 1, sum = 0;
  for (let i = 0; i <= few; i++) { sum += ways; ways = ways * (n - i) / (i + 1); }
  return Math.min(1, 2 * sum / 2 ** n);
}
/** Below this the split is hard to put down to luck. */
export const LIMIT = 0.05;
export interface Score { right: number; of: number; range: [number, number] }
export interface ScoreRow { case: ScoreCase; answers: [string, string]; right: [boolean, boolean] }
export interface ScoresRun { rows: ScoreRow[]; scores: [Score, Score]; /** Right in one only. */ only: [number, number]; chance: number }
export function scoresRun(x: ScoresExplorer, set: ScoreSet): ScoresRun {
  const rows = x.cases.filter(c => set === 'all' || !c.seen).map((c): ScoreRow => { const answers = x.models.map(m => m.answers[c.id]) as [string, string]; return { case: c, answers, right: answers.map(a => c.rules.every(r => meets(r, a))) as [boolean, boolean] }; });
  const score = (i: 0 | 1): Score => { const right = rows.filter(r => r.right[i]).length; return { right, of: rows.length, range: range95(right, rows.length) }; };
  const only: [number, number] = [rows.filter(r => r.right[0] && !r.right[1]).length, rows.filter(r => r.right[1] && !r.right[0]).length];
  return { rows, scores: [score(0), score(1)], only, chance: splitChance(...only) };
}
export const MIN_SCORED = 10, MAX_SCORED = 24;
function scoresProblems(x: ScoresExplorer): string[] {
  const problems: string[] = [], ids = new Set(x.cases.map(c => c.id));
  if (x.cases.length < MIN_SCORED || x.cases.length > MAX_SCORED || ids.size !== x.cases.length) problems.push(`there are ${MIN_SCORED} to ${MAX_SCORED} questions, each with its own id`);
  if (x.kinds && (!x.kinds.seen.trim() || !x.kinds.unseen.trim() || x.kinds.seen === x.kinds.unseen)) problems.push('the two kinds of questions have different names');
  if (x.models.length !== 2 || x.models[0].id === x.models[1].id) problems.push('two models are compared');
  for (const c of x.cases) if (!c.input.trim() || !c.expected.trim() || !c.rules.length) problems.push(`question ${c.id} has an empty text or no rule`); else if (!c.rules.every(r => meets(r, c.expected))) problems.push(`question ${c.id}: its own right answer breaks a rule`);
  for (const m of x.models) { if (!m.label.trim()) problems.push(`model ${m.id} has no name`); for (const c of x.cases) if (!m.answers[c.id]?.trim()) problems.push(`model ${m.id} has no answer to ${c.id}`); for (const id of Object.keys(m.answers)) if (!ids.has(id)) problems.push(`model ${m.id} answers ${id}, which is not there`); }
  const seen = x.cases.filter(c => c.seen).length; if (seen < 3 || x.cases.length - seen < 5) problems.push('at least three questions may have been seen and at least five have not');
  if (!problems.length && scoresRun(x, 'all').scores.some(s => s.right === s.of)) problems.push('a model gets everything right, so nothing can be told from its mistakes');
  return problems;
}

/** Two answers, what people chose, and what the judge chose: with the first one shown first, and with the second one first. 0 or 1 is always the answer, not the place. */
export interface JudgePair { id: string; question: string; answers: [string, string]; human: 0 | 1; judge: [0 | 1, 0 | 1]; note: string }
export interface JudgeExplorer { view: 'judge'; id: string; title: string; description: string; /** What the judge is asked. */ prompt: string; pairs: JudgePair[] }
/** Which of the judge's choices count: one order, the other, or only where both are the same. */
export const JUDGE_ORDERS = ['first', 'swapped', 'both'] as const;
export type JudgeOrder = (typeof JUDGE_ORDERS)[number];
export const flips = (p: JudgePair) => p.judge[0] !== p.judge[1];
/** What the judge's answer comes to; nothing where the two orders must agree and do not. */
export const verdict = (p: JudgePair, order: JudgeOrder): 0 | 1 | undefined => order === 'first' ? p.judge[0] : order === 'swapped' ? p.judge[1] : flips(p) ? undefined : p.judge[0];
export interface JudgeCount { pairs: number; flips: number; /** How many pairs have a verdict. */ decided: number; /** And how many of those are what people chose. */ agree: number; /** Of both orders together, how often the answer shown first was taken. */ first: number }
export function judgeCount(x: JudgeExplorer, order: JudgeOrder): JudgeCount {
  const decided = x.pairs.filter(p => verdict(p, order) !== undefined);
  return { pairs: x.pairs.length, flips: x.pairs.filter(flips).length, decided: decided.length, agree: decided.filter(p => verdict(p, order) === p.human).length, first: x.pairs.filter(p => p.judge[0] === 0).length + x.pairs.filter(p => p.judge[1] === 1).length };
}
export const MAX_JUDGED = 12;
function judgeProblems(x: JudgeExplorer): string[] {
  const problems: string[] = []; if (!x.prompt.trim()) problems.push('the judge is asked nothing');
  if (x.pairs.length < 5 || x.pairs.length > MAX_JUDGED || new Set(x.pairs.map(p => p.id)).size !== x.pairs.length) problems.push(`there are 5 to ${MAX_JUDGED} pairs, each with its own id`);
  for (const p of x.pairs) { if (![p.question, p.note, ...p.answers].every(t => t.trim())) problems.push(`pair ${p.id} has an empty text`); if (p.answers[0] === p.answers[1]) problems.push(`pair ${p.id}: both answers are the same`); }
  const both = judgeCount(x, 'both'); if (!both.flips) problems.push('the order changes nothing, so there is nothing to find');
  if (both.agree === both.decided) problems.push('a judge that says the same twice is always right here, which is not so');
  return problems;
}
export type GradeExplorer = ScoresExplorer | JudgeExplorer;
export const gradeProblems = (x: GradeExplorer) => x.view === 'scores' ? scoresProblems(x) : judgeProblems(x);
