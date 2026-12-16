import { describe, expect, it } from 'vitest';
import { answerKeys, checkDevopsAnswer, devopsContentProblems, devopsQueryValue, referenceAnswer } from '@/lib/devops/check';
import type { PipelineTrigger, PromotionRule } from '@/lib/devops/pipeline';
import { cautions, happenings, limitTexts, outcomeOf, planText, readTriggers, retrainChecks, simulateRetraining, singleTriggers, stretches, tryPlan } from '@/lib/devops/retrain-check';
import { devopsExplorers, type DevopsLessonContent, type RetrainingExplorer, type RetrainTask } from '@/lib/devops/types';
import { busy, countExercise, planExercise, quiet, retrainContent, retrainTask } from './support/retrain-fixture';

/* OPS12: D7 over the days. Ten days each, worked out by hand from the rules in pipeline.ts; approvals come on days 6 and 9. */
const every = (everyDays: number): PipelineTrigger => ({ kind: 'schedule', everyDays }), rows = (n: number): PipelineTrigger => ({ kind: 'new-rows', rows: n }), below = (min: number): PipelineTrigger => ({ kind: 'metric-below', metric: 'accuracy', min });
const rule: PromotionRule = { metric: 'accuracy', by: 10, floors: { urgent: 940 }, mode: 'approval' };
const after = (x: RetrainingExplorer, triggers: PipelineTrigger[], mode: PromotionRule['mode'] = 'approval') => { const o = outcomeOf(x, simulateRetraining(x, { triggers, promotion: { ...rule, mode } })); return [o.retrains, o.below, o.live, o.end.accuracy]; };
const story = (x: RetrainingExplorer, triggers: PipelineTrigger[], promotion = rule) => { const plan = { triggers, promotion }, h = happenings(x, plan, simulateRetraining(x, plan)); return { idle: h.idle, days: Object.fromEntries(h.days.map(d => [d.day, d.notes])) }; };

describe('what the days come to', () => {
  it.each<[string, PipelineTrigger[], unknown[]]>([
    // Day 2: v1 wins by 0.5 only. Day 5: v2, live on day 6. Day 8: v3, live on day 9. x never trains.
    ['every day', [every(1)], [3, 1, 'v3', 950]],
    // Day 4: v1, 0.5 more. Day 8: v3, live on day 9; below on days 5 to 8.
    ['every 4 days', [every(4)], [2, 4, 'v3', 950]],
    // Day 5: v2, live on day 6. Day 10: v3 waits.
    ['every 5 days', [every(5)], [2, 1, 'v2', 930]],
    ['every 7 days: only the broken import', [every(7)], [0, 6, 'v0', 860]],
    ['200 rows: days 5 and 8', [rows(200)], [2, 1, 'v3', 950]],
    ['1,000 rows: never', [rows(1000)], [0, 6, 'v0', 860]],
    ['below 88%: day 5, and then it is good enough', [below(880)], [1, 1, 'v2', 930]],
  ])('%s', (_, triggers, want) => { expect(after(busy(), triggers)).toEqual(want); });
  it('by itself a model is live the day after; on the day it is trained production is still the old one', () => { expect(after(busy(), [every(4)], 'auto')).toEqual([2, 4, 'v3', 950]); expect(after(busy(), [every(5)], 'auto')).toEqual([2, 1, 'v2', 930]); expect(after(busy(), [every(6)], 'auto')).toEqual([1, 2, 'v2', 930]); expect(after(busy(), [every(6)])).toEqual([1, 4, 'v2', 930]); });
  it('in a quiet term the rows never come together', () => { expect(after(quiet(), [rows(200)])).toEqual([0, 9, 'q0', 860]); expect(after(quiet(), [below(880)])).toEqual([1, 4, 'q1', 925]); });
  it('the stretches of days on which production is the same', () => {
    const x = busy(), t = simulateRetraining(x, { triggers: [rows(200)], promotion: rule });
    expect(stretches(x, t).map(s => [s.from, s.to, s.live, s.metrics.accuracy])).toEqual([[1, 4, 'v0', 900], [5, 5, 'v0', 860], [6, 8, 'v2', 930], [9, 10, 'v3', 950]]);
  });
});

