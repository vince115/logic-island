import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonMeta } from '@/content/curriculum/schema';
import { drawn } from './browser-input';
import { enlargeText } from './large-text';

/*
 * ANSWER-BOXES (2026-12-16): in the exercises that ask for several values, a row's name did not wrap, so on a phone a long
 * one pushed the box beside it out of sight: KUB14 hid 10 of its 12 at 390 px, until the table was scrolled sideways. All
 * 454 lessons of that day were measured at these widths, with both text sizes: only lessons with devops exercises had it,
 * 12 of them (TESTING_STATUS). These are all the lessons with such an exercise, new ones too.
 */
const blanks = (id: LessonMeta['lessonId']) => (curriculum.contents[id]?.devops?.exercises ?? []).flatMap(e => e.kind === 'table' ? e.blanks : []).length;
const LESSONS = lessons.filter(l => l.lessonStatus === 'complete' && blanks(l.lessonId));

/** The boxes of the tables to fill in: those not wholly in sight before anything is scrolled sideways, too narrow to type in, or with something else in front. */
const amiss = (page: Page) => page.locator('main article table input:not([type=checkbox])').evaluateAll(all => all.flatMap(input => {
  // Up and down only: scrollIntoView would scroll the table sideways too, and show the box this looks for.
  scrollBy({ top: input.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
  let around = input.parentElement!; while (around.tagName !== 'MAIN' && !/auto|scroll/.test(getComputedStyle(around).overflowX)) around = around.parentElement!;
  const box = input.getBoundingClientRect(), end = Math.min(around.getBoundingClientRect().right, document.documentElement.clientWidth), hidden = Math.max(0, Math.round(box.right - end));
  const pressed = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === input;
  return hidden > 1 || box.width < 64 || !pressed ? [{ box: (input as HTMLInputElement).labels?.[0]?.textContent, hidden, width: Math.round(box.width), pressed }] : [];
}));

for (const l of LESSONS) test(`${l.lessonId}：手機上，練習表格的每一格不用先往左滑就看得到、按得到`, async ({ page }) => {
  await page.goto(`/curriculum/${l.slug}`);
  await expect(page.locator('main article table input:not([type=checkbox])')).toHaveCount(blanks(l.lessonId));
  await expect(page.locator('fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  for (const text of ['一般', '200%']) {
    if (text === '200%') await enlargeText(page);
    for (const width of [320, 375, 390]) {
      await page.setViewportSize({ width, height: 844 });
      // For a frame after the change the page still has the room around the table of the width before: boxes 56 px wide instead of 72.
      await drawn(page);
      expect(await amiss(page), `${width} px，文字 ${text}`).toEqual([]);
    }
  }
});
