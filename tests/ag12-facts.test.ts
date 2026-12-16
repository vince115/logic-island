import { expect, it } from 'vitest';
import { AG12 } from '@/content/curriculum/content/AG12';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG12's messages against the rules of the protocol that the lesson teaches, and its prose against the messages. Not registered yet: AG03, which it needs, is not published. */
type Message = { jsonrpc: string; id?: number; method?: string; params?: Record<string, unknown> & { _meta?: Record<string, unknown> }; result?: Record<string, unknown>; error?: { code: number; message: string } };
const [rooms, remote, old] = AG12.network!.scenes, IO = 'io.modelcontextprotocol/', prose = textOf(AG12), says = (part: string) => expect(prose).toContain(part);
const isMcp = (m: (typeof rooms.messages)[number]) => m.headers[0].protocol.includes('JSON-RPC'), read = (m: (typeof rooms.messages)[number]) => JSON.parse(m.payload!) as Message, all = (scene: typeof rooms) => scene.messages.filter(isMcp).map(m => ({ step: m, m: read(m) }));
const at = (scene: typeof rooms, id: string) => read(scene.messages.find(m => m.id === id)!);
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = { ...planned('AG12', 'network-sequence'), capabilities: ['network-protocol' as const] }; expect(validateContent(meta, AG12, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG12)).toEqual([]);
});
it('every message is one of the three kinds, on one line, and each response answers a request that went the other way', () => {
  for (const scene of [rooms, remote, old]) {
    const open = new Map<number, string>(), seen = new Set<number>();
    for (const { step, m } of all(scene)) {
      expect(step.payload).not.toContain('\n'); expect(m.jsonrpc).toBe('2.0'); const kind = step.headers[0].fields.find(f => f.name === '種類')?.value;
      if (m.method && m.id !== undefined) { expect(seen.has(m.id), `${scene.id} ${m.id} twice`).toBe(false); seen.add(m.id); open.set(m.id, step.from); expect(step.from, '只有客戶端送請求').toBe('host'); }
      else if (m.method) expect(kind).toBe('通知');
      else { expect(kind).toBe('回應'); expect(Number(!!m.result) + Number(!!m.error)).toBe(1); expect(open.get(m.id!)).toBe(step.to); open.delete(m.id!); }
    }
    expect([...open.keys()], scene.id).toEqual(scene === remote ? [7] : []);
  }
});
it('the current version: each request carries version and abilities, each result says that it is whole, and what may be kept says for how long', () => {
  for (const scene of [rooms, remote]) for (const { step, m } of all(scene)) {
    if (m.method && m.id !== undefined) { expect(m.params!._meta).toMatchObject({ [`${IO}protocolVersion`]: '2026-07-28', [`${IO}clientCapabilities`]: {} }); expect(m.method).not.toBe('initialize'); }
    if (m.result) { expect(m.result.resultType).toBe('complete'); expect('ttlMs' in m.result && 'cacheScope' in m.result, step.id).toBe('tools' in m.result || 'supportedVersions' in m.result); }
  }
  expect(at(rooms, 'discovered').result).toMatchObject({ supportedVersions: ['2026-07-28'], ttlMs: 3600000 }); expect(Object.keys(at(rooms, 'discovered').result!.capabilities as object)).toEqual(['tools', 'resources', 'prompts']);
});
it('over HTTP the headers repeat the body, but for the one request that is refused for it', () => {
  for (const s of remote.messages.filter(x => x.from === 'host')) {
    const m = read(s), header = (name: string) => s.headers[0].fields.find(f => f.name === name)?.value; expect(header('MCP-Protocol-Version')).toBe(m.params!._meta![`${IO}protocolVersion`]); expect(header('Mcp-Method')).toBe(m.method); expect(header('Accept')).toBe('application/json, text/event-stream');
    expect(header('Mcp-Name')).toBe(m.method !== 'tools/call' ? undefined : s.id === 'wrong' ? 'find_room' : m.params!.name);
  }
  expect(at(remote, 'refused').error).toEqual({ code: -32020, message: "Header mismatch: Mcp-Name header value 'find_room' does not match body value 'book_room'" }); expect(remote.messages.find(m => m.id === 'refused')!.headers[0].fields[0]).toEqual({ name: '狀態碼', value: '400' });
  const id = at(remote, 'listen').id; for (const k of ['ack', 'changed']) expect(at(remote, k).params!._meta![`${IO}subscriptionId`]).toBe(id); expect(remote.messages.findIndex(m => m.id === 'ack') + 1).toBe(6); expect(remote.messages.find(m => m.id === 'changed')!.headers[0].fields.find(f => f.name === '串流')!.value).toContain('第 6 步');
});
it('a call names a tool of the last list, with every input that it must have', () => {
  let tools: { name: string; inputSchema: { required: string[] } }[] = at(rooms, 'listed').result!.tools as never; const wishes = rooms.messages.filter(m => m.from === 'model').map(m => JSON.parse(m.payload!) as { tool: string; input: object });
  for (const scene of [rooms, remote]) for (const { m } of all(scene)) { if (m.result?.tools) tools = m.result.tools as never; if (m.method !== 'tools/call') continue; const t = tools.find(k => k.name === m.params!.name)!; expect(Object.keys(m.params!.arguments as object).sort()).toEqual([...t.inputSchema.required].sort()); }
  expect(wishes.map(w => [w.tool, w.input])).toEqual(['find', 'book'].map(id => [at(rooms, id).params!.name, at(rooms, id).params!.arguments])); expect(new Date('2026-12-19T00:00:00Z').getUTCDay()).toBe(6);
  expect(at(rooms, 'taken').result!.isError).toBe(true); expect(at(rooms, 'taken').error).toBeUndefined(); expect((at(remote, 'relisted').result!.tools as { name: string }[]).map(t => t.name)).toEqual(['find_room', 'book_room', 'cancel_booking']);
});
it('the old version: shake hands first, and say nothing of it afterwards', () => {
  expect(all(old).map(x => x.m.method ?? (x.m.error ? x.m.error.code : 'result'))).toEqual(['server/discover', -32601, 'initialize', 'result', 'notifications/initialized', 'tools/list', 'result']);
  expect(at(old, 'initialize').params!.protocolVersion).toBe('2025-11-25'); expect(at(old, 'agreed').result!.protocolVersion).toBe('2025-11-25'); expect(at(old, 'old-list').params).toBeUndefined(); expect(at(old, 'old-listed').result!.resultType).toBeUndefined();
});
it('the prose: the count of connectors, the codes and the record in the quiz', () => {
  says(`要寫 ${3 * 4} 個接頭`); says(`只要 ${3 + 4} 個`); const errors = tableAt(AG12, 'ag12-talk', 0).map(r => r[0]).join(); for (const code of ['-32602', '-32022', 'isError']) expect(errors).toContain(code);
  const shown = AG12.quiz.find(q => q.id === 'ag12-q-error')!.prompt.match(/`(\{.*\})`/)![1]; expect((JSON.parse(shown) as Message).result).toMatchObject({ resultType: 'complete', isError: true }); says('2026-07-28 版');
});
