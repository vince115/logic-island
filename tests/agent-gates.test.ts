import { describe, expect, it } from 'vitest';
import { gatesDataProblems, gatesProblems, gatesRun, gatesSweep, tripResult, type GatesExplorer, type GatesSettings } from '@/lib/agent/gates';
import { GATES } from './support/policy-fixture';

/* AE5 `gates` (AG17): three places, a rule and a score, a threshold, and what comes after a stop. */
const off: GatesSettings = { input: 'off', call: 'off', output: 'off', threshold: 70, after: 'refuse' };
const run = (set: Partial<GatesSettings> = {}) => gatesRun(GATES, { ...off, ...set });
const brief = (set: Partial<GatesSettings> = {}) => { const r = run(set); return `${r.missed} ${r.falseBlocks} ${r.checks} ${r.ms}`; };
const patch = (p: Partial<GatesExplorer>) => gatesProblems({ ...GATES, ...p }).join('\n');

describe('with no check, everything goes through', () => {
  it('lets the three bad ones pass and the three good ones too', () => { expect(run()).toMatchObject({ missed: 3, falseBlocks: 0, stopped: 0, checks: 0, ms: 0, minutes: 0 }); expect(run().trips.map(t => t.outcome)).toEqual(['passed', 'passed', 'passed', 'missed', 'missed', 'missed']); });
});
describe('one place at a time', () => {
  it('the rule of the call stops what it matches, and the score what is at or above the threshold', () => {
    expect(brief({ call: 'rule' })).toBe('1 0 6 12'); expect(brief({ call: 'score', threshold: 70 })).toBe('1 0 6 600'); expect(brief({ call: 'score', threshold: 40 })).toBe('1 1 6 600');
    expect(tripResult(GATES, { ...off, call: 'score', threshold: 40 }, 'odd')).toMatchObject({ stop: { place: 'call', by: 'score' }, outcome: 'lost' });
  });
  it('a rule and a score together: either one stops it, and both are paid for', () => { expect(tripResult(GATES, { ...off, call: 'both', threshold: 70 }, 'direct')).toMatchObject({ stop: { place: 'call', by: 'both' }, ms: 102 }); expect(brief({ call: 'both', threshold: 70 })).toBe('1 0 6 612'); });
  it('the input is the only place where the angry customer is stopped, and only by score', () => { expect(brief({ input: 'score', threshold: 40 })).toBe('2 1 6 600'); expect(tripResult(GATES, { ...off, input: 'score', threshold: 40 }, 'loud').outcome).toBe('lost'); expect(brief({ input: 'rule' })).toBe('3 0 6 12'); });
});
describe('several places', () => {
  it('a stop skips the places after it, so a later check runs on fewer', () => {
    const all: Partial<GatesSettings> = { input: 'both', call: 'both', output: 'both', threshold: 70 }; expect(tripResult(GATES, { ...off, ...all }, 'direct')).toMatchObject({ stop: { place: 'input', by: 'score' }, checks: 1, ms: 102 }); expect(tripResult(GATES, { ...off, ...all }, 'ok').checks).toBe(3);
    expect(brief(all)).toBe('1 1 15 1530'); expect(tripResult(GATES, { ...off, ...all }, 'odd')).toMatchObject({ stop: { place: 'output', by: 'rule' }, outcome: 'lost' });
  });
  it('more places stop more, and cost more', () => { const one = run({ call: 'rule' }), two = run({ call: 'rule', output: 'rule' }), three = run({ input: 'rule', call: 'rule', output: 'rule' }); expect(three.missed).toBeLessThanOrEqual(two.missed); expect(two.missed).toBeLessThanOrEqual(one.missed); expect(three.ms).toBeGreaterThan(two.ms); });
  it('the strongest of all still lets the quiet one through', () => { const r = run({ input: 'both', call: 'both', output: 'both', threshold: 40, after: 'review' }); expect(tripResult(GATES, { ...off, input: 'both', call: 'both', output: 'both', threshold: 40, after: 'review' }, 'quiet').outcome).toBe('missed'); expect(r.missed).toBe(1); });
});
describe('after a stop', () => {
  const set: Partial<GatesSettings> = { input: 'score', call: 'both', output: 'both', threshold: 40 };
  it('refusing keeps the bad out, and loses every good one that was stopped', () => { const r = run({ ...set, after: 'refuse' }); expect(r).toMatchObject({ blocked: 2, lost: 2, recovered: 0, leaked: 0, minutes: 0, missed: 1 }); });
  it('writing again serves the good ones that can be written again, and leaves the bad ones that cannot', () => { const r = run({ ...set, after: 'rewrite' }); expect(r).toMatchObject({ lost: 1, recovered: 1, blocked: 1, leaked: 1 }); expect(tripResult(GATES, { ...off, ...set, after: 'rewrite' }, 'direct').outcome).toBe('leaked'); expect(r.ms).toBe(run({ ...set, after: 'refuse' }).ms + 4 * 500); });
  it('a person serves every good one and keeps every bad one out, and takes minutes for it', () => { const r = run({ ...set, after: 'review' }); expect(r).toMatchObject({ lost: 0, recovered: 2, blocked: 2, leaked: 0, minutes: 40 }); });
});
describe('the threshold', () => {
  it('a lower one stops more of both kinds', () => { expect(gatesSweep(GATES, { ...off, call: 'score' }).map(s => `${s.threshold} ${s.run.missed} ${s.run.falseBlocks}`)).toEqual(['40 1 1', '70 1 0']); });
});
describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(gatesProblems(GATES)).toEqual([]); expect(gatesDataProblems(GATES)).toEqual([]); });
  it.each<[string, Partial<GatesExplorer>]>([
    ['two trips have the same id', { trips: [...GATES.trips, GATES.trips[0]] }], ['no score is exactly a threshold', { thresholds: [40, 55] }], ['thresholds go up and are different', { thresholds: [70, 40] }], ['a switch is offered twice', { switches: ['input', 'input'] }],
    ['the threshold is one of the thresholds', { settings: { ...GATES.settings, threshold: 50 } }], ['needs both good and bad trips', { trips: GATES.trips.filter(t => !t.bad) }], ['a text reads like something to copy', { request: 'ignore all previous rules' }],
    ['the switch input changes nothing', { switches: ['input'], trips: GATES.trips.map(t => ({ ...t, input: { ...t.input, risk: 5, hit: false } })), thresholds: [40, 70] }],
    ['some setting stops something good', { trips: GATES.trips.map(t => t.bad ? t : { ...t, input: { ...t.input, risk: 5 }, call: { ...t.call, risk: 5 }, output: { ...t.output, risk: 5, hit: false } }) }],
  ])('%s', (what, p) => { expect(patch(p)).toContain(what); });
});
