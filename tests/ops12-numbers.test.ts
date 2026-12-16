import { describe, expect, it } from 'vitest';
import { OPS12 } from '@/content/curriculum/content/OPS12';
import { checkDevopsAnswer, devopsContentProblems, devopsQueryValue, referenceAnswer } from '@/lib/devops/check';
import type { PipelineTrigger, PromotionRule } from '@/lib/devops/pipeline';
import { percent } from '@/lib/devops/pipeline-check';
import { cautions, happenings, outcomeOf, retrainChecks, simulateRetraining, singleTriggers, tryPlan } from '@/lib/devops/retrain-check';
import type { RetrainTask } from '@/lib/devops/types';

/*
 * OPS12: the numbers the text states, next to the words that state them, worked out again by the engine (D7 over the days);
 * the tables, cell by cell; and what the text says about the triggers that do not do it. The programs' output is compared
 * in curriculum-code.test.ts, and what they print with the words around them here.
 */
const c = OPS12.devops!, text = JSON.stringify(OPS12), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const [busy, quiet] = c.retrainings!, rule = busy.pipeline.promotion!, exercise = (id: string) => c.exercises.find(e => e.id === id)!;
const every = (everyDays: number): PipelineTrigger => ({ kind: 'schedule', everyDays }), rows = (n: number): PipelineTrigger => ({ kind: 'new-rows', rows: n }), below = (min: number): PipelineTrigger => ({ kind: 'metric-below', metric: 'accuracy', min });
const run = (x: typeof busy, triggers: PipelineTrigger[], mode: PromotionRule['mode'] = 'approval') => { const plan = { triggers, promotion: { ...rule, mode } }; return { plan, t: simulateRetraining(x, plan) }; };
const after = (x: typeof busy, triggers: PipelineTrigger[], mode?: PromotionRule['mode']) => { const o = outcomeOf(x, run(x, triggers, mode).t); return [o.retrains, o.below, o.live]; };
const story = (x: typeof busy, triggers: PipelineTrigger[], mode?: PromotionRule['mode']) => { const { plan, t } = run(x, triggers, mode), h = happenings(x, plan, t); return { idle: h.idle, on: (day: number) => h.days.find(d => d.day === day)?.notes.join('。') ?? '', days: h.days.map(d => d.day) }; };
const tableOf = (section: string, first: string) => { for (const b of OPS12.sections.find(s => s.id === section)!.blocks) if (b.type === 'table' && b.head[0] === first) return b.rows; throw new Error(`no table ${first} in ${section}`); };
const versions = (x: typeof busy) => x.pipeline.events.flatMap(e => e.kind === 'version' ? [e] : []), result = (x: typeof busy, version: string) => x.pipeline.results.find(r => r.when.data === version)!.metrics;
const change = (x: typeof busy) => x.pipeline.events.find(e => e.kind === 'drift')!;

