import { mulberry32 } from '@/lib/llm/prng';

/*
 * DE2 (ENG-DL1, docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): gradient descent on a loss that can be drawn. The loss is
 * a polynomial of one or two parameters that a lesson writes, so its gradient comes from the coefficients, not from
 * differences; and, for batches, the squared error of a line through a dataset. Only + − × ÷ (strict.ts's rule). Momentum,
 * Adam and schedules come with DL11.
 */
/** c × a^i × b^j. */
export interface Term { c: number; i: number; j?: number }
export interface SurfaceSpec {
  terms: Term[];
  /** One or two parameters: a name and the range drawn. */
  axes: { name: string; min: number; max: number }[];
}
export const MAX_POWER = 6, MAX_DESCENT = 400;
/** The loss that counts as out of control, in times the loss at the start (above the least drawn). */
export const OUT_OF_CONTROL = 1e6;

const power = (x: number, n: number) => { let r = 1; for (let k = 0; k < n; k++) r *= x; return r; };
export const lossAt = (s: SurfaceSpec, [a, b = 0]: readonly number[]) => s.terms.reduce((sum, { c, i, j = 0 }) => sum + c * power(a, i) * power(b, j), 0);
/** The slope along each parameter. */
export function gradientAt(s: SurfaceSpec, [a, b = 0]: readonly number[]): number[] {
  const da = s.terms.reduce((sum, { c, i, j = 0 }) => i ? sum + c * i * power(a, i - 1) * power(b, j) : sum, 0);
  if (s.axes.length === 1) return [da];
  return [da, s.terms.reduce((sum, { c, i, j = 0 }) => j ? sum + c * j * power(a, i) * power(b, j - 1) : sum, 0)];
}
export interface SurfaceStep { at: number[]; loss: number; gradient: number[] }
/** The path from a start: each step goes against the gradient, rate times as far. Stops early when it is out of control. */
export function walk(s: SurfaceSpec, start: readonly number[], rate: number, steps: number): SurfaceStep[] {
  const look = (at: number[]): SurfaceStep => ({ at, loss: lossAt(s, at), gradient: gradientAt(s, at) });
  const out = [look([...start])], limit = OUT_OF_CONTROL * (1 + Math.abs(out[0].loss));
  for (let t = 0; t < steps; t++) {
    const { at, gradient } = out[out.length - 1], next = look(at.map((v, k) => v - rate * gradient[k]));
    out.push(next);
    if (!(Math.abs(next.loss) <= limit)) break;
  }
  return out;
}
/** What became of a path: diverged; settled (the gradient is as good as 0); swinging (it crosses over at every step); or still on its way. */
export type Outcome = 'diverged' | 'settled' | 'swinging' | 'moving';
export const FLAT = 1e-3;
export const flatAt = (step: SurfaceStep) => step.gradient.every(g => Math.abs(g) <= FLAT);
export function outcomeOf(path: readonly SurfaceStep[]): Outcome {
  const last = path[path.length - 1], first = path[0];
  if (!Number.isFinite(last.loss) || Math.abs(last.loss) > OUT_OF_CONTROL * (1 + Math.abs(first.loss)) || last.loss > first.loss) return 'diverged';
  if (flatAt(last)) return 'settled';
  const tail = path.slice(-5);
  return tail.length === 5 && last.at.some((_, k) => tail.slice(1).every((p, n) => p.gradient[k] * tail[n].gradient[k] < 0)) ? 'swinging' : 'moving';
}
/** The kind of a flat place, by how the gradient changes around it (the second derivatives). */
export type Flat = 'minimum' | 'maximum' | 'saddle' | 'unclear';
export function kindOfFlat(s: SurfaceSpec, at: readonly number[]): Flat {
  if (!flatAt({ at: [...at], loss: 0, gradient: gradientAt(s, at) })) throw new Error('the surface is not flat there');
  const [a, b = 0] = at, second = (di: number, dj: number) => s.terms.reduce((sum, { c, i, j = 0 }) => {
    let k = c; for (let n = 0; n < di; n++) k *= i - n; for (let n = 0; n < dj; n++) k *= j - n;
    return i < di || j < dj ? sum : sum + k * power(a, i - di) * power(b, j - dj);
  }, 0);
  const aa = second(2, 0);
  if (s.axes.length === 1) return aa > FLAT ? 'minimum' : aa < -FLAT ? 'maximum' : 'unclear';
  const bb = second(0, 2), ab = second(1, 1), det = aa * bb - ab * ab;
  return det < -FLAT ? 'saddle' : det > FLAT ? aa > 0 ? 'minimum' : 'maximum' : 'unclear';
}

export function surfaceProblems(s: SurfaceSpec): string[] {
  const problems: string[] = [];
  if (s.axes.length < 1 || s.axes.length > 2 || new Set(s.axes.map(a => a.name)).size !== s.axes.length) return ['a surface has one or two parameters with names of their own'];
  if (s.axes.some(a => !a.name.trim() || !(a.max > a.min) || !Number.isFinite(a.max - a.min))) problems.push('a parameter needs a name and a range');
  if (!s.terms.length || s.terms.some(({ c, i, j = 0 }) => !Number.isFinite(c) || c === 0 || ![i, j].every(n => Number.isInteger(n) && n >= 0 && n <= MAX_POWER))) problems.push(`terms have a coefficient other than 0 and whole powers up to ${MAX_POWER}`);
  if (s.axes.length === 1 && s.terms.some(t => t.j)) problems.push('a surface of one parameter has no power of a second');
  return problems;
}
export function startProblems(s: SurfaceSpec, start: readonly number[]): string[] {
  return start.length !== s.axes.length || start.some((v, k) => !(v >= s.axes[k].min && v <= s.axes[k].max)) ? ['the start is a place on the drawn surface'] : [];
}

/** How the rows are used: everything for each step, or a batch of some of them, in an order drawn anew for every pass. */
export interface BatchSpec { rate: number; batch: number; epochs: number; seed: number }
export interface BatchStep { slope: number; intercept: number; /** Of all the rows, not of the batch. */ loss: number }
export const updatesPerEpoch = (rows: number, batch: number) => Math.ceil(rows / batch);
/**
 * A line through the points, from 0 and 0, by the gradient of the mean squared error of one batch at a time. The last
 * batch of a pass may be smaller; its mean is over its own rows.
 */
export function batchWalk(xs: readonly number[], ys: readonly number[], { rate, batch, epochs, seed }: BatchSpec): BatchStep[] {
  const n = xs.length, next = mulberry32(seed);
  const loss = (slope: number, intercept: number) => { let sum = 0; for (let i = 0; i < n; i++) { const e = slope * xs[i] + intercept - ys[i]; sum += e * e; } return sum / n; };
  const out: BatchStep[] = [{ slope: 0, intercept: 0, loss: loss(0, 0) }], limit = OUT_OF_CONTROL * (1 + out[0].loss);
  for (let e = 0; e < epochs; e++) {
    const order = xs.map((_, i) => i);
    // Every row at once: their order says nothing, and none is drawn.
    if (batch < n) for (let i = n - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let from = 0; from < n; from += batch) {
      const part = order.slice(from, from + batch), { slope, intercept } = out[out.length - 1];
      let gs = 0, gi = 0;
      for (const r of part) { const e = slope * xs[r] + intercept - ys[r]; gs += e * xs[r]; gi += e; }
      const s = slope - rate * 2 * gs / part.length, b = intercept - rate * 2 * gi / part.length;
      out.push({ slope: s, intercept: b, loss: loss(s, b) });
      if (!(out[out.length - 1].loss <= limit)) return out;
    }
  }
  return out;
}
