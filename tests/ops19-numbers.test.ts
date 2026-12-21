import { describe, expect, it } from 'vitest';
import { budgetTimeline, sloEvents } from '../src/lib/devops/slo';
import { OPS19 } from '../src/content/curriculum/content/OPS19';
import { lessons } from '../src/content/curriculum';

/*
 * OPS19 SLO 與容量規劃: tests/curriculum-code.test.ts runs the programs; here, that what the text says is what they and the error
 * budget give, and the four things the review asked for: the number of graded answers the 92% needs, the forecast that reads only
 * two weeks and what a busy one does to it, the third server's share of the traffic, and that a load test has the last word.
 */
const text = JSON.stringify(OPS19), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const out = (id: string) => OPS19.examples.find(e => e.id === `ops19-e-${id}`)!.output, code = (id: string) => OPS19.examples.find(e => e.id === `ops19-e-${id}`)!.code.Python!;
const section = (id: string) => JSON.stringify(OPS19.sections.find(s => s.id === `ops19-${id}`)!), quiz = (id: string) => OPS19.quiz.find(q => q.id === `ops19-q-${id}`)!;
const slo = OPS19.devops!.slos![0].slo, events = sloEvents(slo), rows = budgetTimeline(slo, events);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** The 95% Wilson interval, written again here and not read from the lesson. */
const wilson = (right: number, n: number) => { const z = 1.96, p = right / n, d = 1 + z * z / n, middle = (p + z * z / (2 * n)) / d, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [middle - half, middle + half]; };
const pct = (x: number, digits = 1) => (x * 100).toFixed(digits);

