import { expect, it } from 'vitest';
import { LLM09 } from '@/content/curriculum/content/LLM09';
import { callResult, retryRun, type CallExplorer, type RetryExplorer } from '@/lib/llm/call';

/* LLM09's prose against the engine: every number it says is worked out here. The programs' outputs are checked by running them (python-runner). */
const text = JSON.stringify(LLM09.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM09.llm!.calls!.find(c => c.view === 'call') as CallExplorer, r = LLM09.llm!.calls!.find(c => c.view === 'retry') as RetryExplorer;
const run = (id: string) => retryRun(r.servers.find(s => s.id === id)!.replies, r.policy, r.seed);
it('the limit, the usage and the cost', () => {
  const short = callResult(x, 'small', 12), middle = callResult(x, 'small', 20), whole = callResult(x, 'small', 40);
  expect(short.text.endsWith('最後入')).toBe(true); says('上限設 12，回答停在「最後入」'); expect(middle).toMatchObject({ stop: 'limit' }); expect(middle.text.endsWith('。')).toBe(true); expect(whole).toMatchObject({ stop: 'end', text: x.answer });
  says(`讀 ${whole.input} 個、寫 ${whole.output} 個`); says(`輸出只有 ${whole.output} 個 token，卻占了小型模型費用的 ${Math.round(whole.output * x.models[0].output / 1e6 / whole.cost * 100)}%`);
  for (const m of x.models) { const { cost } = callResult(x, m.id, 40); says(`(${whole.input} × ${m.input} + ${whole.output} × ${m.output}) ÷ 1,000,000","${Number(cost.toPrecision(3))} 元","${Number((cost * 1e4).toPrecision(3))} 元`); }
});
it('the waits of the desk', () => {
  const busy = run('busy'), down = run('down'); expect(busy.attempts.map(a => a.wait?.ms)).toEqual([3000, 2000, undefined]); expect(busy.attempts[0].wait!.by).toBe('server'); says(`一共花 ${busy.total / 1000} 秒，其中 ${busy.waited / 1000} 秒在等待`);
  expect(down.result).toBe('gave-up'); says(`試滿 ${down.attempts.length} 次就放棄，並留下最後一個錯誤 ${down.attempts.at(-1)!.status}`); expect(run('key')).toMatchObject({ result: 'refused', waited: 0 });
});
it('says what the coordinator asked: double billing, whose document counts, and where a key must not be', () => {
  says('可能重複計費'); says('官方文件為準'); says('查閱日期是 2026-12-16'); says('金鑰只放在伺服器端'); says('也不放進 Git'); says('日誌不要寫下完整的標頭'); says('模型和價格都是示意的');
});
it('every key in the programs is a plain fake, and every address is example.com', () => {
  const code = [...LLM09.examples.map(e => e.code.Python!), ...LLM09.exercises.map(e => e.solution.Python!)].join('\n');
  for (const [, url] of code.matchAll(/https?:\/\/([^/'"\s]+)/g)) expect(url).toBe('api.example.com'); expect(code).not.toMatch(/\bsk-|import (requests|urllib|http|socket)|time\.sleep\((?!wait\))/); expect(code.match(/fake-key[\w-]*/g)!.length).toBeGreaterThan(0);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM09.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), money = (v: number) => `${Number((v * 10000).toFixed(6))}`;
  const cut = callResult(x, 'large', 20), all = callResult(x, 'large', 40), small = callResult(x, 'small', 40), large = x.models.find(m => m.id === 'large')!;
  expect(wrong('llm09-p-cost')).toEqual([
    { output: `${cut.output}`, stop: 'end', cost: money(all.cost) },
    { output: `${cut.output}`, stop: cut.stop, cost: money(small.cost) },
    { output: `${cut.output}`, stop: cut.stop, cost: money((all.input + all.output) * large.output / 1e6) }]);
  const server = (id: string) => r.servers.find(s => s.id === id)!.replies, waited = (replies: ReturnType<typeof server>, attempts = r.policy.attempts) => `${retryRun(replies, { ...r.policy, attempts }, r.seed).waited / 1000}`;
  const busy = `${run('busy').waited / 1000}`, down = `${run('down').waited / 1000}`, key = `${run('key').attempts.length}`;
  expect(wrong('llm09-p-wait')).toEqual([
    // Retry-After left out; one more wait; a refused key tried as often as a broken server.
    { busy: waited(server('busy').map(({ status, took }) => ({ status, took }))), down, key },
    { busy, down: waited(server('down'), r.policy.attempts + 1), key },
    { busy, down, key: `${run('down').attempts.length}` }]);
});
