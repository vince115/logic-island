import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';

/*
 * Every published lesson at 320 px with 200% text (TESTING_STATUS: the four text sizes doubled) does not scroll
 * sideways, once all its parts have loaded. Long runs that may not be broken are the usual cause: a legend line
 * 「頭：«include»、«extend»（箭」 (SA06, SA20; LEGEND-WRAP), a callout title 「proxy_ignore_headers」 or
 * 「@Retention(RUNTIME)：」 (SRV11, PL18, KUB15), a label beside its input (A18). Nested packet layers that each add
 * their padding (CN01, CN06) and an ordering card whose inline code stood as columns of its own (DSY10) were the others
 * (NARROW-200). A box that scrolls by itself, such as a wide table or a terminal transcript, is not a page that scrolls.
 *
 * Known exception: the web-code lessons' program editors are wider than the screen (FE09–FE13, FE15). The UX line
 * fixes them (KNOWN_ISSUES); until then their tests are expected to fail, and whoever fixes them removes them here.
 */
const LARGE_TEXT = ':root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}';
const UX_EDITORS = new Set(['FE09', 'FE10', 'FE11', 'FE12', 'FE13', 'FE15']);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const lesson of lessons.filter(l => l.lessonStatus === 'complete')) test(`${lesson.lessonId}：320 px、文字 200% 時頁面不水平捲動`, async ({ page }) => {
  test.fail(UX_EDITORS.has(lesson.lessonId), '網頁預覽的程式編輯框比畫面寬，由 UX 線處理（KNOWN_ISSUES）');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`/curriculum/${lesson.slug}`);
  // Every part that loads by itself has loaded: no gate is still disabled, and a model exercise shows its editor's
  // legend (the editor is a chunk of its own).
  await page.waitForLoadState('networkidle');
  await expect(page.locator('fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  for (const e of curriculum.contents[lesson.lessonId]?.models?.exercises ?? []) await expect(page.getByRole('article', { name: e.title, exact: true }).getByRole('list', { name: /符號說明$/ })).not.toHaveCount(0);
  // Not page.addStyleTag: on a page whose own examples log a blocked style (MOB13), Playwright gives up adding it.
  await page.evaluate(css => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }, LARGE_TEXT);
  expect(await noOverflow(page), '320 px、文字 200% 沒有水平溢出').toBeLessThanOrEqual(0);
});
