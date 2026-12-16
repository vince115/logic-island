import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { average, beam, beamProblems, probability, punished, ranked, repeat, repeatProblems, type Sentence } from '@/lib/llm/decoder';
import { contextFor, generate, logitsOf, softmax, type ToyModel } from '@/lib/llm/sampling';
import { mulberry32 } from '@/lib/llm/prng';

// Greedy takes 甲 (0.6) and ends at 0.6 × 0.4 = 0.24; 乙 丁 is 0.4 × 0.9 = 0.36.
const model: ToyModel = { end: '。', contexts: [
  { context: [], candidates: [{ token: '甲', probability: 0.6 }, { token: '乙', probability: 0.4 }] },
  { context: ['甲'], candidates: [{ token: '丙', probability: 0.4 }, { token: '丁', probability: 0.35 }, { token: '戊', probability: 0.25 }] },
  { context: ['乙'], candidates: [{ token: '丁', probability: 0.9 }, { token: '丙', probability: 0.1 }] },
  ...['丙', '丁', '戊'].map(t => ({ context: [t], candidates: [{ token: '。', probability: 0.999 }, { token: '甲', probability: 0.001 }] })),
] };
/** Every sentence of at most `most` tokens, one by one: a way of its own to the best. */
function everything(m: ToyModel, most: number): Sentence[] {
  const out: Sentence[] = [], walk = (tokens: string[], p: number) => { if (tokens[tokens.length - 1] === m.end) { out.push({ tokens, score: Math.log(p), done: true }); return; } if (tokens.length === most) return;
    const c = contextFor(m, tokens)!.candidates, shares = softmax(logitsOf(c)); c.forEach((x, i) => walk([...tokens, x.token], p * shares[i])); };
  walk([], 1); return out.sort((a, b) => b.score - a.score);
}

it('uses only arithmetic that is the same in every browser', () => {
  expect(readFileSync('src/lib/llm/decoder.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/Math\.(exp|log|pow|random|sin|cos|tan)|\*\*/);
});
describe('beam search', () => {
  it('by hand: width 2 finds the likelier sentence that greedy passes by', () => {
    const one = beam(model, [], 1, 8), two = beam(model, [], 2, 8);
    expect(one.kept[0].tokens).toEqual(['甲', '丙', '。']); expect(probability(one.kept[0])).toBeCloseTo(0.24 * 0.999, 12); expect([one.asked, two.asked]).toEqual([3, 5]);
    expect(two.kept.map(s => s.tokens.join(''))).toEqual(['乙丁。', '甲丙。']); expect(probability(two.kept[0])).toBeCloseTo(0.36 * 0.999, 12); expect(average(two.kept[0])).toBeCloseTo(Math.log(0.36 * 0.999) / 3, 12);
    expect(two.steps[1].all.map(s => [s.tokens.join(''), s.kept, s.from])).toEqual([['乙丁', true, 1], ['甲丙', true, 0], ['甲丁', false, 0], ['甲戊', false, 0], ['乙丙', false, 1]]);
  });
  it('width 1 is greedy decoding, and a wide one finds the best of every sentence', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const next = mulberry32(seed), words = ['a', 'b', 'c', '.'], m: ToyModel = { end: '.', contexts: [[], ['a'], ['b'], ['c'], ['a', 'b'], ['c', 'a']].map(context => ({ context, candidates: words.map(token => ({ token, logit: 4 * next() - 2 + (token === '.' ? 1 : 0) })) })) };
      const greedy = generate(m, [], { temperature: 0 }, 1, 6), one = beam(m, [], 1, 6); expect(one.kept[0].tokens).toEqual(greedy.tokens);
      const all = everything(m, 5), wide = beam(m, [], 4 ** 5, 5); expect(wide.kept.find(s => s.done)!.tokens).toEqual(all[0].tokens); expect(wide.kept.find(s => s.done)!.score).toBeCloseTo(all[0].score, 10);
    }
  });
  it('a finished sentence stays only while it scores among the best', () => {
    const m: ToyModel = { end: '。', contexts: [{ context: [], candidates: [{ token: '。', probability: 0.3 }, { token: '好', probability: 0.7 }] }, { context: ['好'], candidates: [{ token: '。', probability: 0.9 }, { token: '好', probability: 0.1 }] }] };
    const { kept, asked } = beam(m, [], 2, 6); expect(kept.map(s => s.tokens.join(''))).toEqual(['好。', '。']); expect(asked).toBe(2);
    expect(ranked(kept, 'average').map(s => s.tokens.join(''))).toEqual(['好。', '。']);
  });
  it('the average can put a longer sentence first', () => {
    const short: Sentence = { tokens: ['x', '.'], score: -1, done: true }, long: Sentence = { tokens: ['x', 'y', 'z', '.'], score: -1.2, done: true };
    expect(ranked([long, short], 'total')[0]).toBe(short); expect(ranked([short, long], 'average')[0]).toBe(long);
  });
  it('refuses ties, no end and what is not recorded', () => {
    expect([1, 2].flatMap(w => beamProblems(model, [], w, 8))).toEqual([]); expect(beamProblems(model, [], 5, 8)).not.toEqual([]); expect(beamProblems(model, [], 2, 2)).toContain('it does not end');
    expect(beamProblems({ end: '。', contexts: [{ context: [], candidates: [{ token: '。', logit: 1 }, { token: '好', logit: 1 }] }] }, [], 1, 4)[0]).toContain('score the same');
    expect(beamProblems({ end: '。', contexts: [{ context: ['x'], candidates: [{ token: '。', logit: 1 }, { token: '好', logit: 0 }] }] }, [], 1, 4)[0]).toContain('nothing is recorded');
  });
});

