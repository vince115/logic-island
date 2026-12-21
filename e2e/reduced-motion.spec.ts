import { test, expect } from '@playwright/test';
import { lessons } from '@/content/curriculum';

/*
 * FIX-HYDRATION (2026-12-12): under prefers-reduced-motion (every project here emulates it), globals.css gives every
 * element a 0.01 ms transition of every property. An SVG shape's x/y/width/height/r are CSS properties, so a shape
 * changed and measured in the same task still had its old place and size until the next frame, while its text was
 * already new (the SA09/SA11 "outside the box" failures; KNOWN_ISSUES). A drawing now has no transitions: a change is
 * there at once. HTML elements keep the 0.01 ms rule (see globals.css).
 *
 * The drawing is added once React has attached to the page (the quiz's button is enabled then: HydrationGate, #204).
 * Added before, it is an element the server did not send: React reports a hydration mismatch, draws the page anew and
 * the drawing is gone, so every measure is of an element outside the page (the failure on GitHub, 2026-12-12).
 */
const sa09 = lessons.find(l => l.lessonId === 'SA09')!;

test('減少動態效果：圖裡的方框與圓改變之後立刻量到新的位置與大小，沒有轉場', async ({ page }) => {
  await page.goto(`/curriculum/${sa09.slug}`);
  await expect(page.locator('#quiz').getByRole('button', { name: '提交答案' })).toBeEnabled({ timeout: 60_000 });
  const measured = await page.evaluate(async () => {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    const rect = document.createElementNS(ns, 'rect'), circle = document.createElementNS(ns, 'circle');
    svg.setAttribute('width', '300');
    svg.setAttribute('height', '120');
    Object.entries({ x: '0', y: '0', width: '10', height: '10' }).forEach(([k, v]) => rect.setAttribute(k, v));
    Object.entries({ cx: '50', cy: '50', r: '5' }).forEach(([k, v]) => circle.setAttribute(k, v));
    svg.append(rect, circle);
    document.querySelector('main')!.append(svg);
    // Drawn at the first places and sizes (two frames), then changed and measured in the same task.
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    rect.setAttribute('x', '20');
    rect.setAttribute('width', '100');
    circle.setAttribute('r', '40');
    const box = rect.getBBox(), result = {
      onThePage: svg.isConnected, rect: [box.x, box.width], circle: circle.getBBox().width, duration: getComputedStyle(rect).transitionDuration,
      transitions: document.getAnimations().filter(a => a.constructor.name === 'CSSTransition'
        && svg.contains((a.effect as KeyframeEffect | null)?.target ?? null)).length,
    };
    svg.remove();
    return result;
  });
  expect(measured).toEqual({ onThePage: true, rect: [20, 100], circle: 80, duration: '0s', transitions: 0 });
});

/*
 * REDUCED-MOTION (2026-12-16): the content of the lesson and list pages has no transitions for a reader who asked for
 * less motion, and <html> has none on any page: with 0.01 ms for every property, WebKit starts a transition of tab-size on
 * <html> while the page loads, and until it has gone through every layer the quiz's options are a line too tall (23 px an
 * option, up to 185 px a page; Playwright's WebKit, not measured on an iPhone). The home page and the 3D maps keep the
 * 0.01 ms: their labels are moved every frame and depend on it (globals.css).
 */
const STILL: readonly (readonly [string, string])[] = [
  [`/curriculum/${sa09.slug}`, '課程頁'],
  ['/curriculum', '課綱'],
  ['/regions/cs', '區域頁'],
  ['/learn', '互動實驗島'],
  ['/learn/css-grid-playground', '工具實驗室'],
  ['/learn/binary-search', '演算法實驗室'],
];
for (const [url, what] of STILL) {
  test(`減少動態效果：${what}的內容與 html 沒有轉場，改變立刻到位`, async ({ page }) => {
    expect((await page.goto(url))?.status()).toBe(200);
    const main = page.locator('main#main');
    await expect(main).toBeVisible();
    const slow = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('main#main, main#main *')].flatMap(e => (e === document.documentElement ? [''] : ['', '::before', '::after']).filter(p => getComputedStyle(e, p || null).transitionDuration.split(', ').some(d => d !== '0s')).map(p => `${e.tagName}${p}`)));
    expect(slow.length, slow.slice(0, 5).join(' ')).toBe(0);
    // A box that is made wider is measured at its new width in the same task.
    expect(await main.evaluate(async m => {
      const box = document.createElement('div'); box.style.width = '40px'; m.append(box);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      box.style.width = '90px'; const width = box.getBoundingClientRect().width; box.remove(); return width;
    })).toBe(90);
  });
}

test('減少動態效果：首頁的地圖名牌保留 0.01 毫秒的轉場', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('main#main').evaluate(m => [...new Set([...m.querySelectorAll('div')].map(e => parseFloat(getComputedStyle(e).transitionDuration)))])).toEqual([0.00001]);
});

test('減少動態效果：測驗的選項從第一次畫出來就是最後的高度', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = new Map<Element, number[]>();
    (window as unknown as { optionHeights: typeof seen }).optionHeights = seen;
    // The browser draws the page while it arrives. At the end of a part an option can be there with its radio button and
    // without its words (44 px, then 45.09 px: main bc141826 on GitHub, 2026-12-21): it counts once the page goes on after it.
    const whole = (e: Element) => { if (document.readyState !== 'loading') return true; for (let n: Element | null = e; n; n = n.parentElement) if (n.nextSibling) return true; return false; };
    const look = () => {
      for (const option of [...document.querySelectorAll('#quiz label')].filter(whole)) { const h = Math.round(option.getBoundingClientRect().height), all = seen.get(option) ?? []; if (all.at(-1) !== h) seen.set(option, [...all, h]); }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  for (const id of ['DB01', 'MIS05', 'SA01', 'ML05']) {
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`);
    await expect(page.locator('#quiz').getByRole('button', { name: '提交答案' })).toBeEnabled({ timeout: 60_000 });
    // The fonts are there and nothing is on its way: the heights are the last ones.
    await page.evaluate(async () => { await document.fonts.ready; while (document.getAnimations().some(a => a instanceof CSSTransition)) await new Promise(requestAnimationFrame); });
    const changed = await page.evaluate(() => [...(window as unknown as { optionHeights: Map<Element, number[]> }).optionHeights].filter(([e, h]) => e.isConnected && h.length > 1).map(([, h]) => h.join('→')));
    expect(changed, `${id}：每個選項量到的高度`).toEqual([]);
  }
});
