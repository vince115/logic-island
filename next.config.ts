import type { NextConfig } from 'next';
import { CONNECTIONS } from './src/lib/deploy/connections';
import { siteRedirects } from './src/lib/deploy/redirects';
import { staticExport } from './src/lib/deploy/static-export';

const nextConfig: NextConfig = {
  // INFRA-CF-01 (docs/planning/INFRA_CF_01.md): every page is prerendered, so the site can also be built as plain files.
  ...(staticExport() ? { output: 'export' as const } : {}),
  // INFRA-CF-02 (docs/planning/INFRA_CF_02.md): part of the name of every hashed file (scripts, styles, fonts, wasm, workers).
  // Leave it as it is. Until 2026-12-15 a 404 for such a file came with a one-year cache time, and Chromium browsers that got
  // one during a deployment never ask for that name again: new names are what brings their lessons back. Removing the salt, or
  // going back to an earlier value, brings the old names back, and the fault with them. Change it, to the date of the change,
  // only when browsers hold wrong answers for the present names again: every visitor then downloads every file once more.
  outputHashSalt: '2026-12-15',
  // INFRA-CF-02: the workflow builds what is online once more for its files. With the commit as build id, both builds agree.
  ...(process.env.LOGIC_ISLAND_SITE_COMMIT ? { generateBuildId: () => process.env.LOGIC_ISLAND_SITE_COMMIT! } : {}),
  // T.3J (docs/exam-system/34): the private question bank is read from disk at build time, never shipped with a route.
  outputFileTracingExcludes: { '*': ['private/**'] },
  // FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): the TypeScript library declarations the lesson pages' compiler
  // checks against, and the compiler's license and third-party notices, are imported as text with `?raw` (as Vite, which
  // runs the tests, reads it) straight from the installed `typescript` package: nothing is copied into the repository.
  // W12 (FE-2): likewise React's production CommonJS files that the lesson frame runs (`.js?raw`), React's declarations
  // and the DOM library the module pages are checked against, and the declaration packages' LICENSE files.
  turbopack: {
    rules: {
      '*.d.ts': { condition: { query: '?raw' }, type: 'text' },
      '*.txt': { condition: { query: '?raw' }, type: 'text' },
      '*.js': { condition: { query: '?raw' }, type: 'text' },
      'LICENSE': { condition: { query: '?raw' }, type: 'text' },
    },
  },
  // A static export has no server to redirect or to send headers: scripts/deploy/static-site.ts writes the same for the host.
  ...(staticExport() ? {} : { redirects: async () => siteRedirects(), headers: async () => [{ source: '/:path*', headers: [{ key: CONNECTIONS.name, value: CONNECTIONS.value }] }] }),
};

export default nextConfig;
