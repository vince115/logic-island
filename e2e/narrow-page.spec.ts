import { test, expect, type Page } from '@playwright/test';
import { lessons } from '@/content/curriculum';

// LEGEND-NARROW (2026-12-16): a page that gets narrower after it was drawn, as when a phone is turned upright, fits its
// new width. WebKit kept the titles of the exercises' fieldsets at their old width and the page scrolled sideways, by
// 9 px from 390 to 320 px and 231 px from 667 to 375 px. Only WebKit shows it (Playwright's; not measured on an
// iPhone): Chromium and Firefox pass without the fix too, and tests/fieldset-layout.test.ts reads the styles for them.
// One page of each component that has fieldsets with titles.
const PAGES: readonly (readonly [string, string])[] = [
  ['MIS01', '個案題：分類'],
  ['IXD05', '個案題：矩陣與單選'],
  ['SA09', '模型編輯器'],
  ['DSY03', '設計控制面板'],
  ['CLD14', '復原方案'],
  ['ML01', '機器學習的選擇題'],
  ['DL21', '檢查點探索器'],
  ['css-grid-playground', 'CSS Grid 實驗室'],
];
const url = (id: string) => { const lesson = lessons.find(l => l.lessonId === id); return lesson ? `/curriculum/${lesson.slug}` : `/learn/${id}`; };
/** The titles that are wider than the fieldset they belong to, and how far the page goes past the screen. */
const measure = (page: Page) => page.evaluate(() => ({
  over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  wide: [...document.querySelectorAll('main fieldset > legend')].filter(l => l.getBoundingClientRect().right > l.parentElement!.getBoundingClientRect().right + 0.5).map(l => l.textContent!.slice(0, 20)),
}));

for (const [id, what] of PAGES) {
  test(`${id}（${what}）：橫放載入再轉成直放，標題跟著變窄，頁面不會左右捲動`, async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.goto(url(id));
    await expect(page.locator('main fieldset > legend').first()).toBeVisible();
    await expect(page.locator('main fieldset:has(> legend) :is(input, select, button)').first()).toBeEnabled();
    await expect.poll(() => measure(page), '橫放').toEqual({ over: 0, wide: [] });
    for (const [width, height] of [[375, 667], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => measure(page), `${width} px`).toEqual({ over: 0, wide: [] });
    }
  });
}
