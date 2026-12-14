/**
 * The site's public deployment, on either host: Vercel says so itself (VERCEL_ENV=production); the Cloudflare build is told
 * by its workflow (LOGIC_ISLAND_DEPLOY_ENV=production, scripts/deploy/static-site.ts checks it). The review builds of
 * unreleased work (P9, the world's review tools, the network preview) are refused there whatever other variable is set.
 */
export const productionDeployment = () => process.env.VERCEL_ENV === 'production' || process.env.LOGIC_ISLAND_DEPLOY_ENV === 'production';

/**
 * The public site's address (LOGIC_ISLAND_SITE_ORIGIN, e.g. https://example.org), known only to the build that makes it:
 * the canonical links and the sitemap are written with it, and left out of every other build.
 */
export function siteOrigin(): string | undefined {
  const origin = process.env.LOGIC_ISLAND_SITE_ORIGIN;
  if (origin && !/^https:\/\/[a-z0-9.-]+$/.test(origin)) throw new Error('LOGIC_ISLAND_SITE_ORIGIN must be https://<host> with nothing after it');
  return origin || undefined;
}
