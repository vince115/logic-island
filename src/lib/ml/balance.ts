import { isSeed, mulberry32 } from '@/lib/llm/prng';

/*
 * ENG-ML8c (ME6, docs/curriculum/ML8C_IMBALANCE.md): making two unequal classes count the same while training. Class
 * weights are scikit-learn's class_weight="balanced"; over- and undersampling and SMOTE are the textbook definitions with
 * our own seeded draws. Everything here sees training rows only, already scaled: the caller decides which rows those are.
 */
export type Balance =
  /** Every mistake weighs n / (classes × its class's rows). Logistic regression only. */
  | { kind: 'weight' }
  /** Rows of the smaller class drawn again, with replacement, until the classes are the same size. */
  | { kind: 'over'; seed: number }
  /** As many rows of the larger class as the smaller has, drawn without replacement; the rest are left out. */
  | { kind: 'under'; seed: number }
  /** New points of the smaller class, each between one of its rows and one of that row's k nearest of the same class. */
  | { kind: 'smote'; k: number; seed: number };
export const BALANCES = ['weight', 'over', 'under', 'smote'] as const;
/** Whether it changes which rows are trained on (weights do not). */
export const resamples = (b: Balance | undefined): b is Exclude<Balance, { kind: 'weight' }> => b !== undefined && b.kind !== 'weight';

/** A row to train on: its index in the table, −1 for a point that is in no table; its scaled features; its class. */
export interface Example { row: number; x: number[]; y: number; /** The table rows a SMOTE point lies between. */ from?: [number, number] }
export const MADE_UP = -1;

const sizes = (list: readonly Example[]) => [0, 1].map(y => list.filter(t => t.y === y).length);
/** The class with fewer rows (the second when they are equal). */
export const smaller = (list: readonly Example[]) => { const [a, b] = sizes(list); return a < b ? 0 : 1; };
/** Each class's weight: n / (2 × its rows). */
export const classWeights = (list: readonly Example[]) => sizes(list).map(n => list.length / (2 * n));

const squared = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, j) => s + (v - b[j]) * (v - b[j]), 0);
/** The others of the list by distance, nearest first; as near, in their order. */
const byDistance = (list: readonly Example[], i: number) => list.map((t, j) => ({ j, d: squared(t.x, list[i].x) })).filter(o => o.j !== i).sort((a, b) => a.d - b.d || a.j - b.j);

/** The rows to train on: the given ones in their order, less those left out, then those added. */
export function rebalance(list: readonly Example[], how: Balance | undefined): Example[] {
  if (!resamples(how)) return [...list];
  const problems = balanceProblems(list, how);
  if (problems.length) throw new Error(problems.join('; '));
  const few = smaller(list), small = list.filter(t => t.y === few), large = list.filter(t => t.y !== few), u = mulberry32(how.seed), pick = (n: number) => Math.floor(u() * n);
  if (how.kind === 'under') {
    const left = [...large], kept = new Set<Example>(small);
    for (let i = 0; i < small.length; i++) kept.add(left.splice(pick(left.length), 1)[0]);
    return list.filter(t => kept.has(t));
  }
  const more = large.length - small.length;
  if (how.kind === 'over') return [...list, ...Array.from({ length: more }, () => ({ ...small[pick(small.length)] }))];
  const near = small.map((_, i) => byDistance(small, i).slice(0, how.k));
  return [...list, ...Array.from({ length: more }, () => {
    const i = pick(small.length), a = small[i], b = small[near[i][pick(how.k)].j], t = u();
    return { row: MADE_UP, x: a.x.map((v, j) => v + t * (b.x[j] - v)), y: few, from: [a.row, b.row] as [number, number] };
  })];
}
/** Everything wrong with balancing these rows this way (empty when it can be done). */
export function balanceProblems(list: readonly Example[], how: Balance): string[] {
  const counts = sizes(list), few = Math.min(...counts);
  if (!BALANCES.includes(how.kind)) return [`there is no way ${how.kind} to balance`];
  if (counts[0] + counts[1] !== list.length) return ['balancing needs two classes'];
  if (!few) return ['balancing needs rows of both classes'];
  if (how.kind === 'weight') return [];
  if (!isSeed(how.seed)) return [`seed ${how.seed} must be an integer 0…4294967295`];
  if (how.kind !== 'smote') return [];
  if (!Number.isInteger(how.k) || how.k < 1 || how.k > 10) return ['SMOTE looks at 1…10 neighbours'];
  return few <= how.k ? [`SMOTE with k = ${how.k} needs more than ${how.k} rows of the smaller class (${few})`] : [];
}
/** Why rounding could decide which neighbours SMOTE uses: the k-th and the next are almost as near. */
export function balanceDoubt(list: readonly Example[], how: Balance | undefined): string | undefined {
  if (how?.kind !== 'smote') return undefined;
  const few = smaller(list), small = list.filter(t => t.y === few);
  for (let i = 0; i < small.length; i++) {
    const o = byDistance(small, i), last = o[how.k - 1], next = o[how.k];
    if (next && next.d !== last.d && next.d - last.d < 1e-9 * Math.max(1, next.d)) return `row ${small[i].row + 1} has two neighbours almost as near as each other`;
  }
  return undefined;
}
