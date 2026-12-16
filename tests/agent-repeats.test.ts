import { describe, expect, it } from 'vitest';
import { chainOf, countChances, fewest, majority, repeatsProblems, type ChainExplorer, type VoteExplorer } from '@/lib/agent/repeats';
import { CHAIN as chain, VOTE as vote } from './support/agent-fixture';

/* AE6 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): asking many times and taking the majority, and a chain of reasoning checked step by step. */

describe('the majority of many answers', () => {
  it('is what counting every possible outcome gives', () => {
    for (const n of vote.counts.filter(n => n <= 9)) for (const p of vote.chances) {
      let right = 0;
      for (let bits = 0; bits < 2 ** n; bits++) { const good = [...Array(n).keys()].filter(i => bits >> i & 1).length; if (good > n / 2) right += p ** good * (1 - p) ** (n - good); }
      expect(majority(p, n), `${p} ${n}`).toBeCloseTo(right, 12);
    }
  });
  it('gives the numbers of AG0 §6: more answers help above one half and harm below it', () => {
    const percent = (p: number) => vote.counts.map(n => (majority(p, n) * 100).toFixed(1));
    expect(percent(0.4)).toEqual(['40.0', '35.2', '31.7', '26.7', '21.3']); expect(percent(0.6)).toEqual(['60.0', '64.8', '68.3', '73.3', '78.7']); expect(percent(0.8)).toEqual(['80.0', '89.6', '94.2', '98.0', '99.6']);
    for (const n of vote.counts) expect(majority(0.5, n)).toBeCloseTo(0.5, 12);
  });
  it('the chances of each count add up to 1, and those above half are the majority', () => {
    for (const n of vote.counts) { const all = countChances(0.6, n); expect(all).toHaveLength(n + 1); expect(all.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12); expect(all.slice((n + 1) / 2).reduce((a, b) => a + b, 0)).toBeCloseTo(majority(0.6, n), 12); }
  });
  it('gains nothing when every answer makes the same mistake', () => {
    expect(majority(0.6, 15, 1)).toBeCloseTo(0.6, 12); expect(majority(0.6, 5, 0.5)).toBeCloseTo((0.6 + majority(0.6, 5)) / 2, 12);
    expect(countChances(0.6, 3, 1).map(c => Number(c.toFixed(12)))).toEqual([0.4, 0, 0, 0.6]); expect(countChances(0.6, 9, 0.5).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12); expect(countChances(0.6, 1, 0.5).map(c => Number(c.toFixed(12)))).toEqual([0.4, 0.6]);
  });
  it('finds the fewest answers that reach a target, or none', () => { expect(fewest(vote, 0.8, 0.9)).toBe(5); expect(fewest(vote, 0.8, 0.8)).toBe(1); expect(fewest(vote, 0.4, 0.5)).toBeUndefined(); });
});

const steps = (id: string, tool = false) => chainOf(chain, id, tool).steps.map(s => s.verdict);
describe('a chain of reasoning', () => {
  it('finds the first wrong step, and what only carries it on', () => {
    expect(steps('right').every(v => v === 'right')).toBe(true);
    expect(steps('sum')).toEqual(['right', 'right', 'right', 'right', 'sum', 'right', 'carried']); expect(steps('made-up')).toEqual(['right', 'right', 'right', 'made-up', 'carried', 'right', 'carried']);
    expect(['right', 'sum', 'made-up', 'left-out'].map(id => chainOf(chain, id, false).first)).toEqual([undefined, 5, 4, undefined]);
  });
  it('a number of the question written down wrong is not a made-up one', () => {
    const misread = { ...chain, chains: [chain.chains[0], { ...chain.chains[0], id: 'm', steps: [{ kind: 'take' as const, text: 'b', fact: 'books', says: 4 }, ...chain.chains[0].steps.slice(1)] }] };
    expect(chainOf(misread, 'm', false).steps[0].verdict).toBe('misread');
  });
  it('tells what the question gave and nobody used', () => { expect(chainOf(chain, 'left-out', false).unused.map(f => f.id)).toEqual(['member']); expect(chainOf(chain, 'made-up', false).unused.map(f => f.id)).toEqual(['days']); expect(chainOf(chain, 'sum', false).unused).toEqual([]); });
  it('a calculator mends the sums and nothing else', () => {
    const answers = (tool: boolean) => chain.chains.map(c => [chainOf(chain, c.id, tool).answer, chainOf(chain, c.id, tool).right]);
    expect(answers(false)).toEqual([[144, true], [136, false], [120, false], [180, false]]); expect(answers(true)).toEqual([[144, true], [144, true], [120, false], [180, false]]);
    expect(steps('sum', true).every(v => v === 'right')).toBe(true);
  });
  it('does not find a wrong sum where only the binary fraction is off', () => {
    const tenth = { ...chain, facts: [{ id: 'a', label: 'a', value: 0.1 }, { id: 'b', label: 'b', value: 0.2 }], chain: 'x', chains: [{ id: 'x', label: 'x', sure: 's', steps: [{ kind: 'take' as const, text: 'a', fact: 'a', says: 0.1 }, { kind: 'take' as const, text: 'b', fact: 'b', says: 0.2 }, { kind: 'work' as const, text: 'c', a: 1, op: '+' as const, b: 2, says: 0.3 }] }] };
    expect(chainOf(tenth, 'x', false).right).toBe(true); expect(chainOf(tenth, 'x', true).answer).toBe(0.3);
  });
});
describe('data that shows nothing is refused', () => {
  const badVote = (over: Partial<VoteExplorer>) => repeatsProblems({ ...vote, ...over }).join('; '), badChain = (over: Partial<ChainExplorer>) => repeatsProblems({ ...chain, ...over }).join('; ');
  it('the examples themselves are sound', () => { expect([...repeatsProblems(vote), ...repeatsProblems(chain)]).toEqual([]); });
  it('votes', () => {
    expect(badVote({ counts: [1, 4] })).toContain('odd'); expect(badVote({ count: 7 })).toContain('shown first'); expect(badVote({ chances: [0.6, 0.8] })).toContain('below one half'); expect(badVote({ chances: [0.4, 1.2], chance: 0.4 })).toContain('between 0 and 1'); expect(badVote({ tokens: 0 })).toContain('tokens');
  });
  it('chains', () => {
    expect(badChain({ chain: 'z' })).toContain('no chain z'); expect(badChain({ chains: chain.chains.slice(1), chain: 'sum' })).toContain('no chain is right'); expect(badChain({ chains: chain.chains.slice(0, 1), chain: 'right' })).toContain('at least 2 chains');
    const [right, ...rest] = chain.chains, with_ = (s: typeof right.steps[number]) => ({ chains: [{ ...right, steps: [...right.steps, s] }, ...rest] });
    expect(badChain(with_({ kind: 'work', text: 'x', a: 8, op: '+', b: 1, says: 1 }))).toContain('uses a step that is not before it'); expect(badChain(with_({ kind: 'take', text: 'x', fact: 'fly', says: 1 }))).toContain('no fact fly');
    expect(badChain({ chains: [right, { ...right, id: 'again' }], chain: 'again' })).toContain('every chain is right');
  });
});
