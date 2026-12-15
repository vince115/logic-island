import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { chancesOf, counted, END, make, melodyProblems, picked, reading, RUNS, seedOf, sequenceQueryValue, sequenceSummary, START, tagsOf, vocabularyOf, type MelodyExplorer, type NextModel, type Tune } from '@/lib/ml/sequence';

/* ENG-GEN6 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §9): a melody made one note at a time from counted contexts. */
const tune = (label: string, tag: string, notes: string): Tune => ({ label, tag, notes: notes.split(' ') });
const TUNES = [tune('a', '快', 'Do Re Mi Re Do'), tune('b', '快', 'Do Mi Sol Mi Do'), tune('c', '慢', 'Sol Mi Re Do')];
const X = { tunes: TUNES, longest: 12, opening: 1 };
const EXPLORER: MelodyExplorer = { type: 'melody', id: 'm', title: 't', description: 'd', views: ['make', 'counts'], ...X, orders: [1, 2], temperatures: [1, 2], tagged: true, openings: [0], seed: 1 };

describe('ENG-GEN6: the counted model', () => {
  it('counts what came after each context, START marks before a tune and the end after it', () => {
    const one = counted(TUNES, 1);
    expect(one([START])).toEqual([{ token: 'Do', count: 2 }, { token: 'Sol', count: 1 }]);
    // Only the last token counts: after Mi come Re (a, c), Sol and Do (b).
    expect(one(['Do', 'Re', 'Mi'])).toEqual([{ token: 'Do', count: 1 }, { token: 'Re', count: 2 }, { token: 'Sol', count: 1 }]);
    // Do comes after Re twice (a once, c once), Mi once (a), and Do ends all three tunes.
    expect(one(['Re'])).toEqual([{ token: 'Do', count: 2 }, { token: 'Mi', count: 1 }]); expect(one(['Do'])).toEqual([{ token: 'Re', count: 1 }, { token: 'Mi', count: 1 }, { token: END, count: 3 }]);
    expect(counted(TUNES, 2)([START, START])).toEqual([{ token: 'Do', count: 2 }, { token: 'Sol', count: 1 }]);
    expect(counted(TUNES, 2)(['Mi', 'Re'])).toEqual([{ token: 'Do', count: 2 }]);
    expect(counted(TUNES, 0)([])).toEqual([{ token: 'Do', count: 5 }, { token: 'Re', count: 3 }, { token: 'Mi', count: 4 }, { token: 'Sol', count: 2 }, { token: END, count: 3 }]);
    expect(one(['Fa'])).toEqual([]);
  });
  it('counts only the tunes of a condition when one is given', () => {
    expect(counted(TUNES, 1, '慢')([START])).toEqual([{ token: 'Sol', count: 1 }]); expect(counted(TUNES, 1, '快')(['Mi'])).toEqual([{ token: 'Do', count: 1 }, { token: 'Re', count: 1 }, { token: 'Sol', count: 1 }]);
    expect(tagsOf(TUNES)).toEqual(['快', '慢']); expect(vocabularyOf(TUNES)).toEqual(['Do', 'Re', 'Mi', 'Sol', END]);
  });
  it('turns counts into chances: the counts themselves at temperature 1, count^(1/T) otherwise, always adding up to 1', () => {
    const next = [{ token: 'a', count: 4 }, { token: 'b', count: 1 }];
    expect(chancesOf(next, 1).map(c => c.chance)).toEqual([0.8, 0.2]);
    expect(chancesOf(next, 2)[0].chance).toBeCloseTo(2 / 3, 14); expect(chancesOf(next, 0.5)[0].chance).toBeCloseTo(16 / 17, 14);
    for (const t of [0.25, 0.5, 1, 2, 4]) expect(chancesOf([{ token: 'a', count: 3 }, { token: 'b', count: 2 }, { token: 'c', count: 7 }], t).reduce((s, c) => s + c.chance, 0)).toBeCloseTo(1, 14);
    // A wrong temperature (count × T, or count^T) would fail these.
    expect(chancesOf(next, 2)[0].chance).not.toBeCloseTo(0.8, 3); expect(chancesOf(next, 2)[0].chance).not.toBeCloseTo(16 / 17, 3);
  });
  it('picks the first token whose running total passes the draw', () => {
    const chances = chancesOf([{ token: 'a', count: 1 }, { token: 'b', count: 3 }], 1);
    expect([0, 0.2499, 0.25, 0.99].map(u => picked(chances, u).token)).toEqual(['a', 'a', 'b', 'b']);
  });
});

