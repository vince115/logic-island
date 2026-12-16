import { describe, expect, it } from 'vitest';
import { affectedModels, daysBelow, evaluateModel, firstVersions, inputsOf, judgePromotion, modelInputs, pipelineProblems, promotionIssues, questionInputs, registryOf, runPipelines, simulatePipeline, triggerIssues, type Pipeline, type PipelineEvent, type PipelineTrigger, type PromotionRule } from '@/lib/devops/pipeline';

/* OPS-ENGINES D7 (docs/curriculum/OPS5_ENGINES.md §5). Every number below was worked out by hand before the engine was written. */
const ROWS: [string, number, number][] = [['v1', 900, 990], ['v2', 905, 990], ['v3', 930, 985], ['v4', 925, 960]];
const EVENTS: PipelineEvent[] = [
  { day: 5, kind: 'version', source: 'data', version: 'v2', rows: 400 }, { day: 10, kind: 'drift', source: 'data', metric: 'accuracy', drop: 60 },
  { day: 12, kind: 'version', source: 'data', version: 'v3', rows: 700 }, { day: 20, kind: 'version', source: 'data', version: 'v4', rows: 300 },
  { day: 22, kind: 'drift', source: 'data', metric: 'accuracy', drop: 20 }];
const pipeline = (over: Partial<Pipeline> = {}): Pipeline => ({
  sources: [{ id: 'data', label: '訓練資料', kind: 'data', versions: ['v1', 'v2', 'v3', 'v4'] }, { id: 'code', label: '訓練程式', kind: 'code', versions: ['c1', 'c2'] }, { id: 'exam', label: '評估設定', kind: 'config', versions: ['e1', 'e2'] }],
  metrics: [{ id: 'accuracy', label: '正確率' }, { id: 'safety', label: '安全' }],
  stages: [
    { id: 'fetch', label: '取資料', kind: 'task', minutes: 5, needs: [], uses: ['data'] }, { id: 'validate', label: '驗證資料', kind: 'validate', minutes: 2, needs: ['fetch'], uses: [] },
    { id: 'train', label: '訓練', kind: 'train', minutes: 60, needs: ['validate'], uses: ['code'] }, { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 10, needs: ['train'], uses: ['exam'] },
    { id: 'register', label: '登錄', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] }, { id: 'deploy', label: '部署', kind: 'deploy', minutes: 3, needs: ['register'], uses: [] }],
  results: ROWS.flatMap(([data, accuracy, safety]) => ['c1', 'c2'].flatMap(code => ['e1', 'e2'].map(exam => ({ when: { data, code, exam }, metrics: { accuracy, safety } })))),
  events: EVENTS, promotion: { metric: 'accuracy', by: 5, floors: { safety: 980 }, mode: 'auto' }, days: 30, ...over });
/** The same stages without the last one: what OPS09 works with. */
const noDeploy = (over: Partial<Pipeline> = {}) => pipeline({ stages: pipeline().stages.slice(0, 5), events: [], promotion: undefined, ...over });
const stage = (p: Pipeline, id: string, change: Partial<Pipeline['stages'][number]>) => ({ ...p, stages: p.stages.map(s => s.id === id ? { ...s, ...change } : s) });
const states = (r: { stages: { id: string; state: string }[] }) => r.stages.map(s => s.state).join(' ');
const withApproval = (): Pipeline => { const p = pipeline(), s = p.stages;
  return { ...p, stages: [...s.slice(0, 5), { id: 'approve', label: '核准', kind: 'approve', minutes: 0, needs: ['register'], uses: [] }, { ...s[5], needs: ['approve'] }], promotion: { ...p.promotion!, mode: 'approval' } }; };
const every7: PipelineTrigger = { kind: 'schedule', everyDays: 7 };

