import { expect, type Page } from '@playwright/test';

/** The four text sizes a lesson uses, twice as large (TESTING_STATUS: 200% text). */
const LARGE_TEXT = ':root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}';

/**
 * Makes the page's text twice as large, and returns once it is. Under reduced motion (as these tests run) globals.css
 * gives every element a 0.01 ms transition of every property, so right after the switch each element still has its old
 * size: a page measured then says nothing about large text. That let FE10's page pass at random as not too wide.
 * Not page.addStyleTag: on a page whose own examples log a blocked style (MOB13), Playwright gives up adding it.
 */
export async function enlargeText(page: Page) {
  const [before, after] = await page.evaluate(async css => {
    const text = [...document.querySelectorAll('main p')].find(p => p.textContent!.length > 20)!, size = () => parseFloat(getComputedStyle(text).fontSize);
    const before = size(), style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    for (let frame = 0; frame < 2; frame++) await new Promise(next => requestAnimationFrame(next));
    return [before, size()];
  }, LARGE_TEXT);
  expect(after, '文字已經是兩倍大').toBe(before * 2);
}
