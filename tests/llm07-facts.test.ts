import { describe, expect, it } from 'vitest';
import { LLM07 } from '@/content/curriculum/content/LLM07';
import { average, beam, MAX_WIDTH, probability, ranked, repeat, type Sentence } from '@/lib/llm/decoder';
import type { BeamExplorer, RepeatExplorer } from '@/lib/llm/lesson';
import { distribution, generate, type DecodeSettings } from '@/lib/llm/sampling';

/* LLM07's prose, tables and mistakes against the engines. */
const text = JSON.stringify(LLM07.sections), says = (part: string) => expect(text).toContain(part), { samplers, decoders, exercises } = LLM07.llm!, words = (s: Sentence) => s.tokens.join('');
const searched = (id: string, width: number) => { const d = decoders!.find(d => d.id === id) as BeamExplorer; return beam(d.model, d.prompt, width, d.most); };
const written = (id: string, penalty: number, stop?: string) => { const d = decoders!.find(d => d.id === id) as RepeatExplorer; return repeat(d.model, d.prompt, { penalty, stops: stop === undefined ? [] : [stop], most: d.most }); };
const rows = (id: string, settings: DecodeSettings) => { const s = samplers!.find(s => s.id === id)!; return distribution(s.model.contexts[0].candidates, settings); }, left = (id: string, settings: DecodeSettings) => rows(id, settings).filter(r => r.kept).length;
const wrong = (id: string, i: number) => Object.values(exercises.find(e => e.id === id)!.mistakes[i].answer).map(Number), minus = (v: number) => v.toFixed(2).replace('-', '−');