describe('D7: which stages run again', () => {
  it('the example worked out by hand: 78 minutes, and 11 when only the evaluation changes', () => {
    const [first, exam, code, data, back] = runPipelines(noDeploy(), [{}, { exam: 'e2' }, { code: 'c2' }, { data: 'v2' }, { data: 'v1', code: 'c1', exam: 'e1' }]);
    expect(first).toMatchObject({ minutes: 78, finish: 78, outcome: 'done' }); expect(states(first)).toBe('ran ran ran ran ran');
    expect(exam.minutes).toBe(11); expect(states(exam)).toBe('cached cached cached ran ran'); expect(exam.stages[3].changed).toEqual(['exam']);
    expect(code.minutes).toBe(71); expect(data.minutes).toBe(78);
    // Back to what has been done before: everything is there.
    expect(back.minutes).toBe(0); expect(states(back)).toBe('cached cached cached cached cached');
  });
  it('what a stage depends on is all that comes before it, and nothing that comes after', () => {
    const p = noDeploy();
    expect(inputsOf(p, 'fetch')).toEqual(['data']); expect(inputsOf(p, 'train')).toEqual(['data', 'code']); expect(inputsOf(p, 'register')).toEqual(['data', 'code', 'exam']);
  });
  it('the minutes are added up, the finish is the longest way through', () => {
    const p = noDeploy(); p.stages.splice(3, 0, { id: 'stats', label: '統計', kind: 'task', minutes: 20, needs: ['validate'], uses: [] });
    const [r] = runPipelines({ ...p, stages: p.stages.map(s => s.id === 'evaluate' ? { ...s, needs: ['train', 'stats'] } : s) }, [{}]);
    expect(r).toMatchObject({ minutes: 98, finish: 78 }); expect(r.stages.find(s => s.id === 'stats')).toMatchObject({ start: 7, finish: 27 });
  });
  it('a gate that stops a run: what follows is skipped, what does not depend on it is not, and it is tried again next time', () => {
    const p = stage(noDeploy(), 'validate', { gate: { metric: 'safety', min: 970 } });
    p.stages.push({ id: 'report', label: '資料報告', kind: 'task', minutes: 4, needs: ['fetch'], uses: [] });
    const [bad, again] = runPipelines(p, [{ data: 'v4' }, {}]);
    expect(states(bad)).toBe('ran failed skipped skipped skipped ran'); expect(bad).toMatchObject({ minutes: 11, outcome: 'failed', stoppedAt: 'validate' });
    expect(bad.stages[1].gate).toEqual({ metric: 'safety', value: 960, min: 970 });
    expect(states(again)).toBe('cached failed skipped skipped skipped cached'); expect(again.minutes).toBe(2);
  });
  it('a deployment is never taken from the cache, unless that model is the one in production', () => {
    const p = pipeline({ events: [], promotion: undefined }), [, , back, same] = runPipelines(p, [{}, { data: 'v2' }, { data: 'v1' }, {}]);
    expect(states(back)).toBe('cached cached cached cached cached ran'); expect(back.minutes).toBe(3); expect(states(same)).toBe('cached cached cached cached cached cached');
  });
});

