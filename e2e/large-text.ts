import { expect, type Page } from '@playwright/test';
import { addStyle } from './browser-input';

/** The four text sizes a lesson uses, twice as large (TESTING_STATUS: 200% text). */
const LARGE_TEXT = ':root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}';

/**
 * Makes the page's text twice as large, and returns once it is (`drawn` says why that is not at once). A page measured
 * before that says nothing about large text: FE10's passed at random as not too wide.
 */
export async function enlargeText(page: Page) {
  const size = () => page.evaluate(() => parseFloat(getComputedStyle([...document.querySelectorAll('main p')].find(p => p.textContent!.length > 20)!).fontSize));
  const before = await size();
  await addStyle(page, LARGE_TEXT);
  expect(await size(), '文字已經是兩倍大').toBe(before * 2);
}

/** All of the site's text sizes, twice as large: a page's headings and the site's header too. */
export async function enlargeEveryText(page: Page) {
  const name = () => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.site-header .brand')!).fontSize));
  const before = await name();
  const sizes = await page.evaluate(() => { const root = getComputedStyle(document.documentElement); return ['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'].map(size => [size, parseFloat(root.getPropertyValue(`--text-${size}`))] as const); });
  await addStyle(page, `:root{${sizes.map(([size, px]) => `--text-${size}:${px * 2}px!important`).join(';')}}`);
  expect(await name(), '文字已經是兩倍大').toBe(before * 2);
}
