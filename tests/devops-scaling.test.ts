import { describe, expect, it } from 'vitest';
import { ruleIssues, scalingProblems, simulateScaling, type ScalingScenario } from '@/lib/devops/scaling';

/*
 * OPS-ENGINES D8 (docs/curriculum/OPS5_ENGINES.md §6). The numbers of the two tables were worked out apart from this
 * code, twice: by the script behind the specification and by the coordinator's own simulation.
 */
const PEAK = [80, 80, 320, 320, 320, 320, 80, 80, 80, 80, 80, 80];
const scenario = (over: Partial<ScalingScenario> = {}, rule: Partial<ScalingScenario['rule']> = {}): ScalingScenario => ({
  minutes: 12, load: { values: PEAK }, capacityRpm: 100, startSeconds: 120, initial: 1, queueMax: 300, ...over,
  rule: { metric: 'backlog', target: 100, min: 1, max: 4, downAfter: 3, ...rule } });
const BY_USE = { metric: 'utilization', target: 80 } as const;
const column = <K extends keyof ReturnType<typeof simulateScaling>['rows'][number]>(s: ScalingScenario, k: K) => simulateScaling(s).rows.map(r => r[k]);

describe('D8: a peak, minute by minute', () => {
  it('by backlog: all the instances at once, ready two minutes later', () => {
    const s = scenario(), { totals } = simulateScaling(s);
    expect(column(s, 'ready')).toEqual([1, 1, 1, 1, 1, 4, 4, 4, 4, 3, 1, 1]);
    expect(column(s, 'starting')).toEqual([0, 0, 0, 3, 3, 0, 0, 0, 0, 0, 0, 0]);
    expect(column(s, 'served')).toEqual([80, 80, 100, 100, 100, 400, 300, 80, 80, 80, 80, 80]);
    expect(column(s, 'queue')).toEqual([0, 0, 220, 300, 300, 220, 0, 0, 0, 0, 0, 0]);
    expect(column(s, 'rejected')).toEqual([0, 0, 0, 140, 220, 0, 0, 0, 0, 0, 0, 0]);
    expect(column(s, 'wanted')).toEqual([1, 1, 4, 4, 4, 4, 3, 1, 1, 1, 1, 1]);
    expect(totals).toEqual({ arrivals: 1920, served: 1560, rejected: 360, waiting: 0, peakInstances: 4, instanceMinutes: 32, maxQueue: 300, longestWait: 3 });
  });

  it('by utilization: it never sees more than 100%, so it adds them bit by bit and rejects more', () => {
    const s = scenario({}, BY_USE), { totals } = simulateScaling(s);
    expect(column(s, 'wanted')).toEqual([1, 1, 2, 3, 4, 4, 4, 2, 1, 1, 1, 1]);
    expect(column(s, 'utilization')).toEqual([80, 80, 100, 100, 100, 100, 100, 40, 20, 20, 40, 80]);
    // The instances that are starting count among the running ones: with the ready ones alone this would be 26.
    expect(totals).toMatchObject({ served: 1440, rejected: 480, instanceMinutes: 31, longestWait: 3 });
  });

  it('down to zero: nothing is rejected, but the first requests wait for a cold start', () => {
    const s = scenario({ minutes: 8, load: { values: [0, 0, 60, 60, 0, 0, 0, 0] }, initial: 0 }, { min: 0 }), { rows, totals } = simulateScaling(s);
    expect(totals).toMatchObject({ served: 120, rejected: 0, longestWait: 3, instanceMinutes: 9, peakInstances: 2 });
    // Without an instance there is no utilization to speak of.
    expect(rows[2]).toMatchObject({ ready: 0, pending: 60, served: 0, queue: 60, wanted: 1 }); expect(rows[2].utilization).toBeUndefined();
  });
  it('by utilization, from zero: one instance when something waits, none when nothing does', () => {
    expect(column(scenario({ minutes: 4, load: { values: [0, 30, 0, 0] }, initial: 0 }, { ...BY_USE, min: 0 }), 'wanted').slice(0, 2)).toEqual([0, 1]);
  });
});

