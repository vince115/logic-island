import { isSeed } from '@/lib/llm/prng';
import type { MlValue } from './lesson';
import { arrivals, capacity, load, MAX_REQUESTS, measures, ruleProblems, serve, type Costs, type Measures, type Rules, type Served } from './serving';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.2): what the lesson on getting a model ready for use puts
 * in `content.ml`: requests that arrive one by one at a worker that answers in batches. No dataset and no network: every
 * time is a number the lesson sets. lesson.ts takes it in beside its own.
 */
export const SERVING_VIEWS = ['queue'] as const;
export type ServingView = typeof SERVING_VIEWS[number];
export interface ServingExplorer {
  type: 'serving'; id: string; title: string; description: string; views: ServingView[]; dataset?: undefined;
  /** The first of each is the one at first. Times are milliseconds; `everies`: how long from one to the next on average. */
  costs: ({ label: string } & Costs)[]; everies: number[]; mosts: number[]; waits: number[]; count: number; seed: number;
  /** The measure word for one request, one character: 張 (a picture) when there is none. */
  unit?: string;
}
export const isServing = (x: { type?: string }): x is ServingExplorer => x.type === 'serving';
/** One setting of the explorer. `late`: at such a load the line grows for as long as they come, so the percentiles belong to this many only. */
export interface Outcome { served: Served; measures: Measures; load: number; late: boolean }
export function outcome(at: readonly number[], every: number, rules: Rules): Outcome { const served = serve(at, rules), share = load(every, rules); return { served, measures: measures(at, served), load: share, late: share >= 1 }; }

// ---- queries ------------------------------------------------------------------------------------------------------
/** Requests count from 1, as on the page. */
export type DeployQuery =
  /** Of many that arrive by chance. The percentiles of a line that only grows are refused: they say how many were counted, nothing else. */
  | { of: 'serving'; every: number; count: number; seed: number; rules: Rules; what: keyof Measures | 'capacity' | 'load'; dataset?: undefined }
  /** Of a few at given times, to be worked out by hand: how long one took, which batch it was in, and when that began and ended. */
  | { of: 'served'; times: number[]; rules: Rules; request: number; what: 'late' | 'batch' | 'start' | 'end'; dataset?: undefined };
const DEPLOY: Record<DeployQuery['of'], 'number'> = { serving: 'number', served: 'number' };
export const isDeployQuery = (q: { of: string }): q is DeployQuery => Object.hasOwn(DEPLOY, q.of);
export const deployShapeOf = (q: DeployQuery) => DEPLOY[q.of];
/** A query's value; throws when it names something that is not there. */
export function deployQueryValue(q: DeployQuery): MlValue {
  const number = (value: number | undefined): MlValue => { if (value === undefined || !Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  if (q.of === 'serving') {
    const problems = ruleProblems(q.rules), at = arrivals(q.every, q.count, q.seed); if (problems.length) throw new Error(problems.join('; '));
    if (q.what === 'capacity') return number(capacity(q.rules)); if (q.what === 'load') return number(load(q.every, q.rules));
    const { measures, late } = outcome(at, q.every, q.rules); if (late) throw new Error('the line only grows: its numbers are no answer');
    return number(measures[q.what]);
  }
  const { batches, late } = serve(q.times, q.rules), i = q.request - 1, batch = batches.findIndex(b => i >= b.first && i < b.first + b.size); if (batch < 0 || !Number.isInteger(i)) throw new Error(`the request is 1…${q.times.length}`);
  return number({ late: late[i], batch: batch + 1, start: batches[batch].start, end: batches[batch].end }[q.what]);
}

// ---- validation ---------------------------------------------------------------------------------------------------
export function servingProblems(x: ServingExplorer): string[] {
  const list = (values: number[], ok: (v: number) => boolean, what: string) => !values.length || new Set(values).size !== values.length || !values.every(ok) ? [`needs distinct ${what}`] : [];
  return [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], ...x.views.length !== 1 || x.views[0] !== 'queue' ? ['has the one view queue'] : [],
    ...!x.costs.length || new Set(x.costs.map(c => c.label)).size !== x.costs.length || x.costs.some(c => !c.label.trim()) ? ['needs costs with names of their own'] : [], ...new Set(x.costs.flatMap(c => ruleProblems({ ...c, most: 1, wait: 0 }))),
    ...list(x.everies, v => v > 0 && Number.isFinite(v), 'times between arrivals'), ...list(x.mosts, v => Number.isInteger(v) && v >= 1 && v <= 64, 'sizes of 1…64'), ...list(x.waits, v => v >= 0 && Number.isFinite(v), 'times to wait'),
    ...Number.isInteger(x.count) && x.count >= 20 && x.count <= MAX_REQUESTS ? [] : [`20…${MAX_REQUESTS} requests`], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295'], ...x.unit === undefined || /^\p{Script=Han}$/u.test(x.unit) ? [] : ['a unit is one character']];
}
