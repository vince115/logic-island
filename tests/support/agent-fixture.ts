import type { LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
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

/** A lesson of the blueprint as it will be registered, for the facts tests of one that is not yet. */
export function planned(lessonId: 'AG01' | 'AG02', activity: LessonMeta['activity']): LessonMeta {
  const b = planning.plannedLessons.find(l => l.lessonId === lessonId)!;
  return { lessonId, islandId: 'ai-agents', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 45,
    prerequisites: [], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0', capabilities: ['agent-explorer'], activity };
}
