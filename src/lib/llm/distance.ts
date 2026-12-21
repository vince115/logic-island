/*
 * ENG-GEN-GE12 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), GEN17: how far apart two sets of numbers are when each is described by its mean and its spread only.
 * With one number for each picture (a feature value), the Fréchet distance between two normal distributions has a short form: the squared difference of the
 * means plus the squared difference of the standard deviations (the trace term of Jayasumana et al. 2024, eq. 2, with one dimension: σ² + τ² − 2στ = (σ − τ)²).
 * Only + − × ÷ and √, so every machine gives the same numbers. The values are the course's own (示意資料); a real FID takes 2048 numbers for each picture.
 */
/** Each value is a score from `LOW` to `HIGH`, counted in bins of `BIN`. */
export const LOW = 0, HIGH = 100, BIN = 10;
export const BINS = (HIGH - LOW) / BIN;
export type Side = 'real' | 'made';
export const SIDES: readonly Side[] = ['real', 'made'];
/** One comparison: a feature value for each picture, of the pictures people took and of the pictures a model made. Both lists are as long as the pool. */
export interface DistanceCase { id: string; label: string; note: string; real: number[]; made: number[] }
export interface DistanceExplorer {
  view: 'distance'; id: string; title: string; description: string; /** What the one number of a picture stands for. */ feature: string;
  cases: DistanceCase[]; /** How many pictures one batch holds; each divides the pool and the last is the whole pool. */ sizes: number[]; /** The one shown first. */ size: number;
}
export const mean = (xs: readonly number[]) => xs.reduce((t, x) => t + x, 0) / xs.length;
/** The spread of the numbers themselves (divided by n, not n − 1), so the formula above holds. */
export const spread = (xs: readonly number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((t, x) => t + (x - m) * (x - m), 0) / xs.length); };
export const distance = (a: readonly number[], b: readonly number[]) => { const dm = mean(a) - mean(b), ds = spread(a) - spread(b); return dm * dm + ds * ds; };
/** How many numbers fall in each bin (the top end belongs to the last one). */
export const binsOf = (xs: readonly number[]): number[] => { const out = Array<number>(BINS).fill(0); for (const x of xs) out[Math.min(BINS - 1, Math.floor((x - LOW) / BIN))]++; return out; };
export interface Batch { real: number[]; made: number[]; distance: number }
/** The pool cut into batches of `size`, the real ones and the made ones from the same places; the distance of each pair. */
export function batchesOf(c: Pick<DistanceCase, 'real' | 'made'>, size: number): Batch[] {
  if (!Number.isInteger(size) || size < 1 || c.real.length % size) throw new Error(`${size} pictures do not divide ${c.real.length}`);
  return Array.from({ length: c.real.length / size }, (_, j) => { const real = c.real.slice(j * size, (j + 1) * size), made = c.made.slice(j * size, (j + 1) * size); return { real, made, distance: distance(real, made) }; });
}
export const caseOf = (x: DistanceExplorer, id: string): DistanceCase => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no comparison ${id}`); return c; };
/** The distance of the whole pool: what the batches of the greatest size come to. */
export const wholeDistance = (c: DistanceCase) => distance(c.real, c.made);
export const MIN_POOL = 8, MAX_POOL = 48;
/** Different pictures, the same two numbers: the bins differ and the distance is exactly 0. */
export const sameNumbers = (c: DistanceCase) => wholeDistance(c) === 0 && binsOf(c.real).some((n, i) => n !== binsOf(c.made)[i]);
export function distanceProblems(x: DistanceExplorer): string[] {
  const problems: string[] = [], ids = new Set(x.cases.map(c => c.id)), pool = x.cases[0]?.real.length ?? 0;
  if (!x.title.trim() || !x.description.trim() || !x.feature.trim()) problems.push('a text is empty');
  if (x.cases.length < 3 || x.cases.length > 5 || ids.size !== x.cases.length) problems.push('there are three to five comparisons, each with its own id');
  if (pool < MIN_POOL || pool > MAX_POOL) problems.push(`each list holds ${MIN_POOL} to ${MAX_POOL} numbers`);
  for (const c of x.cases) {
    if (!c.label.trim() || !c.note.trim()) problems.push(`comparison ${c.id} has an empty text`);
    if (c.real.length !== pool || c.made.length !== pool) problems.push(`comparison ${c.id}: both lists are as long as the first one (${pool})`);
    if ([...c.real, ...c.made].some(v => !Number.isFinite(v) || v < LOW || v > HIGH)) problems.push(`comparison ${c.id}: every number is from ${LOW} to ${HIGH}`);
    else if (c.real.length === c.made.length && !(spread(c.real) > 0)) problems.push(`comparison ${c.id}: the real numbers are all the same, so there is nothing to compare with`);
  }
  const s = x.sizes;
  if (s.length < 3 || s.some((v, i) => !Number.isInteger(v) || v < 2 || (pool > 0 && pool % v) || (i > 0 && v <= s[i - 1])) || s[s.length - 1] !== pool) problems.push('the batch sizes go up from 2 or more, each divides the pool, and the last is the whole pool');
  if (!s.includes(x.size)) problems.push('the size shown first is one of the sizes');
  if (problems.length) return problems;
  if (!x.cases.some(sameNumbers)) problems.push('at least one comparison has a different shape and a distance of exactly 0');
  if (!x.cases.some(c => { const d = batchesOf(c, s[0]).map(b => b.distance); return Math.max(...d) > Math.min(...d); })) problems.push('the smallest batches give different distances for at least one comparison');
  if (!x.cases.some(c => wholeDistance(c) > 0 && !sameNumbers(c))) problems.push('at least one comparison has a distance above 0');
  return problems;
}
