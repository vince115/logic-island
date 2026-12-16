import { expect, it } from 'vitest';
import { LLM11 } from '@/content/curriculum/content/LLM11';
import { cachedRuns, factsIn, firstOver, requestAt, sentUpTo, tokensIn, type CacheExplorer, type HistoryExplorer, type Strategy } from '@/lib/llm/context';

/* LLM11's prose against the engine: every number it says is worked out here. */
const text = JSON.stringify(LLM11.sections), says = (part: string) => expect(text).toContain(part), n = (v: number) => v.toLocaleString('en-US');
const x = LLM11.llm!.contexts![0] as HistoryExplorer, k = LLM11.llm!.contexts![1] as CacheExplorer, last = x.turns.length, at = (s: Strategy, turn = last) => requestAt(x, turn, s);
const rows = (head: string) => { const t = LLM11.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head.includes(head)); if (t?.type !== 'table') throw new Error(head); return t.rows; };
it('the budget and where it is passed', () => {
  const r = at('truncate'); expect(rows('會不會變多').map(c => c[1])).toEqual([`${x.limit}`, `${x.reserve}`, `${r.system}`, `${r.question}`, `${x.limit} − ${x.reserve} − ${r.system} − ${r.question} = ${r.budget - r.system - r.question}`]);
  const over = firstOver(x); says(`前 ${over - 1} 輪都放得下。第 ${over} 輪要送 ${at('all', over).input} 個，超過可以送的 ${r.budget} 個`);
});
it('the whole conversation, sent again every time: added up without the engine', () => {
  const sizes = x.turns.map(t => [tokensIn(t.user), tokensIn(t.answer)]); let history = tokensIn(x.system), sent = 0; for (const [u, a] of sizes) { sent += history + u; history += u + a; }
  expect(sent).toBe(sentUpTo(x, last, 'all', 400)); expect(firstOver(x, 400)).toBe(0); says(`只有 ${history} 個字，${last} 次呼叫卻一共送出 ${n(sent)} 個輸入 token，大約是 ${Math.round(sent / history)} 倍`);
});
it('what each way leaves out', () => {
  const sees = (s: Strategy, f: string) => factsIn(x, at(s)).some(v => v.text === f) ? '看得到' : '看不到', kept = (s: Strategy) => `第 ${at(s).kept.join('、')} 輪`;
  expect(rows('鑰匙 B12')).toEqual((['truncate', 'summary', 'search'] as const).map((s, i) => [['截斷', '摘要', '檢索'][i], `${at(s).input}`, (at(s).summary ? '摘要和' : '') + kept(s), sees(s, 'B12'), sees(s, '花生')]));
  expect(x.facts.map(f => f.turn)).toEqual([1, 3]);
});
it('the cache', () => {
  const total = (o: 'front' | 'end' | 'window') => { const runs = cachedRuns(k, o); return [n(runs.reduce((s, r) => s + r.input, 0)), n(runs.reduce((s, r) => s + r.cost, 0))]; };
  expect(rows('費用等於幾個 token').map(r => r.slice(1))).toEqual([total('front'), total('end'), total('window')]); says(`第 2 次就命中 ${n(cachedRuns(k, 'end')[1].hit)} 個`); says(`寫入算 ${k.write} 倍`); expect(cachedRuns(k, 'front').every(r => r.hit === 0)).toBe(true);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM11.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), s = String, hit = (o: 'front' | 'end' | 'window', t: number) => cachedRuns(k, o)[t - 1].hit;
  const input = at('all', 4).input, withoutReserve = x.turns.findIndex((_, i) => at('all', i + 1).input > x.limit) + 1;
  expect(wrong('llm11-p-budget')).toEqual([{ input: s(input), total: s(input), over: s(firstOver(x)) }, { input: s(input), total: s(sentUpTo(x, 4, 'all')), over: s(withoutReserve) }]);
  expect(wrong('llm11-p-lost')).toEqual([{ kept: at('search').kept.join(' '), summary: '花生', search: 'B12' }, { kept: at('truncate').kept.join(' '), summary: x.facts.map(f => f.text).join(' '), search: 'B12' }]);
  expect(wrong('llm11-p-cache')).toEqual([{ front: s(k.stable.tokens), end: s(hit('end', 3)), window: s(hit('window', 4)) }, { front: s(hit('front', 3)), end: s(hit('end', 3)), window: s(hit('end', 3)) }]);
});
it('the first exercise\'s sample is the explorer\'s last turn', () => {
  const r = at('truncate'), [sample] = LLM11.exercises[0].samples; expect(sample.input).toBe(`${x.limit} ${x.reserve} ${r.system} ${r.question}\n${x.turns.slice(0, -1).map(t => tokensIn(t.user) + tokensIn(t.answer)).join(' ')}\n`); expect(sample.output).toBe(`kept ${r.kept.join(' ')}\ninput ${r.input}\n`);
});
