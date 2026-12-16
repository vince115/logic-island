import { describe, expect, it } from 'vitest';
import { CACHE_ORDERS, cacheParts, cacheProblems, cacheShare, cachedRuns, factsIn, firstOver, historyProblems, pairsOf, requestAt, sentUpTo, shared, STRATEGIES, tokensIn, type CacheExplorer, type HistoryExplorer } from '@/lib/llm/context';

/* ENG-LLM-E: what is sent again, what is left out, and what a cache reads. */
const x: HistoryExplorer = {
  view: 'history', id: 'h', title: 't', description: 'd', system: 'SS',
  turns: [{ user: 'red cat', answer: 'ok 1' }, { user: 'blue dog', answer: 'ok 2' }, { user: 'tall man', answer: 'ok 3' }, { user: 'the dog?', answer: 'ok 4' }],
  facts: [{ text: 'red', label: 'red', turn: 1 }, { text: 'blue', label: 'blue', turn: 2 }],
  summaries: [{ upTo: 2, text: 'red' }], recent: 1, limits: [40, 80], limit: 40, reserve: 5, strategy: 'all',
};
describe('the history', () => {
  it('counts characters, and the pairs of neighbours inside words', () => {
    expect(tokensIn('說 A😀')).toBe(4); expect([...pairsOf('教室的，鑰匙 B12')]).toEqual(['教室', '室的', '鑰匙', 'b1', '12']); expect(shared('the dog?', x.turns[1])).toBe(2); expect(shared('the dog?', x.turns[0])).toBe(0);
  });
  it('each strategy leaves out something else', () => {
    // 35 may be sent: 2 + 8 for the rules and the question leave 25 of 11 + 12 + 12.
    const at = (s: typeof STRATEGIES[number], limit?: number) => requestAt(x, 4, s, limit);
    expect(at('all')).toMatchObject({ kept: [1, 2, 3], input: 45, budget: 35, fits: false }); expect(at('truncate')).toMatchObject({ kept: [2, 3], history: 24, input: 34, fits: true });
    expect(at('summary')).toMatchObject({ kept: [3], summarized: 3, input: 25, fits: true }); expect(at('search')).toMatchObject({ kept: [2, 3], fits: true });
    expect(STRATEGIES.map(s => factsIn(x, at(s)).map(f => f.text))).toEqual([['red', 'blue'], ['blue'], ['red'], ['blue']]);
    for (const s of STRATEGIES) expect(at(s, 80)).toMatchObject({ kept: [1, 2, 3], input: 45, fits: true });
    expect([firstOver(x), firstOver(x, 80)]).toEqual([4, 0]); expect(() => requestAt(x, 5, 'all')).toThrow('no turn 5');
  });
  it('a turn that does not fit stops the search backwards, and a request too long is not counted', () => {
    const long = { ...x, turns: [x.turns[0], { user: 'x'.repeat(20), answer: 'ok 2' }, x.turns[2], x.turns[3]] }; expect(requestAt(long, 4, 'truncate').kept).toEqual([3]);
    // By hand: 2 + 7, then the first pair and 8 more, then two pairs, then three.
    expect(sentUpTo(x, 4, 'all', 80)).toBe(9 + 21 + 33 + 45); expect(sentUpTo(x, 4, 'all')).toBe(9 + 21 + 33); expect(sentUpTo(x, 4, 'truncate')).toBe(9 + 21 + 33 + 34);
  });
  it('a strategy never sends more than may be sent, whatever the sizes', () => {
    let seed = 5; const next = (n: number) => (seed = (seed * 1103515245 + 12345) % 2 ** 31) % n;
    for (let k = 0; k < 300; k++) {
      const turns = Array.from({ length: 6 }, () => ({ user: 'ab cd ef'.repeat(1 + next(3)), answer: 'y'.repeat(1 + next(20)) })), h = { ...x, turns, summaries: [{ upTo: 1 + next(4), text: 'z'.repeat(1 + next(9)) }], recent: 1 + next(3) }, limit = 40 + next(120);
      for (const s of STRATEGIES.slice(1)) { const r = requestAt(h, 6, s, limit); if (r.system + r.question <= r.budget) expect(r.fits, `${k} ${s}`).toBe(true); expect(r.kept).toEqual([...new Set(r.kept)].sort((a, b) => a - b)); expect(r.input).toBe(r.system + r.summarized + r.history + r.question); }
    }
  });
  it('refuses a conversation that shows nothing', () => {
    const bad = (over: Partial<HistoryExplorer>) => historyProblems({ ...x, ...over }).join('; '); expect(historyProblems(x)).toEqual([]);
    expect(bad({ turns: x.turns.slice(0, 2) })).toContain('3 to 12 turns'); expect(bad({ limit: 41 })).toContain('41 is not offered'); expect(bad({ reserve: 3 })).toContain('longer than what is kept free'); expect(bad({ summaries: [{ upTo: 2, text: 'r'.repeat(30) }] })).toContain('not shorter');
    expect(bad({ summaries: [{ upTo: 4, text: 'red' }] })).toContain('no turns for the summary'); expect(bad({ facts: [{ text: 'red', label: 'r', turn: 2 }] })).toContain('not said in turn 2'); expect(bad({ facts: [{ text: 'dog', label: 'd', turn: 2 }] })).toContain('always sent');
    expect(bad({ limit: 80 })).toContain('nothing is left out'); expect(bad({ summaries: [{ upTo: 2, text: 'red, blue' }] })).toContain('blue: the strategies do not differ'); expect(bad({ summaries: [] })).toContain('no summary makes turn 4 fit'); expect(bad({ facts: [{ text: 'tall', label: 't', turn: 3 }] })).toContain('do not differ');
  });
});
describe('the cache', () => {
  const c: CacheExplorer = { view: 'cache', id: 'c', title: 't', description: 'd', stable: { label: 's', tokens: 100 }, changing: { label: 'c', tokens: 5 }, turns: Array.from({ length: 5 }, () => ({ user: 10, answer: 20 })), window: 2, write: 1.25, read: 0.1, order: 'front' };
  it('only what is the same from the very beginning is read', () => {
    expect(CACHE_ORDERS.map(o => cachedRuns(c, o).map(r => r.hit))).toEqual([[0, 0, 0, 0, 0], [0, 110, 140, 170, 200], [0, 110, 140, 100, 100]]);
    expect(cachedRuns(c, 'end')[1]).toMatchObject({ input: 145, hit: 110, cost: 110 * 0.1 + 35 * 1.25 }); expect(cacheShare(c, 'front')).toBeCloseTo(125, 9); expect(() => cacheParts(c, 6, 'end')).toThrow('no turn 6');
  });
  it('the same numbers from the letters of each prompt, one by one', () => {
    const letters = (turn: number, o: typeof CACHE_ORDERS[number]) => cacheParts(c, turn, o).flatMap(p => Array.from({ length: p.tokens }, () => p.key));
    for (const o of CACHE_ORDERS) for (const r of cachedRuns(c, o).slice(1)) { const a = letters(r.turn - 1, o), b = letters(r.turn, o); let same = 0; while (same < b.length && a[same] === b[same]) same++; expect([b.length, same], `${o} ${r.turn}`).toEqual([r.input, r.hit]); }
  });
  it('refuses sizes and prices that show nothing', () => {
    const bad = (over: Partial<CacheExplorer>) => cacheProblems({ ...c, ...over }).join('; '); expect(cacheProblems(c)).toEqual([]);
    expect(bad({ window: 4 })).toContain('never leaves a turn out'); expect(bad({ read: 1 })).toContain('cheaper'); expect(bad({ stable: { label: 's', tokens: 0 } })).toContain('above 0'); expect(bad({ turns: [] })).toContain('3 to 12 turns');
  });
});
