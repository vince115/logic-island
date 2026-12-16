import { describe, expect, it } from 'vitest';
import { OPS08 } from '@/content/curriculum/content/OPS08';
import { checkDevopsAnswer } from '@/lib/devops/check';
import { MAX_QUEUE, simulateScaling, type ScalingRule } from '@/lib/devops/scaling';
import { scalingById, scalingChecks, scalingFor } from '@/lib/devops/scaling-check';

/*
 * OPS08: the numbers the text states, each next to the words that state it. They were worked out twice before the text was
 * written: by the simulation, and by a program apart from it that follows the requests one by one.
 */
const c = OPS08.devops!, text = JSON.stringify(OPS08), own = (id: string) => scalingById(c, id).scenario;
const run = (id: string, o: { rule?: Partial<ScalingRule>; queueMax?: number; startSeconds?: number } = {}) => { const s = own(id), r = simulateScaling(scalingFor(s, { ...o, rule: { ...s.rule, ...o.rule } })); return { ...r.totals, rows: r.rows }; };
const fixed = (n: number) => ({ rule: { min: n, max: n } }), USE = { rule: { metric: 'utilization', target: 70 } } as const;
const says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };

describe('OPS08：課文的數字', () => {
  it('固定台數', () => {
    expect([run('ops08-exam', fixed(2)), run('ops08-exam', fixed(5))].map(t => [t.rejected, t.instanceMinutes])).toEqual([[1500, 80], [0, 200]]);
    says('["2 台","1,500 個","80"]', '["5 台","0 個","200"]');
  });
  it('兩種規則：第 5 分鐘各算出 5 台與 3 台，第 9 分鐘就緒', () => {
    const [a, b] = [run('ops08-exam'), run('ops08-exam', USE)];
    expect([a.rejected, a.instanceMinutes, b.rejected]).toEqual([420, 151, 540]);
    expect([a.rows[5].wanted, b.rows[5].wanted, a.rows[5].served]).toEqual([5, 3, 120]);
    expect([a.rows[8].ready, a.rows[8].running, a.rows[9].ready, b.rows[9].ready]).toEqual([2, 8, 5, 3]);
    // Both go to 8: the backlog rule in minute 7, the other a minute later, by 3 and 5; what that minute costs is 2 instances' work.
    expect([a, b].map(t => [5, 6, 7, 8].map(m => t.rows[m].running))).toEqual([[2, 5, 8, 8], [2, 3, 5, 8]]); expect(b.rejected - a.rejected).toBe(120);
    expect(a.rows[6]).toMatchObject({ pending: 480, wanted: 8 }); expect(a.rows[5].queue).toBe(180);
    says('（3、5、8 台）', '慢了一分鐘，多拒絕 120 個請求', '一共 480 個，⌈480 ÷ 60⌉ = 8');
    says('⌈300 ÷ 60⌉ = 5 台', '⌈2 × 100 ÷ 70⌉ = 3 台', '2 台只處理了 120 個');
  });
  it('冷啟動，以及平常多留一台', () => {
    expect([0, 60, 150, 300].map(startSeconds => { const t = run('ops08-exam', { startSeconds }); return [t.rejected, t.longestWait]; })).toEqual([[0, 1], [60, 2], [420, 3], [780, 3]]);
    says('["0 秒","0 個","1 分鐘"]', '["60 秒","60 個","2 分鐘"]', '["150 秒","420 個","3 分鐘"]', '["300 秒","780 個","3 分鐘"]');
    expect(run('ops08-exam', { rule: { min: 3 } })).toMatchObject({ rejected: 180, instanceMinutes: 177 }); says('從 420 個降到 180 個，執行個體分鐘從 151 增加到 177');
  });
  it('縮放到零', () => {
    const zero = run('ops08-night'), one = run('ops08-night', { rule: { min: 1 } });
    expect(zero).toMatchObject({ arrivals: 25, instanceMinutes: 14, longestWait: 4, rejected: 0 }); expect(one).toMatchObject({ instanceMinutes: 40, longestWait: 0 });
    // Those who come in minute 19 are served at once; the machine runs from minute 11 to 24.
    expect(zero.rows[19]).toMatchObject({ arrivals: 5, served: 5, queue: 0 }); expect(zero.rows.filter(r => r.running).map(r => r.minute)).toEqual(Array.from({ length: 14 }, (_, i) => i + 11)); expect(zero.rows[14].served).toBe(20);
    // The simulator starts one machine for who waits, whatever the rule looks at, as the text says.
    expect(run('ops08-night', USE)).toMatchObject({ instanceMinutes: 14, longestWait: 4, rejected: 0 }); says('所以你換成使用率也會恢復');
    says('縮放到零用了 14 個執行個體分鐘，平常留 1 台要 40 個', '要等 4 分鐘', '從第 11 分鐘開到第 24 分鐘');
  });
  it('佇列上限', () => {
    expect([0, 120, 240, 300, MAX_QUEUE].map(queueMax => { const t = run('ops08-queue', { queueMax }); return [t.rejected, t.longestWait, t.waiting]; })).toEqual([[1800, 0, 0], [1680, 1, 0], [1560, 2, 0], [1500, 3, 0], [0, 15, 300]]);
    says('["0（沒有佇列）","1,800 個","0 分鐘","0 個"]', '["120","1,680 個","1 分鐘","0 個"]', '["240","1,560 個","2 分鐘","0 個"]', '["300","1,500 個","3 分鐘","0 個"]', '["沒有上限","0 個","15 分鐘","300 個"]');
    expect(run('ops08-queue').rows[10].rejected).toBe(180); says('每分鐘拒絕 180 個請求');
  });
  it('太早收走機器', () => {
    expect([run('ops08-waves'), run('ops08-waves', { rule: { downAfter: 5 } })].map(t => [t.rejected, t.instanceMinutes])).toEqual([[720, 172], [180, 172]]);
    expect([run('ops08-waves'), run('ops08-waves', { rule: { downAfter: 5 } })].map(t => t.rows.reduce((n, x) => n + x.starting, 0))).toEqual([64, 18]); says('前者有 64 個花在還不能用的機器上，後者只有 18 個');
    // Down to the most wanted of the last five minutes, not to the least at once.
    expect(run('ops08-exam').rows.slice(15, 21).map(x => x.running)).toEqual([8, 7, 5, 5, 5, 2]); says('減到這 5 分鐘裡最大的那個數字');
    expect([1, 5, 10].map(downAfter => { const t = run('ops08-exam', { rule: { downAfter } }); return [t.rejected, t.instanceMinutes]; })).toEqual([[420, 127], [420, 151], [420, 181]]);
    says('拒絕了 720 個請求，等 5 分鐘的只拒絕 180 個，兩者用的執行個體分鐘卻都是 172', '127、151、181', '多拒絕了 540 個請求');
  });
  it('設計題：參考解答之外，課文說也可以的設定真的可以；每一種常見的錯誤只違反它說的那一項', () => {
    const e = c.exercises.find(x => x.id === 'ops08-x-plan')!; if (e.kind !== 'scaling-plan') throw new Error('not a plan');
    const plan = (a: Record<string, string>) => checkDevopsAnswer(e, c, { metric: 'backlog', target: '60', min: '3', max: '8', downAfter: '3', queueMax: '360', ...a }, scalingChecks);
    expect(plan({}).ok).toBe(true); expect(plan({ metric: 'utilization', target: '80', downAfter: '2' }).ok).toBe(true);
    expect(e.mistakes.map(m => plan(m.answer).messages.map(x => x.slice(0, 3)))).toEqual([['考試週'], ['考試週', '平常日'], ['考試週'], ['考試週'], ['超量日']]);
    // The hints, followed in order: 3 machines and a queue of 300, then fewer minutes before removing. How far the queue can go.
    expect(['5', '4', '3'].map(downAfter => plan({ queueMax: '300', downAfter }).ok)).toEqual([false, false, true]); expect(plan({ queueMax: '299' }).ok).toBe(false);
    expect([plan({ queueMax: '1140' }).ok, plan({ queueMax: '1141' }).messages.map(x => x.slice(0, 3))]).toEqual([true, ['超量日']]); says('大約超過 1,100 個，就會有人等超過 3 分鐘');
    expect(plan({ max: '5' }).ok).toBe(true);
    const five = e.scaling.days.map(d => simulateScaling(scalingFor(own('ops08-exam'), { ...e.scaling.reference, rule: { ...e.scaling.reference.rule, max: 5 }, load: d.load })).totals);
    expect([five[0].instanceMinutes, five[2].rejected, five[2].rejected - 2040]).toEqual([146, 3120, 1080]); says('146 個執行個體分鐘', '超量日會拒絕 3,120 個，比 8 台多 1,080 個');
    const days = e.scaling.days.map(d => simulateScaling(scalingFor(own('ops08-exam'), { ...e.scaling.reference, load: d.load })).totals);
    expect(days.map(t => [t.rejected, t.longestWait, t.instanceMinutes]).slice(0, 2)).toEqual([[120, 2, 168], [0, 0, 120]]); expect(days[2]).toMatchObject({ rejected: 2040, longestWait: 2 });
  });
});
