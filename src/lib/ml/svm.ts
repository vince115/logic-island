import { leastSquares } from './linalg';
import { exp } from './strict';

/*
 * ME3, the other half (ENG-ML5a, docs/curriculum/ML5A_SVM_EXPLORER.md): the support vector machine of scikit-learn's SVC,
 * for two classes. The dual problem — least ½ αᵀQα − Σα, with 0 ≤ α ≤ C and Σ α·y = 0, Q[i][j] = y_i y_j K(x_i, x_j) — is
 * solved by a primal–dual interior point method (Mehrotra's predictor–corrector): each round factors one matrix, and the
 * number of rounds hardly depends on C, where SMO's steps grow without bound. Only + − × ÷, Math.sqrt and strict.ts's exp,
 * so every engine gives the same bits.
 */
export type Kernel =
  | { type: 'linear' }
  /** (a·b + 1)^degree: scikit-learn's SVC(kernel='poly', degree=d, gamma=1, coef0=1), not its defaults. */
  | { type: 'poly'; degree: 2 | 3 }
  /** e^(−γ‖a − b‖²). */
  | { type: 'rbf'; gamma: number };
export const KERNELS = ['linear', 'poly', 'rbf'] as const;
export type KernelType = typeof KERNELS[number];
/** The C a kernel may have: a larger C on poly makes the solver's numbers too large to trust. */
export const PENALTY_RANGE: Record<KernelType, { lo: number; hi: number }> = { linear: { lo: 0.01, hi: 100 }, poly: { lo: 0.01, hi: 10 }, rbf: { lo: 0.01, hi: 100 } };
export const GAMMA_RANGE = { lo: 0.1, hi: 10 };
/** The C values the penalties view compares, within each kernel's range. */
export const SVM_PENALTIES = [0.01, 0.1, 1, 10, 100];
export const penaltiesOf = (k: Kernel) => SVM_PENALTIES.filter(c => c <= PENALTY_RANGE[k.type].hi);
/** At most this many training rows: every round's work grows with the cube of their number. */
export const MAX_SVM_ROWS = 80;
const MAX_ROUNDS = 60;

const dot = (a: readonly number[], b: readonly number[]) => { let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * b[j]; return s; };
function power(x: number, n: number) { let r = 1; for (let i = 0; i < n; i++) r *= x; return r; }
export function kernelOf(k: Kernel): (a: readonly number[], b: readonly number[]) => number {
  if (k.type === 'linear') return dot;
  if (k.type === 'poly') return (a, b) => power(dot(a, b) + 1, k.degree);
  const g = k.gamma;
  return (a, b) => { let s = 0; for (let j = 0; j < a.length; j++) { const e = a[j] - b[j]; s += e * e; } return exp(-g * s); };
}

export interface SvmSolution {
  /** One per training row, 0…C. */
  alpha: number[];
  bias: number;
  /** The training rows (by index) with α > 0. */
  support: number[];
  rounds: number;
}

/**
 * α and b for rows X with classes y (−1 or +1); undefined when the method does not settle within 60 rounds. α that are
 * nearly 0 or nearly C become exactly that, and b is libsvm's: the mean over the rows with 0 < α < C, or with none, the
 * middle of what the others allow.
 */
