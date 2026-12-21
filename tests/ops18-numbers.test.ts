import { describe, expect, it } from 'vitest';
import { evaluateOn } from '../src/lib/devops/dashboard';
import { incidentTimes } from '../src/lib/devops/incident';
import { seriesValues } from '../src/lib/devops/series';
import { OPS18 } from '../src/content/curriculum/content/OPS18';

/*
 * OPS18 AI 系統事故應變: tests/curriculum-code.test.ts runs the programs; here, that what the text says is what they and the
 * dashboard give, and the four things the review asked for: the two hours after the switch and what the rollback assumes are said,
 * the share that goes to staff is printed per topic, the list of customers is small and expires, and a safe default is explained first.
 */
const text = JSON.stringify(OPS18), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const out = (id: string) => OPS18.examples.find(e => e.id === `ops18-e-${id}`)!.output, exercise = (id: string) => OPS18.exercises.find(e => e.id === `ops18-x-${id}`)!;
const section = (id: string) => JSON.stringify(OPS18.sections.find(s => s.id === `ops18-${id}`)!);
const board = OPS18.devops!.dashboards![0].dashboard, incident = board.incidents![0], at = (word: string) => incident.events!.find(e => e.text.includes(word))!.at;

describe('OPS18：課文的數字就是程式與儀表板算出來的', () => {
  it('儀表板：課程的告警一次也沒有響，任何一條線都看不出事故', () => {
    expect(evaluateOn(board, board.rules![0]).intervals).toEqual([]);
    for (const s of board.series) {
      const values = seriesValues(s, board.minutes), during = values.slice(incident.start, incident.end), rest = [...values.slice(0, incident.start), ...values.slice(incident.end)], mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      expect(Math.max(...during), s.id).toBeLessThanOrEqual(Math.max(...rest)); expect(Math.min(...during), s.id).toBeGreaterThanOrEqual(Math.min(...rest)); expect(Math.abs(mean(during) / mean(rest) - 1), s.id).toBeLessThan(0.1);
    }
    says('告警一次也沒有響', '三條線在事故前後都沒有變化', '可是平常也一直在響');
  });
  it('時間：偵測 52、止血 65、恢復 75，更正又晚了 85 分鐘；事件寫的時刻就是它的分鐘', () => {
    expect(incidentTimes(incident)).toEqual({ detect: 52, acknowledge: 3, mitigate: 65, recover: 75 });
    for (const e of incident.events!) { const [h, m] = e.text.slice(0, 5).split(':').map(Number); expect((h - 12) * 60 + m - 30, e.text).toBe(e.at); }
    expect(at('通知完最後一位') - incident.end).toBe(85); expect(at('最後一台機器讀到') - at('按下開關')).toBe(5); expect(95 - 82).toBe(13); expect(at('最後一台機器換過來') - at('把退費交回助理')).toBe(5); expect([82 - 30, 85 - 82, 95 - 85, 105 - 95]).toEqual([52, 3, 10, 10]); says('沒有人發現 52、等人接手 3、止血 10、恢復 10');
    says('還沒有人發現的 52 分鐘', '比恢復晚了 85 分鐘', '只花了 13 分鐘就止血');
  });
  it('每分鐘 5 位、發現時 260 個：和設定的流量與比例相同', () => {
    expect(500 * 0.6 / 60).toBe(5); expect(5 * 52).toBe(260); expect(incident.usersPercent).toBe(500 * 60 / 2000); expect(Math.round(2000 / 60)).toBe(33); expect(board.series.find(s => s.id === 'chats')!.shape!.baseline).toBe(33);
    says('每分鐘大約 5 個錯的承諾', '已經有 260 個左右', '最多有 325 個', '最多再多 25 個錯的承諾', '約三百位客人'); expect(5 * 65).toBe(325); expect(5 * 5).toBe(25);
  });
  it('五種止血：各主題轉真人的人數加起來就是課文的 143、593、243', () => {
    const plans = Object.fromEntries([...out('levers').matchAll(/^(.+): (\d+) wrong answers\n {2}to staff each hour: tracking (\d+) \+ refund (\d+) \+ other (\d+) = (\d+)\n {2}waiting after 2 hours: (\d+), ([\d.]+) hours of work$/gm)].map(m => [m[1], m.slice(2).map(Number)]));
    expect(Object.keys(plans)).toHaveLength(5); for (const [, a, b, c, sum, waiting, hours] of Object.values(plans)) { expect(a + b + c).toBe(sum); expect(waiting).toBe(Math.max(0, sum - 150) * 2); expect(hours).toBe(+(waiting / 150).toFixed(1)); }
    expect([plans['do nothing'][4], plans['turn refunds off'][4], plans['fixed text for refunds'][4]]).toEqual([143, 593, 243]); expect([plans['turn refunds off'][5], plans['fixed text for refunds'][5], plans['turn everything off'][5], plans['turn everything off'][6], plans['do nothing'][0]]).toEqual([886, 186, 3700, 24.7, 600]);
    says('33 + 50 + 60 = 143', '變成 593 位，兩小時後有 886 位在等', '加起來 243 位，有 186 位在等', '有 3,700 位在等', '真人也要 24.7 個小時', '錯的承諾卻會再多 600 個');
  });
  it('名單：照時間找到 4 位，照版本 5 位、其中 4 位要通知', () => {
    expect(out('affected')).toContain("to the switch at 14:00: ['c02', 'c04', 'c05', 'c06']"); expect(out('affected')).toContain("answered by v6: ['c02', 'c04', 'c05', 'c06', 'c08']"); expect(out('affected')).toContain('5 answers, 4 customers'); says('從 13:00 發布到 14:00 按下開關，有 4 位', '有 5 位是第 6 版回答的，多了 c08', '5 位裡有 4 位真的得到承諾');
  });
  it('題目：第 5 版通過，第 6 版答對 1 題，第 7 版連申請表也不說', () => {
    expect(out('regress')).toMatch(/^v5: 3 of 3 release\nv6: 1 of 3 blocked\n[\s\S]*v7: 2 of 3 blocked\n {4}How do I ask for a refund\?$/); says('第 6 版答對 1 題');
  });
});

