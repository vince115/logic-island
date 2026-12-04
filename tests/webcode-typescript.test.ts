import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TS_DEFAULT_LIB, TS_PAGE_DECLARATIONS, diagnosticLine } from '@/lib/webcode/typescript';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import { checkInNode, ts, tsEnvironment } from './support/webcode-typescript';

/*
 * FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): a lesson's script.ts is checked by the real compiler under
 * `strict` and transpiled to what the frame runs. These tests use the installed compiler; the same function runs in a
 * worker in the learner's browser (tests/webcode-runner.test.ts compares the two).
 */
const menu = `interface Dish { name: string; price: number }
function total(dishes: Dish[]): number {
  return dishes.reduce((sum, dish) => sum + dish.price, 0);
}
const menu: Dish[] = [{ name: '滷肉飯', price: 45 }, { name: '青菜', price: 30 }];
console.log(total(menu));`;

describe('checking a script.ts', () => {
  it('finds nothing in a correct file and gives the JavaScript without its types', () => {
    const out = checkInNode(menu);
    expect(out.diagnostics).toEqual([]);
    expect(out.js).toBe(`function total(dishes) {
    return dishes.reduce((sum, dish) => sum + dish.price, 0);
}
const menu = [{ name: '滷肉飯', price: 45 }, { name: '青菜', price: 30 }];
console.log(total(menu));
`);
    // What it gives runs, and prints what the TypeScript says it prints.
    const printed: unknown[] = [];
    new Function('console', out.js)({ log: (...data: unknown[]) => printed.push(...data) });
    expect(printed).toEqual([75]);
  });
  it('reports each mistake with its line, column, code and the compiler\'s own message', () => {
    const out = checkInNode(menu.replace('price: 30 }', "price: '30' }").replace('total(menu)', 'total(menu).toFixed(0), menu.map(d => d.nam)') + '\nlet n: number = null;');
    expect(out.diagnostics).toEqual([
      { line: 5, column: 65, code: 2322, message: "Type 'string' is not assignable to type 'number'." },
      { line: 6, column: 53, code: 2551, message: "Property 'nam' does not exist on type 'Dish'. Did you mean 'name'?" },
      { line: 7, column: 5, code: 2322, message: "Type 'null' is not assignable to type 'number'." },
    ]);
    expect(diagnosticLine(out.diagnostics[0])).toBe("第 5 行第 65 個字：TS2322 Type 'string' is not assignable to type 'number'.");
    // Transpiling is a separate step from checking: the JavaScript is there all the same.
    expect(out.js).toContain("price: '30'");
  });
  it('is strict: implicit any, possibly undefined values and unchecked nulls are errors', () => {
    expect(checkInNode('function double(n) { return n * 2; }').diagnostics.map(d => d.code)).toEqual([7006]);
    expect(checkInNode("const names = ['a'];\nconst first: string | undefined = names.find(n => n === 'b');\nconsole.log(first.length);").diagnostics.map(d => [d.line, d.code])).toEqual([[3, 18048]]);
    expect(checkInNode('let later: string;\nconsole.log(later);').diagnostics.map(d => d.code)).toEqual([2454]);
  });
  it('reports a syntax error instead of throwing, and still answers', () => {
    const out = checkInNode('const x: number = ;');
    expect(out.diagnostics.map(d => d.code)).toEqual([1109]);
    expect(typeof out.js).toBe('string');
  });
  it('knows the language library of ES2020 and the console, and nothing of the DOM', () => {
    expect(checkInNode("const m = new Map<string, number>([['a', 1]]);\nconsole.log([1, [2]].flat(), 'x'.padStart(3), m.get('a') ?? 0, Object.fromEntries(m), 2n ** 3n);").diagnostics).toEqual([]);
    expect(checkInNode("document.querySelector('p');").diagnostics.map(d => d.code)).toEqual([2584]);
    expect(TS_PAGE_DECLARATIONS).toContain('declare var console');
    expect(Object.keys(tsEnvironment().libs)).toContain(TS_DEFAULT_LIB);
  });
});

