import { describe, expect, it } from 'vitest';
import { checkDevopsAnswer, devopsContentProblems, devopsQueryValue, formatDevopsValue, referenceAnswer } from '@/lib/devops/check';
import { driftChecks, evaluateDrift, readDriftRule, sourcesOf, violations } from '@/lib/devops/drift-check';
import { psiThousandths } from '@/lib/devops/drift';
import type { DevopsLessonContent, DriftQuery } from '@/lib/devops/types';
import { driftContent, qualityTask, ruleExercise, tenWeeks } from './support/drift-fixture';

/* OPS14, D9's questions and its alert (docs/curriculum/OPS5_ENGINES.md §7): weeks, answers that are graded late, weeks nobody has graded. */
const ask = (q: Omit<DriftQuery, 'task' | 'drift'>, c: DevopsLessonContent = driftContent()) => formatDevopsValue(devopsQueryValue({ task: 'drift', drift: 'ten', ...q }, c, driftChecks));
const low = { series: 'quality', op: '<' as const, threshold: 850, forMinutes: 0 };

describe('D9: questions about a drift', () => {
  it('the distance of a week, the bin that adds most to it, and a share', () => {
    const d = psiThousandths([500, 300, 200], [80, 12, 8]);
    expect(ask({ metric: 'distance', feature: 'topic', window: 3 })).toBe((d / 1000).toFixed(3)); expect(ask({ metric: 'distance', feature: 'topic', window: 1 })).toBe('0.000');
    expect(ask({ metric: 'top-bin', feature: 'topic', window: 3 })).toBe('運費'); expect(ask({ metric: 'share', feature: 'topic', bin: '進度' })).toBe('50.0%'); expect(ask({ metric: 'share', feature: 'topic', bin: '進度', window: 3 })).toBe('80.0%');
  });
  it('the first week over a distance, the first week that got worse, and the week in which that is known', () => {
    expect(ask({ metric: 'first-over', feature: 'topic', over: 250 })).toBe('3 週'); expect(ask({ metric: 'first-below', below: 850 })).toBe('6 週'); expect(ask({ metric: 'known-below', below: 850 })).toBe('7 週');
  });
  it('refuses a question that the data does not answer', () => {
    expect(() => ask({ metric: 'first-over', feature: 'topic', over: 900 })).toThrow('never'); expect(() => ask({ metric: 'first-below', below: 100 })).toThrow('never'); expect(() => ask({ metric: 'distance', feature: 'topic', window: 11 })).toThrow('window');
    expect(() => ask({ metric: 'top-bin', feature: 'topic', window: 1 })).toThrow('no bin'); expect(() => ask({ metric: 'distance', feature: 'none', window: 1 })).toThrow('feature none'); expect(() => ask({ metric: 'share', feature: 'topic', bin: '海關' })).toThrow('bin 海關');
  });
  it.each([
    ['only the topics moved', {}, '資料漂移', '調查後不處理', [92, 91, 93, 92, 91, 92, 91, 92, 93, 92]],
    ['the topics moved and the answers got worse', {}, '資料漂移', '再訓練', undefined],
  ])('names what changed and what to do first: %s', (_, over, kind, action, correct) => {
    const c = driftContent({ ...over, ...correct && { labels: { delay: 1, correct, total: Array(10).fill(100) } } });
    expect(ask({ metric: 'kind', over: 250, below: 850 }, c)).toBe(kind); expect(ask({ metric: 'action', over: 250, below: 850 }, c)).toBe(action);
  });
  it('worse answers with the same questions are concept drift; another kind of answer is the prediction', () => {
    const [topic, answer] = tenWeeks().features, still = { ...topic, windows: topic.windows.map(() => [50, 30, 20]) };
    const same = driftContent({ features: [still, answer] }); expect([ask({ metric: 'kind', over: 250, below: 850 }, same), ask({ metric: 'action', over: 250, below: 850 }, same)]).toEqual(['概念漂移', '更新文件']);
    const handed = driftContent({ features: [still, { ...answer, windows: answer.windows.map((w, i) => i === 5 ? [40, 60] : w) }] }); expect([ask({ metric: 'kind', over: 250, below: 850 }, handed), ask({ metric: 'action', over: 250, below: 850 }, handed)]).toEqual(['預測分布改變', '回滾']);
  });
});

