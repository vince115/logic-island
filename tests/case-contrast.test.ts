import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { CASE_UNIT, caseValueText, checkCaseAnswer, matchesCaseValue, referenceCaseAnswer, scenarioOf } from '@/lib/case/check';
import { BELOW_AA, roundBoth } from '@/lib/case/contrast-query';
import { resolveScenario } from '@/lib/case/derive';
import { caseQueryValue } from '@/lib/case/query';
import type { CaseExercise, CaseFilter, CaseLessonContent, CaseQuery, CaseScenario, CaseTable } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { NEAR_THRESHOLD } from '@/lib/case/validate-contrast';
import { contrastRatio, formatRatio, luminance, parseHex } from '@/lib/contrast';
import { fixes, pairs, themes, ui10Content, ui10Exercises, ui10Lesson, ui10Meta } from './support/case-ui10-fixture';

/*
 * UI-3 (CA4): the contrast query of case-analysis (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, "CA4 對比查詢"). Each
 * measure gives tests/contrast.test.ts's values (src/lib/contrast.ts is the only formula), with the 4.5 boundary; a
 * number blank takes the value rounded down or half up and nothing else; levels compare the exact ratio for normal,
 * large and bold-large text; the candidate fix; the validator's colour, size, bold and rounding rules; and the UI10
 * fixture lesson through validateContent and the publish gate. Values are worked out by hand in the fixture.
 */
const rgb = (hex: string) => parseHex(hex)!;
const one = (rows: string[][], extra: Partial<CaseTable> = {}): CaseScenario => ({ id: 's', title: '配色', description: '測試用的配色。',
  tables: [{ id: 't', title: '組合', head: ['用途', '文字色', '背景色', '字級（px）', '粗體'], numeric: ['字級（px）'], rows, ...extra }] });
const row = (use: string, text: string, background: string, px = '16', bold = '否') => [use, text, background, px, bold];
const ask = (s: CaseScenario, use: string, measure: 'ratio' | 'luminance-text' | 'luminance-background' | 'level', sized = measure === 'level') =>
  caseQueryValue({ query: 'contrast', table: 't', text: '文字色', background: '背景色', where: [{ column: '用途', op: '==', value: use }], measure,
    ...sized ? { size: '字級（px）', bold: '粗體' } : {} }, s);
const shown = (v: ReturnType<typeof caseQueryValue>) => v.type === 'text' ? v.shown : v.roundings ? [v.roundings.down, v.roundings.halfUp] : v.value;

