import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { AG22 } from '@/content/curriculum/content/AG22';
import { AG03 } from '@/content/curriculum/content/AG03';
import { AG14 } from '@/content/curriculum/content/AG14';
import { CN09 } from '@/content/curriculum/content/CN09';
import { DB14 } from '@/content/curriculum/content/DB14';
import { LLM09 } from '@/content/curriculum/content/LLM09';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, referenceAnswer, type AgentExercise } from '@/lib/agent/lesson';
import { faultsCrowd, faultsRun, secondsOf, type Fault, type FaultsExplorer, type FaultsSettings } from '@/lib/agent/faults';
import { retryRun, type Reply } from '@/lib/llm/call';
import { planned } from './support/agent-fixture';
import { textOf } from './support/lesson-facts';
import { runProcess } from './support/run-program';

/* AG22's prose against the engine, and every program of the lesson (it is not registered in this copy, so the programs are run here). */
const prose = textOf(AG22), says = (part: string) => expect(prose).toContain(part), [retry, twice, down] = AG22.agents!.faults! as FaultsExplorer[];
const run = (x: FaultsExplorer, id: string, set: Partial<FaultsSettings> = {}) => faultsRun(x, id, set), s = (ms: number) => secondsOf(ms), example = (id: string) => AG22.examples.find(e => e.id === id)!;
function python(code: string, stdin = '', seed = '0') { const dir = mkdtempSync(join(tmpdir(), 'ag22-')); try { writeFileSync(join(dir, 'main.py'), code); return runProcess('python3', [join(dir, 'main.py')], stdin, undefined, { PYTHONHASHSEED: seed }).stdout; } finally { rmSync(dir, { recursive: true, force: true }); } }

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG22', 'tool-call-trace', true); expect(validateContent(meta, AG22, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG22)).toEqual([]);
  expect(AG22.sections.length).toBeGreaterThanOrEqual(5); expect(AG22.sections.length).toBeLessThanOrEqual(6); expect(AG22.agents!.faults).toHaveLength(3); expect(AG22.examples).toHaveLength(3); expect(AG22.exercises).toHaveLength(2); expect(AG22.agents!.exercises.length).toBeGreaterThanOrEqual(3); expect(AG22.agents!.exercises.length).toBeLessThanOrEqual(4);
});
it('the busy gateway: how often, how long, and what the waits are', () => {
  const d = run(retry, 'busy'), three = run(retry, 'busy', { retries: 3 }), fixed = run(retry, 'busy', { retries: 3, wait: 'fixed' });
  expect([d.calls.length, d.done, d.ms]).toEqual([5, 2, 4300]); says(`一共呼叫 ${d.calls.length} 次，花 ${s(d.ms)} 秒，三件只做成 ${d.done} 件`); expect(d.calls.map(c => [c.item, c.status])).toEqual([['王媽媽', 200], ['陳爸爸', 503], ['陳爸爸', 503], ['林媽媽', 503], ['林媽媽', 200]]);
  expect([three.calls.length, three.ms, three.done]).toEqual([6, 8000, 3]); says(`呼叫 ${three.calls.length} 次，共 ${s(three.ms)} 秒，三件都完成`); expect(three.calls.flatMap(c => c.wait ? [c.wait.ms] : [])).toEqual([500, 1000, 2000]); says('分別等 0.5、1、2 秒，共 3.5 秒，第 4 次呼叫才成功');
  expect(fixed.ms).toBe(6000); expect(three.ms - fixed.ms).toBe(2000); says('整個流程就少 2 秒，是 6 秒'); expect(retry.policy).toEqual({ base: 500, cap: 4000 }); expect(retry.settings.retries).toBe(1);
});
it('the crowd: the same moment, or spread by chance', () => {
  const exp = faultsCrowd(retry, 'busy', { retries: 3 }), jit = faultsCrowd(retry, 'busy', { retries: 3, wait: 'jitter' }); expect(retry.crowd).toBe(40); expect(exp.peak).toBe(40); expect(jit.peak).toBe(11); says('同一個 0.1 秒內有 40 次重試'); says('同一個 0.1 秒內最多只有 11 次');
  expect(run(retry, 'busy', { retries: 3, wait: 'jitter' }).calls.find(c => c.wait)!.wait!.ms).toBe(5); says('第一次只抽到 5 毫秒');
});
it('what the server asks for, a request that is wrong, and a read', () => {
  const asked = run(retry, 'asked'); expect(asked.calls[0]).toMatchObject({ status: 429, wait: { ms: 3000, by: 'server' } }); expect(asked.ms).toBe(5700); says('整個流程花 5.7 秒');
  const wrong = run(retry, 'wrong'), all = run(retry, 'wrong', { retries: 2, retry: 'all' }); expect([wrong.calls.length, wrong.ms, wrong.tokens, wrong.done]).toEqual([3, 2700, 470, 2]); expect(wrong.items[1].stop).toBe('permanent'); says('共呼叫 3 次，2.7 秒');
  expect([all.calls.length, all.ms, all.tokens, all.done]).toEqual([5, 4800, 550, 2]); says('呼叫 5 次，4.8 秒'); says('token 從 470 個變成 550 個'); expect(all.calls.length - wrong.calls.length).toBe(2); expect(all.tokens - wrong.tokens).toBe(2 * retry.errorTokens);
  const read = run(retry, 'read', { retries: 3 }); expect([read.calls.length, read.ms, read.done, read.world]).toEqual([5, 3900, 3, 0]); says('呼叫 5 次，3.9 秒，三本都查到，外面改變 0 次');
});
it('a lost answer: done twice, done once with a key, done and told not', () => {
  const d = run(twice, 'lost'), key = run(twice, 'lost', { key: true }), none = run(twice, 'lost', { retries: 0 }), long = run(twice, 'lost', { timeout: 5000 }), short = run(twice, 'lost', { timeout: 1000 });
  expect([d.world, d.doubled, d.calls.length, d.ms]).toEqual([4, 1, 4, 6100]); says(`外面扣了 ${d.world} 次，多出 ${d.doubled} 次`); says(`一共呼叫 ${d.calls.length} 次，花 ${s(d.ms)} 秒`);
  expect([none.done, none.world, none.lost]).toEqual([2, 3, 1]); says('做完 2 件，外面扣款 3 次，另有 1 件「外面做了，卻回報沒做成」');
  expect([key.world, key.ms, key.doubled]).toEqual([3, 5200, 0]); expect(key.calls[2]).toMatchObject({ replay: true, ms: 300 }); says('只花 0.3 秒'); says('整個流程 5.2 秒，比沒帶鍵的 6.1 秒還快');
  expect([long.ms, long.world]).toEqual([9100, 4]); says('整個流程變成 9.1 秒，扣款還是 4 次'); expect([short.calls.length, short.ms, short.done, short.world, short.doubled]).toEqual([9, 13500, 0, 9, 6]); says('呼叫 9 次，13.5 秒，一件都沒完成，外面卻扣了 9 次款，其中 6 次是重複的');
  const slow = run(twice, 'slow'), slow5 = run(twice, 'slow', { timeout: 5000 }); expect(slow.world).toBe(4); expect([slow5.calls.length, slow5.ms, slow5.world]).toEqual([3, 5400, 3]); says('共 4 次'); says('只呼叫 3 次，5.4 秒，扣款剛好 3 次');
  const unkeyed = run(twice, 'unkeyed', { key: true }); expect(unkeyed.world).toBe(4); expect(unkeyed.items.map(i => i.world)).toEqual([1, 2, 1]); says('陳爸爸還是收到兩則簡訊，外面共寄了 4 則');
  expect(twice.tools.find(t => t.id === 'pay')!.ms).toBe(1200); expect(twice.settings).toMatchObject({ timeout: 2000, retries: 2, key: false });
});
it('a service that is down: tries, a spare, a breaker, the crowd, a plain answer', () => {
  const d = run(down, 'down'), five = run(down, 'down', { retries: 5 }), spare = run(down, 'down', { backup: true }), b3 = run(down, 'down', { backup: true, breaker: 3 }), b2 = run(down, 'down', { backup: true, breaker: 2 });
  expect([d.calls.length, d.ms, d.done]).toEqual([9, 7200, 0]); says('三位共 9 次呼叫，7.2 秒，一則都沒寄成'); expect([five.calls.length, five.ms, five.done]).toEqual([18, 39900, 0]); says('變成 18 次呼叫，要 39.9 秒');
  expect([spare.calls.length, spare.ms, spare.done, spare.world]).toEqual([12, 11700, 3, 3]); says('共 12 次呼叫，11.7 秒，三則都寄成'); expect(spare.items.map(i => i.stop)).toEqual(['tries', 'tries', 'tries']);
  expect([b3.calls.length, b3.ms, b3.calls.filter(c => c.tool === 'sms').length]).toEqual([6, 6900, 3]); says('共 6 次呼叫（A 3 次，B 3 次），6.9 秒'); expect([b2.calls.length, b2.ms, b2.calls.filter(c => c.tool === 'sms').length]).toEqual([5, 5600, 2]); says('5 次呼叫，5.6 秒，A 只被打了 2 次');
  expect(faultsCrowd(down, 'down', { retries: 5 }).calls).toBe(720); expect(faultsCrowd(down, 'down', { retries: 5, backup: true, breaker: 3 }).calls).toBe(120); says('打給 A 的呼叫共 720 次'); says('只有 120 次');
  const t = run(down, 'twice', { backup: true }); expect([t.world, t.doubled, t.done]).toEqual([4, 1, 3]); expect(t.items.map(i => i.world)).toEqual([2, 1, 1]); says('王媽媽就收到兩則簡訊'); says('外面共寄了 4 則，應該是 3 則');
  const both = run(down, 'both', { backup: true, degrade: true }); expect(both.items.map(i => i.end)).toEqual(['degraded', 'degraded', 'degraded']); expect(both.done).toBe(0); expect(down.cases.find(c => c.id === 'both')!.degraded).toBe('已記下，辦公室明天上班時再處理，並打電話通知。'); says('已記下，辦公室明天上班時再處理，並打電話通知');
});
it('the first program waits as call.ts does', () => {
  const lines = example('ag22-e-retry').output!.trimEnd().split('\n'), policy = { wait: 'exponential' as const, base: 500, cap: 4000 }, ok = (status: Reply['status'], after?: number): Reply => ({ status, took: 1, ...after ? { after } : {} });
  const waits = (replies: Reply[], attempts: number) => retryRun(replies, { ...policy, attempts }, 1).attempts.flatMap(a => a.wait ? [a.wait.ms / 1000] : []);
  expect(waits([ok(503), ok(503), ok(200)], 4)).toEqual([0.5, 1]); expect(lines[0]).toBe('忙線兩次：成功，試了 3 次，等 [0.5, 1.0] 秒'); expect(waits([ok(503)], 4)).toEqual([0.5, 1, 2]); expect(lines[1]).toBe('一直忙線：放棄，試了 4 次，等 [0.5, 1.0, 2.0] 秒');
  expect(retryRun([ok(400)], { ...policy, attempts: 4 }, 1).result).toBe('refused'); expect(lines[2]).toBe('卡號有誤：不重試，400，試了 1 次，等 [] 秒'); expect(waits([{ status: 429, took: 1, after: 3 }, ok(200)], 4)).toEqual([3]); expect(lines[3]).toBe('要求等 3 秒：成功，試了 2 次，等 [3] 秒');
  expect(lines[4]).toBe('卡號有誤，每一種都試：放棄，試了 4 次，等 [0.5, 1.0, 2.0] 秒'); says('程式最後一行「卡號有誤，每一種都試」就是這樣白白多試了 3 次'); expect(lines).toHaveLength(5);
});
it('the second program: twice, twice with a new key each time, once, and refused', () => {
  const [a, b, c, d] = example('ag22-e-key').output!.trimEnd().split('\n'); expect(a).toBe('不帶鍵：扣款 2 筆'); expect(b).toBe('每次換新的鍵：扣款 2 筆'); expect(c).toBe("同一把鍵：扣款 1 筆，第二次拿到 {'ok': True, 'charge_no': 1}"); expect(d).toBe("同一把鍵，卻改了金額：{'error': 'key_reuse'}，扣款 1 筆");
  says('前兩行都扣了 2 筆'); says('第二次拿到的是第一次的結果（編號還是 1）'); says('閘道拒絕，不扣款'); expect(example('ag22-e-key').code.Python).toContain('key_reuse');
});
it('the third program: closed, open, half-open, closed', () => {
  const lines = example('ag22-e-breaker').output!.trimEnd().split('\n'); expect(lines).toHaveLength(13); expect(lines[2]).toBe('t=10 呼叫，失敗，斷路器：打開'); expect(lines.slice(3, 6).every(l => l.endsWith('斷路器打開，不呼叫'))).toBe(true); expect(lines[6]).toBe('t=30 呼叫，失敗，斷路器：打開'); expect(lines[10]).toBe('t=50 呼叫，成功，斷路器：關閉'); expect(lines[12]).toBe('呼叫 6 次，略過 6 次');
  expect(lines.filter(l => l.includes('不呼叫'))).toHaveLength(6); says('第 10 秒是連續第 3 次失敗，斷路器打開'); says('離打開已經 20 秒，轉成半開'); says('呼叫 6 次，略過 6 次'); expect(example('ag22-e-breaker').code.Python).toContain('RECOVERS_AT = 42');
});
it('every program runs, prints what the lesson says, and the same whatever the hash seed', () => {
  for (const e of AG22.examples) for (const seed of ['0', '1', 'random']) expect(python(e.code.Python!, '', seed), `${e.id} ${seed}`).toBe(e.output);
  for (const x of AG22.exercises) { const code = x.solution.Python!; for (const t of [...x.samples, ...x.tests]) expect(python(code, t.input), `${x.id}: ${t.note}`).toBe(t.output); expect(x.tests.map(t => t.kind)).toEqual(expect.arrayContaining(['normal', 'edge', 'error'])); }
  const code = [...AG22.examples.map(e => e.code.Python!), ...AG22.exercises.map(e => e.solution.Python!)].join('\n'); expect(new Set([...code.matchAll(/^(?:import|from) (\w+)/gm)].map(m => m[1]))).toEqual(new Set(['sys'])); expect(code).not.toMatch(/import (requests|urllib|http|socket|random|time|asyncio)|eval\(|open\(|sleep/);
});
it('the first exercise agrees with the engine, for every reply, every number of tries and both modes', () => {
  const code = AG22.exercises[0].solution.Python!, tool = { ...down.tools.find(t => t.id === 'sms')!, id: 'pay', keyed: true }, grid = ['ok', 'busy', 'lost', 'bad'];
  const cases: string[][] = [['ok'], ['busy', 'ok'], ['lost', 'ok'], ['busy'], ['lost'], ['bad', 'ok'], ['busy', 'lost', 'ok'], ['lost', 'lost', 'busy', 'ok'], ['busy', 'bad']]; for (const c of cases) c.forEach(r => expect(grid).toContain(r));
  for (const replies of cases) for (const retries of [0, 2, 3]) for (const mode of ['temporary', 'all'] as const) for (const key of [false, true]) {
    const at = (n: number) => replies[Math.min(n, replies.length) - 1], faults: Fault[] = Array.from({ length: retries + 1 }, (_, i) => i + 1).flatMap((n): Fault[] => at(n) === 'busy' ? [{ tool: 'pay', call: n, when: 'before' as const, kind: 'temporary' as const }] : at(n) === 'lost' ? [{ tool: 'pay', call: n, when: 'after' as const, kind: 'temporary' as const }] : at(n) === 'bad' ? [{ tool: 'pay', call: n, when: 'before' as const, kind: 'permanent' as const }] : []);
    const x = { ...down, tools: [tool], cases: [{ id: 'one', label: 'l', text: 't', tool: 'pay', items: ['x'], faults, degraded: 'd' }], settings: { ...down.settings, retries, retry: mode, key } }, r = faultsRun(x, 'one'), got = python(code, `${key ? 'key' : 'nokey'}\n${retries} ${mode}\n${replies.join(' ')}\n`).trimEnd().split('\n');
    expect(got, `${replies} ${retries} ${mode} ${key}`).toEqual([`calls ${r.calls.length}`, `done ${r.world}`, `result ${r.items[0].end === 'ok' ? 'ok' : 'failed'}`, ...r.lost ? ['lost'] : []]);
  }
});
it('the second exercise agrees with the engine', () => {
  const code = AG22.exercises[1].solution.Python!;
  for (const [threshold, items] of [[2, 3], [3, 5], [1, 4], [4, 3]] as const) {
    const x = { ...down, cases: [{ ...down.cases[0], items: Array.from({ length: items }, (_, i) => `i${i}`) }] }, r = faultsRun(x, 'down', { retries: 0, breaker: threshold }), got = python(code, `${threshold}\n${items}\n${Array(items).fill('fail').join(' ')}\n`).trimEnd().split('\n');
    expect(got.slice(0, -1).map(l => l.split(' ')[1]), `${threshold} ${items}`).toEqual(r.items.map(i => i.calls === 0 ? 'skip' : 'fail')); expect(got.at(-1)).toBe(`sent ${r.calls.length} skipped ${r.items.filter(i => i.calls === 0).length}`);
  }
});
it('the exercises: the reference passes, each typical mistake fails, and the numbers of their explanations', () => {
  const [p1, p2, p3, p4] = AG22.agents!.exercises as AgentExercise[]; for (const e of AG22.agents!.exercises) { expect(checkAgentAnswer(e, referenceAnswer(e)).ok).toBe(true); expect(e.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok).toBe(false); }
  expect(p4.kind).toBe('classify'); expect(p1.explanation).toContain('共 6 次'); expect(p1.explanation).toContain('共 8 秒'); expect(p1.explanation).toContain('是 6 秒'); expect(p1.explanation).toContain('共 5 次'); expect(p2.explanation).toContain('共 9 次'); expect(p3.explanation).toContain('共 18 次'); expect(p3.explanation).toContain('是 39.9 秒'); expect(p3.explanation).toContain('共 6 次');
  expect(p3.explanation).toContain('共 120 次'); expect(p3.explanation).toContain('最多 11 次'); expect(down.crowd * 3).toBe(120); expect(run(down, 'down', { retries: 5 }).calls.reduce((n, c) => n + c.ms, 0)).toBe(5400); expect(run(down, 'down', { retries: 5 }).calls.reduce((n, c) => n + (c.wait?.ms ?? 0), 0)).toBe(34500);
});
it('the quiz: eight questions, the right one is not always the longest or in the same place', () => {
  expect(AG22.quiz).toHaveLength(8); const at = AG22.quiz.map(q => q.answer); expect(new Set(at).size).toBe(4); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length).toBeLessThanOrEqual(3);
  const longest = AG22.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(3); for (const q of AG22.quiz) expect(new Set(q.options).size).toBe(4);
  expect(python(`${AG22.quiz[2].code!.text}`)).toBe('4.0\n'); expect(AG22.quiz[2].options[AG22.quiz[2].answer]).toBe('4 秒');
});
it('says what the sources say, with the date, and no more; and what the other lessons teach', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(5); expect(JSON.stringify(AG22)).not.toMatch(/最新的模型|保證安全|完全隔離|絕對安全/); expect(JSON.stringify([AG22.motivation, AG22.sections, AG22.quiz.map(q => [q.prompt, q.options, q.explanation]), AG22.agents])).not.toContain('**'); expect(prose).not.toMatch(/頁面.{0,6}(真的)?呼叫了模型(?!，)/);
  says('2019-12-05 發表'); says('2014-03-06 發表'); says('最長 255 個字元'); says('至少 24 小時以後才會被移除'); says('連 500 也一樣'); says('GET 和 DELETE 本來就是冪等的'); says('重試會替已經吃力的服務增加負擔'); says('好幾層各自重試，次數會一層一層乘上去'); says('放一個試探的呼叫過去，成功就關閉，失敗就重新計時'); says('更難測試，也可能讓恢復變慢');
  const head = readFileSync(join(__dirname, '../src/content/curriculum/content/AG22.ts'), 'utf8'); for (const url of ['builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE', 'docs.stripe.com/api/idempotent_requests', 'martinfowler.com/bliki/CircuitBreaker.html']) expect(head).toContain(url); expect(head).toContain('2026-12-21');
  const text = (c: typeof AG03) => JSON.stringify([c.sections, c.quiz]); expect(text(LLM09)).toContain('不知道伺服器做了沒有'); expect(text(LLM09)).toContain('Retry-After'); expect(text(LLM09)).toContain('SDK 試 3 次、你的程式也試 3 次'); expect(text(AG03)).toContain('AG22 會再談'); expect(text(AG03)).toContain('is_error');
  expect(text(AG14)).toContain('同一件事，同一把鍵'); expect(text(AG14)).toContain('冪等鍵'); expect(JSON.stringify(CN09)).toContain('等了 1 秒'); expect(JSON.stringify(CN09)).toContain('重送同一個 SYN'); expect(text(DB14)).toContain('ROLLBACK');
});
