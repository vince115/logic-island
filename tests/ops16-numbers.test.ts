import { describe, expect, it } from 'vitest';
import { OPS16 } from '../src/content/curriculum/content/OPS16';

/*
 * OPS16 AI 成本最佳化: tests/curriculum-code.test.ts runs the programs; here, that what the text says is what they print, that the
 * numbers the text works out on from there are right, and the four things the review asked for: an answer about one customer never
 * reaches another, prices and rates are said to be made up beside the output, and telling somebody is not the same as stopping.
 */
const text = JSON.stringify(OPS16), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const example = (id: string) => OPS16.examples.find(e => e.id === `ops16-e-${id}`)!, out = (id: string) => example(id).output, exercise = (id: string) => OPS16.exercises.find(e => e.id === `ops16-x-${id}`)!;
const section = (id: string) => JSON.stringify(OPS16.sections.find(s => s.id === `ops16-${id}`)!);
const yuan = (tokensIn: number, tokensOut: number) => (tokensIn * 90 + tokensOut * 450) / 1e6;

describe('OPS16：課文的數字就是程式印出來的', () => {
  it('一次回答：五項加起來是全部；文件最大，問題不到 1%', () => {
    const total = yuan(4860, 320), share = (tokens: number, price = 90) => tokens * price / 1e6 / total; expect(1800 + 2400 + 600 + 60).toBe(4860);
    expect([share(2400), share(320, 450)].map(x => (x * 100).toFixed(1))).toEqual(['37.2', '24.8']); expect(share(60)).toBeLessThan(0.01); expect(450 / 90).toBe(5); expect(out('bill')).toContain('37.2%'); says('占 37.2%', '只占 24.8%', '輸出的單價是輸入的 5 倍');
  });
  it('一個月：每次便宜四分之一，帳單少 2%，解決一個問題卻比較貴；客人少的時候，固定費用才大', () => {
    const month = (one: number, answers: number) => one * 60000 * answers + 2640, v4 = month(yuan(4860, 320), 2), v5 = month(yuan(3260, 320), 2.6); expect(60000 * 2).toBe(120_000);
    expect(1 - yuan(3260, 320) / yuan(4860, 320)).toBeCloseTo(0.25, 2); expect(1 - v5 / v4).toBeCloseTo(0.02, 2); expect([v4 / 45000, v5 / 36000].map(x => x.toFixed(2))).toEqual(['1.61', '1.97']);
    expect(out('month')).toContain('v4: one answer 0.581, month 72,408 (model 96%), one solved chat 1.61'); expect(out('month')).toContain('v5: one answer 0.437'); says('0.581 元變成 0.437 元', '卻只少 2%', 'v5 是 1.97 元，比 v4 的 1.61 元貴');
    expect((yuan(4860, 320) * 600 * 2).toFixed(0)).toBe('698'); expect(2400 + 180 + 60).toBe(2640); says('模型約 698 元，固定的 2,640 元');
  });
  it('提示快取：白天只寫入一次，深夜一次都沒有讀到；整張帳單少 25.0% 與多 7.0%', () => {
    expect(out('cache')).toMatch(/day .*479 of 480 hits, rules 77\.76 -> 7\.96 yuan, whole bill -25\.0%/); expect(out('cache')).toMatch(/night .* 0 of {2}40 hits.*\+7\.0%/); says('從 77.76 元降到 7.96 元', '整張帳單反而多 7.0%', '整張帳單卻只少 25.0%');
    expect(1.25 + 0.1).toBeLessThan(2); says('寫入一次多付 0.25 倍，讀取一次少付 0.9 倍'); expect((0.25 / (1.25 - 0.1)).toFixed(2)).toBe('0.22'); says('超過約 22% 才划算');
  });
  it('語意快取：錯的比對的還像，沒有門檻分得開', () => {
    expect(out('semantic')).toMatch(/how long can I return it .*0\.994 ok/); expect(out('semantic')).toMatch(/are you open on Sunday .*0\.996 WRONG/); expect(out('semantic')).toContain('limit 0.980: 5 of 6 from the cache, 2 wrong'); expect(out('semantic')).toContain('limit 0.999: 1 of 6 from the cache, 0 wrong');
    const near = [...out('semantic').matchAll(/ (\d\.\d{3}) (ok|WRONG)/g)].map(m => [+m[1], m[2]] as const); expect(Math.max(...near.filter(x => x[1] === 'WRONG').map(x => x[0]))).toBeGreaterThan(near.find(x => x[1] === 'ok')![0]);
    says('相似度 0.996，比前一題還高，答案卻是錯的', '門檻 0.980 用了 5 次，錯 2 次', '六題卻只省下一題');
  });
  it('派法：三成難題與八成難題，最好的不是同一種', () => {
    const [easy, hard] = out('route').split(/\d0% of the questions are hard\n/).slice(1).map(part => Object.fromEntries([...part.matchAll(/^ {2}(.+?) +model ([\d.]+), right ([\d.]+)%, with wrong answers ([\d.]+)$/gm)].map(m => [m[1], m.slice(2).map(Number)])));
    const best = (x: Record<string, number[]>, i: number) => Object.entries(x).sort((a, b) => a[1][i] - b[1][i])[0][0]; expect([best(easy, 0), best(easy, 2), best(hard, 0), best(hard, 2)]).toEqual(['all small', 'small, then big', 'all small', 'all big']);
    expect(Math.max(...Object.values(easy).map(x => x[2]))).toBe(easy['all small'][2]); expect(easy['all big'][1] - easy['small, then big'][1]).toBeCloseTo(1, 5); expect([hard['small, then big'][2], hard['all big'][2], hard['small, then big'][1]]).toEqual([1.158, 1.097, 86]);
    says('最便宜，只要 0.058 元', '變成最貴的，1.348 元', '先小後大最便宜，0.572 元', '答對率掉到 86.0%', '是 1.158 元，比全用大模型的 1.097 元貴');
  });
  it('省下的比例：分開是 25、12、65，加起來 102%，一起算是 78%', () => {
    const alone = [...out('plan').matchAll(/alone saves (\d+)%/g)].map(m => +m[1]); expect(alone).toEqual([25, 12, 65]); expect(alone.reduce((a, b) => a + b, 0)).toBe(102); expect(out('plan')).toContain('together: 78%'); says('加起來是 102%，不可能', '是少 78%'); const total = yuan(4860, 320); expect(((0.162 * 0.9 + 0.216 / 3) / total * 100).toFixed(0)).toBe('37'); says('這兩個可以相加，大約 37%');
  });
  it('預算：每小時比當天就知道；八成在正常的月份第 29 天也會碰到；全部停掉是 325 小時', () => {
    expect(out('budget')).toMatch(/an hour over twice the usual +day {2}9 at 15:00, +450 wasted/); expect(out('budget')).toMatch(/80% of the month's budget +day 15 at 11:00, 32,400 wasted/); expect(out('budget')).toContain('325 hours without answers');
    expect(80000 * 0.8).toBe(64000); expect(Math.ceil(64000 / (67200 / 30))).toBe(29); /* four broken days out of the last seven: the median is the broken one, and the hourly rule is silent */ expect([1, 1, 1, 3.5, 3.5, 3.5, 3.5].sort((a, b) => a - b)[3]).toBe(3.5); says('如果四天都沒有人處理'); says('69,768 元（v4'); expect(Math.round(yuan(4860, 320) * 120_000)).toBe(69_768); says('已經多花了 32,400 元', '只多花 450 元', '八成是 64,000 元，完全正常的月份到第 29 天也會碰到', '剩下的 325 個小時');
  });
});

describe('OPS16：審閱時的四個條件', () => {
  it('別的客人的回答不能用：課文、程式、練習與測驗都有', () => {
    expect(out('private')).toMatch(/cache: parcel of Lin <- shown to Chen/); expect(out('private')).toMatch(/Chen where is my parcel +v7 model: parcel of Chen/); says('是把一位客人的資料給了另一位', '這是個人資料外洩，要當成資安事件處理', '先排除不能給這位客人看的，再比相似度');
    const stolen = exercise('reuse').samples.find(s => s.kind === 'error')!; expect(stolen.output).toBe('Chen: ask the model'); expect(exercise('reuse').constraints).toContain('別的客人的回答，就算問題完全一樣也不能用：那會洩漏他的資料'); expect(OPS16.quiz.find(q => q.id === 'ops16-q-private')!.options[3]).toContain('不共用');
  });
  it('真正的倍數與期限不寫數字，只說各家不同、要查，並有查閱日期', () => {
    expect(section('cache')).toContain('2026 年 12 月 16 日查閱'); expect(section('cache')).toContain('三家的規定不完全相同'); expect(section('cache')).toContain('下面假設'); expect(section('batch')).toContain('要查官方文件，並記下是哪一天查的'); expect(section('batch')).not.toMatch(/半價|50%|24 小時/);
  });
  it('每一個範例旁邊都說數字是虛構的、設定的或假設的；答對率另外說不是量到的', () => {
    for (const e of OPS16.examples) expect(e.description, e.id).toMatch(/虛構|設定|假設|手寫/); expect(example('route').description).toContain('不是量到的'); expect(out('route')).toContain('the rates are assumptions, not measurements'); expect(section('route')).toContain('不是量到的');
  });
  it('通知要有人處理；自動停用先停不影響客人的', () => {
    expect(section('budget')).toContain('讓半夜的每一次通知都值得起床'); expect(section('budget')).toContain('通知和自動停用是兩回事'); const x = exercise('alert'); for (const t of [...x.samples, ...x.tests]) for (const line of t.output.split('\n').filter(l => l.endsWith('stop it and tell the owner'))) expect(t.input).toMatch(new RegExp(`^${line.split(':')[0]} .* staff$`, 'm'));
  });
  it('測驗：四個位置各兩題，正解不是最長的一個', () => {
    expect([0, 1, 2, 3].map(i => OPS16.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); for (const q of OPS16.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length);
  });
});