describe('D7: thirty days', () => {
  const run = (triggers: PipelineTrigger[], over: Partial<Pipeline> = {}) => simulatePipeline(pipeline({ triggers, ...over }));
  const accuracy = (r: ReturnType<typeof simulatePipeline>, from: number, to: number) => r.days.slice(from - 1, to).map(d => d.metrics.accuracy);
  it('every seven days: four days of warning too late, and a version that is not better stays out', () => {
    const r = run([every7]);
    expect(r.runs.map(x => [x.day, x.versions.data, x.outcome])).toEqual([[0, 'v1', 'done'], [7, 'v2', 'done'], [14, 'v3', 'done'], [21, 'v4', 'failed']]);
    // m2 wins by exactly 5 (905 and 900). On day 10 the world changes: 905 − 60. m3 learned from data that came after it.
    expect(r.promotions).toEqual([{ day: 7, from: 'm1', to: 'm2', before: 900, after: 905 }, { day: 14, from: 'm2', to: 'm3', before: 845, after: 930 }]);
    expect(accuracy(r, 7, 15)).toEqual([900, 905, 905, 845, 845, 845, 845, 845, 930]); expect(accuracy(r, 21, 23)).toEqual([930, 910, 910]);
    expect(r.runs[3]).toMatchObject({ stoppedAt: 'deploy' }); expect(r.runs[3].verdict).toEqual({ pass: false, champion: 930, challenger: 925, floors: ['safety'] });
    expect(r.days[27]).toMatchObject({ day: 28, triggered: ['schedule'], live: 'm3' }); expect(r.days[27].run).toBeUndefined();
    expect(r.totals).toEqual({ runs: 4, retrains: 3, minutes: 81 * 3 + 78, promotions: 2 }); expect(daysBelow(r, 'accuracy', 880)).toBe(5);
  });
  it('when production falls below 880: trained on the old data first, because that was all there was', () => {
    const r = run([{ kind: 'metric-below', metric: 'accuracy', min: 880 }]);
    expect(r.runs.map(x => [x.day, x.versions.data])).toEqual([[0, 'v1'], [10, 'v2'], [12, 'v3']]);
    expect(r.promotions.map(x => [x.before, x.after])).toEqual([[840, 845], [845, 930]]);
    // Day 11 is below as well, but nothing is new: the same run again would give the same model.
    expect(r.days[10]).toMatchObject({ triggered: ['metric-below'], live: 'm2' }); expect(r.days[10].run).toBeUndefined(); expect(daysBelow(r, 'accuracy', 880)).toBe(3);
  });
  it('after 1,000 new rows: once, and as soon as the data was there', () => {
    const r = run([{ kind: 'new-rows', rows: 1000 }]);
    expect(r.runs.map(x => x.day)).toEqual([0, 12]); expect(r.totals.retrains).toBe(1); expect(daysBelow(r, 'accuracy', 880)).toBe(3); expect(r.days[12].live).toBe('m2');
  });
  it('exactly the number of rows is enough', () => { expect(run([{ kind: 'new-rows', rows: 1100 }]).runs.map(x => x.day)).toEqual([0, 12]); expect(run([{ kind: 'new-rows', rows: 1101 }]).runs.map(x => x.day)).toEqual([0, 20]); });
  it('a version that comes on the day of the change has learned from it', () => {
    const r = run([{ kind: 'schedule', everyDays: 10 }], { events: [{ day: 10, kind: 'version', source: 'data', version: 'v2' }, { day: 10, kind: 'drift', source: 'data', metric: 'accuracy', drop: 60 }] });
    expect(r.promotions).toEqual([{ day: 10, from: 'm1', to: 'm2', before: 840, after: 905 }]);
  });
  it('a run in which nothing is trained is not a retraining', () => {
    const r = run([every7], { events: [{ day: 3, kind: 'version', source: 'exam', version: 'e2' }] }); expect(r.runs[1].minutes).toBe(11); expect(r.totals).toMatchObject({ runs: 2, retrains: 0, minutes: 92 });
  });
  it('several conditions on one day start one run', () => {
    const r = run([{ kind: 'schedule', everyDays: 12 }, { kind: 'new-rows', rows: 1000 }]); expect(r.runs.map(x => x.day)).toEqual([0, 12, 24]); expect(r.days[11].triggered).toEqual(['schedule', 'new-rows']);
  });
  it('with an approval: it waits, a newer run takes its place, and what is approved is live that day', () => {
    const p = withApproval(), events: PipelineEvent[] = [...EVENTS, { day: 16, kind: 'approve' as const }].sort((a, b) => a.day - b.day), r = simulatePipeline({ ...p, events, triggers: [every7] });
    expect(r.runs.map(x => x.outcome)).toEqual(['done', 'superseded', 'done', 'failed']);
    expect(r.promotions).toEqual([{ day: 16, from: 'm1', to: 'm3', before: 840, after: 930 }]); expect(accuracy(r, 14, 16)).toEqual([840, 840, 930]); expect(daysBelow(r, 'accuracy', 880)).toBe(6);
    // The comparison comes before the person: nobody is asked about a version that is not better.
    expect(r.runs[3]).toMatchObject({ stoppedAt: 'approve' });
  });
  it('rejected: production stays as it is', () => {
    const p = withApproval(), events: PipelineEvent[] = [...EVENTS, { day: 16, kind: 'reject' as const }].sort((a, b) => a.day - b.day), r = simulatePipeline({ ...p, events, triggers: [{ kind: 'new-rows', rows: 1000 }] });
    expect(r.runs[1]).toMatchObject({ outcome: 'failed', stoppedAt: 'approve' }); expect(states(r.runs[1])).toBe('ran ran ran ran ran failed skipped'); expect(r.promotions).toEqual([]); expect(r.days.at(-1)!.live).toBe('m1');
  });
  it('without a promotion rule whatever is trained goes out, also what is worse', () => {
    const r = run([every7], { promotion: undefined }); expect(r.promotions.map(x => x.to)).toEqual(['m2', 'm3', 'm4']); expect(r.promotions[2]).toMatchObject({ day: 21 }); expect(r.days.at(-1)!.metrics.safety).toBe(960);
  });
  it('lineage: what each model was made from, and the models that a bad version reached', () => {
    const r = run([every7]);
    expect(r.models).toEqual([{ id: 'm1', day: 0, versions: { data: 'v1', code: 'c1', exam: 'e1' } }, { id: 'm2', day: 7, versions: { data: 'v2', code: 'c1', exam: 'e1' } }, { id: 'm3', day: 14, versions: { data: 'v3', code: 'c1', exam: 'e1' } }, { id: 'm4', day: 21, versions: { data: 'v4', code: 'c1', exam: 'e1' } }]);
    expect(affectedModels(r.models, 'data', 'v2')).toEqual(['m2']); expect(affectedModels(r.models, 'code', 'c1')).toEqual(['m1', 'm2', 'm3', 'm4']);
  });
  it('the same data gives the same result, and the data is left as it was', () => {
    const p = pipeline({ triggers: [every7] }), copy = structuredClone(p); expect(simulatePipeline(p)).toEqual(simulatePipeline(copy)); expect(p).toEqual(copy);
  });
});

