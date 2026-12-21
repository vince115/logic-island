import { expect, it, vi } from 'vitest';
import { runCase, TOOL_STEPS, toolProblems, type ToolExplorer } from '@/lib/llm/tool';
import { TOOL as x } from './support/structured-fixture';

/* ENG-LLM-G: the model asks, the program decides. */
it('finds a row, or says that there is none', () => {
  expect(runCase(x, 'ok')).toEqual({ input: { code: 'A1' }, ran: true, result: { id: 'r1', ok: true, content: { found: true, title: 'Cats', left: 2 } } });
  for (const id of ['none', 'proto']) expect(runCase(x, id)).toMatchObject({ ran: true, result: { ok: true, content: { found: false } } }); expect(() => runCase(x, 'z')).toThrow('no case z');
});
it('a refused request never gets to the tool, and its error goes back under the same id', () => {
  const tool = vi.fn(() => ({ found: true })), why = (id: string) => { const r = runCase(x, id, tool); expect(r).not.toHaveProperty('input'); expect(r).toMatchObject({ ran: false, result: { id: x.cases.find(c => c.id === id)!.request.id, ok: false } }); return r.refused; };
  expect(why('far')).toMatchObject({ why: 'schema', faults: [{ path: 'days', keyword: 'maximum' }] }); expect(why('kind')).toMatchObject({ faults: [{ path: 'code', keyword: 'type' }, { path: 'sort', keyword: 'additionalProperties' }] }); expect(why('cut')).toEqual({ why: 'not-json' }); expect(why('other')).toEqual({ why: 'unknown-tool' });
  expect(tool).not.toHaveBeenCalled(); runCase(x, 'ok', tool); expect(tool).toHaveBeenCalledExactlyOnceWith({ code: 'A1' }); expect(runCase(x, 'far').result.content).toEqual({ error: 'days：不能大於 14' });
});
it('six steps, and only two of them are the model\'s', () => { expect(TOOL_STEPS.map(s => s.who)).toEqual(['user', 'model', 'program', 'program', 'program', 'model']); });
it('refuses a tool that takes anything, and an answer nobody gave the model', () => {
  const bad = (over: Partial<ToolExplorer>) => toolProblems({ ...x, ...over }).join('; '), p = x.tool.parameters, tool = (parameters: object) => ({ tool: { ...x.tool, parameters: { ...p, ...parameters } } }); expect(toolProblems(x)).toEqual([]);
  expect(bad({ cases: [{ ...x.cases[0], answer: '3 left' }, x.cases[2]] })).toContain('says 3, which nobody gave'); expect(bad({ cases: x.cases.slice(0, 2) })).toContain('one that is refused'); expect(bad({ cases: [x.cases[0], x.cases[0]] })).toContain('same id'); expect(bad({ case: 'z' })).toContain('no case z');
  expect(bad(tool({ additionalProperties: true }))).toContain('it does not know'); expect(bad(tool({ required: [] }))).toContain('not a required parameter'); expect(bad(tool({ pattern: 'x' }))).toContain('not supported'); expect(bad({ rows: { A1: { found: 1 } } })).toContain('named found'); expect(bad({ tool: { ...x.tool, name: 'Find book' } })).toContain('small letters');
});
