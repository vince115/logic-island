import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * ENG-ML4a: the initial JavaScript of every lesson page carries ml-lazy.tsx, so a dynamic() or an import added there is
 * paid for by the hundreds of lessons that have nothing to do with machine learning. New explorers go in ml-entry.tsx.
 */
const read = (name: string) => readFileSync(`src/components/curriculum/${name}`, 'utf8');
describe('the machine learning explorers behind one lazy entry', () => {
  it('ml-lazy.tsx imports next/dynamic and loads ml-entry, nothing else', () => {
    const modules = [...read('ml-lazy.tsx').matchAll(/(?:from|import\()\s*'([^']+)'/g)].map(m => m[1]);
    expect(modules).toEqual(['next/dynamic', './ml-entry']);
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