describe('what happened on which day', () => {
  it('new data, the change, what started a run, a person, a model that goes live', () => {
    expect(story(busy(), [rows(200), below(880)])).toEqual({ idle: 0, days: {
      0: ['正式環境是 v0 訓練出來的模型，準確率 90.0%'], 2: ['新資料 v1，100 筆'],
      5: ['新資料 v2，200 筆', '環境變了：這天以前的資料訓練出來的模型，準確率少 4 個百分點', '觸發再訓練（累積 200 筆、準確率低於 88%），用 v2', '訓練完成，分數也通過了，等人核准'],
      6: ['有人核准，v2 的模型上線：準確率從 86.0% 變成 93.0%'], 7: ['新資料 x，10 筆'],
      8: ['新資料 v3，300 筆', '觸發再訓練（累積 200 筆），用 v3', '訓練完成，分數也通過了，等人核准'], 9: ['有人核准，v3 的模型上線：準確率從 93.0% 變成 95.0%'] } });
  });
  it('why a run went no further: the gate, too little more, too little of the other metric', () => {
    expect(story(busy(), [every(7)]).days[7]).toContain('停在「驗證資料」：合格的比例 93.0%，低於 99.0%，沒有訓練');
    expect(story(busy(), [every(2)]).days[2]).toContain('訓練完成，但停在「核准」：準確率 90.5%，只比正式環境多 0.5 個百分點，要多 1 個');
    expect(story(busy(), [every(8)], { ...rule, floors: { urgent: 950 } }).days[8]).toContain('訓練完成，但停在「核准」：緊急的比例 94.5%，低於 95%');
  });
  it('nobody looked before a newer run; a trigger with nothing new to learn from is only counted', () => {
    const daily = story(busy(), [every(1)], { ...rule, by: 0 }); expect(daily.days[2]).toContain('訓練完成，分數也通過了，等人核准；還沒有人看，就被第 5 天的執行取代');
    expect(story(quiet(), [below(880)])).toMatchObject({ idle: 3, days: { 3: expect.arrayContaining(['觸發再訓練（準確率低於 88%），用 q1']) } });
  });
  it('a model that goes live by itself does so after its run, on the same day', () => { expect(story(busy(), [every(5)], { ...rule, mode: 'auto' }).days[5].slice(-2)).toEqual(['觸發再訓練（每 5 天），用 v2', 'v2 的模型上線：準確率從 86.0% 變成 93.0%']); });
});

describe('the triggers as the learner types them', () => {
  const read = (a: Record<string, string>) => readTriggers(busy(), a);
  it('an empty field is a trigger that is not used; full-width digits, commas and units are fine', () => {
    expect(read({ everyDays: '７ 天', rows: '', min: '' }).triggers).toEqual([every(7)]); expect(read({ rows: '1,000 筆', min: '88.5%' }).triggers).toEqual([rows(1000), below(885)]); expect(read({ everyDays: '30 日', rows: '1000 則' }).triggers).toEqual([every(30), rows(1000)]);
  });
  it.each<[Record<string, string>, string]>([[{}, '至少要填一種觸發條件。'], [{ everyDays: '0' }, '每幾天訓練一次要填 1 到 120 的整數。'], [{ everyDays: '7.5' }, '每幾天訓練一次要填 1 到 120 的整數。'], [{ rows: 'x' }, '累積幾筆新資料要填 1 到 10,000,000 的整數。'], [{ min: '88.55' }, '「準確率低於幾 % 就訓練」要填 0 到 100 的數字，最多一位小數，例如 88 或 88.5。']])('%o', (a, message) => { expect(read(a)).toEqual({ messages: [message] }); });
});

describe('the questions', () => {
  const c = retrainContent(), ask = (q: object) => devopsQueryValue({ task: 'retrain', retraining: 'busy', triggers: [every(6)], ...q } as never, c, retrainChecks);
  it('trainings, bad days, and whose data is live at the end; with the pipeline\'s own way to decide, or another', () => {
    expect(ask({ metric: 'retrains' })).toMatchObject({ value: 1, unit: '次' }); expect(ask({ metric: 'days-below' })).toMatchObject({ value: 4, unit: '天' }); expect(ask({ metric: 'days-below', mode: 'auto' })).toMatchObject({ value: 2 }); expect(ask({ metric: 'live-at-end' })).toMatchObject({ shown: 'v2' });
  });
  it('a question that cannot be answered is said', () => { expect(() => ask({ metric: 'minutes' })).toThrow('unknown retraining metric minutes'); expect(() => ask({ metric: 'retrains', triggers: [] })).toThrow('needs a trigger'); expect(() => ask({ metric: 'retrains', retraining: 'no' })).toThrow('no retraining no'); });
  it('answered in the shared box', () => { const e = countExercise(); expect(referenceAnswer(e, c, retrainChecks)).toEqual({ r: '2', b: '1', l: 'v2' }); expect(checkDevopsAnswer(e, c, { r: '2 次', b: '1天', l: 'V2' }, retrainChecks).ok).toBe(true); });
});

