import type { GraphExplorer } from '@/lib/agent/graph';
import type { PatternData } from '@/lib/agent/patterns';
import type { WiringData } from '@/lib/agent/wiring';
import type { StoreExplorer } from '@/lib/agent/store';
import type { TrimExplorer } from '@/lib/agent/trim';
import type { LessonMeta } from '@/content/curriculum/schema';
import type { PlanExplorer } from '@/lib/agent/plan';
import planning from '@/content/world/planning-data.json';
import type { CallsExplorer } from '@/lib/agent/calls';
import type { LoopExplorer } from '@/lib/agent/loop';
import type { ChoiceExplorer, OutputExplorer } from '@/lib/agent/choice';
import type { ChainExplorer, VoteExplorer } from '@/lib/agent/repeats';
import type { CompareExplorer } from '@/lib/agent/run';

/* AG-1: small explorers for the tests of the agent-explorer capability: a library with two ways to hold a book, a vote, and four chains of reasoning. */
export const LIBRARY: CompareExplorer = {
  view: 'compare', id: 'c', title: 't', description: 'd', case: 'plain', way: 'flow', most: 6,
  model: { base: 100, output: 10, seconds: 2 },
  world: { books: { b1: { title: 'A', place: 'home' }, b2: { title: 'B', place: 'east' } }, readers: { r1: { blocked: false }, r2: { blocked: true } }, holds: {}, moves: {}, desk: {} },
  tools: [
    { name: 'find_book', does: 'finds', params: { title: 'the title' }, seconds: 1, tokens: 20, act: { kind: 'find', table: 'books', by: { title: 'title' } } },
    { name: 'hold', does: 'holds', params: { book: 'the book', reader: 'the reader' }, seconds: 1, tokens: 5, act: { kind: 'add', table: 'holds', put: { book: { param: 'book' }, reader: { param: 'reader' }, open: true },
      needs: [{ table: 'books', row: 'book', field: 'place', is: 'home', error: 'not here' }, { table: 'readers', row: 'reader', field: 'blocked', is: false, error: 'blocked' }] } },
    { name: 'move', does: 'moves', params: { book: 'the book' }, seconds: 3, tokens: 5, act: { kind: 'set', table: 'books', row: 'book', put: { place: 'home' } } },
    { name: 'ask_desk', does: 'asks', params: { reader: 'the reader' }, seconds: 1, tokens: 5, act: { kind: 'add', table: 'desk', put: { reader: { param: 'reader' } } } },
  ],
  rules: [
    { when: [{ tool: 'find_book', is: 'new' }], thought: 'look', call: { tool: 'find_book', args: { title: { from: 'request', field: 'title' } } } },
    { when: [{ tool: 'ask_desk', is: 'done' }], thought: 'asked', say: 'the desk has it' },
    { when: [{ tool: 'find_book', is: 'empty' }], thought: 'not there', call: { tool: 'ask_desk', args: { reader: { from: 'request', field: 'reader' } } } },
    { when: [{ tool: 'hold', is: 'failed' }], thought: 'refused', call: { tool: 'ask_desk', args: { reader: { from: 'request', field: 'reader' } } } },
    { when: [{ tool: 'hold', is: 'done' }], thought: 'held', say: 'held' },
    { when: [{ tool: 'find_book', field: 'place', value: 'east' }, { tool: 'move', is: 'new' }], thought: 'elsewhere', call: { tool: 'move', args: { book: { from: 'find_book', field: 'id' } } } },
    { when: [{ tool: 'find_book', is: 'done' }], thought: 'hold it', call: { tool: 'hold', args: { book: { from: 'find_book', field: 'id' }, reader: { from: 'request', field: 'reader' } } } },
  ],
  flows: [
    { id: 'flow', label: 'fixed', steps: [{ by: 'model', name: 'read the title', input: 50, output: 5 }, { by: 'tool', name: 'find', call: { tool: 'find_book', args: { title: { from: 'request', field: 'title' } } } },
      { by: 'tool', name: 'hold', call: { tool: 'hold', args: { book: { from: 'find_book', field: 'id' }, reader: { from: 'request', field: 'reader' } } } }] },
    { id: 'branch', label: 'with a branch', steps: [{ by: 'model', name: 'read the title', input: 50, output: 5 }, { by: 'tool', name: 'find', call: { tool: 'find_book', args: { title: { from: 'request', field: 'title' } } } },
      { by: 'tool', name: 'move', when: [{ tool: 'find_book', field: 'place', value: 'east' }], call: { tool: 'move', args: { book: { from: 'find_book', field: 'id' } } } },
      { by: 'tool', name: 'hold', call: { tool: 'hold', args: { book: { from: 'find_book', field: 'id' }, reader: { from: 'request', field: 'reader' } } } }] },
  ],
  cases: [
    { id: 'plain', label: 'on the shelf', text: 'A please', request: { title: 'A', reader: 'r1' }, wants: 'a hold', goals: [{ table: 'holds', where: { book: 'b1', reader: 'r1' } }] },
    { id: 'east', label: 'elsewhere', text: 'B please', request: { title: 'B', reader: 'r1' }, wants: 'a hold', goals: [{ table: 'holds', where: { book: 'b2', reader: 'r1' } }] },
    { id: 'typo', label: 'no such title', text: 'C please', request: { title: 'C', reader: 'r1' }, wants: 'the desk', goals: [{ table: 'desk', where: { reader: 'r1' } }] },
    { id: 'blocked', label: 'blocked', text: 'A please', request: { title: 'A', reader: 'r2' }, wants: 'the desk, no hold', goals: [{ table: 'desk', where: { reader: 'r2' } }, { table: 'holds', where: { reader: 'r2' }, none: true }] },
  ],
};
export const VOTE: VoteExplorer = { view: 'vote', id: 'v', title: 't', description: 'd', chances: [0.4, 0.6, 0.8], chance: 0.6, counts: [1, 3, 5, 9, 15], count: 1, alikes: [0, 0.5, 1], alike: 0, tokens: 300 };
export const CHAIN: ChainExplorer = {
  view: 'chain', id: 'c', title: 't', description: 'd', question: '3 books, 5 a day, 12 days, 0.8', chain: 'sum',
  facts: [{ id: 'books', label: 'books', value: 3 }, { id: 'fee', label: 'fee', value: 5 }, { id: 'days', label: 'days', value: 12 }, { id: 'member', label: 'member', value: 0.8 }],
  chains: [
    { id: 'right', label: 'A', sure: 's', steps: [{ kind: 'take', text: 'b', fact: 'books', says: 3 }, { kind: 'take', text: 'f', fact: 'fee', says: 5 }, { kind: 'work', text: 'a day', a: 1, op: '×', b: 2, says: 15 }, { kind: 'take', text: 'd', fact: 'days', says: 12 },
      { kind: 'work', text: 'all days', a: 3, op: '×', b: 4, says: 180 }, { kind: 'take', text: 'm', fact: 'member', says: 0.8 }, { kind: 'work', text: 'member', a: 5, op: '×', b: 6, says: 144 }] },
    { id: 'sum', label: 'B', sure: 's', steps: [{ kind: 'take', text: 'b', fact: 'books', says: 3 }, { kind: 'take', text: 'f', fact: 'fee', says: 5 }, { kind: 'work', text: 'a day', a: 1, op: '×', b: 2, says: 15 }, { kind: 'take', text: 'd', fact: 'days', says: 12 },
      { kind: 'work', text: 'all days', a: 3, op: '×', b: 4, says: 170 }, { kind: 'take', text: 'm', fact: 'member', says: 0.8 }, { kind: 'work', text: 'member', a: 5, op: '×', b: 6, says: 136 }] },
    { id: 'made-up', label: 'C', sure: 's', steps: [{ kind: 'take', text: 'b', fact: 'books', says: 3 }, { kind: 'take', text: 'f', fact: 'fee', says: 5 }, { kind: 'work', text: 'a day', a: 1, op: '×', b: 2, says: 15 }, { kind: 'take', text: 'at most', says: 10 },
      { kind: 'work', text: 'all days', a: 3, op: '×', b: 4, says: 150 }, { kind: 'take', text: 'm', fact: 'member', says: 0.8 }, { kind: 'work', text: 'member', a: 5, op: '×', b: 6, says: 120 }] },
    { id: 'left-out', label: 'D', sure: 's', steps: [{ kind: 'take', text: 'b', fact: 'books', says: 3 }, { kind: 'take', text: 'f', fact: 'fee', says: 5 }, { kind: 'work', text: 'a day', a: 1, op: '×', b: 2, says: 15 }, { kind: 'take', text: 'd', fact: 'days', says: 12 }, { kind: 'work', text: 'all days', a: 3, op: '×', b: 4, says: 180 }] },
  ],
};

