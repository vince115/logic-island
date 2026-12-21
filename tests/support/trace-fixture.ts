import type { Span, TraceExplorer } from '@/lib/agent/trace';

/* AE1 `trace` (AG24): a small repair shop with two failed runs, each with the run after a fix, and four old cases to run again. Every number is made up for the tests. */
const s = (id: string, parent: string | undefined, kind: Span['kind'], name: string, start: number, ms: number, tokens: number, input: string, output: string, fine = true, status: Span['status'] = 'ok'): Span => ({ id, ...parent ? { parent } : {}, kind, name, start, ms, tokens, input, output, fine, status });
export const TRACE: TraceExplorer = {
  view: 'trace', id: 't', title: 't', description: 'd', request: '修理店的 Agent', parts: ['sum', 'cause', 'diff', 'regression'], target: 'r3',
  cases: [
    { id: 'a', label: '選錯工具', ask: 'q', cause: 'tool', fix: '改一句工具說明', failed: [
      s('t0', undefined, 'task', '收件', 0, 10000, 0, 'ask L-20418', 'bad', false), s('t1', 't0', 'model', '決定', 1000, 2000, 400, 'x', 'wrong', false), s('t2', 't0', 'tool', '查零件', 3000, 4000, 0, 'x', 'error', true, 'error'),
      s('t3', 't2', 'tool', '查庫存', 3500, 1000, 0, 'x', 'ok'), s('t4', 't0', 'model', '回覆', 7000, 2000, 600, 'error', 'bad', false)], fixed: [
      s('t0', undefined, 'task', '收件', 0, 8000, 0, 'ask L-20418', 'good'), s('t1', 't0', 'model', '決定', 1000, 2000, 400, 'x', 'right'), s('t2', 't0', 'tool', '查零件', 3000, 2000, 0, 'x', 'ok'), s('t4', 't0', 'model', '回覆', 5000, 2000, 500, 'ok', 'done')] },
    { id: 'b', label: '參數錯誤', ask: 'q', cause: 'args', fix: '加一個檢查', failed: [
      s('t0', undefined, 'task', '收件', 0, 6000, 0, 'ask L-20418', 'none', false), s('m1', 't0', 'model', '決定', 500, 2000, 300, 'ask L-20418', 'bad args', false), s('tl', 't0', 'tool', '查零件', 2500, 1500, 0, 'bad args', '0'),
      s('m2', 't0', 'model', '回覆', 4000, 1500, 350, '0', 'none', false)], fixed: [
      s('t0', undefined, 'task', '收件', 0, 5800, 0, 'ask L-20418', 'found'), s('m1', 't0', 'model', '決定', 500, 2000, 300, 'ask L-20418', 'good args'), s('tl', 't0', 'tool', '查零件', 2500, 1500, 0, 'good args', '1'),
      s('m2', 't0', 'model', '回覆', 4000, 1300, 350, '1', 'found')] },
  ],
  evalSet: [{ id: 'r1', label: '一', base: true }, { id: 'r2', label: '二', base: true }, { id: 'r3', label: '三', base: false }, { id: 'r4', label: '四', base: true }],
  fixes: [
    { id: 'g1', label: '寫清楚', where: 'tool', after: { r1: true, r2: true, r3: true, r4: true } }, { id: 'g2', label: '加一句', where: 'prompt', after: { r1: true, r2: false, r3: true, r4: true } },
    { id: 'g3', label: '換一個', where: 'flow', after: { r1: true, r2: true, r3: false, r4: true } }],
  settings: { case: 'a', side: 'failed', filter: 'all', show: 'full', mark: '', fix: 'g1', scope: 'one' },
  switches: ['case', 'side', 'filter', 'show', 'mark', 'fix', 'scope'],
};
