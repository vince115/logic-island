import { describe, expect, it } from 'vitest';
import { answerKeys, checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { dayNumber, isEmail, qualityRuleText, rowKeys, ruleViolations } from '@/lib/case/quality';
import { caseQueryValue } from '@/lib/case/query';
import { CASE_RULES, type CaseExercise, type CaseQuery, type CaseScenario, type QualityRule } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { customers, misExercises } from './support/case-mis-fixture';

/*
 * MIS-2 CA9: data-quality rules (each kind passing and failing), the violations query and the rules exercise. The
 * customer master in tests/support/case-mis-fixture.ts has one problem of each kind; C006 passes every rule.
 */
const s = customers();
const rule = (id: string) => s.rules!.find(r => r.id === id)!;
/** The keys of the rows a rule catches. */
const caught = (r: QualityRule, scenario: CaseScenario = s) => {
  const keys = rowKeys(scenario, r.table);
  return ruleViolations(r, scenario).flatMap((v, i) => v ? [keys[i]] : []);
};
const value = (q: CaseQuery) => { const v = caseQueryValue(q, s); return v.type === 'text' ? v.shown : `${v.value.toFixed(v.decimals)}${v.unit}`; };
const e = misExercises().find(x => x.id === 'm-rules') as CaseExercise & { kind: 'rules' };
const pick = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, 'yes']));

