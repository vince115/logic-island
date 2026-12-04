import { TS_UNAVAILABLE, type TsCompiler, type WebModulesLoader } from './lesson';

/*
 * FE-0 (W11): what the lesson pages hold of the compiler until a page has a script.ts: this function. The client that
 * starts the worker (typescript-client.ts) is a chunk loaded on the first question, so pages without TypeScript, the
 * home page and the 3D map carry none of it.
 *
 * W12 (FE-2): likewise everything a page with modules needs (modules-frame.ts: the module checker's client, React's
 * files, the frame's module part), loaded the first time a page has modules.
 */
export const compileLazily: TsCompiler = (source, probes) =>
  import('./typescript-client').then(m => m.compileInWorker(source, probes), () => { throw new Error(TS_UNAVAILABLE); });
export const loadModulesLazily: WebModulesLoader = () => import('./modules-frame').then(m => m.lazyModules, () => { throw new Error(TS_UNAVAILABLE); });