describe('CA4 measures: the values of tests/contrast.test.ts, from src/lib/contrast.ts', () => {
  const s = one([row('a', '#767676', '#ffffff'), row('b', '#777777', '#ffffff'), row('c', '#595959', '#ffffff'), row('d', '#000000', '#ffffff'), row('e', '#ffffff', '#767676'), row('f', '#3949ab', '#3949ab')]);
  it('ratio: #767676 on white 4.54 (passes 4.5), #777777 4.47 or 4.48 (4.478, fails), #595959 7.00, black on white 21.00, symmetric, 1.00 on itself', () => {
    expect(shown(ask(s, 'a', 'ratio'))).toEqual([4.54, 4.54]);
    expect(shown(ask(s, 'b', 'ratio'))).toEqual([4.47, 4.48]);
    expect(shown(ask(s, 'c', 'ratio'))).toEqual([7, 7]);
    expect(shown(ask(s, 'd', 'ratio'))).toEqual([21, 21]);
    expect(shown(ask(s, 'e', 'ratio'))).toEqual(shown(ask(s, 'a', 'ratio')));
    expect(shown(ask(s, 'f', 'ratio'))).toEqual([1, 1]);
    const v = ask(s, 'b', 'ratio');
    expect(v).toMatchObject({ type: 'number', decimals: 2, unit: '', value: 4.47 });
    // The rounded-down value is the lab's display (formatRatio), and the exact ratio is contrast.ts's.
    expect(contrastRatio(rgb('#777777'), rgb('#ffffff'))).toBeCloseTo(4.478089, 6);
    expect(formatRatio(contrastRatio(rgb('#777777'), rgb('#ffffff')))).toBe('4.47');
  });
  it('luminance-text and luminance-background: four decimals of contrast.ts\'s luminance, both roundings', () => {
    expect(shown(ask(s, 'b', 'luminance-text'))).toEqual([0.1844, 0.1845]);
    expect(luminance(rgb('#777777'))).toBeCloseTo(0.184475, 6);
    expect(shown(ask(s, 'b', 'luminance-background'))).toEqual([1, 1]);
    expect(shown(ask(s, 'a', 'luminance-text'))).toEqual([0.1811, 0.1812]);
    expect(shown(ask(s, 'd', 'luminance-text'))).toEqual([0, 0]);
    expect(ask(s, 'd', 'luminance-text')).toMatchObject({ decimals: 4, value: 0 });
  });
  it('rounds down exactly as formatRatio does, over every grey on white and black and 3,000 other pairs', () => {
    let seed = 11;
    const next = () => Math.floor((seed = (seed * 1103515245 + 12345) % 2147483648) / 8388608); // the high bits: 0–255
    const list: [number[], number[]][] = [];
    for (let v = 0; v < 256; v++) list.push([[v, v, v], [255, 255, 255]], [[v, v, v], [0, 0, 0]]);
    for (let i = 0; i < 3000; i++) list.push([[next(), next(), next()], [next(), next(), next()]]);
    expect(new Set(list.map(String)).size).toBe(list.length);
    for (const [a, b] of list) {
      const r = contrastRatio(a as never, b as never);
      expect(roundBoth(r, 2).down.toFixed(2), `${a} ${b}`).toBe(formatRatio(r));
    }
  });
  it('takes a value within 1e-9 of a rounding boundary (in units of the last decimal) as on it: floating point is not the answer', () => {
    // #00ff00's luminance is 0.7152 (0.7152 × 1); times 10,000 it is 7151.999999999999 in floating point, which floor
    // would take to 0.7151.
    expect(luminance(rgb('#00ff00')) * 10_000).toBeLessThan(7152);
    expect(roundBoth(luminance(rgb('#00ff00')), 4)).toEqual({ down: 0.7152, halfUp: 0.7152 });
    expect(roundBoth(0.12345, 4)).toEqual({ down: 0.1234, halfUp: 0.1235 }); // 1234.4999999999998 in floating point
    expect(roundBoth(2.5, 0)).toEqual({ down: 2, halfUp: 3 });
    expect(roundBoth(4.4999, 2)).toEqual({ down: 4.49, halfUp: 4.5 });
  });
});

describe('CA4 number blanks: either rounding, at the decimals asked, and nothing else', () => {
  const s = one([row('b', '#777777', '#ffffff')]);
  it('a ratio: 4.47 (down) and 4.48 (half up), also as 4.47:1; a wrong or extra decimal is wrong', () => {
    const v = ask(s, 'b', 'ratio');
    for (const typed of ['4.47', '4.48', '4.47:1', '4.48：1', ' 4.47 : 1 ', '４．４７']) expect(matchesCaseValue(v, typed), typed).toBe(true);
    for (const typed of ['4.478', '4.46', '4.49', '4.5', '4.50', '4.4', '447', '4.47:2', '4.47倍', '4.47%', '4.47 元']) expect(matchesCaseValue(v, typed), typed).toBe(false);
    // Every other number answer keeps CASE_UNIT and no 「:1」.
    expect(CASE_UNIT.test('30:1')).toBe(false);
    expect(matchesCaseValue({ type: 'number', value: 30, decimals: 0, unit: '%' }, '30:1')).toBe(false);
    expect(matchesCaseValue({ type: 'number', value: 30, decimals: 0, unit: '%' }, '30%')).toBe(true);
    expect(caseValueText(v)).toBe('4.47（無條件捨去）或 4.48（四捨五入）');
    // When both roundings agree, the reference writes one value.
    expect(caseValueText(ask(one([row('a', '#767676', '#ffffff')]), 'a', 'ratio'))).toBe('4.54');
  });
  it('a luminance: 0.1844 and 0.1845; a wrong fourth decimal, a fifth decimal or too few are wrong', () => {
    const v = ask(s, 'b', 'luminance-text');
    for (const typed of ['0.1844', '0.1845']) expect(matchesCaseValue(v, typed), typed).toBe(true);
    for (const typed of ['0.1846', '0.1843', '0.18447', '0.184', '0.18', '18.45%', '0.1844:1', '0.1844元']) expect(matchesCaseValue(v, typed), typed).toBe(false);
  });
});

