import { test, expect } from '@playwright/test';

/*
 * FIX-HYDRATION (2026-12-12): under prefers-reduced-motion (every project here emulates it), globals.css gave every
 * element a 0.01 ms transition, and transition-property is `all` by default: every change of every element became a
 * transition, so a size or a place (an SVG rect's width too) read right after the change was still the old one until
 * the next frame (the SA09/SA11 "outside the box" failures; KNOWN_ISSUES). Transitions now take 0s: a change is there
 * at once, and no transition is started.
 */
test('減少動態效果：改變之後立刻量到新的大小，沒有轉場', async ({ page }) => {
  await page.goto('/curriculum');
  const measured = await page.evaluate(async () => {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), rect = document.createElementNS(ns, 'rect');
    svg.setAttribute('width', '300');
    svg.setAttribute('height', '50');
    rect.setAttribute('width', '10');
    rect.setAttribute('height', '10');
    svg.append(rect);
    const div = document.createElement('div');
    div.style.width = '10px';
    div.style.height = '5px';
    document.querySelector('main')!.append(svg, div);
    // Drawn at the first sizes (two frames), then changed and measured in the same task.
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    rect.setAttribute('width', '100');
    div.style.width = '100px';
    const result = {
      rect: rect.getBBox().width, div: div.getBoundingClientRect().width, duration: getComputedStyle(div).transitionDuration,
      transitions: document.getAnimations().filter(a => a.constructor.name === 'CSSTransition').length,
    };
    svg.remove();
    div.remove();
    return result;
  });
  expect(measured).toEqual({ rect: 100, div: 100, duration: '0s', transitions: 0 });
});