export function solveSvm(X: readonly (readonly number[])[], y: readonly number[], c: number, kernel: Kernel): SvmSolution | undefined {
  const n = X.length, K = kernelOf(kernel), Q = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const v = y[i] * y[j] * K(X[i], X[j]); Q[i][j] = v; Q[j][i] = v; }
  // α, the slack s = C − α, and their multipliers z and v; everything starts strictly inside.
  const a = new Float64Array(n).fill(c / 2), s = new Float64Array(n).fill(c / 2), z = new Float64Array(n).fill(1), v = new Float64Array(n).fill(1);
  const L = Array.from({ length: n }, () => new Float64Array(n)), rd = new Float64Array(n), D = new Float64Array(n);
  let b = 0, rounds = 0, settled = false;
  const factor = () => {
    for (let j = 0; j < n; j++) {
      const Lj = L[j], Qj = Q[j];
      for (let i = 0; i < j; i++) { const Li = L[i]; let t = Qj[i]; for (let k = 0; k < i; k++) t -= Lj[k] * Li[k]; Lj[i] = t / Li[i]; }
      let t = Qj[j] + D[j];
      for (let k = 0; k < j; k++) t -= Lj[k] * Lj[k];
      Lj[j] = Math.sqrt(t > 0 ? t : 1e-300);
    }
  };
  const solve = (r: Float64Array) => {
    const x = Float64Array.from(r);
    for (let i = 0; i < n; i++) { const Li = L[i]; let t = x[i]; for (let k = 0; k < i; k++) t -= Li[k] * x[k]; x[i] = t / Li[i]; }
    for (let i = n - 1; i >= 0; i--) { x[i] /= L[i][i]; const Li = L[i], xi = x[i]; for (let k = 0; k < i; k++) x[k] -= Li[k] * xi; }
    return x;
  };
  const sum = (p: ArrayLike<number>, q: ArrayLike<number>) => { let t = 0; for (let i = 0; i < n; i++) t += p[i] * q[i]; return t; };
  for (; rounds < MAX_ROUNDS; rounds++) {
    let rp = 0, worst = 0;
    for (let i = 0; i < n; i++) {
      const q = Q[i];
      let t = 0;
      for (let j = 0; j < n; j++) t += q[j] * a[j];
      rd[i] = t - 1 + b * y[i] - z[i] + v[i];
      rp += y[i] * a[i];
      D[i] = z[i] / a[i] + v[i] / s[i];
      if (Math.abs(rd[i]) > worst) worst = Math.abs(rd[i]);
    }
    const mu = (sum(a, z) + sum(s, v)) / (2 * n);
    if (mu < 1e-13 * c && worst < 1e-9 && Math.abs(rp) < 1e-9 * Math.max(1, c)) { settled = true; break; }
    factor();
    const u = solve(Float64Array.from(y)), yu = sum(y, u);
    const direction = (cz: Float64Array, cv: Float64Array) => {
      const r = new Float64Array(n);
      for (let i = 0; i < n; i++) r[i] = -rd[i] + cz[i] / a[i] - cv[i] / s[i];
      const w = solve(r), db = (sum(y, w) + rp) / yu, da = new Float64Array(n), dz = new Float64Array(n), dv = new Float64Array(n);
      for (let i = 0; i < n; i++) { da[i] = w[i] - db * u[i]; dz[i] = (cz[i] - z[i] * da[i]) / a[i]; dv[i] = (cv[i] + v[i] * da[i]) / s[i]; }
      return { da, db, dz, dv };
    };
    const longest = (d: ReturnType<typeof direction>, keep: number) => {
      let t = 1 / keep;
      for (let i = 0; i < n; i++) {
        if (d.da[i] < 0) t = Math.min(t, -a[i] / d.da[i]);
        if (d.da[i] > 0) t = Math.min(t, s[i] / d.da[i]);
        if (d.dz[i] < 0) t = Math.min(t, -z[i] / d.dz[i]);
        if (d.dv[i] < 0) t = Math.min(t, -v[i] / d.dv[i]);
      }
      return Math.min(1, t * keep);
    };
    const az = new Float64Array(n), sv = new Float64Array(n);
    for (let i = 0; i < n; i++) { az[i] = -a[i] * z[i]; sv[i] = -s[i] * v[i]; }
    const p = direction(az, sv), ps = longest(p, 1);
    let after = 0;
    for (let i = 0; i < n; i++) after += (a[i] + ps * p.da[i]) * (z[i] + ps * p.dz[i]) + (s[i] - ps * p.da[i]) * (v[i] + ps * p.dv[i]);
    const ratio = after / (2 * n) / mu, sigma = ratio * ratio * ratio;
    for (let i = 0; i < n; i++) { az[i] = sigma * mu - a[i] * z[i] - p.da[i] * p.dz[i]; sv[i] = sigma * mu - s[i] * v[i] + p.da[i] * p.dv[i]; }
    const d = direction(az, sv), step = longest(d, 0.995);
    for (let i = 0; i < n; i++) {
      a[i] += step * d.da[i];
      const left = s[i] - step * d.da[i];
      // s and C − α are the same number; keep it from drifting below what α leaves.
      s[i] = c - a[i] > 0 ? Math.max(c - a[i], left) : left;
      z[i] += step * d.dz[i]; v[i] += step * d.dv[i];
    }
    b += step * d.db;
  }
  if (!settled) return undefined;
  const top = a.reduce((m, t) => Math.max(m, t), 0), alpha = Array.from(a, t => t <= 1e-6 * top ? 0 : t >= c * (1 - 1e-6) ? c : t);
  let free = 0, total = 0, upper = Infinity, lower = -Infinity;
  for (let i = 0; i < n; i++) {
    let g = -1;
    for (let j = 0; j < n; j++) g += Q[i][j] * alpha[j];
    g *= y[i];
    if (alpha[i] === c) { if (y[i] < 0) upper = Math.min(upper, g); else lower = Math.max(lower, g); }
    else if (alpha[i] === 0) { if (y[i] > 0) upper = Math.min(upper, g); else lower = Math.max(lower, g); }
    else { free++; total += g; }
  }
  const bias = -(free ? total / free : (upper + lower) / 2);
  if (!Number.isFinite(bias)) return undefined;
  return { alpha, bias, support: alpha.flatMap((t, i) => t > 0 ? [i] : []), rounds };
}

