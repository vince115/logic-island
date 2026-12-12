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
