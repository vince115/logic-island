import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cdfGap, driftAlert, driftProblems, FLOOR, psi, psiParts, psiThousandths, qualityOf, type DriftScenario } from '@/lib/devops/drift';

/*
 * OPS-ENGINES D9 (docs/curriculum/OPS5_ENGINES.md §7). The two PSI values were worked out apart from this code (a Python
 * script, and the first by the coordinator too).
 */
const EVEN = [250, 250, 250, 250];
const scenario = (over: Partial<DriftScenario> = {}): DriftScenario => ({
  windowLabel: '天', features: [
    { id: 'length', label: '問題長度', ordered: true, bins: ['0–50', '51–100', '101–200', '201+'], reference: EVEN, windows: [[25, 25, 25, 25], [24, 25, 26, 25], [10, 20, 30, 40], [10, 20, 30, 40], [5, 15, 30, 50]] },
    { id: 'topic', label: '主題', ordered: false, bins: ['帳務', '出貨', '退貨'], reference: [50, 30, 20], windows: [[50, 30, 20], [50, 30, 20], [50, 30, 20], [50, 30, 20], [50, 30, 20]] }],
  labels: { delay: 2, correct: [90, 90, 90, 80, 70], total: [100, 100, 100, 100, 100] }, ...over });

describe('D9: how far a distribution has moved', () => {
  it('PSI and the largest cumulative gap of the example worked out by hand', () => {
    expect(psi(EVEN, [10, 20, 30, 40])).toBeCloseTo(0.22821740957339, 12); expect(psiThousandths(EVEN, [10, 20, 30, 40])).toBe(228);
    expect(cdfGap(EVEN, [10, 20, 30, 40])).toBeCloseTo(0.2, 12);
  });
  it('the same shares are no distance at all, whatever the number of samples', () => {
    expect(psi(EVEN, [7, 7, 7, 7])).toBe(0); expect(cdfGap(EVEN, [7, 7, 7, 7])).toBe(0); expect(psi([50, 30, 20], [500, 300, 200])).toBe(0);
  });
  it('an empty bin counts as 0.0001, the others stay as they are, and most of the distance comes from it', () => {
    const parts = psiParts(EVEN, [0, 25, 25, 50]);
    expect(FLOOR).toBe(0.0001); expect(parts.map(p => p.current)).toEqual([0.0001, 0.25, 0.25, 0.5]);
    expect(psi(EVEN, [0, 25, 25, 50])).toBeCloseTo(2.12851589325297, 12); expect(psiThousandths(EVEN, [0, 25, 25, 50])).toBe(2129);
    expect(parts[0].part / psi(EVEN, [0, 25, 25, 50])).toBeGreaterThan(0.9); expect(parts[1].part).toBe(0);
  });
  it('is never negative, and is the same both ways', () => {
    for (let a = 0; a <= 10; a++) for (let b = 0; a + b <= 10; b++) { const now = [a, b, 10 - a - b]; expect(psi([5, 3, 2], now)).toBeGreaterThanOrEqual(0); expect(psi([5, 3, 2], now)).toBeCloseTo(psi(now, [5, 3, 2]), 12); }
  });
  it('takes its logarithm from strict.ts: Math.log differs between browsers', () => {
    const source = readFileSync('src/lib/devops/drift.ts', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    expect(source).toContain("from '@/lib/ml/strict'"); expect(source).not.toMatch(/Math\.(log|exp|pow)|\*\*/);
  });
});

describe('D9: drift, quality and the alert', () => {
  it('an alert rule reads the distance of each window in thousandths', () => {
    const r = driftAlert(scenario(), 'length', { series: 'length', op: '>=', threshold: 200, forMinutes: 1 });
    expect(r.values.map(v => v?.sum)).toEqual([0, 1, 228, 228, psiThousandths(EVEN, [5, 15, 30, 50])]);
    expect(r.intervals.map(f => f.start)).toEqual([3]);
    expect(driftAlert(scenario(), 'topic', { series: 'topic', op: '>=', threshold: 100, forMinutes: 0 }).intervals).toEqual([]);
  });
  it('quality is known only when the answers have come', () => {
    expect(qualityOf(scenario(), 4)).toEqual([{ window: 0, permille: 900 }, { window: 1, permille: 900 }, { window: 2, permille: 900 }]);
    expect(qualityOf(scenario(), 1)).toEqual([]); expect(qualityOf(scenario(), 6).map(q => q.permille)).toEqual([900, 900, 900, 800, 700]);
    expect(qualityOf(scenario({ labels: undefined }), 4)).toEqual([]);
  });
  it('tells apart inputs that moved without harm, and quality that fell without any movement', () => {
    const harmless = scenario({ labels: { delay: 0, correct: [90, 90, 90, 90, 90], total: [100, 100, 100, 100, 100] } });
    expect(psiThousandths(EVEN, harmless.features[0].windows[4])).toBeGreaterThan(250); expect(new Set(qualityOf(harmless, 4).map(q => q.permille))).toEqual(new Set([900]));
    const concept = scenario({ features: [scenario().features[1]], labels: { delay: 0, correct: [90, 88, 80, 70, 60], total: [100, 100, 100, 100, 100] } });
    expect(concept.features[0].windows.map(w => psiThousandths(concept.features[0].reference, w))).toEqual([0, 0, 0, 0, 0]); expect(qualityOf(concept, 4).at(-1)!.permille).toBe(600);
  });
});

describe('D9: what is refused', () => {
  const [length, topic] = scenario().features;
  it('a scenario that is right has no problems', () => { expect(driftProblems(scenario())).toEqual([]); expect(driftProblems(scenario({ labels: undefined }))).toEqual([]); });
  it.each<[string, Partial<DriftScenario>]>([
    ['window', { windowLabel: ' ' }], ['feature', { features: [] }], ['duplicate', { features: [length, length] }], ['bins', { features: [{ ...length, bins: ['一'], reference: [1], windows: [[1]] }] }],
    ['reference', { features: [{ ...length, reference: [1, 2, 3] }] }], ['reference', { features: [{ ...length, reference: [0, 0, 0, 0] }] }], ['window 1', { features: [{ ...length, windows: [[1, 2, 3, 4.5]] }] }],
    ['same number of windows', { features: [length, { ...topic, windows: [[1, 1, 1]] }] }], ['labels', { labels: { delay: -1, correct: [1], total: [1] } }], ['labels', { labels: { delay: 0, correct: [101, 0, 0, 0, 0], total: [100, 100, 100, 100, 100] } }],
  ])('%s', (word, over) => { expect(driftProblems(scenario(over)).join('; ')).toContain(word); });
  it('a distance on the edge of a rounding: 1015.4999998 could be shown as 1015 or 1016', () => {
    const edge = [2, 35, 80, 102];
    expect(Math.abs(psi(EVEN, edge) * 1000 - 1015.5)).toBeLessThan(1e-6);
    expect(driftProblems(scenario({ labels: undefined, features: [{ ...length, windows: [edge] }] })).join()).toContain('feature length, window 1: the distance is too near the edge of a rounding');
    expect(driftProblems(scenario({ labels: undefined, features: [{ ...length, windows: [[2, 35, 80, 103]] }] }))).toEqual([]);
  });
});
