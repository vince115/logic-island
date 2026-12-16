import { parseNumber } from '@/lib/number-answer';
import { chainOf, fewest, majority, repeatsProblems, VERDICT_WORDS, type ChainExplorer, type RepeatsExplorer, type VoteExplorer } from './repeats';
import { BY_WORDS, compareProblems, DONE_WORDS, doneCases, END_WORDS, runOf, totals, type RunExplorer } from './run';

/*
 * AG-1 (docs/curriculum/AG0_AGENT_CAPABILITY.md): content.agents, the agent-explorer capability: the explorers of a lesson and its exercises.
 * An answer is never only written down: a query works it out of the lesson's own data, and a typical mistake has to fail the same check.
 */
interface OfRun { explorer: string; /** A fixed flow's id, or 'agent'. */ way: string; case: string }
export type AgentQuery =
  | ({ of: 'run-models' | 'run-tools' | 'run-tokens' | 'run-seconds' | 'run-done' | 'run-end' } & OfRun)
  /** Who does a step (counted from 1), and which tool it calls. */
  | ({ of: 'run-by' | 'run-tool'; step: number } & OfRun)
  | { of: 'run-cases'; explorer: string; way: string }
  | { of: 'vote-right'; explorer: string; chance: number; count: number; alike?: number }
  | { of: 'vote-tokens'; explorer: string; count: number }
  | { of: 'vote-fewest'; explorer: string; chance: number; target: number }
  | { of: 'chain-first'; explorer: string; chain: string }
  | { of: 'chain-answer'; explorer: string; chain: string; /** Its sums done by a calculator. */ tool?: boolean }
  | { of: 'chain-verdict'; explorer: string; chain: string; step: number };

export interface AgentBlank { id: string; label: string; query: AgentQuery; answer: string | number; /** For a number that is not whole. */ tolerance?: number; /** A text is chosen from these. */ options?: string[] }
export type AgentExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** Typical wrong answers, as the learner would give them: each must fail. */ mistakes: { answer: Record<string, string>; why: string }[];
} & (
  | { kind: 'table'; blanks: AgentBlank[] }
  | { kind: 'choice'; query: AgentQuery; options: string[]; answer: number }
  /** A judgement the data cannot make: each item says why. */
  | { kind: 'classify'; categories: string[]; items: { id: string; text: string; answer: number; why: string }[] });
export interface AgentLessonContent { runs?: RunExplorer[]; repeats?: RepeatsExplorer[]; exercises: AgentExercise[] }
export const agentExplorers = (c: AgentLessonContent) => [...c.runs ?? [], ...c.repeats ?? []];