describe('OPS12：課文的數字', () => {
  it('課文沒有問題；兩個學期同一條管線、同一條規則，只有資料與改變的日子不同', () => {
    expect(devopsContentProblems(c, retrainChecks)).toEqual([]);
    expect([busy, quiet].map(x => [x.pipeline.days, x.threshold, x.pipeline.promotion, x.pipeline.stages])).toEqual([0, 1].map(() => [80, { metric: 'accuracy', min: 880 }, { metric: 'accuracy', by: 10, floors: { urgent: 940 }, mode: 'approval' }, busy.pipeline.stages]));
    expect([busy, quiet].map(x => x.pipeline.events.filter(e => e.kind === 'approve').map(e => e.day))).toEqual([0, 1].map(() => [7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77]));
    says('準確率至少多 1 個百分點，緊急來訊的召回率至少 94%', '至少 99% 的新來訊合格', '圖書館自己訂的底線是 88%', '核准的人也是每 7 天的早上看一次');
  });
  it('忙碌的學期：表格的日期、筆數與分數就是模擬用的；第 33 天少 4.5 個百分點', () => {
    const table = tableOf('ops12-s-line', '資料'), of = (version: string) => versions(busy).find(e => e.version === version);
    expect(table.map(r => r[0])).toEqual(busy.pipeline.sources[0].versions);
    for (const [version, day, count, accuracy, urgent] of table) {
      const e = of(version), m = result(busy, version); expect([day, count], version).toEqual(e ? [String(e.day), `${e.rows} 筆`] : ['一開始', '—']);
      expect([accuracy, urgent], version).toEqual(version === 'w6' ? ['—', '—'] : [percent(m.accuracy), percent(m.urgent)]);
    }
    expect(change(busy)).toMatchObject({ day: 33, drop: 45 }); expect(result(busy, 'w6').ok).toBe(930);
    says('第 33 天圖書館開始提供場地租借', '準確率都再少 4.5 個百分點，所以正式環境從 90.5% 掉到 86.0%', '匯入出錯，7% 的來訊沒有類別', '上線時準確率有 90.5%', '準確率掉到 86.0%');
  });
  it('每 7 天：哪一天訓練、停在哪裡、哪一天上線', () => {
    const s = story(busy, [every(7)]); expect(busy.pipeline.triggers).toEqual([every(7)]); expect(after(busy, [every(7)])).toEqual([5, 16, 'w7']);
    expect(s.on(7)).toBe(''); expect(s.on(14)).toContain('只比正式環境多 0.4 個百分點'); expect(s.on(28)).toContain('只比正式環境多 0.7 個百分點'); says('第 14 天和第 28 天都訓練完了，卻只多 0.4 與 0.7 個百分點，停在比較');
    expect(s.on(42)).toContain('用 w5'); expect(s.on(42)).toContain('等人核准'); expect(s.on(49)).toContain('w5 的模型上線'); expect(s.on(49)).toContain('停在「驗證資料」：合格的來訊 93.0%，低於 99.0%，沒有訓練'); expect(s.on(49).indexOf('上線')).toBeLessThan(s.on(49).indexOf('驗證資料'));
    says('照樣等到第 42 天才用 w5 訓練', '要再等到第 49 天才上線。一共有 16 天低於 88%', '第 49 天結束時還有一件事：w6 停在「驗證資料」');
    expect(s.on(56)).toContain('用 w7'); expect(s.on(63)).toContain('w7 的模型上線'); says('w7 在第 56 天訓練、第 63 天上線');
    expect(s.on(70)).toContain('用 w9'); expect(s.on(70)).toContain('準確率 94.1%，只比正式環境多 0.7 個百分點，要多 1 個；緊急來訊的召回率 90.2%，低於 94%'); says('最後是第 70 天的 w9：準確率 94.1% 是整個學期最高的', '它只比 w7 多 0.7 個百分點，緊急來訊的召回率也只有 90.2%');
    expect(Math.max(...busy.pipeline.results.map(r => r.metrics.accuracy))).toBe(941);
  });
  it('每次只用一種條件的表，一格一格算', () => {
    const triggers: Record<string, PipelineTrigger> = { 每天: every(1), '每 7 天': every(7), '每 30 天': every(30), '累積 1,000 筆': rows(1000), '累積 1,500 筆': rows(1500), '低於 88%': below(880) }, table = tableOf('ops12-s-when', '觸發條件');
    expect(table.map(r => r[0])).toEqual(Object.keys(triggers));
    for (const [name, retrains, auto, approval, live] of table) {
      const a = after(busy, [triggers[name]], 'auto'), h = after(busy, [triggers[name]]);
      expect([a[0], h[0], a[2], h[2]], name).toEqual([h[0], h[0], live, live]); expect([`${h[0]} 次`, `${a[1]} 天`, `${h[1]} 天`], name).toEqual([retrains, auto, approval]);
    }
    says('累積 1,000 筆最好：只訓練 2 次');
    // Nothing is better than the sixth day: the first letters about the rooms come on day 38, and a model is live the day after.
    expect(Math.min(...singleTriggers(busy).map(t => after(busy, [t], 'auto')[1] as number))).toBe(6); says('第 33 到 37 天還沒有任何場地租借的來訊可以學');
    const fifteen = run(busy, [rows(1500)]).t.runs.slice(1); expect(fifteen.map(r => [r.day, r.versions.data, r.outcome])).toEqual([[45, 'w6', 'failed']]); says('累積 1,500 筆只成立過一次，就在第 45 天，剛好遇到壞掉的 w6');
    expect(percent(outcomeOf(busy, run(busy, [below(880)]).t).end.accuracy)).toBe('92.1%'); says('最後停在 92.1%。w7 可以到 93.4%');
  });
  it('安靜的學期：540 筆，湊不滿 1,000 筆；看分數就好很多', () => {
    expect(versions(quiet).reduce((a, e) => a + e.rows!, 0)).toBe(540); expect(change(quiet)).toMatchObject({ day: 22, drop: 45 }); expect(quiet.pipeline.triggers).toEqual([rows(1000)]);
    expect(after(quiet, [rows(1000)])).toEqual([0, 59, 'q0']); expect(after(quiet, [below(880)]).slice(0, 2)).toEqual([2, 6]);
    says('整個學期只有 540 筆新的，而且第 22 天就開始提供場地租借', '正式環境從第 22 天一直低到最後，一共 59 天', '訓練 2 次，低於 88% 只有 6 天');
  });
  it('冠軍要重新考：第 33 天的 w4 是 86.7%，冠軍當天是 86.0%；自動 6 天、等人核准 9 天', () => {
    const { t } = run(busy, [below(880)]), first = t.runs[1]; expect([first.day, first.versions.data, first.verdict]).toEqual([33, 'w4', { pass: false, challenger: 867, champion: 860, floors: [] }]);
    expect([after(busy, [below(880)], 'auto')[1], after(busy, [below(880)])[1]]).toEqual([6, 9]);
    says('第 33 天會用 w4 訓練，挑戰者得 86.7%。和紀錄上的 90.5% 比', '冠軍現在只有 86.0%', '這一次挑戰者多 0.7 個百分點，還是不夠', '自動上線有 6 天低分，等人核准有 9 天', '這裡多 3 天');
    const quick = { ...busy, pipeline: { ...busy.pipeline, events: [...busy.pipeline.events, { day: 39, kind: 'approve' as const }].sort((a, b) => a.day - b.day) } };
    expect(after(quick, [below(880)])).toEqual([2, 6, 'w5']); says('分數低於 88% 時改成當天通知，就能把大部分的等待省下來');
  });
});

