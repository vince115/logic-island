import { describe, expect, it } from 'vitest';
import { ASKS, askTraces, callRecords, contentRecords, failures, HOUR, OPS13, speed, T_LIMIT, T_LONG, T_OK, T_RETRY } from '@/content/curriculum/content/OPS13';
import planning from '@/content/world/planning-data.json';
import { checkDevopsAnswer, devopsContentProblems, referenceAnswer } from '@/lib/devops/check';
import { evaluateOn, type Dashboard } from '@/lib/devops/dashboard';
import { redactLine } from '@/lib/devops/redact';
import { seriesValues } from '@/lib/devops/series';
import { analysisOf } from '@/lib/devops/trace-query';
import { tracesOf } from '@/lib/devops/traces';

/*
 * OPS13: one hour of requests shown three times — as dashboards, as sampled call records and as four traces. What must hold
 * (the coordinator's conditions, 2026-12-16): the same trace id has the same version, tokens and time in all three; a sample
 * says that it is one; the latency that "improves" while half the requests fail comes out of the data; the alert exercises
 * refuse a rule that is too nervous and one that is too slow; and no question or answer is recorded by default.
 */
const c = OPS13.devops!, text = JSON.stringify(OPS13), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const series = (d: Dashboard, id: string) => seriesValues(d.series.find(s => s.id === id)!, d.minutes), exercise = (id: string) => c.exercises.find(e => e.id === id)!;
/** Nearest rank, worked out here apart from the engine's. */
const rank = (xs: readonly number[], p: number) => [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * p / 100) - 1];
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]) => Math.round(total(xs) / xs.length);
const slow = (t: number) => t >= 18 && t <= 30, limited = (t: number) => t >= 41 && t <= 47, usual = (t: number) => !slow(t) && !limited(t) && t !== 9 && t !== 33;
const at = (xs: readonly number[], when: (t: number) => boolean) => xs.filter((_, t) => when(t));
const VERSION = 'gen_ai.response.model', IN = 'gen_ai.usage.input_tokens', OUT = 'gen_ai.usage.output_tokens';

