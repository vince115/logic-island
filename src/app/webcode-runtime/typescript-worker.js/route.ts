import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { libraryFileNames, typeScriptWorkerSource } from '@/lib/webcode/typescript';

/*
 * FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): the TypeScript compiler for the lessons whose pages have a
 * script.ts, as one worker script. It is made once, at build time, from the `typescript` package the project already
 * installs (nothing is added to the repository or to the dependencies) and served as a static file; a lesson page loads
 * it in a worker the first time a script.ts is run or checked, and no other page loads it at all.
 */
export const dynamic = 'force-static';

export function GET(): Response {
  const lib = join(process.cwd(), 'node_modules', 'typescript', 'lib');
  const libs = Object.fromEntries(libraryFileNames(readdirSync(lib)).map(name => [name, readFileSync(join(lib, name), 'utf8')]));
  return new Response(typeScriptWorkerSource(readFileSync(join(lib, 'typescript.js'), 'utf8'), libs), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