export function agentValue(q: AgentQuery, c: AgentLessonContent): string | number {
  if (q.of.startsWith('run-')) {
    const of = q as Extract<AgentQuery, { way: string }>, x = c.runs?.find(r => r.id === q.explorer); if (!x) throw new Error(`no comparison ${q.explorer}`);
    if (of.of === 'run-cases') return doneCases(x, of.way);
    const run = runOf(x, of.way, of.case);
    if (of.of === 'run-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'run-end') return END_WORDS[run.end];
    if (of.of === 'run-by' || of.of === 'run-tool') {
      const step = run.steps[of.step - 1]; if (!step) throw new Error(`no step ${of.step}`);
      if (of.of === 'run-by') return BY_WORDS[step.by];
      if (step.by !== 'tool') throw new Error(`step ${of.step} is no tool`);
      return step.tool;
    }
    return totals(run)[of.of.slice(4) as 'models' | 'tools' | 'tokens' | 'seconds'];
  }
  const x = c.repeats?.find(r => r.id === q.explorer);
  if (q.of.startsWith('vote-')) {
    const of = q as Extract<AgentQuery, { of: `vote-${string}` }>; if (x?.view !== 'vote') throw new Error(`no vote ${q.explorer}`);
    const offered = (list: readonly number[], v: number | undefined) => { if (v !== undefined && !list.includes(v)) throw new Error(`${v} is not offered by ${q.explorer}`); }, vote: VoteExplorer = x;
    if ('chance' in of) offered(vote.chances, of.chance);
    if ('count' in of) offered(vote.counts, of.count);
    if (of.of === 'vote-tokens') return of.count * vote.tokens;
    if (of.of === 'vote-right') { offered(vote.alikes, of.alike); return majority(of.chance, of.count, of.alike); }
    const n = fewest(vote, of.chance, of.target); if (n === undefined) throw new Error(`no count reaches ${of.target}`);
    return n;
  }
  const of = q as Extract<AgentQuery, { of: `chain-${string}` }>; if (x?.view !== 'chain') throw new Error(`no chain explorer ${q.explorer}`);
  const checked = chainOf(x satisfies ChainExplorer, of.chain, of.of === 'chain-answer' && !!of.tool);
  if (of.of === 'chain-answer') return checked.answer;
  if (of.of === 'chain-first') { if (!checked.first) throw new Error(`chain ${of.chain} has no wrong step`); return checked.first; }
  const step = checked.steps[of.step - 1]; if (!step) throw new Error(`no step ${of.step}`);
  return VERDICT_WORDS[step.verdict];
}

const near = (value: number, got: number, tolerance: number) => Math.abs(value - got) <= tolerance + 1e-12;
const norm = (s: string) => s.normalize('NFC').trim();
/** What an answer is filled in by, in order. */
export const answerKeys = (e: AgentExercise): string[] => e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'classify' ? e.items.map(i => i.id) : ['choice'];
export interface AgentResult { ok: boolean; messages: string[] }
export function checkAgentAnswer(e: AgentExercise, answer: Record<string, string>): AgentResult {
  const messages: string[] = [], said = (key: string) => norm(answer[key] ?? ''), name = (label: string) => label.replace(/`/g, '');
  if (e.kind === 'choice') {
    if (!said('choice')) messages.push('還沒有選擇答案。');
    else if (Number(said('choice')) !== e.answer) messages.push(`「${name(e.options[Number(said('choice'))] ?? said('choice'))}」不對：回到探索器，照題目的設定再看一次。`);
  } else if (e.kind === 'classify') for (const i of e.items) {
    if (!said(i.id)) messages.push(`還沒有分類「${name(i.text)}」。`);
    else if (Number(said(i.id)) !== i.answer) messages.push(`「${name(i.text)}」的分類不對。`);
  } else for (const b of e.blanks) {
    const got = said(b.id), number = parseNumber(got);
    if (!got) messages.push(`還沒有填「${name(b.label)}」。`);
    else if (typeof b.answer === 'number' && number === undefined) messages.push(`「${name(b.label)}」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。`);
    else if (typeof b.answer === 'number' ? !near(b.answer, number!, b.tolerance ?? 0) : got !== norm(b.answer)) messages.push(`「${name(b.label)}」不對：回到探索器，照題目的設定再看一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The right answer, as a learner would give it. */
export const referenceAnswer = (e: AgentExercise): Record<string, string> => e.kind === 'choice' ? { choice: String(e.answer) } : Object.fromEntries(e.kind === 'table' ? e.blanks.map(b => [b.id, String(b.answer)]) : e.items.map(i => [i.id, String(i.answer)]));

/** Everything the validator checks in content.agents. */
export function agentContentProblems(c: AgentLessonContent): string[] {
  const problems: string[] = [], ids = new Set<string>(), unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!agentExplorers(c).length) problems.push('an agent-explorer lesson needs at least one explorer');
  for (const x of agentExplorers(c)) { unique(x.id); if (!x.title.trim() || !x.description.trim()) problems.push(`explorer ${x.id} needs a title and a description`); }
  for (const x of c.runs ?? []) problems.push(...compareProblems(x).map(p => `run ${x.id}: ${p}`));
  for (const x of c.repeats ?? []) problems.push(...repeatsProblems(x).map(p => `${x.view} ${x.id}: ${p}`));
  if (problems.length) return problems;
  for (const e of c.exercises) {
    unique(e.id);
    const before = problems.length, fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`), keys = answerKeys(e);
    if (![e.title, e.statement, e.explanation, ...e.hints, ...e.mistakes.map(m => m.why)].every(t => t.trim()) || !e.hints.length) fail('needs a title, a statement, hints and an explanation, none of them empty');
    if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
    if (!keys.length || new Set(keys).size !== keys.length) fail('needs things to answer, each with its own id');
    const follows = (query: AgentQuery, answer: string | number, tolerance = 0): string | number | undefined => { const value = agentValue(query, c); return typeof value === 'number' ? typeof answer === 'number' && near(value, answer, tolerance / 2) ? undefined : value : norm(value) === norm(String(answer)) ? undefined : value; };
    try {
      if (e.kind === 'table') for (const b of e.blanks) {
        const value = follows(b.query, b.answer, b.tolerance); if (!b.label.trim()) fail(`blank ${b.id} needs a label`);
        if (value !== undefined) fail(`blank ${b.id}: the answer ${b.answer} does not follow from the data (${value})`);
        else if (typeof b.answer === 'number' ? !Number.isInteger(agentValue(b.query, c)) && !(b.tolerance! > 0) : false) fail(`blank ${b.id}: a number that is not whole needs a tolerance`);
        if (b.options && (new Set(b.options).size !== b.options.length || b.options.length < 2 || !b.options.includes(String(b.answer)))) fail(`blank ${b.id}: the answer is not one of its options, or they repeat`);
      }
      if (e.kind === 'choice') {
        const right = e.options.flatMap((o, i) => follows(e.query, typeof agentValue(e.query, c) === 'number' ? parseNumber(o) ?? o : o) === undefined ? [i] : []);
        if (e.options.length < 2 || new Set(e.options.map(norm)).size !== e.options.length) fail('needs at least two different options');
        if (right.length !== 1 || right[0] !== e.answer) fail(`the data makes ${right.length ? right.map(i => `"${e.options[i]}"`).join(', ') : 'no option'} right, not only "${e.options[e.answer]}"`);
      }
      if (e.kind === 'classify') {
        if (e.categories.length < 2 || new Set(e.categories.map(norm)).size !== e.categories.length) fail('needs at least two different categories');
        for (const i of e.items) if (!i.text.trim() || !i.why.trim() || !e.categories[i.answer]) fail(`item ${i.id} needs a text, a reason and one of the categories`);
        for (const [k, category] of e.categories.entries()) if (!e.items.some(i => i.answer === k)) fail(`nothing belongs to ${category}`);
      }
    } catch (error) { fail((error as Error).message); }
    if (problems.length > before) continue;
    if (!checkAgentAnswer(e, referenceAnswer(e)).ok) fail('the reference answer fails its own check');
    for (const m of e.mistakes) {
      const unknown = Object.keys(m.answer).filter(k => !keys.includes(k));
      if (unknown.length) fail(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
      else if (checkAgentAnswer(e, m.answer).ok) fail(`the typical mistake "${m.why}" passes the check`);
    }
  }
  return problems;
}
