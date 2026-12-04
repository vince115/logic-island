import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { TS_DEFAULT_LIB, TS_MODULE_LIBS, TS_MODULE_PACKAGES, TS_PAGE_DECLARATIONS, diagnosticLine, type TsModuleEnvironment } from '@/lib/webcode/typescript';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import { checkModules } from '@/lib/webcode/typescript-modules-check';
import { checkInNode, checkModulesInNode, TS_LIB_DIR, ts, tsEnvironment, tsModuleEnvironment } from './support/webcode-typescript';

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
    // W12: the client's question for a page's modules goes to the same worker.
    expect(client).toContain('compileModulesInWorker');
    // No route serves the compiler (the site has no route handlers at all: tests/trials-exposure.test.ts).
    expect(existsSync(join(process.cwd(), 'src/app/webcode-runtime'))).toBe(false);
  });
});

describe('checking a page\'s modules (FE-2: W12)', () => {
  const cart = "export interface Item { name: string; price: number }\nexport function total(items: Item[]): number {\n  return items.reduce((sum, item) => sum + item.price, 0);\n}";
  const counter = "import { useState } from 'react';\n\ntype Props = { label: string; start?: number };\nexport default function Counter({ label, start = 0 }: Props) {\n  const [n, setN] = useState(start);\n  return <button onClick={() => setN(n + 1)}>{label} {n}</button>;\n}";
  const main = "import { createRoot } from 'react-dom/client';\nimport Counter from './Counter';\nimport { total } from './cart.ts';\n\ncreateRoot(document.getElementById('root')!).render(<Counter label={'合計 ' + total([])} />);";
  const page = { 'cart.ts': cart, 'Counter.tsx': counter, 'main.tsx': main };
  it('checks every module as one program: React\'s declarations resolve, the DOM is there, and a clean page has no diagnostic', async () => {
    const out = await checkModulesInNode(page);
    expect(out.diagnostics).toEqual([]);
    expect(Object.keys(out.modules)).toEqual(['cart.ts', 'Counter.tsx', 'main.tsx']);
  });
  it('reports each mistake with its file, line, column, code and the compiler\'s message, and diagnosticLine names the file', async () => {
    const out = await checkModulesInNode({ ...page, 'main.tsx': main.replace("label={'合計 ' + total([])}", '') + "\nconst el: HTMLInputElement = document.createElement('p');", 'cart.ts': cart + '\nexport const bad: number = "x";' });
    expect(out.diagnostics.map(d => [d.file, d.line, d.column, d.code])).toEqual([['cart.ts', 5, 14, 2322], ['main.tsx', 5, 54, 2741], ['main.tsx', 6, 7, 2740]]);
    expect(out.diagnostics[1].message).toBe("Property 'label' is missing in type '{}' but required in type 'Props'.");
    expect(out.diagnostics[2].message).toMatch(/^Type 'HTMLParagraphElement' is missing the following properties from type 'HTMLInputElement'/);
    expect(diagnosticLine(out.diagnostics[0])).toBe("cart.ts 第 5 行第 14 個字：TS2322 Type 'string' is not assignable to type 'number'.");
    expect(diagnosticLine({ file: 'App.tsx', line: 0, column: 0, code: 1, message: 'm' })).toBe('App.tsx TS1 m');
    // A script.ts diagnostic has no file and reads as before.
    expect(diagnosticLine({ line: 3, column: 9, code: 2322, message: 'm' })).toBe('第 3 行第 9 個字：TS2322 m');
  });
  it('has the options of a Vite project: strict, ES2020 with the DOM, bundler resolution, imports with or without the extension, every file a module', async () => {
    const codes = async (modules: Record<string, string>) => (await checkModulesInNode(modules)).diagnostics.map(d => [d.file, d.line, d.code]);
    // strict, and the ES2020 library: what came later is missing.
    expect(await codes({ 'a.ts': "export function f(n) { return n; }\nexport const s = 'a-b'.replaceAll('-', '');" })).toEqual([['a.ts', 1, 7006], ['a.ts', 2, 2550]]);
    // The DOM (and its iterables) is there for a module page.
    expect(await codes({ 'a.ts': "for (const li of document.querySelectorAll('li')) li.classList.add('x');\nexport const w: number = window.innerWidth;" })).toEqual([]);
    // Each file is a module: the same top-level name in two files is no conflict; a type re-exported as a value is an isolatedModules error.
    expect(await codes({ 'a.ts': 'const x = 1;\nconsole.log(x);', 'b.ts': "const x = 'b';\nexport type T = { x: string };", 'c.ts': "export { T } from './b';" })).toEqual([['c.ts', 1, 1205]]);
    // Anything that is not one of the page's modules or React's entry points is not found, side-effect imports included.
    expect(await codes({ 'a.ts': "import './missing';\nimport '../a';\nimport 'lodash';\nimport { renderToString } from 'react-dom/server';\nimport { jsxDEV } from 'react/jsx-dev-runtime';\nimport './App.css';\nimport { createRoot } from 'react-dom/client';\nimport { flushSync } from 'react-dom';\nimport { jsx } from 'react/jsx-runtime';\nexport { createRoot, flushSync, jsx, renderToString, jsxDEV };" }))
      .toEqual([1, 2, 3, 4, 5, 6].map(line => ['a.ts', line, 2307]));
    expect(TS_MODULE_PACKAGES).toEqual(['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client']);
    expect(TS_MODULE_LIBS).toEqual(['lib.es2020.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts']);
  });
  it('takes JavaScript modules into the program without checking them: their imports resolve, their types are not checked, their syntax is', async () => {
    const out = await checkModulesInNode({ 'util.jsx': "export const Badge = ({ text }) => <b>{text}</b>;\nexport const n = 'x' * 2;", 'main.tsx': "import { Badge } from './util';\nexport const el = <Badge text=\"hi\" />;" });
    expect(out.diagnostics).toEqual([]);
    expect((await checkModulesInNode({ 'a.js': 'export const x = ;' })).diagnostics.map(d => [d.file, d.code])).toEqual([['a.js', 1109]]);
  });
  it('probes are modules beside the page\'s: they import from them, and their mistakes are their own, at their own lines', async () => {
    const out = await checkModulesInNode(page, [
      "import { total } from './cart';\nconst n: number = total([]);",
      "import Counter from './Counter';\nconst x = <Counter />;",
      "import Counter from './Counter';\nconst x = <Counter label={1} />;",
      "const onKey = (e: KeyboardEvent) => e.key;\nconst b = <button onClick={onKey}>x</button>;",
      "import { total } from './nope';",
      'const x = 1;',
    ]);
    expect(out.diagnostics).toEqual([]);
    expect(out.probes.map(p => p.map(d => [d.line, d.code]))).toEqual([[], [[2, 2741]], [[2, 2322]], [[2, 2322]], [[1, 2307]], []]);
    expect(out.probes.flat().every(d => d.file === undefined)).toBe(true);
  });
  it('transpiles each module to CommonJS with JSX for react/jsx-runtime, and maps each line of the JavaScript to the module\'s line', async () => {
    const out = await checkModulesInNode({ ...page, 'b.jsx': 'export default function B() { return <i>b</i>; }' });
    const c = out.modules['Counter.tsx'];
    expect(c.js).toContain('const jsx_runtime_1 = require("react/jsx-runtime");');
    expect(c.js).toContain('const react_1 = require("react");');
    expect(c.js).toContain('exports.default = Counter;');
    expect(c.js).not.toMatch(/Props|sourceMappingURL/);
    expect(out.modules['main.tsx'].js).toContain('require("./cart.ts")');
    expect(out.modules['b.jsx'].js).toContain('(0, jsx_runtime_1.jsx)("i", { children: "b" })');
    // Every line of the JavaScript has an entry; a line that came from the module names its line there.
    const lines = c.js.split('\n');
    expect(c.lines).toHaveLength(lines.length);
    expect(c.lines[lines.findIndex(l => l.includes('useState)(start)'))]).toBe(5);
    expect(c.lines[lines.findIndex(l => l.includes('"button"'))]).toBe(6);
    expect(c.lines[lines.indexOf('"use strict";')]).toBe(0);
    // What it gives runs as a CommonJS module.
    const exports: Record<string, unknown> = {};
    new Function('require', 'module', 'exports', out.modules['cart.ts'].js)(() => ({}), { exports }, exports);
    expect((exports.total as (items: { price: number }[]) => number)([{ price: 2 }, { price: 3 }])).toBe(5);
  });
  it('gives the same answer every time, parses the declarations once, and keeps them apart from a script.ts page\'s, whose answers do not change', async () => {
    const env: TsModuleEnvironment = { ...(await tsModuleEnvironment()), cache: undefined, moduleCache: undefined };
    const before = checkTypeScript(ts, env, menu, ['total(1);']);
    const first = checkModules(ts, env, page, ['const x = 1;']);
    const parsed = Object.keys(env.moduleCache!).length;
    expect(Object.keys(env.moduleCache!)).toEqual(expect.arrayContaining(['lib.dom.d.ts', '/node_modules/@types/react/index.d.ts', '/node_modules/csstype/index.d.ts']));
    expect(checkModules(ts, env, page, ['const x = 1;'])).toEqual(first);
    expect(Object.keys(env.moduleCache!)).toHaveLength(parsed);
    expect(Object.keys(env.cache!).some(n => /dom|node_modules/.test(n))).toBe(false);
    expect(checkTypeScript(ts, env, menu, ['total(1);'])).toEqual(before);
    // A script.ts page still knows nothing of the DOM.
    expect(checkInNode("document.querySelector('p');").diagnostics.map(d => d.code)).toEqual([2584]);
  });
  it('is one self-contained function: its source text alone, given a compiler, checks a page (what the worker does)', async () => {
    const fromText = new Function(`return (${checkModules.toString()});`)() as typeof checkModules;
    expect(fromText(ts, { ...(await tsModuleEnvironment()), moduleCache: undefined }, page, ['x;'])).toEqual(await checkModulesInNode(page, ['x;']));
  });
});