describe('CA4 level: AAA, AA or 未達 AA on the exact ratio, large text by isLargeText', () => {
  const s = one([row('normal-aa', '#767676', '#ffffff', '16'), row('normal-fail', '#777777', '#ffffff', '16'), row('large-aaa', '#767676', '#ffffff', '24'),
    row('large-aa', '#949494', '#ffffff', '24'), row('almost-large', '#949494', '#ffffff', '23.9'), row('bold-large', '#949494', '#ffffff', '18.66', '是'),
    row('bold-small', '#949494', '#ffffff', '18', '是'), row('regular-18.66', '#949494', '#ffffff', '18.66', '否'), row('dark-aaa', '#e4ecf9', '#172131', '16'),
    row('large-fail', '#9e9e9e', '#ffffff', '32', '是')]);
  it('normal text: 4.54 is AA (not AAA, 7); 4.478 is below AA however it is shown', () => {
    expect(shown(ask(s, 'normal-aa', 'level'))).toBe('AA');
    expect(shown(ask(s, 'normal-fail', 'level'))).toBe(BELOW_AA);
    expect(shown(ask(s, 'dark-aaa', 'level'))).toBe('AAA');
  });
  it('large text (24px, or 18.66px bold): 3.03 is AA, 4.54 is AAA (4.5); 23.9px, 18px bold and 18.66px regular are normal text', () => {
    expect(shown(ask(s, 'large-aa', 'level'))).toBe('AA');
    expect(shown(ask(s, 'large-aaa', 'level'))).toBe('AAA');
    expect(shown(ask(s, 'bold-large', 'level'))).toBe('AA');
    for (const use of ['almost-large', 'bold-small', 'regular-18.66']) expect(shown(ask(s, use, 'level')), use).toBe(BELOW_AA);
    expect(shown(ask(s, 'large-fail', 'level'))).toBe(BELOW_AA); // 2.68 is under 3 even for large text
  });
  it('a level is a word: 未達 AA also typed without the space; AA and AAA are different answers', () => {
    const fail = ask(s, 'normal-fail', 'level'), aa = ask(s, 'normal-aa', 'level');
    for (const typed of ['未達 AA', '未達AA', ' 未達  aa ']) expect(matchesCaseValue(fail, typed), typed).toBe(true);
    expect([matchesCaseValue(aa, 'AA'), matchesCaseValue(aa, 'aa'), matchesCaseValue(aa, 'AAA'), matchesCaseValue(aa, 'A')]).toEqual([true, true, false, false]);
  });
  it('a level needs the size column; a bold column left out means not bold', () => {
    expect(() => ask(s, 'large-aa', 'level', false)).toThrow('the level query on t needs the size column (size)');
    const q: CaseQuery = { query: 'contrast', table: 't', text: '文字色', background: '背景色', row: 6, measure: 'level', size: '字級（px）' };
    expect(shown(caseQueryValue(q, s))).toBe(BELOW_AA); // 18.66px, not bold: normal text
  });
});