describe('D8: the rules of a minute', () => {
  it('what is pending is the queue before plus the new requests, before any is served', () => {
    for (const r of simulateScaling(scenario()).rows) expect(r.pending - r.served - r.rejected).toBe(r.queue);
    expect(column(scenario(), 'pending').slice(2, 5)).toEqual([320, 540, 620]);
  });
  it('without a queue what cannot be served at once is rejected, and nobody waits', () => {
    const { totals } = simulateScaling(scenario({ queueMax: 0 }));
    expect(totals).toMatchObject({ maxQueue: 0, longestWait: 0 }); expect(totals.rejected).toBeGreaterThan(360);
  });
  it('a cold start of 90 s is ready two minutes later, one of 0 s the next minute', () => {
    expect(column(scenario({ startSeconds: 90 }), 'ready')).toEqual(column(scenario(), 'ready'));
    expect(column(scenario({ startSeconds: 0 }), 'ready').slice(2, 4)).toEqual([1, 4]);
  });
  it('fewer only when every one of the last minutes wanted fewer, and down to the most they wanted', () => {
    // 4 run from minute 5; minutes 6, 7 and 8 want 3, 1 and 1, so 3 remain in minute 9, and 1 in minute 10.
    expect(column(scenario(), 'running').slice(5)).toEqual([4, 4, 4, 4, 3, 1, 1]);
    expect(column(scenario({}, { downAfter: 1 }), 'running').slice(5)).toEqual([4, 4, 3, 1, 1, 1, 1]);
  });
  it('the first time it can remove one is after exactly `downAfter` minutes', () => {
    expect(column(scenario({ minutes: 5, load: { values: [0, 0, 0, 0, 0] }, initial: 4 }), 'running')).toEqual([4, 4, 4, 1, 1]);
  });
  it('the newest ones are removed first: the old ones are ready, the new ones perhaps not yet', () => {
    // Four are wanted in minute 0 (ready in 5); one minute later one is enough, and the one that has been there all along stays.
    const r = simulateScaling(scenario({ minutes: 4, load: { values: [320, 0, 0, 0] }, startSeconds: 300, queueMax: 0 }, { downAfter: 1 })).rows;
    expect(r.map(x => [x.running, x.ready])).toEqual([[1, 1], [4, 1], [1, 1], [1, 1]]);
  });
  it('a full queue: those who come are sent away, and those who waited keep their place', () => {
    // Nothing is ready before minute 3. 50 wait from minute 0; the 70 of minute 1 find the queue full.
    const { rows, totals } = simulateScaling(scenario({ minutes: 4, load: { values: [50, 70, 0, 0] }, initial: 0, queueMax: 50 }, { min: 0 }));
    expect(rows.map(x => [x.queue, x.rejected])).toEqual([[50, 0], [50, 70], [50, 0], [0, 0]]); expect(totals.longestWait).toBe(3);
  });
  it.each([['backlog', {}], ['utilization', BY_USE], ['no queue', {}], ['zero', { min: 0 }]] as const)('%s: every request is served, rejected or still waiting, and the count stays within its limits', (name, rule) => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = scenario({ minutes: 60, load: { shape: { seed, baseline: 150, noise: 120, changes: [{ kind: 'spike', at: 20, minutes: 8, delta: 400 }] } }, ...name === 'no queue' ? { queueMax: 0 } : {} }, rule), { rows, totals } = simulateScaling(s);
      expect(totals.served + totals.rejected + totals.waiting).toBe(totals.arrivals);
      for (const r of rows) {
        expect(r.running).toBe(r.ready + r.starting); expect(r.running).toBeGreaterThanOrEqual(s.rule.min); expect(r.running).toBeLessThanOrEqual(s.rule.max);
        expect(r.served).toBeLessThanOrEqual(r.ready * s.capacityRpm); expect(r.queue).toBeLessThanOrEqual(s.queueMax);
      }
      expect(simulateScaling(s)).toEqual(simulateScaling(structuredClone(s)));
    }
  });
});

describe('D8: what is refused', () => {
  it('a scenario that is right has no problems', () => { expect(scalingProblems(scenario())).toEqual([]); expect(scalingProblems(scenario({ load: { shape: { seed: 1, baseline: 100 } } }))).toEqual([]); });
  it.each<[string, Partial<ScalingScenario>, Partial<ScalingScenario['rule']>]>([
    ['minutes', { minutes: 0 }, {}], ['minutes', { minutes: 121 }, {}], ['one whole number', { load: { values: [1, 2] } }, {}], ['one whole number', { load: { values: PEAK.map(v => v + 0.5) } }, {}],
    ['capacityRpm', { capacityRpm: 0 }, {}], ['startSeconds', { startSeconds: 3601 }, {}], ['queueMax', { queueMax: -1 }, {}], ['initial', { initial: 5 }, {}],
    ['target', {}, { target: 0 }], ['target', {}, { metric: 'utilization', target: 101 }], ['max', {}, { max: 0 }], ['max', {}, { max: 21 }], ['min', {}, { min: 5 }], ['downAfter', {}, { downAfter: 0 }], ['metric', {}, { metric: 'cpu' as never }],
  ])('%s: %j %j', (word, over, rule) => { expect(scalingProblems(scenario(over, rule)).join('; ')).toContain(word); });
  it('says it in Chinese to the learner who sets a rule', () => {
    for (const i of ruleIssues({ metric: 'backlog', target: 0, min: 3, max: 2, downAfter: 0 })) expect(i.zh).toMatch(/[一-鿿]/);
    expect(ruleIssues({ metric: 'backlog', target: 0, min: 3, max: 2, downAfter: 0 })).toHaveLength(3);
  });
});
