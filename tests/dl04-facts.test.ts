import { describe, expect, it } from 'vitest';
import { DL04 } from '@/content/curriculum/content/DL04';
import { backwardGraph, measuredSlope, pathsFrom, placeOf, runGraph, tangents, type GraphSpec } from '@/lib/ml/graph';
import type { GraphExplorer } from '@/lib/ml/learn';

/* DL04's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const of = (id: string) => DL04.ml!.explorers.find(e => e.id === id) as GraphExplorer;
const cafe = of('dl04-x-cafe').graphs[0].graph, neuron = of('dl04-x-modes').graphs[0].graph, chain = of('dl04-x-check').graphs[0].graph;
const at = (g: GraphSpec, values: number[], id: string) => values[placeOf(g, id)], to = (v: number, d: number) => Number(v.toFixed(d)) + 0;
const paths = (g: GraphSpec, id: string, inputs = {}) => pathsFrom(runGraph(g, inputs), placeOf(g, id)).map(p => p.reduce((m, e) => m * e.slope, 1)).sort((a, b) => a - b);
const slope = (g: GraphSpec, id: string, inputs = {}) => at(g, backwardGraph(runGraph(g, inputs)).grads, id);

describe('DL04 says what the engine computes', () => {
  it('the café at 50: every node, and the two paths of the price', () => {
    const { values } = runGraph(cafe);
    expect(['每杯賺', '流失', '杯數', '利潤'].map(id => at(cafe, values, id))).toEqual([30, 100, 100, 3000]);
    expect([slope(cafe, '售價'), slope(cafe, '成本'), paths(cafe, '售價')]).toEqual([40, -100, [-60, 100]]);
  });
  it('one dollar more, the best price, and beyond it', () => {
    const profit = (price: number) => at(cafe, runGraph(cafe, { 售價: price }).values, '利潤');
    expect([50, 51, 60].map(profit)).toEqual([3000, 3038, 3200]);
    expect([50, 60, 70].map(p => slope(cafe, '售價', { 售價: p }))).toEqual([40, 0, -40]);
    expect(paths(cafe, '售價', { 售價: 60 })).toEqual([-80, 80]);
    for (const p of [40, 59, 61, 80]) expect(profit(p)).toBeLessThan(3200);
  });
  it('the neuron: four slopes, the same forwards and backwards', () => {
    const run = runGraph(neuron), want = { w: 6, x: 4, b: 2, t: -2 };
    for (const [id, v] of Object.entries(want)) { expect(slope(neuron, id), id).toBe(v); expect(at(neuron, tangents(run, placeOf(neuron, id)), 'L'), id).toBe(v); }
  });
  it('four sigmoids: the gradient fades at every one, and the differences agree for a small h', () => {
    const { grads } = backwardGraph(runGraph(chain));
    expect([to(at(chain, grads, 's3'), 4), to(at(chain, grads, 's2'), 4), to(at(chain, grads, 's1'), 4), to(at(chain, grads, 'x'), 6)]).toEqual([0.2253, 0.0512, 0.012, 0.003008]);
    expect([0.5, 0.1, 0.01].map(h => to(measuredSlope(chain, 'x', h), 6))).toEqual([0.002944, 0.003006, 0.003008]);
  });
});
