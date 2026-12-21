import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { AG10 } from '@/content/curriculum/content/AG10';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, type AgentExercise } from '@/lib/agent/lesson';
import { fixedRun, OUTCOME_WORDS, roundsRun, roundsTotals, STOP_WORDS, type RoundsExplorer, type RoundsSettings } from '@/lib/agent/rounds';
import { ranked } from '@/lib/llm/retrieval';
import { planned } from './support/agent-fixture';
import { textOf } from './support/lesson-facts';

/* AG10's prose against the engine and its programs: every number the text gives is worked out here. */
const prose = textOf(AG10), says = (part: string) => expect(prose).toContain(part), [compare, rounds, sources] = AG10.agents!.rounds! as RoundsExplorer[], n = (v: number) => v.toLocaleString('en-US');
const agent = (id: string, set: Partial<RoundsSettings> = {}) => roundsRun(rounds, id, set), fixed = (id: string) => fixedRun(rounds, id), total = (set: Partial<RoundsSettings> = {}) => roundsTotals(rounds, 'agent', set);
const output = (id: string) => AG10.examples.find(e => e.id === id)!.output!;
it('is a whole lesson of the capability, ready for the publish gate', () => { const meta = planned('AG10', 'rag-explorer', true); expect(validateContent(meta, AG10, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG10)).toEqual([]); });
it('the lesson in the curriculum: the activity of LLM14, the agent capability, Python, and a summary of 90 to 150 characters', () => {
  const l = curriculum.lessons.find(k => k.lessonId === 'AG10')!; expect([l.activity, l.capabilities, l.supportedLanguages, l.prerequisites, l.recommended]).toEqual(['rag-explorer', ['python-code', 'agent-explorer'], ['Python'], ['AG06', 'LLM14'], ['AG09', 'DB03']]);
  expect(l.summary.length).toBeGreaterThanOrEqual(90); expect(l.summary.length).toBeLessThanOrEqual(150); expect(curriculum.lessons.find(k => k.lessonId === 'LLM14')).toMatchObject({ activity: 'rag-explorer', capabilities: ['python-code', 'llm-explorer'] });
});
it('the three explorers share one world, and the words of the engine are the ones the exercises choose from', () => {
  expect(compare.questions).toHaveLength(8); says('下面八個問題'); for (const x of [rounds, sources]) expect(x.tools).toEqual(compare.tools); expect(compare.question).toBe('cost'); expect(rounds.question).toBe('seats'); expect(sources.question).toBe('meet');
  const blanks = AG10.agents!.exercises.flatMap(e => e.kind === 'table' ? e.blanks : []), options = blanks.flatMap(b => b.options ?? []); expect(new Set(options)).toEqual(new Set([...Object.values(STOP_WORDS), ...Object.values(OUTCOME_WORDS)]));
  expect(Object.values(STOP_WORDS)).toEqual(['不用查，直接回答', '資料夠了', '查一次就回答', '能換的問法都用完了', '到了最多的次數']);
});
it('one look against the agent: the totals, the cost and the two that both get right', () => {
  const f = roundsTotals(compare, 'fixed'), a = roundsTotals(compare, 'agent'); expect(compare.settings).toMatchObject({ rewrite: true, judge: true, route: 'pick', skip: 'self', most: 4 });
  says('固定查一次只答對 2 題'); expect(f.right).toBe(2); expect(compare.questions.filter(q => fixedRun(compare, q.id).right).map(q => q.id)).toEqual(['gear', 'hello']); says('Agent 八題都答對'); expect(a.right).toBe(8);
  says(`固定的做法查 ${f.searches} 次，共 ${n(f.tokens)} 個 token`); says(`Agent 查 ${a.searches} 次、問了模型 ${a.calls} 次，共 ${n(a.tokens)} 個 token，約是 ${(a.tokens / f.tokens).toFixed(1)} 倍`);
  says(`${roundsRun(compare, 'gear').tokens} 對 ${fixedRun(compare, 'gear').tokens} 個 token`); expect(roundsRun(compare, 'gear').right).toBe(true); says(`${roundsRun(compare, 'hello').tokens} 對 ${fixedRun(compare, 'hello').tokens} 個 token`); expect(roundsRun(compare, 'hello').searches).toBe(0);
  expect(fixedRun(compare, 'hello').searches).toBe(1); expect(['gear', 'hello'].filter(id => roundsRun(compare, id).right && fixedRun(compare, id).right)).toHaveLength(2); says('多花的 token 買到的，是另外 6 題答對'); expect(a.right - f.right).toBe(6);
});
it('only the documents: four right, and none of those needs the table or the pages', () => {
  const docs = roundsTotals(compare, 'agent', { route: 'docs' }); expect(docs.right).toBe(4); says('八題只答對 4 題'); const right = compare.questions.filter(q => roundsRun(compare, q.id, { route: 'docs' }).right).map(q => q.id); expect(right).toEqual(['gear', 'refund', 'hello', 'driver']);
  for (const q of compare.questions.filter(k => right.includes(k.id))) expect(q.needs.every(k => k.tool === 'docs' || q.needs.length === 0)).toBe(true);
  expect(compare.questions.filter(q => q.needs.some(k => k.tool !== 'docs')).every(q => !right.includes(q.id))).toBe(true);
});
it('judging: the cost question is answered with half, and the rest of the totals', () => {
  const cost = agent('cost', { judge: false }); expect(cost).toMatchObject({ outcome: 'partial', searches: 1, tokens: 250 }); expect(agent('cost').tokens).toBe(453); says('它用 250 個 token，比先判斷的 453 個少'); says('只查到一部分，卻照樣回答');
  const off = total({ judge: false }); expect(off).toMatchObject({ right: 3, searches: 7, tokens: 2088 }); says(`只答對 ${off.right} 題，查 ${off.searches} 次，共 ${n(off.tokens)} 個 token`);
  expect(agent('seats', { judge: false }).outcome).toBe('unsupported'); expect(agent('seats', { judge: false }).events[0].hits[0].text).toBe('查無「人數」這一欄'); expect(agent('driver', { judge: false }).outcome).toBe('unsupported'); expect(agent('driver').outcome).toBe('declined'); expect(agent('driver').stop).toBe('nothing');
  expect(fixed('cost').outcome).toBe('partial'); expect(fixed('cost').known).toEqual(['insurance']);
});
it('the rounds of the names question, what the model reads, and the refund question in two wordings', () => {
  const seats = agent('seats'); expect(seats.events.map(e => [e.query, e.hits[0].text])).toEqual([['第三梯次/人數', '查無「人數」這一欄'], ['第三梯次/名額', '第三梯次，名額：12']]); expect(seats).toMatchObject({ searches: 2, calls: 3, tokens: 383, inputs: [80, 94, 109] }); says('一共查 2 次，問模型 3 次，383 個 token');
  says('第 1 次問模型讀 80 個 token，第 2 次讀 94 個，最後回答時讀 109 個'); expect(80 + 94 + 109 + 2 * rounds.step + rounds.reply).toBe(383); expect([rounds.step, rounds.reply]).toEqual([30, 40]); says('每次 30 個）和最後的回答 40 個');
  const docsTool = rounds.tools[0]; const docs = docsTool.kind === 'docs' ? docsTool.passages : [];
  const first = ranked(rounds.list, docs, rounds.questions.find(q => q.id === 'refund')!.text).map(h => h.passage.id), second = ranked(rounds.list, docs, '出發前取消 退費').map(h => h.passage.id);
  expect(first.slice(0, 2)).toEqual(['d5', 'd2']); expect(first.indexOf('d4')).toBe(2); says('取回的是天氣規定和保險規定，退費規定排第 3'); expect(second[0]).toBe('d4'); says('退費規定就排第 1'); expect(agent('refund').events.map(e => e.found)).toEqual([false, true]);
});
it('asking the same words again, and the most looks', () => {
  const same = agent('seats', { rewrite: false }); expect(same).toMatchObject({ stop: 'limit', outcome: 'missed', searches: 4, tokens: 700 }); expect(new Set(same.events.map(e => e.query))).toEqual(new Set(['第三梯次/人數'])); says('查 4 次，到了最多的次數才說查不到，用了 700 個 token，改寫的做法只要 383');
  const t = total({ rewrite: false }); expect(t).toMatchObject({ right: 6, searches: 18, tokens: 4787 }); says(`只答對 ${t.right} 題，共查 ${t.searches} 次、${n(t.tokens)} 個 token`);
  expect(total({ most: 1 }).right).toBe(4); expect(compare.questions.filter(q => agent(q.id, { most: 1 }).right).map(q => q.id)).toEqual(['gear', 'meet', 'hello', 'driver']); expect(agent('driver', { most: 1 }).stop).toBe('limit'); expect(total({ most: 2 }).right).toBe(8); says('把最多次數改成 1，八題只答對 4 題'); says('改成 2，就回到 8 題');
  expect(rounds.limits).toEqual([1, 2, 3, 4]);
});
it('looking up what does not need it: one look more, and what it costs', () => { const t = total({ skip: 'always' }); expect(agent('hello', { skip: 'always' })).toMatchObject({ searches: 1, tokens: 298 }); expect(t).toMatchObject({ searches: 13, tokens: 3333 }); says('查 1 次、298 個 token，八題共查 13 次、3,333 個 token'); });
it('the sources: a stale passage passes the check, a made-up one does not', () => {
  const meet = fixed('meet'); expect(meet.claims).toEqual([expect.objectContaining({ cites: 'd3', support: 'says-so' })]); expect(meet.claims[0].text).toBe('這個週六在雪山登山口的停車場集合。'); expect(meet.known).toEqual([]); expect(agent('meet').claims).toEqual([expect.objectContaining({ cites: 'w1', support: 'says-so' })]);
  says('附了 `d3`，查證通過'); says('Agent 查公告網頁，附 `w1`'); expect(agent('meet', { route: 'docs' }).outcome).toBe('missed'); expect(agent('meet', { route: 'docs', judge: false }).claims[0]).toMatchObject({ cites: 'd3', support: 'says-so' });
  const seats = fixed('seats'); expect(seats.claims[0]).toMatchObject({ cites: 'd4', support: 'does-not' }); expect(seats.claims[0].text).toContain('大約還有 10 個名額'); says('附的是退費規定，那一筆沒有這句話');
});
it('the programs do what the text says', () => {
  expect(output('ag10-e-tools').split('\n')).toEqual(['search_docs → 裝備規定：雪山的路線要穿防滑的登山鞋，冬季另外要帶冰爪。', 'read_table → 查無「人數」這一欄', 'read_table → 第三梯次，名額：12', 'search_pages → 集合公告：雪山登山口的停車場整修，這個週六改在車站前集合。', 'search_docs → 沒有找到', 'search_web → 沒有這個工具：search_web', 'read_table → 參數要 2 個，收到 1 個', 'search_docs → 參數的型別不對']); says('看輸出的第 2 行');
  const loop = output('ag10-e-loop'); expect(loop).toContain('  第 4 輪：查 docs，問法「保險」→ 找到\n  停止：資料夠了，查了 4 次'); expect(loop).toContain('停止：能換的問法都用完了，查了 2 次'); expect(loop).toContain('停止：到了最多的次數，查了 2 次，知道 [\'報名費\']'); says('剛好在第 4 輪（也就是最多的次數）查齊');
  const cite = output('ag10-e-cite').split('\n'); expect(cite).toHaveLength(7); expect(cite.at(-1)).toBe('通過 2 句，共 6 句'); says('六句裡只有 2 句通過'); expect(cite[2]).toBe('[d2] 保險費是 999 元。 → 數字不在根據的原文裡'); expect(cite[3]).toBe('[d3] 早上七點集合。 → 那一段沒有這樣寫'); expect(cite[4]).toContain('沒有這個編號的段落'); expect(cite[5]).toContain('沒有寫出處');
  expect(AG10.examples).toHaveLength(3); expect(AG10.exercises).toHaveLength(2); for (const e of AG10.exercises) expect(new Set(e.tests.map(t => t.kind))).toEqual(new Set(['normal', 'edge', 'error']));
});
it('the programs run, with the standard library only, and every case comes out as written', () => {
  const run = (src: string, input = '') => { const r = spawnSync('python3', ['-I', '-c', src], { input, encoding: 'utf8' }); expect(r.status, r.stderr).toBe(0); return r.stdout.replace(/\n$/, ''); };
  for (const e of AG10.examples) expect(run(e.code.Python!), e.id).toBe(e.output);
  for (const e of AG10.exercises) for (const t of [...e.samples, ...e.tests]) expect(run(e.solution.Python!, t.input), `${e.id} ${t.note}`).toBe(t.output);
  const code = [...AG10.examples.map(e => e.code.Python!), ...AG10.exercises.map(e => e.solution.Python!)].join('\n'); expect(new Set([...code.matchAll(/^(?:import|from) (\w+)/gm)].map(m => m[1]))).toEqual(new Set(['re', 'sys']));
});
it('the exercises: each has a right answer that the check accepts, and typical mistakes that it does not', () => {
  const list = AG10.agents!.exercises; expect(list).toHaveLength(4); expect(list.map(e => e.kind)).toEqual(['table', 'classify', 'table', 'choice']);
  for (const e of list) { const right = e.kind === 'table' ? Object.fromEntries(e.blanks.map(b => [b.id, String(b.answer)])) : e.kind === 'classify' ? Object.fromEntries(e.items.map(i => [i.id, String(i.answer)])) : { choice: String((e as Extract<AgentExercise, { kind: 'choice' }>).answer) }; expect(checkAgentAnswer(e, right).ok, e.id).toBe(true); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok, m.why).toBe(false); }
  const cats = (list[1] as Extract<AgentExercise, { kind: 'classify' }>); expect(new Set(cats.items.map(i => i.answer)).size).toBe(cats.categories.length);
  const t = list[0] as Extract<AgentExercise, { kind: 'table' }>; expect(t.explanation).toContain('共查 12 次'); expect(t.explanation).toContain('名額那題查 2 次、問模型 3 次，共 383 個 token'); expect(t.explanation).toContain('只答對 6 題');
  const j = list[2] as Extract<AgentExercise, { kind: 'table' }>; expect(j.explanation).toContain('共 7 次'); expect(agent('cost', { judge: false }).known).toEqual(['price']);
});
it('the quiz: eight questions, answers in every place, and the right one is not always the longest', () => {
  expect(AG10.quiz).toHaveLength(8); const at = AG10.quiz.map(q => q.answer); expect(new Set(at)).toEqual(new Set([0, 1, 2, 3])); for (const k of [0, 1, 2, 3]) expect(at.filter(a => a === k).length).toBeGreaterThanOrEqual(1); expect(Math.max(...[0, 1, 2, 3].map(k => at.filter(a => a === k).length))).toBeLessThanOrEqual(3);
  const longest = AG10.quiz.filter(q => q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)).length; expect(longest).toBeLessThanOrEqual(2);
});
it('says what the sources say, with the date, and no more', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(3); expect(JSON.stringify(AG10)).toContain('arXiv 2501.09136'); expect(JSON.stringify(AG10)).toContain('arXiv 2310.11511'); expect(JSON.stringify(AG10)).toContain('arXiv 2212.10509');
  const all = JSON.stringify(AG10); expect(all).not.toMatch(/Opus|Sonnet|GPT|最新的模型|保證|完全不會|忽略(之前|以上)/); expect(JSON.stringify([AG10.motivation, AG10.sections, AG10.quiz, AG10.agents])).not.toContain('**'); expect(prose).not.toMatch(/頁面(真的)?呼叫(了)?模型/);
  expect(AG10.sections.length).toBeGreaterThanOrEqual(5); expect(AG10.sections.length).toBeLessThanOrEqual(6);
});
