import { MAX_CLUSTER_FEATURES, MIN_CLUSTER_FEATURES, spaceOf, squared, TIE, type Space } from './cluster';
import { type MlDataset, MAX_ROWS, rowsOf } from './data';

/*
 * ME5, second part (ENG-ML7b, docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md): agglomerative clustering with four
 * linkages, merge by merge, cut at k clusters; DBSCAN's core, border and noise points; each point's k-distance. With no
 * near tie it is scikit-learn's AgglomerativeClustering (the same merge heights and the same clusters at every k) and
 * DBSCAN (the same labels and core points). Only + − × ÷ and Math.sqrt.
 */
export const LINKAGES = ['single', 'complete', 'average', 'ward'] as const;
export type Linkage = typeof LINKAGES[number];
export const LINKAGE_LABEL: Record<Linkage, string> = { single: 'single（最近的兩點）', complete: 'complete（最遠的兩點）', average: 'average（所有點對的平均）', ward: 'ward（組內平方和增加最少）' };
export interface HierarchySpec {
  /** 2–6 number columns, without missing values. */
  features: string[];
  scale: 'none' | 'standard';
  linkage: Linkage;
  /** Where the tree is cut: 1–8 clusters. */
  k: number;
}
export interface DensitySpec {
  features: string[];
  scale: 'none' | 'standard';
  /** The radius of a neighbourhood, in the space distances are measured in (a distance equal to it is inside). */
  eps: number;
  /** How many points, the point itself included, make a neighbourhood dense: 1–20. */
  minSamples: number;
}
export const MAX_CUT = 8, MAX_MIN_SAMPLES = 20;

// ---- agglomerative ------------------------------------------------------------------------------------------------
/** One merge: the two clusters (each named by its least row, from 0) at their distance, and the merged size. */
export interface Merge {
  a: number;
  b: number;
  height: number;
  size: number;
  /** Another pair as near (within TIE): sharing a cluster with this one (the tree depends on rounding) or apart from it (only the cut right after this merge does). */
  tie?: 'shared' | 'apart';
}
export interface Hierarchy { space: Space; linkage: Linkage; merges: Merge[] }

const distance = (a: readonly number[], b: readonly number[]) => Math.sqrt(squared(a, b));

/** Merge to the end by Lance–Williams; a tie goes to the pair whose least rows come first. */
export function agglomerate(space: Space, linkage: Linkage): Hierarchy {
  const n = space.points.length, d = space.points.map(p => space.points.map(q => distance(p, q)));
  const size = new Array<number>(n).fill(1), active = Array.from({ length: n }, (_, i) => i), merges: Merge[] = [];
  while (active.length > 1) {
    let best = Infinity, a = -1, b = -1;
    for (let x = 0; x < active.length; x++) for (let y = x + 1; y < active.length; y++) {
      const v = d[active[x]][active[y]];
      if (v < best) { best = v; a = active[x]; b = active[y]; }
    }
    let tie: Merge['tie'];
    for (let x = 0; x < active.length && tie !== 'shared'; x++) for (let y = x + 1; y < active.length; y++) {
      const i = active[x], j = active[y];
      if ((i === a && j === b) || d[i][j] - best > TIE * (1 + best)) continue;
      tie = i === a || i === b || j === a || j === b ? 'shared' : 'apart';
      if (tie === 'shared') break;
    }
    const sa = size[a], sb = size[b];
    for (const v of active) {
      if (v === a || v === b) continue;
      const da = d[v][a], db = d[v][b], sv = size[v];
      const m = linkage === 'single' ? Math.min(da, db) : linkage === 'complete' ? Math.max(da, db) : linkage === 'average' ? (sa * da + sb * db) / (sa + sb)
        : Math.sqrt(((sv + sa) * da * da + (sv + sb) * db * db - sv * best * best) / (sv + sa + sb));
      d[v][a] = d[a][v] = m;
    }
    size[a] = sa + sb;
    active.splice(active.indexOf(b), 1);
    merges.push({ a, b, height: best, size: sa + sb, ...tie ? { tie } : {} });
  }
  return { space, linkage, merges };
}
export const hierarchyOf = (d: MlDataset, spec: Omit<HierarchySpec, 'k'>, space = spaceOf(d, spec)) => agglomerate(space, spec.linkage);