describe('ENG-GEN6: making a melody', () => {
  it('every step is a choice the model offered, with the draws of the seed, and the history is what was picked', () => {
    for (const order of [0, 1, 2]) for (let seed = 1; seed <= 20; seed++) {
      const model = counted(TUNES, order), made = make(model, order, 1, 12, seed), draws = mulberry32(seed);
      made.steps.forEach((s, k) => {
        const history = [...Array<string>(order).fill(START), ...made.notes.slice(0, k)];
        expect(s.context).toEqual(order ? history.slice(-order) : []); expect(s.chances).toEqual(chancesOf(model(history), 1)); expect(s.token).toBe(picked(s.chances, draws()).token);
      });
      expect(made.notes).toEqual(made.steps.filter(s => s.token !== END).map(s => s.token));
      expect(made.ended).toBe(made.steps.at(-1)!.token === END); if (!made.ended) expect(made.notes).toHaveLength(12);
    }
  });
  it('the same seed makes the same melody, and some other seed another', () => {
    const model = counted(TUNES, 1);
    expect(make(model, 1, 1, 12, 7)).toEqual(make(model, 1, 1, 12, 7));
    expect(Array.from({ length: 10 }, (_, s) => make(model, 1, 1, 12, s).notes.join(' ')).some(n => n !== make(model, 1, 1, 12, 0).notes.join(' '))).toBe(true);
  });
  it('a melody that looks back as far as the longest tune can only copy a tune', () => {
    const model = counted(TUNES, 5);
    for (let seed = 0; seed < 30; seed++) { const made = make(model, 5, 1, 12, seed); expect(made.ended).toBe(true); expect(reading(TUNES, made).copy).toBeGreaterThanOrEqual(0); }
  });
  it('keeps an opening as given, and throws on one the model has never seen', () => {
    const made = make(counted(TUNES, 2), 2, 1, 12, 3, ['Sol', 'Mi']); expect(made.notes.slice(0, 2)).toEqual(['Sol', 'Mi']);
    expect(() => make(counted(TUNES, 2), 2, 1, 12, 3, ['Re', 'Sol'])).toThrow(/never seen/);
  });
  it('a model is anything that gives the next chances: one that always ends makes an empty melody', () => {
    const ends: NextModel = () => [{ token: END, count: 1 }];
    expect(make(ends, 3, 1, 12, 1)).toEqual({ notes: [], steps: [{ context: [START, START, START], chances: [{ token: END, count: 1, chance: 1 }], token: END }], ended: true });
  });
  it('reads a melody: the tune it copies, and its longest run found in one tune', () => {
    const as = (notes: string, ended = true) => ({ notes: notes.split(' '), steps: [], ended });
    expect(reading(TUNES, as('Do Mi Sol Mi Do'))).toEqual({ copy: 1, longest: 5 });
    expect(reading(TUNES, as('Do Mi Sol Mi Do', false)).copy).toBe(-1);
    expect(reading(TUNES, as('Re Do Mi Sol Mi'))).toEqual({ copy: -1, longest: 4 });
  });
});

