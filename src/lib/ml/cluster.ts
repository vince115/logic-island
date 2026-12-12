import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { columnIndex, type MlDataset, MAX_ROWS, rowsOf } from './data';

/*
 * ME5, first part (ENG-ML7a, docs/curriculum/ML7A_CLUSTERING_EXPLORER.md): k-means by Lloyd's algorithm, step by step,
 * from rows the lesson names or from a seeded k-means++; inertia, silhouettes and the elbow. With the lesson's rows as
 * the start it is scikit-learn's KMeans(init=those rows, n_init=1, algorithm='lloyd', tol=0): the same labels, centers,
 * inertia and n_iter_. Only + − × ÷ and Math.sqrt, so every engine gives the same bits.
 */
export type ClusterInit = { rows: number[] } | { plus: number };
export interface ClusterSpec {
  /** 2–6 number columns, without missing values. */
  features: string[];
  scale: 'none' | 'standard';
  k: number;
  init: ClusterInit;
  /** k-means++ only: run this many times (1–10) and keep the least inertia. */
  restarts?: number;
}
export const MIN_CLUSTER_FEATURES = 2, MAX_CLUSTER_FEATURES = 6, MAX_K = 8, MAX_RESTARTS = 10, MAX_CLUSTER_ROUNDS = 100;
/** The k of the elbow, and the seeds a learner may pick. */
export const ELBOW_KS = [1, 2, 3, 4, 5, 6, 7, 8], PLUS_SEEDS = [1, 2, 3, 4, 5];
/** Two distances this close are a tie: which one wins is up to rounding. */
export const TIE = 1e-9;
export const clusterName = (c: number) => `群 ${c + 1}`;

/** The points (rows × features) in the space distances are measured in, and how to get back to the columns' units. */
export interface Space { points: number[][]; mean: number[]; scale: number[] }

export function spaceOf(d: MlDataset, spec: Pick<ClusterSpec, 'features' | 'scale'>): Space {
  const at = spec.features.map(f => columnIndex(d, f)), rows = rowsOf(d);
  const raw = rows.map(r => at.map(j => r[j] as number));
  const p = at.length, n = raw.length, mean = new Array<number>(p).fill(0), scale = new Array<number>(p).fill(1);
  if (spec.scale === 'standard') {
    for (let j = 0; j < p; j++) {
      let s = 0; for (const x of raw) s += x[j]; mean[j] = s / n;
      let v = 0; for (const x of raw) { const e = x[j] - mean[j]; v += e * e; } scale[j] = Math.sqrt(v / n);
    }
  }
  return { points: raw.map(x => x.map((v, j) => (v - mean[j]) / scale[j])), mean, scale };
}
export const toUnits = (s: Space, c: readonly number[]) => c.map((v, j) => v * s.scale[j] + s.mean[j]);

export const squared = (a: readonly number[], b: readonly number[]) => { let s = 0; for (let j = 0; j < a.length; j++) { const e = a[j] - b[j]; s += e * e; } return s; };

/** One round: every point to its nearest center, then every center to the mean of its points. */
export interface Round {
  assign: number[];
  /** The centers after the update. */
  centers: number[][];
  /** The inertia right after assigning (to the old centers) and after the update. */
  assigned: number; updated: number;
  /** Clusters without a point: their center stays. */
  empty: number[];
  /** Points as near to two centers (within TIE): which one they join is up to rounding. */
  tied: number[];
}
export interface Run { start: number[][]; rounds: Round[]; settled: boolean }

function assignTo(points: readonly number[][], centers: readonly number[][]) {
  const assign: number[] = [], tied: number[] = [];
  let inertia = 0;
  points.forEach((x, i) => {
    let best = 0, near = squared(x, centers[0]), second = Infinity;
    for (let c = 1; c < centers.length; c++) {
      const e = squared(x, centers[c]);
      if (e < near) { second = near; near = e; best = c; } else if (e < second) second = e;
    }
    if (second - near <= TIE * (1 + near)) tied.push(i);
    assign.push(best); inertia += near;
  });
  return { assign, inertia, tied };
}
function meansOf(points: readonly number[][], assign: readonly number[], old: readonly number[][]) {
  const k = old.length, p = old[0].length, sums = Array.from({ length: k }, () => new Array<number>(p).fill(0)), n = new Array<number>(k).fill(0);
  points.forEach((x, i) => { n[assign[i]]++; for (let j = 0; j < p; j++) sums[assign[i]][j] += x[j]; });
  const empty: number[] = [];
  const centers = sums.map((s, c) => { if (n[c] === 0) { empty.push(c); return [...old[c]]; } return s.map(v => v / n[c]); });
  return { centers, empty };
}
export const inertiaOf = (points: readonly number[][], assign: readonly number[], centers: readonly number[][]) => {
  let s = 0; points.forEach((x, i) => { s += squared(x, centers[assign[i]]); }); return s;
};