/*
 * An approval is for the model that is to go live now. m1 (v1, 80.0%) goes live on day 0 and m2 (v2, 90.0%) on day 2, both
 * approved; on day 3 the data is v1 again, so the run makes m1 again: everything up to the registration is there already.
 */
describe('D7: an approval is for one going live', () => {
  const back = (over: Partial<Pipeline> = {}, ...more: PipelineEvent[]): Pipeline => { const p = withApproval();
    return { ...p, results: p.results.map(r => ({ ...r, metrics: { accuracy: r.when.data === 'v1' ? 800 : 900, safety: 990 } })), triggers: [{ kind: 'schedule', everyDays: 1 }], days: 6,
      events: [{ day: 1, kind: 'version', source: 'data', version: 'v2' }, { day: 2, kind: 'approve' }, { day: 3, kind: 'version', source: 'data', version: 'v1' }, ...more], ...over }; };
  const run = (p: Pipeline) => { expect(pipelineProblems(p)).toEqual([]); return simulatePipeline(p); };
  it('an old model that is worse does not come back with its old approval: it is compared, and refused', () => {
    const r = run(back());
    expect(r.runs.map(x => [x.day, x.versions.data, x.outcome])).toEqual([[0, 'v1', 'done'], [1, 'v2', 'done'], [3, 'v1', 'failed']]);
    expect(r.runs[2]).toMatchObject({ stoppedAt: 'approve', minutes: 0, verdict: { pass: false, champion: 900, challenger: 800 } }); expect(states(r.runs[2])).toBe('cached cached cached cached cached failed skipped');
    expect(r.promotions).toEqual([{ day: 2, from: 'm1', to: 'm2', before: 800, after: 900 }]); expect(r.days.at(-1)).toMatchObject({ live: 'm2', metrics: { accuracy: 900 } });
  });
  it('without a rule a person decides every time: it waits, and goes out when somebody approves it again', () => {
    const waits = run(back({ promotion: undefined }));
    expect(waits.runs[2]).toMatchObject({ outcome: 'waiting', stoppedAt: 'approve', minutes: 0 }); expect(waits.days.at(-1)!.live).toBe('m2');
    const again = run(back({ promotion: undefined }, { day: 5, kind: 'approve' })); expect(again.runs[2]).toMatchObject({ outcome: 'done', minutes: 3 });
    expect(again.promotions.map(x => [x.day, x.from, x.to])).toEqual([[2, 'm1', 'm2'], [5, 'm2', 'm1']]);
    const no = run(back({ promotion: undefined }, { day: 5, kind: 'reject' })); expect(no.runs[2].outcome).toBe('failed'); expect(no.days.at(-1)!.live).toBe('m2');
  });
  it('an old model that has become the better one wins the comparison, and waits for a new approval', () => {
    // On day 3 the world changes: m2 (v2, from day 1) falls to 75.0%, and the v1 that comes that day has learned from it.
    const change: PipelineEvent = { day: 3, kind: 'drift', source: 'data', metric: 'accuracy', drop: 150 }, r = run(back({}, change));
    expect(r.runs[2]).toMatchObject({ outcome: 'waiting', stoppedAt: 'approve', verdict: { pass: true, champion: 750, challenger: 800, floors: [] } }); expect(r.days.at(-1)!.live).toBe('m2');
    expect(run(back({}, change, { day: 5, kind: 'approve' })).promotions[1]).toEqual({ day: 5, from: 'm2', to: 'm1', before: 750, after: 800 });
  });
  it('the automatic rule at an approve stage compares every time as well', () => {
    const p = back(), r = run({ ...p, promotion: { ...p.promotion!, mode: 'auto' } });
    expect(r.runs[2]).toMatchObject({ outcome: 'failed', stoppedAt: 'approve', verdict: { pass: false, champion: 900, challenger: 800 } }); expect(r.promotions.map(x => x.to)).toEqual(['m2']);
  });
  it('for the model in production there is nothing to approve', () => {
    const p = back({ promotion: undefined }), r = run({ ...p, events: [{ day: 1, kind: 'version', source: 'exam', version: 'e2' }] });
    expect(states(r.runs[1])).toBe('cached cached cached ran ran cached cached'); expect(r.runs[1].outcome).toBe('done');
  });
});