/** Each row's cluster after the first `done` merges, numbered from 0 by each cluster's least row. */
export function labelsAfter(h: Hierarchy, done: number): number[] {
  const n = h.space.points.length, root = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => root[i] === i ? i : (root[i] = find(root[i]));
  for (const m of h.merges.slice(0, done)) root[find(m.b)] = find(m.a);
  const names = new Map<number, number>();
  return root.map((_, i) => { const r = find(i); if (!names.has(r)) names.set(r, names.size); return names.get(r)!; });
}
/** Cut into k clusters. */
export const cut = (h: Hierarchy, k: number) => labelsAfter(h, h.space.points.length - k);
/** Why cutting into k clusters could come out otherwise elsewhere: a tie that shapes the tree, or one right at the cut. */
export function hierarchyDoubt(h: Hierarchy, k?: number): string | undefined {
  const shared = h.merges.findIndex(m => m.tie === 'shared');
  if (shared >= 0) return `merge ${shared + 1} (height ${h.merges[shared].height}) ties with another pair that shares a cluster: which one merges first is up to rounding`;
  if (k === undefined) return undefined;
  const last = h.merges[h.space.points.length - k - 1];
  if (last?.tie === 'apart') return `the cut into ${k} clusters falls between two merges at the same height ${last.height}: which one is made is up to rounding`;
  return undefined;
}
/** Members of every cluster after `done` merges. */
export function groupsAfter(h: Hierarchy, done: number): number[][] {
  const labels = labelsAfter(h, done), out: number[][] = [];
  labels.forEach((c, i) => (out[c] ??= []).push(i));
  return out;
}
/** Where to draw a merge on the plot: for single the nearest two points, for complete the farthest, else the two centers. */
export function linkSegment(h: Hierarchy, a: readonly number[], b: readonly number[]): [number[], number[]] {
  const p = h.space.points;
  if (h.linkage === 'single' || h.linkage === 'complete') {
    let best: [number[], number[]] = [p[a[0]], p[b[0]]], v = distance(p[a[0]], p[b[0]]);
    for (const i of a) for (const j of b) {
      const w = distance(p[i], p[j]);
      if (h.linkage === 'single' ? w < v : w > v) { v = w; best = [p[i], p[j]]; }
    }
    return best;
  }
  return [centerOf(p, a), centerOf(p, b)];
}
export const centerOf = (p: readonly number[][], rows: readonly number[]) => p[rows[0]].map((_, j) => { let s = 0; for (const i of rows) s += p[i][j]; return s / rows.length; });
/** The leaves from left to right: each merge puts cluster a's leaves before b's. */
export function leafOrder(h: Hierarchy): number[] {
  const n = h.space.points.length, leaves = Array.from({ length: n }, (_, i) => [i]);
  for (const m of h.merges) { leaves[m.a] = [...leaves[m.a], ...leaves[m.b]]; leaves[m.b] = []; }
  return leaves[h.merges.length ? h.merges[h.merges.length - 1].a : 0];
}