describe('OPS13：三份資料是同一個小時', () => {
  it('課文沒有問題；儀表板的六條線都由全部請求算出來', () => {
    expect(devopsContentProblems(c)).toEqual([]);
    expect(HOUR).toHaveLength(60); for (const m of HOUR) { expect(m.all).toHaveLength(m.requests); expect(m.answered).toHaveLength(m.requests - m.failed); }
    expect(series(speed, 'p95')).toEqual(HOUR.map(m => rank(m.all, 95))); expect(series(speed, 'requests')).toEqual(HOUR.map(m => m.all.length)); expect(series(speed, 'tokens')).toEqual(HOUR.map(m => m.tokens));
    expect(series(failures, 'errors')).toEqual(HOUR.map(m => Math.round(1000 * m.failed / m.requests))); expect(series(failures, 'p50')).toEqual(HOUR.map(m => rank(m.all, 50))); expect(series(failures, 'p50-ok')).toEqual(HOUR.map(m => rank(m.answered, 50)));
    // A model call takes 400 ms and 8 ms a token, the rest of a request 380–500 ms: so the times and the tokens of a minute belong together.
    HOUR.forEach((m, t) => { const rest = total(m.answered) - 8 * m.tokens - (t === 9 ? 4400 : 400) * m.answered.length - (t === 33 ? 620 : 0); expect(rest / m.answered.length, `minute ${t}`).toBeGreaterThan(380); expect(rest / m.answered.length, `minute ${t}`).toBeLessThan(500); });
  });
  it('同一個 trace_id：版本、token 與時間在呼叫紀錄、追蹤與儀表板的那一分鐘都相同', () => {
    const traces = tracesOf(askTraces); expect(traces.map(t => t.id)).toEqual([T_OK, T_LONG, T_RETRY, T_LIMIT]);
    for (const t of traces) {
      const records = callRecords.filter(r => r.fields!.trace_id === t.id), calls = t.spans.filter(s => s.name.startsWith('chat ')), root = t.spans.find(s => !s.parent)!;
      expect(records.length, t.id).toBe(t.id === T_RETRY ? 2 : 1); expect(calls.map(s => s.duration), t.id).toEqual(records.map(r => r.fields!.duration_ms));
      const told = (a: Record<string, unknown>) => ['gen_ai.request.model', VERSION, IN, OUT, 'error.type'].map(k => a[k]); expect(calls.map(s => told(s.attributes)), t.id).toEqual(records.map(r => told(r.fields!)));
      const ask = ASKS.find(a => a.trace === t.id)!, minute = Math.floor(ask.at / 60), ok = t.id !== T_LIMIT; expect(askTraces.exemplars!.filter(e => e.trace === t.id)).toEqual([{ series: 'p95', minute, trace: t.id }]);
      expect(HOUR[minute].all, t.id).toContain(root.duration); expect(HOUR[minute].answered.includes(root.duration), t.id).toBe(ok); expect(root.status).toBe(ok ? 'ok' : 'error');
      // The record is written when the call starts: so many seconds after the request came.
      expect(records.map(r => r.ts), t.id).toEqual(calls.map(s => ask.at + Math.floor(s.start / 1000)));
    }
  });
  it('呼叫紀錄的每一筆都在那一分鐘的資料裡，版本只在第 18 到 30 分鐘是新的', () => {
    for (const a of ASKS) {
      const last = callRecords.filter(r => r.fields!.trace_id === a.trace).at(-1)!, minute = Math.floor(a.at / 60), out = last.fields![OUT] as number | undefined;
      if (out === undefined) { expect(last.fields!['error.type'], a.trace).toBe('429'); expect(limited(minute)).toBe(true); continue; }
      expect(last.fields![VERSION], a.trace).toBe(slow(minute) ? 'helper-2026-11' : 'helper-2026-09'); expect(last.fields!.duration_ms, a.trace).toBe(400 + (minute === 9 ? 4000 : 0) + 8 * out);
      expect(HOUR[minute].answered, a.trace).toContain(a.rest + (last.fields!.duration_ms as number) + (a.trace === T_RETRY ? 620 : 0));
    }
  });
  it('抽樣的地方都寫著抽樣，加總離總量很遠', () => {
    const calls = c.logs!.find(l => l.id === 'ops13-calls')!; expect([ASKS.length, callRecords.length]).toEqual([23, 24]);
    expect(calls.title).toContain('抽樣 24 筆'); expect(calls.description).toContain('加總不等於儀表板的總量'); expect(c.traces![0].title).toContain('抽樣'); expect(c.traces![0].description).toContain('不是整小時的數字');
    const sum = total(callRecords.map(r => (r.fields![OUT] as number | undefined) ?? 0)), tokens = series(speed, 'tokens'); expect(sum).toBe(6056); expect(sum * 100).toBeLessThan(total(tokens));
    says('這 24 筆的輸出 token 加起來是 6,056 個，儀表板上光是第 5 分鐘就有 54,874 個'); expect(tokens[5]).toBe(54874); says('那一小時共有 20,784 個請求'); expect(total(series(speed, 'requests'))).toBe(20784);
  });
  it('預設沒有記下問題與回答；只有「決定要記下」的那一份有', () => {
    for (const x of [...callRecords.map(r => r.fields!), ...tracesOf(askTraces).flatMap(t => t.spans.map(s => s.attributes))]) expect(Object.keys(x).filter(k => /question|answer|prompt$|content|message|phone/.test(k))).toEqual([]);
    expect(contentRecords.every(r => r.fields!.question && r.fields!.contact_phone)).toBe(true); expect(c.logs!.find(l => l.id === 'ops13-content')!.description).toContain('假設團隊決定在測試環境記下問題');
    expect(exercise('ops13-x-redact').statement).toMatch(/^預設是不記問題的內容。這一題假設團隊已經決定/); says('預設不要記。');
  });
});

