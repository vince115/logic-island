import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import { checkModules } from '@/lib/webcode/typescript-modules-check';
import type { TsEnvironment, TsModuleEnvironment, TsModulesOutcome, TsOutcome } from '@/lib/webcode/typescript';

/*
 * FE-0 (W11): the TypeScript checker for the tests and the publish gate: the installed compiler and its own library
 * files, with the same function the learner's browser runs in a worker.
 *
 * W12: the module checker likewise, with the DOM libraries and React's declarations read here from the installed
 * packages (the worker gets the same texts through the bundler: typescript-modules-libs.ts; the tests compare the two).
 */
const require = createRequire(import.meta.url);
export const TS_LIB_DIR = join(dirname(require.resolve('typescript/package.json')), 'lib');
let environment: TsEnvironment | null = null;
/** The library files a lesson's TypeScript is checked against, read once. */
export function tsEnvironment(): TsEnvironment {
  if (!environment) environment = { libs: Object.fromEntries(libraryFileNames(readdirSync(TS_LIB_DIR)).map(name => [name, readFileSync(join(TS_LIB_DIR, name), 'utf8')])) };
  return environment;
}
export const checkInNode = (source: string, probes: string[] = []): TsOutcome => checkTypeScript(ts, tsEnvironment(), source, probes);

let moduleEnvironment: TsModuleEnvironment | null = null;
/**
 * W12: the module pages' environment: the ES2020 libraries, the DOM's, and the declarations from typescript-modules-libs.ts.
 * W13: and the test API's (typescript-tests-libs.ts), which the checker gives only to a page with test files.
 * W14: and the next package's (typescript-next-libs.ts), which the checker gives only to a Next app page.
 */
export async function tsModuleEnvironment(): Promise<TsModuleEnvironment> {
  if (!moduleEnvironment) {
    const [m, t, n] = await Promise.all([import('@/lib/webcode/typescript-modules-libs'), import('@/lib/webcode/typescript-tests-libs'), import('@/lib/webcode/typescript-next-libs')]);
    moduleEnvironment = { libs: tsEnvironment().libs, dom: m.TS_DOM_LIBS, packages: m.TS_PACKAGES, tests: t.TS_TEST_PACKAGES, next: n.TS_NEXT_PACKAGES };
  }
  return moduleEnvironment;
}
export const checkModulesInNode = async (modules: Record<string, string>, probes: string[] = []): Promise<TsModulesOutcome> => checkModules(ts, await tsModuleEnvironment(), modules, probes);
export { ts };
