import { columnIndex, columnOf, MAX_ROWS, rowsOf, type MlDataset } from './data';
import { spaceOf, type Space } from './cluster';

/*
 * ME5, third part (ENG-ML7c, docs/curriculum/ML7C_PCA_EXPLORER.md): principal component analysis of 2–8 number columns.
 * The covariance matrix (divided by n − 1, as scikit-learn reports explained_variance_) is diagonalized by cyclic Jacobi
 * rotations: every component at once, only + − × ÷ and Math.sqrt, so every engine gives the same bits. Each component's
 * sign makes its largest loading positive, as scikit-learn's svd_flip does. `pcaDoubt` says when a component is not
 * settled by the data: two variances (almost) equal, or the two largest loadings as large with opposite signs.
 */
export interface PcaSpec {
  /** 2–8 number columns, without missing values. */
  features: string[];
  /** 'none' only centers the columns; 'standard' also divides by the population standard deviation (StandardScaler). */
  scale: 'none' | 'standard';
}
export const MIN_PCA_FEATURES = 2, MAX_PCA_FEATURES = 8;
/** Two variances closer than this share of the total: the axes may turn within their plane. */
export const GAP = 1e-6;
/** Two loadings this close in size are a tie. */
const SIGN_TIE = 1e-9;
const MAX_SWEEPS = 60;
export const componentName = (c: number) => `PC${c + 1}`;

export interface Pca {
  space: Space;
  /** The mean of the space's points: 0 after standardizing, the columns' means otherwise. */
  center: number[];
  /** Each component's variance (n − 1), largest first. */
  variances: number[];
  /** Each component's share of the total variance. */
  ratios: number[];
  /** The components: unit vectors of loadings, one per feature. */
  axes: number[][];
  /** Every row's coordinates on the components. */
  scores: number[][];
  total: number;
}

const dot = (a: readonly number[], b: readonly number[]) => { let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * b[j]; return s; };
const meanOfPoints = (points: readonly number[][]) => points[0].map((_, j) => { let s = 0; for (const x of points) s += x[j]; return s / points.length; });

/** The covariance matrix of centered points (n − 1). */
export function covariance(centered: readonly number[][]): number[][] {
  const p = centered[0].length, n = centered.length, c = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let a = 0; a < p; a++) for (let b = a; b < p; b++) {
    let s = 0; for (const x of centered) s += x[a] * x[b];
    c[a][b] = c[b][a] = s / (n - 1);
  }
  return c;
}

/** A symmetric matrix's eigenvalues, largest first (the earlier column first on a tie), and their unit eigenvectors. */
export function eigen(matrix: readonly (readonly number[])[]): { values: number[]; vectors: number[][] } {
  const p = matrix.length, a = matrix.map(r => [...r]), v: number[][] = a.map((_, i) => a.map((_, j) => i === j ? 1 : 0));
  let size = 0; for (const r of a) for (const x of r) size += x * x;
  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let off = 0; for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) off += a[i][j] * a[i][j];
    if (off <= 1e-32 * size) break;
    for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) {
      if (a[i][j] === 0) continue;
      const theta = (a[j][j] - a[i][i]) / (2 * a[i][j]), t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < p; k++) { const x = a[k][i], y = a[k][j]; a[k][i] = c * x - s * y; a[k][j] = s * x + c * y; }
      for (let k = 0; k < p; k++) { const x = a[i][k], y = a[j][k]; a[i][k] = c * x - s * y; a[j][k] = s * x + c * y; }
      for (let k = 0; k < p; k++) { const x = v[k][i], y = v[k][j]; v[k][i] = c * x - s * y; v[k][j] = s * x + c * y; }
    }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i] || i - j);
  return { values: order.map(i => a[i][i]), vectors: order.map(i => v.map(r => r[i])) };
}

const largest = (axis: readonly number[]) => { let big = 0; for (let j = 1; j < axis.length; j++) if (Math.abs(axis[j]) > Math.abs(axis[big])) big = j; return big; };

export function pcaOf(space: Space): Pca {
  const center = meanOfPoints(space.points), centered = space.points.map(x => x.map((v, j) => v - center[j]));
  const { values, vectors } = eigen(covariance(centered)), variances = values.map(v => Math.max(0, v));
  const axes = vectors.map(x => x[largest(x)] < 0 ? x.map(v => v === 0 ? 0 : -v) : x);
  let total = 0; for (const v of variances) total += v;
  return { space, center, variances, ratios: variances.map(v => total > 0 ? v / total : 0), axes, scores: centered.map(x => axes.map(a => dot(x, a))), total };
}
export const pca = (d: MlDataset, spec: PcaSpec): Pca => pcaOf(spaceOf(d, spec));

/** The share of the variance the first k components keep. */
export function kept(r: Pca, k: number): number { let s = 0; for (let c = 0; c < k; c++) s += r.ratios[c]; return Math.min(1, s); }
/** The fewest components that keep at least `share` of the variance (scikit-learn's PCA(n_components=share)). */
export function componentsFor(r: Pca, share: number): number { for (let k = 1; k < r.ratios.length; k++) if (kept(r, k) >= share) return k; return r.ratios.length; }

