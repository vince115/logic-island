import { checkTypeScript } from './typescript-check';
import type { TsEnvironment, TsModuleEnvironment } from './typescript';
import type { checkModules as CheckModules } from './typescript-modules-check';
import license from '../../../node_modules/typescript/LICENSE.txt?raw';
import notices from '../../../node_modules/typescript/ThirdPartyNoticeText.txt?raw';

/*
 * FE-0 (W11): the TypeScript compiler's worker. The lesson page starts it the first time a script.ts is run or checked
 * (src/lib/webcode/typescript-client.ts); the compiler and its library declarations are loaded here, by dynamic import
 * from this site's own build (the installed, lockfile-pinned `typescript` package), never from another server.
 *
 * Messages: it says `{ ready: true }` once the compiler is loaded or `{ initError }` when it cannot be; a question
 * `{ id, source, probes }` is answered with `{ id, outcome }` (diagnostics of a full type check, the probes', and the
 * transpiled JavaScript) or `{ id, error }`.
 *
 * W12 (FE-2): a question `{ id, modules, probes }` is a module page (module name → text). The module checker
 * (typescript-modules-check.ts) and the DOM libraries and React's declarations it needs are modules of their own,
 * imported the first time a module page is asked about (a script.ts page never loads them); it is answered with
 * `{ id, outcome }` (checkModules) or, when they cannot be loaded, `{ id, error, unavailable: true }`.
 *
 * W13 (FE-3): a module page with test files (`*.test.ts`, `*.test.tsx`) also needs the test API's declarations
 * (typescript-tests-libs.ts, the teaching subset), another module imported the first time such a page is asked about.
 *
 * W14 (FE-4): a Next app page (modules under app/) needs the `next` package's declarations (typescript-next-libs.ts, the
 * model's subset), likewise imported the first time such a page is asked about.
 */
interface WorkerScope { postMessage(message: unknown): void; onmessage: ((event: MessageEvent) => void) | null; TYPESCRIPT_LICENSE?: string; DECLARATIONS_LICENSE?: string }
const scope = self as unknown as WorkerScope;
// The compiler is Microsoft's TypeScript (Apache-2.0): its license and third-party notices travel with the copy this
// site serves (the minifier drops the compiler file's own banner), as the worker's TYPESCRIPT_LICENSE.
scope.TYPESCRIPT_LICENSE = `${license}\n${notices}`;

const loaded: Promise<{ ts: unknown; env: TsEnvironment }> = Promise.all([import('typescript'), import('./typescript-libs')]).then(([compiler, libs]) => {
  const ts = (compiler as { default?: unknown }).default ?? compiler;
  // Ready means able to check: the default library and every file it refers to are there as declaration text.
  const texts = Object.values(libs.TS_LIBS);
  if (!libs.TS_LIBS['lib.es2020.d.ts'] || !libs.TS_LIBS['lib.es5.d.ts']?.includes('interface Array<T>') || texts.some(t => typeof t !== 'string' || t.length === 0)) throw new Error('library declarations missing');
  if (typeof (ts as { createProgram?: unknown }).createProgram !== 'function') throw new Error('compiler missing');
  return { ts, env: { libs: libs.TS_LIBS } };
});
loaded.then(() => scope.postMessage({ ready: true }), (x: unknown) => scope.postMessage({ initError: String((x as Error)?.message ?? x) }));

