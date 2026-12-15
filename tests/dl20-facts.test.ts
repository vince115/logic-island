import { describe, expect, it } from 'vitest';
import { DL20 } from '@/content/curriculum/content/DL20';
import type { WindowExplorer } from '@/lib/ml/sequential';
import { cutWindows, splitWindows, type WindowSpec } from '@/lib/ml/windows';

/* DL20's prose against the page's own windows. The dl-python job runs the programs. */
const text = JSON.stringify(DL20), x = (id: string) => DL20.ml!.explorers.find(e => e.id === id) as WindowExplorer, says = (part: string) => expect(text).toContain(part);
const { values } = x('dl20-x-cut').series, week: WindowSpec = { size: 7, ahead: 1, stride: 1 }, later = { ...week, ahead: 3 }, share = 0.25, n = values.length;

describe('DL20 says what the page computes', () => {
  it('forty-two days from a Monday, the weekends busy, and as many windows as the text has', () => {
    expect(n).toBe(42); for (let i = 0; i < n; i += 7) expect(Math.min(...values.slice(i + 5, i + 7))).toBeGreaterThan(Math.max(...values.slice(i, i + 5)));
    expect([week, { ...week, stride: 7 }].map(w => cutWindows(n, w).length)).toEqual([35, 5]); says('42 − 7 − 1 ＋ 1 ＝ 35 筆'); says('換成每次移 7 天，只剩 5 筆');
  });
  it('a random split leaks, one by time does not; the inputs out of the past are another number', () => {
    const s = x('dl20-x-split').split!, random = splitWindows(n, week, { way: 'random', share, seed: s.seed }), time = splitWindows(n, week, { way: 'time', share, gap: 0 }); expect(s.share).toBe(share);
    expect([random.held, random.leaked]).toEqual([9, 8]); says('9 筆驗證裡有 8 筆的答案，訓練時已經看過'); expect([time.held, time.leaked, time.past]).toEqual([11, 0, 7]); says('11 筆驗證的答案全部是新的，洩漏變成 0'); says('有 7 筆驗證的輸入');
    // "Almost always" where windows overlap: every start but a rare one, and never by time.
    for (let seed = 0; seed < 50; seed++) expect(splitWindows(n, week, { way: 'random', share, seed }).leaked, `${seed}`).toBeGreaterThan(4);
  });
  it('three days ahead: two windows on neither side, no leak without a gap, and a gap that takes three more', () => {
    const at = (gap: number) => splitWindows(n, later, { way: 'time', share, gap }), none = at(0), three = at(3); expect([none.train, none.held, none.unused, none.leaked, none.cut]).toEqual([22, 9, 2, 0, 31]); says('照時間分，22 筆訓練、9 筆驗證，2 筆跨過分界的不用，答案洩漏還是 0');
    expect([three.train, three.held, three.leaked]).toEqual([22, 6, 0]); says('空 3 天之後，驗證剩下 6 筆'); says('前 31 天屬於訓練期間，後 11 天用來驗證'); expect(x('dl20-x-later').split!.gaps).toEqual([0, 3]);
    const all = cutWindows(n, later); expect([all[21], all[24]]).toEqual([{ from: 21, answer: 28 }, { from: 24, answer: 31 }]); says('第 22 筆看第 22 到 28 天，猜第 29 到 31 天'); says('第 25 到 31 筆的輸入還有第 31 天以前的日子，共 7 筆');
  });
  it('the wrong answers are what the mistakes give', () => {
    const [counts, split] = DL20.ml!.exercises; if (counts.kind !== 'table' || split.kind !== 'table') throw new Error('tables');
    const number = [week, later, { ...week, stride: 7 }].map(w => cutWindows(n, w).length), tenth = cutWindows(n, week)[9];
    expect(counts.mistakes.map(m => m.answer)).toEqual([{ one: `${number[0] - 1}`, three: `${number[1] - 1}`, week: `${number[2] - 1}`, tenth: `${values[tenth.answer]}` }, { one: `${number[0]}`, three: `${number[1]}`, week: `${number[2]}`, tenth: `${values[tenth.answer - 1]}` }]);
    const s = splitWindows(n, later, { way: 'time', share, gap: 0 }); expect(split.mistakes[0].answer).toEqual({ train: `${s.train}`, held: `${s.held}`, unused: `${s.unused}`, leaked: `${s.past}`, past: `${s.past}` });
    // The two that cross the cut put into training: what training has then seen, place by place.
    const all = cutWindows(n, later), train = all.filter((_, i) => s.parts[i] !== 'held'), held = all.filter((_, i) => s.parts[i] === 'held'), seen = new Set(train.flatMap(w => Array.from({ length: 10 }, (_, i) => w.from + i))), has = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i).some(p => seen.has(p));
    expect(split.mistakes[1].answer).toEqual({ train: `${train.length}`, held: `${held.length}`, unused: '0', leaked: `${held.filter(w => has(w.answer, 3)).length}`, past: `${held.filter(w => has(w.from, 7)).length}` });
  });
});
