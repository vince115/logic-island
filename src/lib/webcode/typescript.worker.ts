import { checkTypeScript } from './typescript-check';
import type { TsEnvironment } from './typescript';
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
 */
interface WorkerScope { postMessage(message: unknown): void; onmessage: ((event: MessageEvent) => void) | null; TYPESCRIPT_LICENSE?: string }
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

scope.onmessage = event => {
  const data = (event.data ?? {}) as { id?: number; source?: unknown; probes?: unknown };
  loaded.then(({ ts, env }) => {
    const probes = Array.isArray(data.probes) ? data.probes.map(String) : [];
    scope.postMessage({ id: data.id, outcome: checkTypeScript(ts, env, String(data.source ?? ''), probes) });
  }).catch((x: unknown) => scope.postMessage({ id: data.id, error: String((x as Error)?.message ?? x) }));
};