describe('the repetition penalty and stop sequences', () => {
  // 很 → 好 (2) → 很 (1.5) → 好 …, over and over; the others are 吃 (1.2) and the end (0.5).
  const loop: ToyModel = { end: '<end>', contexts: [
    { context: ['很'], candidates: [{ token: '好', logit: 2 }, { token: '吃', logit: 1.2 }, { token: '<end>', logit: -1 }] },
    { context: ['好'], candidates: [{ token: '很', logit: 1.5 }, { token: '<end>', logit: 0.9 }, { token: '吃', logit: -0.5 }] },
    { context: ['吃'], candidates: [{ token: '<end>', logit: 3 }, { token: '很', logit: 0 }] },
  ] };
  it('without it the words go round; with it they end, by hand', () => {
    expect(repeat(loop, ['很'], { penalty: 1, stops: [], most: 6 })).toMatchObject({ text: '好很好很好很', stop: 'most' });
    const r = repeat(loop, ['很'], { penalty: 2, stops: [], most: 6 }); expect(r).toMatchObject({ text: '好', stop: 'end' }); expect(r.steps).toHaveLength(2);
    const row = r.steps[1].rows[0]; expect([row.token, row.seen, row.before, row.after]).toEqual(['很', true, 1.5, 0.75]);
    const e = [0.75, 0.9, -0.5].map(Math.exp), z = e[0] + e[1] + e[2]; r.steps[1].rows.forEach((x, i) => expect(x.share).toBeCloseTo(e[i] / z, 12)); expect(r.steps[1].chosen).toBe(1);
  });
  it('above 0 divides, below 0 multiplies: always less likely; 1 changes nothing', () => {
    expect([punished(2, 1.25), punished(-2, 1.25), punished(0, 2)]).toEqual([1.6, -2.5, 0]); for (const v of [-3, -0.1, 0.1, 3]) { expect(punished(v, 1.3)).toBeLessThan(v); expect(punished(v, 1)).toBe(v); }
    for (const s of repeat(loop, ['很'], { penalty: 1, stops: [], most: 6 }).steps) for (const r of s.rows) expect(r.share).toBe(r.plain);
  });
  it('a stop sequence across two tokens ends the text before it', () => {
    expect(repeat(loop, ['很'], { penalty: 1, stops: ['好很'], most: 6 })).toMatchObject({ text: '', stop: 'stop', by: '好很' });
    const r = repeat(loop, ['很'], { penalty: 1, stops: ['很好很'], most: 6 }); expect([r.text, r.stop, r.steps.length, r.steps[3].text]).toEqual(['好', 'stop', 4, '好很好很']);
    expect(repeat(loop, ['很'], { penalty: 1, stops: ['沒有'], most: 3 }).stop).toBe('most');
  });
  it('refuses a tie, an empty stop and a penalty below 1', () => {
    expect(repeatProblems(loop, ['很'], { penalty: 2, stops: [], most: 6 })).toEqual([]); expect(repeatProblems(loop, ['很'], { penalty: 2 / 1.2, stops: [], most: 6 })[0]).toContain('score the same');
    for (const bad of [{ penalty: 0.5, stops: [], most: 4 }, { penalty: 1, stops: [''], most: 4 }, { penalty: 1, stops: [], most: 0 }]) expect(repeatProblems(loop, ['很'], bad)).not.toEqual([]);
    expect(repeatProblems(loop, ['很'], { penalty: 1, stops: [], most: 99 })).not.toEqual([]);
  });
});
