import { describe, expect, it } from 'vitest';
import { OPS15 } from '../src/content/curriculum/content/OPS15';
import { lessons } from '../src/content/curriculum';

/*
 * OPS15 上線後評估管線: tests/curriculum-code.test.ts runs the programs; here, that what the text says is what they print, and the four
 * things the review asked for: the two online scores agree between the programs, both of the judge's error rates are given for each
 * version with the number graded and the range, the simulations' settings stand beside their results, and the A/B test's manners are
 * common practice and not a legal duty.
 */
const text = JSON.stringify(OPS15), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const out = (id: string) => OPS15.examples.find(e => e.id === `ops15-e-${id}`)!.output, code = (id: string) => OPS15.examples.find(e => e.id === `ops15-e-${id}`)!.code.Python!;
const section = (id: string) => JSON.stringify(OPS15.sections.find(s => s.id === `ops15-${id}`)!), quiz = (id: string) => { const q = OPS15.quiz.find(x => x.id === `ops15-q-${id}`)!; return q.options[q.answer]; };
const pct = (x: number) => (x * 100).toFixed(1), sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** The 95% Wilson interval, written again here and not read from the lesson. */
const wilson = (right: number, n: number) => { const z = 1.96, p = right / n, d = 1 + z * z / n, middle = (p + z * z / (2 * n)) / d, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [middle - half, middle + half]; };
/** The judge's program's numbers: judged right of 4,000, then right/right, right/wrong, wrong/right, wrong/wrong (people/judge). */
const graded = { A: [3440, 329, 21, 15, 35], B: [3619, 326, 10, 35, 29] } as const;