describe('D9: an alert on weeks', () => {
  it('a rule on the score is judged in the week in which the score is known', () => {
    const r = evaluateDrift(tenWeeks(), low, ['rules']);
    expect(r.values.slice(0, 3)).toEqual([undefined, 920, 910]); expect(r.states).toEqual(['unknown', 'inactive', 'inactive', 'inactive', 'inactive', 'inactive', 'firing', 'firing', 'resolved', 'inactive']);
    expect([r.notifications, r.falseAlerts, r.missed]).toEqual([1, 0, 0]); expect(r.incidents).toEqual([{ id: 'rules', label: '規定改了', start: 5, detectedAt: 6, delay: 1 }]);
  });
  it('the later the grades, the later the notification, by exactly that much; and never more or fewer of them', () => {
    const at = (delay: number) => { const s = tenWeeks(); return evaluateDrift({ ...s, labels: { ...s.labels!, delay } }, low, ['rules']); };
    expect([0, 1, 2].map(d => [at(d).notifications, at(d).falseAlerts, at(d).missed, at(d).incidents[0].detectedAt])).toEqual([[1, 0, 0, 5], [1, 0, 0, 6], [1, 0, 0, 7]]);
    expect(at(2).states.slice(0, 3)).toEqual(['unknown', 'unknown', 'inactive']);
  });
  it('a week that nobody graded is neither good nor 0: it starts nothing, ends nothing and does not count', () => {
    const total = Array(10).fill(100) as number[], correct = [...tenWeeks().labels!.correct]; total[3] = 0; correct[3] = 0;
    const calm = evaluateDrift(tenWeeks({ labels: { delay: 1, correct, total } }), low, ['rules']); expect(calm.states[4]).toBe('unknown'); expect([calm.notifications, calm.falseAlerts]).toEqual([1, 0]);
    const between = { delay: 0, correct: [92, 75, 0, 74, 92, 92, 92, 92, 92, 92], total: [100, 100, 0, 100, 100, 100, 100, 100, 100, 100] }, s = tenWeeks({ labels: between, incidents: [{ id: 'rules', label: '規定改了', start: 1, end: 4 }] });
    expect(evaluateDrift(s, { ...low, forMinutes: 1 }, ['rules']).states.slice(0, 5)).toEqual(['inactive', 'pending', 'unknown', 'firing', 'resolved']);
    expect(evaluateDrift(s, low, ['rules']).notifications).toBe(1);
  });
  it('only what the exercise names has to be found; a notification about anything else is a false alarm', () => {
    const far = { series: 'topic', op: '>' as const, threshold: 250, forMinutes: 0 };
    expect(evaluateDrift(tenWeeks(), far, ['holiday'])).toMatchObject({ notifications: 1, falseAlerts: 0, missed: 0 }); expect(evaluateDrift(tenWeeks(), far, ['rules'])).toMatchObject({ notifications: 1, falseAlerts: 1, missed: 1 });
  });
  it('says what can be watched: every distance, and the score when there is one', () => {
    expect(sourcesOf(tenWeeks()).map(x => [x.id, x.label])).toEqual([['topic', '主題的 PSI'], ['answer', '回答的種類的 PSI'], ['quality', '正確率']]); expect(sourcesOf(tenWeeks({ labels: undefined })).map(x => x.id)).toEqual(['topic', 'answer']);
  });
});

