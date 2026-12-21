import type { CostData, CostExplorer } from '@/lib/agent/cost';

/*
 * AG23: a small task that can be worked out by hand. Prices are points for 1,000 tokens; a cache hit costs 10% and a write 125% of an input token; speeds are
 * milliseconds for 1,000 tokens. The big model: input 100, output 500 points; reads 1,000 ms, reads from the cache 100 ms, writes 10,000 ms.
 * The small one: input 40, output 200 points; 500, 100 and 4,000 ms.
 */
export const COST_DATA: CostData = {
  request: 'answer three things',
  model: {
    base: 1000, read: 10, write: 125, ttl: 60,
    tiers: {
      big: { label: 'big', price: { input: 100, output: 500 }, speed: { read: 1000, cached: 100, write: 10000 } },
      small: { label: 'small', price: { input: 40, output: 200 }, speed: { read: 500, cached: 100, write: 4000 } },
    },
  },
  tools: [
    { id: 'a', label: 'look up a', seconds: 2, tokens: 300, parallel: true },
    { id: 'b', label: 'look up b', seconds: 4, tokens: 200, parallel: true },
    { id: 'w', label: 'write w', seconds: 3, tokens: 100, parallel: false },
    { id: 'slow', label: 'ask somebody', seconds: 75, tokens: 100, parallel: true },
  ],
  cases: [
    { id: 'one', label: 'one call', request: 200, steps: [{ id: 's1', label: 'answer', writes: 100, tools: [] }] },
    { id: 'two', label: 'look it up, then answer', request: 200, steps: [{ id: 's1', label: 'look', writes: 100, tools: ['a'] }, { id: 's2', label: 'answer', writes: 200, tools: [] }] },
    {
      id: 'hard', label: 'two lookups, a write, a hard answer', request: 200,
      steps: [{ id: 's1', label: 'look', writes: 100, tools: ['a', 'b'] }, { id: 's2', label: 'decide', writes: 100, tools: ['w'], hard: true }, { id: 's3', label: 'answer', writes: 200, tools: [] }],
    },
    { id: 'wait', label: 'somebody has to answer', request: 200, steps: [{ id: 's1', label: 'ask', writes: 100, tools: ['slow'] }, { id: 's2', label: 'answer', writes: 100, tools: [] }] },
  ],
};
export const COST: CostExplorer = {
  ...COST_DATA, view: 'cost', id: 'cost', title: 'a task', description: 'd', case: 'hard',
  settings: { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: 8, budget: 1500 }, switches: ['cache', 'pick', 'tools', 'check', 'limits'], rounds: [2, 3, 5, 8], budgets: [200, 500, 800, 1500],
};