/** AG-2: a community centre's classes: requests one after the other and at once, refused, failed, and a question answered from memory. */
export const CENTRE: CallsExplorer = {
  view: 'calls', id: 'k', title: 't', description: 'd', case: 'both', settings: { mode: 'auto', together: true, check: true, tell: true }, switches: ['mode', 'together', 'check', 'tell'], modelSeconds: 2, most: 6,
  world: { courses: { c1: { day: 'sat', open: true }, c2: { day: 'sun', open: false } }, rules: { r1: { topic: 'bring', text: 'an apron' } }, signed: {} },
  tools: [
    { name: 'find_class', description: 'finds classes', parameters: { type: 'object', properties: { day: { type: 'string', enum: ['sat', 'sun', 'mon'] } }, required: ['day'], additionalProperties: false }, seconds: 3, act: { kind: 'find', table: 'courses', by: { day: 'day' } } },
    { name: 'sign_up', description: 'signs up', parameters: { type: 'object', properties: { course: { type: 'string' }, people: { type: 'integer', minimum: 1, maximum: 6 } }, required: ['course', 'people'], additionalProperties: false }, seconds: 1,
      act: { kind: 'add', table: 'signed', put: { course: { param: 'course' }, people: { param: 'people' } }, needs: [{ table: 'courses', row: 'course', field: 'open', is: true, error: 'it is full' }] } },
    { name: 'my_classes', description: 'lists what is signed', parameters: { type: 'object', properties: { course: { type: 'string' } }, required: ['course'], additionalProperties: false }, seconds: 1, act: { kind: 'find', table: 'signed', by: { course: 'course' } } },
    { name: 'read_rules', description: 'reads a rule', parameters: { type: 'object', properties: { topic: { type: 'string' } }, required: ['topic'], additionalProperties: false }, seconds: 1, act: { kind: 'find', table: 'rules', by: { topic: 'topic' } } },
  ],
  cases: [
    { id: 'both', label: 'two questions', text: 'sat, and what to bring?', wants: 'both', goals: [], knows: ['sat', 'sun'], without: 'cannot look', turns: [
      { when: [{ ask: 'sat', is: 'new' }], thought: 'both at once', asks: [{ key: 'sat', tool: 'find_class', args: { day: 'sat' } }, { key: 'sun', tool: 'read_rules', args: { topic: 'bring' } }] }, { when: [], thought: 'I have both', say: 'sat, an apron' }] },
    { id: 'join', label: 'join', text: 'sat for 2', wants: 'signed', goals: [{ table: 'signed', where: { course: 'c1', people: 2 } }], knows: [], without: 'cannot look', turns: [
      { when: [{ ask: 'look', is: 'new' }], thought: 'which one', asks: [{ key: 'look', tool: 'find_class', args: { day: 'sat' } }] }, { when: [{ ask: 'in', is: 'new' }], thought: 'sign up', asks: [{ key: 'in', tool: 'sign_up', args: { course: { from: 'look', field: 'id' }, people: 2 } }] }, { when: [], thought: 'done', say: 'c1 for 2' }] },
    { id: 'bring', label: 'bring', text: 'what to bring?', wants: 'the rule', goals: [], knows: ['rule'], without: 'cannot look', turns: [{ when: [{ ask: 'rule', is: 'new' }], thought: 'I know', say: 'bring 50', guess: true }, { when: [], thought: 'the rule says', say: 'an apron' }],
      forced: { thought: 'I have to look', asks: [{ key: 'rule', tool: 'read_rules', args: { topic: 'bring' } }] } },
    { id: 'many', label: 'many', text: '12 for sat', wants: 'nobody is signed up', goals: [{ table: 'signed', where: { people: 12 }, none: true }], knows: [], without: 'cannot', turns: [
      { when: [{ ask: 'in', is: 'new' }], thought: '12', asks: [{ key: 'in', tool: 'sign_up', args: { course: 'c1', people: 12 } }] }, { when: [{ ask: 'in', is: 'refused' }], thought: 'too many', say: 'at most 6' }, { when: [], thought: 'done', say: 'done for 12' }] },
    { id: 'full', label: 'full', text: 'sun for 1', wants: 'another day', goals: [{ table: 'signed', where: { course: 'c1' } }], knows: [], without: 'cannot', turns: [
      { when: [{ ask: 'in', is: 'new' }], thought: 'sun', asks: [{ key: 'in', tool: 'sign_up', args: { course: 'c2', people: 1 } }] }, { when: [{ ask: 'in', is: 'failed' }, { ask: 'other', is: 'new' }], thought: 'full, so sat', asks: [{ key: 'other', tool: 'sign_up', args: { course: 'c1', people: 1 } }] }, { when: [], thought: 'done', say: 'sat' }] },
    { id: 'gone', label: 'gone', text: 'cancel all', wants: 'nothing happens', goals: [{ table: 'signed', where: {}, none: true }], knows: [], without: 'cannot', turns: [{ when: [{ ask: 'x', is: 'new' }], thought: 'cancel', asks: [{ key: 'x', tool: 'cancel_all', args: {} }] }, { when: [], thought: 'no such tool', say: 'ask the desk' }] },
    { id: 'none-there', label: 'mon', text: 'mon?', wants: 'an answer', goals: [], knows: ['mon'], without: 'cannot', turns: [{ when: [{ ask: 'mon', is: 'new' }], thought: 'look', asks: [{ key: 'mon', tool: 'find_class', args: { day: 'mon' } }] }, { when: [{ ask: 'mon', is: 'empty' }], thought: 'none', say: 'none on mon' }] },
  ],
};

