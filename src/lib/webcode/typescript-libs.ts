import { libraryFileNames } from './typescript-check';

/*
 * FE-0 (W11): the library declarations a lesson's script.ts is checked against (ES2020 and what it refers to; no DOM),
 * as text, read by the bundler from the installed `typescript` package (next.config.ts gives `.d.ts?raw` the text type in Turbopack; Vite, which runs the tests, reads `?raw` as text itself).
 * Only the compiler's worker imports this module, so the text is in the worker's own chunks and on no page.
 */
const found = import.meta.glob([
  '../../../node_modules/typescript/lib/lib.es5.d.ts',
  '../../../node_modules/typescript/lib/lib.es2015*.d.ts',
  '../../../node_modules/typescript/lib/lib.es2016*.d.ts',
  '../../../node_modules/typescript/lib/lib.es2017*.d.ts',
  '../../../node_modules/typescript/lib/lib.es2018*.d.ts',
  '../../../node_modules/typescript/lib/lib.es2019*.d.ts',
  '../../../node_modules/typescript/lib/lib.es2020*.d.ts',
  '../../../node_modules/typescript/lib/lib.decorators*.d.ts',
], { eager: true, query: '?raw' });

// A text module is its string, or a namespace whose default export is the string (bundlers differ); the key is the
// path asked for, sometimes with the query.
const text = (m: unknown): unknown => typeof m === 'string' ? m : (m as { default?: unknown } | null)?.default;
const fileName = (path: string) => { const bare = path.replace(/\?raw$/, ''); return bare.slice(bare.lastIndexOf('/') + 1); };
const byName = Object.fromEntries(Object.entries(found).map(([path, m]) => [fileName(path), text(m)]));
/** lib.es2020.d.ts and every library file it refers to, by name. */
export const TS_LIBS: Record<string, string> = Object.fromEntries(libraryFileNames(Object.keys(byName)).map(name => [name, byName[name] as string]));
