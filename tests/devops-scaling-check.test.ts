import { describe, expect, it } from 'vitest';
import { answerKeys, checkDevopsAnswer, devopsContentProblems, devopsQueryValue, referenceAnswer } from '@/lib/devops/check';
import { simulateScaling } from '@/lib/devops/scaling';
import { scalingChecks, scalingConstraintTexts, scalingFor, simulateDays } from '@/lib/devops/scaling-check';
import { devopsExplorers, type DevopsQuery } from '@/lib/devops/types';
import { byUse, exam, planExercise, scalingContent, scalingExplorers, tableExercise } from './support/scaling-fixture';

/* OPS08: the exercises of D8 (docs/curriculum/OPS5_ENGINES.md §6): the scaling queries, and the plan that three days try. */
const c = scalingContent(), value = (q: Omit<DevopsQuery & { task: 'scaling' }, 'task' | 'scaling'>) => { const v = devopsQueryValue({ task: 'scaling', scaling: 'peak', ...q }, c, scalingChecks); return v.type === 'number' ? [v.value, v.unit] : v; };
const plan = (a: Record<string, string> = {}) => checkDevopsAnswer(planExercise(), c, { ...referenceAnswer(planExercise(), c, scalingChecks), ...a }, scalingChecks);

describe('scaling queries', () => {
  it('a number from the simulation, with its unit', () => {
    expect(value({ metric: 'served' })).toEqual([1560, '個']);
    expect(value({ metric: 'rejected' })).toEqual([360, '個']);
    expect(value({ metric: 'max-queue' })).toEqual([300, '個']);
    expect(value({ metric: 'waiting' })).toEqual([0, '個']);
    expect(value({ metric: 'longest-wait' })).toEqual([3, '分鐘']);
    expect(value({ metric: 'peak-instances' })).toEqual([4, '台']);
    expect(value({ metric: 'instance-minutes' })).toEqual([32, '執行個體分鐘']);
  });
  it('at a minute: what is ready, what runs (the starting ones too), what waits', () => {
    expect(value({ metric: 'ready-at', minute: 4 })).toEqual([1, '台']);
    expect(value({ metric: 'running-at', minute: 4 })).toEqual([4, '台']);
    expect(value({ metric: 'queue-at', minute: 2 })).toEqual([220, '個']);
    expect(() => value({ metric: 'ready-at' })).toThrow(/minute/);
    expect(() => value({ metric: 'ready-at', minute: 12 })).toThrow(/minute/);
  });
  it('with another rule, queue limit or cold start in place of the scenario\'s', () => {
    expect(value({ metric: 'rejected', rule: byUse })).toEqual([480, '個']);
    expect(value({ metric: 'instance-minutes', rule: byUse })).toEqual([31, '執行個體分鐘']);
    expect(value({ metric: 'longest-wait', queueMax: 0 })).toEqual([0, '分鐘']);
    expect(value({ metric: 'ready-at', minute: 3, startSeconds: 0 })).toEqual([4, '台']);
    // A fixed number of instances starts with that many, whatever the scenario starts with.
    expect(value({ metric: 'ready-at', minute: 0, rule: { ...byUse, min: 3, max: 3 } })).toEqual([3, '台']);
    expect(() => value({ metric: 'rejected', rule: { ...byUse, target: 0 } })).toThrow(/target/);
  });
  it('a table of them: either order of the answers is not the same', () => {
    expect(referenceAnswer(tableExercise(), c, scalingChecks)).toEqual({ queue: '360', use: '480' });
    expect(checkDevopsAnswer(tableExercise(), c, { queue: '360 個', use: '480' }, scalingChecks).ok).toBe(true);
    expect(checkDevopsAnswer(tableExercise(), c, { queue: '480', use: '360' }, scalingChecks).ok).toBe(false);
  });
  it('「台」 is a unit like any other', () => {
    const e = { ...tableExercise(), kind: 'number' as const, blank: { id: 'x', label: '尖峰', query: { task: 'scaling' as const, scaling: 'peak', metric: 'peak-instances' as const } } };
    expect(checkDevopsAnswer(e, c, { value: '4 台' }, scalingChecks).ok).toBe(true);
  });
  it('without the stage\'s checks it says so: the exercise box of the other lessons does not have them', () => {
    expect(() => devopsQueryValue({ task: 'scaling', scaling: 'peak', metric: 'served' }, c)).toThrow(/scaling checks/);
  });
});

