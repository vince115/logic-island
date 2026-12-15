import { expect, type BrowserContext, type Page, type Request } from '@playwright/test';

/** Every address the browser has asked for since, in any tab or worker of the context. */
export function record(context: BrowserContext) {
  const urls = new Set<string>(), ahead = new Set<string>(), under = new Set<Request>(); let last = Date.now();
  context.on('request', r => {
    urls.add(r.url()); under.add(r); last = Date.now();
    if (r.headers()['next-router-segment-prefetch']?.endsWith('/__PAGE__')) ahead.add(new URL(r.url()).pathname.replace(/\/__next\.[^/]*$/, '') || '/');
  });
  for (const end of ['requestfinished', 'requestfailed'] as const) context.on(end as 'requestfinished', r => { under.delete(r); last = Date.now(); });
  const paths = () => [...urls].map(u => new URL(u).pathname);
  return {
    urls, asked: (path: string) => paths().some(p => p === path || p.startsWith(`${path}/`) || p.startsWith(`${path}.`)),
    /**
     * Whether Next has fetched the page itself ahead, not just the list of its parts. A header of the request says which
     * part it wants, on both kinds of site; the address says so only on the static one (`/x/__next.….__PAGE__.txt`), and
     * is the page's own with `next start`, which main's E2E uses.
     */
    fetched: (path: string) => ahead.has(path),
    /**
     * Until the page has asked for all it will: nothing under way, nothing new for half a second, and the page with nothing
     * to do. Not 'networkidle': with the browser slowed six times, FE15 had it when 24 of its 85 requests had been made, and
     * in half of the runs of this test it never came.
     */
    async settled(page: Page) {
      for (let seen = -1; seen !== urls.size;) {
        seen = urls.size;
        await expect.poll(() => under.size ? [...under].map(r => r.url()) : Date.now() - last < 500 ? ['剛剛才要過'] : [], { message: '沒有進行中的請求', intervals: [100], timeout: 20_000 }).toEqual([]);
        await page.evaluate(() => new Promise<void>(done => { if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 5000 }); else setTimeout(done, 100); }));
      }
    },
  };
}
