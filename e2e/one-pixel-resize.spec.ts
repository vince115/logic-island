import { expect, test, type Page } from '@playwright/test';
import type { WebExercise } from '@/lib/webcode/lesson';
import { byOnePixel, missed, results } from './resize-exercises';

/*
 * ONE-PIXEL (KNOWN_ISSUES P1-56): an exercise about a breakpoint measures its page on both sides of it, at 599 and then at
 * 600 px. The check frame took any width at most 1 px off for the new one, so it went on before 600 was there. In time it
 * mostly was; but Firefox keeps the second of two quick changes until something asks for a size, and a check of a style
 * asks for none: a right answer to RWD11's exercise was refused there, every time. And with the width half a second late,
 * as on a slow machine, the right answers to all of these were refused in every browser.
 * Every exercise with such a step is here, whichever lesson it is in. playwright.isolation.config.ts runs this in WebKit
 * and Firefox too. What a zoomed page does to these widths: page-zoom.spec.ts.
 */
/** The answer with one of its breakpoints 1 px too low or too high: right everywhere but at one width. */
const moved = (x: WebExercise) => (['html', 'css'] as const).flatMap(file => {
  const text = x.solution[file] ?? '';
  return [...text.matchAll(/(\((?:min-|max-)?width\s*(?::|[<>]=?)\s*)(\d+)(?=px\))/g)].flatMap(m => [-1, 1].map(by => {
    const at = m.index + m[1].length, px = String(Number(m[2]) + by);
    return { name: `${m[0]}px) → ${px}`, files: { [file]: text.slice(0, at) + px + text.slice(at + m[2].length) } };
  }));
});
/** The check frame asks the page around it for a width: the page now hears of it `ms` later, and of one width never. */
const answerLate = (page: Page, how: { ms: number; never?: number }) => page.addInitScript(({ ms, never }) => {
  if (window !== window.top) return;
  const add = window.addEventListener.bind(window), remove = window.removeEventListener.bind(window), later = new Map<unknown, (e: MessageEvent) => void>();
  window.addEventListener = ((type: string, on: (e: Event) => void, options?: boolean) => {
    if (type !== 'message') { add(type, on, options); return; }
    const mine = (e: MessageEvent) => { if (e.data?.kind !== 'resize') on(e); else if (e.data.width !== never) window.setTimeout(on, ms, e); };
    later.set(on, mine); add('message', mine, options);
  }) as typeof window.addEventListener;
  window.removeEventListener = ((type: string, on: (e: Event) => void, options?: boolean) => {
    if (type === 'message' && later.has(on)) { remove('message', later.get(on)!, options); later.delete(on); } else remove(type, on, options);
  }) as typeof window.removeEventListener;
}, how);

test('有「只差 1 px」換寬度步驟的練習都找到了', () => {
  expect(byOnePixel.map(f => f.x.id)).toEqual(expect.arrayContaining(['rwd07-ex-overlap', 'rwd11-ex-reflow']));
  for (const { x } of byOnePixel) expect(moved(x).length, x.id).toBeGreaterThanOrEqual(2);
});

for (const { slug, id, x } of byOnePixel) {
  test(`${id}「${x.title}」：正確答案通過；常見的錯誤與差 1 px 的斷點都不通過`, async ({ page }) => {
    await page.goto(`/curriculum/${slug}`);
    const right = async (when: string) => expect(missed(await results(page, x, x.solution)), when).toEqual([]);
    await right('at first');
    for (const [i, wrong] of [...x.mistakes.map(m => ({ name: m.why.slice(0, 30), files: m.files })), ...moved(x)].entries()) {
      expect(missed(await results(page, x, wrong.files)), wrong.name).not.toEqual([]);
      // Again and again: before the fix Firefox had the width in time once in 39 checks.
      if (i < 2) await right(`after ${wrong.name}`);
    }
  });

  test(`${id}「${x.title}」：寬度晚 0.6 秒才換好，仍然量在新的寬度`, async ({ page }) => {
    await answerLate(page, { ms: 600 });
    await page.goto(`/curriculum/${slug}`);
    expect(missed(await results(page, x, x.solution))).toEqual([]);
    const [wrong] = moved(x);
    expect(missed(await results(page, x, wrong.files)), wrong.name).not.toEqual([]);
  });
}

test('寬度一直沒有換：說這個操作無法執行，不把舊的寬度當成新的', async ({ page }) => {
  const { slug, x } = byOnePixel.find(f => f.x.id === 'rwd07-ex-overlap')!;
  await answerLate(page, { ms: 0, never: 701 });
  await page.goto(`/curriculum/${slug}`);
  // From 700 px, which is there, to 701 px, which never is: the last check would pass at 700 px too, and is not judged there.
  const rows = await results(page, x, x.solution);
  expect(rows.map(([ok]) => ok)).toEqual([true, true, true, true, true, false]);
  expect(rows.at(-1)![1]).toContain('無法把頁面的寬度改成 701px：這個操作無法執行。');
});
