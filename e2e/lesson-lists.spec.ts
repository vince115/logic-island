import { expect, test, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '../src/content/curriculum';

/*
 * The lists of the lesson pages show their marks (LIST-MARKERS, 2026-12-14): 1, 2, 3 where the order counts, a bullet
 * otherwise. Tailwind's reset takes the marks of every list away, and for a long time the lists did not ask for them
 * back. The style alone does not show that a reader sees them, so the test also looks for their ink.
 */
const WIDTHS = [320, 375, 1440];
const textLists = (id: (typeof lessons)[number]['lessonId']) => curriculum.contents[id]!.sections.flatMap(s => s.blocks).filter(b => b.type === 'list');
const plain = (s: string) => s.replace(/`/g, '');
/** One lesson of each island: the first with both kinds of list, else the first with any. */
const SAMPLE = [...new Set(lessons.map(l => l.islandId))].flatMap(island => {
  const written = lessons.filter(l => l.islandId === island && curriculum.contents[l.lessonId] && textLists(l.lessonId).length);
  return written.find(l => new Set(textLists(l.lessonId).map(b => !!b.ordered)).size === 2) ?? written[0] ?? [];
});

/**
 * Where the mark of a list's item is drawn, in px from the left edge of the list: the first and the last column of ink
 * between 12 px left of the list and the item's text; null when there is none. A page still moves while its previews
 * grow, so a picture counts only when the item was in the same place before and after it.
 */
async function mark(page: Page, item: Locator) {
  const place = () => item.evaluate(li => { const r = li.getBoundingClientRect(), list = li.parentElement!.getBoundingClientRect(); return { x: list.left - 12, y: r.top, width: r.left - list.left + 12, height: Math.min(r.height, 29) }; });
  let at = await place(), shot = '';
  await expect(async () => {
    await item.scrollIntoViewIfNeeded();
    at = await place(); shot = (await page.screenshot({ clip: at })).toString('base64');
    expect(await place()).toEqual(at);
  }).toPass();
  return page.evaluate(async ({ shot, width }) => {
    const image = new Image(); image.src = `data:image/png;base64,${shot}`; await image.decode();
    const canvas = document.createElement('canvas'), w = canvas.width = image.width, h = canvas.height = image.height, k = canvas.getContext('2d')!; k.drawImage(image, 0, 0);
    const { data } = k.getImageData(0, 0, w, h), value = (x: number, y: number) => data[(y * w + x) * 4] + data[(y * w + x) * 4 + 1] + data[(y * w + x) * 4 + 2];
    const inked = Array.from({ length: w }, (_, x) => x).filter(x => { for (let y = 0; y < h; y++) if (Math.abs(value(x, y) - value(x, 0)) > 150) return true; return false; });
    return inked.length ? { from: inked[0] * width / w - 12, to: (inked[inked.length - 1] + 1) * width / w - 12 } : null;
  }, { shot, width: at.width });
}
const styleOf = (list: Locator) => list.evaluate(l => `${l.tagName} ${getComputedStyle(l).listStyleType}`);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const lesson of SAMPLE) test(`${lesson.lessonId}：課文的清單有順序的顯示編號，其他的顯示項目符號；記號不超出清單`, async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    for (const ordered of [true, false]) {
      const block = textLists(lesson.lessonId).find(b => !!b.ordered === ordered);
      if (!block) continue;
      const list = page.locator(`main ${ordered ? 'ol' : 'ul'}`).filter({ hasText: plain(block.items[0]).slice(0, 20) }).first(), name = `${lesson.lessonId} ${width} px ${ordered ? 'ol' : 'ul'}`;
      expect(await styleOf(list), name).toBe(ordered ? 'OL decimal' : 'UL disc');
      const ink = await mark(page, list.locator('> li').nth(1));
      expect(ink, `${name}: the mark is drawn`).not.toBeNull();
      expect(ink!.from, `${name}: inside the list`).toBeGreaterThanOrEqual(0);
    }
    expect(await overflow(page), `${lesson.lessonId} ${width} px`).toBeLessThanOrEqual(0);
  }
});

test('編號有兩位數也不會被切掉；排序題的項目只有項目符號，編號只出現在參考解答（MIS18）', async ({ page }) => {
  const cases = curriculum.contents.MIS18!.cases!, exercise = cases.exercises.find(e => e.kind === 'order' && e.items.length > 9)!;
  const scenario = cases.scenarios.find(s => s.id === exercise.scenario)!;
  const box = page.getByRole('article', { name: exercise.title, exact: true });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'MIS18')!.slug}`);
    await expect(box.getByRole('button', { name: '檢查', exact: true })).toBeEnabled();
    expect(await styleOf(page.getByRole('list', { name: `${scenario.title}的項目`, exact: true })), 'the items to put in order').toBe('UL disc');
    // Before the answer is opened, no numbered list shows the order.
    for (const list of await box.locator('ol').all()) if (await list.isVisible()) expect(await styleOf(list), 'the exercise').toBe('OL none');
    const answer = box.locator('details').filter({ has: page.locator('ol') }).last(), list = answer.locator('ol').first();
    await answer.locator('summary').click();
    expect(await styleOf(list)).toBe('OL decimal');
    const one = await mark(page, list.locator('> li').nth(0)), ten = await mark(page, list.locator('> li').nth(9));
    expect(ten, `${width} px: 10.`).not.toBeNull();
    expect(ten!.from, `${width} px: 10. is inside the list`).toBeGreaterThanOrEqual(0);
    expect(ten!.to - ten!.from, `${width} px: both digits show`).toBeGreaterThan((one!.to - one!.from) * 1.4);
    expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});