describe('CA9: the simplified formats and dates', () => {
  it('email: exactly one @, text on both sides, a dot after the @, no white space', () => {
    expect(['a@b.c', 'ming.lee@example.com.tw'].map(isEmail)).toEqual([true, true]);
    expect(['tong@example', '@example.com', 'a@', 'a@@b.c', 'a b@c.d', 'a@b.c ', 'plain'].map(isEmail)).toEqual([false, false, false, false, false, false, false]);
  });
  it('dates are YYYY-MM-DD days that exist (leap years included), counted as whole days', () => {
    expect(dayNumber('2026-11-30')! - dayNumber('2025-01-10')!).toBe(689);
    expect(dayNumber('2024-03-01')! - dayNumber('2024-02-28')!).toBe(2);
    expect(dayNumber('2025-03-01')! - dayNumber('2025-02-28')!).toBe(1);
    expect(dayNumber('2000-02-29')).toBeDefined();
    expect(['2026-02-30', '1900-02-29', '2026-13-01', '2026-1-05', '2026/01/05', ''].map(dayNumber)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});

describe('CA9: each rule kind', () => {
  it('required: a blank (or only spaces) cell; every other rule skips blanks', () => {
    expect(caught(rule('phone-required'))).toEqual(['C002']);
    const spaces = { ...s, tables: s.tables!.map(t => t.id === 'crm' ? { ...t, rows: t.rows.map(r => r[0] === 'C006' ? [r[0], '  ', ...r.slice(2)] : r) } : t) };
    expect(caught(rule('phone-required'), spaces)).toEqual(['C002', 'C006']);
    expect(caught(rule('phone-digits'), spaces)).toEqual(['C003']);
  });
  it('unique: every repeated row, compared as written or normalized (case, width and spaces)', () => {
    expect(caught(rule('email-unique'))).toEqual(['C001', 'C004']);
    expect(caught({ ...rule('email-unique'), normalize: false } as QualityRule)).toEqual([]);
    expect(caught({ ...rule('email-unique'), column: '縣市' } as QualityRule)).toEqual(['C001', 'C002', 'C004', 'C006']);
  });
  it('one-of, range (a cell that is not a number breaks it too), format, in', () => {
    expect(caught(rule('city'))).toEqual(['C005']);
    expect(caught(rule('age'))).toEqual(['C004']);
    expect(caught({ ...rule('age'), min: '30', max: undefined } as QualityRule)).toEqual(['C002']);
    expect(caught({ ...rule('age'), column: '縣市' } as QualityRule)).toEqual(['C001', 'C002', 'C003', 'C004', 'C005', 'C006']);
    expect(caught(rule('phone-digits'))).toEqual(['C003']);
    expect(caught({ ...rule('phone-digits'), length: undefined } as QualityRule)).toEqual(['C003']);
    expect(caught({ ...rule('phone-digits'), length: 9 } as QualityRule)).toEqual(['C001', 'C003', 'C004', 'C005', 'C006']);
    expect(caught(rule('email-format'))).toEqual(['C003']);
    expect(caught(rule('date-format'))).toEqual(['C005']);
    expect(caught(rule('shop'))).toEqual(['C004']);
  });
  it('same-as: compared by key with the other table; a key the other table lacks is not judged', () => {
    expect(caught(rule('erp-phone'))).toEqual(['C003', 'C004']);
  });
  it('not-older: more than `days` before asOf; a date that does not exist is not judged', () => {
    expect(caught(rule('fresh'))).toEqual(['C003']);
    // C001 was updated 60 days before 2026-11-30 and C004 61 days before: a row is caught only past the limit.
    expect(caught({ ...rule('fresh'), days: 59 } as QualityRule)).toEqual(['C001', 'C003', 'C004']);
    expect(caught({ ...rule('fresh'), days: 60 } as QualityRule)).toEqual(['C003', 'C004']);
    expect(caught({ ...rule('fresh'), days: 61 } as QualityRule)).toEqual(['C003']);
  });
  it('says each rule in words', () => {
    expect(qualityRuleText(rule('phone-required'), s)).toBe('「電話」不可空白');
    expect(qualityRuleText(rule('email-unique'), s)).toBe('「Email」不可重複（先把全形轉半形、去掉頭尾空白、連續空白當一個、不分大小寫再比較）');
    expect(qualityRuleText(rule('age'), s)).toBe('「年齡」是數字，介於 0 與 120 之間（含）');
    expect(qualityRuleText(rule('phone-digits'), s)).toBe('「電話」只有數字 0–9，恰好 10 位');
    expect(qualityRuleText(rule('shop'), s)).toBe('「門市代碼」的值出現在「門市清單」的「代碼」欄');
    expect(qualityRuleText(rule('erp-phone'), s)).toBe('「電話」與「ERP 客戶電話」中「編號」相同那一列的「電話」相同（對不到的列不在這條規則檢查）');
    expect(qualityRuleText(rule('fresh'), s)).toBe('「最後更新」的日期距 2026-11-30 不超過 365 天');
  });
});

describe('CA9: the violations query', () => {
  const all = s.rules!.map(r => r.id);
  it('rows (any order), count and passing', () => {
    expect(value({ query: 'violations', table: 'crm', rules: ['email-unique'], metric: 'rows' })).toBe('C001、C004');
    expect(value({ query: 'violations', table: 'crm', rules: all, metric: 'count' })).toBe('5筆');
    expect(value({ query: 'violations', table: 'crm', rules: all, metric: 'passing', unit: '位' })).toBe('1位');
    expect(value({ query: 'violations', table: 'crm', rules: ['shop', 'age'], metric: 'rows' })).toBe('C004');
    expect(value({ query: 'violations', table: 'crm', rules: ['shop'], metric: 'passing' })).toBe('5筆');
    const v = caseQueryValue({ query: 'violations', table: 'crm', rules: ['email-unique'], metric: 'rows' }, s);
    expect(v.type === 'text' && v.unordered).toBe(true);
  });
  it('a ratio over violations: the share of rows passing every rule', () => {
    expect(value({ query: 'ratio', of: { query: 'violations', table: 'crm', rules: all, metric: 'passing' }, to: { query: 'count', table: 'crm' }, percent: true, decimals: 1 })).toBe('16.7%');
  });
  it('names no row when none breaks the rules; throws on an unknown rule or one on another table', () => {
    expect(value({ query: 'violations', table: 'erp', rules: [], metric: 'rows' })).toBe('（沒有）');
    expect(() => caseQueryValue({ query: 'violations', table: 'crm', rules: ['nope'], metric: 'rows' }, s)).toThrow('no quality rule nope');
    expect(() => caseQueryValue({ query: 'violations', table: 'erp', rules: ['age'], metric: 'count' }, s)).toThrow('rule age checks table crm, not erp');
  });
});

describe('CA9: the rules exercise', () => {
  it('the reference passes; any choice that catches the same rows passes', () => {
    expect(answerKeys(e, s)).toEqual(e.bank);
    expect(referenceCaseAnswer(e, s)).toEqual(pick('phone-required', 'phone-digits'));
    expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s))).toEqual({ ok: true, failures: [] });
    const other = { ...e, bank: [...e.bank, 'erp-phone'], reference: ['phone-required', 'erp-phone'] };
    // erp-phone catches C003 and C004, so it is not the same; but required + digits still is.
    expect(checkCaseAnswer(other, s, pick('phone-required', 'phone-digits')).ok).toBe(false);
    expect(checkCaseAnswer({ ...e, reference: ['phone-digits', 'phone-required'] }, s, pick('phone-required', 'phone-digits')).ok).toBe(true);
  });
  it('rules.missed: a row the reference catches and the choice does not (nothing chosen misses them all)', () => {
    expect(checkCaseAnswer(e, s, pick('phone-digits')).failures).toEqual([{ rule: 'rules.missed', key: 'C002', message: '「C002」有問題，但選的規則沒有抓到。' }]);
    expect(checkCaseAnswer(e, s, {}).failures.map(f => [f.rule, f.key])).toEqual([['rules.missed', 'C002'], ['rules.missed', 'C003']]);
  });
  it('rules.extra: a row the choice catches that has no problem, naming the rules that caught it', () => {
    expect(checkCaseAnswer(e, s, pick('phone-required', 'phone-digits', 'age')).failures)
      .toEqual([{ rule: 'rules.extra', key: 'C004', message: '「C004」沒有問題，卻被「年齡在 0 到 120 之間」抓到。' }]);
    expect(checkCaseAnswer({ ...e, max: undefined }, s, pick('phone-required', 'phone-digits', 'age', 'shop')).failures)
      .toEqual([{ rule: 'rules.extra', key: 'C004', message: '「C004」沒有問題，卻被「年齡在 0 到 120 之間」、「門市代碼存在」抓到。' }]);
  });
  it('rules.too-many: more rules than the limit, said with the count', () => {
    const r = checkCaseAnswer(e, s, pick('phone-required', 'phone-digits', 'age', 'city'));
    expect(r.failures[0]).toEqual({ rule: 'rules.too-many', message: '選了 4 條規則，最多 3 條。' });
    expect(r.failures.map(f => f.rule)).toEqual(['rules.too-many', 'rules.extra', 'rules.extra']);
    expect(checkCaseAnswer({ ...e, max: undefined }, s, pick('phone-required', 'phone-digits', 'age', 'city')).failures.map(f => f.rule)).toEqual(['rules.extra', 'rules.extra']);
  });
  it('ignores anything but "yes", and rules outside the bank', () => {
    expect(checkCaseAnswer(e, s, { 'phone-required': 'yes', 'phone-digits': 'yes', age: '' }).ok).toBe(true);
    expect(checkCaseAnswer(e, s, { 'phone-required': 'yes', 'phone-digits': 'yes', 'email-format': 'yes' }).ok).toBe(true);
  });
  it('the rule names are new and the existing ones are unchanged', () => {
    expect([CASE_RULES['rules.missed'], CASE_RULES['rules.extra'], CASE_RULES['rules.too-many']]).toEqual(['規則抓到每一筆有問題的資料', '規則不誤判沒有問題的資料', '規則數不超過上限']);
    expect(CASE_RULES['value.wrong']).toBe('值與資料算出的相同');
  });
});

