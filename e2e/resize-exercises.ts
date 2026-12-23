import { expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { WEB_FILE_LABELS, WEB_LIMITS, type WebExercise, type WebStep } from '@/lib/webcode/lesson';

/** For one-pixel-resize.spec.ts and page-zoom.spec.ts: exercises whose check gives its page another width (KNOWN_ISSUES P1-56). */
export interface Found { slug: string; id: string; x: WebExercise }
const all: Found[] = lessons.flatMap(l => (curriculum.contents[l.lessonId]?.webCode?.exercises ?? []).map(x => ({ slug: l.slug, id: l.lessonId, x })));
/** The exercise with this id. */
export const exercise = (id: string): Found => { const found = all.find(f => f.x.id === id); if (!found) throw new Error(`no exercise ${id}`); return found; };
/** The exercises with a resize of which this holds: the size it asks for, and the one from before (0: the lesson names none). */
const withResize = (holds: (to: number, from: number) => boolean) => all.filter(({ x }) => [x.steps, ...(x.variants ?? []).map(v => v.steps)].some((steps: readonly WebStep[]) => {
  let width = x.viewport?.width ?? 0;
  return steps.some(s => { if (!('do' in s) || s.do !== 'resize') return false; const from = width; width = s.width; return holds(s.width, from); });
}));
/** From one side of a breakpoint to the other. */
export const byOnePixel = withResize((to, from) => Math.abs(to - from) === 1);
/** Only the height is another. (One answered with a design panel's controls has no editor to write in.) */
export const sameWidth = withResize((to, from) => to === from).filter(({ x }) => !(x.design && 'controls' in x.design));

/** Whether each of the exercise's checks passes with these files, in the order of the page; the last may be a hidden one. */
export async function results(page: Page, x: WebExercise, files: WebExercise['solution']) {
  const box = page.locator(`[data-web-exercise="${x.id}"]`);
  for (const file of ['html', 'css', 'js'] as const) if (x.starter[file] !== undefined) await box.getByRole('textbox', { name: `${x.title}：${WEB_FILE_LABELS[file]}` }).fill(files[file] ?? x.solution[file]!);
  await expect(box.locator('li[data-ok]')).toHaveCount(0);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText(/全部通過。|還沒通過/).first()).toBeVisible({ timeout: 2 * WEB_LIMITS.timeoutMs });
  const rows = await box.locator('li[data-ok]').evaluateAll(list => list.map(li => [li.getAttribute('data-ok') === 'true', li.textContent] as const));
  expect(rows.length).toBeGreaterThan(1);
  return rows;
}
/** The checks that do not pass, in the page's words. */
export const missed = (rows: Awaited<ReturnType<typeof results>>) => rows.filter(([ok]) => !ok).map(([, text]) => text);
