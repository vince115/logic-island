import { expect, type Page } from '@playwright/test';

/** Every preview's page has run and what it reported is shown, and nothing has changed its height for a second. */
export async function settled(page: Page) {
  let last = '', since = 0;
  await expect.poll(async () => {
    const now = await page.evaluate(() => {
      const all = [...document.querySelectorAll('[data-web-preview]')];
      return { done: all.length > 0 && all.every(p => p.querySelector('iframe') && p.querySelector('details pre') && !/正在(載入|檢查型別|執行測試)/.test(p.textContent ?? '')), heights: all.map(p => p.getBoundingClientRect().height).join() };
    });
    if (!now.done || now.heights !== last) { last = now.heights; since = Date.now(); }
    return now.done ? Date.now() - since : -1;
  }, { intervals: [50], timeout: 60_000 }).toBeGreaterThan(1000);
}