describe('the plan', () => {
  const c = retrainContent(), good = { rows: '200', min: '88', metric: 'accuracy', by: '1', floor: '94', mode: 'approval' }, check = (a: Record<string, string>) => checkDevopsAnswer(planExercise(), c, { ...good, ...a }, retrainChecks);
  it('the reference passes, and so does any other plan that meets the limits', () => {
    expect(referenceAnswer(planExercise(), c, retrainChecks)).toEqual(good); expect(answerKeys(planExercise(), retrainChecks)).toEqual(['everyDays', 'rows', 'min', 'metric', 'by', 'floor', 'mode']);
    expect(check({}).ok).toBe(true); expect(check({ rows: '150', min: '90', by: '2' }).ok).toBe(true);
  });
  it('one that does not says in which term, what, and by how much', () => {
    expect(check({ min: '' }).messages).toEqual(['安靜：準確率低於 88% 有 9 天，最多 4 天。']); expect(check({ rows: '' }).messages).toEqual(['忙碌：最後一天的準確率是 93.0%，至少要 94.5%。']);
    expect(check({ everyDays: '2' }).messages).toEqual(['忙碌：再訓練 3 次，最多 2 次。']); expect(check({ mode: 'auto' }).messages).toEqual(['這個服務要先由人核准：分錯會影響讀者。']);
  });
  it('what is missing is said before anything is simulated', () => { expect(check({ rows: '', min: '', by: '' }).messages).toEqual(['至少要填一種觸發條件。', '還沒有填「至少多幾個百分點」。']); });
  it('a model that must never be live', () => {
    const task = retrainTask(); task.terms[0].limits.never = { version: 'v2', because: '測試' }; expect(tryPlan(task, c, task.reference)[0].broken).toEqual(['v2 訓練出來的模型在第 6 天已經上線：測試']);
  });
  it('the model that is there at the start was approved long ago: a stricter rule does not take it away', () => {
    expect(check({ floor: '96' }).messages).toEqual(['忙碌：準確率低於 88% 有 6 天，最多 2 天。', '忙碌：最後一天的準確率是 86.0%，至少要 94.5%。', '安靜：準確率低於 88% 有 9 天，最多 4 天。']);
    expect(check({ metric: 'urgent', by: '0', floor: '91' }).ok).toBe(false); expect(story(busy(), [every(7)], { ...rule, floors: { urgent: 1000 } }).days[0]).toEqual(['正式環境是 v0 訓練出來的模型，準確率 90.0%']);
  });
  it('a plan that meets the limits is told what it has not shown: nothing in it looks at the results, or its floor would let the forbidden model through', () => {
    const task = retrainTask(), of = (triggers: PipelineTrigger[], promotion = rule) => cautions(task, c, { triggers, promotion }).map(x => x.why);
    expect(of([rows(200), below(880)])).toEqual([]); expect(of([rows(200)])).toEqual(['你的觸發條件沒有一種會看正式環境的分數：換一個學期，分數掉了它們也不知道。']);
    expect(of([rows(200), below(860)])).toEqual(['「準確率低於 86%」在這些學期裡一次都沒有成立：分數掉了，它可能也不會有反應。']); expect(of([rows(200), below(861)])).toEqual([]);
    const mild = retrainContent(), change = mild.retrainings![1].pipeline.events.find(e => e.kind === 'drift')!; if (change.kind === 'drift') change.drop = 30;
    expect(cautions(task, mild, { triggers: [rows(200), below(861)], promotion: rule }).map(x => x.why)).toEqual(['「準確率低於 86.1%」只在一部分的學期成立過：分數掉了，它可能也不會有反應。']);
    // x never gets past the validation; v1 would, with a rule that asks for nothing.
    task.terms[0].limits.never = { version: 'v1', because: '測試' }; expect(of([rows(200), below(880)])).toEqual([]);
    expect(of([rows(200), below(880)], { ...rule, by: 0 })).toEqual(['它的緊急的比例是 95.0%，沒有低於你的下限 94%。這一次它沒有上線，是因為沒有訓練到它。']);
    expect(of([rows(200), below(880)], { ...rule, by: 0, floors: { urgent: 951 } })).toEqual([]);
  });
  it('in words', () => {
    expect(planText(busy(), retrainTask().reference)).toBe('累積 200 筆，或準確率低於 88%就再訓練；準確率至少多 1 個百分點、緊急的比例至少 94%，通過後由人核准');
    expect(limitTexts(busy(), retrainTask().terms[0].limits)).toEqual(['最多再訓練 2 次', '準確率低於 88% 最多 2 天', '最後一天的準確率至少 94.5%', 'x 訓練出來的模型不能上線（那一批匯入錯了）']);
  });
});

