import { expect, test } from '@playwright/test';
import { addressOf, close, hint, listen, type Outside } from './link-hint-page';

/*
 * Issue 340: what a <link> in a preview still does in WebKit and Firefox, which do not know the site's Connection-Allowlist
 * header. This is a KNOWN GAP, measured, not a pass: `preconnect` reaches the host the page names, so a name can carry words
 * out. Two things are held here. No more than that connection leaves: no request, so no path, no query and no cookie (a name looked
 * up for `dns-prefetch`, in Firefox, is not seen by a server: KNOWN_ISSUES). And the
 * gap is still there: when the test fails because nothing arrives, the browser has learned the header (or closed the gap in
 * another way); look again at the issue, at KNOWN_ISSUES P1-44 and at what the site says about it.
 * Run by playwright.isolation.config.ts only.
 */
// Playwright turns Firefox's early connections off; 6 is Firefox's own setting. Without it nothing would leave here, and that would say nothing.
test.use({ launchOptions: { firefoxUserPrefs: { 'network.http.speculative-parallel-limit': 6 } } });

let outside: Outside, got: string[] = [];
test.beforeAll(async () => { outside = await listen(what => got.push(what)); });
test.afterAll(() => close(outside));
test.beforeEach(() => { got = []; });

for (const [where, name] of [['page', '預覽的頁面'], ['nested', '預覽裡沒有程式的子框架']] as const)
  test(`已知缺口（issue 340）：${name}用 <link rel="preconnect"> 仍會連到指定的主機，但送不出請求`, async ({ page }) => {
    await hint(page, outside, where);
    await expect.poll(() => got).toContain('preconnect: connection');
    // A request would follow its connection at once: in Chromium's control all have arrived within a second.
    await new Promise(done => setTimeout(done, 3000));
    expect([...new Set(got)]).toEqual(['preconnect: connection']);
    // The control for "no request": the same hosts do see one from this browser when an ordinary page makes it.
    await page.goto(addressOf(outside, 'preconnect', 'control'));
    expect(got).toContain('preconnect: /control?made-up-words');
  });