describe('OPS19：課文的數字就是程式與錯誤預算算出來的', () => {
  it('錯誤預算：20 天用掉 14,700，其中平常的失敗 7,284、機器故障 3,816、壞的發布 3,600', () => {
    const { seed, baseline, noise } = slo.bad!.shape!, usual = sum(sloEvents({ ...slo, bad: { shape: { seed, baseline, noise } }, incidents: [] }).bad), bad = sum(events.bad), total = sum(events.total);
    expect([usual, 3 * 1272, 3600, usual + 3 * 1272 + 3600, bad]).toEqual([7284, 3816, 3600, 14700, 14700]); expect(4_320_000 * 0.005).toBe(21600); expect(rows).toHaveLength(480); expect(slo.objective.windowTotal).toBe(6000 * 24 * 30);
    expect([pct((21600 - bad) / 21600), pct(1 - bad / total, 3), pct(1 - (bad + 3600) / 4_320_000, 3)]).toEqual(['31.9', '99.490', '99.576']);
    expect(14700 + 3600 + 3816).toBeGreaterThan(21600); says('20 天用掉了 14,700 次，還剩 31.9%', '機器故障三小時，多了 3,816 次失敗', '再來一次，就算都不發布，整個月也會超過', '多了 3,600 次', '加起來卻有 7,284 次', '前 20 天的比例是 99.490%', '整個月會是 99.576%'); expect(7284).toBeGreaterThan(Math.max(3816, 3600));
    expect(code('release')).toContain('= 14700, 360, 10'); expect(0.6 * 6000).toBe(3600); expect(slo.incidents![1].label).toContain('六成的問答出錯，一小時後');
  });
  it('百分位：平均 3.0、加權 2.0、全部一起 1.6；C 占 9.1%、只有六成在時間內', () => {
    const p95 = [1.5, 1.6, 6], chats = [2500, 2500, 500]; [...out('percentile').matchAll(/p95 ([\d.]+) s/g)].forEach((m, i) => expect(+m[1]).toBe(p95[i]));
    expect((sum(p95) / 3).toFixed(1)).toBe('3.0'); expect((sum(p95.map((p, i) => p * chats[i])) / sum(chats)).toFixed(1)).toBe('2.0'); expect(pct(500 / 5500)).toBe('9.1'); expect(pct(5300 / 5500)).toBe('96.4');
    for (const line of ['C: 9.1% of the traffic, p95 6.0 s, within 2.0 s 60.0%', 'average of the three p95: 3.0 s', 'p95 of all answers: 1.6 s', '96.4%']) expect(out('percentile')).toContain(line);
    says('三個 p95 平均是 3.0 秒', '其實是 1.6 秒', 'C 只有 9.1% 的流量', '會得到 2.0 秒', '有四成要等 6 秒', '5,300 ÷ 5,500 = 96.4%');
  });
  it('品質：200 題的 92% 是 87.4% 到 95.0%；865 題是 92% 高於 90% 的最少題數', () => {
    expect(wilson(184, 200).map(x => pct(x))).toEqual(['87.4', '95.0']); const enough = (n: number) => wilson(0.92 * n, n)[0] > 0.9; expect([enough(864), enough(865)]).toEqual([false, true]); for (let n = 865; n < 4000; n++) expect(enough(n)).toBe(true);
    expect(wilson(796, 865)[0]).toBeGreaterThan(0.9); expect(wilson(795, 865)[0]).toBeLessThan(0.9); expect(wilson(168, 200)[1]).toBeLessThan(0.9); expect([...out('quality').matchAll(/: ([a-z ]+)$/gm)].map(m => m[1])).toEqual(['cannot tell yet', 'cannot tell yet', 'met', 'missed', 'missed']);
    says('大約在 87.4% 到 95.0% 之間', '大約要 865 題才能說高於 90%', '200 題只答對 84%，就已經能說沒有達到', '評 865 題也只有大約一半的機會');
    let chance = 0, term = 0; for (let i = 1; i <= 865; i++) term += Math.log(i); for (let k = 796, f = term; k <= 865; k++) { let c = f; for (let i = 1; i <= k; i++) c -= Math.log(i); for (let i = 1; i <= 865 - k; i++) c -= Math.log(i); chance += Math.exp(c + k * Math.log(0.92) + (865 - k) * Math.log(0.08)); } expect(chance).toBeGreaterThan(0.45); expect(chance).toBeLessThan(0.55); expect(text).not.toContain('830');
  });
  it('發布：能冒險的是 3,300；一次壞的發布是 1,200、300、60', () => {
    expect(21600 - 14700).toBe(6900); expect(6900 - 360 * 10).toBe(3300); const cost = (share: number) => 144000 * 20 * 60 * share / (1440 * 100 * 100); expect([cost(100), cost(25), cost(5)]).toEqual([1200, 300, 60]); expect([1200, 300, 60].map(c => Math.floor(3300 / c))).toEqual([2, 11, 55]);
    expect([...out('release').matchAll(/room for (\d+)/g)].map(m => +m[1])).toEqual([2, 11, 55]); says('剩下的 6,900 次', '最多能冒險的是 3,300 次', '20 分鐘只有 100 次問答', '就用掉 1,200 次，只夠兩次', '20 分鐘只用掉 60 次'); expect(Math.round(7284 / 20 / 10) * 10).toBe(360); expect(6000 * 20 / 60 * 0.05).toBe(100);
    expect(900 - 100 * 6).toBe(300); expect(quiz('room').options[quiz('room').answer]).toBe('300 次'); expect(1200 * 0.05).toBe(60); expect(quiz('share').options[quiz('share').answer]).toBe('60 次');
  });
  it('預測：只用第 1 週與第 12 週；特賣的最後一週把十二週後變成 21,164', () => {
    const peaks = code('forecast').match(/\[([\d, ]+)\]/)![1].split(',').map(Number), more = (12400 - 8200) / 11, times = (12400 / 8200) ** (1 / 11), f = (x: number) => Math.round(x).toLocaleString('en-US'); expect([peaks.length, peaks[0], peaks[11]]).toEqual([12, 8200, 12400]);
    expect([f(more), pct(times - 1), f(12400 + more * 12), f(12400 * times ** 12), f(12400 + more * 26), f(12400 * times ** 26), f(14400 + (14400 - 8200) / 11 * 12)]).toEqual(['382', '3.8', '16,982', '19,470', '22,327', '32,957', '21,164']);
    for (const n of ['16,982', '19,470', '22,327', '32,957', '21,164']) { expect(out('forecast')).toContain(n); says(n); } says('每週多 382 次', '每週多 3.8%', '例如特賣的 14,400 次', '最忙的一小時有 12,400 次問答，十一週前只有 8,200 次');
    const first = (at: (w: number) => number) => { let w = 0; while (at(w) <= 14000) w++; return w; }; expect([first(w => 12400 + more * w), first(w => 12400 * times ** w)]).toEqual([5, 4]); says('每小時 14,000 次以內', '交貨要 4 週', '第 5 週會不夠，第 1 週就要訂', '第 4 週就不夠，現在就要訂');
    /* the exercise uses the same limit: 4 servers in use, 3,500 each */ const order = OPS19.exercises.find(e => e.id === 'ops19-x-order')!; expect(order.samples[0].output).toContain('room for 14000\nweek 5: '); expect(order.samples[0].output).toMatch(/order by week 1$/);
  });
  it('容量：現在與兩種預測各要 4、5、6 台，加一台備用；目標的價錢是 180 與 270 元，整個月多 64,800 元', () => {
    expect([8 * 3600 / 6, (16982 / 4800).toFixed(2), pct(16982 / 4 / 4800, 0), 4 * 45, 6 * 45, (270 - 180) * 720]).toEqual([4800, '3.54', '88', 180, 270, 64800]);
    const plan = [...out('capacity').matchAll(/^([\d,]+) an hour: by throughput (\d), wait 2 s (\d), wait 0\.5 s (\d), one spare (\d) = (\d+) yuan an hour$/gm)].map(m => m.slice(1).map(x => +x.replace(',', '')));
    expect(plan).toEqual([[12400, 3, 3, 4, 5, 225], [16982, 4, 4, 5, 6, 270], [19470, 5, 5, 6, 7, 315]]); for (const [load, least, , half, spare, yuan] of plan) { expect(least).toBe(Math.ceil(load / 4800)); expect(spare).toBe(half + 1); expect(yuan).toBe(spare * 45); }
    for (const n of ['16,982', '19,470']) expect(out('forecast')).toContain(n); const now = plan[0][3]; expect([now, plan[1][4] - now, plan[2][4] - now]).toEqual([4, 2, 3]);
    says('16,982 ÷ 4,800 = 3.54', '4 台有 88% 的時間都在忙', '目標改成 0.5 秒，就要 5 台', '4 台一小時 180 元', '6 台一小時 270 元', '多 64,800 元', '現在有 4 台 GPU 機器，十二週後要幾台', '兩種預測分別要 6 台與 7 台', '要多訂 2 到 3 台', '現在的 12,400 次也要 4 台才達得到目標');
  });
});