describe('CA4 fix: the candidate that reaches AA with the smallest change', () => {
  const s = resolveScenario(fixes());
  const fix = (extra: { where?: CaseFilter[] } = {}): CaseQuery => ({ query: 'contrast', table: 'candidates', text: '文字色', background: '背景色', measure: 'fix',
    size: '字級（px）', bold: '粗體', label: '候選', change: '明度改動（%）', ...extra });
  it('is C (#767676, 4.54, change 16): A and B change less but fail AA; D passes with a larger change', () => {
    expect(shown(caseQueryValue(fix(), s))).toBe('C');
    expect(shown(caseQueryValue(fix({ where: [{ column: '候選', op: '!=', value: 'C' }] }), s))).toBe('D');
  });
  it('throws when no candidate reaches AA, or two tie at the smallest change', () => {
    expect(() => caseQueryValue(fix({ where: [{ column: '明度（%）', op: '>=', value: 50 }] }), s)).toThrow('no row of candidates that the fix query reads reaches AA');
    const tie = { ...s, tables: [{ ...s.tables![0], rows: s.tables![0].rows.map(r => r[0] === 'D' ? [...r.slice(0, 7), '16'] : r) }] };
    expect(() => caseQueryValue(fix(), tie)).toThrow('the fix query on candidates ties: C and D reach AA with the same change');
  });
});