describe('scaling-plan: one plan, three days', () => {
  it('the reference passes: 120 rejected and 168 instance-minutes, 120 on a calm day, two minutes\' wait when there is too much', () => {
    const e = planExercise(), [exam, calm, over] = simulateDays(e.scaling, c, e.scaling.reference);
    expect(exam).toMatchObject({ day: { label: '考試週' }, result: { totals: { rejected: 120, instanceMinutes: 168, longestWait: 2 } }, broken: [] });
    expect(calm).toMatchObject({ day: { label: '平常日' }, result: { totals: { rejected: 0, instanceMinutes: 120, longestWait: 0 } }, broken: [] });
    expect(over).toMatchObject({ day: { label: '超量日' }, result: { totals: { rejected: 2040, longestWait: 2 } }, broken: [] });
    expect(plan()).toEqual({ ok: true, messages: [] });
    expect(answerKeys(e, scalingChecks)).toEqual(['metric', 'target', 'min', 'max', 'downAfter', 'queueMax']);
  });
  it('any other plan that meets them passes as well: by utilization', () => expect(plan({ metric: 'utilization', target: '80', downAfter: '2' }).ok).toBe(true));
  it('says which day, and by how much', () => {
    expect(plan({ min: '2' }).messages).toEqual(['考試週：拒絕了 360 個請求，比上限 180 個多 180 個。']);
    expect(plan({ queueMax: '0' }).messages).toEqual(['考試週：拒絕了 480 個請求，比上限 180 個多 300 個。']);
    expect(plan({ min: '5' }).messages).toEqual(['考試週：用了 200 執行個體分鐘，比上限 170 多 30。', '平常日：用了 200 執行個體分鐘，比上限 120 多 80。']);
    expect(plan({ downAfter: '12' }).messages).toEqual(['考試週：用了 213 執行個體分鐘，比上限 170 多 43。']);
    expect(plan({ queueMax: '3000' }).messages).toEqual(['超量日：有人等了 5 分鐘才被處理，比上限 3 分鐘多 2 分鐘。']);
  });
  it('each condition is the only one that stops some plan', () => {
    const only = ([{ min: '2' }, { downAfter: '12' }, { queueMax: '3000' }] as Record<string, string>[]).map(a => plan(a).messages.length);
    expect(only).toEqual([1, 1, 1]);
    // The calm day's: 4 instances at the least, taken away at once, cost 160 there and no more than 170 in the exam week.
    expect(plan({ min: '4', max: '5', target: '120', downAfter: '1', queueMax: '300' }).messages).toEqual([expect.stringMatching(/^平常日：/)]);
  });
  it('a field that cannot be read is named, before anything is simulated', () => {
    expect(plan({ target: '' }).messages).toEqual(['還沒有填「目標」。']);
    expect(plan({ queueMax: '3001' }).messages).toEqual(['佇列上限要填 0 到 3,000 的整數，0 代表沒有佇列。']);
    expect(plan({ queueMax: '沒有' }).messages).toEqual(['佇列上限要填 0 到 3,000 的整數，0 代表沒有佇列。']);
    expect(plan({ max: '9' }).messages).toEqual(['最多幾台不能超過 8 台。']);
    expect(plan({ min: '6', max: '5' }).messages).toEqual(['最少幾個執行個體要填 0 以上、不超過上限的整數。']);
    expect(plan({ metric: 'utilization', target: '150' }).messages).toEqual(['目標使用率要填 1 到 100 的整數（%）。']);
    expect(plan({ metric: '' }).messages).toEqual(['還沒有選擇「看什麼」。']);
  });
  it('full-width digits and a unit are read', () => expect(plan({ queueMax: '３６０ 個', min: '3 台', downAfter: '3 分鐘' }).ok).toBe(true));
  it('the conditions in words, day by day', () => expect(planExercise().scaling.days.map(d => `${d.label}：${scalingConstraintTexts(d.constraints).join('、')}`)).toEqual([
    '考試週：拒絕最多 180 個、執行個體分鐘最多 170', '平常日：執行個體分鐘最多 120', '超量日：最久等 3 分鐘']));
});

describe('validation', () => {
  it('the explorers are the lesson\'s, and the content is sound', () => {
    expect(devopsExplorers(c).map(x => x.id)).toEqual(['peak', 'exam']);
    expect(devopsContentProblems(c, scalingChecks)).toEqual([]);
  });
  it('refuses a scenario, a rule beside it or a plan that cannot be simulated', () => {
    const bad = (change: (x: ReturnType<typeof scalingContent>) => void) => { const x = structuredClone(scalingContent()); change(x); return devopsContentProblems(x, scalingChecks).join('\n'); };
    expect(bad(x => { x.scalings![0].scenario.queueMax = -1; })).toMatch(/scaling peak: queueMax/);
    expect(bad(x => { x.scalings![0].versus![0].rule.target = 0; })).toMatch(/scaling peak: 看使用率 80%: target/);
    const task = (change: (t: ReturnType<typeof planExercise>['scaling']) => void) => bad(x => change((x.exercises[1] as ReturnType<typeof planExercise>).scaling));
    expect(task(t => { t.scaling = 'none'; })).toMatch(/no scaling none/);
    expect(task(t => { t.days[1].load = [60]; })).toMatch(/平常日: the load has one whole number/);
    expect(task(t => { t.days[1].constraints = {}; })).toMatch(/平常日 needs a constraint/);
    expect(task(t => { t.days[0].constraints.maxRejected = 100; })).toMatch(/reference.*拒絕了 120 個請求/);
    expect(task(t => { t.maxInstances = 7; })).toMatch(/reference/);
    expect(task(t => { t.days = []; })).toMatch(/needs a day/);
  });
  it('a content with a scaling needs its checks: none is passed over in silence', () => expect(devopsContentProblems(c).join()).toMatch(/scaling checks/));
});

it('a scenario with another rule keeps everything else', () => {
  const x = scalingExplorers()[1].scenario;
  expect(scalingFor(x, {})).toEqual(exam);
  expect(simulateScaling(scalingFor(x, { queueMax: 0 })).totals.maxQueue).toBe(0);
});