describe('OPS15：課文的數字就是程式算出來的', () => {
  it('抽樣：隨機抽 89.0%，海關只抽到 1 次；每種 50 次，直接平均 76.0%，加權 87.4%；兩種抽法的誤差差不多', () => {
    for (const line of ['10,000 chats, really right: 87.8%', '300 at random: 89.0%, customs in the sample: 1', 'plain average 76.0%, weighted 87.4%']) expect(out('sample')).toContain(line); expect(6 * 50).toBe(300);
    const rows = [...out('sample').matchAll(/^ {2}(\w+)\s+([\d.]+)% of the chats, 50 graded, right (\d+)%$/gm)].map(m => [m[1], +m[2], +m[3]] as const); expect(sum(rows.map(r => r[1]))).toBe(100);
    expect([(sum(rows.map(r => r[2])) / 6).toFixed(1), (sum(rows.map(r => r[1] * r[2])) / 100).toFixed(1)]).toEqual(['76.0', '87.4']);
    expect(rows.find(r => r[0] === 'customs')!.slice(1)).toEqual([0.5, 30]); expect(rows.find(r => r[0] === 'cold')![2]).toBe(74); says('隨機抽的 300 次，答對 89.0%，和真正的 87.8% 很接近', '只占 0.5%，只抽到 1 次', '海關只答對 30%，冷藏（cold）只答對 74%', '直接平均是 76.0%', '得到 87.4%');
    const real = [...code('sample').matchAll(/"(\w+)": \(([\d.]+), (\.\d+)\)/g)].map(m => [m[1], +m[2] / 100, +m[3]] as const); expect(real).toHaveLength(6); const random = Math.sqrt(0.878 * 0.122 / 300), each = Math.sqrt(sum(real.filter(r => r[0] !== 'customs').map(([, w, p]) => w * w * p * (1 - p) / 50)));
    expect(Math.abs(each - random)).toBeLessThan(0.002); expect(each).toBeGreaterThan(random); says('兩種抽法的誤差差不多'); expect(wilson(37, 50).map(x => Math.round(x * 100))).toEqual([60, 84]); says('冷藏的 74%，範圍大約是 60% 到 84%', '海關一週只有 50 次'); expect(10000 * 0.005).toBe(50);
  });
  it('評審：兩種錯 6.0%／3.0% 與 30.0%／54.7%，校正後順序反過來；一致率 91.0% 與 88.8%', () => {
    for (const [name, [seen, both, missed, fooled, agreed]] of Object.entries(graded)) {
      expect(code('judge')).toContain(`"${name}": (${seen}, (${both}, ${missed}, ${fooled}, ${agreed}))`); expect(both + missed + fooled + agreed).toBe(400);
      const fixed = seen / 4000 * both / (both + fooled) + (1 - seen / 4000) * missed / (missed + agreed); expect(out('judge')).toContain(`${name}: the judge says ${pct(seen / 4000)}%\n  right but called wrong: ${pct(missed / (both + missed))}%, wrong but called right: ${pct(fooled / (fooled + agreed))}%\n  really right: ${pct(both / (both + fooled))}% of those called right, ${pct(missed / (missed + agreed))}% of those called wrong\n  corrected with 400 graded by people: ${pct(fixed)}%`);
    }
    const agree = (k: 'A' | 'B') => (graded[k][1] + graded[k][4]) / 400; expect([pct(agree('A')), agree('B')]).toEqual(['91.0', 0.8875]); says('86.0% × 95.6% + 14.0% × 37.5% = 87.5%', '會得到 90.1%', 'B 的 45 個錯裡，有 35 個是把錯的說成對的', '一共 800 個'); expect([pct(329 / 344), pct(21 / 56), pct(0.86), pct(0.14), pct(0.86 * 0.9564 + 0.14 * 0.375), pct(3619 / 4000 * 329 / 344 + 381 / 4000 * 21 / 56)]).toEqual(['95.6', '37.5', '86.0', '14.0', '87.5', '90.1']); expect(out('judge')).toContain('really right: 95.6% of those called right, 37.5% of those called wrong');
    says('A 有 91.0%，B 有 88.8%', "90.5% 對 86.0%", 'B 是 84.1%，A 是 87.5%', '有一半以上被評審當成對的');
    expect(wilson(graded.A[1] + graded.A[2], 400).map(pct)).toEqual(['83.9', '90.4']); says('A 的 95% 範圍是 83.9% 到 90.4%');
    const ranges = [...out('judge').matchAll(/probably ([\d.]+)% to ([\d.]+)%/g)].map(m => [+m[1], +m[2]]); expect(ranges).toEqual([[84.9, 89.8], [81, 87.4]]); expect(ranges[1][1]).toBeGreaterThan(ranges[0][0]); says('是 84.9% 到 89.8%，只窄了一點', '高 3.4 個百分點，這個差別的 95% 範圍大約是 −1.2 到 7.3', '還不能說 A 一定比較好'); expect(out('judge')).toContain('A minus B: probably -1.2 to +7.3 points');
  });
  it('計畫：536、1,634、3,834 人；4,935 比 5,065 正常，5,210 比 4,790 幾乎不會發生', () => {
    const people = (a: number, b: number) => Math.ceil((1.96 + 0.84) ** 2 * (a * (1 - a) + b * (1 - b)) / (b - a) ** 2).toLocaleString('en-US'), counts = [0.93, 0.91, 0.9].map(x => people(0.88, x)); expect(counts).toEqual(['536', '1,634', '3,834']);
    for (const n of counts) { expect(out('plan')).toContain(`${n} people in each group`); says(n); } expect(out('plan')).toContain('4,935 and 5,065: looks fine\n5,210 and 4,790: stop'); says('10,000 個人分成 4,935 和 5,065'); expect(5210 - 4790).toBe(420); says('只差四百多人', '標準誤是 100 人，所以差到 300 人就要停', '兩組一共 3,268 題，一個人一週評 300 題，要 11 週，三個人也要將近四週'); expect([Math.sqrt(10000), 1634 * 2, Math.ceil(3268 / 300)]).toEqual([100, 3268, 11]); expect(3268 / 900).toBeGreaterThan(3.5); expect(3268 / 900).toBeLessThan(4);
    const far = (a: number, b: number) => Math.abs(a - b) / Math.sqrt(a + b); expect(far(4935, 5065)).toBeLessThan(2); expect(far(5210, 4790)).toBeCloseTo(4.2); expect(far(4300, 5700)).toBeGreaterThan(10); expect(out('plan')).toMatch(/user 101: (old|new) and again \1 \| another test: (?!\1)/);
  });
  it('看結果：只看一次 4.8%，每天看 20.6%，把題數當人數 39.9%；旁邊寫著設定', () => {
    for (const x of ['4.8%', '20.6%', '39.9%']) { expect(out('rules')).toContain(x); expect(section('rules')).toContain(x); } expect(code('rules')).toContain('RUNS, DAYS, A_DAY, RIGHT = 1000, 14, 120, .88');
    expect(14 * 120).toBeGreaterThan(1634); /* the simulated test keeps to the plan's size */ expect(quiz('peek')).toContain('第 14 天'); expect(JSON.stringify(OPS15.quiz)).toContain('20.6%');
    for (const w of ['都是 88%', '八成的人每題都答對，兩成的人只答對四成', '14 天、每天每組 120 人', '換了天數或人數，這兩個數字會不同', '每組 100 個人，每人問 10 題']) expect(section('rules')).toContain(w); says('模擬 1,000 次，設定是 14 天、每天每組 120 人、兩版都答對 88%');
    for (const id of ['sample', 'judge', 'rules']) { expect(code(id)).toMatch(/rng(?:, \w+)? = random\.Random\(\d+\)/); expect(code(id), id).not.toMatch(/[^.]random\.random\(\)|numpy|hash\(/); }
  });
  it('回饋：10,000 次裡答錯 1,220 次，160 次按沒幫助，其中 117 次真的答錯', () => {
    expect(Math.round(10000 * (1 - 0.878))).toBe(1220); expect(160 - 117).toBe(43); expect(117 / 1220).toBeGreaterThan(0.09); expect(117 / 1220).toBeLessThan(0.11); for (const w of ['1,220', '160 次', '117 次', '43 次', '大約一成']) expect(section('feedback')).toContain(w);
  });
  it('離線與線上：離線 B 贏 4.5，線上輸 3.4，和評審校正後的分數相同；不算冷藏是 93.7 對 90.5', () => {
    const topics = [...code('mix').matchAll(/"(\w+)": \((\d+), ([\d.]+), (\d+), (\d+)\)/g)].map(m => ({ name: m[1], offline: +m[2], online: +m[3], A: +m[4], B: +m[5] })); expect(topics).toHaveLength(6); const score = (w: 'offline' | 'online', v: 'A' | 'B', skip = '') => { const t = topics.filter(x => x.name !== skip); return sum(t.map(x => x[w] * x[v])) / sum(t.map(x => x[w])); };
    expect([score('offline', 'A'), score('offline', 'B'), score('online', 'A'), score('online', 'B'), score('online', 'A', 'cold'), score('online', 'B', 'cold')].map(x => x.toFixed(1))).toEqual(['89.0', '93.5', '87.5', '84.1', '90.5', '93.7']);
    expect([sum(topics.map(t => t.offline)), sum(topics.map(t => t.online))]).toEqual([200, 100]); expect(topics.find(t => t.name === 'cold')).toEqual({ name: 'cold', offline: 0, online: 15, A: 70, B: 30 }); expect([(93.5 - 89).toFixed(1), (87.5 - 84.1).toFixed(1)]).toEqual(['4.5', '3.4']);
    /* the offline win is inside the range of 200 questions, the online loss is not inside that of 1,634 people */ const half = (a: number, b: number, n: number) => 1.96 * Math.sqrt((a * (1 - a) + b * (1 - b)) / n); expect(half(0.89, 0.935, 200)).toBeGreaterThan(0.045); expect(half(0.875, 0.841, 1634)).toBeLessThan(0.034); says('離線只有 200 題，贏的也可能是運氣', '第一件事是把客人都換回 A'); /* the two sides are graded in different ways, and the text says so */ says('每一種問題都由人評過，這次沒有用評審模型', '不一樣：離線是和事先寫好的標準答案比，線上沒有標準答案，由人照規定判斷', '這兩個數字是設定的');
    says('答對 93.5%，比 A 的 89.0% 好', '離線贏了 4.5 個百分點，線上卻輸了 3.4 個', '從 70% 掉到 30%', '93.7% 對 90.5%'); for (const x of ['87.5%', '84.1%']) { expect(out('judge')).toContain(x); expect(out('mix')).toContain(x); }
  });
});

describe('OPS15：審閱時的條件，與其他約定', () => {
  it('A/B 測試的做法寫成一般做法，不寫成法規的要求', () => { says('尊重客人的做法是：先在說明頁告訴客人會試用新的版本，讓不想參加的人退出，而且不拿會造成嚴重後果的功能來試'); expect(text).not.toMatch(/法規|法律|個資法|GDPR|依法|合規|必須告知/); });
  it('用語和 LLM20 相同：離線評估、線上評估、人工標註、一致率；提到別課時，課名是真的', () => {
    says('離線評估', '線上評估', '人工標註', '一致率', 'LLM20 叫它通過率'); expect(text).not.toMatch(/人工標記|在線評估|黃金標註/);
    const named = [...text.matchAll(/「([^「」]+)」（([A-Z]+\d\d)）/g)]; expect(named.map(m => m[2])).toEqual(expect.arrayContaining(['LLM20', 'OPS13', 'OPS14', 'MIS07'])); for (const [, name, id] of named) { const l = lessons.find(x => x.lessonId === id); if (l) expect(l.title, id).toBe(name); }
  });
  it('每個範例都說是虛構或假設；不提真實的公司', () => { for (const e of OPS15.examples) expect(e.description, e.id).toMatch(/虛構|假設/); expect(text).not.toMatch(/ChatGPT|OpenAI|Gemini|NVIDIA|AWS|Azure/); });
  it('測驗：四個位置各兩題，正解不是最長的一個，算術也對', () => {
    expect([0, 1, 2, 3].map(i => OPS15.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); expect(Math.round(90 * 0.9 + 50 * 0.1)).toBe(86); expect(quiz('weight')).toContain('86%'); expect(quiz('unit')).toContain('200');
    for (const q of OPS15.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length);
  });
});
