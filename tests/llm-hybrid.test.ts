import { describe, expect, it } from 'vitest';
import { answerRank, bm25, hybridProblems, hybridRun, meanReciprocal, ranksOf, rrf, termsOf, type HybridExplorer } from '@/lib/llm/hybrid';
import type { WordList } from '@/lib/llm/retrieval';

const list: WordList = { dimensions: ['時間', '借書', '列印'], words: { 週日: [3, 0, 0], 閉館: [2, 0, 0], 關門: [2, 0, 0], 借: [0, 2, 0], 續借: [1, 3, 0], 印表機: [0, 0, 3], 卡紙: [1, 0, 2], 缺紙: [0, 1, 3] } };
const x: HybridExplorer = {
  view: 'hybrid', id: 'x', title: 't', description: 'd', list, terms: ['E-502', 'E-205'], candidates: 3, k: 1, way: 'bm25', question: 'code',
  passages: [{ id: 'sun', title: '週日', text: '下午五點閉館。' }, { id: 'loan', title: '續借', text: '可以續借一次。' }, { id: 'e205', title: '印表機 E-205', text: '缺紙，請補紙。' }, { id: 'e502', title: '印表機 E-502', text: '卡紙，打開後蓋。' }],
  questions: [
    { id: 'code', label: '代碼', text: '印表機顯示 E-502', answer: 'e502', scores: { e502: 0.97, e205: 0.4, sun: 0.02, loan: 0.01 } },
    { id: 'close', label: '關門', text: '幾點關門', rewritten: { text: '週日幾點閉館', scores: { sun: 0.9, loan: 0.05, e205: 0.02, e502: 0.03 } }, answer: 'sun', scores: { sun: 0.8, loan: 0.05, e205: 0.02, e502: 0.03 } }],
};
describe('two ways of looking up, put together (ENG-LLM-H, LLM17)', () => {
  it('BM25, worked out by hand', () => {
    // Three documents of 2, 2 and 4 words; the mean is 8/3. 「甲」 is in one of three: ln(1 + 2.5/1.5).
    const docs = [['甲', '乙'], ['乙', '丙'], ['丁', '丁', '乙', '丙']], s = bm25(docs, ['甲', '丁']);
    expect(s[0]).toBeCloseTo(Math.log(1 + 2.5 / 1.5) * 2.2 / (1 + 1.2 * (0.25 + 0.75 * 2 / (8 / 3))), 12); expect(s[1]).toBe(0); expect(s[2]).toBeCloseTo(Math.log(1 + 2.5 / 1.5) * 2 * 2.2 / (2 + 1.2 * (0.25 + 0.75 * 4 / (8 / 3))), 12);
    expect(bm25(docs, ['乙'])[0]).toBeLessThan(s[0]); expect(bm25(docs, ['甲', '甲'])).toEqual(bm25(docs, ['甲']));
  });
  it('a word again adds less and less', () => { const of = (n: number) => bm25([Array(n).fill('甲').concat(Array(6 - n).fill('乙')), Array(6).fill('丙')], ['甲'])[0]; expect(of(2) - of(1)).toBeGreaterThan(of(3) - of(2)); expect(of(3)).toBeGreaterThan(of(2)); });
  it('RRF, worked out by hand; what a list did not find adds nothing', () => {
    expect(ranksOf([0.2, 0, 0.9, 0.2])).toEqual([2, undefined, 1, 3]);
    const f = rrf([[1, 2, undefined], [3, 1, 2]]); expect(f[0]).toBeCloseTo(1 / 61 + 1 / 63, 15); expect(f[1]).toBeCloseTo(1 / 62 + 1 / 61, 15); expect(f[2]).toBeCloseTo(1 / 62, 15); expect(ranksOf(f)).toEqual([2, 1, 3]);
  });
  it('a code: the words find it, the vectors cannot tell the two machines apart by it', () => {
    expect(termsOf(list, x.terms, '印表機顯示 E-502')).toEqual(['印表機', 'E-502']); expect(answerRank(x, 'code', 'bm25')).toBe(1); expect(hybridRun(x, 'code', false).rows[3].words).toEqual(['印表機', 'E-502']);
    expect(hybridRun({ ...x, questions: [{ ...x.questions[0], text: '印表機顯示 E-205' }] }, 'code', false).rows.map(r => r.vector)).toEqual(hybridRun(x, 'code', false).rows.map(r => r.vector));
  });
  it('another word for the same thing: the vectors find it, the words do not until the question is put again', () => {
    expect(answerRank(x, 'close', 'bm25')).toBe(0); expect(answerRank(x, 'close', 'vector')).toBe(1); expect(answerRank(x, 'close', 'bm25', true)).toBe(1); expect(meanReciprocal(x, 'bm25')).toBe(0.5); expect(meanReciprocal(x, 'bm25', true)).toBe(1);
  });
  it('the reranker only orders what it is given', () => {
    const { rows, order } = hybridRun(x, 'code', false); expect(rows.filter(r => r.rerank !== undefined).length).toBeLessThanOrEqual(x.candidates); expect(order('rerank')[0].passage.id).toBe('e502');
    const blind = { ...x, questions: [{ ...x.questions[1], text: '印表機', answer: 'sun' }, x.questions[0]] }; expect(answerRank(blind, 'close', 'rerank')).toBe(0);
  });
  it('refuses what a lesson may not have', () => {
    expect(hybridProblems(x).filter(p => !/almost the same/.test(p))).toEqual([]);
    const bad = (over: Partial<HybridExplorer>, re: RegExp) => expect(hybridProblems({ ...x, ...over }).join('\n')).toMatch(re), q = x.questions[0];
    bad({ candidates: 4 }, /sees more/); bad({ terms: ['週日'] }, /does not have/); bad({ questions: [{ ...q, answer: 'none' }] }, /no passage none/); bad({ questions: [{ ...q, scores: { ...q.scores, e502: 1.2 } }] }, /at most 1/); bad({ questions: [{ ...q, scores: { e205: 0.4 } }] }, /no score for e502/); bad({ questions: [{ ...q, text: '你好' }] }, /no word/);
  });
});
