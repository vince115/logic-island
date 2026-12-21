import { exp } from '@/lib/ml/strict';

/*
 * ENG-LLM-J (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 J), LLM19: what is left of a model's answers when a reward pushes them, and two people
 * choosing between two answers. With a few answers to choose from, the best distribution has a formula (Rafailov et al., 2023, eq. 4): the
 * old probability × e^(reward ÷ β), over the sum. So nothing is trained on the page and no result is written down. The answers, their rewards and
 * their real quality are the course's own (示意資料).
 */
export interface PushAnswer { id: string; label: string; text: string; /** How often the model said it before. */ prior: number; /** What the reward model gives it. */ reward: number; /** How good it really is. */ quality: number }
export interface PushExplorer { view: 'push'; id: string; title: string; description: string; prompt: string; answers: PushAnswer[]; /** From staying close to the old model to going far from it. */ betas: number[]; beta: number }
export interface PushRun { probabilities: number[]; reward: number; quality: number }
const total = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);
export function push(x: Pick<PushExplorer, 'answers'>, beta: number): PushRun {
  // The greatest reward is taken off first: e^x stays at 1 or less, and the quotient is the same.
  const most = Math.max(...x.answers.map(a => a.reward)), raw = x.answers.map(a => a.prior * exp((a.reward - most) / beta)), z = total(raw), probabilities = raw.map(r => r / z);
  const mean = (of: (a: PushAnswer) => number) => total(x.answers.map((a, i) => probabilities[i] * of(a)));
  return { probabilities, reward: mean(a => a.reward), quality: mean(a => a.quality) };
}
/** The β with the best real quality. */
export const bestBeta = (x: PushExplorer) => x.betas.reduce((best, b) => push(x, b).quality > push(x, best).quality ? b : best);
export const MIN_LEAD = 0.01;
function pushProblems(x: PushExplorer): string[] {
  const problems: string[] = [], a = x.answers;
  if (a.length < 4 || a.length > 6 || new Set(a.map(k => k.id)).size !== a.length) problems.push('there are four to six answers, each with its own id');
  if (a.some(k => !k.label.trim() || !k.text.trim()) || !x.prompt.trim()) problems.push('a text is empty');
  if (a.some(k => !(k.prior > 0) || !Number.isFinite(k.reward) || !Number.isFinite(k.quality)) || Math.abs(total(a.map(k => k.prior)) - 1) > 1e-9) problems.push('the old probabilities are more than 0 and add up to 1');
  if (!x.betas.includes(x.beta) || x.betas.length < 4 || x.betas.some((b, i) => !(b > 0) || (i > 0 && b >= x.betas[i - 1]))) problems.push('the β go down, four or more, and include the first one shown');
  if (problems.length) return problems;
  const q = x.betas.map(b => push(x, b).quality), top = q.indexOf(Math.max(...q)), second = Math.max(...q.filter((_, i) => i !== top));
  if (top === 0 || top === q.length - 1 || q.some((v, i) => i > 0 && (i <= top ? v <= q[i - 1] : v >= q[i - 1]))) problems.push('the real quality goes up and then down again');
  if (q[top] - second < MIN_LEAD) problems.push(`the best β leads by less than ${MIN_LEAD}`);
  return problems;
}

/** Two answers to one question, and which each of two people prefers. */
export interface LabelPair { id: string; question: string; answers: [string, string]; /** 0 or 1, by each of the two. */ picks: [0 | 1, 0 | 1]; note?: string }
export interface LabelExplorer { view: 'labels'; id: string; title: string; description: string; pairs: LabelPair[] }
export const agreed = (p: LabelPair) => p.picks[0] === p.picks[1];
const size = (text: string) => [...text].length;
export const longerOf = (p: LabelPair): 0 | 1 => size(p.answers[1]) > size(p.answers[0]) ? 1 : 0;
export interface LabelCount { pairs: number; agreed: number; /** Of those they agree on, how often the longer answer was taken. */ longer: number }
export function labelCount(pairs: readonly LabelPair[]): LabelCount { const same = pairs.filter(agreed); return { pairs: pairs.length, agreed: same.length, longer: same.filter(p => p.picks[0] === longerOf(p)).length }; }
export const MAX_PAIRS = 12;
function labelProblems(x: LabelExplorer): string[] {
  const problems: string[] = [];
  if (!x.pairs.length || x.pairs.length > MAX_PAIRS || new Set(x.pairs.map(p => p.id)).size !== x.pairs.length) problems.push(`there are 1 to ${MAX_PAIRS} pairs, each with its own id`);
  for (const p of x.pairs) {
    if (!p.question.trim() || !p.answers.every(a => a.trim())) problems.push(`pair ${p.id} has an empty text`);
    if (size(p.answers[0]) === size(p.answers[1])) problems.push(`pair ${p.id}: neither answer is the longer one`);
  }
  if (!problems.length && (!x.pairs.some(agreed) || x.pairs.every(agreed))) problems.push('they agree on some pairs and not on others');
  return problems;
}
export type PreferenceExplorer = PushExplorer | LabelExplorer;
export const preferenceProblems = (x: PreferenceExplorer) => x.view === 'push' ? pushProblems(x) : labelProblems(x);
