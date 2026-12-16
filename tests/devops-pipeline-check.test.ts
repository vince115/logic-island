import { describe, expect, it } from 'vitest';
import { answerKeys, checkDevopsAnswer, devopsContentProblems, devopsQueryValue, referenceAnswer } from '@/lib/devops/check';
import { pipelineChecks, promotionText, readPromotion, tryPromotion } from '@/lib/devops/pipeline-check';
import { scalingChecks } from '@/lib/devops/scaling-check';
import { devopsExplorers, type DevopsLessonContent, type PipelineQuery } from '@/lib/devops/types';
import { delivery, deliveryExplorer, fairExercise, library, pipelineContent, pipelineExplorer, promotionExercise, rerunExercise } from './support/pipeline-fixture';
import { scalingContent } from './support/scaling-fixture';

/* OPS09: the exercises of D7 (docs/curriculum/OPS5_ENGINES.md §5): the pipeline queries, and the promotion rule that three challengers try. */
const c = pipelineContent(), value = (q: Omit<PipelineQuery, 'task' | 'pipeline'>) => { const v = devopsQueryValue({ task: 'pipeline', pipeline: 'library', ...q }, c, pipelineChecks); return v.type === 'number' ? [v.value, v.unit] : v.shown; };
const rule = (a: Record<string, string> = {}) => checkDevopsAnswer(promotionExercise(), c, { ...referenceAnswer(promotionExercise(), c, pipelineChecks), ...a }, pipelineChecks);

describe('pipeline queries', () => {
  it('one more run after the first ones: the stages that run again, and the minutes', () => {
    const only = (change: Record<string, string>) => [value({ metric: 'stages-run', after: 1, change }), value({ metric: 'minutes', after: 1, change })];
    expect(only({ code: 'c2' })).toEqual([[3, '個'], [71, '分鐘']]); expect(only({ data: 'd2' })).toEqual([[5, '個'], [78, '分鐘']]); expect(only({ exam: 'e2' })).toEqual([[2, '個'], [11, '分鐘']]);
    // Without a change: the last of the explorer's own runs.
    expect(value({ metric: 'minutes' })).toEqual([11, '分鐘']); expect(value({ metric: 'minutes', after: 2 })).toEqual([71, '分鐘']);
  });
  it('where a model comes from, and what a version reached', () => {
    expect(value({ metric: 'model-version', model: 'm5', source: 'data' })).toBe('d3'); expect(value({ metric: 'model-version', model: 'm5', source: 'code' })).toBe('c2');
    expect(value({ metric: 'affected', source: 'data', version: 'd2' })).toEqual([2, '個']); expect(value({ metric: 'affected', source: 'code', version: 'c1' })).toEqual([2, '個']);
  });
  it('the one pair that was evaluated on the same questions', () => {
    // m5 on e2 and m1 on e1: other questions. m1 was never asked e2. m4 and m1 on e1: the same.
    expect(value(fairExercise().query as PipelineQuery)).toEqual([3, '']); expect(checkDevopsAnswer(fairExercise(), c, { choice: '2' }, pipelineChecks).ok).toBe(true); expect(checkDevopsAnswer(fairExercise(), c, { choice: '1' }, pipelineChecks).ok).toBe(false);
    const q = fairExercise().query as PipelineQuery; expect(() => value({ ...q, pairs: q.pairs!.slice(0, 2) })).toThrow(/exactly one pair/); expect(() => value({ ...q, pairs: [...q.pairs!, q.pairs![2]] })).toThrow(/exactly one pair/);
  });
  it('where a run stopped: the stage whose gate said no, the one that waits, or nowhere', () => {
    const d: DevopsLessonContent = { pipelines: [deliveryExplorer()], exercises: [] }, stopped = (after: number, x = d) => devopsQueryValue({ task: 'pipeline', pipeline: 'delivery', metric: 'stopped-at', after }, x, pipelineChecks);
    expect([1, 2, 3, 4].map(n => stopped(n).type === 'text' && stopped(n))).toEqual([
      { type: 'text', value: 'done', shown: '部署完成', aliases: ['部署完成', '完成'] }, { type: 'text', value: 'evaluate', shown: '評估', aliases: ['evaluate', '評估'] },
      { type: 'text', value: 'regress', shown: '提示回歸', aliases: ['regress', '提示回歸'] }, { type: 'text', value: 'done', shown: '部署完成', aliases: ['部署完成', '完成'] }]);
    // A stage that waits for a person is where it stands; a pipeline that deploys nothing just finishes.
    const asks = structuredClone(delivery); asks.stages.splice(3, 1, { id: 'approve', label: '核准', kind: 'approve', minutes: 0, needs: ['image'], uses: [] }, { ...asks.stages[3], needs: ['approve'] });
    expect(stopped(1, { pipelines: [deliveryExplorer({ pipeline: asks })], exercises: [] })).toMatchObject({ value: 'approve', shown: '核准' }); expect(value({ metric: 'stopped-at' })).toBe('全部完成');
    const table: DevopsLessonContent['exercises'][number] = { id: 't', title: 't', statement: 's', hints: ['h'], explanation: 'e', mistakes: [{ answer: { a: '部署完成' }, why: 'w' }], kind: 'table', blanks: [{ id: 'a', label: 'a', query: { task: 'pipeline', pipeline: 'delivery', metric: 'stopped-at', after: 2 } }] };
    expect(referenceAnswer(table, d, pipelineChecks)).toEqual({ a: '評估' }); expect(checkDevopsAnswer(table, d, { a: ' 評估 ' }, pipelineChecks).ok).toBe(true); expect(checkDevopsAnswer(table, d, { a: '部署' }, pipelineChecks).ok).toBe(false);
  });
  it('a question that makes no sense is refused', () => {
    expect(() => value({ metric: 'model-version', model: 'm9', source: 'data' })).toThrow(/no model m9/);
    // The questions are no part of a model, so it does not come from them and they reach none.
    expect(() => value({ metric: 'model-version', model: 'm5', source: 'exam' })).toThrow(/exam/); expect(() => value({ metric: 'affected', source: 'exam', version: 'e2' })).toThrow(/exam/);
    expect(() => value({ metric: 'affected', source: 'data', version: 'd9' })).toThrow(/d9/); expect(() => value({ metric: 'minutes', change: { data: 'd9' } })).toThrow(/d9/); expect(() => value({ metric: 'minutes', after: 7 })).toThrow(/after/);
  });
  it('a table of them, with units, and what is wrong', () => {
    expect(referenceAnswer(rerunExercise(), c, pipelineChecks)).toEqual({ code: '3', minutes: '71', reached: '2', from: 'd3' });
    expect(checkDevopsAnswer(rerunExercise(), c, { code: '3 個', minutes: '71 分鐘', reached: '2', from: 'D3' }, pipelineChecks).ok).toBe(true); expect(checkDevopsAnswer(rerunExercise(), c, { code: '5', minutes: '71', reached: '2', from: 'd3' }, pipelineChecks).messages).toHaveLength(1);
  });
});