/*
 * Two sets of questions. A model is what it was trained from; new questions only add an evaluation to it, and two models are
 * compared on the same ones. On e2 everybody has less: m1 83.8 instead of 88.0, d3 with c2 86.3 instead of 90.6.
 */
describe('D7: models are compared on the same questions', () => {
  const SCORES: [string, string, number, number, number, number][] = [['d1', 'c1', 880, 940, 838, 925], ['d1', 'c2', 886, 935, 845, 920], ['d2', 'c1', 904, 905, 860, 880], ['d2', 'c2', 912, 895, 866, 870], ['d3', 'c1', 899, 944, 856, 930], ['d3', 'c2', 906, 946, 863, 932]];
  const rule: PromotionRule = { metric: 'accuracy', by: 10, floors: { urgent: 930 }, mode: 'auto' }, newer = (day: number, ...to: [string, string][]) => to.map(([source, version]): PipelineEvent => ({ day, kind: 'version', source, version }));
  const library = (over: Partial<Pipeline> = {}): Pipeline => { const p = pipeline(); return { ...p,
    sources: p.sources.map(s => s.id === 'data' ? { ...s, versions: ['d1', 'd2', 'd3'] } : s), metrics: [{ id: 'accuracy', label: '正確率' }, { id: 'urgent', label: '緊急問題的召回率' }],
    results: SCORES.flatMap(([data, code, a1, u1, a2, u2]) => [{ when: { data, code, exam: 'e1' }, metrics: { accuracy: a1, urgent: u1 } }, { when: { data, code, exam: 'e2' }, metrics: { accuracy: a2, urgent: u2 } }]),
    triggers: [{ kind: 'schedule', everyDays: 1 }], promotion: rule, events: [], days: 3, ...over }; };
  const asked = (over: Partial<Pipeline> = {}) => { const a = withApproval().stages; return library({ stages: a, promotion: { ...rule, mode: 'approval' }, ...over }); };
  const run = (p: Pipeline) => { expect(pipelineProblems(p)).toEqual([]); return simulatePipeline(p); };

  it('what a model is made from, and what it is asked', () => {
    expect(modelInputs(library())).toEqual(['data', 'code']); expect(questionInputs(library())).toEqual(['exam']);
    // An input of the training that the evaluation uses as well is part of the model.
    const p = stage(library(), 'evaluate', { uses: ['exam', 'code'] }); expect(modelInputs(p)).toEqual(['data', 'code']); expect(questionInputs(p)).toEqual(['exam']);
  });
  it('new questions for the model in production: the same model, which does not lose against itself', () => {
    for (const p of [library({ events: newer(1, ['exam', 'e2']) }), asked({ events: newer(1, ['exam', 'e2']) })]) {
      const r = run(p); expect(r.models.map(m => m.id)).toEqual(['m1']);
      expect(r.runs[1]).toMatchObject({ outcome: 'done', minutes: 11 }); expect(r.runs[1].verdict).toBeUndefined(); expect(r.runs[1].again).toBeUndefined();
      expect(states(r.runs[1])).toBe(`cached cached cached ran ran${' cached'.repeat(p.stages.length - 5)}`); expect(r.promotions).toEqual([]);
    }
  });
  it('a challenger on those questions afterwards: 86.3 against 83.8, not against the old 88.0', () => {
    const r = run(library({ events: [...newer(1, ['exam', 'e2']), ...newer(2, ['data', 'd3'], ['code', 'c2'])] }));
    expect(r.runs[2].verdict).toEqual({ pass: true, challenger: 863, champion: 838, floors: [] }); expect(r.promotions).toEqual([{ day: 2, from: 'm1', to: 'm2', before: 838, after: 863 }]);
    // m1 was evaluated on them the day before, so there is nothing to make up for.
    expect(r.runs[2].again).toBeUndefined(); expect(r.runs[2].minutes).toBe(81);
    // Production is measured by the questions of the last comparison.
    expect(r.days.map(d => [d.live, d.metrics.accuracy])).toEqual([['m1', 880], ['m1', 838], ['m2', 863]]);
  });
  it('a challenger that comes with the new questions: the model in production is evaluated again first, and that takes its time', () => {
    const r = run(library({ events: newer(1, ['data', 'd3'], ['code', 'c2'], ['exam', 'e2']) })), [, won] = r.runs;
    expect(won.again).toEqual({ model: 'm1', on: { exam: 'e2' }, minutes: 10 }); expect(won.verdict).toEqual({ pass: true, challenger: 863, champion: 838, floors: [] });
    // 5 + 2 + 60 + 10 + 1 for the challenger, 10 for m1, 3 for the deployment, which waits for the comparison.
    expect(won).toMatchObject({ minutes: 91, finish: 91, outcome: 'done' }); expect(won.stages[5]).toMatchObject({ start: 88, finish: 91 }); expect(r.totals.minutes).toBe(81 + 91);
  });
  it('once is enough: the next challenger finds that evaluation there', () => {
    const r = run(library({ promotion: { ...rule, by: 30 }, events: [...newer(1, ['data', 'd3'], ['code', 'c2'], ['exam', 'e2']), ...newer(2, ['data', 'd2'])] }));
    expect(r.runs[1]).toMatchObject({ outcome: 'failed', stoppedAt: 'deploy', minutes: 88, finish: 88, again: { model: 'm1' } });
    expect(r.runs[2].verdict).toEqual({ pass: false, challenger: 866, champion: 838, floors: ['urgent'] }); expect(r.runs[2].again).toBeUndefined(); expect(r.runs[2].minutes).toBe(78);
  });
  it('with an approval: the extra minutes stay when somebody has approved', () => {
    const r = run(asked({ events: [...newer(1, ['data', 'd3'], ['code', 'c2'], ['exam', 'e2']), { day: 2, kind: 'approve' }] }));
    expect(r.runs[1]).toMatchObject({ outcome: 'done', minutes: 91, finish: 91, again: { model: 'm1', minutes: 10 } }); expect(r.promotions).toEqual([{ day: 2, from: 'm1', to: 'm2', before: 838, after: 863 }]);
    expect(run(asked({ events: newer(1, ['data', 'd3'], ['code', 'c2'], ['exam', 'e2']) })).runs[1]).toMatchObject({ outcome: 'waiting', minutes: 88 });
  });

  const steps: Record<string, string>[] = [{}, { code: 'c2' }, { data: 'd2', code: 'c1' }, { code: 'c2' }, { data: 'd3' }, { exam: 'e2' }];
  const shelf = noDeploy({ ...library(), stages: noDeploy().stages, triggers: undefined, promotion: undefined }), registered = () => registryOf(shelf, steps);
  it('the registry: five models from six runs, the last of them evaluated twice', () => {
    const r = registered(); expect(r.runs).toEqual(runPipelines(shelf, steps)); expect(r.runs.map(x => x.minutes)).toEqual([78, 71, 78, 71, 78, 11]);
    expect(r.models.map(m => `${m.id} ${m.versions.data} ${m.versions.code}`)).toEqual(['m1 d1 c1', 'm2 d1 c2', 'm3 d2 c1', 'm4 d2 c2', 'm5 d3 c2']);
    expect(r.evaluations).toEqual([...['m1', 'm2', 'm3', 'm4', 'm5'].map(model => ({ model, on: { exam: 'e1' } })), { model: 'm5', on: { exam: 'e2' } }]);
  });
  it('without an evaluation on the same questions: they cannot be compared, with no old result and no promotion', () => {
    const r = registered(), m = (id: string) => r.models.find(x => x.id === id)!, judge = (e: string, by = 0, a = 'm5', b?: string) => judgePromotion(shelf, { metric: 'accuracy', by, mode: 'auto' }, m(a), b === undefined ? undefined : m(b), { exam: e }, r.evaluations);
    expect(judge('e2', 0, 'm5', 'm1')).toEqual({ pass: false, missing: ['m1'] }); expect(judge('e2', 0, 'm1', 'm5')).toEqual({ pass: false, missing: ['m1'] }); expect(judge('e2', 0, 'm1', 'm2')).toEqual({ pass: false, missing: ['m1', 'm2'] });
    expect(judge('e2', 0, 'm1')).toEqual({ pass: false, missing: ['m1'] });
    expect(judge('e1', 10, 'm5', 'm1')).toEqual({ pass: true, challenger: 906, champion: 880, floors: [] }); expect(judge('e1', 10, 'm2', 'm1')).toMatchObject({ pass: false, challenger: 886 }); expect(judge('e2')).toEqual({ pass: true, challenger: 863, floors: [] });
  });
  it('evaluating the other one as well makes them comparable: ten more minutes, once', () => {
    const r = registered(), more = evaluateModel(shelf, r, 'm1', { exam: 'e2' });
    expect(more.minutes).toBe(10); expect(more.evaluations).toEqual([...r.evaluations, { model: 'm1', on: { exam: 'e2' } }]); expect(r.evaluations).toHaveLength(6);
    expect(judgePromotion(shelf, rule, r.models[4], r.models[0], { exam: 'e2' }, more.evaluations)).toEqual({ pass: true, challenger: 863, champion: 838, floors: [] });
    expect(evaluateModel(shelf, more, 'm1', { exam: 'e2' })).toEqual({ minutes: 0, evaluations: more.evaluations });
  });
});

