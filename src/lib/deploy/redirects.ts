import { p9PrototypeEnabled } from '../p9/flag';

/**
 * The site's redirects, for next.config.ts and (a static export has none of its own) for the static host's `_redirects`.
 * A `:name` in the source is one path segment. Query strings carry over to the destination.
 */
export interface SiteRedirect { source: string; destination: string; permanent: boolean }
const P9_REGIONS = ['cs', 'ai', 'design', 'web', 'sys'];

export const siteRedirects = (): SiteRedirect[] => [
  // 2026-11-02 (Phase E.5): /visualize listed the same six labs as /learn, and /visualize/<slug> rendered the same page
  // as /learn/<slug>. Both now live only under /learn (互動實驗島, Interactive Lab Island); the old addresses redirect
  // there permanently (308).
  { source: '/visualize', destination: '/learn', permanent: true },
  { source: '/visualize/:slug', destination: '/learn/:slug', permanent: true },
  // P9: the world overview is `/` and a region is `/<region>` in a P9 build; the old review addresses /p9 and
  // /p9/<region> (with ?island=…) send there (307). Without the flag there is no redirect and /p9 is a 404.
  ...(p9PrototypeEnabled() ? [{ source: '/p9', destination: '/', permanent: false }, ...P9_REGIONS.map(r => ({ source: `/p9/${r}`, destination: `/${r}`, permanent: false }))] : []),
];
