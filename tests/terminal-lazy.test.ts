import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * TERMINAL-LAZY: every lesson is one route and every tool lab another, so whatever a client component of theirs imports
 * directly is downloaded by all of them. The simulated shell (577 KB compressed) was, by 353 lessons without a terminal:
 * through the console itself, and through two parts of every page that took a constant from schema.ts, whose validators
 * run the engines. This follows the imports as the bundler does: types are left out, and import() is a file of its own.
 */
const ROOT = resolve(import.meta.dirname, '..'), ENGINE = 'src/lib/terminal/shell.ts';

const at = (from: string, spec: string) => {
  const base = spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(from), spec) : undefined;
  return base && ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map(e => base + e).find(f => /\.tsx?$/.test(f) && existsSync(f));
};
const seen = new Map<string, { client: boolean; imports: string[] }>();
/** The files a file imports at run time, and whether it starts with 'use client'. */
function read(file: string) {
  const known = seen.get(file); if (known) return known;
  // Up to the last import only: the lessons' files are long, and what comes after is of no use here.
  const text = readFileSync(file, 'utf8'), last = [...text.matchAll(/^(?:import\b.*|export\b.*|\}.*)\bfrom '[^']+';?/gm)].at(-1), head = last ? text.slice(0, last.index + last[0].length) : text.slice(0, 200);
  const source = ts.createSourceFile(file, head, ts.ScriptTarget.Latest, false, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), imports: string[] = [];
  for (const s of source.statements) {
    if (!(ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) || !s.moduleSpecifier || !ts.isStringLiteral(s.moduleSpecifier)) continue;
    const names = ts.isImportDeclaration(s) ? s.importClause?.namedBindings : s.exportClause;
    const typeOnly = ts.isImportDeclaration(s) ? s.importClause?.isTypeOnly || (!!names && ts.isNamedImports(names) && !s.importClause?.name && names.elements.length > 0 && names.elements.every(e => e.isTypeOnly))
      : s.isTypeOnly || (!!names && ts.isNamedExports(names) && names.elements.length > 0 && names.elements.every(e => e.isTypeOnly));
    const to = typeOnly ? undefined : at(file, s.moduleSpecifier.text); if (to) imports.push(to);
  }
  const first = source.statements[0], client = !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'use client';
  const r = { client, imports }; seen.set(file, r); return r;
}
/** Every client component a route's server components put on the page, with the path of imports from it to the engine, if there is one. */
function clientParts(entry: string) {
  const parts = new Map<string, string[] | undefined>(), done = new Set<string>();
  const toEngine = (start: string) => {
    const queue = [[start]], been = new Set([start]);
    for (let path; (path = queue.shift());) {
      if (relative(ROOT, path.at(-1)!) === ENGINE) return path.map(f => relative(ROOT, f));
      for (const next of read(path.at(-1)!).imports) if (!been.has(next)) { been.add(next); queue.push([...path, next]); }
    }
  };
  const walk = (file: string) => { if (done.has(file)) return; done.add(file); const r = read(file); if (r.client) parts.set(relative(ROOT, file), toEngine(file)); else r.imports.forEach(walk); };
  walk(join(ROOT, entry)); return parts;
}

describe('TERMINAL-LAZY：終端機的程式只給用到的頁面', () => {
  it.each([['課程頁', 'src/app/curriculum/[slug]/page.tsx', 'src/components/curriculum/terminal-lazy.tsx'], ['實驗頁', 'src/app/learn/[slug]/page.tsx', 'src/components/labs/terminal-lab-lazy.tsx']])('%s沒有任何共用的部分直接帶進模擬 Shell', (_, entry, lazy) => {
    const parts = clientParts(entry);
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
    expect([...clientParts('src/components/curriculum/terminal-lesson.tsx').values()][0]).toContain(ENGINE);
  });
});
