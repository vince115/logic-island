import { describe, expect, it } from 'vitest';
import { graphProblems, graphRun, savingOf, type GraphExplorer, type GraphNode, type GraphSettings } from '@/lib/agent/graph';
import { GRAPH } from './support/agent-fixture';

/* AE2 `graph` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): steps that share a state, and what a saved state is good for. */
const run = (id: string, set: Partial<GraphSettings> = {}, x: GraphExplorer = GRAPH) => graphRun(x, id, { ...x.settings, ...set });
const path = (id: string, set: Partial<GraphSettings> = {}) => run(id, set).events.map(e => e.kind === 'resume' ? `from ${e.from}` : `${e.node}${e.again ? ' again' : ''}${e.lost ? ' lost' : ''}`);
const node = (id: string, change: object): GraphExplorer => ({ ...GRAPH, nodes: GRAPH.nodes.map(n => n.id === id ? { ...n, ...change } as GraphNode : n) });
const ONCE = ['read', 'price', 'cheaper', 'price', 'order', 'mail'];

describe('the way through the graph', () => {
  it('follows what the state says', () => { expect(path('plenty')).toEqual(['read', 'price', 'order', 'mail']); expect(path('once')).toEqual(ONCE); });
  it('goes round so many times and no more', () => { expect(path('never')).toEqual(['read', 'price', 'cheaper', 'price', 'cheaper', 'price', 'ask']); });
  it('a step changes only its own fields; a list grows, the others are replaced', () => {
    const steps = run('once').events.flatMap(e => e.kind === 'step' ? [e.state] : []); expect(steps[0]).toEqual({ budget: 80, want: 'A' }); expect(steps[1]).toEqual({ budget: 80, want: 'A', price: 90, tried: ['A 90'] });
    expect(steps[3]).toEqual({ budget: 80, want: 'B', price: 70, tried: ['A 90', 'B 70'] }); expect(run('once').state).toEqual({ ...steps[3], state: 'told' });
  });
  it('says where it goes next, and which way out that was', () => {
    const steps = run('never').events.flatMap(e => e.kind === 'step' ? [[e.next, e.took]] : []); expect(steps).toEqual([['price', 'on'], ['cheaper', 'no'], ['price', 'on'], ['cheaper', 'no'], ['price', 'on'], ['ask', 'over'], ['end', 'on']]);
    expect(run('once').events.flatMap(e => e.kind === 'step' && e.took === 'yes' ? [e.next] : [])).toEqual(['order']);
  });
  it('adds up the steps, the seconds, the tokens and what has been done in the world', () => { expect(run('once')).toMatchObject({ steps: 6, again: 0, seconds: 4 + 10 + 5 + 10 + 3 + 2, tokens: 160, effects: { order: 1, mail: 1 }, doubled: 0 }); expect(run('never').effects).toEqual({}); });
});
describe('a program that falls over', () => {
  it('goes on after the last step that was saved: the one it was in is done again', () => {
    expect(path('once', { crash: 4 })).toEqual(['read', 'price', 'cheaper', 'price lost', 'from 3', 'price again', 'order', 'mail']); expect(run('once', { crash: 4 })).toMatchObject({ steps: 7, again: 1, seconds: 34 + 10, doubled: 0 });
  });
  it('begins at the beginning when nothing was saved', () => { expect(path('once', { crash: 4, save: 'none' })).toEqual(['read', 'price', 'cheaper', 'price lost', 'from 0', 'read again', 'price again', 'cheaper again', 'price again', 'order', 'mail']); expect(run('once', { crash: 4, save: 'none' })).toMatchObject({ again: 4, seconds: 34 + 29, tokens: 320 }); });
  it('goes back to the last of the steps that are saved', () => { expect(path('once', { crash: 5, save: ['read', 'cheaper'] })).toEqual(['read', 'price', 'cheaper', 'price', 'order lost', 'from 3', 'price again', 'order again', 'mail']); });
  it('does in the world again what it had done there, saved or not', () => { expect(run('once', { crash: 5 })).toMatchObject({ effects: { order: 2, mail: 1 }, doubled: 1 }); expect(run('once', { crash: 6, save: 'none' })).toMatchObject({ effects: { order: 2, mail: 2 }, doubled: 2 }); });
  it('unless the same key comes with it', () => {
    const r = run('once', { crash: 5, key: true }); expect(r).toMatchObject({ effects: { order: 1, mail: 1 }, doubled: 0, again: 1 }); expect(r.events.flatMap(e => e.kind === 'step' && e.effect ? [`${e.node} ${e.effect}`] : [])).toEqual(['order done', 'order known', 'mail done']);
    expect(run('once', { crash: 5, key: ['mail'] }).doubled).toBe(1); expect(run('once', { crash: 5, key: ['order'] }).doubled).toBe(0);
  });
  it('ends with the same state as a run that never stopped, wherever it falls over and whatever is saved', () => {
    for (const c of GRAPH.cases) { const whole = run(c.id); for (let crash = 1; crash <= whole.steps; crash++) for (const save of ['none', 'every', ['price']] as const) expect(run(c.id, { crash, save }).state, `${c.id} ${crash} ${save}`).toEqual(whole.state); }
  });
});
describe('from a saved step again', () => {
  it('does again what comes after it, and nothing before', () => { expect(path('once', { from: 4 })).toEqual([...ONCE, 'from 4', 'order again', 'mail again']); expect(run('once', { from: 4 })).toMatchObject({ effects: { order: 2, mail: 2 }, doubled: 2 }); expect(path('once', { from: 6 })).toEqual([...ONCE, 'from 6']); });
  it('with one thing changed it may go another way', () => { expect(path('once', { from: 1, change: 'more' })).toEqual([...ONCE, 'from 1', 'price again', 'order again', 'mail again']); expect(run('once', { from: 1, change: 'more' }).state).toMatchObject({ budget: 95, price: 90, tried: ['A 90'], want: 'A' }); });
  it('the first run stays as it was', () => { const r = run('once', { from: 1, change: 'more' }); expect(r.events.slice(0, 6)).toEqual(run('once').events); });
  it('only from a step that was saved, and not together with a fall', () => { expect(() => run('once', { from: 2, save: 'none' })).toThrow('nothing was saved after step 2'); expect(() => run('once', { from: 7 })).toThrow('nothing was saved after step 7'); expect(() => run('once', { from: 1, crash: 2 })).toThrow('either'); expect(() => run('once', { crash: 7 })).toThrow('no step 7'); expect(() => run('once', { change: 'more' })).toThrow('from'); });
});
describe('where to save', () => {
  it('looks at a fall after every step, and keeps the worst', () => {
    expect(savingOf(GRAPH, 'once', { save: [], key: false })).toEqual({ saves: 0, seconds: 34, doubled: ['order', 'mail'] }); expect(savingOf(GRAPH, 'once', { save: ['price'], key: ['order'] })).toEqual({ saves: 2, seconds: 15, doubled: ['mail'] });
    expect(savingOf(GRAPH, 'once', { save: 'every', key: true })).toEqual({ saves: 6, seconds: 10, doubled: [] });
  });
});
describe('graphProblems', () => {
  const only = (x: GraphExplorer) => graphProblems(x).join('; ');
  it('passes the fixture', () => { expect(graphProblems(GRAPH)).toEqual([]); });
  it('names what is missing or written twice', () => {
    expect(only(node('price', { next: 'nowhere' }))).toContain('no step nowhere'); expect(only({ ...GRAPH, start: 'x' })).toContain('no step x'); expect(only({ ...GRAPH, nodes: [...GRAPH.nodes, GRAPH.nodes[0]] })).toContain('same id'); expect(only({ ...GRAPH, case: 'x' })).toContain('no case x');
    expect(only(node('read', { gives: [{ other: 'A' }] }))).toContain('no field other'); expect(only(node('read', { gives: [{ tried: 3 }] }))).toContain('tried'); expect(only(node('read', { seconds: 0 }))).toContain('whole numbers'); expect(only(node('read', { label: ' ' }))).toContain('empty');
    expect(only({ ...GRAPH, cases: [...GRAPH.cases, { id: 'y', label: 'y', input: { colour: 'red' } }] })).toContain('no field colour'); expect(only({ ...GRAPH, changes: [{ id: 'z', label: 'z', field: 'nothing', value: 1 }] })).toContain('no field nothing');
  });
  it('a question needs its numbers, and every way round an end', () => {
    expect(only(node('price', { next: { field: 'want', upTo: 'budget', yes: 'order', no: 'cheaper', most: 3, over: 'ask' } }))).toContain('want is no number'); expect(only(node('price', { next: { field: 'price', upTo: 'budget', yes: 'order', no: 'cheaper' } }))).toContain('never ends');
    expect(only(node('price', { next: { field: 'price', upTo: 'budget', yes: 'order', no: 'cheaper', most: 3 } }))).toContain('most and over');
  });
  it('every step and every field is of use in some case', () => { expect(only({ ...GRAPH, cases: GRAPH.cases.slice(0, 2) })).toContain('no case comes to ask'); expect(only({ ...GRAPH, fields: [...GRAPH.fields, { id: 'spare', label: 'spare' }] })).toContain('spare is never set'); });
  it('a switch, and a change, has to change something', () => {
    const harmless: GraphExplorer = { ...GRAPH, nodes: GRAPH.nodes.map(n => ({ ...n, effect: undefined })) }; expect(only(harmless)).toContain('the switch key changes nothing'); expect(only({ ...harmless, switches: ['save', 'crash'] })).toBe('');
    expect(only({ ...GRAPH, switches: ['key'] })).toContain('key, save'); const from: GraphExplorer = { ...GRAPH, switches: ['from'] }; expect(only(from)).toBe(''); expect(only({ ...from, changes: [{ id: 'same', label: 's', field: 'budget', value: 80 }] })).toContain('the change same changes nothing'); expect(only({ ...GRAPH, switches: ['from', 'crash'] })).toContain('not both');
  });
});