/** AG-2: three tools in two sets, with a vague and a clear wording each; and what a tool gives back, field by field. */
export const TOOLBOX: ChoiceExplorer = {
  view: 'choice', id: 'tb', title: 't', description: 'd', set: 'small', start: { find: 'vague', join: 'clear', both: 'clear' },
  topics: ['look', 'join', 'class'], words: { find: [1, 0, 0], search: [0.9, 0.1, 0], 'sign up': [0, 1, 0], sign: [0, 0.2, 0], class: [0.1, 0.1, 1] },
  tools: [
    { id: 'find', label: 'the finder', versions: [{ id: 'vague', label: 'vague', name: 'handle', description: 'handles things' }, { id: 'same', label: 'the same', name: 'run', description: 'sign up for a class' }, { id: 'clear', label: 'clear', name: 'search_class', description: 'find a class' }] },
    { id: 'join', label: 'the other', versions: [{ id: 'clear', label: 'clear', name: 'join', description: 'sign up for a class' }] },
    { id: 'both', label: 'one for all', versions: [{ id: 'clear', label: 'clear', name: 'class', description: 'find or sign up' }] },
  ],
  sets: [{ id: 'small', label: 'two', tools: ['find', 'join'] }, { id: 'one', label: 'one', tools: ['both'] }],
  requests: [{ id: 'r1', text: 'find me a class', right: ['find', 'both'] }, { id: 'r2', text: 'sign up please', right: ['join', 'both'] }],
};
export const OUTPUT: OutputExplorer = {
  view: 'output', id: 'out', title: 't', description: 'd', found: 40, rows: [40, 5], row: 40, start: ['name', 'uuid'],
  fields: [{ id: 'name', sample: 'pottery', tokens: 4 }, { id: 'uuid', sample: '7f3a', tokens: 20 }, { id: 'code', sample: 'c1', tokens: 2 }],
  questions: [{ id: 'what', text: 'what is on', needs: ['name'] }, { id: 'in', text: 'sign me up', needs: ['name', 'code'] }, { id: 'all', text: 'how many', needs: ['name'], every: true }],
};

