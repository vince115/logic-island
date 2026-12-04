import { TS_UNAVAILABLE } from './lesson';
import react from '../../../node_modules/react/cjs/react.production.js?raw';
import reactJsxRuntime from '../../../node_modules/react/cjs/react-jsx-runtime.production.js?raw';
import reactDom from '../../../node_modules/react-dom/cjs/react-dom.production.js?raw';
import reactDomClient from '../../../node_modules/react-dom/cjs/react-dom-client.production.js?raw';
// scheduler is react-dom's own dependency, not the site's: pnpm keeps it in its virtual store, whose shared folder
// (node_modules/.pnpm/node_modules) has the version the lockfile resolved (tests/webcode-runner.test.ts holds it to the
// copy react-dom itself requires).
import scheduler from '../../../node_modules/.pnpm/node_modules/scheduler/cjs/scheduler.production.js?raw';

/*
 * W12 (FE-2): React in the frame. The texts of React's production CommonJS files, read by the bundler from the installed
 * packages (next.config.ts gives `.js?raw` the text type; Vite, which runs the tests, reads `?raw` itself), so nothing is
 * copied into the repository and the version is the lockfile's. The frame's document carries them as modules of its
 * registry (webDocument), each with its own license header, exactly as published. Only a lazy import reaches this module
 * (modules-frame.ts, itself loaded lazily), the first time a page's modules use React: no other page loads it.
 *
 * Exactly what the registry needs: react, react/jsx-runtime (what JSX compiles to), react-dom, react-dom/client and
 * scheduler, which react-dom/client requires. They require nothing else (`process.env.NODE_ENV` is given as production).
 */
const text = (m: unknown): string => typeof m === 'string' ? m : String((m as { default?: unknown } | null)?.default ?? '');
export const REACT_FILES: Record<string, string> = {
  scheduler: text(scheduler), react: text(react), 'react/jsx-runtime': text(reactJsxRuntime), 'react-dom': text(reactDom), 'react-dom/client': text(reactDomClient),
};
/** The runtime, after making sure every file is there as React's own text (a failed or empty chunk is not a React). */
export function reactRuntime(): Record<string, string> {
  if (Object.values(REACT_FILES).some(t => !t.includes('@license React'))) throw new Error(TS_UNAVAILABLE);
  return REACT_FILES;
}
