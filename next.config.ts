import type { NextConfig } from 'next';
import { p9PrototypeEnabled } from './src/lib/p9/flag';

const P9_REGIONS = 'cs|ai|design|web|sys';

const nextConfig: NextConfig = {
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
  // 2026-11-02 (Phase E.5): /visualize listed the same six labs as /learn, and /visualize/<slug> rendered the same page
  // as /learn/<slug>. Both now live only under /learn (互動實驗島, Interactive Lab Island); the old addresses redirect
  // there permanently (308). Query strings carry over to the destination.
  redirects() {
    return [
      { source: '/visualize', destination: '/learn', permanent: true },
      { source: '/visualize/:slug', destination: '/learn/:slug', permanent: true },
      // P9: the world overview is `/` and a region is `/<region>` in a P9 build; the old review addresses /p9 and
      // /p9/<region> (with ?island=…) send there (307, query kept). Without the flag there is no redirect and /p9 is a 404.
      ...(p9PrototypeEnabled() ? [
        { source: '/p9', destination: '/', permanent: false },
        { source: `/p9/:region(${P9_REGIONS})`, destination: '/:region', permanent: false },
      ] : []),
    ];
  },
};

export default nextConfig;