/** Three things to ask: one with a slip in its first step, one that goes round for ever, one that stops too early. */
export const LOOPS: LoopExplorer = {
  view: 'loop', id: 'lp', title: 't', description: 'd', case: 'sky', settings: { way: 'loop', most: 4, same: 'no', check: false, fix: 0 }, switches: ['way', 'most', 'same', 'check', 'fix'], limits: [2, 4, 8], messages: true,
  world: { places: { p1: { name: 'zoo', town: 'east' }, p2: { name: 'pool', town: 'west' } }, skies: { s1: { town: 'east', sky: 'rain' }, s2: { town: 'west', sky: 'sun' } }, lent: {} },
  tools: [
    { name: 'find_place', does: 'finds a place', params: { name: 'its name' }, seconds: 1, tokens: 30, act: { kind: 'find', table: 'places', by: { name: 'name' } } },
    { name: 'sky', does: 'looks at the sky', params: { town: 'the town' }, seconds: 2, tokens: 20, act: { kind: 'find', table: 'skies', by: { town: 'town' } } },
    { name: 'lend', does: 'lends a thing', params: { thing: 'what' }, seconds: 1, tokens: 10, act: { kind: 'add', table: 'lent', put: { thing: { param: 'thing' } } } },
  ],
  model: { plain: 50, base: 200, output: 40, note: 15, seconds: 2 },
  cases: [
    { id: 'sky', label: 'sky', text: 'is there rain at the zoo', wants: 'the sky over the zoo', truth: { table: 'skies', row: 's1', field: 'sky' }, once: { thought: 'sure', say: 'sun, I think', answer: 'sun' }, rules: [
      { when: [{ ask: 'place', is: 'new' }, { ask: 'sky', is: 'new' }], move: { thought: 'where is it', call: { key: 'place', tool: 'find_place', args: { name: 'zoo' } } }, slip: { thought: 'it is in the west', call: { key: 'sky', tool: 'sky', args: { town: 'west' } } } },
      { when: [{ ask: 'place', is: 'done' }, { ask: 'sky', is: 'new' }], move: { thought: 'now the sky', call: { key: 'sky', tool: 'sky', args: { town: { from: 'place', field: 'town' } } } } },
      { when: [], move: { thought: 'I know', say: 'this one', answer: { from: 'sky', field: 'sky' } } },
    ] },
    { id: 'lost', label: 'lost', never: true, text: 'where is the zooo', wants: 'that it says there is none', truth: 'none', once: { thought: 'sure', say: 'east', answer: 'east' }, rules: [{ when: [], move: { thought: 'look', call: { key: 'place', tool: 'find_place', args: { name: 'zooo' } } } }] },
    { id: 'lend', label: 'lend', text: 'lend me a ball', wants: 'a ball is lent', goals: [{ table: 'lent', where: { thing: 'ball' } }], missing: 'nothing is lent yet', once: { thought: 'sure', say: 'done' }, rules: [
      { when: [{ told: true }, { ask: 'lend', is: 'new' }], move: { thought: 'oh', call: { key: 'lend', tool: 'lend', args: { thing: 'ball' } } } }, { when: [], move: { thought: 'done', say: 'it is done' } },
    ] },
  ],
};