describe('promotion-rule: one rule, three challengers', () => {
  it('the reference: 1 point more, at least 93% of the urgent ones, and a person decides', () => {
    expect(referenceAnswer(promotionExercise(), c, pipelineChecks)).toEqual({ metric: 'accuracy', by: '1', floor: '93', mode: 'approval' }); expect(answerKeys(promotionExercise(), pipelineChecks)).toEqual(['metric', 'by', 'floor', 'mode']);
    expect(rule()).toEqual({ ok: true, messages: [] }); expect(promotionText(library, promotionExercise().promotion.reference)).toBe('正確率至少多 1 個百分點、緊急問題的召回率至少 93%，通過後由人核准');
  });
  it('another rule that does the same passes: the urgent ones first', () => expect(rule({ metric: 'urgent', by: '0.6', floor: '90' }).ok).toBe(true));
  it('says which model, why, and the numbers behind it', () => {
    expect(rule({ floor: '80' }).messages).toEqual(['m4 會晉升，但應該擋下：緊急問題漏掉更多。正確率 91.2%（現在 88.0%），緊急問題的召回率 89.5%（現在 94.0%）。']);
    expect(rule({ by: '0' }).messages).toEqual(['m2 會晉升，但應該擋下：只多一點，分不出是不是進步。正確率 88.6%（現在 88.0%），緊急問題的召回率 93.5%（現在 94.0%）。']);
    expect(rule({ floor: '95' }).messages).toEqual(['m5 不會晉升，但應該通過：緊急問題的召回率 94.6%，低於你的下限 95%。']);
    expect(rule({ by: '3' }).messages).toEqual(['m5 不會晉升，但應該通過：正確率多 2.6 個百分點，你要求至少 3 個。']); expect(rule({ metric: 'urgent', by: '1', floor: '90' }).messages).toEqual(['m5 不會晉升，但應該通過：緊急問題的召回率多 0.6 個百分點，你要求至少 1 個。']);
    expect(rule({ mode: 'auto' }).messages).toEqual(['這個服務要先由人核准：漏掉緊急問題會影響讀者的安全。']);
  });
  it('a limit reached exactly is enough', () => { expect(rule({ by: '2.6' }).ok).toBe(true); expect(rule({ by: '2.7' }).ok).toBe(false); expect(rule({ floor: '94.6' }).ok).toBe(true); expect(rule({ floor: '94.7' }).ok).toBe(false); });
  it('a field that cannot be read is named, before anything is compared', () => {
    expect(rule({ metric: '' }).messages).toEqual(['還沒有選擇「主要指標」。']); expect(rule({ by: '' }).messages).toEqual(['還沒有填「至少多幾個百分點」。']); expect(rule({ floor: '很高' }).messages).toEqual(['「另一個指標的下限」要填 0 到 100 的數字，最多一位小數。']);
    expect(rule({ by: '0.55' }).messages).toEqual(['「至少多幾個百分點」要填 0 到 100 的數字，最多一位小數。']); expect(rule({ floor: '101' }).messages).toEqual(['「另一個指標的下限」要填 0 到 100 的數字，最多一位小數。']); expect(rule({ mode: '' }).messages).toEqual(['還沒有選擇「通過之後」。']);
    expect(rule({ by: '１ 個百分點', floor: '93.0 %' }).ok).toBe(true);
  });
  it('what each model gets from the rule, for the table under the answer', () => {
    const task = promotionExercise().promotion, read = readPromotion(library, { metric: 'accuracy', by: '1', floor: '80', mode: 'auto' }).rule!;
    expect(tryPromotion(task, c, read).map(x => [x.model, x.verdict.pass, x.ok])).toEqual([['m2', false, true], ['m4', true, false], ['m5', true, true]]);
  });
});

