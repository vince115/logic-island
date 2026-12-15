import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * ENG-ML4a: the initial JavaScript of every lesson page carries ml-lazy.tsx, so a dynamic() or an import added there is
 * paid for by the hundreds of lessons that have nothing to do with machine learning. New explorers go in ml-entry.tsx.
 */
const read = (name: string) => readFileSync(`src/components/curriculum/${name}`, 'utf8');
describe('the machine learning explorers behind one lazy entry', () => {
  it('ml-lazy.tsx imports next/dynamic and loads ml-entry, nothing else', () => {
    const modules = [...read('ml-lazy.tsx').matchAll(/(?:from|import\()\s*'([^']+)'/g)].map(m => m[1]);
    // PART-FAILURE: and the boundary that every separately loaded part of a lesson has, which the page carries anyway.
    expect(modules).toEqual(['next/dynamic', './part-boundary', './ml-entry']);
  });
  it('every style sheet of an explorer comes with the entry, so that the page links it', () => {
    const sheets = (name: string) => [...read(name).matchAll(/from '(\.\/[a-z-]+\.module\.css)'|import '(\.\/[a-z-]+\.module\.css)'/g)].map(m => m[1] ?? m[2]);
    const explorers = [...read('ml-entry.tsx').matchAll(/import\('\.\/([a-z-]+)'\)/g)].map(m => `${m[1]}.tsx`);
    expect(explorers.length).toBeGreaterThanOrEqual(6);
    // The lesson page itself links the last one.
    const linked = new Set([...sheets('ml-entry.tsx'), ...sheets('ml-exercise.tsx'), './curriculum.module.css']);
    for (const name of [...explorers, 'ml-parts.tsx', 'ml-plane.tsx']) for (const sheet of sheets(name)) expect(linked.has(sheet), `${name}: ${sheet}`).toBe(true);
  });
  it('no page imports the entry or an explorer past it', () => {
    for (const name of ['lesson-page.tsx', 'database-lesson.tsx', 'ml-lesson.tsx']) {
      expect(read(name), name).not.toMatch(/from '\.\/(ml-entry|ml-exercise|ml-parts|ml-plane|[a-z]+-explorer)'/);
    }
  });
});

/*
 * ENG-ML7c: the schema, which every lesson page loads, imports src/lib/ml/lesson.ts. The build leaves out the engine
 * behind it only while no module does any work when it is loaded: one table computed at the top of pca.ts brought 47 kB
 * of the engine to all 388 lessons. A table is written out, or computed by a function when it is asked for.
 */
describe('the machine learning engine does nothing when it is loaded', () => {
  /** The calls a module makes when it is loaded (not those inside its functions); an empty cache is not work. */
  const work = (name: string, text: string) => {
    const file = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true), found: string[] = [];
    const visit = (n: ts.Node) => {
      if (ts.isFunctionLike(n) || ts.isTypeNode(n)) return;
      if (ts.isCallExpression(n) || ts.isTaggedTemplateExpression(n) || ts.isNewExpression(n) && !(/^(Weak)?(Map|Set)$/.test(n.expression.getText()) && !n.arguments?.length)) found.push(`${name}: ${n.getText().slice(0, 60)}`);
      ts.forEachChild(n, visit);
    };
    visit(file);
    return found;
  };
  it('tells work from declarations', () => {
    expect(work('a.ts', 'const a = (() => [1].map(x => x))(); export const b = [1, 2].map(x => x); export const c = () => b.map(x => x); const d = new Map(); function e() { return c(); }')).toHaveLength(2);
  });
  it.each(readdirSync('src/lib/ml').filter(f => f.endsWith('.ts')))('%s', f => {
    expect(work(f, readFileSync(`src/lib/ml/${f}`, 'utf8'))).toEqual([]);
  });
});
