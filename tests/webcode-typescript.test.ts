import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GET } from '@/app/webcode-runtime/typescript-worker.js/route';
import { TS_DEFAULT_LIB, TS_PAGE_DECLARATIONS, TS_WORKER_PATH, checkTypeScript, diagnosticLine, libraryFileNames, typeScriptWorkerSource } from '@/lib/webcode/typescript';
import { TS_LIB_DIR, checkInNode, ts, tsEnvironment } from './support/webcode-typescript';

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

describe('the worker script the lesson pages load', () => {
  it('is served as one static JavaScript file: the installed compiler, the library files and the checker, nothing fetched later', async () => {
    const response = GET();
    expect(response.headers.get('Content-Type')).toBe('text/javascript; charset=utf-8');
    const text = await response.text();
    expect(text).toBe(typeScriptWorkerSource(readFileSync(join(TS_LIB_DIR, 'typescript.js'), 'utf8'), tsEnvironment().libs));
    expect(text).toContain(`versionMajorMinor = "${ts.versionMajorMinor}"`);
    expect(text).toContain('self.onmessage = function (event)');
    expect(text).not.toMatch(/importScripts\(|\bfetch\(/);
    expect(TS_WORKER_PATH).toBe('/webcode-runtime/typescript-worker.js');
  });
  it('answers a message the way the function does, when its text is run with a worker\'s globals', () => {
    // No browser here (tests/webcode-runner.test.ts runs the real worker in Chromium): the same text, given `self`.
    const posted: unknown[] = [];
    const self = { postMessage: (m: unknown) => posted.push(m), onmessage: null as null | ((e: { data: unknown }) => void) };
    new Function('self', typeScriptWorkerSource(readFileSync(join(TS_LIB_DIR, 'typescript.js'), 'utf8'), tsEnvironment().libs))(self);
    self.onmessage!({ data: { id: 7, source: menu, probes: ['total(1);'] } });
    expect(posted).toEqual([{ id: 7, outcome: checkInNode(menu, ['total(1);']) }]);
  });
});
