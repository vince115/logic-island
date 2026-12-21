import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM21 } from '@/content/curriculum/content/LLM21';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { bestMethod, inGb, LEARNED_BYTES, roomOf, train, type MemoryExplorer, type Method, type RankExplorer, type TuningKind } from '@/lib/llm/adapter';
import { metaOf } from './support/llm-meta';

/* LLM21's prose against the engine: the memory of three ways of tuning, the errors it names, the programs, and what the lesson says it did not do. */
const text = JSON.stringify(LLM21.sections), says = (part: string) => expect(text).toContain(part), section = (id: string) => JSON.stringify(LLM21.sections.find(s => s.id === id));
const of = <T,>(id: string) => LLM21.llm!.adapters!.find(a => a.id === id) as T;
const memory = of<MemoryExplorer>('llm21-a-memory'), low = of<RankExplorer>('llm21-a-low'), wide = of<RankExplorer>('llm21-a-wide');
const held = (x: RankExplorer, size: number, m: Method, step?: number) => { const t = train(x, size, m); return (step === undefined ? t.held : t.shown.find(s => s.step === step)!.held).toFixed(3); };
const total = (k: TuningKind, rank = 16) => inGb(roomOf(memory, k, rank).total).toFixed(2);

it('says first that no language model was tuned, and marks the real steps as not run, with the date and the versions', () => {
  expect(LLM21.sections[0].blocks[0]).toMatchObject({ type: 'callout', title: '這一課沒有微調語言模型' });
  for (const part of ['沒有在這裡執行過', '2026-12-17', 'PEFT 0.22.0', 'TRL 1.20.0', 'bitsandbytes 0.51.0']) expect(section('llm21-real')).toContain(part);
});
it('the table of memory, and the sums around it', () => {
  const table = LLM21.sections.find(s => s.id === 'llm21-memory')!.blocks.filter(b => b.type === 'table')[1]; if (table?.type !== 'table') throw new Error('table');
  const gb = (v: number) => v ? `${inGb(v).toFixed(2)} GB` : '0 GB', row = (name: string, k: TuningKind) => { const r = roomOf(memory, k, 16); return [name, gb(r.frozen), gb(r.total - r.frozen), gb(r.total)]; };
  expect(table.rows).toEqual([row('全部微調', 'full'), row('LoRA，秩 16', 'lora'), row('QLoRA，秩 16', 'qlora')]);
  expect(LEARNED_BYTES).toEqual({ weight: 2, slope: 2, states: 8 }); says('一個參數要 12 個位元組'); const learned = roomOf(memory, 'lora', 16).learned;
  says(`只學 ${learned.toLocaleString('en-US')} 個數字，占全部的 ${(learned / memory.params * 100).toFixed(2)}%`); says('14 GB 變成 3.94 GB'); says('也就是 3.5 GB'); expect(memory.params / 2 / 1e9).toBe(3.5);
  expect(LLM21.motivation).toContain('84 GB'); expect(Number(total('full'))).toBeGreaterThan(24); for (const k of ['lora', 'qlora'] as const) expect(Number(total(k))).toBeLessThan(24);
});
it('a change of rank 2: rank 1 cannot learn it, and with 8 examples everything at once learns the noise', () => {
  const said = section('llm21-rank'); expect(low.change).toBe(2); expect(wide.change).toBe(8);
  expect(said).toContain(`秩 1 的評估誤差是 ${held(low, 40, 1)}`); expect(said).toContain(`秩 2 降到 ${held(low, 40, 2)}`); expect(bestMethod(low, 40)).toBe(2); expect(bestMethod(low, 8)).toBe(2);
  expect(said).toContain(`訓練誤差是 ${train(low, 8, 'full').train.toFixed(3)}，看起來很完美，評估誤差卻是 ${held(low, 8, 'full')}`); expect(said).toContain(`是 ${train(low, 8, 2).train.toFixed(3)}，評估誤差只有 ${held(low, 8, 2)}`);
  expect(said).toContain(`第 100 步的評估誤差是 ${held(low, 8, 'full', 100)}，到第 600 步變成 ${held(low, 8, 'full')}`);
});
it('a change of full rank: a low rank cannot hold it, with few examples or many', () => {
  expect(section('llm21-rank')).toContain(`全部微調的評估誤差是 ${held(wide, 40, 'full')}，秩 4 是 ${held(wide, 40, 4)}，秩 2 是 ${held(wide, 40, 2)}`); for (const size of wide.sizes) expect(bestMethod(wide, size), `${size}`).toBe('full');
});
it('the programs say what the prose says of them', () => {
  const lines = (id: string) => LLM21.examples.find(e => e.id === id)!.output!.trimEnd().split('\n');
  const rows = lines('llm21-e-lora').slice(1, 5).map(l => JSON.parse(l) as number[]); for (const r of rows) expect(r).toEqual([1, 0, 2, 0].map(v => v * r[0] + 0)); expect(lines('llm21-e-lora').join()).toContain('True'); expect(lines('llm21-e-lora').at(-1)).toBe('4096 × 4096，秩 16：0.78%');
  expect(lines('llm21-e-stop').slice(-2)).toEqual(['停止', '用第 300 步存的檔案，評估誤差 1.02']); expect(lines('llm21-e-data')[1]).toBe('訓練 5 筆；評估 1 筆');
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM21.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), at = (size: number) => ({ early: held(low, size, 'full', 100), late: held(low, size, 'full'), low: held(low, size, 2) });
  const [other, part] = wrong('llm21-p-memory') as Record<string, string>[]; expect(Number(other.lora)).toBeCloseTo(Number(total('lora')), 2); expect(Number(other.qlora)).toBeCloseTo(Number(total('qlora')), 2); expect(other.count).toBe((roomOf(memory, 'lora', 16).learned / 1e6).toFixed(2));
  const r = roomOf(memory, 'lora', 64); expect(part.lora).toBe(inGb(r.total - r.frozen).toFixed(2)); const [trained, more] = wrong('llm21-p-over') as Record<string, string>[]; expect(more).toEqual(at(40));
  const full = train(low, 8, 'full'); expect([trained.early, Number(trained.late).toFixed(3), trained.low]).toEqual([full.shown.find(s => s.step === 100)!.train.toFixed(3), full.train.toFixed(3), train(low, 8, 2).train.toFixed(3)]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM21.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM21', 'large-language-models', llmFromBlueprint('LLM21', 's', 60)); expect(meta).toMatchObject({ activity: 'adapter-lab', capabilities: ['python-code', 'llm-explorer'] });
  expect(validateContent(meta, LLM21, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM21)).toEqual([]);
});