describe('OPS13：課文說的數字', () => {
  it('第 18 到 30 分鐘：請求一樣多，token 2.5 倍，時間變長；第 9 分鐘的 token 沒有變', () => {
    const [p95, requests, tokens] = ['p95', 'requests', 'tokens'].map(id => series(speed, id)); expect([p95[17], p95[18], p95[9]].map(ms => (ms / 1000).toFixed(1))).toEqual(['2.9', '5.9', '6.9']);
    says('第 17 分鐘的 p95 是 2.9 秒，第 18 分鐘變成 5.9 秒', 'p95 到了 6.9 秒，但輸出 token 沒有變多'); expect(tokens[9]).toBeLessThan(Math.max(...at(tokens, usual)) * 1.02);
    expect(mean(at(requests, slow)) / mean(at(requests, usual))).toBeCloseTo(1, 1); const before = mean(at(tokens, usual)), during = mean(at(tokens, slow)); expect([before, during, (during / before).toFixed(1)]).toEqual([56809, 141416, '2.5']);
    says('從每分鐘平均 56,809 個變成 141,416 個，約 2.5 倍'); const out = (v: string) => callRecords.filter(r => r.fields![VERSION] === v).map(r => r.fields![OUT] as number), [old, fresh] = [out('helper-2026-09'), out('helper-2026-11')];
    expect([old.length, mean(old), fresh.length, mean(fresh)]).toEqual([14, 195, 7, 476]); says('["`helper-2026-09`","14 次","195 個 token"]', '["`helper-2026-11`","7 次","476 個 token"]');
  });
  it('第 41 到 47 分鐘：一半以上失敗，全部請求的中位數變短，只算成功的沒有變，p95 看不出來', () => {
    const [errors, p50, ok] = ['errors', 'p50', 'p50-ok'].map(id => series(failures, id)), p95 = series(speed, 'p95'), seconds = (xs: readonly number[]) => (Math.round(mean(xs) / 100) / 10).toFixed(1);
    expect(at(errors, limited).every(x => x > 500)).toBe(true); expect(Math.max(...at(p50, limited))).toBeLessThan(700); expect(Math.min(...at(p50, usual))).toBeGreaterThan(2200);
    expect([seconds(at(p50, usual)), seconds(at(p50, limited)), seconds(at(ok, limited)), seconds(at(ok, usual)), seconds(at(p95, limited)), seconds(at(p95, usual)), mean(at(errors, limited))]).toEqual(['2.4', '0.6', '2.4', '2.4', '2.8', '2.9', 546]);
    says('平常的中位數約 2.4 秒，第 41 到 47 分鐘卻降到約 0.6 秒', '平均有 546‰ 的請求失敗，超過一半', '只算成功的請求，中位數還是約 2.4 秒，和平常一樣', '它平均是 2.8 秒，平常是 2.9 秒');
    // It takes half: with three requests in ten refused, the median of that hour would not have moved much.
    const m = HOUR[43], third = [...m.answered, ...Array<number>(Math.round(m.answered.length * 3 / 7)).fill(500)]; expect(rank(third, 50)).toBeGreaterThan(1900); says('失敗三成時，它什麼都不會說');
  });
  it('一開始的兩條規則各通知兩次，一次誤報；追蹤的時間照課文', () => {
    for (const d of [speed, failures]) { const r = evaluateOn(d, d.rules![0]); expect([r.notifications, r.falseAlerts], d.rules![0].label).toEqual([2, 1]); } says('在這一小時會通知 2 次，其中 1 次是第 9 分鐘', '也通知 2 次，其中 1 次是第 33 分鐘');
    const [ok, long] = tracesOf(askTraces).map(analysisOf); expect([ok.rows[0].span.duration, ok.rows.length]).toEqual([2340, 6]); says('從收到問題到回答共 2,340 ms，分成 6 個 span'); expect([long.rows[0].span.duration, long.bottleneck]).toEqual([5726, { service: 'gateway', ms: 5311 }]);
    expect(ok.rows.find(r => r.span.name === 'search')!.span).toMatchObject({ start: 30 }); says('檢索在前半秒完成'); const search = ok.rows.find(r => r.span.name === 'search')!.span; expect(search.start + search.duration).toBeLessThan(500);
  });
});

