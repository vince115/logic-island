import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';

/*
 * TERMINAL-LAZY, P0: every lesson is one route and every tool lab another, so whatever a client component of theirs
 * imports directly is downloaded by all of them. This follows the imports as the bundler does: types are left out, and
 * import() is a file of its own.
 */
export const ROOT = resolve(import.meta.dirname, '../..');

const at = (from: string, spec: string) => {
  const base = spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(from), spec) : undefined;
  return base && ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map(e => base + e).find(f => /\.tsx?$/.test(f) && existsSync(f));
};
const seen = new Map<string, { client: boolean; imports: string[] }>();
/** The files a file imports at run time, and whether it starts with 'use client'. */
export function read(file: string) {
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
/** Every client component a route's server components put on the page, with the path of imports from it to a file that `unwanted` names, if there is one. */
export function clientParts(entry: string, unwanted: (file: string) => boolean) {
  const parts = new Map<string, string[] | undefined>(), done = new Set<string>();
  const toUnwanted = (start: string) => {
    const queue = [[start]], been = new Set([start]);
    for (let path; (path = queue.shift());) {
      if (unwanted(relative(ROOT, path.at(-1)!))) return path.map(f => relative(ROOT, f));
      for (const next of read(path.at(-1)!).imports) if (!been.has(next)) { been.add(next); queue.push([...path, next]); }
    }
  };
  const walk = (file: string) => { if (done.has(file)) return; done.add(file); const r = read(file); if (r.client) parts.set(relative(ROOT, file), toUnwanted(file)); else r.imports.forEach(walk); };
  walk(join(ROOT, entry)); return parts;
}