/** Lloyd's algorithm until a round assigns every point as the one before (scikit-learn's tol=0), at most 100 rounds. */
export function lloyd(points: readonly number[][], start: readonly number[][]): Run {
  const rounds: Round[] = [];
  let centers = start.map(c => [...c]), before: number[] | undefined;
  for (let r = 0; r < MAX_CLUSTER_ROUNDS; r++) {
    const a = assignTo(points, centers), m = meansOf(points, a.assign, centers);
    rounds.push({ assign: a.assign, centers: m.centers, assigned: a.inertia, updated: inertiaOf(points, a.assign, m.centers), empty: m.empty, tied: a.tied });
    if (before && before.every((c, i) => c === a.assign[i])) return { start: start.map(c => [...c]), rounds, settled: true };
    before = a.assign; centers = m.centers;
  }
  return { start: start.map(c => [...c]), rounds, settled: false };
}

/** k-means++: the first center a row drawn evenly, each next one a row drawn by its squared distance to the nearest center. */
export function plusStart(points: readonly number[][], k: number, seed: number): number[][] {
  const u = mulberry32(seed), n = points.length, chosen = [Math.min(n - 1, Math.floor(u() * n))];
  const near = points.map(x => squared(x, points[chosen[0]]));
  while (chosen.length < k) {
    let total = 0; for (const e of near) total += e;
    let at = Math.min(n - 1, Math.floor(u() * n));
    if (total > 0) {
      const r = u() * total; let s = 0; at = n - 1;
      for (let i = 0; i < n; i++) { s += near[i]; if (s > r) { at = i; break; } }
    }
    chosen.push(at);
    points.forEach((x, i) => { const e = squared(x, points[at]); if (e < near[i]) near[i] = e; });
  }
  return chosen.map(i => [...points[i]]);
}
/** The seed of a k-means++ start: the lesson's seed, and which of the restarts. */
export const plusSeed = (seed: number, restart: number) => seed * 100 + restart;

/** `runs`: every restart; `run` is the one kept. */
export interface Clustering { space: Space; run: Run; runs: Run[]; k: number; restart: number }
/** The k-means of a spec (with k replaced when asked): every restart, the least final inertia (the first of equals). */
export function kMeans(d: MlDataset, spec: ClusterSpec, k = spec.k, space = spaceOf(d, spec)): Clustering {
  if ('rows' in spec.init) {
    const run = lloyd(space.points, spec.init.rows.slice(0, k).map(r => [...space.points[r - 1]]));
    return { space, run, runs: [run], k, restart: 0 };
  }
  const runs: Run[] = [];
  let restart = 0;
  for (let t = 0; t < (spec.restarts ?? 1); t++) {
    runs.push(lloyd(space.points, plusStart(space.points, k, plusSeed(spec.init.plus, t))));
    if (finalOf(runs[t]).updated < finalOf(runs[restart]).updated) restart = t;
  }
  return { space, run: runs[restart], runs, k, restart };
}
export const finalOf = (run: Run) => run.rounds[run.rounds.length - 1];

/** Each point's silhouette: (b − a) ÷ max(a, b); 0 for a point alone in its cluster, as scikit-learn has it. */
export function silhouettes(points: readonly number[][], assign: readonly number[], k: number): number[] {
  const n = points.length, size = new Array<number>(k).fill(0);
  for (const c of assign) size[c]++;
  return points.map((x, i) => {
    const own = assign[i];
    if (size[own] === 1) return 0;
    const sums = new Array<number>(k).fill(0);
    for (let j = 0; j < n; j++) if (j !== i) sums[assign[j]] += Math.sqrt(squared(x, points[j]));
    const a = sums[own] / (size[own] - 1);
    let b = Infinity;
    for (let c = 0; c < k; c++) if (c !== own && size[c] > 0) b = Math.min(b, sums[c] / size[c]);
    return b === Infinity ? 0 : (b - a) / Math.max(a, b);
  });
}
export const meanOf = (xs: readonly number[]) => { let s = 0; for (const x of xs) s += x; return s / xs.length; };

export interface ElbowPoint { k: number; inertia: number; silhouette?: number }
/** The k-means++ of the elbow: the spec's seed and restarts, or (rows given) seed 1 with ten restarts. */
export const elbowSpec = (spec: ClusterSpec): ClusterSpec => 'plus' in spec.init ? spec : { ...spec, init: { plus: 1 }, restarts: MAX_RESTARTS };
/** The elbow: each k with elbowSpec. */
export function elbow(d: MlDataset, spec: ClusterSpec, space = spaceOf(d, spec)): ElbowPoint[] {
  const plus = elbowSpec(spec);
  return ELBOW_KS.filter(k => k <= space.points.length).map(k => {
    const c = kMeans(d, plus, k, space), last = finalOf(c.run);
    return { k, inertia: last.updated, ...k >= 2 && k < space.points.length ? { silhouette: meanOf(silhouettes(space.points, last.assign, k)) } : {} };
  });
}