describe('LLM07 says what the page computes', () => {
  it('greedy misses the likelier sentence, and a width of two finds it', () => {
    const one = searched('llm07-d-ferry', 1), two = searched('llm07-d-ferry', 2); expect([words(one.kept[0]), words(two.kept[0])]).toEqual(['船在六點開。', '渡輪六點開。']);
    for (const s of [one.kept[0], two.kept[0]]) says(`"${probability(s).toFixed(4)}"`); expect(0.5 * 0.4 * 0.9 * 0.6 * 0.95).toBeCloseTo(probability(one.kept[0]), 12); expect(0.4 * 0.85 * 0.6 * 0.95).toBeCloseTo(probability(two.kept[0]), 12);
    expect(two.steps[1].all.slice(0, 2).map(words)).toEqual(['渡輪六點', '船在']); expect([one.asked, two.asked]).toEqual([5, 8]); says('問了模型 5 次。寬度 2 問了 8 次');
    expect([3, 4].map(w => words(searched('llm07-d-ferry', w).kept[0]))).toEqual(['渡輪六點開。', '渡輪六點開。']); expect(two.steps.map((s, i) => s.asked - (two.steps[i - 1]?.asked ?? 0))).toEqual([1, 2, 2, 2, 1]);
  });
  it('the total prefers the short sentence, the average the whole one', () => {
    expect(words(searched('llm07-d-line', 1).kept[0]), 'greedy happens to keep the line').toBe('請在黃線後方等候。'); says('這次 greedy 翻得完整');
    for (let w = 2; w <= MAX_WIDTH; w++) { const { kept } = searched('llm07-d-line', w); expect(words(kept[0])).toBe('請稍候。'); expect(words(ranked(kept, 'average')[0])).toBe('請在黃線後方等候。'); }
    const [short, long] = searched('llm07-d-line', 2).kept; expect([short.tokens.length, long.tokens.length]).toEqual([3, 6]); says(`只有 3 個 token，總分 ${minus(short.score)}`); says(`有 6 個 token，總分 ${minus(long.score)}`); says(`短句是 ${minus(average(short))}，長句是 ${minus(average(long))}`);
    expect(searched('llm07-d-line', 2).steps.some(s => s.all.some(x => words(x).startsWith('請在黃線後') && !words(x).startsWith('請在黃線後方') && !x.kept)), 'the fourth option goes on the way').toBe(true);
  });
  it('the table of settings: how many stay, and how much is left to the wrong numbers', () => {
    const settings: [string, DecodeSettings][] = [['temperature 1，不篩選', { temperature: 1 }], ['top-k = 3', { temperature: 1, topK: 3 }], ['top-p = 0.75', { temperature: 1, topP: 0.75 }], ['temperature 2，top-p = 0.75', { temperature: 2, topP: 0.75 }]];
    expect(settings.map(([, s]) => [left('llm07-s-height', s), left('llm07-s-door', s)])).toEqual([[3, 8], [3, 3], [1, 5], [2, 6]]);
    const off = (s: DecodeSettings) => Math.round(100 * rows('llm07-s-height', s).filter(r => r.token !== '3952').reduce((a, r) => a + r.probability, 0)); expect([off({ temperature: 1 }), off({ temperature: 2, topP: 0.75 })]).toEqual([12, 22]); says('又有 22% 會寫錯'); says('有 12% 會寫錯');
    expect(rows('llm07-s-height', { temperature: 2 })[0].scaled.toFixed(2)).toBe('0.66'); says('正確答案從 0.88 變成 0.66');
  });
  it('the stories change with the seed, and not at temperature 0', () => {
    const s = samplers!.find(s => s.id === 'llm07-s-door')!, all = (temperature: number) => new Set([1, 2, 3, 4, 5, 6].map(seed => generate(s.model, s.prompt, { temperature }, seed, s.maxSteps).tokens.join(''))); expect(all(1).size).toBeGreaterThan(2); expect(all(0).size).toBe(1);
    for (const x of samplers!) for (let seed = 1; seed <= 60; seed++) expect(generate(x.model, x.prompt, { temperature: 2 }, seed, x.maxSteps).stop, 'never at a loss').not.toBe('no-context');
  });
  it('the penalty breaks the loop and spoils the room number', () => {
    expect(written('llm07-d-sea', 1)).toMatchObject({ text: '吹著，吹著，吹著，吹著，吹著，', stop: 'most' }); expect(written('llm07-d-sea', 1.2)).toMatchObject({ text: '吹著，浪花拍著石頭', stop: 'end' });
    const third = written('llm07-d-sea', 1.2).steps[2].rows; expect(third.map(r => [r.token, r.before, Number(r.after.toFixed(3))]).slice(0, 2)).toEqual([['吹著', 1.8, 1.5], ['浪花', 1.6, 1.6]]);
    expect([1, 1.2, 2].map(v => written('llm07-d-room', v).text)).toEqual(['303號', '303號', '308號']); const at = (v: number) => written('llm07-d-room', v).steps[2].rows; expect([at(2)[0].after, at(2)[1].after]).toEqual([1, 1.2]);
    const [p3, p8] = at(1).map(r => r.share); expect([wrong('llm07-x-penalty', 0), wrong('llm07-x-penalty', 1)].map(l => l.map(v => v.toFixed(3)))).toEqual([[p3, p8], [p3 / 2, p8]].map(l => l.map(v => v.toFixed(3)))); expect(exercises.find(e => e.id === 'llm07-x-penalty')!.explanation).toContain('從 60.6% 掉到 36.1%，8 變成 44.1%');
  });
  it('the desk: the limit, a stop over two tokens, and one that comes too soon', () => {
    const none = written('llm07-d-desk', 1); expect([none.stop, none.steps.length, none.text.endsWith('\n問：')]).toEqual(['most', 16, true]); expect(written('llm07-d-desk', 1, '\n問：')).toMatchObject({ text: '答：六點開船。', stop: 'stop' }); expect(written('llm07-d-desk', 1, '。').text).toBe('答：六點開船');
    const last = written('llm07-d-desk', 1, '\n問：').steps.slice(-2).map(s => s.rows[s.chosen].token); expect(last).toEqual(['\n', '問：']); says('其實是兩個 token');
  });
  it('the other wrong answers are what the mistakes give, and the right ones stand in every place', () => {
    const [a, b] = wrong('llm07-x-beam', 0); expect([a, b].map(v => v.toFixed(3))).toEqual([0.5 * 0.4 * 0.9 * 0.6, 0.4 * 0.85 * 0.6].map(v => v.toFixed(3))); expect(wrong('llm07-x-keep', 1)[1]).toBeCloseTo(0.2 / 0.38, 3);
    expect(new Set(LLM07.quiz.map(q => q.answer)).size).toBe(4);
  });
});
