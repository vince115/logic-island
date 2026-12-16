import { expect, test, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { addStyle } from './browser-input';

/*
 * SAMPLE-BOXES (2026-12-16): the input and the output of a programming exercise's samples. On a computer each used to get about
 * 150 px of a card of 800, because the note under them spans every column of the grid and kept the empty ones open; a program's
 * output was folded beside free space. A phone's layout stays as it was: beside each other at 390 px, one under the other at 320.
 */
const SAMPLE = ['OPS07', 'F01'];
const open = async (page: Page, id: string, width: number, height = 900) => {
  await page.setViewportSize({ width, height }); await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
  await addStyle(page, '*{transition:none!important}');
};
/** Every sample of the page: the two boxes inside the sample's own width. */
const samples = (page: Page) => page.locator('main article [class*="_sample"]').evaluateAll(l => l.map(s => {
  const own = s.getBoundingClientRect(), [a, b] = [...s.querySelectorAll(':scope > div')].map(d => d.getBoundingClientRect());
  return { left: Math.round(a.left - own.left), right: Math.round(own.right - b.right), beside: Math.abs(a.top - b.top) < 1, same: Math.abs(a.width - b.width) < 1 };
}));
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const id of SAMPLE) test(`${id}：範例的輸入與輸出並排，用滿練習卡的寬度；390 px 並排、320 px 上下排，頁面不會左右捲動`, async ({ page }) => {
  for (const width of [1440, 1024, 768, 390]) {
    await open(page, id, width); const all = await samples(page); expect(all.length).toBeGreaterThan(0);
    for (const s of all) expect(s, `${width} px`).toEqual({ left: 0, right: 0, beside: true, same: true });
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
  await open(page, id, 320); for (const s of await samples(page)) expect(s, '320 px').toEqual({ left: 0, right: 0, beside: false, same: true });
  expect(await sideways(page), '320 px').toBeLessThanOrEqual(0);
});