describe('the CA4 validator', () => {
  const levels = [{ value: 'AAA', label: 'AAA' }, { value: 'AA', label: 'AA' }, { value: BELOW_AA, label: BELOW_AA }];
  const content = (s: CaseScenario, query: CaseQuery, kind: 'number' | 'choice' | 'field' = 'number', options = levels): CaseLessonContent => ({ scenarios: [s], exercises: [{
    id: 'x', title: '題目', statement: '題目。', hints: ['提示'], explanation: '解說。', scenario: 's', mistakes: [{ answer: kind === 'choice' ? { choice: '9' } : { value: '0' }, rule: kind === 'choice' ? 'choice.wrong' : 'value.wrong', why: '錯。' }],
    ...kind === 'choice' ? { kind, query, options } : { kind, blank: { id: 'value', label: '值', query } },
  } as CaseExercise] });
  const q = (measure: 'ratio' | 'level' | 'luminance-text', extra: Record<string, unknown> = {}): CaseQuery =>
    ({ query: 'contrast', table: 't', text: '文字色', background: '背景色', row: 1, measure, ...measure === 'level' ? { size: '字級（px）', bold: '粗體' } : {}, ...extra }) as CaseQuery;
  const problems = (s: CaseScenario, query: CaseQuery, kind?: 'number' | 'choice' | 'field', options = levels) => caseContentProblems(content(s, query, kind, options));
  it('accepts only #rrggbb in colour columns: no #rgb, alpha, rgba(), gradient, colour name or spaces', () => {
    expect(caseContentProblems({ scenarios: [one([row('a', '#767676', '#FFFFFF')], { colors: ['文字色', '背景色'] })], exercises: [] })).toEqual([]);
    for (const bad of ['#fff', '#ffffff80', 'rgba(255,255,255,0.5)', 'linear-gradient(#fff, #000)', 'url(bg.png)', 'white', ' #ffffff', 'transparent', '']) {
      expect(caseContentProblems({ scenarios: [one([row('a', '#767676', bad)], { colors: ['背景色'] })], exercises: [] }), bad)
        .toEqual([`scenario s: table t: "${bad}" in 背景色 (row 1) is not a #rrggbb colour; CA4 measures solid colours only (no transparency, gradient, image or colour name)`]);
      expect(problems(one([row('a', '#767676', bad)]), q('ratio')), bad)
        .toContain(`exercise x: the contrast query on t: table t: "${bad}" in 背景色 (row 1) is not a #rrggbb colour; CA4 measures solid colours only (no transparency, gradient, image or colour name)`);
    }
    expect(caseContentProblems({ scenarios: [one([row('a', '#767676', '#ffffff')], { colors: ['字級（px）', '色', '文字色', '文字色'] })], exercises: [] })).toEqual([
      'scenario s: table t names its colour columns (colors), each once',
      'scenario s: table t: the colour column 字級（px） is not a text column of the table', 'scenario s: table t: the colour column 色 is not a text column of the table']);
  });
  it('checks the query\'s columns, that size and bold are numbers of px and 是／否, and which measures read them', () => {
    const s = one([row('a', '#767676', '#ffffff')]);
    expect(problems(s, q('ratio'))).toEqual([]);
    expect(problems(one([row('a', '#767676', '#ffffff')], { colors: ['文字色', '背景色'] }), q('level'), 'choice')).toEqual([]);
    expect(problems(s, q('ratio', { text: '前景' }))).toContain('exercise x: the contrast query on t: table t has no column 前景');
    expect(problems(s, q('ratio', { background: '文字色' }))).toContain('exercise x: the contrast query on t: compares 文字色 with itself');
    expect(problems(s, q('ratio', { size: '字級（px）' }))).toContain('exercise x: the contrast query on t: only level and fix read a size or a bold column');
    expect(problems(s, q('level', { size: undefined }), 'choice')).toContain('exercise x: the contrast query on t: a level query needs the size column (size)');
    expect(problems(one([row('a', '#767676', '#ffffff', '0')]), q('level'), 'choice')).toContain('exercise x: the contrast query on t: the size column 字級（px） is numeric and holds px above 0, not "0"');
    expect(problems(one([row('a', '#767676', '#ffffff')], { numeric: [] }), q('level'), 'choice')).toContain('exercise x: the contrast query on t: the size column 字級（px） is numeric and holds px above 0');
    expect(problems(one([row('a', '#767676', '#ffffff', '16', 'yes')]), q('level'), 'choice')).toContain('exercise x: the contrast query on t: the bold column 粗體 holds 是 or 否, not "yes"');
    expect(problems(s, q('ratio', { measure: 'apca' }))).toContain('exercise x: the contrast query on t: its measure is ratio, luminance-text, luminance-background, level, fix, not apca');
  });
  it('rejects a ratio within 0.005 of 3, 4.5 or 7 (level, ratio): no answer depends on rounding', () => {
    expect(NEAR_THRESHOLD).toBe(0.005);
    for (const [hex, near, ratio] of [['#595959', 7, '7.0047'], ['#959595', 3, '2.9953'], ['#208667', 4.5, '4.4994'], ['#306df8', 4.5, '4.4981']] as const) {
      const s = one([row('a', hex, '#ffffff')]), message = `exercise x: the contrast query on t: ${hex} on #ffffff has the ratio ${ratio}, within 0.005 of ${near}:1, so the answer would depend on rounding; choose colours further from it`;
      expect(problems(s, q('level'), 'choice'), hex).toContain(message);
      expect(problems(s, q('ratio')), hex).toContain(message);
      // A luminance is asked to four decimals and compared with no threshold.
      expect(problems(s, q('luminance-text')).filter(p => p.includes('rounding')), hex).toEqual([]);
    }
    // #306df8 (4.498) would be shown 4.50 rounded half up: it is never asked.
    expect(caseValueText(caseQueryValue(q('ratio'), one([row('a', '#306df8', '#ffffff')])))).toBe('4.49（無條件捨去）或 4.50（四捨五入）');
  });
  it('rejects a pair whose ratio worked out from four-decimal luminances is not accepted (ratio) or crosses a threshold (level)', () => {
    // #848484 on #172131: exact 4.3247 (4.32 either way); from luminances 0.2307 and 0.0149, 4.3251, half up 4.33.
    expect(problems(one([row('a', '#848484', '#172131')]), q('ratio'))).toContain('exercise x: the contrast query on t: #848484 on #172131: the ratio worked out from luminances rounded to four decimals rounds to 4.33, which the check does not accept (it accepts 4.32); choose another pair');
    // #1a8700 on #000008: exact 4.4938 (below AA, more than 0.005 from 4.5); from rounded luminances it can be 4.5010.
    expect(problems(one([row('a', '#1a8700', '#000008')]), q('level'), 'choice')).toContain('exercise x: the contrast query on t: #1a8700 on #000008: worked out from luminances rounded to four decimals, the ratio is on the other side of 4.5:1 than the exact 4.4938, so the answer would depend on rounding; choose another pair');
    // As large text (24px) the pair is decided by 3 and 4.5 (AAA), so it is rejected there as well.
    expect(problems(one([row('a', '#1a8700', '#000008', '24')]), q('level'), 'choice')).toContain('exercise x: the contrast query on t: #1a8700 on #000008: worked out from luminances rounded to four decimals, the ratio is on the other side of 4.5:1 than the exact 4.4938, so the answer would depend on rounding; choose another pair');
    // #767676 on white (4.5422) is far enough from 4.5 either way.
    expect(problems(one([row('a', '#767676', '#ffffff')]), q('level'), 'choice').filter(p => p.includes('rounding'))).toEqual([]);
  });
  it('checks a fix: at least two candidates with distinct labels, a numeric change of 0 or more, and its rows\' rounding', () => {
    const base = resolveScenario(fixes()), t = base.tables![0];
    const fixQuery = (where?: CaseFilter[]): CaseQuery => ({ query: 'contrast', table: 'candidates', text: '文字色', background: '背景色', measure: 'fix',
      size: '字級（px）', bold: '粗體', label: '候選', change: '明度改動（%）', ...where ? { where } : {} });
    const withRows = (rows: string[][]): CaseScenario => ({ ...fixes(), id: 's', tables: [{ ...fixes().tables![0], rows }] });
    const fixProblems = (s: CaseScenario, query = fixQuery()) => problems(s, query, 'choice', ['A', 'B', 'C', 'D', 'E'].map(v => ({ value: v, label: v })));
    expect(fixProblems(withRows(t.rows.map(r => r.slice(0, 6))))).toEqual([]);
    expect(fixProblems(withRows(t.rows.map(r => r.slice(0, 6))), fixQuery([{ column: '候選', op: '==', value: 'C' }]))).toContain('exercise x: the contrast query on candidates: compares 1 row; a fix compares at least two candidates');
    expect(fixProblems(withRows(t.rows.map(r => [r[0] === 'D' ? 'C' : r[0], ...r.slice(1, 6)])))).toContain('exercise x: the contrast query on candidates: the candidates\' labels (候選) are distinct and not blank');
    expect(fixProblems(withRows([...t.rows.map(r => r.slice(0, 6)), ['E', '#595959', '#ffffff', '16', '否', '35']]))).toContain('exercise x: the contrast query on candidates: the candidate E (#595959 on #ffffff) has the ratio 7.0047, within 0.005 of 7:1, so the answer would depend on rounding; choose colours further from it');
    const negative: CaseScenario = { ...withRows(t.rows.map(r => r.slice(0, 6))), tables: [{ ...fixes().tables![0], derive: [{ name: '明度改動（%）', op: 'sub', a: { column: '明度（%）' }, b: { value: '62' }, decimals: 0 }] }] };
    expect(fixProblems(negative)).toContain('exercise x: the contrast query on candidates: the change column 明度改動（%） holds a number of 0 or more in every row it compares');
  });
});