describe('D7: what is refused', () => {
  const says = (p: Pipeline, word: string) => expect(pipelineProblems(p).join('; ')).toContain(word);
  it('what is right has no problems', () => {
    for (const p of [pipeline(), pipeline({ triggers: [every7] }), noDeploy(), { ...withApproval(), triggers: [every7] }]) expect(pipelineProblems(p)).toEqual([]);
    expect(firstVersions(pipeline())).toEqual({ data: 'v1', code: 'c1', exam: 'e1' });
  });
  it('a stage that needs itself, a later one or an unknown one (so there are no circles)', () => {
    says(stage(pipeline(), 'fetch', { needs: ['deploy'] }), 'fetch: needs deploy, which is not an earlier stage'); says(stage(pipeline(), 'train', { needs: ['train'] }), 'not an earlier stage'); says(stage(pipeline(), 'train', { uses: ['nothing'] }), 'uses nothing, which is not a source');
  });
  it('results: each combination once, no other input or version, at most 48', () => {
    const p = pipeline(), rows = p.results;
    says({ ...p, results: rows.slice(1) }, 'results: no row for data v1, code c1, exam e1'); says({ ...p, results: [...rows, rows[0]] }, 'two rows for data v1, code c1, exam e1');
    says({ ...p, results: [{ ...rows[0], when: { ...rows[0].when, data: 'v9' } }, ...rows.slice(1)] }, 'data has no version v9'); says({ ...p, results: [{ ...rows[0], when: { ...rows[0].when, seed: '1' } }, ...rows.slice(1)] }, 'seed');
    says({ ...p, results: [{ ...rows[0], metrics: { accuracy: 900 } }, ...rows.slice(1)] }, 'a whole number 0…1000 for each metric');
    const many = { ...p, sources: p.sources.map(s => s.id === 'data' ? { ...s, versions: [...Array(13)].map((_, i) => `v${i + 1}`) } : s) };
    says(many, '52 combinations, more than 48'); expect(pipelineProblems(many)).toHaveLength(1);
  });
  it('a gate may not judge by what its stage cannot have seen', () => {
    const p = stage(pipeline(), 'validate', { gate: { metric: 'accuracy', min: 800 } }); expect(pipelineProblems(p)).toEqual([]);
    says({ ...p, results: p.results.map(r => r.when.code === 'c2' ? { ...r, metrics: { ...r.metrics, accuracy: r.metrics.accuracy + 1 } } : r) }, 'validate: accuracy differs with inputs that the stage does not have');
  });
  it.each<[string, Partial<Pipeline>]>([
    ['days', { days: 0 }], ['days', { days: 121 }], ['events are listed in order', { events: [EVENTS[1], EVENTS[0]] }], ['day 1…30', { events: [{ ...EVENTS[0], day: 31 }] }],
    ['data is already v1', { events: [{ day: 1, kind: 'version', source: 'data', version: 'v1' }] }], ['drop', { events: [{ day: 1, kind: 'drift', source: 'data', metric: 'accuracy', drop: 0 }] }], ['not a data source', { events: [{ day: 1, kind: 'drift', source: 'code', metric: 'accuracy', drop: 5 }] }],
    ['no approve stage', { events: [{ day: 1, kind: 'approve' }] }], ['no approve stage', { promotion: { metric: 'accuracy', by: 5, mode: 'approval' } }], ['unknown metric', { promotion: { metric: 'speed', by: 5, mode: 'auto' } }], ['everyDays', { triggers: [{ kind: 'schedule', everyDays: 0 }] }],
    ['the first run does not reach production', { triggers: [every7], promotion: { metric: 'accuracy', by: 0, floors: { safety: 995 }, mode: 'auto' } }], ['duplicate', { metrics: [{ id: 'a', label: 'a' }, { id: 'a', label: 'b' }] }],
  ])('%s: %#', (word, over) => says(pipeline(over), word));
  it('a result that the model\'s own inputs do not decide, and a change in an input that no result knows', () => {
    // A gate beside the way to the model, on an input that the model does not have: its result in production would be unknown.
    const p = pipeline(); p.stages = p.stages.filter(s => s.id !== 'evaluate').map(s => s.id === 'register' ? { ...s, needs: ['train'] } : s); p.stages.splice(2, 0, { id: 'side', label: '另外檢查', kind: 'task', minutes: 1, needs: ['validate'], uses: ['exam', 'code'], gate: { metric: 'accuracy', min: 1 } });
    says({ ...p, promotion: undefined }, 'register: the model does not have exam, which decides its results');
    const q = pipeline(); q.sources.push({ id: 'notes', label: '備註', kind: 'data', versions: ['n1'] }); q.stages[5] = { ...q.stages[5], uses: ['notes'] };
    says({ ...q, events: [{ day: 1, kind: 'drift', source: 'notes', metric: 'accuracy', drop: 5 }] }, 'notes does not decide any result');
  });
  it('a run that does not fit into a day', () => { says(stage(pipeline({ triggers: [every7] }), 'train', { minutes: 1430 }), 'takes more than a day'); });
  it('a first run that fails before any day can begin, also without triggers', () => { says(pipeline({ promotion: { metric: 'accuracy', by: 0, floors: { safety: 995 }, mode: 'auto' } }), 'the first run does not reach production'); });
  it('triggers need a deployment, and a deployment a registered model', () => {
    says(noDeploy({ triggers: [every7] }), 'a deploy stage'); says({ ...pipeline(), stages: pipeline().stages.filter(s => s.id !== 'register').map(s => s.id === 'deploy' ? { ...s, needs: ['evaluate'] } : s) }, 'a register stage before it');
  });
  it('says it in Chinese to the learner who sets the rules', () => {
    const p = pipeline(), issues = [...triggerIssues(p, { kind: 'schedule', everyDays: 0 }), ...triggerIssues(p, { kind: 'new-rows', rows: 0 }), ...triggerIssues(p, { kind: 'metric-below', metric: 'x', min: -1 }), ...promotionIssues(p, { metric: 'x', by: -1, floors: { safety: 1001 }, mode: 'auto' })];
    expect(issues).toHaveLength(7); for (const i of issues) expect(i.zh).toMatch(/[一-鿿]/);
  });
});