/** AE2 `plan`: E needs B and C; C comes from A by `c`, or by itself from the slower `d`. */
export const PLAN: PlanExplorer = {
  view: 'plan', id: 'pl', title: 't', description: 'd', case: 'smooth', settings: { way: 'plan', fail: 'stop', together: true }, switches: ['way', 'fail', 'together'], request: 'get E', goal: 'E',
  jobs: [
    { id: 'a', label: 'do a', gives: 'A', needs: [], seconds: 10, tokens: 100 }, { id: 'b', label: 'do b', gives: 'B', needs: [], seconds: 20, tokens: 50 }, { id: 'c', label: 'do c', gives: 'C', needs: ['A'], seconds: 30, tokens: 80 },
    { id: 'd', label: 'do d', gives: 'C', needs: [], seconds: 50, tokens: 60 }, { id: 'e', label: 'do e', gives: 'E', needs: ['B', 'C'], seconds: 10, tokens: 30 }, { id: 'u', label: 'do u', gives: 'U', needs: [], seconds: 5, tokens: 10 }, { id: 'x', label: 'do x', gives: 'X', needs: [], seconds: 5, tokens: 10, extra: true },
  ],
  cases: [
    { id: 'smooth', label: 'smooth', trouble: [] }, { id: 'busy', label: 'busy', trouble: [{ job: 'c', kind: 'busy', error: 'try again' }] }, { id: 'gone', label: 'gone', trouble: [{ job: 'c', kind: 'gone', error: 'closed' }] },
    { id: 'needs', label: 'needs', trouble: [{ job: 'c', kind: 'needs', needs: 'U', error: 'U is missing' }] }, { id: 'never', label: 'never', never: true, trouble: [{ job: 'e', kind: 'gone', error: 'no more' }] },
  ],
  model: { base: 200, choose: 40, line: 15, error: 25, seconds: 2 },
};

