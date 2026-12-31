/** Passes every request on to the public site's Worker, unchanged. Without it there is nothing to show: 503. */
const entry = { fetch: (request, env) => env.SITE ? env.SITE.fetch(request) : new Response('Not available.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }) };
export default entry;
