import { test, expect, type Locator, type Page } from '@playwright/test';
import { isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { PAGE_LOADING } from '@/components/curriculum/hydration-gate';
import { lessons } from '@/content/curriculum';

/*
 * FIX-LOAD-GATES (2026-12-12): a lesson's examples and explorers while the page's scripts are still on their way. React
 * keeps nothing a learner does to them then (KNOWN_ISSUES 「水合之前的操作會遺失」): a menu, slider, box or field showed the
 * new choice while the page went on calculating with the old one, an editor lost what was typed, a press was lost. Every
 * script is held at the network; what the page lets a learner do in that time is done; the scripts are released; and
 * - one control of each kind: what it shows is what the page calculates with, then and after it is used again;
 * - an example's editor and 「我已讀完本課內容」: nothing the page accepted is gone;
 * - what there is to read does not move when the controls come on, and one note tells a screen reader why they are off.
 * tests/load-gates.test.tsx checks every field of every lesson in the server's HTML.
 */
const slug = (id: string) => lessons.find(l => l.lessonId === id)!.slug;

function watch(page: Page) {
  const errors: string[] = [];
  trackNavigation(page);
  page.on('console', m => { if (isSiteConsoleError(page, m)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  return errors;
}
/** Opens a lesson with every script of the site held; the returned function lets them go and waits until the page works. */
async function openHeld(page: Page, id: string) {
  let release!: () => void;
  const released = new Promise<void>(r => { release = r; });
  await page.route(/\/_next\/static\/.*\.js/, async route => { await released; await route.continue(); });
  await page.goto(`/curriculum/${slug(id)}`, { waitUntil: 'commit' });
  // Parsed to the end; `load` would wait for the held scripts.
  await page.waitForFunction(() => document.readyState !== 'loading');
  await expect(page.getByRole('button', { name: '提交答案' })).toBeDisabled();
  return async () => {
    release();
    await expect(page.getByRole('button', { name: '提交答案' })).toBeEnabled({ timeout: 30_000 });
    await page.waitForLoadState('networkidle');
  };
}

/** `shown`: what the control says; `calculated`: the same, as the page's result has it. */
type Case = { kind: string; lesson: string; control: (p: Page) => Locator; use: (c: Locator) => Promise<unknown>; shown: (c: Locator) => Promise<string>; calculated: (p: Page) => Promise<string> };
const value = (c: Locator) => c.inputValue();
const caption = (p: Page) => p.locator('[data-llm-explorer="embedding"]').first().locator('caption').first();
const logs = (p: Page) => p.locator('[data-devops-explorer="logs"]').filter({ has: p.getByRole('textbox', { name: /^遮蔽規則/ }) }).first();
const panel = (p: Page) => p.locator('[data-design-mode]').filter({ has: p.getByLabel('第一個色塊的顏色', { exact: true }) }).first();
const css = async (p: Page) => /#[0-9a-f]{6}/.exec((await panel(p).locator('pre[aria-label$="控制項產生的 CSS"], textarea').first().textContent())!)![0];
const CASES: Case[] = [
  { kind: 'a menu', lesson: 'LLM03', control: p => p.getByLabel('比較對象').first(), use: c => c.selectOption({ index: 1 }),
    shown: c => c.evaluate((e: HTMLSelectElement) => e.selectedOptions[0].text), calculated: async p => /「(.+?)」/.exec((await caption(p).textContent())!)![1] },
  { kind: 'a radio button', lesson: 'LLM03', control: p => p.getByRole('radio', { name: '內積' }).first(), use: c => c.check(),
    shown: async c => String(await c.isChecked()), calculated: async p => String((await caption(p).textContent())!.includes('內積')) },
  { kind: 'a checkbox', lesson: 'D19', control: p => p.getByRole('checkbox', { name: '依索引存取第 k 個' }), use: c => c.uncheck(),
    shown: async c => String(await c.isChecked()), calculated: async p => String(await p.getByRole('columnheader', { name: '依索引存取第 k 個' }).count() > 0) },
  { kind: 'a number field', lesson: 'SA17', control: p => p.getByRole('spinbutton', { name: 'A 訪談館員與讀者的天數' }), use: c => c.fill('4'),
    shown: value, calculated: async p => (await p.getByRole('row').filter({ has: p.getByRole('spinbutton', { name: 'A 訪談館員與讀者的天數' }) }).getByRole('cell').nth(2).textContent())! },
  { kind: 'a slider', lesson: 'SA16', control: p => p.getByRole('slider', { name: 'pages 的值' }), use: c => c.fill('21'),
    shown: value, calculated: async p => /pages = (-?\d+) 時/.exec((await p.locator('#visualization').textContent())!)![1] },
  { kind: 'a text field', lesson: 'UI08', control: p => panel(p).getByLabel('第一個色塊的顏色', { exact: true }), use: c => c.fill('#123456'), shown: value, calculated: css },
  { kind: 'a color picker', lesson: 'UI08', control: p => panel(p).getByLabel('第一個色塊的顏色（色彩選擇器）'), use: c => c.fill('#123456'), shown: value, calculated: css },
  { kind: 'a text area', lesson: 'CICD12', control: p => logs(p).getByRole('textbox', { name: /^遮蔽規則/ }), use: c => c.fill('pattern email'),
    shown: async c => await value(c) ? 'rules' : 'none', calculated: async p => await logs(p).getByText('還沒有規則：日誌原樣送出。').isVisible() ? 'none' : 'rules' },
];

for (const { kind, lesson, control, use, shown, calculated } of CASES) test(`${lesson} ${kind}：載入前後，顯示的值都是頁面計算用的值`, async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watch(page), loaded = await openHeld(page, lesson), c = control(page);
  await expect(c).toBeVisible();
  const before = await shown(c), early = await c.isEnabled();
  if (early) await use(c);
  await loaded();
  expect(await calculated(page), '載入後，計算用的值就是控制項顯示的值').toBe(await shown(c));
  expect(early, '載入前不能操作').toBe(false);
  await expect(c).toBeEnabled();
  expect(await shown(c)).toBe(before);
  await use(c);
  await expect.poll(() => shown(c)).not.toBe(before);
  await expect.poll(() => calculated(page)).toBe(await shown(c));
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('DSY08 範例的編輯器：載入前收下的文字不會不見；載入後可以修改、還原', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watch(page), loaded = await openHeld(page, 'DSY08'), box = page.locator('details').filter({ has: page.getByText('動手改這個範例', { exact: true }) }).first();
  await box.locator('summary').click();
  const editor = box.getByRole('textbox').first(), run = box.getByRole('button', { name: '執行' }), back = box.getByRole('button', { name: '還原' });
  await expect(editor).toBeVisible();
  const start = await editor.inputValue(), early = await editor.isEnabled();
  if (early) await editor.fill('<p>載入前</p>');
  const height = (await box.boundingBox())!.height;
  await loaded();
  expect(await editor.inputValue()).toBe(early ? '<p>載入前</p>' : start);
  expect(early, '載入前不能操作').toBe(false);
  await expect(box).toHaveAttribute('open', '');
  expect((await box.boundingBox())!.height, '這一區的高度不變').toBeCloseTo(height, 0);
  await editor.fill('<p>載入後</p>');
  await run.click();
  await expect(back).toBeEnabled();
  await back.click();
  expect(await editor.inputValue()).toBe(start);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('「我已讀完本課內容」：載入前不能按；載入後按下就記錄，重新整理後仍在', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watch(page), loaded = await openHeld(page, 'SA16'), read = page.getByRole('button', { name: '我已讀完本課內容' }), done = page.getByText('讀完本課內容（已確認）');
  await expect(read).toBeVisible();
  const early = await read.isEnabled();
  if (early) await read.click();
  await loaded();
  if (early) await expect(done, '載入前收下的按鈕有作用').toBeVisible();
  expect(early, '載入前不能操作').toBe(false);
  await read.click();
  await expect(done).toBeVisible();
  await expect(read).toHaveCount(0);
  await page.reload();
  await expect(done).toBeVisible({ timeout: 30_000 });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

/** Lessons with explorers and no web preview (a preview takes its page's height once it has loaded). */
for (const lesson of ['SA16', 'SA17', 'MIS10', 'SA09', 'D02', 'D19', 'A14', 'DB09', 'DB11', 'DB15', 'DB19', 'LLM02', 'LLM03', 'CICD12', 'KUB12']) test(`${lesson}：控制項可以用的時候，內容的位置不變；載入說明只有一則`, async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watch(page), loaded = await openHeld(page, lesson), note = page.getByText(PAGE_LOADING);
  // Not document.fonts.ready: in WebKit it waits for `load`, which waits for the held scripts.
  await page.waitForFunction(() => [...document.fonts].every(f => f.status !== 'loading'));
  /** Where everything stands, from the top of the page to the first exercise or the quiz (their own notes go when they come on). */
  const places = () => page.evaluate(said => {
    const own = [...document.querySelectorAll('main fieldset[aria-describedby$="-loading"], main article, #quiz')].map(e => e.getBoundingClientRect().top + scrollY), end = Math.min(...own);
    return [...document.querySelectorAll('main :is(h2, h3, h4, p, label, table, button, input, select, textarea, svg[role="img"])')].flatMap(e => {
      const b = e.getBoundingClientRect(), top = Math.round(b.top + scrollY);
      return b.width && e.textContent !== said && top + b.height < end ? [`${e.tagName} ${Math.round(b.left)} ${top} ${Math.round(b.width)}×${Math.round(b.height)}`] : [];
    });
  }, PAGE_LOADING);
  await expect(note).toHaveCount(1);
  expect((await note.boundingBox())!.height, '只給朗讀工具，不佔位').toBeLessThanOrEqual(1);
  const before = await places();
  expect(before.length).toBeGreaterThan(20);
  await loaded();
  await expect(note).toHaveCount(0);
  await expect(page.locator('main fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  expect((await places()).slice(0, before.length)).toEqual(before);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('樣式表的先後沒有變：web-code 課自己的段落外距，不被共用的規則蓋掉', async ({ page }) => {
  // `.diagnostics p` (webcode-lesson.module.css) and `.block p` (curriculum.module.css) weigh the same, so the later
  // sheet wins. An import put above another component's once turned the two around (KNOWN_ISSUES 「樣式表的先後」).
  await page.goto(`/curriculum/${slug('FE13')}`);
  await expect(page.getByText('沒有型別錯誤。', { exact: true }).first()).toHaveCSS('margin', '0px', { timeout: 30_000 });
});
