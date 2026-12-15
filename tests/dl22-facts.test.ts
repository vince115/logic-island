import { describe, expect, it } from 'vitest';
import { DL22 } from '@/content/curriculum/content/DL22';
import { shownSmall } from '@/lib/ml/chart';
import { examined, FIXES, ILLS, treated, visit, type Ill } from '@/lib/ml/clinic';
import { keptRows, shapeOfRows, type ClinicExplorer, type TrainingExplorer } from '@/lib/ml/learn';
import { drawNet, train } from '@/lib/ml/train';

/* DL22's prose against the page's own training: the numbers at seed 1, and what it says of signs from 16 seeds. The page shows four digits, the text two. */
const two = (v: number) => v.toFixed(2);
const text = JSON.stringify(DL22), ml = DL22.ml!, says = (part: string) => expect(text).toContain(part), STARTS = Array.from({ length: 16 }, (_, i) => i + 1);
const clinics = ml.explorers.filter(e => e.type === 'clinic') as ClinicExplorer[], [jumps, flat, practice] = clinics, curves = ml.explorers[0] as TrainingExplorer, { spec, test } = jumps, names = ['a', 'b'];
const rows = keptRows(jumps, ml.datasets[0], jumps.held), see = (ill: Ill | 'healthy', seed = 1) => visit(names, rows, { ...spec, seed }, ill), few = (ill: Ill | 'healthy', seed = 1) => examined(names, rows, { ...spec, seed }, ill, test.rows, test.passes)[test.passes];
const learn = (hidden: number[], rate: number, seed = 1) => { const { epochs, batches } = curves.choices, t = train(drawNet(shapeOfRows(names, hidden, 'relu'), 'he', seed), rows.learned, 'entropy', { rate, batch: batches[0], epochs, seed }, rows.held); t.go(Infinity); return t; };

