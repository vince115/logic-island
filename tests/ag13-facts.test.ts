import { expect, it } from 'vitest';
import { AG13 } from '@/content/curriculum/content/AG13';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { callsRun, type Settings } from '@/lib/agent/calls';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG13's prose against the engine and its own programs (tests/python-capability.test.ts runs those). Not registered yet: AG12, which comes before it, is not published. */
const prose = textOf(AG13), says = (part: string) => expect(prose).toContain(part), [replies] = AG13.agents!.calls!;
const run = (id: string, set: Partial<Settings> = {}) => callsRun(replies, id, set), first = (id: string, set: Partial<Settings> = {}) => run(id, set).rounds[0].answers[0], booked = (id: string, set: Partial<Settings> = {}) => Object.values(run(id, set).world['預約']);
const example = (id: string) => AG13.examples.find(e => e.id === id)!, lines = (id: string) => example(id).output.trimEnd().split('\n');
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG13', 'tool-call-trace', true); expect(validateContent(meta, AG13, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG13)).toEqual([]);
});
it('what the server answers decides what the model does next', () => {
  expect(first('closed')).toMatchObject({ status: 'failed', error: expect.stringContaining('可以借的是 201 和 305') }); expect(booked('closed')).toEqual([{ 教室: '305', 人數: 30 }]); says('最後借到 305');
  expect(run('closed', { tell: false })).toMatchObject({ models: 1, end: 'broke', done: false }); says('對話在第一步就斷掉');
  expect(first('many')).toMatchObject({ status: 'refused', error: expect.stringContaining('不能大於 60') }); expect(booked('many')).toEqual([]); expect(booked('many', { check: false })).toEqual([{ 教室: '305', 人數: 80 }]); says(`可是 305 只有 ${replies.world['教室']['305']['座位']} 個座位`);
  expect(booked('word', { check: false })).toEqual([{ 教室: '201', 人數: '二十' }]); expect(AG13.agents!.exercises[0].explanation).toContain('預約表會存進文字「二十」'); expect(replies.cases.every(c => run(c.id).done)).toBe(true);
  for (const [id, seats] of [['201', 24], ['305', 40]] as const) expect(replies.world['教室'][id]).toMatchObject({ 座位: seats, 狀態: '可以借' }); expect(replies.world['教室']['102']).toMatchObject({ 座位: 60, 狀態: '整修中' });
});
it('every kind of error, as the program answers it and the table says it', () => {
  const out = lines('ag13-e-errors'), code = example('ag13-e-errors').code.Python!; expect(out).toHaveLength(8); expect(example('ag13-e-errors').description).toContain('八個請求，只有第一個成功'); expect(out.filter(l => l.includes('成功'))).toEqual([out[0]]);
  expect(out.slice(1, 4).every(l => / isError /.test(l))).toBe(true); expect(out.slice(4).map(l => /error (-\d+)/.exec(l)![1])).toEqual(['-32602', '-32601', '-32022', '-32700']); expect(out[7].startsWith('- ')).toBe(true);
  const rows = tableAt(AG13, 'ag13-errors', 0).map(r => r.join('｜')); for (const [what, n] of [['不是 JSON', '-32700'], ['沒有這個方法', '-32601'], ['沒有這個工具，或', '-32602'], ['不支援這個協定版本', '-32022']]) expect(rows.find(r => r.startsWith(what))).toContain(n); for (const what of ['輸入不合規定', '做到一半失敗']) expect(rows.find(r => r.startsWith(what))).toContain('`isError`');
  // What went wrong inside is written to the log, and nothing of it is in an answer.
  expect(code).toContain('file=sys.stderr'); expect(out.join()).not.toContain('rooms_db'); expect(out[3]).toContain('暫時不能用');
});
it('the first server answers three methods, with the fields that the specification asks for', () => {
  const out = lines('ag13-e-server'); expect(example('ag13-e-server').description).toContain('三種方法'); expect(out).toHaveLength(4); for (const l of out.slice(0, 3)) expect(l).toContain('resultType'); for (const l of out.slice(0, 2)) for (const f of ['ttlMs', 'cacheScope']) expect(l).toContain(f); expect(out[3]).toBe('可以借：305');
  for (const part of ["'id' in request", 'flush=True', 'protocolVersion', 'clientCapabilities']) expect(example('ag13-e-server').code.Python).toContain(part); says('沒有 `id` 的是通知，不可以回答');
});
it('a resource is read inside its folder only, and a test finds the two faulty servers', () => {
  const read = example('ag13-e-resource').output.split('[read_checked]'); expect(read[0]).toContain('../password.txt → 示意的密碼'); expect(read[1]).toContain('用完教室要關燈'); expect(read[1]).not.toContain('示意的密碼'); expect(read[1]).toContain('-32602'); says('找不到資源要回 `error`，代碼 -32602');
  const [log, good, limit] = lines('ag13-e-test'); says('用五種輸入測三個版本'); expect(log).toContain('標準輸出第 1 行不是 JSON'); expect(good).toContain('5 種輸入都通過'); expect(good).toContain('（0）'); expect(limit).toContain('[61]'); says('只有輸入 61 時才看得出來');
});
it('the gate: the same order in the table, the statement and the solution', () => {
  const rows = tableAt(AG13, 'ag13-auth', 1); expect(rows.map(r => /\d{3}|執行工具/.exec(r[1])![0])).toEqual(['401', '403', '執行工具']); const code = AG13.exercises[1].solution.Python!, at = ['no token', 'wrong audience', 'expired', '403'].map(w => code.indexOf(w)); expect(at.every(i => i > 0)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at);
  const told = ['no token', 'wrong audience', 'expired', '`403`'].map(w => AG13.exercises[1].outputFormat.indexOf(w)); expect([...told].sort((a, b) => a - b)).toEqual(told); const gates = AG13.agents!.exercises[2]; expect(gates.kind === 'classify' && gates.items.map(i => i.answer)).toEqual([0, 1, 0, 2, 0]);
});
it('says what the sources say, with the date, and no more', () => {
  expect(prose.match(/查閱日期 2026-12-17/g)).toHaveLength(2); says('MCP 的授權是選用的'); says('`@mcp.tool()`'); const all = JSON.stringify(AG13); expect(JSON.stringify([AG13.motivation, AG13.sections, AG13.quiz, AG13.agents])).not.toContain('**'); expect(all).not.toMatch(/最新的模型|保證安全|完全隔離|絕對安全/);
  const code = [...AG13.examples.map(e => e.code.Python!), ...AG13.exercises.map(e => e.solution.Python!)].join('\n'); expect(code).not.toMatch(/import (requests|urllib|http|socket|random|time|mcp)|eval\(/);
});
