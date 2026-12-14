import { describe, expect, it } from 'vitest';
import { backwardGraph, graphProblems, isInput, measuredSlope, pathsFrom, placeOf, runGraph, tangents, type GraphSpec } from '@/lib/ml/graph';

// DE3 (docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md)
/** (a + b)·b, where b is used twice. */
const twice: GraphSpec = { nodes: [{ id: 'a', value: 2 }, { id: 'b', value: 3 }, { id: 'sum', op: 'add', from: ['a', 'b'] }, { id: 'out', op: 'mul', from: ['sum', 'b'] }] };
/** Every operation: (tanh(ln a) − sigmoid(b·a))² + relu(b)·e^(−…) and so on. */
const every: GraphSpec = { nodes: [{ id: 'a', value: 1.7 }, { id: 'b', value: 0.6 }, { id: 'ln', op: 'ln', from: ['a'] }, { id: 'tanh', op: 'tanh', from: ['ln'] }, { id: 'ab', op: 'mul', from: ['a', 'b'] },
  { id: 'sig', op: 'sigmoid', from: ['ab'] }, { id: 'diff', op: 'sub', from: ['tanh', 'sig'] }, { id: 'sq', op: 'square', from: ['diff'] }, { id: 'relu', op: 'relu', from: ['b'] }, { id: 'exp', op: 'exp', from: ['diff'] },
  { id: 'both', op: 'mul', from: ['relu', 'exp'] }, { id: 'out', op: 'add', from: ['sq', 'both'] }] };

describe('a computational graph', () => {
  it('gives the values and slopes worked out by hand, adding up where a node is used twice', () => {
    const run = runGraph(twice), back = backwardGraph(run);
    expect(run.values).toEqual([2, 3, 5, 15]);
    // d/da = b = 3; d/db = b + (a + b) = 8
    expect(back.grads).toEqual([3, 8, 3, 1]);
    expect(back.steps.map(s => [s.edge.from, s.edge.to, s.edge.slope, s.arrived, s.sent, s.total])).toEqual([[2, 3, 3, 1, 3, 3], [1, 3, 5, 1, 5, 5], [0, 2, 1, 3, 3, 3], [1, 2, 1, 3, 3, 8]]);
    expect(pathsFrom(run, 1).map(p => p.reduce((r, e) => r * e.slope, 1)).sort()).toEqual([3, 5]);
  });
  it('agrees in three ways: backward, forward and by differences', () => {
    for (const g of [twice, every]) {
      expect(graphProblems(g)).toEqual([]);
      const run = runGraph(g), { grads } = backwardGraph(run);
      g.nodes.forEach((n, i) => {
        if (!isInput(n)) return;
        expect(tangents(run, i).at(-1)!).toBeCloseTo(grads[i], 12);
        expect(pathsFrom(run, i).reduce((sum, p) => sum + p.reduce((r, e) => r * e.slope, 1), 0)).toBeCloseTo(grads[i], 12);
        expect(measuredSlope(g, n.id)).toBeCloseTo(grads[i], 7);
      });
    }
  });
  it('is caught when a slope is wrong or a second use is forgotten', () => {
    const run = runGraph(twice), wrong = backwardGraph({ ...run, edges: run.edges.map(e => e.to === 3 && e.from === 1 ? { ...e, slope: 3 } : e) });
    expect(Math.abs(wrong.grads[1] - measuredSlope(twice, 'b'))).toBeGreaterThan(1);
    const forgotten = backwardGraph({ ...run, edges: run.edges.filter(e => !(e.to === 2 && e.from === 1)) });
    expect(Math.abs(forgotten.grads[1] - measuredSlope(twice, 'b'))).toBeGreaterThan(1);
  });
  it('refuses what it cannot answer', () => {
    const said = (nodes: GraphSpec['nodes']) => graphProblems({ nodes }).join('; ');
    expect(said([{ id: 'a', value: 1 }])).toContain('2 to 16 nodes');
    expect(said([{ id: 'a', value: 1 }, { id: 'o', op: 'add', from: ['a'] }])).toContain('add takes 2');
    expect(said([{ id: 'o', op: 'square', from: ['a'] }, { id: 'a', value: 1 }])).toContain('a must come before it');
    expect(said([{ id: 'a', value: 1 }, { id: 'b', value: 1 }, { id: 'o', op: 'square', from: ['a'] }])).toContain('b: nothing uses it');
    expect(said([{ id: 'a', value: 0 }, { id: 'o', op: 'ln', from: ['a'] }])).toContain('above 0');
    expect(said([{ id: 'a', value: 0 }, { id: 'o', op: 'relu', from: ['a'] }])).toContain('corner');
    expect(() => placeOf(twice, 'zz')).toThrow('no node zz');
  });
});
