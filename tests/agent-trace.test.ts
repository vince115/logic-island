import { describe, expect, it } from 'vitest';
import { diffOf, earliestWrong, maskOf, regressionRun, rowsOf, showsError, slowestOf, criticalOf, totalsOf, traceProblems, traceValue, type TraceCase, type TraceExplorer } from '@/lib/agent/trace';
import { TRACE } from './support/trace-fixture';

/* AE1 `trace` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG24). Every number is worked out by hand from the spans of tests/support/trace-fixture.ts. */
const [A, B] = TRACE.cases;
describe('reading a trace', () => {
  it('lists the spans in time order, with their depth, the time of their own and the place on the time line', () => {
    const rows = rowsOf(A.failed);
    expect(rows.map(r => [r.span.id, r.depth, r.self])).toEqual([['t0', 0, 2000], ['t1', 1, 2000], ['t2', 1, 3000], ['t3', 2, 1000], ['t4', 1, 2000]]);
    expect(rows.map(r => [r.span.start / 100, r.span.ms / 100])).toEqual([[0, 100], [10, 20], [30, 40], [35, 10], [70, 20]]); expect(rows.map(r => r.at)).toEqual([0, 0.1, 0.3, 0.35, 0.7]); expect(rows.map(r => r.width)).toEqual([1, 0.2, 0.4, 0.1, 0.2]);
  });
  it('adds up the time and the tokens by kind: the time of a span without that of the spans inside it, so that the kinds add up to the whole', () => {
    const t = totalsOf(A.failed); expect(t).toMatchObject({ ms: 10000, tokens: 1000, spans: 5, depth: 2 }); expect(t.by).toEqual({ task: { n: 1, ms: 2000, tokens: 0 }, model: { n: 2, ms: 4000, tokens: 1000 }, tool: { n: 2, ms: 4000, tokens: 0 } });
    expect(t.by.task.ms + t.by.model.ms + t.by.tool.ms).toBe(t.ms); const b = totalsOf(B.failed); expect(b).toMatchObject({ ms: 6000, tokens: 650, spans: 4, depth: 1 }); expect(b.by.model).toEqual({ n: 2, ms: 3500, tokens: 650 });
  });
  it('finds the slowest span, and the fewest spans that take half of the time', () => {
    expect(slowestOf(rowsOf(A.failed)).span.id).toBe('t2'); expect(slowestOf(rowsOf(B.failed)).span.id).toBe('m1'); expect(slowestOf(rowsOf(A.fixed)).span.id).toBe('t0');
    const c = criticalOf(rowsOf(A.failed), 10000); expect(c.rows.map(r => r.span.id)).toEqual(['t2', 't0']); expect(c.ms).toBe(5000); const d = criticalOf(rowsOf(B.failed), 6000); expect(d.rows.map(r => r.span.id)).toEqual(['m1', 'tl']); expect(d.ms).toBe(3500);
  });
  it('the earliest wrong span is the one that is wrong and done first, which is not where the error shows', () => {
    expect(earliestWrong(A.failed)!.id).toBe('t1'); expect(showsError(A.failed)!.id).toBe('t2'); expect(A.failed.filter(s => !s.fine)).toHaveLength(3); expect(earliestWrong(A.fixed)).toBeUndefined(); expect(showsError(A.fixed)).toBeUndefined();
    expect(earliestWrong(B.failed)!.id).toBe('m1'); expect(showsError(B.failed)).toBeUndefined();
  });
  it('a wrong span wins over the span it contains only when it is done first', () => {
    const spans = [{ ...A.failed[0] }, { ...A.failed[1], fine: true }, A.failed[2], { ...A.failed[3], fine: false }, { ...A.failed[4], fine: true }]; expect(earliestWrong(spans)!.id).toBe('t3');
    const nested = [{ ...A.failed[0], fine: true }, { ...A.failed[2], fine: false, status: 'ok' as const }, { ...A.failed[3], fine: false }]; expect(earliestWrong(nested)!.id).toBe('t3');
  });
});
describe('comparing a failed trace with the one after the fix', () => {
  it('lines the spans up by id and says which are the same, changed, or only in one', () => {
    const d = diffOf(A); expect(d.rows.map(r => [r.id, r.state])).toEqual([['t0', 'changed'], ['t1', 'changed'], ['t2', 'changed'], ['t3', 'failed-only'], ['t4', 'changed']]); expect(d.first!.id).toBe('t1');
    expect([d.changed, d.same, d.failedOnly, d.fixedOnly, d.ms, d.tokens]).toEqual([4, 0, 1, 0, 2000, 100]); expect(diffOf(B).first!.id).toBe('m1'); expect(diffOf(B).ms).toBe(200); expect(diffOf(B).tokens).toBe(0);
  });
  it('the first change is the earliest wrong span, for every case', () => { for (const c of TRACE.cases) expect(diffOf(c).first!.id, c.id).toBe(earliestWrong(c.failed)!.id); });
  it('a span that is not changed is the same, and one only after the fix is only there', () => {
    const c: TraceCase = { ...A, fixed: [...A.failed.slice(0, 2), { ...A.failed[2] }, A.failed[3], { ...A.failed[4], id: 'n9', output: 'new' }] }, d = diffOf(c); expect(d.rows.map(r => r.state)).toEqual(['same', 'same', 'same', 'same', 'failed-only', 'fixed-only']); expect(d.fixedOnly).toBe(1);
  });
});
describe('the old cases, run again after a fix', () => {
  it('counts what the fix mended, what it broke, what stayed, and what is still wrong', () => {
    const g1 = regressionRun(TRACE, 'g1', 'all'), g2 = regressionRun(TRACE, 'g2', 'all'), g3 = regressionRun(TRACE, 'g3', 'all');
    expect([g1.fixed, g1.broken, g1.kept, g1.still, g1.passed, g1.total]).toEqual([['r3'], [], ['r1', 'r2', 'r4'], [], 4, 4]); expect([g2.fixed, g2.broken, g2.kept, g2.still, g2.passed]).toEqual([['r3'], ['r2'], ['r1', 'r4'], [], 3]); expect([g3.fixed, g3.broken, g3.still, g3.passed]).toEqual([[], [], ['r3'], 3]);
    expect([g1.verdict, g2.verdict, g3.verdict]).toEqual(['safe', 'broken', 'notfixed']); expect(g1.before).toBe(3);
  });
  it('when only the new case is run again, a broken case is not seen', () => {
    const g2 = regressionRun(TRACE, 'g2', 'one'); expect(g2.seen).toEqual(['r3']); expect(g2.brokenSeen).toEqual([]); expect(g2.verdict).toBe('unknown'); expect(g2.broken).toEqual(['r2']); expect(regressionRun(TRACE, 'g2', 'all').brokenSeen).toEqual(['r2']);
    expect(regressionRun(TRACE, 'g1', 'one').verdict).toBe('unknown'); expect(regressionRun(TRACE, 'g3', 'one').verdict).toBe('notfixed'); expect(() => regressionRun(TRACE, 'zz', 'all')).toThrow('no fix zz');
  });
});
describe('personal data', () => {
  it('hides a card number and cuts a long text', () => { expect(maskOf('ask L-20418')).toBe('ask L-xxxxx'); expect(maskOf('ask L-20418 about the long long trace text')).toBe('ask L-xxxxx about the lo…'); expect(maskOf('short')).toBe('short'); });
});
describe('questions of an exercise', () => {
  const q = (of: string, more: object = {}) => traceValue({ of, explorer: 't', case: 'a', ...more } as never, [TRACE]);
  it('answers from the spans', () => {
    expect([q('trace-spans'), q('trace-ms'), q('trace-tokens'), q('trace-depth')]).toEqual([5, 10000, 1000, 2]); expect([q('trace-kind-ms', { kind: 'tool' }), q('trace-kind-tokens', { kind: 'model' }), q('trace-kind-count', { kind: 'model' })]).toEqual([4000, 1000, 2]);
    expect([q('trace-slowest'), q('trace-slowest-ms'), q('trace-critical'), q('trace-critical-ms')]).toEqual(['查零件', 3000, 2, 5000]); expect([q('trace-cause'), q('trace-cause-at'), q('trace-cause-type'), q('trace-error-at'), q('trace-wrong')]).toEqual(['決定', 2, '選錯工具', '查零件', 3]);
    expect([q('trace-span-ms', { span: 't3' }), q('trace-span-start', { span: 't3' }), q('trace-ms', { side: 'fixed' }), q('trace-error-at', { side: 'fixed' }), q('trace-private'), q('trace-private', { case: 'b' })]).toEqual([1000, 3500, 8000, '沒有', 1, 2]);
    expect([q('trace-diff-first'), q('trace-diff-changed'), q('trace-diff-saved'), q('trace-diff-tokens')]).toEqual(['決定', 4, 2000, 100]);
    expect([q('trace-fixed', { fix: 'g2' }), q('trace-broken', { fix: 'g2' }), q('trace-kept', { fix: 'g2' }), q('trace-still', { fix: 'g3' }), q('trace-passed', { fix: 'g2' }), q('trace-verdict', { fix: 'g2' }), q('trace-verdict', { fix: 'g2', scope: 'one' })]).toEqual([1, 1, 2, 1, 3, '目標案例過了，但有舊案例壞了', '目標案例過了，還不知道有沒有壞掉別的']);
    expect(q('trace-cases', { fix: 'g1', case: 'r2' })).toBe('原來過，修正後還是過');
  });
  it('refuses a question that is not one', () => { expect(() => q('trace-ms', { case: 'zz' })).toThrow('no case zz'); expect(() => q('trace-span-ms', { span: 'zz' })).toThrow('no span zz'); expect(() => traceValue({ of: 'trace-ms', explorer: 'x', case: 'a' }, [TRACE])).toThrow('no trace x'); expect(() => q('trace-fixed', { fix: 'zz' })).toThrow('no fix zz'); });
});
describe('data that does not hold together', () => {
  const bad = (more: Partial<TraceExplorer>) => traceProblems({ ...TRACE, ...more }).join('; '), withCase = (i: number, more: Partial<TraceCase>) => TRACE.cases.map((c, k) => k === i ? { ...c, ...more } : c);
  it('accepts the fixture', () => expect(traceProblems(TRACE)).toEqual([]));
  it('refuses spans that are not a tree in time', () => {
    const f = A.failed; expect(bad({ cases: withCase(0, { failed: [f[0], f[0], ...f.slice(1)] }) })).toContain('two spans have the same id'); expect(bad({ cases: withCase(0, { failed: [...f.slice(0, 3), { ...f[3], parent: 'zz' }, f[4]] }) })).toContain('a span whose parent is not there');
    expect(bad({ cases: withCase(0, { failed: [f[0], { ...f[1], start: 9500 }, ...f.slice(2)] }) })).toContain('inside its parent'); expect(bad({ cases: withCase(0, { failed: [f[0], f[1], { ...f[2], start: 2500 }, f[3], f[4]] }) })).toContain('do not overlap');
    expect(bad({ cases: withCase(0, { failed: [f[0], { ...f[1], parent: undefined }, ...f.slice(2)] }) })).toContain('exactly one task'); expect(bad({ cases: withCase(0, { failed: [f[0], { ...f[1], ms: 0 }, ...f.slice(2)] }) })).toContain('whole number');
    expect(bad({ cases: withCase(0, { failed: [{ ...f[0], kind: 'model' }, ...f.slice(1)] }) })).toContain('exactly one task');
  });
  it('refuses a failure that is not found where it is said, or a fix that is not one', () => {
    expect(bad({ cases: withCase(0, { fixed: A.fixed.map(s => ({ ...s, fine: s.id !== 't4' })) }) })).toContain('after the fix every span is right'); expect(bad({ cases: withCase(0, { failed: A.failed.map(s => ({ ...s, fine: true })) }) })).toContain('a failed trace has a wrong span');
    expect(bad({ cases: withCase(0, { fixed: [...A.failed.slice(0, 1).map(s => ({ ...s, fine: true })), ...A.failed.slice(1).map(s => ({ ...s, fine: true, status: 'ok' as const }))] }) })).toContain('the first change is not the earliest wrong span');
    expect(bad({ cases: withCase(0, { fix: ' ' }) })).toContain('a text is empty'); expect(bad({ cases: [A, A] })).toContain('same id'); expect(bad({ cases: withCase(0, { cause: 'zz' as never }) })).toContain('failure type');
  });
  it('refuses a start that is not offered and an old case that does not work', () => {
    expect(bad({ settings: { ...TRACE.settings, case: 'zz' } })).toContain('start setting'); expect(bad({ settings: { ...TRACE.settings, fix: 'zz' } })).toContain('start setting'); expect(bad({ switches: ['case', 'case'] })).toContain('offered twice');
    expect(bad({ target: 'r1' })).toContain('target is an old case that fails'); expect(bad({ fixes: TRACE.fixes.map(f => ({ ...f, after: { ...f.after, r9: true } })) })).toContain('the cases of the set');
    expect(bad({ fixes: TRACE.fixes.filter(f => f.id !== 'g2') })).toContain('one fix breaks an old case'); expect(bad({ fixes: TRACE.fixes.filter(f => f.id !== 'g1'), settings: { ...TRACE.settings, fix: 'g2' } })).toContain('one fix that mends the target and breaks nothing');
    expect(bad({ evalSet: TRACE.evalSet.map(e => ({ ...e, base: true })) })).toContain('target is an old case that fails');
  });
});