describe('the language the frontend island teaches', () => {
  const shapes = `interface Book { readonly isbn: string; title: string; subtitle?: string }
type State = { status: 'loading' } | { status: 'done'; books: Book[] } | { status: 'error'; message: string };
function first<T>(items: T[]): T | undefined { return items[0]; }
function describe(s: State): string {
  switch (s.status) {
    case 'loading': return '…';
    case 'done': return first(s.books)?.title ?? '';
    case 'error': return s.message;
    default: { const unexpected: never = s; return unexpected; }
  }
}
function size(v: string | number[]): number { return typeof v === 'string' ? v.length : v.length; }
console.log(describe({ status: 'done', books: [{ isbn: '1', title: 'A' }] }), size('ab'));`;
  it('interfaces, unions with narrowing, discriminated unions with a never check and generics are checked, not just transpiled', () => {
    const out = checkInNode(shapes, [
      "const n: number = first(['a']);", "describe({ status: 'done' });", "const b: Book = { isbn: '1', title: 'A', year: 1 };",
      "const b: Book = { isbn: '1', title: 'A' };\nb.isbn = '2';", 'size(true);',
    ]);
    expect(out.diagnostics).toEqual([]);
    expect(out.probes.map(p => p.map(d => [d.line, d.code]))).toEqual([[[1, 2322]], [[1, 2345]], [[1, 2353]], [[2, 2540]], [[1, 2345]]]);
  });
  it('the standard library is ES2020: what came later is reported as missing from the library, not accepted', () => {
    const out = checkInNode(shapes, ["'a-b'.replaceAll('-', '');", '[1, 2].at(-1);', 'Promise.allSettled([Promise.resolve(1)]);']);
    expect(out.probes.map(p => p.map(d => d.code))).toEqual([[2550], [2550], []]);
    expect(out.probes[0][0].message).toContain("Try changing the 'lib' compiler option to 'es2021' or later.");
  });
});

describe('probes: is this use accepted, is that one rejected', () => {
  it('checks each probe after the learner\'s file, in a scope of its own', () => {
    const out = checkInNode(menu, ["const n: number = total([{ name: '湯', price: 20 }]);", "total([{ name: '湯', price: '20' }]);", 'const n: string = total([]);\nconst m: number = total(menu);', "total('x');\ntotal();"]);
    expect(out.diagnostics).toEqual([]);
    expect(out.probes.map(p => p.map(d => [d.line, d.code]))).toEqual([[], [[1, 2322]], [[1, 2322]], [[1, 2345], [2, 2554]]]);
  });
  it('a file that types everything as any accepts the wrong use too: a rejects probe is what tells the difference', () => {
    const loose = menu.replace('dishes: Dish[]', 'dishes: any');
    const wrong = "total([{ name: '湯', price: '20' }]);";
    expect(checkInNode(loose, [wrong]).probes[0]).toEqual([]);
    expect(checkInNode(menu, [wrong]).probes[0].map(d => d.code)).toEqual([2322]);
  });
  it('a probe\'s mistake is the probe\'s, not the file\'s; a file\'s mistake does not hide a probe\'s answer', () => {
    const out = checkInNode(menu + '\nconst bad: number = "x";', ['total(menu);', 'total(1);']);
    expect(out.diagnostics.map(d => [d.line, d.code])).toEqual([[7, 2322]]);
    expect(out.probes.map(p => p.map(d => d.code))).toEqual([[], [2345]]);
  });
});

describe('the library files and repeated checks', () => {
  it('takes lib.es5 to lib.es2020 from the names of the package\'s lib folder, never the DOM', () => {
    const names = libraryFileNames(['lib.d.ts', 'lib.dom.d.ts', 'lib.es5.d.ts', 'lib.es2015.core.d.ts', 'lib.es2020.d.ts', 'lib.es2020.bigint.d.ts', 'lib.es2021.d.ts', 'lib.esnext.d.ts', 'lib.webworker.d.ts', 'lib.decorators.d.ts', 'typescript.js']);
    expect(names).toEqual(['lib.decorators.d.ts', 'lib.es2015.core.d.ts', 'lib.es2020.bigint.d.ts', 'lib.es2020.d.ts', 'lib.es5.d.ts']);
    expect(Object.keys(tsEnvironment().libs).some(n => /dom|webworker|es2021|esnext/.test(n))).toBe(false);
  });
  it('gives the same answer every time and parses the library once', () => {
    const env = { libs: tsEnvironment().libs } as { libs: Record<string, string>; cache?: Record<string, unknown> };
    const first = checkTypeScript(ts, env, menu, ['total(1);']);
    const parsed = Object.keys(env.cache!).length;
    expect(parsed).toBeGreaterThan(10);
    const kept = { ...env.cache };
    const second = checkTypeScript(ts, env, menu, ['total(1);']);
    expect(second).toEqual(first);
    expect(Object.keys(env.cache!)).toHaveLength(parsed);
    for (const name of Object.keys(kept)) expect(env.cache![name]).toBe(kept[name]);
  });
  it('is one self-contained function: its source text alone, given a compiler, checks a file (what the worker does)', () => {
    const fromText = new Function(`return (${checkTypeScript.toString()});`)() as typeof checkTypeScript;
    expect(fromText(ts, { libs: tsEnvironment().libs }, menu, ['total(1);'])).toEqual(checkInNode(menu, ['total(1);']));
  });
});

