import { test, expect, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { addStyle } from './browser-input';

/*
 * The tables of the lesson text on a phone (2026-12-14, docs/handoff/TESTING_STATUS.md 〈課文的表格〉). A browser breaks Chinese
 * between any two characters, so a table of many columns used to shrink to one or two characters a line and never scrolled.
 * A table estimated to be squeezed (src/components/curriculum/column-width.ts) now holds three characters in each column
 * below the estimated width. One lesson of each island, chosen because it had such tables; a whole sweep is in the record.
 */
const SAMPLE = ['F04', 'D17', 'A10', 'PL19', 'DB10', 'CN20', 'SA18', 'MIS14', 'AIF20', 'ML19', 'DL03', 'LLM02', 'GEN01', 'OPS03', 'UI08', 'UX06', 'IXD01', 'DSY11', 'WEB05', 'FE15', 'RWD12', 'MOB13', 'LNX07', 'DKR03', 'SRV08', 'CICD13', 'KUB01', 'CLD06'];
const open = async (page: Page, id: string) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
  // With reduced motion every property changes through a transition of 0.01 ms, so a width read right after a resize is the old one.
  await addStyle(page, '*{transition:none!important}');
};
/** Each table of the lesson text: the cells with room for two characters a line or fewer, and how its least widths are set. */
const tables = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLTableElement>('main section > div > table')].filter(t => !t.closest('article') && !t.caption).map(t => {
  const inner = (c: HTMLElement) => { const s = getComputedStyle(c); return (c.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / parseFloat(s.fontSize); };
  const frame = t.parentElement!, below = Number(getComputedStyle(frame).getPropertyValue('--squeezed-below')) * 14;
  return {
    squeezed: [...t.querySelectorAll<HTMLElement>('th, td')].filter(c => c.textContent!.trim().length >= 3 && /[㐀-鿿]/.test(c.textContent!) && inner(c) < 2.1).map(c => c.textContent!.trim().slice(0, 12)),
    outside: Math.max(0, Math.round(frame.getBoundingClientRect().right - document.documentElement.clientWidth)), narrow: frame.clientWidth < below, least: [...t.rows[0].cells].map(c => parseFloat(getComputedStyle(c).minWidth) || 0), font: parseFloat(getComputedStyle(t).fontSize),
  };
}));

for (const id of SAMPLE) test(`${id}：課文的表格在 320、375、390、1440 px 不會把文字擠成一行一兩個字，外框不超出頁面；夠寬的時候欄寬不變`, async ({ page }) => {
  await open(page, id);
  let narrow = 0;
  for (const width of [320, 375, 390, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    const found = await tables(page);
    expect(found.length, id).toBeGreaterThan(0);
    for (const [i, table] of found.entries()) {
      expect(table.squeezed, `${id} table ${i + 1} at ${width} px`).toEqual([]);
      expect(table.outside, `${id} table ${i + 1} at ${width} px: its frame stays in the page`).toBe(0);
      expect(table.font, 'the text is not made smaller').toBe(14);
      // The least widths count only in a frame narrower than the estimate.
      if (table.narrow) { narrow++; expect(Math.max(...table.least), `${id} table ${i + 1} at ${width} px`).toBeGreaterThan(0); } else expect(table.least, `${id} table ${i + 1} at ${width} px`).toEqual(table.least.map(() => 0));
    }
  }
  expect(narrow, 'the lesson is here because the rule is used in it').toBeGreaterThan(0);
});

test('課文裡要左右捲動的表格有名稱，用 Tab 可以移到，用方向鍵可以捲動（D10，375 px）', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, 'D10');
  const frame = page.getByRole('region', { name: /^表格：操作、自寫鏈結法、.*（可左右捲動）$/ });
  expect(await frame.evaluate(f => f.scrollWidth - f.clientWidth)).toBeGreaterThan(40);
  await frame.focus(); await page.keyboard.press('Shift+Tab'); await expect(frame).not.toBeFocused();
  await page.keyboard.press('Tab'); await expect(frame).toBeFocused();
  // WebKit spends the first press on starting the scroll.
  await expect.poll(async () => { await page.keyboard.press('ArrowRight'); return frame.evaluate(f => f.scrollLeft); }).toBeGreaterThan(0);
});

/** How much the frame's side strips differ from the middle of the same blank line: the mean difference of the first and last 4 px. */
const sides = async (page: Page, frame: ReturnType<Page['locator']>) => {
  const shot = (await frame.screenshot()).toString('base64');
  return page.evaluate(async shot => {
    const image = new Image(); image.src = `data:image/png;base64,${shot}`; await image.decode();
    const canvas = document.createElement('canvas'), w = canvas.width = image.width, h = canvas.height = image.height, k = canvas.getContext('2d')!; k.drawImage(image, 0, 0);
    // The panel colour is the most common one; the shadow is what the side strips add to it, text and borders left out by the median.
    const { data } = k.getImageData(0, 0, w, h), at = (x: number, y: number) => data[(y * w + x) * 4] + data[(y * w + x) * 4 + 1] + data[(y * w + x) * 4 + 2];
    const median = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1], count = new Map<number, number>();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 3) count.set(at(x, y), (count.get(at(x, y)) ?? 0) + 1);
    const panel = [...count].sort((a, b) => b[1] - a[1])[0][0], scale = w / document.getElementById('cue')!.offsetWidth;
    const side = (from: number) => median(Array.from({ length: h }, (_, y) => Math.abs(at(Math.round(from), y) - panel)));
    return { left: side(3 * scale), right: side(w - 1 - 3 * scale) };
  }, shot);
};
for (const scheme of ['light', 'dark'] as const) test(`還能捲動的那一側有陰影，捲到底就沒有；放得下的表兩側都沒有（D02，${scheme === 'light' ? '淺色' : '深色'}）`, async ({ page }) => {
  // This table stops at the edge of a column on a phone: no line of text is cut, so nothing else shows that a column is hidden.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(theme => localStorage.setItem('logiclab-theme', theme), scheme);
  await open(page, 'D02');
  await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
  const hidden = await page.evaluate(() => { const f = [...document.querySelectorAll<HTMLElement>('main section > div > table')].map(t => t.parentElement!).find(f => f.scrollWidth - f.clientWidth > 40)!; f.id = 'cue'; return f.scrollWidth - f.clientWidth; });
  expect(hidden).toBeGreaterThan(40);
  const frame = page.locator('#cue');
  const start = await sides(page, frame); expect(start.right, 'more to the right').toBeGreaterThan(20); expect(start.left, 'nothing to the left').toBeLessThanOrEqual(3);
  await frame.evaluate(f => { f.scrollLeft = f.scrollWidth; });
  const end = await sides(page, frame); expect(end.left, 'more to the left').toBeGreaterThan(20); expect(end.right, 'nothing to the right').toBeLessThanOrEqual(3);
  await page.setViewportSize({ width: 1440, height: 900 }); await frame.evaluate(f => { f.scrollLeft = 0; });
  expect(await frame.evaluate(f => f.scrollWidth - f.clientWidth)).toBe(0);
  const wide = await sides(page, frame); expect(Math.max(wide.left, wide.right), 'it fits').toBeLessThanOrEqual(3);
});
