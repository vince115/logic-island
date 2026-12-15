import { describe, expect, it } from 'vitest';
import { DL06 } from '@/content/curriculum/content/DL06';
import { DL08 } from '@/content/curriculum/content/DL08';
import { backwardGraph, pathsFrom, placeOf, runGraph } from '@/lib/ml/graph';
import type { BackpropExplorer, GraphExplorer } from '@/lib/ml/learn';
import { meanGradient, meanLoss } from '@/lib/ml/train';

/* DL08's printed numbers against the page's engine and against DL06: what PyTorch must print is worked out here without it. The dl-python job runs the programs. */
const ml = DL08.ml!, output = (id: string) => DL08.examples.find(e => e.id === id)!.output!;
const graph = (id: string) => (ml.explorers.find(e => e.id === id) as GraphExplorer).graphs[0].graph, net = (id: string) => ml.explorers.find(e => e.id === id) as BackpropExplorer;

describe('DL08 says what the engine computes', () => {
  it('one reading: the loss and the gradients of w, b, z and x', () => {
    const g = graph('dl08-x-reading'), run = runGraph(g), { grads } = backwardGraph(run), slope = (id: string) => grads[placeOf(g, id)];
    expect([run.values[placeOf(g, 'L')], slope('w'), slope('b'), slope('z'), slope('x')]).toEqual([4, 16, 4, 4, 6]);
    for (const line of ['loss 4.0 made by PowBackward0', 'w.grad 16.0 by hand 16.0', 'b.grad 4.0 by hand 4.0', 'z.grad 4.0', 'x.grad None']) expect(output('dl08-e-autograd').split('\n')).toContain(line);
  });
  it('a number used twice: 2 along one path and 1 along the other', () => {
    const g = graph('dl08-x-twice'), run = runGraph(g);
    expect(pathsFrom(run, placeOf(g, 'a')).map(p => p.reduce((m, e) => m * e.slope, 1)).sort()).toEqual([1, 2]);
    expect(backwardGraph(run).grads[placeOf(g, 'a')]).toBe(3);
  });
  it('the robot: the nine gradients the program prints are the engine\'s', () => {
    const { net: robot, rows, loss } = net('dl08-x-robot'), { weights: [first, last], bias } = meanGradient(robot, rows, loss), f = (v: number) => (v + 0).toFixed(1), list = (m: number[][]) => `[${m.map(r => `[${r.map(f).join(', ')}]`).join(', ')}]`;
    // The program keeps one neuron in a column, the engine in a row.
    const turned = (m: number[][]) => m[0].map((_, i) => m.map(r => r[i]));
    expect(output('dl08-e-robot')).toBe([`out [[5.0], [11.0]] loss ${f(meanLoss(robot, rows, loss))}`, `W1 ${list(turned(first))} True`, `b1 ${list([bias[0]])} True`, `W2 ${list(turned(last))} True`, `b2 ${list([bias[1]])} True`].join('\n'));
  });
  it('the XOR network prints DL06\'s seven losses and four probabilities', () => {
    const before = DL06.examples.find(e => e.id === 'dl06-e-xor')!.output!.split('\n').slice(0, 8);
    expect(before[7]).toMatch(/^p = /);
    expect(output('dl08-e-xor').split('\n')).toEqual(before);
  });
});