/** Every row rebuilt from its first k scores: back in the space, or in the columns' units. */
export function rebuilt(r: Pca, k: number): number[][] {
  return r.scores.map(s => r.center.map((m, j) => { let x = m; for (let c = 0; c < k; c++) x += s[c] * r.axes[c][j]; return x; }));
}
export const rebuiltUnits = (r: Pca, k: number) => rebuilt(r, k).map(x => x.map((v, j) => v * r.space.scale[j] + r.space.mean[j]));
/** The mean squared distance from each point to its rebuilt point (in the space). */
export function rebuildError(r: Pca, k: number): number {
  let s = 0;
  rebuilt(r, k).forEach((x, i) => x.forEach((v, j) => { const e = v - r.space.points[i][j]; s += e * e; }));
  return s / r.scores.length;
}

// ---- A direction turned by hand (two features) ----------------------------------------------------------------------
/** cos 5° and sin 5°, so that no trigonometric function is needed: a direction is turned from the one 5° before it. */
const COS5 = 0.9961946980917455, SIN5 = 0.08715574274765817;
export const STEP_DEGREES = 5;
/** The unit vector at `degrees` (a multiple of 5). Computed when asked: a table made on load would keep this module, and what it imports, in every page that loads the schema (tests/ml-lazy.test.ts). */
export function directionAt(degrees: number): [number, number] {
  let x = 1, y = 0;
  for (let i = 0; i < degrees / STEP_DEGREES; i++) {
    const a = x * COS5 - y * SIN5, b = x * SIN5 + y * COS5, n = Math.sqrt(a * a + b * b);
    x = a / n; y = b / n;
  }
  return [x, y];
}
/** The variance (n − 1) of the points projected on the direction at `degrees` (a multiple of 5, 0 ≤ degrees < 180). */
export function varianceAlong(r: Pca, degrees: number): number {
  const u = directionAt(degrees);
  let s = 0; for (const x of r.space.points) { const e = (x[0] - r.center[0]) * u[0] + (x[1] - r.center[1]) * u[1]; s += e * e; }
  return s / (r.space.points.length - 1);
}

// ---- What the data does not settle ----------------------------------------------------------------------------------
/** Why component c (from 0) is not settled: its variance is (almost) another's, or its sign is. */
export function pcaDoubt(r: Pca, c: number): string | undefined {
  for (const o of [c - 1, c + 1]) if (o >= 0 && o < r.variances.length && Math.abs(r.variances[c] - r.variances[o]) <= GAP * r.total)
    return `${componentName(Math.min(c, o))} and ${componentName(Math.max(c, o))} have the same variance: their axes are not settled`;
  const axis = r.axes[c], big = largest(axis);
  if (axis.some((v, j) => j !== big && v * axis[big] < 0 && Math.abs(axis[big]) - Math.abs(v) <= SIGN_TIE))
    return `${componentName(c)}'s two largest loadings are as large with opposite signs: its sign is up to rounding`;
  return undefined;
}
/** Why "at least `share`" is up to rounding: some k keeps exactly that share. */
export function shareDoubt(r: Pca, share: number): string | undefined {
  for (let k = 1; k < r.ratios.length; k++) if (Math.abs(kept(r, k) - share) <= SIGN_TIE) return `${k} components keep exactly ${share}: whether that is enough is up to rounding`;
  return undefined;
}

/** Why the spec does not fit the dataset. */
export function pcaProblems(d: MlDataset, spec: PcaSpec): string[] {
  const p = spec.features.length, problems: string[] = [];
  if (p < MIN_PCA_FEATURES || p > MAX_PCA_FEATURES) problems.push(`takes ${MIN_PCA_FEATURES}–${MAX_PCA_FEATURES} features, not ${p}`);
  if (new Set(spec.features).size !== p) problems.push('names a feature twice');
  if (!['none', 'standard'].includes(spec.scale)) problems.push(`no scale ${spec.scale}`);
  const missing = spec.features.filter(f => !d.columns.some(c => c.id === f));
  for (const f of missing) problems.push(`no column ${f}`);
  if (problems.length) return problems;
  const rows = rowsOf(d);
  if (rows.length < 3 || rows.length > MAX_ROWS) problems.push(`needs 3–${MAX_ROWS} rows, not ${rows.length}`);
  for (const f of spec.features) {
    const j = columnIndex(d, f);
    if (columnOf(d, f).type !== 'number') problems.push(`${f} is not a number column`);
    else if (rows.some(r => typeof r[j] !== 'number' || !Number.isFinite(r[j]))) problems.push(`${f} has missing values`);
    else if (rows.every(r => r[j] === rows[0][j])) problems.push(`${f} has one value: it has no variance`);
  }
  return problems;
}
