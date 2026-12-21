import { describe, expect, it } from 'vitest';
import { ragProblems, ragRun, ranked, vectorOf, wordsOf, type RagExplorer, type WordList } from '@/lib/llm/retrieval';

const list: WordList = { dimensions: ['時間', '借書', '錢'], words: { 週日: [2, 0, 0], 開放: [1, 0, 0], 閉館: [1, 0, 0], 借: [0, 2, 0], 借書證: [0, 1, 1], 遺失: [0, 0, 1], 工本費: [0, 0, 2], 續借: [1, 2, 0] } };
const passages = [
  { id: 'sunday', title: '週日', text: '週日開放到下午五點。' }, { id: 'loan', title: '借期', text: '每本書可借兩週，可以續借一次。' }, { id: 'card', title: '借書證', text: '借書證遺失要付工本費 50 元。' }];
const x: RagExplorer = {
  view: 'answer', id: 'x', title: 't', description: 'd', list, passages, ks: [1, 2], k: 1, question: 'sun',
  questions: [
    { id: 'sun', label: '週日', text: '週日幾點閉館？', evidence: '下午五點', truth: '五點', found: { claims: [{ text: '下午五點。', cites: 'sunday', says: '下午五點' }] }, missing: { claims: [{ text: '資料裡沒有。' }], declines: true } },
    { id: 'lost', label: '遺失', text: '借書證不見了，要借書怎麼辦？', evidence: '50 元', truth: '50', found: { claims: [{ text: '要付 100 元。', cites: 'card', says: '工本費' }] }, missing: { claims: [{ text: '要付 200 元。', cites: 'loan' }] } },
    { id: 'made', label: '捏造', text: '週日可以續借嗎？', missing: { claims: [{ text: '可以。', cites: 'nowhere' }] }, fabricates: true }],
};

describe('looking passages up (ENG-LLM-H, LLM14)', () => {
  it('finds the longest word first and passes over what is not in the list', () => {
    expect(wordsOf(list, '我的借書證不見了，想續借')).toEqual(['借書證', '續借']); expect(vectorOf(list, '借書證續借')).toEqual([1, 3, 1]); expect(vectorOf(list, '你好')).toBeUndefined();
  });
  it('ranks by the cosine, worked out by hand', () => {
    // 「週日閉館」 is (3, 0, 0); 「借期每本書可借…續借」 is 借 twice and 續借: (1, 6, 0).
    const r = ranked(list, passages, '週日幾點閉館？'); expect(r.map(h => h.passage.id)).toEqual(['sunday', 'loan', 'card']); expect(r[0].score).toBe(1); expect(r[1].score).toBeCloseTo(1 / Math.sqrt(37), 12); expect(r[2].score).toBe(0);
    expect(ranked(list, passages, '你好').every(h => h.score === 0)).toBe(true);
  });
  it('does not see the order of words or a negation, which the page has to say', () => { expect(vectorOf(list, '週日不開放')).toEqual(vectorOf(list, '開放週日')); });
  it('builds the prompt from what was looked up, in that order, and nothing else', () => {
    const r = ragRun(x, 'sun', 2); expect(r.prompt).toContain('[1] 週日：週日開放到下午五點。\n[2] 借期：'); expect(r.prompt).not.toContain('工本費'); expect(r.prompt.endsWith('問題：週日幾點閉館？')).toBe(true);
  });
  it('tells the failures apart by whether the evidence was looked up and whether the answer is right', () => {
    expect(ragRun(x, 'sun', 1)).toMatchObject({ outcome: 'grounded', evidenceFound: true, evidenceRank: 1 });
    const at = ragRun(x, 'lost', 1).evidenceRank!; for (const k of [1, 2]) expect(ragRun(x, 'lost', k).outcome, `${k} of ${at}`).toBe(k >= at ? 'generation' : 'retrieval');
    const of = (found: boolean, answer: object) => ragRun({ ...x, questions: [{ ...x.questions[0], ...(found ? { found: answer } : { text: '續借', missing: answer }) } as RagExplorer['questions'][0]] }, 'sun', 1).outcome;
    expect(of(true, { claims: [{ text: '資料裡沒有。' }], declines: true })).toBe('overcautious'); expect(of(false, { claims: [{ text: '資料裡沒有。' }], declines: true })).toBe('missed'); expect(ragRun(x, 'made', 1).outcome).toBe('made-up'); expect(ragRun({ ...x, questions: [{ ...x.questions[2], missing: { claims: [{ text: '資料裡沒有。' }], declines: true } }] }, 'made', 1).outcome).toBe('declined');
    expect(of(false, { claims: [{ text: '五點。' }] })).toBe('lucky'); expect(of(false, { claims: [{ text: '六點。' }] })).toBe('retrieval');
  });
  it('holds each sentence against the passage it names', () => {
    expect(ragRun(x, 'sun', 1).claims[0]).toMatchObject({ mark: '[1]', support: 'says-so' }); expect(ragRun(x, 'made', 2).claims[0]).toMatchObject({ mark: '[3]', support: 'not-looked-up' });
    const swapped = { ...x, questions: [{ ...x.questions[0], found: { claims: [{ text: '五點。', cites: 'loan' }, { text: '五點。' }] } }] }; expect(ragRun(swapped, 'sun', 2).claims.map(c => c.support)).toEqual(['does-not', 'none']);
  });
  it('refuses what a lesson may not have', () => {
    expect(ragProblems(x).filter(p => !/almost the same|made up|without saying so/.test(p))).toEqual([]);
    const q = x.questions[0], bad = (change: Partial<RagExplorer>) => ragProblems({ ...x, ...change }).join('\n');
    expect(bad({ ks: [1, 3] })).toMatch(/leave at least one out/); expect(bad({ k: 3 })).toMatch(/include the first/); expect(bad({ questions: [{ ...q, text: '你好' }] })).toMatch(/no word of the list/);
    expect(bad({ questions: [{ ...q, evidence: '下午六點' }] })).toMatch(/in one passage/); expect(bad({ questions: [{ ...q, found: undefined }] })).toMatch(/or none of them/);
    expect(bad({ questions: [{ ...q, found: { claims: [{ text: '五點', cites: 'sunday', says: '六點' }] } }] })).toMatch(/does not say/); expect(bad({ questions: [{ ...q, fabricates: true }] })).toMatch(/says that it makes up/);
    expect(bad({ questions: [{ ...q, found: { claims: [{ text: '五點', cites: 'loan' }] } }] })).toMatch(/not looked up without saying so/);
    expect(bad({ passages: [passages[0], { ...passages[0], id: 'again', text: '週日開放。' }, passages[1]], questions: [{ ...q, text: '週日' }] })).toMatch(/almost the same/);
    expect(bad({ list: { ...list, words: { ...list.words, 週日: [1, 2] } } })).toMatch(/has 3 numbers/);
  });
});
