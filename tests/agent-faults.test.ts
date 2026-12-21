import { describe, expect, it } from 'vitest';
import { faultsCrowd, faultsDataProblems, faultsProblems, faultsRun, type FaultsExplorer, type FaultsSettings } from '@/lib/agent/faults';
import { FAULTS } from './support/faults-fixture';

/* AE1 `faults` (AG22): a tool that fails before it works or after it has worked, and what retrying, keys, a spare, a breaker and a plain answer do about it. Every number is worked out by hand. */
const run = (id: string, set: Partial<FaultsSettings> = {}) => faultsRun(FAULTS, id, set);
const sum = (id: string, set?: Partial<FaultsSettings>) => { const r = run(id, set); return [r.done, r.world, r.doubled, r.ms, r.tokens]; };
const patch = (p: Partial<FaultsExplorer>): FaultsExplorer => ({ ...FAULTS, ...p }), why = (p: Partial<FaultsExplorer>) => faultsProblems(patch(p)).join('\n');

describe('a tool that is busy once', () => {
  it('is called again after the first wait, and the rest of the job goes on', () => {
    const r = run('busy'); expect(r.calls.map(c => [c.item, c.status, c.ms, c.wait?.ms])).toEqual([['a', 200, 1200, undefined], ['b', 503, 300, 500], ['b', 200, 1200, undefined], ['c', 200, 1200, undefined]]);
    expect(sum('busy')).toEqual([3, 3, 0, 1200 + 300 + 500 + 1200 + 1200, 200 + 90 + 40 + 90 + 90 + 50]); expect(r.items.map(i => i.end)).toEqual(['ok', 'ok', 'ok']);
  });
  it('without a retry the item is lost and the others go on', () => { const r = run('busy', { retries: 0 }); expect(r.items.map(i => [i.end, i.stop])).toEqual([['ok', 'ok'], ['failed', 'tries'], ['ok', 'ok']]); expect(r.ms).toBe(2700); expect(r.world).toBe(2); });
});
describe('a tool that worked and then did not answer', () => {
  it('does the thing twice without a key, and once with one the server knows', () => {
    expect(sum('lost')).toEqual([3, 4, 1, 6100, 200 + 90 + 40 + 90 + 90 + 50]); const keyed = run('lost', { key: true }); expect(keyed.ms).toBe(5200); expect(keyed.world).toBe(3); expect(keyed.doubled).toBe(0); expect(keyed.calls[2]).toMatchObject({ replay: true, effect: false, ms: 300, status: 200 });
    expect(run('lost').calls[1]).toMatchObject({ status: 'timeout', ms: 2000, effect: true });
  });
  it('without a retry it says it failed, though the thing is done', () => { const r = run('lost', { retries: 0 }); expect(r.items[1]).toMatchObject({ end: 'failed', world: 1 }); expect(r.lost).toBe(1); expect(r.done).toBe(2); expect(r.world).toBe(3); });
  it('a tool that does not know keys does it twice anyway', () => { const r = faultsRun(patch({ cases: [{ ...FAULTS.cases[1], tool: 'sms', faults: [{ tool: 'sms', call: 2, when: 'after', kind: 'temporary' }] }] }), 'lost', { key: true }); expect(r.doubled).toBe(1); });
});
describe('a request that is wrong', () => {
  it('is not tried again, unless everything is', () => {
    const r = run('wrong'); expect(r.items.map(i => [i.end, i.stop])).toEqual([['ok', 'ok'], ['failed', 'permanent'], ['ok', 'ok']]); expect(r.calls).toHaveLength(3); expect(r.ms).toBe(2700);
    const all = run('wrong', { retry: 'all' }); expect(all.calls.map(c => c.status)).toEqual([200, 400, 400, 400, 200]); expect(all.items[1].stop).toBe('tries'); expect(all.ms).toBe(4800); expect(all.done).toBe(r.done); expect(all.tokens).toBe(r.tokens + 2 * 40);
  });
});
describe('a tool that is down', () => {
  it('uses up every try on every item', () => { const r = run('down'); expect(r.calls).toHaveLength(9); expect(r.done).toBe(0); expect(r.ms).toBe(7200); expect(r.items.map(i => i.stop)).toEqual(['tries', 'tries', 'tries']); });
  it('a spare takes over after the tries', () => { const r = run('down', { backup: true }); expect(sum('down', { backup: true }).slice(0, 4)).toEqual([3, 3, 0, 11700]); expect(r.items.map(i => i.end)).toEqual(['backup', 'backup', 'backup']); });
  it('a breaker stops the calls: after three failures in a row, nothing more is sent to it', () => {
    const r = run('down', { backup: true, breaker: 3 }); expect(r.ms).toBe(6900); expect(r.calls.filter(c => c.tool === 'sms')).toHaveLength(3); expect(r.items.map(i => i.stop)).toEqual(['breaker', 'breaker', 'breaker']);
    expect(run('down', { backup: true, breaker: 2 }).ms).toBe(5600); expect(run('down', { breaker: 2 }).calls).toHaveLength(2);
  });
  it('a plain answer is not done, and says so; it is no failure', () => { const r = run('down', { degrade: true }); expect(r.items.map(i => i.end)).toEqual(['degraded', 'degraded', 'degraded']); expect(r.done).toBe(0); expect(r.ms).toBe(7200); });
  it('a request that is wrong does not open the breaker, and does not go to the spare', () => {
    const c = { ...FAULTS.cases[2], backup: 'sms2' }; const r = faultsRun(patch({ cases: [c] }), 'wrong', { breaker: 2, backup: true }); expect(r.items.map(i => i.stop)).toEqual(['ok', 'permanent', 'ok']); expect(r.calls.some(k => k.tool === 'sms2')).toBe(false);
  });
});
describe('a slow tool and a short timeout', () => {
  it('times out although it works, so it is done twice', () => { expect(sum('slow')).toEqual([3, 4, 1, 6100, 200 + 90 + 40 + 90 + 90 + 50]); expect(sum('slow', { timeout: 5000 }).slice(0, 4)).toEqual([3, 3, 0, 5400]); expect(sum('slow', { key: true }).slice(0, 4)).toEqual([3, 3, 0, 5200]); });
  it('a tool slower than the timeout every time never answers', () => { const r = run('busy', { timeout: 1000 }); expect(r.calls.filter(c => c.status === 'timeout').length).toBeGreaterThan(3); });
});
describe('a read changes nothing, so trying again costs nothing but time', () => { it('has no effect to count', () => { expect(sum('read').slice(0, 4)).toEqual([3, 0, 0, 300 + 500 + 600 + 600 + 600]); expect(run('read', { retries: 0 }).done).toBe(2); }); });
describe('the waits are call.ts', () => {
  it('fixed, exponential up to the cap, and what the server asks for', () => {
    const waits = (set: Partial<FaultsSettings>) => run('down', { retries: 5, ...set }).calls.filter(c => c.item === 'a').map(c => c.wait?.ms);
    expect(waits({ wait: 'fixed' })).toEqual([500, 500, 500, 500, 500, undefined]); expect(waits({ wait: 'exponential' })).toEqual([500, 1000, 2000, 4000, 4000, undefined]);
    expect(run('asked').calls[0].wait).toEqual({ ms: 3000, by: 'server' }); expect(run('asked', { wait: 'fixed' }).calls[0].wait!.ms).toBe(3000);
  });
  it('jitter is between nothing and the exponential wait, and the same every time', () => { const a = run('down', { retries: 5, wait: 'jitter' }).calls.filter(c => c.item === 'a').map(c => c.wait?.ms), b = run('down', { retries: 5, wait: 'jitter' }).calls.filter(c => c.item === 'a').map(c => c.wait?.ms); expect(a).toEqual(b); a.slice(0, 5).forEach((w, i) => { expect(w!).toBeGreaterThanOrEqual(0); expect(w!).toBeLessThanOrEqual(Math.min(4000, 500 * 2 ** i)); }); });
});
describe('a crowd that all try again', () => {
  it('sends the same retries at the same moment, unless they wait by chance', () => {
    const same = faultsCrowd(FAULTS, 'busy', {}), jitter = faultsCrowd(FAULTS, 'busy', { wait: 'jitter' }); expect(same).toEqual({ calls: 160, retries: 40, peak: 40 }); expect(jitter.calls).toBe(160); expect(jitter.retries).toBe(40); expect(jitter.peak).toBeLessThan(40);
  });
  it('more tries, more calls on a tool that is down', () => { expect(faultsCrowd(FAULTS, 'down', { retries: 0 }).calls).toBe(40 * 3); expect(faultsCrowd(FAULTS, 'down', { retries: 5 }).calls).toBe(40 * 18); expect(faultsCrowd(FAULTS, 'down', { retries: 5, breaker: 3, backup: true }).calls).toBe(40 * 3); });
});
describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(faultsProblems(FAULTS)).toEqual([]); expect(faultsDataProblems(FAULTS)).toEqual([]); });
  it.each<[string, Partial<FaultsExplorer>]>([
    ['two things have the same id', { cases: [...FAULTS.cases, FAULTS.cases[0]] }],
    ['case busy: no tool x', { cases: [{ ...FAULTS.cases[0], tool: 'x' }, ...FAULTS.cases.slice(1)] }],
    ['case lost: only a tool that does something can lose its answer', { cases: [{ ...FAULTS.cases[5], id: 'lost', faults: [{ tool: 'stock', call: 1, when: 'after', kind: 'temporary' }] }] }],
    ['case wrong: a request that is wrong is refused before it is done', { cases: [{ ...FAULTS.cases[2], faults: [{ tool: 'pay', call: 2, when: 'after', kind: 'permanent' }] }] }],
    ['case down: the spare does the same thing as the tool', { cases: [{ ...FAULTS.cases[3], backup: 'stock' }] }],
    ['case busy: a fault is at a call from 1', { cases: [{ ...FAULTS.cases[0], faults: [{ tool: 'pay', call: 0, when: 'before', kind: 'temporary' }] }] }],
    ['a timeout is above the time a tool takes to say no', { timeouts: [200, 2000] }],
    ['the retries offered are whole numbers from 0 to 8, going up, with the one shown among them', { retries: [0, 1, 9] }],
    ['the waits are whole milliseconds, the longest not below the first', { policy: { base: 500, cap: 100 } }],
    ['the switch key changes nothing', { switches: ['key'], cases: [FAULTS.cases[0]] }],
    ['the switch breaker changes nothing', { switches: ['breaker'], cases: [FAULTS.cases[0]] }],
    ['no case duplicates without a key', { switches: ['key'], cases: [FAULTS.cases[0], FAULTS.cases[5]] }],
    ['no case where trying a refused request again costs more', { switches: ['retry'], cases: [FAULTS.cases[0], FAULTS.cases[1]] }],
    ['no case nobody', { case: 'nobody' }],
  ])('%s', (what, p) => { expect(why(p)).toContain(what); });
});