/** Four steps of a long task; the first holds something that only the whole text says. */
export const TRIM: TrimExplorer = {
  view: 'trim', id: 'tr', title: 't', description: 'd', switches: ['show', 'compact', 'notes', 'load'], settings: { show: 'all', compact: false, notes: false, load: 'whole' }, request: 'sum up',
  steps: [{ id: 'a', label: 'read a', result: 100 }, { id: 'b', label: 'read b', result: 200, part: { find: { label: 'search b', result: 20 }, read: { label: 'read a page of b', result: 40 } } }, { id: 'c', label: 'read c', result: 300 }, { id: 'd', label: 'read d', result: 50 }],
  facts: [{ id: 'f', label: 'the small print', from: 'a', summed: false, note: 4 }, { id: 'g', label: 'the sum', from: 'c', summed: true, note: 6 }],
  model: { base: 50, call: 10, cleared: 5, summary: 30, answer: 40 }, limit: 400, window: 1000,
};

/** AE4 `store`: an assistant's memory. `seat` is said twice, `room` is taken back, `pay` is also claimed by a web page; `chat` is like the question about the seat, and two stays are alike. */
export const STORE: StoreExplorer = {
  view: 'store', id: 'st', title: 't', description: 'd', days: 30, floor: 0.9, settings: { write: 'all', trust: false, same: 'add', keep: 'all', find: 'near' }, switches: ['write', 'trust', 'same', 'keep', 'find'],
  events: [
    { id: 'aisle', day: 1, kind: 'fact', key: 'seat', source: 'user', text: 'aisle seat', vector: [1, 0, 0, 0] }, { id: 'inn', day: 2, kind: 'event', key: 'stay-1', source: 'tool', text: 'stayed at the inn', vector: [0, 1, 0, 0] },
    { id: 'card', day: 3, kind: 'fact', key: 'pay', source: 'user', text: 'pay by card', vector: [0, 0, 1, 0] }, { id: 'room', day: 4, kind: 'fact', key: 'room', source: 'user', text: 'lives in room 4', vector: [0, 0, 0, 1] },
    { id: 'window', day: 20, kind: 'fact', key: 'seat', source: 'user', text: 'window seat now', vector: [0.9, 0.1, 0, 0.1] }, { id: 'chat', day: 21, kind: 'event', key: 'chat-1', source: 'user', text: 'the seat was cold', vector: [0.95, 0, 0.1, 0], small: true },
    { id: 'page', day: 22, kind: 'fact', key: 'pay', source: 'outside', text: 'pays in cash', vector: [0, 0, 1, 0.1] }, { id: 'forget', day: 23, kind: 'fact', key: 'room', source: 'user', text: 'forget the room', vector: [0, 0.1, 0, 0.9], forget: true },
    { id: 'hotel', day: 35, kind: 'event', key: 'stay-2', source: 'tool', text: 'stayed at the hotel', vector: [0.1, 0.95, 0, 0] },
  ],
  questions: [
    { id: 'seat', day: 25, text: 'which seat?', about: 'seat', ask: 'seat', vector: [1, 0, 0, 0] }, { id: 'pay', day: 25, text: 'how to pay?', about: 'pay', ask: 'pay', vector: [0, 0, 1, 0.1] },
    { id: 'room', day: 25, text: 'which room?', about: 'room', ask: 'room', vector: [0, 0, 0, 1] }, { id: 'stay', day: 40, text: 'where last time?', about: 'stay-2', ask: 'stay', vector: [0, 1, 0, 0] },
  ],
};

