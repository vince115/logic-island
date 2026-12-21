import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM22 } from '@/content/curriculum/content/LLM22';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { bestLength, cacheRun, draftRun, gain, keepChance, keptShare, positionBytes, remainder, slotsRun, WAYS, type InferenceExplorer } from '@/lib/llm/inference';
import { metaOf } from './support/llm-meta';

/* LLM22's prose against the engine: what the cache saves and takes, the two schedules, a draft being checked, and what it is worth. */
const section = (id: string) => JSON.stringify(LLM22.sections.find(s => s.id === id)), tableOf = (id: string) => { const t = LLM22.sections.find(s => s.id === id)!.blocks.find(b => b.type === 'table'); if (t?.type !== 'table') throw new Error(id); return t; };
const of = <V extends InferenceExplorer['view']>(view: V) => LLM22.llm!.inferences!.find(x => x.view === view) as Extract<InferenceExplorer, { view: V }>;
const cache = of('cache'), slots = of('slots'), draft = of('draft'), speed = of('speed');

it('the cache: the sums of the example, and of a longer one', () => {
  const said = section('llm22-cache'), on = cacheRun(cache, true), off = cacheRun(cache, false); expect(said).toContain(`提示有 ${cache.prompt.length} 個位置，回答有 ${cache.answer.length} 個`); expect(said).toContain(`一共 ${on.total} 個。沒有快取時`); expect(said).toContain(`${off.steps.map(s => s.computed).join('、')}，一共 ${off.total} 個`);
  const long = { ...cache, prompt: Array.from({ length: 40 }, () => 'a'), answer: Array.from({ length: 9 }, () => 'b') }, sums = (p: number, n: number) => [p + n - 1, n * p + n * (n - 1) / 2]; expect([cacheRun(long, true).total, cacheRun(long, false).total]).toEqual(sums(40, 9));
  expect(said).toContain(`有快取要算 ${sums(1000, 200)[0].toLocaleString('en-US')} 個位置，沒有快取要算 ${sums(1000, 200)[1].toLocaleString('en-US')} 個`); const q = LLM22.quiz.find(x => x.id === 'llm22-q-total')!; expect(q.options.slice(0, 2)).toEqual(sums(100, 10).map(v => v.toLocaleString('en-US')));
});
it('the memory: one position, one conversation, and how many fit', () => {
  const bytes = positionBytes(cache.model); expect(section('llm22-memory')).toContain(`2 × 32 × 8 × 128 × 2 ＝ ${bytes.toLocaleString('en-US')} 位元組`); expect(section('llm22-memory')).toContain(`${(bytes * 4096 / 1e6).toFixed(2)} MB`); expect(Math.floor(24e9 / (bytes * 20000))).toBe(9); expect(LLM22.llm!.exercises[0].explanation).toContain('只放得下 9 個');
});
it('the schedules: the table, and who finishes when', () => {
  const r = { static: slotsRun(slots, 'static'), continuous: slotsRun(slots, 'continuous') }, all = slots.requests.reduce((s, q) => s + q.length, 0), said = section('llm22-batch');
  expect(tableOf('llm22-batch').rows).toEqual([['全部寫完', ...WAYS.map(w => `${r[w].steps} 步`)], ['沒有用到的格子', ...WAYS.map(w => `${r[w].unused} 格`)], ['平均每一步寫出', ...WAYS.map(w => `${(all / r[w].steps).toFixed(2)} 個 token`)]]);
  expect(said).toContain(`小林第 ${r.static.finish.lin} 步就寫完了，位子卻要等小方寫到第 ${r.static.finish.fang} 步，所以小吳到第 ${r.static.finish.wu} 步`); expect(said).toContain(`小吳提早到第 ${r.continuous.finish.wu} 步，全部的人 ${r.continuous.steps} 步`);
});
it('the draft: the first round as the text tells it, and the table that shows nothing changes', () => {
  const round = draftRun(draft, draft.length).rounds[0], word = (i: number) => draft.words[i]; expect(round.drafted.map(word)).toEqual(['開放', '到', '週日']); expect(round.checks.map(c => c.kept)).toEqual([true, true, false]); expect(word(round.extra)).toBe('五點'); expect(section('llm22-draft')).toContain('小模型寫了「開放、到、週日」。前兩個留下，「週日」被拒絕，大模型改寫成「五點」');
  const p = draft.big[0], q = draft.small[0], refused = 1 - keptShare(p, q), more = remainder(p, q), two = (v: number) => v.toFixed(2); expect(section('llm22-draft')).toContain(`拒絕的機率一共是 ${two(refused)}`);
  expect(tableOf('llm22-draft').rows).toEqual(draft.words.flatMap((w, i) => { if (!p[i] && !q[i]) return []; const kept = q[i] ? q[i] * keepChance(p[i], q[i]) : 0, added = refused * more[i]; expect(kept + added).toBeCloseTo(p[i], 12); return [[w, two(p[i]), two(q[i]), two(kept), two(added), two(kept + added)]]; }));
});
it('what a draft is worth, and that it is a sum and not a measurement', () => {
  const said = section('llm22-worth'), best = bestLength(speed, 0.7, 0.1), x = (k: number, c: number, g: number) => gain(k, c, g).toFixed(2); expect(said).toContain(`先寫 ${best} 個最划算，是原本的 ${x(0.7, 0.1, best)} 倍。寫到 8 個，只剩 ${x(0.7, 0.1, 8)} 倍`); expect(said).toContain(`先寫 8 個只有 ${x(0.5, 0.3, 8)} 倍`); expect(said).toContain('這些倍數不是實測');
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM22.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer as Record<string, string>), mb = (tokens: number, k: number) => (positionBytes(cache.model) * tokens * k / 1e6).toFixed(1);
  expect(wrong('llm22-x-memory')).toEqual([0.5, 2].map(k => ({ short: mb(1000, k), long: mb(20000, k) }))); const at = (w: 'static' | 'continuous', id: string) => `${slotsRun(slots, w).finish[id]}`;
  expect(wrong('llm22-x-slots')).toEqual([{ static: at('static', 'wu'), continuous: at('continuous', 'wu'), fang: '8' }, { static: at('static', 'ye'), continuous: at('static', 'ye'), fang: '8' }]);
  const p = draft.big[3], q = draft.small[3], used = [1, 4, 5], mean = used.reduce((s, i) => s + keepChance(p[i], q[i]), 0) / 3; expect(wrong('llm22-x-draft')[1].all).toBe(mean.toFixed(2)); expect(Number(wrong('llm22-x-draft')[0].five)).toBeCloseTo(p[4] / q[4], 12);
  const [, , said] = LLM22.llm!.exercises; expect(said.statement).toContain(`大模型的機率：週日 ${p[1]}、五點 ${p[4]}、句號 ${p[5]}；小模型的機率：週日 ${q[1]}、五點 ${q[4]}、句號 ${q[5]}`);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM22.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM22', 'large-language-models', llmFromBlueprint('LLM22', 's', 55)); expect(meta).toMatchObject({ activity: 'inference-lab', capabilities: ['llm-explorer'] });
  expect(validateContent(meta, LLM22, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM22)).toEqual([]);
});
