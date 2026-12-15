import { describe, expect, it } from 'vitest';
import { DL11 } from '@/content/curriculum/content/DL11';
import type { SurfaceExplorer } from '@/lib/ml/deep';
import { optimize, TINY, type Optimizer, type Schedule } from '@/lib/ml/optimize';
import { outcomeOf } from '@/lib/ml/surface';

/* DL11's prose against the engine its explorers draw with. */
const x = (id: string) => DL11.ml!.explorers.find(e => e.id === id) as SurfaceExplorer, text = JSON.stringify(DL11.sections);
const rows = (section: string) => DL11.sections.find(s => s.id === section)!.blocks.flatMap(b => b.type === 'table' ? b.rows : []);
const roast = x('dl11-x-walks').surfaces[0], loose = x('dl11-x-decay').surfaces[0];
const walked = (kind: Optimizer, rate: number, steps: number, more: { schedule?: Schedule; decay?: number } = {}, on = roast) => optimize(on.surface, on.start, { kind, rate, ...more }, steps);
const end = <T,>(p: readonly T[]) => p[p.length - 1], shown = (v: number, n = 2) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n);

describe('DL11 says what the page computes', () => {
  it('the table of four optimizers at three rates, and that none wins every column', () => {
    const kinds: [string, Optimizer][] = [['SGD', 'sgd'], ['Momentum', 'momentum'], ['RMSProp', 'rmsprop'], ['Adam', 'adam']], rates = x('dl11-x-walks').optimizers!.rates;
    const found = kinds.map(([name, kind]) => [name, ...rates.map(rate => { const p = walked(kind, rate, 50); return outcomeOf(p) === 'diverged' ? '發散' : shown(end(p).loss); })]); expect(rows('dl11-valley')).toEqual(found);
    const best = rates.map(rate => kinds.map(([, k]) => end(walked(k, rate, 50)).loss)).map(l => l.indexOf(Math.min(...l))); expect(best.map(i => kinds[i][0])).toEqual(['Momentum', 'SGD', 'RMSProp']); expect(text).toContain('0.03 時 Momentum 最低，0.09 時 SGD 最低，0.3 時 RMSProp 最低');
    expect(outcomeOf(walked('sgd', 0.101, 400))).toBe('diverged'); expect(outcomeOf(walked('sgd', 0.099, 400))).not.toBe('diverged');
  });
  it('momentum passes the bottom and sgd is still short of it', () => {
    expect([end(walked('sgd', 0.03, 50)).at[0], end(walked('momentum', 0.03, 50)).at[0]].map(v => shown(v))).toEqual(['-1.74', '0.25']); for (const said of ['還差 1.74', '另一邊的 0.25', '從 1.52 降到 0.24']) expect(text).toContain(said);
  });
  it('the first steps: 0.72 and 3.60 for sgd, 0.90 twice for rmsprop, the rate for adam, 0.95 without its correction', () => {
    const first = (kind: Optimizer, rate: number) => { const p = walked(kind, rate, 1); return p[1].at.map((v, k) => shown(Math.abs(v - p[0].at[k]))); };
    expect([first('sgd', 0.09), first('rmsprop', 0.09), first('adam', 0.3)]).toEqual([['0.72', '3.60'], ['0.90', '0.90'], ['0.30', '0.30']]);
    const { mean, square } = walked('adam', 0.3, 1)[1].memory; expect([mean[0], mean[1], square[0], square[1]].map(v => Number(v.toFixed(6)))).toEqual([-0.8, 4, 0.064, 1.6]);
    expect(shown(0.3 * 4 / (Math.sqrt(1.6) + TINY))).toBe('0.95');
  });
  it('why rmsprop stops at a fixed rate and not after a warmup alone: the leap makes its divisor large', () => {
    const { steps, choices } = x('dl11-x-schedule').schedules!, [fixed, warm, , both] = choices.map(c => walked('rmsprop', 0.5, steps, { schedule: c.schedule }));
    expect([fixed, warm, both].map(p => shown(end(p).loss, 4))).toEqual(['0.0000', '5.2092', '0.0000']); expect([fixed, both].map(p => shown(Math.max(...p.map(q => q.loss)), 1))).toEqual(['94.5', '72.0']);
    expect(fixed[1].at[1] * 20).toBeCloseTo(-60, 3);
    const largest = (p: typeof fixed) => Math.max(...p.map(q => q.memory.square[1])); expect([fixed, warm].map(p => shown(largest(p), 0))).toEqual(['57', '28']);
    // On a bowl of slope 20, a step multiplies the distance from the bottom by 1 − 20 × rate ÷ √s: past 2, each lands farther off than the last.
    const reach = (p: typeof fixed) => p.slice(1).map(q => 20 * q.rate / Math.sqrt(q.memory.square[1]));
    expect(Math.max(...reach(fixed).slice(1))).toBeLessThan(1.8); expect(Math.max(...reach(both))).toBeLessThan(2); expect(reach(warm).slice(20).every(r => r > 2)).toBe(true);
    const fire = warm.map(q => Math.abs(q.at[1])); expect(Math.max(...fire.slice(8, 30))).toBeLessThan(0.001); expect(end(fire)).toBeGreaterThan(0.7);
    for (const said of ['很快就停住，最後是 0.0000', '最後的損失反而是 5.2092', '斜率是 −60', '撐到 57 左右', '最多只有 28 左右', '最後的損失也是 0.0000', '並沒有比固定的學習率停得更好']) expect(text).toContain(said);
  });
  it('the schedules: a cosine stops sgd\'s swinging, a warmup rmsprop\'s leap, and adam is better without on this smooth valley', () => {
    const { steps, choices } = x('dl11-x-schedule').schedules!, [fixed, warm, cosine, both] = choices.map(c => c.schedule), run = (kind: Optimizer, rate: number, schedule: Schedule) => walked(kind, rate, steps, { schedule }), top = (p: { loss: number }[]) => Math.max(...p.map(q => q.loss));
    expect(run('sgd', 0.1, fixed).slice(1).every((p, i, all) => !i || p.at[1] * all[i - 1].at[1] < 0)).toBe(true); expect([shown(end(run('sgd', 0.1, fixed)).loss, 0), shown(end(run('sgd', 0.1, cosine)).loss, 4)]).toEqual(['40', '0.0562']);
    expect([shown(top(run('rmsprop', 0.5, fixed)), 1), top(run('rmsprop', 0.5, warm)), shown(end(run('rmsprop', 0.5, warm)).loss, 4)]).toEqual(['94.5', 72, '5.2092']);
    expect(top(run('rmsprop', 0.5, both))).toBe(72); expect(end(run('rmsprop', 0.5, both)).loss).toBeLessThan(1e-6);
    const adam = [fixed, warm, cosine, both].map(s => end(run('adam', 0.3, s)).loss); expect(Math.min(...adam)).toBe(adam[0]);
  });
  it('the loose knob: λ changes nothing for adam with L2, and everything for adamw, which shrinks as sgd does', () => {
    const at = (kind: Optimizer, decay: number) => end(walked(kind, 0.05, 40, { decay }, loose)).at[0]; expect(rows('dl11-decay')).toEqual(([['SGD', 'sgd'], ['Adam 加 L2', 'adam'], ['AdamW（解耦）', 'adamw']] as const).map(([name, kind]) => [name, shown(at(kind, 0.1)), shown(at(kind, 1))]));
    expect(Math.abs(at('adam', 0.1) - at('adam', 1))).toBeLessThan(1e-5); expect(Math.abs(at('adamw', 1) - at('sgd', 1))).toBeLessThan(1e-12);
  });
});