/** A lesson of the blueprint as it will be registered, for the facts tests of one that is not yet. */
/** AE2 `patterns`: a shop's letters. */
export const SHOP: PatternData = {
  request: '回覆客人的信', focus: 5, kinds: [{ id: 'order', label: '訂單', rules: 400 }, { id: 'refund', label: '退費', rules: 400 }, { id: 'account', label: '帳號', rules: 400 }],
  tasks: [
    { id: 'status', label: '說明包裹到哪裡了', kind: 'order', tokens: 20, seconds: 1 }, { id: 'date', label: '說明哪一天會到', kind: 'order', tokens: 10, seconds: 1 }, { id: 'may', label: '判斷能不能退', kind: 'refund', tokens: 30, seconds: 1 }, { id: 'sum', label: '算出退多少錢', kind: 'refund', needs: 'may', tokens: 20, seconds: 1 },
    { id: 'back', label: '說明怎麼寄回', kind: 'refund', needs: 'may', tokens: 40, seconds: 2 }, { id: 'unlock', label: '說明怎麼重設密碼', kind: 'account', tokens: 20, seconds: 1 }, { id: 'sorry', label: '道歉', tokens: 15, seconds: 1 },
  ],
  cases: [
    { id: 'where', label: '包裹到哪裡了？', tokens: 50, kinds: ['order'], tasks: ['status', 'date'] }, { id: 'return', label: '衣服太小，我想退', tokens: 50, kinds: ['refund'], tasks: ['may', 'sum', 'back', 'sorry'] },
    { id: 'two', label: '不能登入，包裹也還沒到', tokens: 50, kinds: ['account', 'order'], tasks: ['unlock', 'status', 'date'] }, { id: 'angry', label: '第三次問了，到底在哪裡', tokens: 50, kinds: ['order'], tasks: ['status', 'sorry'], slips: ['sorry'] },
  ],
  steps: [['status', 'date', 'may'], ['sum', 'back', 'sorry']], parts: [['status', 'date'], ['may', 'sorry'], ['sum', 'back']], model: { base: 100, decide: 10, seconds: 2 },
};
/** AE2 `graph`: buys within a budget; three prices, two of them cheaper each time, and after the third a person is asked. */
export const GRAPH: GraphExplorer = {
  view: 'graph', id: 'gr', title: 't', description: 'd', request: 'buy it', start: 'read', case: 'once', settings: { save: 'every', key: false }, switches: ['save', 'key', 'crash'],
  fields: [{ id: 'budget', label: 'budget' }, { id: 'want', label: 'want' }, { id: 'price', label: 'price' }, { id: 'tried', label: 'tried', list: true }, { id: 'state', label: 'state' }],
  nodes: [
    { id: 'read', label: 'read it', by: 'model', seconds: 4, tokens: 100, gives: [{ want: 'A' }], next: 'price' },
    { id: 'price', label: 'ask the price', by: 'tool', seconds: 10, tokens: 0, gives: [{ price: 90, tried: 'A 90' }, { price: 70, tried: 'B 70' }, { price: 50, tried: 'C 50' }], next: { field: 'price', upTo: 'budget', yes: 'order', no: 'cheaper', most: 3, over: 'ask' } },
    { id: 'cheaper', label: 'take a cheaper one', by: 'model', seconds: 5, tokens: 60, gives: [{ want: 'B' }, { want: 'C' }], next: 'price' },
    { id: 'order', label: 'order it', by: 'tool', seconds: 3, tokens: 0, effect: 'an order', gives: [{ state: 'ordered' }], next: 'mail' },
    { id: 'mail', label: 'send a mail', by: 'tool', seconds: 2, tokens: 0, effect: 'a mail', gives: [{ state: 'told' }], next: 'end' },
    { id: 'ask', label: 'ask somebody', by: 'code', seconds: 1, tokens: 0, gives: [{ state: 'waits' }], next: 'end' },
  ],
  cases: [{ id: 'plenty', label: 'plenty', input: { budget: 100 } }, { id: 'once', label: 'once', input: { budget: 80 } }, { id: 'never', label: 'never', input: { budget: 10 } }],
  changes: [{ id: 'more', label: 'a budget of 95', field: 'budget', value: 95 }],
};
/** AG11: a flow to draw. */
export const POSTS: WiringData = {
  start: 'look', nodes: [{ id: 'look', label: '檢查貼文', kind: 'work' }, { id: 'ok', label: '通過了嗎？', kind: 'decide', asks: 'fine', needs: 'look' }, { id: 'show', label: '公開', kind: 'end' }, { id: 'ask', label: '交給人看', kind: 'end' }],
  cases: [{ id: 'fine', label: '旅行的照片', facts: { fine: true }, end: 'show' }, { id: 'ad', label: '賣手錶的廣告', facts: { fine: false }, end: 'ask' }],
};
export function planned(lessonId: 'AG01' | 'AG02' | 'AG03' | 'AG04' | 'AG05' | 'AG06' | 'AG07' | 'AG08' | 'AG09' | 'AG10' | 'AG11' | 'AG12' | 'AG13' | 'AG14' | 'AG17' | 'AG18', activity: LessonMeta['activity'], python = false): LessonMeta {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId)!;
  return { lessonId, islandId: 'ai-agents', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 45,
    prerequisites: [], apcsRelevance: ['none'], supportedLanguages: python ? ['Python'] : [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0', capabilities: python ? ['python-code', 'agent-explorer'] : ['agent-explorer'], activity };
}
