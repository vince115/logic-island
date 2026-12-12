/**
 * INFRA-CF-01: the static site for Cloudflare Pages is `next build` with LOGIC_ISLAND_STATIC_EXPORT=1 (next.config.ts sets
 * `output: 'export'`). Such a build refuses a dynamic route with no page, which is what a route behind a feature flag
 * has while its flag is off. It gets one address instead, whose page answers notFound() like any other address there;
 * scripts/deploy/static-site.mjs then removes every page that answered notFound(), so the host answers 404 for them.
 * Any other build gets the list as it is.
 */
export const staticExport = () => process.env.LOGIC_ISLAND_STATIC_EXPORT === '1';
export const OFF_PARAM = 'off';
export const exportableParams = <K extends string>(params: Record<K, string>[], ...keys: K[]): Record<K, string>[] =>
  params.length || !staticExport() ? params : [Object.fromEntries(keys.map(k => [k, OFF_PARAM])) as Record<K, string>];