describe('CA9: what the validator checks', () => {
  const content = (scenario: CaseScenario, exercises: CaseExercise[] = []) => caseContentProblems({ scenarios: [scenario], exercises });
  const withRules = (rules: QualityRule[]) => ({ ...s, rules });
  it('rules of a known shape on columns the scenario writes', () => {
    expect(content(s, [e])).toEqual([]);
    expect(content(withRules([{ ...rule('age'), column: '身高' } as QualityRule]))).toEqual(['scenario customers: rule age: checks crm/身高, which is not a column the scenario writes']);
    expect(content(withRules([{ ...rule('age'), min: '200', max: '100' } as QualityRule]))).toEqual(['scenario customers: rule age: needs a number min, max or both, min not above max']);
    expect(content(withRules([{ ...rule('fresh'), asOf: '2026-02-30' } as QualityRule]))).toEqual(['scenario customers: rule fresh: needs whole days and an asOf date (YYYY-MM-DD)']);
    expect(content(withRules([{ ...rule('shop'), ref: { table: 'shops', column: '地址' } } as QualityRule]))).toEqual(['scenario customers: rule shop: refers to a column the scenario does not write']);
    expect(content(withRules([{ ...rule('phone-digits'), format: 'phone' } as unknown as QualityRule]))).toEqual(['scenario customers: rule phone-digits: is an email, date or digits format']);
    expect(content(withRules([rule('age'), { ...rule('city'), id: 'age' }]))).toEqual(['scenario customers: needs quality rules with distinct ids']);
    expect(content(withRules(Array.from({ length: 13 }, (_, i) => ({ ...rule('age'), id: `r${i}`, label: `規則 ${i}` }))))).toEqual(['scenario customers: has 13 quality rules; at most 12']);
  });
  it('a key column of distinct, non-blank names', () => {
    const t = s.tables![0];
    const dup = { ...s, tables: [{ ...t, rows: t.rows.map((r, i) => i === 1 ? ['C001', ...r.slice(1)] : r) }, ...s.tables!.slice(1)] };
    expect(content(dup)).toContain('scenario customers: table crm: the key column 編號 needs a distinct, non-blank name in every row');
  });
  it('the rules exercise: a bank on the table with a distractor, a reference that catches some rows but not all, a max in range', () => {
    const bad = (x: Partial<typeof e>) => content(s, [{ ...e, ...x } as CaseExercise]);
    expect(bad({ bank: ['phone-required', 'phone-digits'] })).toContain('exercise m-rules: needs at least one rule in the bank besides the reference (a distractor)');
    expect(bad({ reference: ['city'] , bank: ['city', 'age'], max: undefined, mistakes: [{ answer: {}, rule: 'rules.missed', why: 'w' }] })).toEqual([]);
    expect(bad({ reference: ['email-format', 'phone-required'] })).toContain('exercise m-rules: needs reference rules, each once and in the bank');
    expect(bad({ bank: [...e.bank, 'nope'] })).toContain('exercise m-rules: bank rule nope is not a rule of the scenario on table crm');
    expect(bad({ max: 1 })).toContain('exercise m-rules: a max is a whole number from the reference\'s size to the bank\'s');
    expect(bad({ table: 'shops' })).toContain('exercise m-rules: table shops needs a key column to name its rows');
    const every = { ...s, rules: [...s.rules!, { id: 'all', label: '編號以 D 開頭', dimension: '有效性', table: 'crm', column: '編號', check: 'one-of', values: ['D1'] } as QualityRule] };
    expect(content(every, [{ ...e, bank: [...e.bank, 'all'], reference: ['all'], max: undefined, mistakes: [{ answer: {}, rule: 'rules.missed', why: 'w' }] }]))
      .toContain('exercise m-rules: the reference rules catch 6 of 6 rows; they must catch some rows but not all');
  });
  it('the typical mistakes fail on the rule they name', () => {
    for (const m of e.mistakes) expect(checkCaseAnswer(e, s, m.answer).failures.map(f => f.rule)).toContain(m.rule);
    expect(content(s, [{ ...e, mistakes: [{ answer: pick('phone-required', 'phone-digits'), rule: 'rules.missed', why: 'w' }] }]))
      .toEqual(['exercise m-rules: the typical mistake "w" passes the check']);
  });
});