describe('what a lesson may not say', () => {
  const problems = (change: (c: DevopsLessonContent, task: RetrainTask) => void) => { const task = retrainTask(), c: DevopsLessonContent = { ...retrainContent(), exercises: [planExercise(task)] }; change(c, task); return devopsContentProblems(c, retrainChecks); };
  it('the fixture is fine, its explorers are the lesson\'s, and without the checks nothing is judged', () => {
    expect(problems(() => {})).toEqual([]); expect(devopsContentProblems(retrainContent(), retrainChecks)).toEqual([]); expect(devopsExplorers(retrainContent()).map(x => x.id)).toEqual(['busy', 'quiet']);
    expect(devopsContentProblems(retrainContent())).toEqual(['a lesson with a retrain needs the retrain checks (retrain-check.ts)']);
  });
  it('a reference that fails its own limits', () => { expect(problems((_, t) => { t.terms[0].limits.maxRetrains = 1; })).toEqual([expect.stringContaining('the reference plan fails: 忙碌：再訓練 2 次，最多 1 次。')]); });
  it('one trigger that does it alone: then nobody needs to think of a second', () => {
    expect(problems((_, t) => { t.terms[1].limits.maxDaysBelow = 9; })).toEqual(['exercise plan: one trigger does it alone: 累積 300 筆']); expect(problems((_, t) => { t.terms[0].limits = { maxRetrains: 2, maxDaysBelow: 2 }; })).toEqual([expect.stringContaining('one trigger does it alone')]);
  });
  it('a typical mistake that passes', () => { const e = planExercise(); e.mistakes[0].answer.min = '88'; expect(devopsContentProblems({ ...retrainContent(), exercises: [e] }, retrainChecks)).toEqual(['exercise plan: the typical mistake "安靜的學期一次都沒有觸發" passes the check']); });
  it('one term, terms that differ, a version there is not', () => {
    expect(problems((_, t) => { t.terms.pop(); })).toEqual([expect.stringContaining('two or more terms')]); expect(problems(c => { c.retrainings![1].threshold.min = 870; })).toEqual([expect.stringContaining('the same threshold')]);
    expect(problems((_, t) => { t.terms[0].limits.never!.version = 'v9'; })).toEqual([expect.stringContaining('never names a version of the data')]);
  });
  it('an explorer without triggers, without a person to ask, with a threshold of what a gate judges', () => {
    const only = (change: (x: RetrainingExplorer) => void) => problems(c => { change(c.retrainings![0]); c.exercises = []; });
    expect(only(x => { x.pipeline.triggers = []; })).toEqual([expect.stringContaining('retraining busy: needs one to three triggers')]); expect(only(x => { x.pipeline.triggers = [every(5), every(7)]; })).toEqual([expect.stringContaining('of different kinds')]);
    expect(only(x => { x.threshold.metric = 'ok'; })).toEqual([expect.stringContaining('of a metric that no gate judges')]); expect(only(x => { delete x.pipeline.promotion; })).toEqual([expect.stringContaining('needs a promotion rule')]);
  });
  it('every value of one trigger that makes a difference is tried', () => {
    const all = singleTriggers(busy()), same = (a: PipelineTrigger[], x: RetrainingExplorer) => JSON.stringify(stretches(x, simulateRetraining(x, { triggers: a, promotion: rule })));
    for (const x of [busy(), quiet()]) {
      const seen = new Set(singleTriggers(x).map(t => same([t], x)));
      for (let n = 1; n <= 700; n += 3) expect(seen.has(same([rows(n)], x)) || same([rows(n)], x) === same([rows(1_000_000)], x), `${n} rows`).toBe(true); for (let m = 600; m <= 1000; m++) expect(seen.has(same([below(m)], x)) || same([below(m)], x) === same([below(0)], x), `below ${m}`).toBe(true);
    }
    expect(all.filter(t => t.kind === 'schedule')).toHaveLength(10);
  });
});
