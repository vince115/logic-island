import { readFileSync } from 'node:fs';
import { mostRight } from '@/lib/ml/transfer';
import { ends, keepingWins, marksOf, SIX_TABLES, specRow, STARTS } from '../tests/support/dl25-tables';

/*
 * The two tables of docs/curriculum/DL6D_CAPSTONE.md §2.1: six tables of rows, 16 starts each, four ways. It is not part of CI
 * (tests/dl25-facts.test.ts holds what the lesson says). Run it when the data, the rules or the transfer engine change:
 *   node --experimental-transform-types --no-warnings --import ./scripts/trials/register.mjs scripts/dl25-tables.ts
 *   ... scripts/dl25-tables.ts --check   (exit 1 if the spec says something else)
 */
const doc = readFileSync('docs/curriculum/DL6D_CAPSTONE.md', 'utf8'), lines: Record<'right' | 'cost', string[]> = { right: [], cost: [] };
for (const name of Object.keys(SIX_TABLES).sort()) {
  const rows = SIX_TABLES[name](), all = STARTS.map(seed => marksOf(ends(seed, rows).nets, rows)), calm = rows.held.filter(r => !r.t[0]).length;
  lines.right.push(`| ${name} | ${mostRight(rows)} ${specRow(all, 'right')}`); lines.cost.push(`| ${name} | ${calm} ${specRow(all, 'cost')}`);
  console.log(`${name}: the two that keep the backbone are always better: ${keepingWins(all)}`);
}
for (const by of ['right', 'cost'] as const) console.log(`\n${by}\n${lines[by].join('\n')}`);
const missing = [...lines.right, ...lines.cost].filter(l => !doc.includes(l));
console.log(missing.length ? `\nnot in the spec:\n${missing.join('\n')}` : '\nthe spec says the same');
if (process.argv.includes('--check') && missing.length) process.exit(1);