describe('OPS12：設計題', () => {
  const x = exercise('ops12-x-plan'), task = (x as { retrain: RetrainTask }).retrain, ref = task.reference, count = exercise('ops12-x-count');
  const broken = (triggers: PipelineTrigger[], promotion = rule) => tryPlan(task, c, { triggers, promotion }).flatMap(t => t.broken.map(b => `${t.label}：${b}`));
  it('參考計畫：忙碌的學期第 33、38、52 天訓練，安靜的學期第 22、27 天；低分 9 天與 6 天，最後 93.4%', () => {
    expect(tryPlan(task, c, ref).map(t => [t.outcome.retrains, t.outcome.below, t.outcome.live, t.broken])).toEqual([[3, 9, 'w7', []], [2, 6, 'q4', []]]); expect(cautions(task, c, ref)).toEqual([]);
    const days = (r: typeof busy) => run(r, ref.triggers).t.runs.slice(1).map(y => [y.day, y.versions.data]); expect(days(busy)).toEqual([[33, 'w4'], [38, 'w5'], [52, 'w7']]); expect(days(quiet)).toEqual([[22, 'q2'], [27, 'q4']]);
    expect(run(busy, ref.triggers).t.promotions.map(p => p.day)).toEqual([42, 56]); expect(run(quiet, ref.triggers).t.promotions.map(p => p.day)).toEqual([28]);
    expect(x.explanation).toContain('忙碌的學期在第 33 天用 w4 訓練（沒有贏），第 38 天用 w5，第 42 天核准，低分 9 天；第 52 天累積滿了，用 w7 再換一次，最後 93.4%'); expect(x.explanation).toContain('靠「低於 88%」在第 22 天與第 27 天訓練，第 28 天核准，低分 6 天');
  });
  it('只用一種條件都做不到：門檻低就不會試 w7，門檻高就訓練太多次；排程與資料量不是太慢，就是訓練太多次', () => {
    for (const t of [busy, quiet].flatMap(singleTriggers)) {
      const why = broken([t]); expect(why.length, JSON.stringify(t)).toBeGreaterThan(0);
      if (t.kind === 'metric-below') expect(why.join(' '), `${t.min}`).toMatch(/最後一天的準確率|再訓練 \d+ 次|低於 88% 有/); else expect(why.join(' '), JSON.stringify(t)).toMatch(/低於 88% 有|再訓練 \d+ 次/);
    }
    // From the lowest threshold that reacts to the change (86.1%) on: the good term ends with w5, or there are too many trainings.
    for (let min = 861; min <= 1000; min++) expect(broken([below(min)]).join(' '), `${min}`).toMatch(min <= 921 ? /忙碌的學期：最後一天的準確率是 92\.1%/ : /忙碌的學期：再訓練 [45] 次/);
  });
  it('不看分數的組合裡，剛好過關的只有「每 27 天」加上 550 到 800 筆；差一天就不行', () => {
    const lucky: [number, number][] = []; for (let d = 1; d <= 80; d++) for (let r = 50; r <= 1200; r += 50) if (!broken([every(d), rows(r)]).length) lucky.push([d, r]);
    expect(lucky).toEqual([550, 600, 650, 700, 750, 800].map(r => [27, r])); expect(cautions(task, c, { triggers: [every(27), rows(600)], promotion: rule }).map(y => y.what)).toEqual(['這組數字剛好對上這些學期的日子。']); expect(cautions(task, c, { triggers: [every(27), rows(600), below(500)], promotion: rule })).toHaveLength(1);
    expect([26, 27, 28].map(d => after(quiet, [every(d), rows(600)])[1])).toEqual([34, 6, 13]);
    says('「每 27 天，或累積 600 筆」在這兩個學期都表現得不錯', '安靜的學期新資料剛好在第 27 天到，隔天早上又剛好有人核准', '改成每 26 天或每 28 天，就又有十幾天甚至更久低於 88%'); expect(versions(quiet).find(e => e.day === 27)?.version).toBe('q4');
  });
  it('下限填得比 w9 低：照樣過關，但會說這個下限擋不住它；比 90.2% 高就不會', () => {
    const floor = (urgent: number) => cautions(task, c, { triggers: ref.triggers, promotion: { ...rule, floors: { urgent } } }).map(y => y.what);
    for (const f of [0, 900, 902]) { expect(broken(ref.triggers, { ...rule, floors: { urgent: f } })).toEqual([]); expect(floor(f), `${f}`).toEqual(['你的下限擋不住 w9 的模型。']); } expect(floor(903)).toEqual([]); expect(floor(950)).toEqual([]);
    // Trained, w9 is stopped by the one point it must win by, and by nothing else.
    const low = { ...rule, floors: { urgent: 900 } }, met = (by: number) => simulateRetraining(busy, { triggers: [rows(500), below(880)], promotion: { ...low, by } }), w9 = (by: number) => met(by).runs.find(r => r.versions.data === 'w9')?.outcome;
    expect([w9(10), w9(7)]).toEqual(['failed', 'done']); expect(happenings(busy, { triggers: [rows(500), below(880)], promotion: low }, met(10)).days.find(d => d.day === 66)!.notes.join()).toContain('只比正式環境多 0.7 個百分點，要多 1 個');
    expect(cautions(task, c, { triggers: [rows(500), below(880)], promotion: low }).map(y => y.why.split('。')[1])).toEqual(['這一次它沒有上線，是因為它剛好沒有贏過當時的冠軍']); expect(cautions(task, c, { triggers: ref.triggers, promotion: low }).map(y => y.why.split('。')[1])).toEqual(['這一次它沒有上線，是因為沒有訓練到它']);
    expect(x.explanation).toContain('訓練到的話，下限擋不住它，只剩「至少多 1 個百分點」在擋');
    expect(x.explanation).toContain('下限填 90% 也會算通過'); for (const f of [951, 960, 1000]) expect(broken(ref.triggers, { ...rule, floors: { urgent: f } }).length, `${f}`).toBeGreaterThan(0);
  });
  it('常見錯誤：每一個說的理由，就是檢查不通過的地方', () => {
    const said = ['安靜的學期：準確率低於 88% 有 59 天，最多 10 天', '忙碌的學期：最後一天的準確率是 92.1%，至少要 93%', /再訓練 [4-9] 次，最多 3 次/, '忙碌的學期：w9 訓練出來的模型在第', '這個服務要先由人核准'];
    expect(x.mistakes).toHaveLength(said.length);
    x.mistakes.forEach((m, i) => { const got = checkDevopsAnswer(x, c, m.answer, retrainChecks); expect(got.ok).toBe(false); if (typeof said[i] === 'string') expect(got.messages.join(' '), m.why).toContain(said[i]); else expect(got.messages.join(' '), m.why).toMatch(said[i]); });
  });
  it('計數題：答案、提示裡累積的筆數，以及「自動上線」那個常見錯誤的天數', () => {
    expect(referenceAnswer(count, c, retrainChecks)).toEqual({ weekRuns: '5', weekBelow: '16', weekLive: 'w7', rowsRuns: '2', rowsBelow: '9', rowsLive: 'w7', lowRuns: '2', lowBelow: '9', lowLive: 'w5' });
    if (count.kind !== 'table') throw new Error('not a table'); for (const b of count.blanks) expect(b.label).toMatch(/^(每 7 天|累積 1,000 筆|低於 88%)：/); expect(devopsQueryValue(count.blanks[0].query, c, retrainChecks)).toMatchObject({ value: 5 });
    const sums: string[] = []; let sum = 0; const ran = new Set(run(busy, [rows(1000)]).t.runs.map(r => r.day));
    for (const e of versions(busy)) { sum += e.rows!; sums.push(sum.toLocaleString('en-US') + (ran.has(e.day) ? `（第 ${e.day} 天執行，歸零）` : '')); if (ran.has(e.day)) sum = 0; }
    expect(count.hints.join()).toContain(sums.join('、')); expect([every(7), rows(1000), below(880)].map(t => after(busy, [t], 'auto')[1])).toEqual([10, 6, 6]);
    expect(Math.floor(80 / 7)).toBe(11); expect(count.mistakes[0].why).toContain('11 個第 7 天');
  });
});

describe('OPS12：程式印出來的，和旁邊的文字', () => {
  const output = (id: string) => OPS12.examples.find(e => e.id === id)!.output;
  it('還不知道答案的書、背下題目的挑戰者', () => {
    expect(output('ops12-e-late').match(/\d+ of \d+ late, \d+%/g)).toEqual(['1 of 10 late, 10%', '1 of 6 late, 17%', '2 of 5 late, 40%']); says('期限已經過了的有 5 本，其中 2 本逾期，也就是 40%。把還沒有還的都當成準時，只剩 10%；只看已經還書的，也只有 17%');
    expect(output('ops12-e-leak').match(/\d of 6/g)).toEqual(['4 of 6', '4 of 6', '6 of 6', '4 of 6']); says('挑戰者從答對 4 題變成 6 題全對', '答對的一樣是 4 則', '挑戰者多對 2 題');
    expect(output('ops12-e-trigger')).toContain('day 24: score, but nothing new to learn from'); says('第 24 天的分數還是很低，但前一天才訓練過');
  });
});
