import { expect, type Page } from '@playwright/test';
import { drawn } from './browser-input';

/** The four text sizes a lesson uses, twice as large (TESTING_STATUS: 200% text). */
const LARGE_TEXT = ':root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}';

/**
 * Makes the page's text twice as large, and returns once it is (`drawn` says why that is not at once). A page measured
 * before that says nothing about large text: FE10's passed at random as not too wide.
 * Not page.addStyleTag: on a page whose own examples log a blocked style (MOB13), Playwright gives up adding it.
 */
export async function enlargeText(page: Page) {
  const size = () => page.evaluate(() => parseFloat(getComputedStyle([...document.querySelectorAll('main p')].find(p => p.textContent!.length > 20)!).fontSize));
  const before = await size();
  await page.evaluate(css => { const style = document.createElement('style'); style.textContent = css; document.head.append(style); }, LARGE_TEXT);
  await drawn(page);
  expect(await size(), '文字已經是兩倍大').toBe(before * 2);
}
