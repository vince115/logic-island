import { describe, expect, it } from 'vitest';
import { rolloutProblems, simulateRollout, type RolloutScenario } from '@/lib/devops/rollout';

/* OPS-ENGINES D2a (docs/curriculum/OPS5_ENGINES.md §4): the new version first gets a copy of some of the requests. */
const scenario = (over: Partial<RolloutScenario> = {}): RolloutScenario => ({
  fleet: { instances: 4, capacityRpm: 300, rpm: 1000 },
  from: { id: 'v1', label: 'v1', errorPermille: 1, p95Ms: 200, startSeconds: 90 }, to: { id: 'v2', label: 'v2', errorPermille: 50, p95Ms: 220, startSeconds: 90 },
  strategy: { kind: 'canary', steps: [{ weight: 25, holdMinutes: 2 }, { weight: 100, holdMinutes: 2 }] }, gate: { metric: 'error-rate', max: 5, minRequests: 100 },
  shadow: { percent: 50, minutes: 3 }, minutes: 10, ...over });
const good = { id: 'v2', label: 'v2', errorPermille: 2, p95Ms: 220, startSeconds: 90 };

describe('D2a: a copy of the requests for the new version', () => {
  it('the example worked out by hand: 1,500 copied, 75 errors nobody saw, and the rollout never begins', () => {
    const r = simulateRollout(scenario());
    expect(r.rows.map(x => x.shadow?.requests ?? 0)).toEqual([0, 0, 500, 500, 500, 0, 0, 0, 0, 0]);
    expect(r.shadow).toEqual({ from: 2, to: 4, requests: 1500, errors: 75, dropped: 0, permille: 50, p95Ms: 220, verdict: 'fail', stoppedAt: 5 });
    // Of 1,000 a minute all are answered by v1: 10 errors in 10 minutes.
    expect(r.totals).toMatchObject({ served: 10_000, dropped: 0, errors: 10, errorsBy: { from: 10, to: 0 }, affected: 10, peakInstances: 6, extraInstanceMinutes: 10 });
    expect(r.outcome).toBe('rolled-back'); expect(r.rolledBackAt).toBe(5); expect(r.gates).toEqual([]);
    expect(r.rows.every(x => x.served.to === 0 && (x.weight ?? 0) === 0)).toBe(true);
    expect(r.rows.map(x => x.running)).toEqual([6, 6, 6, 6, 6, 4, 4, 4, 4, 4]);
  });
  it('when it passes, the strategy begins with the instances that are already there', () => {
    const r = simulateRollout(scenario({ to: good, minutes: 20 }));
    expect(r.shadow).toMatchObject({ verdict: 'pass', requests: 1500, errors: 3 }); expect(r.shadow!.stoppedAt).toBeUndefined();
    // Two are running: the first step needs one, so it takes its 25% at once, in minute 5.
    expect(r.rows[5].weight).toBe(25); expect(r.rows[5].shadow).toBeUndefined(); expect(r.outcome).toBe('completed'); expect(r.completedAt).toBe(11);
  });
  it('during the shadow the users notice nothing: the same answers as without the new version', () => {
    const plain = simulateRollout(scenario({ shadow: undefined, to: good })), shadowed = simulateRollout(scenario({ to: { ...good, errorPermille: 1000 } }));
    for (let t = 0; t < 5; t++) { expect(shadowed.rows[t].served.from).toBe(1000); expect(shadowed.rows[t].dropped).toBe(0); expect(shadowed.rows[t].errors.from).toBe(simulateRollout(scenario()).rows[t].errors.from); }
    expect(plain.shadow).toBeUndefined(); expect(plain.rows.every(r => !('shadow' in r))).toBe(true);
  });
  it('copies beyond what the new instances can take are lost, and are not a fault of the users\' requests', () => {
    const r = simulateRollout(scenario({ fleet: { instances: 4, capacityRpm: 260, rpm: 1040 }, to: good, shadow: { percent: 30, minutes: 2 } }));
    // ⌈4 × 30%⌉ = 2 instances take 520; 312 are copied.
    expect(r.shadow).toMatchObject({ requests: 624, dropped: 0 });
    const full = simulateRollout(scenario({ fleet: { instances: 4, capacityRpm: 200, rpm: 1000 }, to: good, shadow: { percent: 100, minutes: 2 } }));
    expect(full.shadow).toMatchObject({ requests: 1600, dropped: 400 }); expect(full.rows[3].dropped).toBe(200);
  });
  it('without a gate it is watched and the strategy goes on; too few requests are no evidence', () => {
    expect(simulateRollout(scenario({ gate: undefined, minutes: 20 })).shadow!.verdict).toBe('pass');
    expect(simulateRollout(scenario({ to: good, gate: { metric: 'error-rate', max: 5, minRequests: 5000 } })).shadow!.verdict).toBe('insufficient');
    // Not enough evidence is not a pass: the new version is removed.
    expect(simulateRollout(scenario({ to: good, gate: { metric: 'error-rate', max: 5, minRequests: 5000 } }))).toMatchObject({ outcome: 'rolled-back', rolledBackAt: 5, shadow: { stoppedAt: 5 } });
    expect(simulateRollout(scenario({ to: { ...good, p95Ms: 900 }, gate: { metric: 'p95', max: 300, minRequests: 1 } })).shadow!.verdict).toBe('fail');
  });
  it.each<[string, RolloutScenario['strategy']]>([
    ['recreate', { kind: 'recreate' }], ['rolling', { kind: 'rolling', maxSurge: 1, maxUnavailable: 0 }], ['blue-green', { kind: 'blue-green', verifyMinutes: 1, keepBlueMinutes: 3 }]])('%s after a shadow completes too, and never runs more of the new version than the fleet', (_, strategy) => {
    const r = simulateRollout(scenario({ strategy, to: good, minutes: 30 }));
    // No user is answered by the new version before the strategy begins, whatever the strategy is.
    for (const row of r.rows.slice(0, 5)) expect(row.served).toEqual({ from: 1000, to: 0 });
    expect(r.outcome).toBe('completed'); for (const row of r.rows) expect(row.instances.to.ready + row.instances.to.starting).toBeLessThanOrEqual(4);
    expect(r.rows.at(-1)!.instances).toEqual({ from: { ready: 0, starting: 0 }, to: { ready: 4, starting: 0 } });
  });
  it('is refused when it is not a share and a time', () => {
    expect(rolloutProblems(scenario())).toEqual([]);
    for (const shadow of [{ percent: 0, minutes: 3 }, { percent: 101, minutes: 3 }, { percent: 50, minutes: 0 }, { percent: 2.5, minutes: 3 }]) expect(rolloutProblems(scenario({ shadow })).join()).toContain('shadow');
    expect(rolloutProblems(scenario({ shadow: { percent: 50, minutes: 9 } })).length).toBeGreaterThan(0);
  });
});