describe('validation', () => {
  const bad = (change: (x: DevopsLessonContent) => void) => { const x = structuredClone(pipelineContent()); change(x); return devopsContentProblems(x, pipelineChecks).join('\n'); };
  it('the explorer is the lesson\'s, and the content is sound', () => { expect(devopsExplorers(c).map(x => x.id)).toEqual(['library']); expect(devopsContentProblems(c, pipelineChecks)).toEqual([]); });
  it('refuses a pipeline, runs, views or a model in production that make no sense', () => {
    expect(bad(x => { x.pipelines![0].pipeline.results.pop(); })).toMatch(/pipeline library: results: no row/); expect(bad(x => { x.pipelines![0].runs[1].change = { code: 'c9' }; })).toMatch(/換程式: code has no version c9/);
    expect(bad(x => { x.pipelines![0].runs[1].change = { seed: '1' }; })).toMatch(/換程式: there is no input seed/); expect(bad(x => { x.pipelines![0].runs = []; })).toMatch(/needs 1…12 runs/); expect(bad(x => { x.pipelines![0].runs[1].label = '第一版'; })).toMatch(/distinct labels/);
    expect(bad(x => { x.pipelines![0].champion = 'm9'; })).toMatch(/no model m9/); expect(bad(x => { x.pipelines![0].champion = undefined; })).toMatch(/compare.*champion/); expect(bad(x => { x.pipelines![0].views = []; })).toMatch(/views/);
    expect(bad(x => { x.pipelines = [1, 2, 3, 4].map(n => pipelineExplorer({ id: n === 1 ? 'library' : `p${n}` })); })).toMatch(/at most 3 pipelines/);
  });
  it('what a run makes has a short name, only on the screen of the runs', () => {
    const of = (over: Parameters<typeof deliveryExplorer>[0]) => devopsContentProblems({ pipelines: [deliveryExplorer(over)], exercises: [rerunExercise()] }, pipelineChecks).filter(p => p.includes('product')).join('\n');
    expect(of({})).toBe(''); expect(of({ product: ' ' })).toMatch(/pipeline delivery: product is a name of 1…6 characters/); expect(of({ product: '一個很長的名稱' })).toMatch(/1…6/);
    expect(of({ views: ['runs', 'lineage'] })).toMatch(/product is for views: \['runs'\] only/); expect(of({ views: undefined })).toMatch(/only/); expect(of({ pipeline: { ...delivery, promotion: { metric: 'pass', by: 0, mode: 'auto' } } })).toMatch(/no promotion/);
  });
  it('refuses a task whose reference fails, whose models have no common questions, or that asks for nothing', () => {
    const task = (change: (t: ReturnType<typeof promotionExercise>['promotion']) => void) => bad(x => change((x.exercises[2] as ReturnType<typeof promotionExercise>).promotion));
    expect(task(t => { t.reference.by = 0; })).toMatch(/reference.*m2 會晉升/); expect(task(t => { t.on = { exam: 'e2' }; })).toMatch(/m2, m4, m1 .*no evaluation on e2/); expect(task(t => { t.cases = [t.cases[2]]; })).toMatch(/one to promote and one to stop/);
    expect(task(t => { t.cases[0].model = 'm9'; })).toMatch(/no model m9/); expect(task(t => { t.pipeline = 'none'; })).toMatch(/no pipeline none/); expect(task(t => { t.cases[0].because = ' '; })).toMatch(/m2 needs a reason/);
  });
  it('each stage brings its own checks, and none is passed over in silence', () => {
    expect(devopsContentProblems(c).join()).toMatch(/pipeline checks/); expect(devopsContentProblems(c, scalingChecks).join()).toMatch(/pipeline checks/);
    const both = { ...scalingContent(), pipelines: [pipelineExplorer()], exercises: [...scalingContent().exercises, ...pipelineContent().exercises] }; expect(devopsContentProblems(both, { ...scalingChecks, ...pipelineChecks })).toEqual([]);
    expect(() => devopsQueryValue({ task: 'pipeline', pipeline: 'library', metric: 'minutes' }, c, scalingChecks)).toThrow(/pipeline checks/);
  });
});