// ---- DBSCAN -------------------------------------------------------------------------------------------------------
export type PointKind = 'core' | 'border' | 'noise';
export interface Density {
  space: Space;
  /** Each row's cluster from 0, or −1 for noise. */
  labels: number[];
  kinds: PointKind[];
  /** Each row's neighbours within eps (itself included), in row order. */
  neighbours: number[][];
  clusters: number;
}
/** As scikit-learn's dbscan_inner: from the first core point without a cluster, every point reachable through core points. */
export function dbscan(space: Space, eps: number, minSamples: number): Density {
  const p = space.points, n = p.length;
  const neighbours = p.map(x => p.flatMap((y, j) => distance(x, y) <= eps ? [j] : []));
  const core = neighbours.map(nb => nb.length >= minSamples), labels = new Array<number>(n).fill(-1);
  let clusters = 0;
  for (let i = 0; i < n; i++) {
    if (labels[i] !== -1 || !core[i]) continue;
    const stack = [i];
    while (stack.length) {
      const j = stack.pop()!;
      if (labels[j] !== -1) continue;
      labels[j] = clusters;
      if (core[j]) for (const v of neighbours[j]) if (labels[v] === -1) stack.push(v);
    }
    clusters++;
  }
  const kinds = labels.map((l, i): PointKind => core[i] ? 'core' : l >= 0 ? 'border' : 'noise');
  return { space, labels, kinds, neighbours, clusters };
}
export const densityOf = (d: MlDataset, spec: DensitySpec, space = spaceOf(d, spec)) => dbscan(space, spec.eps, spec.minSamples);
/** A pair of points whose distance is within TIE of eps: whether they are neighbours is up to rounding. */
export function densityDoubt(space: Space, eps: number): string | undefined {
  const p = space.points;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const v = distance(p[i], p[j]);
    if (Math.abs(v - eps) <= TIE * (1 + eps)) return `rows ${i + 1} and ${j + 1} are ${v} apart, as far as eps ${eps}: whether they are neighbours is up to rounding`;
  }
  return undefined;
}
/** Each point's distance to its minSamples-th nearest point, itself counted first (NearestNeighbors' k-distance). */
export function kDistances(space: Space, minSamples: number): number[] {
  const p = space.points;
  return p.map(x => p.map(y => distance(x, y)).sort((a, b) => a - b)[Math.min(minSamples, p.length) - 1]);
}
export const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---- problems -----------------------------------------------------------------------------------------------------
function spaceProblems(d: MlDataset, spec: { features: string[]; scale: string }): string[] {
  const out: string[] = [], n = rowsOf(d).length;
  if (spec.features.length < MIN_CLUSTER_FEATURES || spec.features.length > MAX_CLUSTER_FEATURES) out.push(`clusters ${MIN_CLUSTER_FEATURES}–${MAX_CLUSTER_FEATURES} features, not ${spec.features.length}`);
  if (new Set(spec.features).size !== spec.features.length) out.push('names a feature twice');
  for (const f of spec.features) {
    const j = d.columns.findIndex(c => c.id === f);
    if (j < 0) { out.push(`has no column ${f}`); continue; }
    if (d.columns[j].type !== 'number') { out.push(`${f} is not a number column`); continue; }
    if (rowsOf(d).some(r => r[j] === null)) out.push(`${f} has missing values: clustering needs every row`);
  }
  if (n > MAX_ROWS) out.push(`at most ${MAX_ROWS} rows`);
  if (n < 2) out.push('needs at least 2 rows');
  if (spec.scale !== 'none' && spec.scale !== 'standard') out.push(`no scale ${spec.scale}`);
  if (out.length === 0 && spec.scale === 'standard') spaceOf(d, spec as Pick<DensitySpec, 'features' | 'scale'>).scale.forEach((v, j) => { if (!(v > 0)) out.push(`${spec.features[j]} has one value: it cannot be standardized`); });
  return out;
}
export function hierarchyProblems(d: MlDataset, spec: HierarchySpec): string[] {
  const out = spaceProblems(d, spec), n = rowsOf(d).length;
  if (!LINKAGES.includes(spec.linkage)) out.push(`no linkage ${String(spec.linkage)}`);
  if (!Number.isInteger(spec.k) || spec.k < 1 || spec.k > MAX_CUT) out.push(`k is 1–${MAX_CUT}, not ${spec.k}`);
  else if (spec.k > n) out.push(`k ${spec.k} is more than the ${n} rows`);
  return out;
}
export function densityProblems(d: MlDataset, spec: DensitySpec): string[] {
  const out = spaceProblems(d, spec);
  if (!(typeof spec.eps === 'number' && Number.isFinite(spec.eps) && spec.eps > 0)) out.push(`eps is a positive number, not ${spec.eps}`);
  if (!Number.isInteger(spec.minSamples) || spec.minSamples < 1 || spec.minSamples > MAX_MIN_SAMPLES) out.push(`minSamples is 1–${MAX_MIN_SAMPLES}, not ${spec.minSamples}`);
  return out;
}