/**
 * Why the answer of a clustering could differ elsewhere: in the run kept, a tie or an empty cluster in some round, or no
 * end; or another restart that ends with nearly the same inertia but other clusters. (A restart that ends with the same
 * clusters under other numbers has the same inertia to the bit, so the first one is kept, wherever it runs.)
 */
export function clusteringDoubt(c: Clustering): string | undefined {
  const run = c.run, which = c.runs.length > 1 ? `restart ${c.restart + 1}: ` : '';
  if (!run.settled) return `${which}k-means does not settle within ${MAX_CLUSTER_ROUNDS} rounds`;
  const r = run.rounds.findIndex(x => x.tied.length > 0);
  if (r >= 0) return `${which}in round ${r + 1}, row ${run.rounds[r].tied[0] + 1} is as near to two centers: which it joins is up to rounding`;
  const e = run.rounds.findIndex(x => x.empty.length > 0);
  if (e >= 0) return `${which}in round ${e + 1}, ${clusterName(run.rounds[e].empty[0])} has no point (scikit-learn would move its center)`;
  const best = finalOf(run), rival = c.runs.findIndex((other, t) => t !== c.restart && Math.abs(finalOf(other).updated - best.updated) <= TIE * best.updated
    && !samePartition(finalOf(other).assign, best.assign));
  if (rival >= 0) return `restarts ${c.restart + 1} and ${rival + 1} end with nearly the same inertia but different clusters`;
  return undefined;
}

/** Whether two labelings split the rows the same way, whatever the numbers. */
export function samePartition(a: readonly number[], b: readonly number[]): boolean {
  const ab = new Map<number, number>(), ba = new Map<number, number>();
  return a.every((x, i) => (ab.get(x) ?? (ab.set(x, b[i]), b[i])) === b[i] && (ba.get(b[i]) ?? (ba.set(b[i], x), x)) === x);
}

export function clusterProblems(d: MlDataset, spec: ClusterSpec): string[] {
  const out: string[] = [], n = rowsOf(d).length;
  if (spec.features.length < MIN_CLUSTER_FEATURES || spec.features.length > MAX_CLUSTER_FEATURES) out.push(`clusters ${MIN_CLUSTER_FEATURES}–${MAX_CLUSTER_FEATURES} features, not ${spec.features.length}`);
  if (new Set(spec.features).size !== spec.features.length) out.push('names a feature twice');
  for (const f of spec.features) {
    const j = d.columns.findIndex(c => c.id === f);
    if (j < 0) { out.push(`has no column ${f}`); continue; }
    if (d.columns[j].type !== 'number') { out.push(`${f} is not a number column`); continue; }
    if (rowsOf(d).some(r => r[j] === null)) out.push(`${f} has missing values: k-means needs every row`);
  }
  if (n > MAX_ROWS) out.push(`at most ${MAX_ROWS} rows`);
  if (!Number.isInteger(spec.k) || spec.k < 1 || spec.k > MAX_K) out.push(`k is 1–${MAX_K}, not ${spec.k}`);
  else if (spec.k > n) out.push(`k ${spec.k} is more than the ${n} rows`);
  if (spec.scale !== 'none' && spec.scale !== 'standard') out.push(`no scale ${String(spec.scale)}`);
  if ('rows' in spec.init) {
    const rows = spec.init.rows;
    if (rows.length < spec.k) out.push(`starts from ${rows.length} rows, fewer than k ${spec.k}`);
    if (rows.some(r => !Number.isInteger(r) || r < 1 || r > n)) out.push(`a start row is not among the rows 1–${n}`);
    if (new Set(rows).size !== rows.length) out.push('starts from a row twice');
    if (spec.restarts !== undefined) out.push('restarts are for k-means++ only');
  } else {
    if (!isSeed(spec.init.plus)) out.push(`k-means++ seed ${spec.init.plus} is not a seed`);
    if (spec.restarts !== undefined && (!Number.isInteger(spec.restarts) || spec.restarts < 1 || spec.restarts > MAX_RESTARTS)) out.push(`restarts are 1–${MAX_RESTARTS}`);
  }
  if (out.length === 0 && spec.scale === 'standard') {
    const s = spaceOf(d, spec);
    s.scale.forEach((v, j) => { if (!(v > 0)) out.push(`${spec.features[j]} has one value: it cannot be standardized`); });
  }
  if (out.length === 0 && 'rows' in spec.init) {
    const s = spaceOf(d, spec), starts = spec.init.rows.slice(0, spec.k).map(r => s.points[r - 1]);
    if (starts.some((a, i) => starts.some((b, j) => j < i && squared(a, b) === 0))) out.push('two start rows are the same point');
  }
  return out;
}
