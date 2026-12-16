import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { courses } from '@/content/courses';
import { implementedToolLabs } from '@/content/world/labs';
import { REGION_IDS } from '@/content/world/types';
import { drawn } from './browser-input';
import { cutButtons, enlargeText } from './large-text';
import { settled } from './web-previews';

/*
 * Every published lesson, and every other page of the site, at 320 and 390 px with 200% text (all nine sizes doubled) does
 * not scroll sideways, once all its parts have loaded. Long runs that may not be broken are the usual cause: a legend line
 * 「頭：«include»、«extend»（箭」 (SA06, SA20; LEGEND-WRAP), a callout title 「proxy_ignore_headers」 or
 * 「@Retention(RUNTIME)：」 (SRV11, PL18, KUB15), a label beside its input (A18). Nested packet layers that each add
 * their padding (CN01, CN06) and an ordering card whose inline code stood as columns of its own (DSY10) were the others
 * (NARROW-200), and so were the file names of a web project, 「components/Recommendations.tsx」, above its code and its
 * editors, and the address bar of the Next.js model (FE09–FE13, FE15; FE-NARROW). When the headings grew too (LARGE-TEXT-ALL,
 * 2026-12-17), a long word in one, 「progressDeadlineSeconds」, was the cause in 41 lessons. A box that scrolls by itself, such as
 * a wide table or a terminal transcript, is not a page that scrolls. A box that hides what does not fit must not hide a button
 * either (`cutButtons`).
 */
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** With the text already large: a phone's width after the other, in the page as it is (a lesson is not loaded twice). */
async function neverSideways(page: Page) {
  const over: Record<number, number> = {}, cut: Record<number, unknown> = {};
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 568 }); await drawn(page); over[width] = await noOverflow(page); cut[width] = await cutButtons(page); }
  expect(over, '文字 200% 時多出的寬度（px）').toEqual({ 320: 0, 390: 0 });
  expect(cut, '文字 200% 時被框裁掉的按鈕').toEqual({ 320: [], 390: [] });
}

for (const lesson of lessons.filter(l => l.lessonStatus === 'complete')) test(`${lesson.lessonId}：320 與 390 px、文字 200% 時頁面不水平捲動`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`/curriculum/${lesson.slug}`);
  // Every part that loads by itself has loaded: no gate is still disabled, and a model exercise shows its editor's
  // legend (the editor is a chunk of its own).
  await page.waitForLoadState('networkidle');
  await expect(page.locator('fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  for (const e of curriculum.contents[lesson.lessonId]?.models?.exercises ?? []) await expect(page.getByRole('article', { name: e.title, exact: true }).getByRole('list', { name: /符號說明$/ })).not.toHaveCount(0);
  // A web preview's page adds parts of its own once it runs: an address bar, the tests' results, the console.
  if (curriculum.contents[lesson.lessonId]?.webCode) await settled(page);
  await enlargeText(page);
  await neverSideways(page);
});

// /islands has its own test below. A region's map (/cs, /world/cs) and /trials are not there without their flags, here and on the site.
const OTHERS = ['/', '/learn', ...courses.map(c => `/learn/${c.slug}`), ...implementedToolLabs().map(l => `/learn/${l.id}`), '/curriculum', '/islands/legacy', ...REGION_IDS.map(region => `/regions/${region}`)];
for (const path of OTHERS) test(`${path}：320 與 390 px、文字 200% 時頁面不水平捲動`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  expect((await page.goto(path))!.status()).toBe(200);
  await page.waitForLoadState('networkidle');
  await enlargeText(page);
  await neverSideways(page);
});

// The header's button was as narrow as one character there, so its name stood on its end: 選 above 單.
for (const id of ['FE15', 'SA06', 'CLD01'] as const) test(`${id}：320 px、文字 200% 時「選單」在同一行，按鈕包得住文字`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
  const button = page.getByRole('button', { name: '選單', exact: true });
  await expect(button).toBeVisible();
  await enlargeText(page);
  const at = await button.evaluate(b => { const range = document.createRange(); range.selectNodeContents([...b.childNodes].find(n => n.nodeType === Node.TEXT_NODE)!); const text = range.getBoundingClientRect(), box = b.getBoundingClientRect(); return { lines: range.getClientRects().length, inside: text.top >= box.top && text.bottom <= box.bottom && text.right <= box.right }; });
  expect(at).toEqual({ lines: 1, inside: true });
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// The small line above the old island map's title was one row, its words beside 「PROTOTYPE 02A」, wider than a phone.
// At 390 px only WebKit's letters were too wide for it; GitHub runs Chromium, where 320 px is the one that failed.
for (const width of [320, 390] as const) test(`/islands：${width} px、文字 200% 時頁面不水平捲動`, async ({ page }) => {
  await page.setViewportSize({ width, height: 568 });
  await page.goto('/islands');
  await expect(page.getByRole('heading', { level: 1, name: /邏輯群島/ })).toBeVisible();
  await enlargeText(page);
  expect(await noOverflow(page), `${width} px、文字 200% 沒有水平溢出`).toBeLessThanOrEqual(0);
});