describe('D9: the alert as the learner types it', () => {
  it.each([['topic', '0.25', 250], ['topic', '０．１', 100], ['topic', '1.5', 1500], ['quality', '85', 850], ['quality', '85.5 %', 855], ['quality', '８５％', 850]])('%s %s', (series, threshold, value) => {
    expect(readDriftRule(tenWeeks(), { series, op: '<', threshold, for: '1 週' })).toEqual({ rule: { series, op: '<', threshold: value, forMinutes: 1 }, messages: [] });
  });
  it('says which field cannot be read, and how it is written', () => {
    const words = (a: Record<string, string>) => readDriftRule(tenWeeks(), { series: 'topic', op: '>', threshold: '0.25', for: '0', ...a }).messages;
    expect(words({ threshold: '250' })).toEqual(['PSI 的門檻要填 0 到 10 的數字，最多三位小數，例如 0.05。']); expect(words({ series: 'quality', threshold: '0.8555' })).toEqual(['正確率的門檻要填 0 到 100 的數字，最多一位小數，例如 70。']);
    expect(words({ series: '' })).toEqual(['還沒有選擇「看哪一個數字」。']); expect(words({ op: '' })).toEqual(['還沒有選擇「比較」。']); expect(words({ threshold: '' })).toEqual(['還沒有填「門檻」。']); expect(words({ for: '' })).toEqual(['還沒有填「再持續幾週才通知」。']); expect(words({ for: '兩週' })).toEqual(['「再持續幾週才通知」要填 0 到 60 的整數。']);
  });
  it('tells the learner what went wrong, in weeks', () => {
    const c = driftContent(), e = ruleExercise(), check = (a: Record<string, string>) => checkDevopsAnswer(e, c, { series: 'quality', op: '<', threshold: '85', for: '0', ...a }, driftChecks);
    expect(check({})).toEqual({ ok: true, messages: [] }); expect(referenceAnswer(e, c, driftChecks)).toEqual({ series: 'quality', op: '<', threshold: '85', for: '0' });
    expect(check({ for: '1' }).messages).toEqual(['「規定改了」從第 6 週開始，第 8 週才通知，晚了 2 週，超過 1 週。']); expect(check({ for: '2' }).messages).toEqual(['「規定改了」從頭到尾都沒有通知（漏掉了）。']);
    expect(check({ series: 'topic', op: '>', threshold: '0.25' }).messages).toEqual(['「規定改了」從頭到尾都沒有通知（漏掉了）。', '誤報 1 次（第 3 週），超過上限 0 次。']);
    expect(violations(tenWeeks(), { maxNotifications: 0, maxMissed: 0 }, evaluateDrift(tenWeeks(), low, ['rules']))).toEqual(['通知 1 次，超過上限 0 次。']);
  });
});

describe('D9: what the content check refuses', () => {
  const problems = (c: DevopsLessonContent) => devopsContentProblems(c, driftChecks);
  it('accepts the example, and needs its checks', () => { expect(problems(driftContent())).toEqual([]); expect(devopsContentProblems(driftContent())).toContain('a lesson with a drift needs the drift checks (drift-check.ts)'); });
  it.each([
    [{ incidents: ['flood'] }, 'no incident flood'], [{ incidents: [] }, 'names what has to be found'], [{ constraints: {} }, 'at least one constraint'], [{ drift: 'none' }, 'no drift none'],
    [{ reference: { ...low, series: 'none' } }, 'no none to watch'], [{ reference: { ...low, forMinutes: 2 } }, '漏掉了'], [{ reference: { ...low, threshold: 8500 } }, 'threshold'], [{ reference: { ...low, window: { agg: 'avg' as const, minutes: 2 } } }, 'no window'],
  ])('%j', (over, words) => { expect(problems({ ...driftContent(), exercises: [ruleExercise(qualityTask(over))] }).join('\n')).toContain(words); });
  it('a drift that cannot be drawn', () => { expect(problems(driftContent({ labels: { delay: 1, correct: [1], total: [1] } })).join('\n')).toContain('drift ten: labels'); expect(problems(driftContent({ windowLabel: '' })).join('\n')).toContain('drift ten'); });
});
