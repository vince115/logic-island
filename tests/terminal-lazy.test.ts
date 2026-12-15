import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clientParts, read, ROOT } from './support/client-parts';

/*
 * TERMINAL-LAZY: the simulated shell (577 KB compressed) was downloaded by 353 lessons without a terminal: through the
 * console itself, and through two parts of every page that took a constant from schema.ts, whose validators run the
 * engines (support/client-parts.ts).
 */
const ENGINE = 'src/lib/terminal/shell.ts', engine = (file: string) => file === ENGINE;

describe('TERMINAL-LAZY：終端機的程式只給用到的頁面', () => {
  it.each([['課程頁', 'src/app/curriculum/[slug]/page.tsx', 'src/components/curriculum/terminal-lazy.tsx'], ['實驗頁', 'src/app/learn/[slug]/page.tsx', 'src/components/labs/terminal-lab-lazy.tsx']])('%s沒有任何共用的部分直接帶進模擬 Shell', (_, entry, lazy) => {
    const parts = clientParts(entry, engine);
    expect([...parts].flatMap(([, path]) => path ? [path.join(' → ')] : [])).toEqual([]);
    expect([...parts.keys()]).toContain(lazy);
  });

  it('實驗頁不帶課程頁的樣式：共用同一份樣式檔，全站（包含首頁）的樣式檔會重新分組，每一頁都多下載', () => {
    const done = new Set<string>(), walk = (file: string) => { if (done.has(file)) return; done.add(file); read(file).imports.forEach(walk); };
    for (const entry of ['src/app/learn/[slug]/page.tsx', 'src/components/labs/terminal-lab.tsx']) walk(join(ROOT, entry));
    expect([...done].map(f => relative(ROOT, f))).toContain('src/components/labs/terminal-lab-lazy.tsx');
    expect([...done].filter(f => /^import\b.*\/curriculum\.module\.css'/m.test(readFileSync(f, 'utf8'))).map(f => relative(ROOT, f))).toEqual([]);
  });

  it('終端機本身仍然帶著模擬 Shell（這個檢查看得到它）', () => {
    expect(read(join(ROOT, 'src/components/curriculum/terminal-lesson.tsx')).imports.map(f => relative(ROOT, f)).some(f => f.startsWith('src/lib/terminal/'))).toBe(true);
    expect([...clientParts('src/components/curriculum/terminal-lesson.tsx', engine).values()][0]).toContain(ENGINE);
  });
});
