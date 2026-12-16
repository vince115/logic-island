import { test, expect, type Page } from '@playwright/test';
import { lessons } from '@/content/curriculum';
import { drawn } from './browser-input';

/*
 * WIDE-CHOICES (2026-12-16): globals.css made every input but a slider as wide as its place, so a radio or a checkbox whose
 * component gives it no size of its own was 44 to 235 px wide on a phone and up to 703 on a computer, with its words at
 * the far end or pressed into a column of single characters. These are all the lessons where one was wider than 24 px, as
 * measured in the 449 of that day (TESTING_STATUS). Each failed before the repair.
 */
const WIDE = ['CLD02', 'CLD05', 'CN01', 'CN02', 'CN04', 'DB15', 'DSY01', 'DSY05', 'DSY06', 'DSY08', 'DSY09', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD11', 'IXD13',
  'KUB13', 'KUB15', 'MIS03', 'MIS10', 'SA01', 'SA02', 'SA12', 'UI02', 'UI10', 'UX03'] as const;

/** Every radio and checkbox on the page: its width, and the size of what can be pressed for it (its label, or itself). */
const choices = (page: Page) => page.locator('main').evaluate(main => [...main.querySelectorAll<HTMLInputElement>('input[type=radio], input[type=checkbox]')].flatMap(input => {
  const box = input.getBoundingClientRect(), row = (input.closest('label') ?? input).getBoundingClientRect();
  return box.width ? [{ what: (input.closest('label')?.textContent ?? input.getAttribute('aria-label') ?? '').slice(0, 30), width: Math.round(box.width), press: Math.round(Math.min(row.width, row.height)) }] : [];
}));

for (const id of WIDE) test(`${id}：單選鈕與勾選框沒有被拉寬，手機上至少有 24 px 可以按`, async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
  // Its boards and explorers are there (each is a file of its own), and nothing on it still waits to be switched on.
  await expect(page.locator('main p', { hasText: /^\S+正在載入…/ })).toHaveCount(0);
  await expect(page.locator('fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  await drawn(page);
  const all = await choices(page);
  expect(all.length).toBeGreaterThan(0);
  expect(all.filter(c => c.width > 24)).toEqual([]);
  if (page.viewportSize()!.width <= 760) expect(all.filter(c => c.press < 24)).toEqual([]);
});
