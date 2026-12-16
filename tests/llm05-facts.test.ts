import { describe, expect, it } from 'vitest';
import { LLM05 } from '@/content/curriculum/content/LLM05';
import { crossEntropy, encode, logLoss, perplexity, trainBpe } from '@/lib/llm/bpe';

/* LLM05's prose, program outputs and mistakes against the page's own engine. CI runs the programs. */
const text = JSON.stringify(LLM05.sections), says = (part: string) => expect(text).toContain(part), shown = (v: number) => v.toFixed(3), output = (id: string) => LLM05.examples.find(e => e.id === id)!.output!;
const cat = LLM05.llm!.tokenizers![0], scored = (id: string) => cat.scoring!.find(s => s.id === id)!, bits = (id: string) => scored(id).probabilities.map(p => logLoss(p)), total = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('LLM05 says what the page computes', () => {
  it('every word of the sentences is one token of a table trained on the corpus', () => {
    expect(trainBpe(cat.training!.corpus, 12).merges).toEqual(cat.table.merges); says('把每個單字切成一個 token');
    for (const s of cat.scoring!) { expect(encode(cat.table, s.text).ids, s.id).toHaveLength(s.text.split(' ').length); expect(s.probabilities, s.id).toHaveLength(6); }
  });
  it('the losses in bits, their means and the perplexities', () => {
    expect(bits('plain')).toEqual([2, 3, 1, 1, 1, 2]); says('2 + 3 + 1 + 1 + 1 + 2 = 10 位元，平均 1.667 位元，困惑度 3.175'); expect([shown(crossEntropy(scored('plain').probabilities)), shown(perplexity(scored('plain').probabilities))]).toEqual(['1.667', '3.175']);
    expect(bits('surprise')).toEqual([2, 3, 1, 1, 1, 10]); expect(crossEntropy(scored('surprise').probabilities)).toBeCloseTo(3, 12); expect(perplexity(scored('surprise').probabilities)).toBeCloseTo(8, 10); says('平均就升到 3 位元，困惑度變成 8');
    for (const s of cat.scoring!) expect(output('llm05-e-score')).toContain(`${s.label}：交叉熵 ${shown(crossEntropy(s.probabilities))} 位元，困惑度 ${shown(perplexity(s.probabilities))}`);
    expect([2 ** (12 / 4), 2 ** (12 / 6)]).toEqual([8, 4]); says('切成 4 個 token 的困惑度是 8，切成 6 個 token 是 4'); expect(Math.LN2.toFixed(3)).toBe('0.693'); says('1 位元約 0.693 nat');
  });
  it('the counts of the two kinds of questions, of the documents and of the exam', () => {
    const asked = output('llm05-e-objectives'); expect(asked.match(/為止，猜/g)).toHaveLength(7); expect(asked.match(/看整句，猜/g)).toHaveLength(2); says('因果語言模型得到 7 題，遮罩語言模型只有 2 題');
    const clean = output('llm05-e-clean'); expect(clean).toMatch(/整理之後 8 份/); expect(clean).toMatch(/剩 4 份$/); expect(clean.match(/  留下/g)).toHaveLength(4); says('8 份最後剩 4 份'); expect(clean).toContain('重疊 0.88'); says('重疊 0.88'); expect(clean).toContain('最高的重疊 0.17'); says('重疊只有 0.17');
    const exam = output('llm05-e-contamination').split('\n'); const rows = exam.slice(0, 6), right = (a: string[]) => a.filter(r => r.includes('答對')).length, unseen = rows.filter(r => r.startsWith('  0%'));
    expect([right(rows), right(unseen), unseen.length]).toEqual([4, 2, 4]); expect([Math.round(400 / 6), 200 / 4]).toEqual([67, 50]); says('六題答對四題，67%。去掉看過的兩題，剩下四題答對兩題，50%');
  });
  it('the wrong answers are what the mistakes give', () => {
    const [swapped, surprise, units] = LLM05.llm!.exercises, number = (v: number) => `${Number(v.toFixed(3))}`, same = (given: Record<string, string>, wanted: Record<string, number>) => expect(Object.fromEntries(Object.entries(given).map(([k, v]) => [k, number(Number(v))]))).toEqual(Object.fromEntries(Object.entries(wanted).map(([k, v]) => [k, number(v)])));
    const s = total(bits('swapped')); expect(s).toBe(14); [{ value: s }, { value: s / 5 }, { value: 2 ** (s / 6) }].forEach((w, i) => same(swapped.mistakes[i].answer, w));
    [{ entropy: 18, perplexity: 8 }, { entropy: 3, perplexity: 2 * 3 }, { entropy: 3, perplexity: Math.exp(3) }].forEach((w, i) => same(surprise.mistakes[i].answer, w));
    const b = total(bits('plain')) / 6; [{ bits: b, nats: b / Math.LN2, perplexity: 2 ** b }, { bits: b, nats: b * Math.LN2, perplexity: Math.exp(b) }].forEach((w, i) => same(units.mistakes[i].answer, w));
  });
});
