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
 * grow, and Firefox may paint a moment later than it lays out, so a picture counts only when the next one is the same and
 * the item has not moved.
 */
async function mark(page: Page, item: Locator) {
  const place = () => item.evaluate(li => { const r = li.getBoundingClientRect(), list = li.parentElement!.getBoundingClientRect(); return { x: list.left - 12, y: r.top, width: r.left - list.left + 12, height: Math.min(r.height, 29) }; });
  let at = await place(), shot = '';
  await expect(async () => {
    await item.scrollIntoViewIfNeeded();
    at = await place();
    const picture = async () => (await page.screenshot({ clip: at })).toString('base64');
    shot = await picture();
    expect(await picture() === shot, 'the same picture twice').toBe(true);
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
/** The list has the style, its first item's mark is drawn, and the mark lies inside the list. */
async function marked(page: Page, list: Locator, style: 'OL decimal' | 'UL disc', name: string) {
  expect(await styleOf(list), name).toBe(style);
  const ink = await mark(page, list.locator('> li').first());
  expect(ink, `${name}: the mark is drawn`).not.toBeNull();
  expect(ink!.from, `${name}: inside the list`).toBeGreaterThanOrEqual(0);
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
    await marked(page, page.getByRole('region', { name: '學習進度', exact: true }).getByRole('listitem').filter({ hasText: '讀完本課內容' }).locator('..'), 'UL disc', `${lesson.lessonId} ${width} px 完成標準`);
    // On purpose: the contents are links to the page's own sections, and a number would read as a lesson's or a section's.
    expect(await styleOf(page.getByRole('navigation', { name: '本課內容', exact: true }).locator('ol')), '本課內容').toBe('OL none');
    expect(await overflow(page), `${lesson.lessonId} ${width} px`).toBeLessThanOrEqual(0);
  }
});

/** The text versions of the figures, one lesson for each figure that has a list: their lines are sentences without an order. */
const TEXTS: [figure: string, lesson: string, list: (page: Page) => Locator][] = [
  ['模型圖', 'SA07', page => page.locator('main figcaption').filter({ hasText: '（文字版）' }).locator('> ul').first()],
  ['ER 圖', 'DB08', page => page.locator('main figcaption').filter({ hasText: '實體「' }).locator('> ul').first()],
  ['決策表', 'SA16', page => page.locator('main figcaption').filter({ hasText: '表示執行這個動作' }).locator('> ul').first()],
  ['決策表的格狀檢視', 'MIS18', page => page.locator('main figcaption').filter({ hasText: '格子是那一組條件執行的動作' }).locator('> ul').first()],
];
for (const [figure, id, find] of TEXTS) test(`${id}：${figure}的文字版一行一個項目符號`, async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
    await marked(page, find(page), 'UL disc', `${id} ${width} px ${figure}`);
    expect(await overflow(page), `${id} ${width} px`).toBeLessThanOrEqual(0);
  }
});

test('循序圖的文字版自己寫了 1、2、3，不再加記號（SA20）', async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'SA20')!.slug}`);
  const list = page.locator('main figcaption').getByRole('list').filter({ hasText: '1. 「' }).first();
  expect(await styleOf(list)).toBe('UL none');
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