describe('OPS13：練習', () => {
  const judged = (id: string) => { const e = exercise(id); return e.mistakes!.map(m => checkDevopsAnswer(e, c, m.answer)); };
  it('參考解答都通過，每一個常見錯誤都被抓到', () => { for (const e of c.exercises) { expect(checkDevopsAnswer(e, c, referenceAnswer(e, c)), e.id).toEqual({ ok: true, messages: [] }); expect(judged(e.id).every(r => !r.ok && r.messages.length), e.id).toBe(true); } });
  it.each([
    ['ops13-x-latency', ['誤報有 1 次，超過上限 0。'], ['事故「回答變慢、變長」第 18 分鐘開始，第 28 分鐘才觸發，延遲 10 分鐘，超過 5 分鐘。'], ['太敏感：一超過就通知，第 9 分鐘的尖峰會誤報一次', '太遲鈍：要持續 10 分鐘才通知，事故開始 10 分鐘後才知道']],
    ['ops13-x-errors', ['誤報有 1 次，超過上限 0。'], ['事故「超過供應商的用量上限」在它持續的期間沒有觸發告警（漏掉了）。'], ['太敏感：第 33 分鐘供應商不穩，一分鐘就恢復，也會通知一次', '太遲鈍：事故只有 7 分鐘，要求持續 8 分鐘就整場沒有通知']],
  ])('%s：太敏感和太遲鈍的規則都過不了，說法和引擎算的一樣', (id, nervous, late, why) => { const e = exercise(id); expect(judged(id).slice(0, 2).map(r => r.messages)).toEqual([nervous, late]); expect(e.mistakes!.slice(0, 2).map(m => m.why)).toEqual(why); });
  it('門檻的範圍與通知的時間照解說；中位數與 token 的規則也如解說所說', () => {
    const p95 = series(speed, 'p95'), errors = series(failures, 'errors'); expect([Math.max(...at(p95, usual)), Math.min(...at(p95, slow)), p95[9]]).toEqual([2912, 5809, 6870]); says('平常的 p95 最高 2,912 ms，事故期間最低 5,809 ms', '第 9 分鐘是 6,870 ms');
    expect([Math.max(...at(errors, usual)), errors[33], Math.min(...at(errors, limited))]).toEqual([10, 208, 538]); says('平常最高 10‰，第 33 分鐘有 208‰，事故期間在 538‰ 以上');
    const on = (d: Dashboard, s: string, op: '>' | '<', threshold: number, forMinutes: number) => { const r = evaluateOn(d, { series: s, op, threshold, forMinutes }); return [r.notifications, r.falseAlerts, r.incidents[0].detectedAt ?? null]; };
    expect(on(speed, 'p95', '>', 4000, 2)).toEqual([1, 0, 20]); says('會在第 20 分鐘通知，延遲 2 分鐘'); expect(on(failures, 'errors', '>', 50, 2)).toEqual([1, 0, 43]); says('並在第 43 分鐘通知');
    expect(on(speed, 'tokens', '>', 100_000, 2)).toEqual([1, 0, 20]); says('看每分鐘輸出 token 也通得過'); expect(on(failures, 'p50', '<', 1000, 2)).toEqual([1, 0, 43]); says('「全部請求的中位數小於 1,000 ms」在這一小時也通得過');
    expect(on(failures, 'errors', '>', 300, 0)).toEqual([1, 0, 41]); says('「失敗超過 300‰ 就立刻通知」也通得過，因為第 33 分鐘只有 208‰', '約兩成的請求失敗，然後自己恢復');
    const plan = (threshold: string, minutes: string) => checkDevopsAnswer(exercise('ops13-x-errors'), c, { series: 'errors', op: '>', threshold, agg: 'none', window: '', for: minutes }).ok; expect([plan('300', '0'), plan('200', '0')]).toEqual([true, false]);
  });
});

it('OPS13：8 題測驗的答案平均放在四個位置，正解不是最長的一個；課文沒有畫不出來的粗體', () => {
  const quiz = OPS13.quiz; expect(quiz).toHaveLength(8); expect([0, 1, 2, 3].map(k => quiz.filter(q => q.answer === k).length)).toEqual([2, 2, 2, 2]);
  for (const q of quiz) { expect(new Set(q.options).size, q.id).toBe(4); expect(q.options.some((o, k) => k !== q.answer && o.length >= q.options[q.answer].length), q.id).toBe(true); } expect(text.replaceAll('`***`', '')).not.toMatch(/\*\*|undefined|NaN/);
});

it('OPS13：要求的模型整個小時都是別名，所以課文說是供應商把它指回去；只遮四位以上的數字，電話沒有遮乾淨', () => {
  expect(new Set(callRecords.map(r => r.fields!['gen_ai.request.model']))).toEqual(new Set(['helper-latest'])); says('第 31 分鐘供應商把別名指回舊版');
  expect(redactLine('0900-123-456 helper-2026-11 4111 1111 1111 1111', [{ kind: 'pattern', name: 'digits' }])).toBe('***-123-456 helper-***-11 *** *** *** ***');
});

it('OPS13：課文提到別堂課時，名稱和藍圖相同', () => {
  const quoted = [...text.matchAll(/「([^「」]+)」（([A-Z]{2,5}\d\d)）/g)].map(m => [m[2], m[1]]);
  expect(quoted.map(q => q[0]).sort()).toEqual(['KUB13', 'OPS02', 'OPS11', 'OPS14']);
  for (const [id, title] of quoted) expect(planning.plannedLessons.find(l => l.lessonId === id)?.title, id).toBe(title);
});