/** f(x) = Σ α·y·K(row, x) + b over the support vectors: above 0 is the second class. */
export function decisionOf(X: readonly (readonly number[])[], y: readonly number[], sol: SvmSolution, kernel: Kernel, x: readonly number[]): number {
  const K = kernelOf(kernel);
  let f = sol.bias;
  for (const i of sol.support) f += sol.alpha[i] * y[i] * K(X[i], x);
  return f;
}
/** A linear kernel's weights, Σ α·y·x. */
export function weightsOf(X: readonly (readonly number[])[], y: readonly number[], sol: SvmSolution): number[] {
  const w = new Array<number>(X[0]?.length ?? 0).fill(0);
  for (const i of sol.support) for (let j = 0; j < w.length; j++) w[j] += sol.alpha[i] * y[i] * X[i][j];
  return w;
}
/** The width of the street |f| ≤ 1 of a linear kernel: 2 / ‖w‖. */
export const streetWidthOf = (w: readonly number[]) => 2 / Math.sqrt(dot(w, w));
/** How far a row is past its edge of the street: max(0, 1 − y·f). */
export const slackOf = (y: number, f: number) => Math.max(0, 1 - y * f);

/**
 * Why the support vectors are not one set, or undefined when they are: a row exactly on its edge that α leaves out could
 * as well be in; and free support vectors whose kernel columns depend on one another (in two dimensions a straight
 * street holds at most three) share their α in more than one way.
 */
export function supportDoubt(X: readonly (readonly number[])[], y: readonly number[], sol: SvmSolution, kernel: Kernel, c: number): string | undefined {
  // On the edge with α = 0 the method only creeps towards 0, so a tiny α is the same doubt.
  const K = kernelOf(kernel), top = sol.alpha.reduce((m, a) => Math.max(m, a), 0);
  const edge = X.findIndex((x, i) => sol.alpha[i] < 1e-4 * top && (sol.alpha[i] > 0 || Math.abs(y[i] * decisionOf(X, y, sol, kernel, x) - 1) < 1e-6));
  if (edge >= 0) return `training row ${edge + 1} lies on the edge of the street, so it could be a support vector or not`;
  const free = sol.support.filter(i => sol.alpha[i] < c);
  if (!free.length) return undefined;
  const M = [...free.map(i => [...free.map(j => y[i] * y[j] * K(X[i], X[j])), y[i]]), [...free.map(j => y[j]), 0]];
  return leastSquares(M, new Array<number>(M.length).fill(0)) ? undefined : 'the support vectors on the edges depend on one another, so their α are not one set';
}

/**
 * f at the middle of each cell of a grid over two features (already scaled); row 0 at the bottom. The RBF kernel of two
 * features is e^(−γ dx²) × e^(−γ dy²), so a grid needs only one exponential per row and per column for each support vector.
 */
export function decisionGrid(X: readonly (readonly number[])[], y: readonly number[], sol: SvmSolution, kernel: Kernel, xs: readonly number[], ys: readonly number[]): number[][] {
  if (kernel.type === 'linear') {
    const [w1, w2] = weightsOf(X, y, sol);
    return ys.map(v => xs.map(u => w1 * u + w2 * v + sol.bias));
  }
  const grid = ys.map(() => new Array<number>(xs.length).fill(sol.bias));
  for (const i of sol.support) {
    const weight = sol.alpha[i] * y[i], [p, q] = X[i];
    if (kernel.type === 'poly') { ys.forEach((v, r) => { const row = grid[r]; xs.forEach((u, k) => { row[k] += weight * power(p * u + q * v + 1, kernel.degree); }); }); continue; }
    const g = kernel.gamma, across = xs.map(u => exp(-g * (u - p) * (u - p))), up = ys.map(v => exp(-g * (v - q) * (v - q)));
    up.forEach((e, r) => { const row = grid[r], t = weight * e; for (let k = 0; k < across.length; k++) row[k] += t * across[k]; });
  }
  return grid;
}

/**
 * A line set by hand through (x1, h1) and (x2, h2), over points already scaled: if it puts the two classes on its two
 * sides, the width of the widest street around it that no point enters (twice the distance to the nearest point).
 */
export function streetAround(points: readonly { x: readonly number[]; y: number }[], from: readonly [number, number], to: readonly [number, number]): { width: number; nearest: number } | undefined {
  const [x1, h1] = from, [x2, h2] = to, nx = h1 - h2, ny = x2 - x1, length = Math.sqrt(nx * nx + ny * ny);
  if (!(length > 0)) return undefined;
  // Which side the second class is on is set by the first point; every other point must agree.
  let side = 0, nearest = -1, least = Infinity;
  for (let i = 0; i < points.length; i++) {
    const [u, v] = points[i].x, signed = (nx * (u - x1) + ny * (v - h1)) / length, own = signed * points[i].y;
    if (own === 0) return undefined;
    if (!side) side = own > 0 ? 1 : -1;
    else if (own * side < 0) return undefined;
    const far = Math.abs(signed);
    if (far < least) { least = far; nearest = i; }
  }
  return { width: 2 * least, nearest };
}