describe('the compiler worker the lesson pages start (typescript.worker.ts, a chunk of the site\'s own build)', () => {
  const read = (name: string) => readFileSync(join(process.cwd(), 'src/lib/webcode', name), 'utf8');
  it('reads exactly the ES2020 library declarations of the installed compiler, as text (no DOM, nothing copied into the repository)', async () => {
    const { TS_LIBS } = await import('@/lib/webcode/typescript-libs');
    expect(TS_LIBS).toEqual(tsEnvironment().libs);
    expect(Object.keys(TS_LIBS)).toContain(TS_DEFAULT_LIB);
    expect(readdirSync(join(process.cwd(), 'src/lib/webcode')).filter(n => n.endsWith('.d.ts'))).toEqual([]);
  });
  it('says it is ready once the compiler is imported, then answers each question as the function does', async () => {
    const posted: unknown[] = [];
    const scope = { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((e: { data: unknown }) => void) };
    vi.stubGlobal('self', scope);
    vi.resetModules();
    try {
      await import('@/lib/webcode/typescript.worker');
      await vi.waitFor(() => expect(posted).toEqual([{ ready: true }]), { timeout: 4000 });
      // The compiler's license and third-party notices go with it.
      expect((scope as { TYPESCRIPT_LICENSE?: string }).TYPESCRIPT_LICENSE).toMatch(/Apache License[\s\S]*TypeScript ThirdPartyNotices/);
      scope.onmessage!({ data: { id: 7, source: menu, probes: ['total(1);'] } });
      scope.onmessage!({ data: { id: 8, source: 'const x: number = ;', probes: [] } });
      await vi.waitFor(() => expect(posted).toHaveLength(3), { timeout: 4000 });
      expect(posted.slice(1)).toEqual([{ id: 7, outcome: checkInNode(menu, ['total(1);']) }, { id: 8, outcome: checkInNode('const x: number = ;') }]);
    } finally { vi.unstubAllGlobals(); }
  });
  it('is loaded only by the client, which starts it with the bundler\'s worker syntax; nothing in the three files names another server', () => {
    const client = read('typescript-client.ts'), worker = read('typescript.worker.ts'), libs = read('typescript-libs.ts');
    expect(client).toContain("new Worker(new URL('./typescript.worker.ts', import.meta.url)");
    // Pages reach the client only through a dynamic import, the first time a page has a script.ts; the checker itself is
    // imported by the worker (and its library list) alone.
    expect(read('typescript-lazy.ts')).toContain("import('./typescript-client')");
    const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
    const importers = (what: RegExp) => sources(join(process.cwd(), 'src')).filter(f => what.test(readFileSync(f, 'utf8'))).map(f => f.slice(f.indexOf('/src/') + 1)).sort();
    expect(importers(/from '[^']*typescript-check'/)).toEqual(['src/lib/webcode/typescript-libs.ts', 'src/lib/webcode/typescript.worker.ts']);
    expect(importers(/from '[^']*typescript-client'/)).toEqual([]);
    expect(worker).toContain("import('typescript')");
    for (const text of [client, worker, libs]) expect(text).not.toMatch(/https?:\/\/|importScripts\(|\bfetch\(|\beval\(|new Function/);
    // No route serves the compiler (the site has no route handlers at all: tests/trials-exposure.test.ts).
    expect(existsSync(join(process.cwd(), 'src/app/webcode-runtime'))).toBe(false);
  });
});
