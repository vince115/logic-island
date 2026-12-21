import type { RoundsExplorer } from '@/lib/agent/rounds';

/* A small world for AE `rounds` (AG10). The word list has three letters, so every score can be worked out by hand; evidence is written in capitals, which the list does not read. */
export const ROUNDS: RoundsExplorer = {
  view: 'rounds', id: 'fx', title: 'fixture', description: 'a small world', k: 1, base: 10, step: 5, reply: 4, perChar: 1,
  list: { dimensions: ['a', 'b', 'c'], words: { a: [1, 0, 0], b: [0, 1, 0], c: [0, 0, 1] } },
  tools: [
    { id: 'docs', kind: 'docs', label: 'documents', passages: [{ id: 'd1', title: '1', text: 'aaab ICE=7' }, { id: 'd2', title: '2', text: 'bbbc FEE=150' }, { id: 'd3', title: '3', text: 'cccb OLD=GATE' }, { id: 'd4', title: '4', text: 'bcbc' }] },
    { id: 'web', kind: 'web', label: 'pages', passages: [{ id: 'w1', title: '1', text: 'ccca NEW=STATION' }, { id: 'w2', title: '2', text: 'bbbb' }] },
    { id: 'table', kind: 'table', label: 'table', columns: ['N', 'F'], rows: [{ key: 'T3', cells: { N: '12', F: '2100' } }] },
  ],
  questions: [
    { id: 'ice', text: 'aaa', needs: [{ fact: 'ice', tool: 'docs', ask: ['aaa'], evidence: 'ICE=7', claim: 'ice 7' }] },
    { id: 'fee', text: 'ccc', needs: [{ fact: 'fee', tool: 'docs', ask: ['ccc', 'bbb'], evidence: 'FEE=150', claim: 'fee 150' }] },
    { id: 'seats', text: 'ab', needs: [{ fact: 'seats', tool: 'table', ask: ['T3/X', 'T3/N'], evidence: 'N：12', claim: '12 seats' }] },
    { id: 'total', text: 'abbc', needs: [{ fact: 'price', tool: 'table', ask: ['T3/F'], evidence: 'F：2100', claim: '2100' }, { fact: 'fee', tool: 'docs', ask: ['bbb'], evidence: 'FEE=150', claim: '150' }] },
    { id: 'meet', text: 'cca', needs: [{ fact: 'place', tool: 'web', ask: ['cca'], evidence: 'NEW=STATION', claim: 'station', guess: { text: 'old gate', says: 'OLD=GATE' } }] },
    { id: 'hello', text: 'aab', needs: [] },
    { id: 'driver', text: 'cbb', needs: [{ fact: 'driver', tool: 'docs', ask: ['cbb', 'bcc'], claim: 'a name' }] },
  ],
  settings: { rewrite: true, judge: true, route: 'pick', skip: 'self', most: 3 }, limits: [1, 2, 3], question: 'ice', switches: ['rewrite', 'judge', 'route', 'skip', 'most'],
};