// W12: the module checker and the module pages' environment (the ES2020 one with the declarations), loaded on the first question.
let moduleEnvironment: Promise<{ check: typeof CheckModules; env: TsModuleEnvironment }> | null = null;
function forModules(env: TsEnvironment): Promise<{ check: typeof CheckModules; env: TsModuleEnvironment }> {
  if (!moduleEnvironment) {
    moduleEnvironment = Promise.all([import('./typescript-modules-libs'), import('./typescript-modules-check')]).then(([m, checker]) => {
      const texts = [...Object.values(m.TS_DOM_LIBS), ...Object.values(m.TS_PACKAGES)];
      if (!m.TS_DOM_LIBS['lib.dom.d.ts']?.includes('interface HTMLElement') || !m.TS_PACKAGES['/node_modules/@types/react/index.d.ts']?.includes('function useState') || texts.some(t => typeof t !== 'string' || t.length === 0)) throw new Error('module declarations missing');
      scope.DECLARATIONS_LICENSE = m.TS_PACKAGE_LICENSES;
      return { check: checker.checkModules, env: { libs: env.libs, dom: m.TS_DOM_LIBS, packages: m.TS_PACKAGES } };
    });
    // A failed load is not kept: the client ends this worker, and the next question starts another.
    moduleEnvironment.catch(() => { moduleEnvironment = null; });
  }
  return moduleEnvironment;
}

// W13: the test API's declarations, loaded on the first question about a page with test files.
let testDeclarations: Promise<Record<string, string>> | null = null;
function forTests(env: TsModuleEnvironment): Promise<TsModuleEnvironment> {
  if (!testDeclarations) {
    testDeclarations = import('./typescript-tests-libs').then(t => {
      if (!t.TS_TEST_PACKAGES['/node_modules/vitest/index.d.ts']?.includes('toHaveBeenCalledWith')) throw new Error('test declarations missing');
      return t.TS_TEST_PACKAGES;
    });
    testDeclarations.catch(() => { testDeclarations = null; });
  }
  return testDeclarations.then(tests => ({ ...env, tests, moduleCache: env.moduleCache ?? (env.moduleCache = {}) }));
}

// W14: the next package's declarations, loaded on the first question about a Next app page.
let nextDeclarations: Promise<Record<string, string>> | null = null;
function forNext(env: TsModuleEnvironment): Promise<TsModuleEnvironment> {
  if (!nextDeclarations) {
    nextDeclarations = import('./typescript-next-libs').then(n => {
      if (!n.TS_NEXT_PACKAGES['/node_modules/next/link.d.ts']?.includes('interface LinkProps')) throw new Error('next declarations missing');
      return n.TS_NEXT_PACKAGES;
    });
    nextDeclarations.catch(() => { nextDeclarations = null; });
  }
  return nextDeclarations.then(next => ({ ...env, next, moduleCache: env.moduleCache ?? (env.moduleCache = {}) }));
}

scope.onmessage = event => {
  const data = (event.data ?? {}) as { id?: number; source?: unknown; modules?: unknown; probes?: unknown };
  const probes = Array.isArray(data.probes) ? data.probes.map(String) : [];
  if (data.modules && typeof data.modules === 'object') {
    const modules = Object.fromEntries(Object.entries(data.modules as Record<string, unknown>).map(([name, text]) => [name, String(text ?? '')]));
    const tested = Object.keys(modules).some(name => /\.test\.tsx?$/.test(name));
    const nextApp = Object.keys(modules).some(name => name.startsWith('app/'));
    loaded.then(({ ts, env }) => forModules(env).then(m => tested ? forTests(m.env).then(withTests => ({ check: m.check, env: withTests })) : m)
      .then(m => nextApp ? forNext(m.env).then(withNext => ({ check: m.check, env: withNext })) : m).then(
      loadedModules => scope.postMessage({ id: data.id, outcome: loadedModules.check(ts, loadedModules.env, modules, probes) }),
      (x: unknown) => scope.postMessage({ id: data.id, error: String((x as Error)?.message ?? x), unavailable: true }),
    )).catch((x: unknown) => scope.postMessage({ id: data.id, error: String((x as Error)?.message ?? x) }));
    return;
  }
  loaded.then(({ ts, env }) => {
    scope.postMessage({ id: data.id, outcome: checkTypeScript(ts, env, String(data.source ?? ''), probes) });
  }).catch((x: unknown) => scope.postMessage({ id: data.id, error: String((x as Error)?.message ?? x) }));
};
