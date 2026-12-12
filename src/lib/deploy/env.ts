/**
 * The site's public deployment, on either host: Vercel says so itself (VERCEL_ENV=production); the Cloudflare build is told
 * by its workflow (LOGIC_ISLAND_DEPLOY_ENV=production, scripts/deploy/static-site.ts checks it). The review builds of
 * unreleased work (P9, the world's review tools, the network preview) are refused there whatever other variable is set.
 */
export const productionDeployment = () => process.env.VERCEL_ENV === 'production' || process.env.LOGIC_ISLAND_DEPLOY_ENV === 'production';
