import { gradientAt, lossAt, OUT_OF_CONTROL, type SurfaceSpec, type SurfaceStep } from './surface';
import { HALF_PI, sine } from './strict';

/*
 * DE2 for DL11 (docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.2): the optimizers beyond plain gradient descent, and
 * learning rates that change on the way. The formulas are torch.optim's and torch.optim.lr_scheduler's, so that a learner
 * finds the same numbers there; tests/python-deep.test.ts compares them in float64. Only + − × ÷ and the square root, all
 * correctly rounded, so every browser computes the same bits (strict.ts's rule); β to the power t is multiplied up.
 */
export const OPTIMIZERS = ['sgd', 'momentum', 'rmsprop', 'adam', 'adamw'] as const;
export type Optimizer = typeof OPTIMIZERS[number];
export const OPTIMIZER_NAMES: Record<Optimizer, string> = { sgd: 'SGD', momentum: 'Momentum', rmsprop: 'RMSProp', adam: 'Adam', adamw: 'AdamW' };
/** PyTorch's defaults; momentum has none there, 0.9 is the usual choice. */
export const MOMENTUM = 0.9, ALPHA = 0.99, BETA1 = 0.9, BETA2 = 0.999, TINY = 1e-8;

/** warmup: from a small rate up to the full one in so many steps, then level; cosine: after a warmup (0 for none) down to 0 at `total`. */
export type Schedule = { kind: 'constant' } | { kind: 'warmup'; warmup: number } | { kind: 'cosine'; warmup: number; total: number };
export const SCHEDULE_KINDS = ['constant', 'warmup', 'cosine'] as const;
/** The share of the full rate that step t (from 1) uses. */
export function shareAt(s: Schedule, t: number): number {
  if (s.kind === 'constant') return 1;
  if (t <= s.warmup) return t / s.warmup;
  if (s.kind === 'warmup') return 1;
  // (1 + cos πp) / 2 = sin²(π/2 − πp/2), p being how much of the way down is done before this step.
  const p = (t - 1 - s.warmup) / (s.total - s.warmup);
  if (p >= 1) return 0;
  const half = sine(HALF_PI * (1 - p));
  return half * half;
}
export function scheduleProblems(s: Schedule): string[] {
  const whole = (n: number, least: number) => Number.isInteger(n) && n >= least;
  if (s.kind === 'constant') return [];
  if (s.kind === 'warmup') return whole(s.warmup, 1) ? [] : ['a warmup takes 1 step or more'];
  return whole(s.warmup, 0) && whole(s.total, 1) && s.total > s.warmup ? [] : ['a cosine ends after its warmup'];
}

export interface OptimizerSpec {
  kind: Optimizer; rate: number;
  /** λ of weight decay: adamw shrinks the parameters by it, the others add λ × parameter to the gradient (L2). */
  decay?: number;
  schedule?: Schedule;
}
export function optimizerProblems(o: OptimizerSpec): string[] {
  return [...OPTIMIZERS.includes(o.kind) ? [] : [`unknown optimizer ${o.kind}`], ...o.rate > 0 && Number.isFinite(o.rate) ? [] : ['the learning rate is above 0'],
    ...o.decay === undefined || (o.decay >= 0 && Number.isFinite(o.decay)) ? [] : ['a weight decay is 0 or more'], ...o.schedule ? scheduleProblems(o.schedule) : []];
}
/** What an optimizer remembers: the running means of the gradient and of its square, and the products β₁ᵗ and β₂ᵗ. */
export interface Memory { mean: number[]; square: number[]; step: number; left1: number; left2: number }
export const freshMemory = (parameters: number): Memory => ({ mean: Array(parameters).fill(0), square: Array(parameters).fill(0), step: 0, left1: 1, left2: 1 });

/** One step: the new parameters and memory. `change` is what was added to each parameter. */
export function optimizerStep(o: OptimizerSpec, at: readonly number[], gradient: readonly number[], old: Memory): { at: number[]; memory: Memory; change: number[]; rate: number } {
  const step = old.step + 1, rate = o.rate * shareAt(o.schedule ?? { kind: 'constant' }, step), decay = o.decay ?? 0, adam = o.kind === 'adam' || o.kind === 'adamw';
  const memory: Memory = { mean: [...old.mean], square: [...old.square], step, left1: old.left1 * BETA1, left2: old.left2 * BETA2 };
  const next = at.map((w, k) => {
    const shrunk = o.kind === 'adamw' ? w * (1 - rate * decay) : w, g = o.kind === 'adamw' ? gradient[k] : gradient[k] + decay * w;
    if (o.kind === 'sgd') return shrunk - rate * g;
    if (o.kind === 'momentum') { memory.mean[k] = MOMENTUM * old.mean[k] + g; return shrunk - rate * memory.mean[k]; }
    if (o.kind === 'rmsprop') { memory.square[k] = ALPHA * old.square[k] + (1 - ALPHA) * g * g; return shrunk - rate * g / (Math.sqrt(memory.square[k]) + TINY); }
    memory.mean[k] = BETA1 * old.mean[k] + (1 - BETA1) * g; memory.square[k] = BETA2 * old.square[k] + (1 - BETA2) * g * g;
    return shrunk - rate * (memory.mean[k] / (1 - memory.left1)) / (Math.sqrt(memory.square[k] / (1 - memory.left2)) + TINY);
  });
  if (!adam) { memory.left1 = 1; memory.left2 = 1; }
  return { at: next, memory, change: next.map((v, k) => v - at[k]), rate };
}

export interface OptimizedStep extends SurfaceStep { /** Before the next step is taken from here. */ memory: Memory; /** Of the step that led here; 0 at the start. */ rate: number }
/** The path of an optimizer over a surface. Stops early when it is out of control, as surface.ts's walk does. */
export function optimize(s: SurfaceSpec, start: readonly number[], o: OptimizerSpec, steps: number): OptimizedStep[] {
  const look = (at: number[], memory: Memory, rate: number): OptimizedStep => ({ at, loss: lossAt(s, at), gradient: gradientAt(s, at), memory, rate });
  const out = [look([...start], freshMemory(start.length), 0)], limit = OUT_OF_CONTROL * (1 + Math.abs(out[0].loss));
  for (let t = 0; t < steps; t++) {
    const from = out[out.length - 1], next = optimizerStep(o, from.at, from.gradient, from.memory);
    out.push(look(next.at, next.memory, next.rate));
    if (!(Math.abs(out[out.length - 1].loss) <= limit)) break;
  }
  return out;
}