describe('the module pages\' declarations and the worker (W12)', () => {
  const require = createRequire(import.meta.url);
  const real = (path: string) => readFileSync(path, 'utf8');
  it('are the installed packages\' own files, read as text: the DOM libraries, React\'s declarations, and the csstype that @types/react itself resolves', async () => {
    const { TS_DOM_LIBS, TS_PACKAGES, TS_PACKAGE_LICENSES } = await import('@/lib/webcode/typescript-modules-libs');
    expect(TS_DOM_LIBS).toEqual({ 'lib.dom.d.ts': real(join(TS_LIB_DIR, 'lib.dom.d.ts')), 'lib.dom.iterable.d.ts': real(join(TS_LIB_DIR, 'lib.dom.iterable.d.ts')) });
    const types = dirname(require.resolve('@types/react/package.json')), domTypes = dirname(require.resolve('@types/react-dom/package.json'));
    const csstype = dirname(createRequire(join(types, 'index.d.ts')).resolve('csstype/package.json'));
    expect(TS_PACKAGES['/node_modules/@types/react/index.d.ts']).toBe(real(join(types, 'index.d.ts')));
    expect(TS_PACKAGES['/node_modules/@types/react/global.d.ts']).toBe(real(join(types, 'global.d.ts')));
    expect(TS_PACKAGES['/node_modules/@types/react/jsx-runtime.d.ts']).toBe(real(join(types, 'jsx-runtime.d.ts')));
    expect(TS_PACKAGES['/node_modules/@types/react-dom/index.d.ts']).toBe(real(join(domTypes, 'index.d.ts')));
    expect(TS_PACKAGES['/node_modules/@types/react-dom/client.d.ts']).toBe(real(join(domTypes, 'client.d.ts')));
    expect(TS_PACKAGES['/node_modules/csstype/index.d.ts']).toBe(real(join(realpathSync(csstype), 'index.d.ts')));
    // Each package declares only the entry points a lesson may import.
    expect(JSON.parse(TS_PACKAGES['/node_modules/@types/react/package.json']).exports).toEqual({ '.': { types: './index.d.ts' }, './jsx-runtime': { types: './jsx-runtime.d.ts' } });
    expect(Object.keys(JSON.parse(TS_PACKAGES['/node_modules/@types/react-dom/package.json']).exports)).toEqual(['.', './client']);
    // MIT: the license texts go with them.
    expect(TS_PACKAGE_LICENSES).toMatch(/^@types\/react\n\s*MIT License[\s\S]*@types\/react-dom\n[\s\S]*csstype\nCopyright \(c\) 2017-2018 Fredrik Nicol/);
    expect(readdirSync(join(process.cwd(), 'src/lib/webcode')).filter(n => n.endsWith('.d.ts') || n.endsWith('.js'))).toEqual([]);
  });
  it('the worker answers a module page with checkModules, loading those declarations on the first such question only', async () => {
    const posted: unknown[] = [];
    const scope = { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((e: { data: unknown }) => void), DECLARATIONS_LICENSE: undefined as string | undefined };
    vi.stubGlobal('self', scope);
    vi.resetModules();
    try {
      await import('@/lib/webcode/typescript.worker');
      await vi.waitFor(() => expect(posted).toEqual([{ ready: true }]), { timeout: 4000 });
      scope.onmessage!({ data: { id: 1, source: menu, probes: [] } });
      await vi.waitFor(() => expect(posted).toHaveLength(2), { timeout: 4000 });
      // A script.ts question loads nothing more.
      expect(scope.DECLARATIONS_LICENSE).toBeUndefined();
      const modules = { 'App.tsx': "export default function App(p: { n: number }) { return <b>{p.n}</b>; }", 'main.tsx': "import App from './App';\nexport const x = <App />;" };
      scope.onmessage!({ data: { id: 2, modules, probes: ["import App from './App';\n<App n=\"1\" />;"] } });
      scope.onmessage!({ data: { id: 3, source: 'const x: number = ;', probes: [] } });
      await vi.waitFor(() => expect(posted).toHaveLength(4), { timeout: 10_000 });
      // Each answer carries its question's id (the script.ts question may be answered first, while the declarations load).
      const answer = (id: number) => posted.find(m => (m as { id?: number }).id === id);
      expect(answer(2)).toEqual({ id: 2, outcome: await checkModulesInNode(modules, ["import App from './App';\n<App n=\"1\" />;"]) });
      expect(answer(3)).toEqual({ id: 3, outcome: checkInNode('const x: number = ;') });
      expect(scope.DECLARATIONS_LICENSE).toMatch(/MIT License/);
    } finally { vi.unstubAllGlobals(); }
  }, 20_000);
  it('only the worker loads the declarations; the module support, and React\'s files from it, load only lazily; none by a static import', () => {
    const read = (name: string) => readFileSync(join(process.cwd(), 'src/lib/webcode', name), 'utf8');
    const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
    const importers = (what: RegExp) => sources(join(process.cwd(), 'src')).filter(f => what.test(readFileSync(f, 'utf8'))).map(f => f.slice(f.indexOf('/src/') + 1)).sort();
    expect(importers(/from '[^']*typescript-modules-libs'|from '[^']*react-runtime'|from '[^']*modules-frame'/)).toEqual([]);
    expect(importers(/import\('\.\/typescript-modules-libs'\)/)).toEqual(['src/lib/webcode/typescript.worker.ts']);
    // The module checker too: a script.ts page's worker does not carry it (only its type is named statically).
    expect(importers(/^import (?!type )[^\n]*from '[^']*typescript-modules-check'/m)).toEqual([]);
    expect(importers(/import\('\.\/typescript-modules-check'\)/)).toEqual(['src/lib/webcode/typescript.worker.ts']);
    // W12: everything a module page needs is behind one lazy import that the lesson pages hold (typescript-lazy.ts).
    expect(importers(/import\('\.\/modules-frame'\)/)).toEqual(['src/lib/webcode/typescript-lazy.ts']);
    expect(importers(/import\('\.\/react-runtime'\)/)).toEqual(['src/lib/webcode/modules-frame.ts']);
    for (const name of ['typescript-modules-libs.ts', 'react-runtime.ts', 'typescript-lazy.ts', 'modules-frame.ts']) expect(read(name)).not.toMatch(/https?:\/\/|importScripts\(|\bfetch\(|\beval\(|new Function/);
  });
});