describe('OPS19：審閱時的四個條件，與其他約定', () => {
  it('只用兩個點的預測寫明了；第三台的流量印出來；模擬是假設，壓力測試才算數', () => {
    for (const w of ['兩種算法看的是同樣兩個數字', '中間的十週完全沒有用到', '特別忙', '再怎麼變，預測都一樣']) expect(section('forecast')).toContain(w); expect(out('percentile')).toMatch(/^C: 9\.1% of the traffic/m);
    for (const w of ['都是假設', '真正的容量要用壓力測試確認']) expect(section('capacity')).toContain(w); expect(code('capacity')).toMatch(/假設/);
  });
  it('提到別課的地方，課名是真的', () => {
    const title = (id: string) => lessons.find(l => l.lessonId === id)!.title, named = [...text.matchAll(/「([^「」]+)」（([A-Z]+\d\d)）/g)]; expect(named.length).toBeGreaterThanOrEqual(2); for (const [, name, id] of named) expect(title(id), id).toBe(name);
  });
  it('每一個範例與錯誤預算都說是虛構、假設或示意；不提真實的公司', () => {
    for (const e of OPS19.examples) expect(e.description, e.id).toMatch(/虛構|假設/); expect(OPS19.devops!.slos![0].description).toContain('示意資料'); expect(text).not.toMatch(/ChatGPT|OpenAI|Gemini|NVIDIA|AWS|Azure/);
  });
  it('測驗：四個位置各兩題，正解不是最長的一個', () => {
    expect([0, 1, 2, 3].map(i => OPS19.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]);
    for (const q of OPS19.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length);
  });
});
