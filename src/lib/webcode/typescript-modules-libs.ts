import dom from '../../../node_modules/typescript/lib/lib.dom.d.ts?raw';
import domIterable from '../../../node_modules/typescript/lib/lib.dom.iterable.d.ts?raw';
// W14b: for await over a ReadableStream (response.body) on a module page.
import domAsyncIterable from '../../../node_modules/typescript/lib/lib.dom.asynciterable.d.ts?raw';
import react from '../../../node_modules/@types/react/index.d.ts?raw';
import reactGlobal from '../../../node_modules/@types/react/global.d.ts?raw';
import reactJsxRuntime from '../../../node_modules/@types/react/jsx-runtime.d.ts?raw';
import reactLicense from '../../../node_modules/@types/react/LICENSE?raw';
import reactDom from '../../../node_modules/@types/react-dom/index.d.ts?raw';
import reactDomClient from '../../../node_modules/@types/react-dom/client.d.ts?raw';
import reactDomLicense from '../../../node_modules/@types/react-dom/LICENSE?raw';
// csstype is @types/react's own dependency, not the site's: pnpm keeps it in its virtual store, whose shared folder
// (node_modules/.pnpm/node_modules) has the version the lockfile resolved (tests/webcode-typescript.test.ts holds it to
// the copy @types/react itself resolves).
import csstype from '../../../node_modules/.pnpm/node_modules/csstype/index.d.ts?raw';
import csstypeLicense from '../../../node_modules/.pnpm/node_modules/csstype/LICENSE?raw';

/*
 * W12 (FE-2): what a module page is checked against besides the ES2020 libraries: the DOM libraries, and React's
 * declarations in the checker's own node_modules, as text read by the bundler from the installed packages (next.config.ts
 * gives `?raw` the text type; Vite, which runs the tests, reads `?raw` itself). Nothing is copied into the repository.
 * Only the compiler's worker imports this module, the first time it checks a module page: a script.ts page and every
 * other page never load it.
 *
 * The packages' own package.json files are not taken: each package here declares exactly the entry points a lesson may
 * import (react, react/jsx-runtime, react-dom, react-dom/client), so any other subpath is not found, as in the frame.
 */
const text = (m: unknown): string => typeof m === 'string' ? m : String((m as { default?: unknown } | null)?.default ?? '');
const pkg = (name: string, exports: Record<string, string>) => JSON.stringify({ name, types: 'index.d.ts', exports: Object.fromEntries(Object.entries(exports).map(([path, file]) => [path, { types: file }])) });

/** lib.dom.d.ts, lib.dom.iterable.d.ts and (W14b) lib.dom.asynciterable.d.ts, by name. */
export const TS_DOM_LIBS: Record<string, string> = { 'lib.dom.d.ts': text(dom), 'lib.dom.iterable.d.ts': text(domIterable), 'lib.dom.asynciterable.d.ts': text(domAsyncIterable) };
/** React's declarations and csstype (which they import), by their path in the checker's node_modules. */
export const TS_PACKAGES: Record<string, string> = {
  '/node_modules/@types/react/package.json': pkg('@types/react', { '.': './index.d.ts', './jsx-runtime': './jsx-runtime.d.ts' }),
  '/node_modules/@types/react/index.d.ts': text(react),
  '/node_modules/@types/react/global.d.ts': text(reactGlobal),
  '/node_modules/@types/react/jsx-runtime.d.ts': text(reactJsxRuntime),
  '/node_modules/@types/react-dom/package.json': pkg('@types/react-dom', { '.': './index.d.ts', './client': './client.d.ts' }),
  '/node_modules/@types/react-dom/index.d.ts': text(reactDom),
  '/node_modules/@types/react-dom/client.d.ts': text(reactDomClient),
  '/node_modules/csstype/package.json': JSON.stringify({ name: 'csstype', types: 'index.d.ts' }),
  '/node_modules/csstype/index.d.ts': text(csstype),
};
/** The declaration packages are MIT-licensed: their license texts travel with them (the worker's DECLARATIONS_LICENSE). */
export const TS_PACKAGE_LICENSES = `@types/react\n${text(reactLicense)}\n@types/react-dom\n${text(reactDomLicense)}\ncsstype\n${text(csstypeLicense)}`;
