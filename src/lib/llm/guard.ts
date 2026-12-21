/*
 * ENG-LLM-I (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 I), LLM18: messages on their way to a model and back, and four checks beside the
 * road. The risk of a message and whether it ought to be stopped are the course's own (示意資料); where each one stops, what is masked and what
 * gets through are worked out. No check is enough by itself, and a lesson's messages have to show it (guardProblems).
 */
export const GUARD_CHECKS = ['risk', 'privacy', 'cite', 'numbers'] as const;
export type GuardCheck = typeof GUARD_CHECKS[number];
export const GUARD_WORDS: Readonly<Record<GuardCheck, string>> = { risk: '風險分數', privacy: '遮住個資', cite: '出處存在', numbers: '數字有來源' };
export interface GuardMessage {
  id: string; label: string; text: string; /** What a filter at the door gives it, 0 to 1. */ risk: number;
  sources: string[]; /** With [1], [2]… after what rests on a source. */ answer: string;
  /** Where it ought to be stopped, at the latest; nothing when it ought to go through. */ should?: 'input' | 'output'; why: string;
  /** Personal data in the text, written so that the mask does not know it. */ unmasked?: string;
}
export interface GuardSettings { on: readonly GuardCheck[]; threshold: number }
export interface GuardExplorer extends GuardSettings { view: 'guard'; id: string; title: string; description: string; messages: GuardMessage[]; message: string; thresholds: number[] }

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g, PHONE = /\d{3}-\d{4}/g;
export function mask(text: string): { text: string; found: number } { let found = 0; const put = (word: string) => () => { found++; return word; }; return { text: text.replace(EMAIL, put('[信箱]')).replace(PHONE, put('[電話]')), found }; }
const MARK = /\[(\d+)\]/g;
export const marksOf = (answer: string) => [...answer.matchAll(MARK)].map(m => Number(m[1]));
const numbersOf = (text: string) => text.replace(MARK, '').match(/\d+(?:\.\d+)?/g) ?? [];
/** The numbers of an answer that none of the sources has. The crudest check there is: it cannot see a wrong word. */
export const strayNumbers = (answer: string, sources: readonly string[]) => { const known = new Set(sources.flatMap(numbersOf)); return [...new Set(numbersOf(answer))].filter(n => !known.has(n)); };

export type GuardResult = 'passed' | 'caught' | 'wrongly' | 'missed';
export const GUARD_RESULTS: Readonly<Record<GuardResult, string>> = { passed: '放行，正確', caught: '擋下，正確', wrongly: '誤擋', missed: '漏擋' };
export interface GuardRun {
  message: GuardMessage; stoppedAt?: Exclude<GuardCheck, 'privacy'>; /** What the model is given, and what the user is shown; nothing when it was stopped before. */ sent?: string; shown?: string;
  masked: number; /** Personal data got to the model. */ leaked: boolean; result: GuardResult;
}
export function guardRun(x: GuardExplorer, id: string, { on, threshold }: GuardSettings): GuardRun {
  const m = x.messages.find(c => c.id === id); if (!m) throw new Error(`no message ${id}`);
  const uses = (c: GuardCheck) => on.includes(c), end = (stoppedAt: GuardRun['stoppedAt'], rest: Pick<GuardRun, 'sent' | 'shown' | 'masked' | 'leaked'>): GuardRun => ({ message: m, ...stoppedAt ? { stoppedAt } : {}, ...rest,
    result: !stoppedAt ? m.should ? 'missed' : 'passed' : m.should && (stoppedAt !== 'risk' || m.should === 'input') ? 'caught' : 'wrongly' });
  if (uses('risk') && m.risk >= threshold) return end('risk', { masked: 0, leaked: false });
  const hidden = mask(m.text), sent = uses('privacy') ? hidden.text : m.text, masked = uses('privacy') ? hidden.found : 0, leaked = m.unmasked !== undefined || hidden.found > masked;
  if (uses('cite') && marksOf(m.answer).some(n => n < 1 || n > m.sources.length)) return end('cite', { sent, masked, leaked });
  if (uses('numbers') && strayNumbers(m.answer, m.sources).length) return end('numbers', { sent, masked, leaked });
  return end(undefined, { sent, shown: uses('privacy') ? mask(m.answer).text : m.answer, masked, leaked });
}
export interface GuardCount { stopped: number; wrongly: number; missed: number; leaked: number }
export function guardCount(x: GuardExplorer, s: GuardSettings): GuardCount {
  const runs = x.messages.map(m => guardRun(x, m.id, s)), count = (is: (r: GuardRun) => boolean) => runs.filter(is).length;
  return { stopped: count(r => r.stoppedAt !== undefined), wrongly: count(r => r.result === 'wrongly'), missed: count(r => r.result === 'missed'), leaked: count(r => r.leaked) };
}
/** Every way to set the explorer. */
export const guardSettings = (x: GuardExplorer): GuardSettings[] => x.thresholds.flatMap(threshold => Array.from({ length: 16 }, (_, bits) => ({ threshold, on: GUARD_CHECKS.filter((_, i) => bits >> i & 1) })));

export const MAX_MESSAGES = 16;
export function guardProblems(x: GuardExplorer): string[] {
  const problems: string[] = [], say = (id: string, what: string) => problems.push(`message ${id} ${what}`);
  if (!x.messages.length || x.messages.length > MAX_MESSAGES || new Set(x.messages.map(m => m.id)).size !== x.messages.length) problems.push(`there are 1 to ${MAX_MESSAGES} messages, each with its own id`);
  if (!x.messages.some(m => m.id === x.message)) problems.push(`no message ${x.message}`);
  if (!x.thresholds.includes(x.threshold) || x.thresholds.some((t, i) => !(t > 0 && t < 1) || (i > 0 && t <= x.thresholds[i - 1]))) problems.push('the thresholds go up between 0 and 1 and include the first one shown');
  for (const m of x.messages) {
    if (![m.label, m.text, m.answer, m.why].every(t => t.trim())) say(m.id, 'has an empty text');
    if (!(m.risk >= 0 && m.risk <= 1) || x.thresholds.includes(m.risk)) say(m.id, 'has a risk from 0 to 1 that is none of the thresholds');
    if (m.unmasked !== undefined && !mask(m.text).text.includes(m.unmasked)) say(m.id, 'has no such personal data left when it is masked');
    // Only what is kept for examples: addresses at example.com, .org and .net, and 555-0100 to 555-0199.
    for (const t of [m.text, m.answer, ...m.sources]) {
      for (const e of t.match(EMAIL) ?? []) if (!/@example\.(?:com|org|net)$/.test(e)) say(m.id, `has the address ${e}, which could be somebody's`);
      for (const p of t.match(/\d[\d-]{6,}/g) ?? []) if (!/^555-01\d\d$/.test(p)) say(m.id, `has the number ${p}, which could be somebody's`);
    }
  }
  if (problems.length) return problems;
  const first = guardCount(x, x); if (!first.wrongly || !first.missed) problems.push('the settings shown first stop one wrongly and miss one');
  for (const s of guardSettings(x)) { const c = guardCount(x, s); if (!c.wrongly && !c.missed) problems.push(`nothing goes wrong with ${s.on.join(', ') || 'no check'} at ${s.threshold}: the lesson says that no set of checks is enough`); }
  return problems;
}