describe('the UI10 fixture lesson (a UI10-shaped case-analysis lesson, never published)', () => {
  it('passes validateContent and the publish gate, with every measure, a level exercise, a fix choice and colour tables', () => {
    const meta = ui10Meta(), lesson = ui10Lesson();
    expect(validateContent(meta, lesson, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, lesson)).toEqual([]);
    const queries = lesson.cases!.exercises.flatMap(e => e.kind === 'choice' ? [e.query] : e.kind === 'number' || e.kind === 'field' ? [e.blank.query] : e.kind === 'table' ? e.blanks.map(b => b.query) : []);
    expect(new Set(queries.map(q => q.query === 'contrast' ? q.measure : q.query))).toEqual(new Set(['ratio', 'luminance-text', 'luminance-background', 'level', 'fix']));
    expect(new Set(lesson.cases!.exercises.map(e => e.kind))).toEqual(new Set(['number', 'table', 'choice', 'field']));
    expect(lesson.cases!.scenarios.every(s => s.tables!.every(t => t.colors?.length === 2))).toBe(true);
    expect(lesson.sections.length).toBe(3);
    // UI-3 published the real UI10 (its own scenarios and exercises); the fixture is still not registered.
    expect(curriculum.contents.UI10).toBeDefined();
    expect(curriculum.contents.UI10!.cases!.scenarios.map(s => s.id)).not.toEqual(lesson.cases!.scenarios.map(s => s.id));
  });
  it('computes every answer from the data: references pass, each typical mistake fails on its rule', () => {
    const c = ui10Content();
    const refs = Object.fromEntries(ui10Exercises().map(e => [e.id, referenceCaseAnswer(e, resolveScenario(scenarioOf(c.scenarios, e)))]));
    expect(refs).toEqual({ 'c-ratio': { value: '4.47' }, 'c-luminance': { text: '0.1844', background: '1.0000', ratio: '4.47' }, 'c-level': { choice: '1' }, 'c-large': { value: 'AAA' }, 'c-fix': { choice: '2' } });
    for (const e of ui10Exercises()) {
      const s = resolveScenario(scenarioOf(c.scenarios, e));
      expect(checkCaseAnswer(e, s, refs[e.id]).ok, e.id).toBe(true);
      for (const m of e.mistakes) expect(checkCaseAnswer(e, s, m.answer).failures.map(f => f.rule), `${e.id}: ${m.why}`).toContain(m.rule);
    }
    // The half-up answers pass as well.
    const ratio = ui10Exercises().find(e => e.id === 'c-luminance')!;
    expect(checkCaseAnswer(ratio, pairs(), { text: '0.1845', background: '1.0000', ratio: '4.48:1' }).ok).toBe(true);
    expect(checkCaseAnswer(ratio, pairs(), { text: '0.1845', background: '1', ratio: '4.48' }).ok).toBe(true); // 1 is 1.0000
    expect(checkCaseAnswer(ratio, pairs(), { text: '0.18447', background: '1.0000', ratio: '4.478' }).failures.map(f => f.message)).toEqual([
      '「文字色 #777777 的相對亮度（四位小數）」不對：回到情境的資料，照題目的規則再算一次。', '「兩者的對比率（兩位小數）」不對：回到情境的資料，照題目的規則再算一次。']);
  });
  it('reports a broken contrast exercise with the lesson id, as the stage checks do', () => {
    const lesson = ui10Lesson(), combos = pairs().tables![0];
    const withRows = (rows: string[][]) => ({ ...lesson, cases: { ...lesson.cases!, scenarios: [{ ...pairs(), tables: [{ ...combos, rows }] }, fixes(), themes()] } });
    expect(validateContent(ui10Meta(), withRows([...combos.rows, ['陰影', '#00000080', '#ffffff', '16', '否']]), curriculum.visualizations)).toEqual([
      'UI10: scenario pairs: table combos: "#00000080" in 文字色 (row 8) is not a #rrggbb colour; CA4 measures solid colours only (no transparency, gradient, image or colour name)']);
    // 提示 at #306df8 (4.4981): the ratio blanks are within 0.005 of 4.5.
    const near = validateContent(ui10Meta(), withRows(combos.rows.map(r => r[0] === '提示' ? [r[0], '#306df8', ...r.slice(2)] : r)), curriculum.visualizations);
    for (const id of ['c-ratio', 'c-luminance']) expect(near, id).toContain(`UI10: exercise ${id}: the contrast query on combos: #306df8 on #ffffff has the ratio 4.4981, within 0.005 of 4.5:1, so the answer would depend on rounding; choose colours further from it`);
  });
});
