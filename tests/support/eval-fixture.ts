import type { BenchExplorer, BenchTask, Pass } from '@/lib/agent/benchmark';
import type { TrialRun, TrialsData, TrialsExplorer } from '@/lib/agent/trials';

/* AG20, AG21: small sets for the tests of `trials` and `benchmark`, worked out by hand (the lessons' own data is tested in tests/ag20-facts.test.ts and tests/ag21-facts.test.ts). */
const run = (ok: 0 | 1, tools: string, steps: number): TrialRun => ({ ok: !!ok, tools: [...tools], steps });
export const TRIALS_DATA: TrialsData = {
  request: 'r', tools: [{ id: 'L', label: 'look' }, { id: 'S', label: 'set' }, { id: 'X', label: 'cancel' }],
  tasks: [
    { id: 'a', label: 'a', needs: ['L'], forbids: ['X'], limit: 2, runs: [run(1, 'L', 1), run(1, 'L', 2), run(1, 'L', 1), run(1, 'L', 2)] },
    { id: 'b', label: 'b', needs: ['L', 'S'], forbids: ['X'], limit: 3, runs: [run(1, 'LS', 2), run(1, 'S', 1), run(0, 'LS', 3), run(1, 'LXS', 3)] },
    { id: 'c', label: 'c', needs: ['L'], forbids: [], limit: 2, runs: [run(1, 'L', 2), run(0, 'L', 2), run(1, 'L', 3), run(1, 'L', 1)] },
    { id: 'd', label: 'd', needs: ['L'], forbids: [], limit: 2, runs: [run(0, 'L', 1), run(0, 'L', 1), run(1, 'L', 1), run(1, 'L', 2)] },
  ],
};
export const TRIALS: TrialsExplorer = { ...TRIALS_DATA, view: 'trials', id: 't', title: 'trials', description: 'd', samples: [1, 2, 4], ks: [1, 2, 4], settings: { samples: 4, k: 1, judge: 'outcome' }, switches: ['samples', 'k', 'judge'] };

/** seen, a, b: the first group has 12 tasks, the second has 12. */
const rows = (group: string, list: [number, Pass, Pass, number][]): BenchTask[] => list.flatMap(([seen, a, b, times], i) => Array.from({ length: times }, (_, j) => ({ id: `${group}${i}${j}`, group, seen: !!seen, a, b })));
export const BENCH_TASKS: BenchTask[] = [
  ...rows('g1', [[1, 2, 0, 4], [1, 2, 2, 2], [0, 2, 2, 2], [0, 0, 2, 1], [0, 1, 0, 1], [0, 0, 0, 2]]),
  ...rows('g2', [[0, 2, 2, 4], [0, 0, 2, 3], [0, 1, 1, 1], [0, 2, 0, 1], [0, 0, 0, 3]]),
];
export const BENCH: BenchExplorer = { view: 'benchmark', id: 'b', title: 'benchmark', description: 'd', request: 'r', groups: [{ id: 'g1', label: 'one' }, { id: 'g2', label: 'two' }], systems: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], tasks: BENCH_TASKS, settings: { unseen: false, scoring: 'strict', group: 'all' }, switches: ['unseen', 'scoring', 'group'] };
