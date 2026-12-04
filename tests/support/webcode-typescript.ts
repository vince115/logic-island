import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import type { TsEnvironment, TsOutcome } from '@/lib/webcode/typescript';

/*
 * FE-0 (W11): the TypeScript checker for the tests and the publish gate: the installed compiler and its own library
 * files, with the same function the learner's browser runs in a worker.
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
export { ts };
