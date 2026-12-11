import { test, expect } from '@playwright/test';
import { lessons } from '@/content/curriculum';

// FIX-SELECT (2026-12-12): a menu's height is never left to min-height. WebKit replaces the min-height of a <select>
// that has a border or a background of its own, and goes by `height` alone: menus meant to be 44 px were 23–35 px in
// Playwright's WebKit (not Safari or an iPhone, which have not been measured). This suite runs Chromium, which applies
// min-height, so it takes the min-height away as WebKit does: every menu keeps its height. One lesson of each
// component that has menus of a set height; tests/select-height.test.ts reads every stylesheet.
const LESSONS: readonly (readonly [string, number])[] = [
  ['UX01', 44],   // case board: classify and matrix
  ['MIS10', 44],  // case board: decision table
  ['SA06', 44],   // model editor (and an ordering)
  ['SA09', 44],   // model editor: state machine
  ['DSY03', 44],  // web-code control panel
  ['LLM01', 36],  // language-model explorer
  ['CICD11', 36], // devops explorer
  ['ML05', 40],   // machine-learning explorer
];

for (const [id, least] of LESSONS) {
  test(`${id}：選單不靠 min-height 也有 ${least} px 高`, async ({ page }) => {
    const lesson = lessons.find(l => l.lessonId === id);
    expect(lesson, `${id} is published`).toBeTruthy();
    await page.goto(`/curriculum/${lesson!.slug}`, { waitUntil: 'networkidle' });
    // This suite asks for reduced motion, where globals.css gives everything a 0.01 ms transition: without `transition: none`
    // the height right after the change is still the old one.
    const menus = await page.locator('main select').evaluateAll(all => all.filter(el => el.getBoundingClientRect().height > 0).map(el => {
      const height = el.getBoundingClientRect().height;
      for (const [name, value] of [['transition', 'none'], ['min-height', '0']]) (el as HTMLElement).style.setProperty(name, value, 'important');
      return { name: el.getAttribute('aria-label') ?? el.id, height, without: el.getBoundingClientRect().height };
    }));
    expect(menus.length, `${id} has menus`).toBeGreaterThan(0);
    for (const m of menus) {
      expect(m.without, `${id}「${m.name}」拿掉 min-height 之後的高度`).toBe(m.height);
      expect(m.height, `${id}「${m.name}」的高度`).toBeGreaterThanOrEqual(least);
    }
  });
}