describe('the two curves', () => {
  it('the large network learns by heart, the small one cannot learn, and the rates', () => {
    const { hidden, rates, epochs, seed } = curves.choices; expect([hidden, rates, epochs, seed]).toEqual([[[16, 16], [1]], [0.1, 0.005, 5], 300, 1]);
    const big = learn([16, 16], 0.1), low = Math.min(...big.held); expect([two(big.losses[300]), two(low), big.held.indexOf(low), two(big.held[300])]).toEqual(['0.02', '0.30', 52, '0.41']); says('訓練損失一路降到 0.02，驗證損失卻在第 52 輪降到 0.3 之後就往回走，最後是 0.41');
    const one = learn([1], 0.1); expect([one.losses[300], one.held[300]].map(two)).toEqual(['0.43', '0.42']); says('訓練損失停在 0.43，驗證損失是 0.42');
    const slow = learn([16, 16], 0.005).losses; expect(two(slow[300])).toBe('0.30'); expect(slow[300]).toBeLessThan(slow[280]); expect(slow[280]).toBeLessThan(slow[260]); const fast = learn([16, 16], 5); expect(two(fast.losses[300])).toBe('0.69'); says('學習率 5 停在 0.69');
  });
  it('from 16 seeds the validation loss ends above its own lowest', () => { for (const seed of STARTS) { const { held } = learn([16, 16], 0.1, seed); expect(held[300], `${seed}`).toBeGreaterThan(Math.min(...held) * 1.02); } says('每一次的驗證損失最後都比它自己的最低點高'); });
});
describe('the patients', () => {
  it('are those the text tells of', () => { expect(clinics.map(c => c.patients.map(p => `${p.name} ${p.ill}`))).toEqual([['甲 uncleared', '乙 big', '正常 healthy'], ['丙 raw', '丁 zero'], ['戊 small', '己 few', '庚 labels']]); for (const c of clinics) expect([c.spec, c.test, c.held]).toEqual([spec, test, jumps.held]); expect([spec.epochs, spec.seed, test.rows, test.passes]).toEqual([60, 1, 8, 400]); });
  it('the numbers at seed 1', () => {
    expect([see('uncleared').lengths[59], see('big').lengths[59], see('healthy').lengths[59]].map(two)).toEqual(['32.49', '0.20', '0.38']); says('到第 60 輪是 32.5'); says('乙的第 60 輪只有 0.2，和正常的 0.38 差不多');
    expect(few('uncleared')).toBeLessThan(1e-9); says('甲的損失是 0，通過了'); for (const ill of ['raw', 'zero'] as const) { expect(two(see(ill).losses[60])).toBe('0.69'); expect(see(ill).still).toBe(8); expect(few(ill)).toBeGreaterThan(0.5); } says('丙和丁的 8 個全都停住');
    expect(Math.floor(see('raw').lengths[0] / 1000)).toBe(7); expect(two(see('zero').lengths[0])).toBe('0.06'); says('丙是 7,000 多，丁只有 0.06'); expect(see('uncleared').jumps).toBeGreaterThan(5); expect(see('big').jumps).toBeGreaterThan(5);
  });
  // A sign tells two patients apart only when their ranges do not meet; one test a seed, so that each has its own time.
  const signs: Record<string, number[]> = {}, note = (what: string, v: number) => (signs[what] ??= []).push(v);
  it.each(STARTS)('seed %i', seed => { for (const ill of ['healthy', ...ILLS] as const) { const v = see(ill, seed); note(`${ill} first`, v.lengths[0]); note(`${ill} last`, v.lengths[59]); note(`${ill} loss`, v.losses[60]); note(`${ill} held`, v.held[60]); note(`${ill} batch`, few(ill, seed)); note(`${ill} moved`, v.losses[10] - v.losses[60]); } });
  it('are told apart by what the text says tells them apart, from all 16 seeds', () => {
    const lo = (what: string) => Math.min(...signs[what]), hi = (what: string) => Math.max(...signs[what]); expect(signs['raw first']).toHaveLength(16);
    expect([lo('uncleared last') > 6, hi('big last') < 1]).toEqual([true, true]); says('甲的最後一輪都超過 6，乙的都不到 1'); expect(lo('raw first')).toBeGreaterThan(100 * hi('zero first'));
    // The practice: few learns its rows and not the others, small cannot learn 8 rows, labels stays high and, unlike few, learns little.
    expect([hi('few loss') < lo('healthy loss'), lo('few held') > hi('healthy held'), lo('small batch') > hi('labels batch'), lo('labels loss') > hi('healthy loss'), lo('labels loss') > hi('few loss')]).toEqual([true, true, true, true, true]);
  });
  it('only the one right fix changes a patient, and then it is the healthy one', () => { for (const ill of ILLS) { const hits = FIXES.filter(f => treated(ill, f) !== ill); expect(hits, ill).toHaveLength(1); expect(treated(ill, hits[0])).toBe('healthy'); } });
  it('the seven mistakes: what was changed, and the sign seen here at seed 1', () => {
    const row = (...cells: string[]) => says(JSON.stringify(cells)), { raw, big, small, few: rowsLeft } = spec.wrong; expect(ILLS).toHaveLength(7);
    expect([rows.learned.length, spec.hidden, spec.rate, spec.batch, spec.epochs, spec.seed]).toEqual([48, [8], 0.1, 8, 60, 1]); says('每個訓練都用同樣的 48 列資料、8 個神經元、學習率 0.1、每批 8 列、練 60 輪，起始權重和順序都用種子 1');
    const v = Object.fromEntries(ILLS.map(i => [i, see(i)])) as Record<Ill, ReturnType<typeof see>>, end = (list: number[]) => two(list[list.length - 1]);
    row('甲：忘了清梯度', '每一步都加上之前所有的梯度', `第 60 輪的梯度長度是 ${v.uncleared.lengths[59].toFixed(1)}，正常是 ${end(see('healthy').lengths)}`);
    row('乙：學習率太大', `${spec.rate} 改成 ${big}`, `損失上升超過 0.1 的有 ${v.big.jumps} 次，但第 60 輪的梯度長度只有 ${v.big.lengths[59].toFixed(1)}`);
    // The learner is to find the other three: what was changed and its sign stand in the exercise's explanations, and nowhere before them.
    const which = ml.exercises[2]; if (which.kind !== 'classify') throw new Error('classify'); const why = which.items.map(i => i.why), prose = JSON.stringify([DL22.sections, DL22.examples, DL22.quiz]);
    const hidden = (k: number, ...parts: string[]) => { for (const part of parts) { expect(why[k]).toContain(part); expect(prose).not.toContain(part); } };
    hidden(0, `學習率從 ${spec.rate} 改成 ${small}`, `訓練損失只從 ${two(v.small.losses[0])} 降到 ${end(v.small.losses)}`);
    expect([raw.column, raw.times, raw.plus]).toEqual([2, 40, 1200]); row('丙：輸入沒有縮放', '窯溫差換回溫度計的讀數（× 40 ＋ 1,200）', '第 1 輪的梯度長度超過 7,000'); expect(v.raw.lengths[0]).toBeGreaterThan(7000);
    row('丁：權重全部從 0', '起始權重都設成 0', `第 1 輪的梯度長度只有 ${two(v.zero.lengths[0])}，損失停在 ${end(v.zero.losses)}`);
    hidden(2, '標籤用固定的亂數換了位置', `訓練損失停在 ${end(v.labels.losses)}，只練 8 列卻背得起來`); for (const seed of STARTS) expect(few('labels', seed)).toBeLessThan(0.2);
    hidden(1, `48 列只留前 ${rowsLeft} 列`, `訓練損失 ${end(v.few.losses)}，驗證損失卻有 ${end(v.few.held)}`);
  });
  it('observe, suppose, change one thing, check: the prediction about 甲 comes true, and only for the right change', () => {
    for (const step of ['觀察', '假設', '只改一個地方', '驗證']) says(`["${step}",`);
    expect(see('uncleared').lengths[59]).toBeGreaterThan(1); for (const f of FIXES) { const after = visit(names, rows, spec, treated('uncleared', f)); if (f === 'clear') { expect(two(after.lengths[59])).toBe('0.38'); expect(after.jumps).toBe(0); } else expect(after).toEqual(see('uncleared')); }
  });
  it('戊 still comes down at the end, 庚 hardly moves after pass 10', () => { const [e, g] = [see('small').losses, see('labels').losses]; expect(e[50] - e[60]).toBeGreaterThan(0.04); expect(g[0] - g[10]).toBeGreaterThan(0.5); expect(g[10] - g[60]).toBeLessThan(0.06); says('庚從第 10 輪起就幾乎不動'); });
});
describe('the exercises', () => {
  it('the wrong answers are what the mistakes give', () => {
    const [read, batch] = ml.exercises; if (read.kind !== 'table' || batch.kind !== 'table') throw new Error('tables');
    expect(read.mistakes[0].answer).toMatchObject({ a: two(see('uncleared').lengths[0]), b: two(see('big').lengths[0]) }); expect(read.mistakes[1].answer.d).toBe(two(see('zero').lengths[59])); expect(two(see('raw').lengths[59])).toBe(two(see('zero').lengths[59]));
    expect(batch.mistakes[0].answer).toEqual({ well: two(see('healthy').losses[60]), a: two(see('uncleared').losses[60]), c: two(see('raw').losses[60]) }); expect(shownSmall(few('healthy'))).toBe('8.34 × 10⁻³');
  });
  it('the classes do not stand in the patients\' order, and nothing beside the exercise gives them away', () => {
    const which = ml.exercises[2]; if (which.kind !== 'classify') throw new Error('classify'); const answers = which.items.slice(0, 3).map(i => i.answer); expect(answers).not.toEqual([...answers].sort((a, b) => a - b)); expect(which.items.slice(0, 3).map(i => i.text)).toEqual(practice.patients.map(p => p.name));
    expect(flat.title + practice.title + practice.description + which.statement + which.hints.join()).not.toMatch(/學習率|標籤|太少|太小|縮放/);
    const prose = JSON.stringify([DL22.sections, DL22.examples, DL22.quiz]); expect(prose).not.toMatch(/[戊庚]|「己」/);
  });
});
