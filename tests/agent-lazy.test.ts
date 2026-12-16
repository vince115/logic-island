import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { clientParts } from './support/client-parts';

/*
 * AG-1: every lesson page carries agent-lazy.tsx, so the agent explorers are behind one entry, as the machine learning ones are (tests/ml-lazy.test.ts):
 * a new one goes into agent-entry.tsx, and the lessons without one load nothing of it.
 */
const PAGE = 'src/app/curriculum/[slug]/page.tsx', DIR = 'src/components/curriculum/', LAZY = `${DIR}agent-lazy.tsx`, ENTRY = `${DIR}agent-entry.tsx`;
const code = (file: string) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const modules = (file: string) => [...code(file).matchAll(/(?:from|import\(|import)\s*'([^']+)'/g)].map(m => m[1]);
const sheets = (file: string) => modules(file).filter(m => m.endsWith('.module.css'));
const explorers = () => [...code(ENTRY).matchAll(/import\('\.\/([a-z-]+)'\)/g)].map(m => `${DIR}${m[1]}.tsx`);

describe('the agent explorers behind one lazy entry', () => {
  it('agent-lazy.tsx has one dynamic(), for agent-entry, and says that the part is on its way', () => {
    expect(modules(LAZY)).toEqual(['next/dynamic', './part-boundary', './db-activities.module.css', './llm-explorer.module.css', './agent-entry']);
    expect([...code(LAZY).matchAll(/\bdynamic\(/g)]).toHaveLength(1); expect(code(LAZY)).toContain('正在載入…');
  });
  it('no lesson page carries an explorer or an engine', () => {
    const parts = clientParts(PAGE, file => file.startsWith('src/lib/agent/') || file === ENTRY || explorers().includes(file));
    expect([...parts].flatMap(([, path]) => path ? [path.join(' → ')] : [])).toEqual([]); expect([...parts.keys()]).toContain(LAZY);
    expect(explorers().length).toBeGreaterThanOrEqual(2);
    for (const file of explorers()) expect([...clientParts(file, f => f.startsWith('src/lib/agent/')).values()][0], file).toBeDefined();
  });
  it('nobody goes past the entry', () => {
    for (const f of readdirSync(DIR).filter(f => f.endsWith('.tsx'))) if (`${DIR}${f}` !== LAZY) expect(code(`${DIR}${f}`).replace(/^import type .*$/gm, ''), f).not.toMatch(/'\.\/agent-entry'/);
    for (const name of ['lesson-page.tsx', 'database-lesson.tsx', 'agent-lesson.tsx']) expect(code(`${DIR}${name}`), name).not.toMatch(/from '\.\/(run-explorer|repeats-explorer|agent-exercise)'/);
  });
  it('the page links every style sheet they use, in the order of the language explorers', () => {
    const linked = ['./curriculum.module.css', ...sheets(LAZY)]; expect(sheets(`${DIR}llm-lazy.tsx`)).toEqual(sheets(LAZY));
    for (const file of [...explorers(), `${DIR}agent-exercise.tsx`]) expect(sheets(file), file).toEqual(linked.filter(s => sheets(file).includes(s)));
  });
});

/* The schema, which every lesson page loads, imports src/lib/agent/lesson.ts: the build leaves the engines out only while no module does any work when it is loaded (tests/ml-lazy.test.ts, ENG-ML7c). */
it.each(readdirSync('src/lib/agent'))('src/lib/agent/%s does nothing when it is loaded', f => {
  const file = ts.createSourceFile(f, readFileSync(`src/lib/agent/${f}`, 'utf8'), ts.ScriptTarget.Latest, true), found: string[] = [];
  const visit = (n: ts.Node) => { if (ts.isFunctionLike(n) || ts.isTypeNode(n)) return; if (ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isTaggedTemplateExpression(n)) found.push(n.getText().slice(0, 60)); ts.forEachChild(n, visit); };
  visit(file); expect(found).toEqual([]);
});
