/*
 * AE6 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): what asking once does not show. `vote`: the same question asked many times and the majority
 * taken, with the chance that it is right. `chain`: a chain of reasoning written by the lesson (示意資料), each step checked here: numbers against
 * the question, sums by computing them, and the same chain with its sums done by a calculator.
 */
export interface VoteExplorer {
  view: 'vote'; id: string; title: string; description: string;
  /** The chances offered that one answer is right, and the one shown first. */ chances: readonly number[]; chance: number;
  /** How many answers are asked for: odd, so that two kinds never tie. */ counts: readonly number[]; count: number;
  /** How often all the answers share one mistake or one insight, 0 to 1 (0: each is on its own). */ alikes: readonly number[]; alike: number;
  /** What one answer costs. */ tokens: number;
}
export type Op = '+' | '−' | '×' | '÷';
export interface Given { id: string; label: string; value: number }
/** A number taken from the question (without `fact`: from nowhere), or worked out from two earlier steps, counted from 1. */
export type ChainStep = { text: string; says: number } & ({ kind: 'take'; fact?: string } | { kind: 'work'; a: number; op: Op; b: number });
export interface Chain { id: string; label: string; /** How sure the answer sounds. */ sure: string; steps: readonly ChainStep[] }
export interface ChainExplorer { view: 'chain'; id: string; title: string; description: string; question: string; facts: readonly Given[]; chains: readonly Chain[]; /** Shown first. */ chain: string }
export type RepeatsExplorer = VoteExplorer | ChainExplorer;

/** The chance of 0, 1 … n right answers among n, each right with chance p. With chance `alike` they are all the same: all right or all wrong. */
export function countChances(p: number, n: number, alike = 0): number[] {
  let chances = [1];
  for (let i = 0; i < n; i++) chances = [...chances, 0].map((c, k) => c * (1 - p) + (k ? chances[k - 1] * p : 0));
  return chances.map((c, k) => (1 - alike) * c + alike * ((k === 0 ? 1 - p : 0) + (k === n ? p : 0)));
}
/** The chance that more than half of n answers are right. */
export const majority = (p: number, n: number, alike = 0) => countChances(p, n, alike).slice(Math.floor(n / 2) + 1).reduce((a, b) => a + b, 0);
const NEAR = 1e-9;
export const fewest = (x: VoteExplorer, p: number, target: number, alike = 0) => [...x.counts].sort((a, b) => a - b).find(n => majority(p, n, alike) >= target - NEAR);

/** sum: worked out wrong; misread: not the question's number; made-up: not in the question; carried: right in itself, from a wrong number. */
export type Verdict = 'right' | 'sum' | 'misread' | 'made-up' | 'carried';
export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = { right: '對', sum: '算錯', misread: '抄錯題目的數字', 'made-up': '題目沒有這個數字', carried: '算法對，但用了前面錯的數字' };
export interface CheckedStep { step: ChainStep; value: number; verdict: Verdict; /** The sum in signs, for a worked step. */ sum?: string }
export interface Checked { steps: CheckedStep[]; answer: number; /** The first step that is wrong in itself, from 1. */ first?: number; /** What the question gave and no step took. */ unused: Given[]; right: boolean }
const OPS: Readonly<Record<Op, (a: number, b: number) => number>> = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
/** Without the last binary digits, as a person writes it (0.1 + 0.2 is 0.3). */
const plain = (v: number) => Number(v.toPrecision(12));
/** `tool`: the sums are done by a calculator instead of the model. */
export function chainOf(x: ChainExplorer, id: string, tool: boolean): Checked {
  const chain = x.chains.find(c => c.id === id); if (!chain) throw new Error(`no chain ${id}`);
  const steps: CheckedStep[] = [];
  for (const step of chain.steps) {
    if (step.kind === 'take') {
      const fact = x.facts.find(f => f.id === step.fact);
      steps.push({ step, value: step.says, verdict: !fact ? 'made-up' : fact.value === step.says ? 'right' : 'misread' }); continue;
    }
    const a = steps[step.a - 1], b = steps[step.b - 1], real = plain(OPS[step.op](a.value, b.value)), value = tool ? real : step.says;
    steps.push({ step, value, sum: `${a.value} ${step.op} ${b.value}`, verdict: value !== real ? 'sum' : a.verdict === 'right' && b.verdict === 'right' ? 'right' : 'carried' });
  }
  const at = steps.findIndex(s => s.verdict !== 'right' && s.verdict !== 'carried'), unused = x.facts.filter(f => !chain.steps.some(s => s.kind === 'take' && s.fact === f.id));
  return { steps, answer: steps[steps.length - 1].value, ...at >= 0 && { first: at + 1 }, unused, right: at < 0 && !unused.length };
}

const between = (v: number) => v >= 0 && v <= 1;
function voteProblems(x: VoteExplorer): string[] {
  const problems: string[] = [];
  if (!x.chances.every(p => p > 0 && p < 1) || !x.alikes.every(between)) problems.push('a chance is between 0 and 1');
  if (!x.counts.every(n => Number.isInteger(n) && n % 2 === 1 && n <= 25) || !x.counts.includes(1)) problems.push('the counts are odd, at most 25, with 1 among them');
  if (!x.chances.includes(x.chance) || !x.counts.includes(x.count) || !x.alikes.includes(x.alike)) problems.push('what is shown first is one of those offered');
  if (!x.chances.some(p => p < 0.5) || !x.chances.some(p => p > 0.5)) problems.push('one chance is below one half and one above it: there a majority harms and helps');
  if (!(Number.isInteger(x.tokens) && x.tokens > 0)) problems.push('an answer costs some tokens');
  return problems;
}
function chainProblems(x: ChainExplorer): string[] {
  const problems: string[] = [];
  if (x.chains.length < 2 || x.chains.length > 6) problems.push('there are at least 2 chains, and at most 6');
  if (new Set(x.chains.map(c => c.id)).size !== x.chains.length || new Set(x.facts.map(f => f.id)).size !== x.facts.length) problems.push('two chains or two facts have the same id');
  if (!x.chains.some(c => c.id === x.chain)) problems.push(`no chain ${x.chain}`);
  if (![x.question, ...x.facts.map(f => f.label), ...x.chains.flatMap(c => [c.label, c.sure, ...c.steps.map(s => s.text)])].every(t => t.trim())) problems.push('an empty text');
  for (const c of x.chains) for (const [i, s] of c.steps.entries()) {
    if (s.kind === 'take' && s.fact !== undefined && !x.facts.some(f => f.id === s.fact)) problems.push(`chain ${c.id}: no fact ${s.fact}`);
    if (s.kind === 'work' && ![s.a, s.b].every(n => Number.isInteger(n) && n >= 1 && n <= i)) problems.push(`chain ${c.id}: step ${i + 1} uses a step that is not before it`);
  }
  if (x.chains.some(c => !c.steps.length)) problems.push('a chain has no step');
  if (problems.length) return problems;
  const checked = x.chains.map(c => chainOf(x, c.id, false)), right = checked.filter(c => c.right);
  if (!right.length) problems.push('no chain is right, so nothing gives the answer');
  if (right.length === checked.length) problems.push('every chain is right, so there is nothing to find');
  if (new Set(right.map(c => c.answer)).size > 1) problems.push('two right chains give two answers');
  for (const [i, c] of checked.entries()) if (!c.right && right.some(r => r.answer === c.answer)) problems.push(`chain ${x.chains[i].id} is wrong and gives the right answer`);
  return problems;
}
export const repeatsProblems = (x: RepeatsExplorer): string[] => x.view === 'vote' ? voteProblems(x) : chainProblems(x);
