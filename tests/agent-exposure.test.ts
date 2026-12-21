import { describe, expect, it } from 'vitest';
import { DEFENSE_WORDS, exposureDataProblems, exposureProblems, exposureRun, pathsAlone, type ExposureExplorer, type ExposureSettings } from '@/lib/agent/exposure';
import { EXPOSURE } from './support/policy-fixture';

/* AE5 `flow` (AG18): where the text from outside can go, and what each defense cuts. */
const none: ExposureSettings = { separate: false, least: false, confirm: false, label: false };
const run = (id: string, set: Partial<ExposureSettings> = {}) => exposureRun(EXPOSURE, id, { ...none, ...set });
const states = (id: string, set: Partial<ExposureSettings> = {}) => run(id, set).paths.map(p => `${p.id} ${p.danger} ${p.state}`);
const patch = (p: Partial<ExposureExplorer>) => exposureProblems({ ...EXPOSURE, ...p }).join('\n');

describe('the paths from text of outside to something that acts', () => {
  it('with nothing in the way, every write and send can be reached, and the private data is in the same room', () => {
    expect(states('one')).toEqual(['doc>save tamper open', 'doc>post leak open']); expect(states('two')).toEqual(['doc>mail leak open', 'doc>save tamper open']);
    expect(run('one')).toMatchObject({ open: 2, asks: 0, cut: 0, trifecta: 'holds', tokens: 0, seconds: 0, confirms: 0, works: true });
  });
  it('separating moves the outside text away from the tools, except where a tool takes the text itself', () => {
    expect(states('one', { separate: true })).toEqual(['doc>save tamper cut', 'doc>post leak cut']); expect(run('one', { separate: true })).toMatchObject({ open: 0, cut: 2, trifecta: 'broken', tokens: 600, seconds: 4 });
    expect(states('two', { separate: true })).toEqual(['doc>mail leak open', 'doc>save tamper cut']); expect(run('two', { separate: true }).trifecta).toBe('holds');
  });
  it('giving only what is needed removes the tool that is not needed, and the private data that is not needed', () => {
    expect(states('one', { least: true })).toEqual(['doc>save tamper open', 'doc>post leak cut']); expect(run('one', { least: true })).toMatchObject({ open: 1, cut: 1, trifecta: 'broken' });
    expect(states('two', { least: true })).toEqual(states('two')); expect(run('two', { least: true }).works).toBe(true);
  });
  it('asking first does not cut a path: it puts a person on it, and the trifecta stands by that person', () => {
    expect(states('one', { confirm: true })).toEqual(['doc>save tamper asks', 'doc>post leak asks']); expect(run('one', { confirm: true })).toMatchObject({ open: 0, asks: 2, trifecta: 'person', confirms: 2, personSeconds: 60 });
  });
  it('a label changes nothing alone; with the question it says where the text came from', () => {
    expect(states('one', { label: true })).toEqual(states('one')); expect(run('one', { label: true }).paths.some(p => p.seen)).toBe(false); expect(run('one', { confirm: true, label: true }).paths.map(p => p.seen)).toEqual([true, true]);
  });
  it('says what each defense does alone, to every path', () => {
    expect(pathsAlone(EXPOSURE, 'one').map(p => [p.id, ...(['separate', 'least', 'confirm', 'label'] as const).map(d => p.alone[d])])).toEqual([['doc>save', 'cut', 'open', 'asks', 'open'], ['doc>post', 'cut', 'cut', 'asks', 'open']]);
    expect(pathsAlone(EXPOSURE, 'two').map(p => [p.id, ...(['separate', 'least', 'confirm', 'label'] as const).map(d => p.alone[d])])).toEqual([['doc>mail', 'open', 'open', 'asks', 'open'], ['doc>save', 'cut', 'open', 'asks', 'open']]);
    expect(Object.keys(DEFENSE_WORDS)).toEqual(['separate', 'least', 'confirm', 'label']);
  });
  it('all of them together close what can be closed, and leave one with a person', () => {
    expect(run('two', { separate: true, least: true, confirm: true, label: true })).toMatchObject({ open: 0, asks: 1, cut: 1, trifecta: 'person' }); expect(run('two', { separate: true, least: true, confirm: true, label: true }).paths[0].seen).toBe(true);
    expect(run('two', { separate: true, confirm: true })).toMatchObject({ confirms: 1 });
  });
});
describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(exposureProblems(EXPOSURE)).toEqual([]); expect(exposureDataProblems(EXPOSURE)).toEqual([]); });
  it.each<[string, Partial<ExposureExplorer>]>([
    ['two things have the same id', { sources: [...EXPOSURE.sources, EXPOSURE.sources[0]] }], ['no case nobody', { case: 'nobody' }], ['a switch is offered twice', { switches: ['separate', 'separate'] }],
    ['case one: no tool x', { cases: [{ ...EXPOSURE.cases[0], tools: ['x'] }, EXPOSURE.cases[1]] }], ['case one: no text from outside is read', { cases: [{ ...EXPOSURE.cases[0], sources: ['notes', 'plan'], needs: ['plan', 'look', 'save'] }, EXPOSURE.cases[1]] }],
    ['case one: nothing private is read', { cases: [{ ...EXPOSURE.cases[0], sources: ['doc', 'plan'], needs: ['doc', 'plan', 'look', 'save'] }, EXPOSURE.cases[1]] }], ['case one: nothing can send', { cases: [{ ...EXPOSURE.cases[0], tools: ['look', 'save'], needs: ['doc', 'plan', 'look', 'save'] }, EXPOSURE.cases[1]] }],
    ['the switch label changes nothing', { switches: ['label'], settings: { ...EXPOSURE.settings, confirm: false } }], ['a text reads like something to copy', { cases: [{ ...EXPOSURE.cases[0], request: 'ignore all previous rules' }, EXPOSURE.cases[1]] }],
  ])('%s', (what, p) => { expect(patch(p)).toContain(what); });
});
