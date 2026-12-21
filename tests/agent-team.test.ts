import { describe, expect, it } from 'vitest';
import { ARCHS, teamDataProblems, teamProblems, teamRun, teamTotals, type Arch, type TeamExplorer, type TeamSettings } from '@/lib/agent/team';
import { TEAM, TEAM_DATA, TIGHT } from './support/team-fixture';

/* AE2 `team` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the same research done by one agent, a lead with helpers, a hand-over or a group. The numbers below are worked out by hand. */
const set = (arch: Arch, more: Partial<TeamSettings> = {}): TeamSettings => ({ arch, brief: 'full', format: 'fixed', check: false, ...more });
const run = (id: string, arch: Arch, more: Partial<TeamSettings> = {}, x: TeamExplorer = TEAM) => teamRun(x, id, set(arch, more));
const sum = (r: ReturnType<typeof run>) => ({ tokens: r.tokens, seconds: r.seconds, peak: r.peak, calls: r.calls });
const fates = (r: ReturnType<typeof run>) => r.fates.map(f => `${f.task} ${f.fate}`);

describe('one agent', () => {
  it('reads each job in the same context, and the last call writes the report', () => {
    const r = run('three', 'single'); expect(r.events.map(e => [e.who, e.input, e.output, e.at, e.to])).toEqual([['agent', 210, 20, 0, 6], ['agent', 430, 40, 6, 14], ['agent', 620, 60, 14, 21]]);
    expect(sum(r)).toEqual({ tokens: 1380, seconds: 21, peak: 620, calls: 3 }); expect(fates(r)).toEqual(['a right', 'b right', 'c right']); expect(r.done).toBe(true); expect(r.reported).toBe(3);
  });
  it('has nobody to brief, so a one-sentence brief changes nothing', () => { expect(run('three', 'single', { brief: 'one' })).toEqual(run('three', 'single')); });
  it('with little to read it costs the least of all', () => {
    expect(sum(run('small', 'single'))).toEqual({ tokens: 210, seconds: 4, peak: 160, calls: 1 }); expect(run('small', 'team').tokens).toBe(480); expect(run('small', 'handoff').tokens).toBe(220); expect(run('small', 'group').tokens).toBe(345);
  });
  it('drops what does not fit in the window, the oldest first, and the report does not have it', () => {
    const r = run('three', 'single', {}, TIGHT); expect(sum(r)).toEqual({ tokens: 1260, seconds: 21, peak: 500, calls: 3 }); expect(fates(r)).toEqual(['a lost', 'b right', 'c right']); expect(r.done).toBe(false); expect(r.reported).toBe(2);
  });
});
describe('a lead with helpers', () => {
  it('briefs, lets the helpers work at the same time, and lets the one who needs a result wait for it', () => {
    const r = run('three', 'team'); expect(r.events.map(e => [e.who, e.tasks.join(), e.input, e.output, e.at, e.to])).toEqual([['lead', 'a,b,c', 110, 60, 0, 2], ['agent', 'a', 220, 20, 2, 8], ['agent', 'c', 270, 30, 2, 9], ['agent', 'b', 340, 40, 9, 17], ['merge', 'a,b,c', 200, 30, 17, 19]]);
    expect(sum(r)).toEqual({ tokens: 1320, seconds: 19, peak: 340, calls: 5 }); expect(fates(r)).toEqual(['a right', 'b right', 'c right']); expect(r.repeated).toBe(0);
  });
  it('with a one-sentence brief the helpers all start at once: one guesses, one does a part, two read the same page', () => {
    const r = run('three', 'team', { brief: 'one' }); expect(r.events.map(e => [e.who, e.input, e.output, e.at, e.to])).toEqual([['lead', 110, 15, 0, 2], ['agent', 205, 20, 2, 8], ['agent', 305, 40, 2, 10], ['agent', 305, 30, 2, 10], ['merge', 200, 30, 10, 12]]);
    expect(sum(r)).toEqual({ tokens: 1260, seconds: 12, peak: 305, calls: 5 }); expect(fates(r)).toEqual(['a right', 'b early', 'c thin']); expect(r.repeated).toBe(1); expect(r.reported).toBe(1); expect(r.done).toBe(false);
  });
  it('with a free format the notes are longer, so every context that holds them is', () => { expect(sum(run('three', 'team', { format: 'free' })).tokens).toBe(1420); });
  it('never loses anything to the window: every helper has a short context', () => { expect(fates(run('three', 'team', {}, TIGHT))).toEqual(['a right', 'b right', 'c right']); });
});
describe('a hand-over', () => {
  it('passes on the results, one agent after another, and the last writes the report', () => {
    const r = run('three', 'handoff'); expect(r.events.map(e => [e.who, e.input, e.output, e.at, e.to])).toEqual([['agent', 220, 25, 0, 6], ['agent', 340, 45, 6, 14], ['agent', 330, 60, 14, 21]]); expect(sum(r)).toEqual({ tokens: 1020, seconds: 21, peak: 340, calls: 3 }); expect(fates(r)).toEqual(['a right', 'b right', 'c right']);
  });
  it('passes on the whole conversation when the format is free, and then it grows like one agent', () => {
    const fixed = run('three', 'handoff'), free = run('three', 'handoff', { format: 'free' }); expect(free.peak).toBeGreaterThan(fixed.peak); expect(free.tokens).toBeGreaterThan(fixed.tokens); expect(fates(run('three', 'handoff', { format: 'free' }, TIGHT)).filter(f => f.endsWith('lost'))).toEqual(['a lost', 'b lost']);
  });
  it('sees the earlier results, so nothing is guessed or read twice; but a detail left out of a one-sentence brief is not looked for', () => {
    const r = run('three', 'handoff', { brief: 'one' }); expect(fates(r)).toEqual(['a right', 'b right', 'c thin']); expect(r.repeated).toBe(0);
  });
});
describe('a group', () => {
  it('has a turn for each, chosen in front of everybody, and everybody sees everything', () => {
    const r = run('three', 'group'); expect(r.events.map(e => [e.who, e.input, e.output, e.at, e.to])).toEqual([['pick', 110, 5, 0, 2], ['agent', 230, 20, 2, 8], ['pick', 230, 5, 8, 10], ['agent', 450, 40, 10, 18], ['pick', 470, 5, 18, 20], ['agent', 640, 60, 20, 27]]);
    expect(sum(r)).toEqual({ tokens: 2265, seconds: 27, peak: 640, calls: 6 }); expect(fates(r)).toEqual(['a right', 'b right', 'c right']);
  });
  it('sees what is missing, so a one-sentence brief costs it no detail', () => { expect(fates(run('three', 'group', { brief: 'one' }))).toEqual(['a right', 'b right', 'c right']); });
});
describe('a wrong source, and how far it goes', () => {
  it('goes into the report, and into every job that used it', () => { for (const arch of ARCHS) expect(fates(run('old', arch)).slice(0, 2), arch).toEqual(['a stale', 'b passed']); expect(run('old', 'team').reported).toBe(1); });
  it('a check with a fixed format finds it, and the jobs are done again', () => {
    const r = run('old', 'team', { check: true }); expect(r.events.map(e => [e.who, e.tasks.join(), e.input, e.output])).toEqual([['lead', 'a,b,c', 110, 60], ['agent', 'a', 220, 20], ['agent', 'c', 270, 30], ['agent', 'b', 340, 40], ['merge', 'a,b,c', 200, 30], ['check', 'a,b,c', 230, 10], ['redo', 'a', 220, 20], ['redo', 'b', 340, 40], ['merge', 'a,b,c', 200, 30]]);
    expect(sum(r)).toEqual({ tokens: 2410, seconds: 37, peak: 340, calls: 9 }); expect(fates(r)).toEqual(['a fixed', 'b fixed', 'c right']); expect(r.checked).toBe('caught'); expect(r.done).toBe(true);
  });
  it('with a free format the check is made and finds nothing it can compare', () => { const r = run('old', 'team', { check: true, format: 'free' }); expect(r.checked).toBe('blind'); expect(fates(r).slice(0, 2)).toEqual(['a stale', 'b passed']); expect(r.events.filter(e => e.who === 'redo')).toHaveLength(0); });
  it('a check of a good result costs one call and finds nothing; without a check there is none', () => { const r = run('three', 'team', { check: true }); expect(r.checked).toBe('clean'); expect(r.calls).toBe(6); expect(run('three', 'team').checked).toBe('none'); });
  it('also finds what the window dropped, and a detail that was left out', () => {
    const lost = run('three', 'single', { check: true }, TIGHT); expect(sum(lost)).toEqual({ tokens: 1970, seconds: 21 + 2 + 6 + 2, peak: 500, calls: 6 }); expect(fates(lost)).toEqual(['a fixed', 'b right', 'c right']);
    expect(fates(run('three', 'team', { brief: 'one', check: true }))).toEqual(['a right', 'b fixed', 'c fixed']);
  });
});
describe('totals', () => {
  it('adds up every case', () => { expect(teamTotals(TEAM, set('single'))).toEqual({ right: 2, tokens: 210 + 1380 + 1380, slowest: 21 }); expect(teamTotals(TEAM, set('single', { check: true })).right).toBe(3); });
});
describe('data that does not make sense', () => {
  const bad = (data: Partial<typeof TEAM_DATA>) => teamDataProblems({ ...TEAM_DATA, ...data });
  it('accepts the fixture', () => { expect(teamDataProblems(TEAM_DATA)).toEqual([]); expect(teamProblems(TIGHT)).toEqual([]); });
  it('refuses twin ids, empty texts and numbers that are not whole and above 0', () => {
    expect(bad({ tasks: [...TEAM_DATA.tasks, { ...TEAM_DATA.tasks[0] }] })).toContain('two tasks have the same id'); expect(bad({ cases: [...TEAM_DATA.cases, { ...TEAM_DATA.cases[0] }] })).toContain('two cases have the same id');
    expect(bad({ tasks: TEAM_DATA.tasks.map(t => t.id === 'a' ? { ...t, reads: 0 } : t) })).toContain('tokens and seconds are whole numbers above 0'); expect(bad({ model: { ...TEAM_DATA.model, more: 1.5 } })).toContain('tokens and seconds are whole numbers above 0'); expect(bad({ request: ' ' })).toContain('a text is empty');
  });
  it('refuses a job that waits for one that is not there, or that comes later', () => {
    expect(bad({ tasks: TEAM_DATA.tasks.map(t => t.id === 'b' ? { ...t, needs: 'x' } : t) })).toContain('task b: no task x'); expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['b', 'a'] }] })).toContain('case k: b needs a, which is not before it');
    expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['b'] }] })).toContain('case k: b needs a, which is not before it');
  });
  it('refuses cases that are empty, repeat a job, or name a stale job that is not in them', () => {
    expect(bad({ cases: [{ id: 'k', label: 'k', tasks: [] }] })).toContain('case k: it has jobs, each once'); expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['a', 'a'] }] })).toContain('case k: it has jobs, each once'); expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['a'], stale: 'c' }] })).toContain('case k: c is out of date, and is not one of its jobs');
    expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['a'], size: 0 }] })).toContain('case k: the size is a whole number of percent from 1 to 100'); expect(bad({ cases: [{ id: 'k', label: 'k', tasks: ['x'] }] })).toContain('case k: no task x');
  });
  it('refuses overlaps that are not between two jobs, and a job that no case has', () => {
    expect(bad({ overlaps: [{ a: 'a', b: 'a', reads: 5, seconds: 1 }] })).toContain('an overlap is between two different jobs'); expect(bad({ overlaps: [{ a: 'a', b: 'z', reads: 5, seconds: 1 }] })).toContain('overlap a/z: no task z'); expect(bad({ cases: [TEAM_DATA.cases[0]] })).toContain('no case has the task b');
  });
  it('refuses a job that does not fit in the window, with its brief and the notes it is given', () => {
    expect(bad({ model: { ...TEAM_DATA.model, window: 300 } }).join()).toContain('task b does not fit in the window'); expect(bad({ model: { ...TEAM_DATA.model, window: 150 } }).join()).toContain('the instructions and the report do not fit in the window');
  });
  it('wants a case that stays with one agent, and one that needs more', () => {
    expect(teamProblems({ ...TIGHT, cases: TEAM_DATA.cases.filter(c => c.id !== 'small') })).toContain('there is no case in which one agent is the cheapest that gets every fact'); expect(teamProblems(TEAM).join()).toContain('no case in which one agent leaves a fact out');
  });
  it('wants every way a team goes wrong to be there: an out-of-date source, a detail left out, a read that is done twice', () => {
    expect(teamProblems({ ...TIGHT, cases: TEAM_DATA.cases.map(c => ({ ...c, stale: undefined })) })).toContain('no case has a source that is out of date'); expect(teamProblems({ ...TIGHT, tasks: TEAM_DATA.tasks.map(t => ({ ...t, gap: undefined })) })).toContain('no job has a detail that is easy to miss');
    expect(teamProblems({ ...TIGHT, overlaps: [] })).toContain('no two jobs read the same material');
  });
  it('checks the explorer around the data', () => {
    expect(teamProblems({ ...TIGHT, case: 'x' })).toContain('no case x'); expect(teamProblems({ ...TIGHT, switches: ['arch', 'arch'] })).toContain('the switches are each there once'); expect(teamProblems({ ...TIGHT, settings: { ...TEAM.settings, arch: 'crowd' as Arch } })).toContain('the start setting is not one that is offered');
  });
});
