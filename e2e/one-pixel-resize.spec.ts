import { expect, test, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { WEB_FILE_LABELS, WEB_LIMITS, type WebExercise, type WebStep } from '@/lib/webcode/lesson';

/*
 * ONE-PIXEL (KNOWN_ISSUES P1-53): an exercise about a breakpoint measures its page on both sides of it, at 599 and then at
 * 600 px. The check frame took any width at most 1 px off for the new one, so it went on before 600 was there. Chromium
 * and WebKit had the new width in time; Firefox keeps the second of two quick changes until something asks for a size,
 * and a check of a style asks for none: a right answer to RWD11's exercise was refused there, every time.
 * Every exercise with such a step is here, whichever lesson it is in: its right answer passes, and each of its wrong ones
 * does not. playwright.isolation.config.ts runs this in WebKit and Firefox too: in Chromium it passed before the fix.
 */
const byOnePixel = (x: WebExercise) => [x.steps, ...(x.variants ?? []).map(v => v.steps ?? x.steps)].some((steps: readonly WebStep[]) => {
  let width = x.viewport?.width ?? 0;
  return steps.some(s => { if (!('do' in s) || s.do !== 'resize') return false; const by = Math.abs(s.width - width); width = s.width; return by === 1; });
});
const found = lessons.flatMap(l => (curriculum.contents[l.lessonId]?.webCode?.exercises ?? []).filter(byOnePixel).map(x => ({ slug: l.slug, id: l.lessonId, x })));

/** Whether each of the exercise's checks passes with these files, in the order of the page; the last may be a hidden one. */
async function results(page: Page, x: WebExercise, files: WebExercise['solution']) {
  const box = page.locator(`[data-web-exercise="${x.id}"]`);
  for (const file of ['html', 'css', 'js'] as const) if (x.starter[file] !== undefined) await box.getByRole('textbox', { name: `${x.title}：${WEB_FILE_LABELS[file]}` }).fill(files[file] ?? x.solution[file]!);
  await expect(box.locator('li[data-ok]')).toHaveCount(0);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText(/全部通過。|還沒通過/).first()).toBeVisible({ timeout: 2 * WEB_LIMITS.timeoutMs });
  return box.locator('li[data-ok]').evaluateAll(all => all.map(li => [li.getAttribute('data-ok') === 'true', li.textContent] as const));
}

test('有「只差 1 px」換寬度步驟的練習都找到了', () => {
  expect(found.map(f => f.x.id)).toEqual(expect.arrayContaining(['rwd07-ex-overlap', 'rwd11-ex-reflow']));
});

for (const { slug, id, x } of found) test(`${id}「${x.title}」：斷點兩側都量在該量的寬度`, async ({ page }) => {
  await page.goto(`/curriculum/${slug}`);
  const right = async () => {
    const all = await results(page, x, x.solution);
    expect(all.length).toBeGreaterThan(1); expect(all.filter(([ok]) => !ok).map(([, text]) => text)).toEqual([]);
  };
  // The right answer again after each wrong one: before the fix Firefox had the width in time once in 39 checks.
  await right();
  for (const m of x.mistakes) { expect((await results(page, x, m.files)).every(([ok]) => ok), m.why.slice(0, 30)).toBe(false); await right(); }
});
