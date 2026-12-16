import { test, expect, type Page } from '@playwright/test';
import { lessons } from '@/content/curriculum';
import { engineOf } from './browser-input';
import { enlargeEveryText } from './large-text';

/*
 * PAGE-BARS: the two bars at the top of a page cover nothing and cut nothing off. Below 1024 px the bar with 「選單」
 * stays at the top of the window while the page scrolls. A jump to a part of the page, and the keyboard's focus, stop
 * under it and not behind it: a link of 「本課內容」 used to put the heading at 16–46 px, behind the bar's 57 px, in every
 * lesson and every engine. The site's header above it grows with its text: it was 88 px high whatever was in it, so at
 * 300 px (an iPhone 17 at 150% page zoom is 268 px wide), and on every phone with 200% text, its first line was cut off.
 */
const menu = (page: Page) => page.getByRole('button', { name: '選單', exact: true });
const address = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`;

/**
 * How far an element's top is from where it should stop. Browsers scroll by whole pixels and an element can lie at
 * half of one (85.5 in Firefox, on main too), so a pixel either way is the same place; the bar would make it 57.
 */
const off = (page: Page, id: string, place: number) => page.evaluate(([id, place]) =>
  Math.abs(document.getElementById(id as string)!.getBoundingClientRect().top - (place as number)), [id, place] as const);

/** A lesson of each page layout: programs, a database-style page, a web page with previews, a terminal, case boards. */
const LESSONS = ['F04', 'DB01', 'WEB08', 'LNX07', 'CLD12'] as const;

for (const id of LESSONS) for (const large of [false, true]) test(`${id}：390 px${large ? '、文字 200%' : ''}，「本課內容」的每一個連結都讓標題停在選單列下面`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(address(id));
  await expect(menu(page)).toBeVisible();
  // Parts that load later would move the page under a heading that is already in place.
  await page.waitForLoadState('networkidle');
  if (large) await enlargeEveryText(page);
  const links = page.getByRole('navigation', { name: '本課內容' }).getByRole('link');
  expect(await links.count()).toBeGreaterThan(3);
  for (const link of await links.all()) {
    const target = (await link.getAttribute('href'))!.slice(1);
    await link.click();
    // The last parts of a page that is too short end lower than the top: they are in the window, and never behind the bar.
    await expect.poll(() => page.evaluate(id => {
      const heading = document.querySelector(`#${CSS.escape(id)} h2, #${CSS.escape(id)} h3`)!.getBoundingClientRect();
      const bar = [...document.querySelectorAll('button')].find(b => b.textContent === '選單')!.parentElement!.getBoundingClientRect();
      return { stuck: Math.round(bar.top) === 0, behind: heading.top < bar.bottom, seen: heading.top < innerHeight };
    }, target), `#${target}`).toEqual({ stuck: true, behind: false, seen: true });
  }
});

test('寬度 1024 px 以上沒有選單列：標題停在視窗上緣下方 16 px，和以前一樣', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(address('CLD12'));
  await page.waitForLoadState('networkidle');
  await page.getByRole('navigation', { name: '本課內容' }).getByRole('link', { name: '觀念測驗' }).click();
  await expect.poll(() => off(page, 'quiz', 16)).toBeLessThanOrEqual(1);
});

// Where the heading of an island or a region stops did not change: the space it keeps above itself includes the bar.
for (const width of [390, 1280]) test(`課綱頁 ${width} px：從島嶼卡片前往課程列表，標題停的位置不變`, async ({ page }) => {
  await page.setViewportSize({ width, height: 780 });
  await page.goto('/curriculum#island-databases');
  await expect.poll(() => off(page, 'island-databases', 86)).toBeLessThanOrEqual(1);
});

for (const [name, path] of [['課程頁', address('CLD12')], ['課綱頁', '/curriculum']] as const) test(`${name}：390 px，用鍵盤往回移動時，焦點不會整個藏在選單列後面`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(path);
  await expect(menu(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Start well down the page and go back: what gets the focus comes in from above, where the bar is.
  await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('main a[href], main button:not(:disabled), main summary, main select, main input')].filter(e => e.offsetParent);
    all[Math.min(all.length - 1, 70)].focus();
  });
  // Safari's keyboard goes past links unless Option is held.
  const back = engineOf(page) === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab';
  const hidden: string[] = [];
  let behind = 0;
  for (let i = 0; i < 50; i++) {
    await page.keyboard.press(back);
    const at = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement, box = e.getBoundingClientRect();
      const bar = [...document.querySelectorAll('button')].find(b => b.textContent === '選單')!.parentElement!.getBoundingClientRect();
      return { main: !!e.closest('main'), stuck: Math.round(bar.top) === 0, hidden: box.bottom <= bar.bottom, name: (e.textContent || e.id).trim().slice(0, 20) };
    });
    if (!at.main || !at.stuck) continue;
    behind++;
    if (at.hidden) hidden.push(at.name);
  }
  expect(behind, '選單列黏在上方時走過的控制項').toBeGreaterThan(25);
  expect(hidden).toEqual([]);
});

/** The header's box and everything in it. */
const header = (page: Page) => page.evaluate(() => {
  const head = document.querySelector('.site-header')!, box = head.getBoundingClientRect();
  const parts = [...head.querySelectorAll('.brand, nav a, .header-actions button, .header-actions a')].map(e => ({ name: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 14), r: e.getBoundingClientRect() })).filter(p => p.r.width > 0);
  const overlap: string[] = [];
  parts.forEach((a, i) => parts.slice(i + 1).forEach(b => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) overlap.push(`${a.name}／${b.name}`); }));
  return {
    height: box.height, overlap, parts: parts.length,
    outside: parts.filter(p => p.r.top < box.top || p.r.bottom > box.bottom || p.r.left < box.left || p.r.right > box.right).map(p => `${p.name} ${Math.round(p.r.top)}–${Math.round(p.r.bottom)}`),
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
const HEADER_PAGES = [['課程頁', address('CLD12')], ['首頁', '/']] as const;

for (const [name, path] of HEADER_PAGES) for (const width of [268, 320, 390, 780, 800, 1024, 1280]) test(`${name}：${width} px，頁首包得住裡面的每一項，文字 200% 時也是`, async ({ page }) => {
  await page.setViewportSize({ width, height: 780 });
  await page.goto(path);
  await expect(page.locator('.header-actions button').first()).toBeVisible();
  const usual = await header(page);
  expect(usual.parts).toBeGreaterThan(4);
  expect({ outside: usual.outside, overlap: usual.overlap }).toEqual({ outside: [], overlap: [] });
  expect(usual.sideways).toBeLessThanOrEqual(0);
  // What fits is as high as it was: nothing on the page moved (the maps measure from the same height).
  if (width >= 320) expect(usual.height).toBe(width <= 780 ? 88 : 64);
  await enlargeEveryText(page);
  const large = await header(page);
  expect({ outside: large.outside, overlap: large.overlap }, '文字 200%').toEqual({ outside: [], overlap: [] });
});
