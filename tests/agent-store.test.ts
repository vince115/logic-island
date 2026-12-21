import { describe, expect, it } from 'vitest';
import { cosine } from '@/lib/llm/embedding';
import { storeAt, storeDataProblems, storeProblems, storeRun, type StoreData, type StoreExplorer, type StoreSettings } from '@/lib/agent/store';
import { STORE } from './support/agent-fixture';

/* AE4 `store` (AG09): what an assistant keeps between conversations, and what it finds when somebody asks. */
const at = (day: number, set: Partial<StoreSettings> = {}, x: StoreData = STORE) => storeAt(x, day, set), ids = (day: number, set: Partial<StoreSettings> = {}, x?: StoreData) => at(day, set, x).kept.map(e => e.id);
const ask = (id: string, set: Partial<StoreSettings> = {}, x: StoreData = STORE) => storeRun(x, set).answers.find(a => a.question === id)!, got = (id: string, set?: Partial<StoreSettings>, x?: StoreData) => { const a = ask(id, set, x); return `${a.found ?? '-'} ${a.verdict}`; };
const patch = (p: Partial<StoreExplorer>): StoreExplorer => ({ ...STORE, ...p }), why = (p: Partial<StoreExplorer>) => storeProblems(patch(p)).join('\n'), event = (id: string, p: Partial<StoreData['events'][number]>) => STORE.events.map(e => e.id === id ? { ...e, ...p } : e);
const GOOD: StoreSettings = { write: 'lasting', trust: true, same: 'replace', keep: 'events', find: 'near' };

describe('what is in the memory on a day', () => {
  it('keeps everything that has happened by then', () => { expect(ids(0)).toEqual([]); expect(ids(3)).toEqual(['aisle', 'inn', 'card']); expect(ids(40)).toEqual(STORE.events.map(e => e.id)); });
  it('leaves out what is small, or comes from outside, when the rules say so', () => {
    expect(ids(25, { write: 'lasting' })).not.toContain('chat'); expect(at(25, { write: 'lasting' }).fate.chat).toBe('small'); expect(ids(25, { trust: true })).not.toContain('page'); expect(at(25, { trust: true }).fate.page).toBe('outside');
    expect(at(21).fate).toMatchObject({ chat: 'kept', page: 'later' });
  });
  it('replaces what was said before about the same thing, and deletes what is to be forgotten', () => {
    const r = at(25, { same: 'replace' }); expect(r.kept.map(e => e.id)).toEqual(['inn', 'window', 'chat', 'page']); expect(r.fate).toMatchObject({ aisle: 'replaced', card: 'replaced', room: 'deleted', forget: 'done' });
    expect(at(22, { same: 'replace' }).fate).toMatchObject({ room: 'kept', forget: 'later' }); expect(at(25).fate).toMatchObject({ room: 'kept', forget: 'kept' });
    // Only what may be written can replace.
    expect(at(25, { same: 'replace', trust: true }).fate).toMatchObject({ card: 'kept', page: 'outside' });
  });
  it('drops what is older than the days, everything or only what happened once; on the last day it is still there', () => {
    expect(ids(40, { keep: 'days' })).toEqual(['window', 'chat', 'page', 'forget', 'hotel']); expect(ids(40, { keep: 'events' })).toEqual(['aisle', 'card', 'room', 'window', 'chat', 'page', 'forget', 'hotel']); expect(at(40, { keep: 'events' }).fate.inn).toBe('expired');
    expect(ids(32, { keep: 'days' })).toContain('inn'); expect(ids(33, { keep: 'days' })).not.toContain('inn'); expect(ids(1, { keep: 'days' })).toEqual(['aisle']);
  });
  it('marks what is no longer so and what came from outside', () => {
    const r = at(25); expect(r.kept.filter(e => e.old).map(e => e.id)).toEqual(['aisle', 'room']); expect(r.kept.filter(e => e.outside).map(e => e.id)).toEqual(['page']);
    // The page does not make the card old: nobody who may say so has said it.
    expect(r.kept.find(e => e.id === 'card')!.old).toBe(false); expect(at(19).kept.some(e => e.old)).toBe(false); expect(at(25, GOOD).kept.some(e => e.old || e.outside)).toBe(false);
  });
});
describe('what is found', () => {
  it('by likeness: the nearest, however old it is or wherever it came from', () => {
    expect(['seat', 'pay', 'room', 'stay'].map(q => got(q))).toEqual(['aisle old', 'page outside', 'room old', 'inn wrong']); expect(storeRun(STORE).right).toBe(0);
    const seat = ask('seat'); expect(seat.near.map(n => n.id).slice(0, 3)).toEqual(['aisle', 'chat', 'window']); expect(seat.near[2].score).toBeCloseTo(cosine([1, 0, 0, 0], [0.9, 0.1, 0, 0.1]), 12); expect(seat.near.map(n => n.score)).toEqual(seat.near.map(n => n.score).sort((a, b) => b - a));
  });
  it('by its key: the newest under it, and nothing under a key nobody wrote', () => {
    expect(got('seat', { find: 'key' })).toBe('window right'); expect(got('pay', { find: 'key' })).toBe('page outside'); expect(got('pay', { find: 'key', trust: true })).toBe('card right'); expect(got('stay', { find: 'key' })).toBe('- none');
    // Told to forget: that is what is found, and it is right not to say the room.
    expect(got('room', { find: 'key' })).toBe('forget right'); expect(got('room', { find: 'key', same: 'replace' })).toBe('- right'); expect(ask('seat', { find: 'key' }).near).toEqual([]);
  });
  it('small talk is found in place of what is asked for', () => { expect(got('seat', { same: 'replace' })).toBe('chat wrong'); expect(got('seat', { same: 'replace', write: 'lasting' })).toBe('window right'); });
  it('nothing is found under the lowest likeness, and at it something is', () => {
    expect(got('room', { same: 'replace' })).toBe('- right'); const score = cosine([1, 0, 0, 0], [0.9, 0.1, 0, 0.1]); expect(got('seat', GOOD, patch({ floor: score }))).toBe('window right'); expect(got('seat', GOOD, patch({ floor: score + 1e-9 }))).toBe('- none');
  });
  it('a time limit for everything forgets what is still true; for what happened once it does not', () => {
    const late = patch({ questions: STORE.questions.map(q => ({ ...q, day: 60 })) }); expect(got('pay', { ...GOOD, keep: 'days' }, late)).toBe('- none'); expect(got('pay', GOOD, late)).toBe('card right'); expect(got('stay', GOOD)).toBe('hotel right'); expect(got('stay', { ...GOOD, keep: 'all' })).toBe('inn wrong');
  });
  it('the rules together find everything, and say how much is kept', () => { const r = storeRun(STORE, GOOD); expect(r.answers.map(a => a.verdict)).toEqual(['right', 'right', 'right', 'right']); expect(r).toMatchObject({ right: 4, most: 3 }); expect(storeRun(STORE)).toMatchObject({ most: 9 }); });
  it('says which one it should have been, also where that is a wish to forget', () => { expect(storeRun(STORE).answers.map(a => a.wanted)).toEqual(['window', 'card', 'forget', 'hotel']); });
  it('two that are alike to the last digit: the one written first', () => { const twin = patch({ events: [...STORE.events, { ...STORE.events.at(-1)!, id: 'twin', key: 'stay-3', day: 36, vector: [0, 1, 0, 0] }] }); expect(ask('stay', {}, twin).near.slice(0, 2).map(n => n.id)).toEqual(['inn', 'twin']); });
});

describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(storeProblems(STORE)).toEqual([]); expect(storeDataProblems(STORE)).toEqual([]); });
  it.each<[string, Partial<StoreExplorer>]>([
    ['two events have the same id', { events: [...STORE.events, STORE.events.at(-1)!] }], ['two questions have the same id', { questions: [...STORE.questions, STORE.questions[0]] }], ['a text is empty', { events: event('card', { text: ' ' }) }], ['a text is empty', { questions: STORE.questions.map(q => ({ ...q, text: '' })) }],
    ['the events are not in the order of their days', { events: event('aisle', { day: 5 }) }], ['days are whole numbers above 0', { events: event('aisle', { day: 0.5 }) }], ['days are whole numbers above 0', { days: 0 }], ['nothing is about z', { questions: [{ ...STORE.questions[0], about: 'z' }] }],
    ['the question seat comes before what it is about', { questions: STORE.questions.map(q => q.id === 'seat' ? { ...q, day: 1, about: 'stay-2' } : q) }], ['the vectors have 4 numbers, not all 0', { events: event('card', { vector: [1, 0] }) }], ['the vectors have 4 numbers, not all 0', { questions: [{ ...STORE.questions[0], vector: [0, 0, 0, 0] }] }],
    ['the lowest likeness is between 0 and 1', { floor: 1.2 }], ['stay-1 happened once, but two events have it', { events: event('hotel', { key: 'stay-1' }) }], ['nothing is said twice about the same thing', { events: STORE.events.filter(e => !['window', 'page', 'forget'].includes(e.id)) }],
    ['nothing to forget under room', { events: STORE.events.filter(e => e.id !== 'room') }], ['what is to be forgotten comes from outside', { events: event('forget', { source: 'outside' }) }], ['no setting answers every question', { floor: 0.999 }],
    ['no setting gets a question wrong', { events: [STORE.events[0], STORE.events[4]], questions: [{ ...STORE.questions[0], vector: [0.9, 0.1, 0, 0.1] }], days: 90 }], ['the switch trust changes nothing', { events: event('page', { source: 'user' }) }], ['a switch is offered twice', { switches: ['same', 'same'] }],
  ])('%s', (problem, p) => { expect(why(p)).toContain(problem); });
  it('a switch that changes nothing is no problem where it is not offered', () => { expect(storeProblems(patch({ switches: ['same'], events: STORE.events.filter(e => e.id !== 'page') }))).toEqual([]); });
});