describe('ENG-GEN6: counting many melodies', () => {
  it('sorts every one of RUNS melodies into exactly one of copied, new and unfinished; the fitting ones end at a tune\'s length', () => {
    for (const order of [0, 1, 2, 3]) {
      const s = sequenceSummary(X, { order, temperature: 1 }, 1);
      expect(s.copies + s.fresh + s.unfinished).toBe(RUNS); expect(s.fits).toBeLessThanOrEqual(s.copies + s.fresh);
      let fits = 0, longest = 0;
      for (let k = 0; k < RUNS; k++) { const made = make(counted(TUNES, order), order, 1, 12, seedOf(1, 1000 + k)); if (made.ended && [5, 4].includes(made.notes.length)) fits++; longest += reading(TUNES, made).longest; }
      expect(s.fits).toBe(fits); expect(s.longest).toBeCloseTo(longest / RUNS, 12);
    }
  });
  it('a condition and an opening are passed on', () => {
    const tagged = sequenceSummary(X, { order: 1, temperature: 1, tag: '慢' }, 1);
    expect(tagged).toEqual({ copies: RUNS, fresh: 0, unfinished: 0, fits: RUNS, longest: 4 });
    expect(sequenceSummary(X, { order: 2, temperature: 1, opening: 0 }, 5)).toEqual(sequenceSummary(X, { order: 2, temperature: 1, opening: 0 }, 5));
  });
});

describe('ENG-GEN6: in a lesson', () => {
  it('a query gives the chance of a token after a context, and what the summary counts', () => {
    expect(sequenceQueryValue({ of: 'next-chance', tunes: TUNES, context: ['Do'], token: END, temperature: 1 })).toBe(0.6);
    expect(sequenceQueryValue({ of: 'next-chance', tunes: TUNES, context: [START], token: 'Sol', temperature: 1, tag: '慢' })).toBe(1);
    expect(() => sequenceQueryValue({ of: 'next-chance', tunes: TUNES, context: ['Re'], token: 'Sol', temperature: 1 })).toThrow(/never comes/);
    expect(() => sequenceQueryValue({ of: 'next-chance', tunes: TUNES, context: ['Do'], token: 'Re', temperature: 9 })).toThrow(/temperature/);
    expect(sequenceQueryValue({ of: 'sequence-end', explorer: X, way: { order: 1, temperature: 1 }, seed: 1, what: 'copies' })).toBe(sequenceSummary(X, { order: 1, temperature: 1 }, 1).copies);
    expect(() => sequenceQueryValue({ of: 'sequence-end', explorer: X, way: { order: 1, temperature: 1, tag: '慢', opening: 0 }, seed: 1, what: 'fits' })).toThrow(/opening is a tune of the tag/);
  });
  it('an explorer is sound, and what is wrong with one is said', () => {
    expect(melodyProblems(EXPLORER)).toEqual([]);
    expect(melodyProblems({ ...EXPLORER, tunes: [TUNES[0]] })).toContain('needs two to eight tunes of 3…16 notes, each with a label and a tag');
    expect(melodyProblems({ ...EXPLORER, tunes: [TUNES[0], { ...TUNES[1], notes: ['Do', END, 'Mi'] }] })).toContain('needs two to eight tunes of 3…16 notes, each with a label and a tag');
    expect(melodyProblems({ ...EXPLORER, orders: [1, 1] })).toContain('needs distinct orders');
    expect(melodyProblems({ ...EXPLORER, orders: [5] })).toContain('looks back 0…4 tokens');
    expect(melodyProblems({ ...EXPLORER, temperatures: [0] })).toContain('a temperature is 0.25…4');
    expect(melodyProblems({ ...EXPLORER, tunes: TUNES.map(t => ({ ...t, tag: '快' })) })).toContain('a condition needs two tags or more');
    expect(melodyProblems({ ...EXPLORER, openings: [7] })).toContain('an opening is one of the tunes');
    expect(melodyProblems({ ...EXPLORER, opening: 4 })).toContain('an opening of 0…8 notes, shorter than every tune');
  });
});