describe('OPS18：審閱時的四個條件', () => {
  it('試算寫明是按下開關之後兩小時、不含之前的回答；回滾的假設也寫了', () => {
    for (const w of ['按下開關之後的兩小時', '從 13:00 到按下開關之前，已經送出去的錯誤回答不算在裡面', '五種都當成一按就立刻生效', '回滾那一列還假設原因就是提示']) expect(section('choose')).toContain(w);
    expect(OPS18.examples.find(e => e.id === 'ops18-e-levers')!.code.Python).toContain('每一種做法都當成一按就生效'); expect(OPS18.examples.find(e => e.id === 'ops18-e-levers')!.code.Python).toContain('假設原因就是提示');
  });
  it('名單只取需要的欄位，寫明誰能讀、留多久；客人都是虛構的', () => {
    for (const w of ['只取需要的欄位', '先寫明誰可以讀', '先寫明留多久', '虛構的']) expect(section('tell')).toContain(w); expect(OPS18.examples.find(e => e.id === 'ops18-e-affected')!.description).toContain('虛構'); expect(exercise('tell').constraints).toContain('客人的編號都是虛構的');
  });
  it('安全的預設先在課文說明，練習的題目也寫出同一個規則', () => {
    expect(OPS18.examples.find(e => e.id === 'ops18-e-flags')!.code.Python).toContain('if not isinstance(flags.get("topics"), dict):');
    expect(section('switch')).toContain('沿用上一份有效的設定'); expect(exercise('flags').statement).toContain('沿用上一份有效的'); expect(out('flags')).toMatch(/14:03 tracking: model, refund: fixed, customs: person$/);
  });
  it('不提真實的公司，也不寫法律上的義務', () => { expect(text).not.toMatch(/Air Canada|航空|ChatGPT|OpenAI|Gemini|第 \d+ 條|罰款|依法/); });
  it('每一個範例與儀表板都說是虛構、設定或示意', () => { for (const e of OPS18.examples) expect(e.description, e.id).toMatch(/虛構|設定|替身/); expect(OPS18.devops!.dashboards![0].description).toContain('示意資料'); });
  it('測驗：四個位置各兩題，正解不是最長的一個', () => {
    expect([0, 1, 2, 3].map(i => OPS18.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); for (const q of OPS18.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length);
  });
});
