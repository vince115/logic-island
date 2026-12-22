import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { engineOf, focusReady, isSiteConsoleError, isSitePageError, notKeyboard, pickByTyping, tabBackKey, tabKey, trackNavigation, typeKeys } from './browser-input';
import { openLists } from './support/catalog';
import { curriculum, islands, lessons } from '@/content/curriculum';
import { getIsland } from '@/content/world';
import { contrastRatio, parseHex, type Rgb } from '@/lib/contrast';
import { cssValue, designCss, formatValue, isHtmlFragment, isPanel } from '@/lib/webcode/controls';
import { fileKinds, isWebCheck, moduleNames, TS_UNAVAILABLE_MESSAGE, WEB_FILE_LABELS, WEB_LIMITS, WEB_SANDBOX, type WebControl, type WebDesignPanel, type WebDesignState, type WebDesignValue, type WebExercise } from '@/lib/webcode/lesson';

/*
 * WEB-1: the web-code lessons on their pages, desktop and phone. An example's page runs in a sandboxed frame beside the
 * DOM outline and the console, and can be edited and run again; every exercise of every web-code lesson is checked
 * through the page itself (the starter does not pass, the reference solution does), so the path a learner takes is
 * verified end to end. Messages from the lesson frames (about:srcdoc) are the pages' own and do not count against the
 * site's console; an uncaught error in a frame must not surface as a page error at all.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    trackNavigation(page);
    page.on('console', message => { if (isSiteConsoleError(page, message)) errors.push(message.text()); });
    page.on('pageerror', error => { if (isSitePageError(page, error)) errors.push(error.message); });
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const webLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const exerciseBox = (page: Page, exercise: WebExercise) => page.locator(`[data-web-exercise="${exercise.id}"]`);
/*
 * FIX-HYDRATION: how long a check may take by the product's own limits. 「檢查」 runs the learner's page and then each
 * hidden variant, one after another (checkWebExercise, src/lib/webcode/lesson.ts), and each run may take
 * WEB_LIMITS.timeoutMs (frame.ts) before it counts as a timeout; the verdict shows when every run has answered. A shorter
 * wait can fail a check the product still passes (the Production E2E of 8f6f9d4: FE12's fe12-x-cart-total on a phone, 5 s).
 */
const checkTime = (exercise: WebExercise) => WEB_LIMITS.timeoutMs * (1 + (exercise.variants?.length ?? 0));
/** A design panel's own fieldset (disabled while its CSS is edited by hand), not the one that waits for hydration. */
const panelFieldset = (box: Locator) => box.locator('fieldset:not([data-hydration-gate])');

/*
 * UI-1 (2026-12-06): the design control panel (W18) on its first published lessons, UI 設計島 UI01–UI04. A panel
 * exercise has no editors: it is answered with its labelled controls, by keyboard only, by the names the panel gives
 * them (webcode-controls.tsx): a colour's hex field (its name is the control's label; the picker beside it is
 * 「…（色彩選擇器）」), a length's or number's slider 「…（滑桿）」 with its number field 「…（px）」, a scale's or a
 * weight's select. The generated CSS is checked against the panel's one source of truth (controls.ts designCss).
 *
 * UI-2a (2026-12-06): UI05 publishes the first intermediate panels. They are driven the same way: only the generated CSS
 * differs (each declaration has a comment naming its control above it), and it is still read-only (no CSS is edited by
 * hand before the advanced mode, which no lesson uses). UI05's and UI06's exercises with preview widths pass by keyboard
 * as well, and the width buttons of one UI05 exercise are pressed by keyboard.
 *
 * UI-2b (2026-12-07): UI07 publishes the first keyword controls (W18b): a native select whose options read
 * 「value（name）」 (formatValue), driven by typing like the scale and weight selects, but with the shortest start of the
 * option's text that no other option shares (setControl), since a font stack is often the start of another. UI07 has
 * no preview widths; UI07–UI09 join the 375px test.
 *
 * UI-3 (2026-12-07): UI10 (case-analysis first, with a † web-code page: an intermediate example and a beginner panel
 * exercise) and UI11 (beginner and intermediate panels, two of its controls keyword selects) go through the same loops
 * and join the 375px test; their case exercises are e2e/case-analysis.spec.ts's.
 *
 * UI-4 (2026-12-07): UI12–UI14 publish the first advanced panels (the generated CSS is an editor; a hand edit locks the
 * controls, W18 record §3). The loop drives them like the others, by controls and keyboard only, and reads the editor's
 * value (designCss, with each declaration's control named above it, as in the intermediate mode). Tests of their own:
 * a correct CSS typed by hand into one advanced exercise (UI14's orders table) locks the controls and passes, and 回到控制項
 * gives them back; UI12's state switcher (W17) driven by the arrow keys forces each state on the preview; UI13's theme
 * button is the page's own, pressed by keyboard in the preview while the panel's dark tokens apply live; UI14's 320px
 * comparison table at its two preview widths. UI12–UI14 join the 375px test.
 *
 * IXD-1a (2026-12-07): 互動設計島 opens with IXD01–IXD03. IXD01's and IXD02's beginner panels (IXD01's feedback exercise
 * forces its second button pressed in a check, W17) go through the same loop, and their panels get a 375px test of their
 * own, the same check as UI's; IXD03 is case-analysis first with two fixed pages and no exercise here. Their case
 * exercises are e2e/case-analysis.spec.ts's.
 *
 * IXD-1b (2026-12-08): + IXD04 and IXD05, the first Intermediate lessons and the first published advanced exercises on
 * the page's HTML fragment (W18c). Their beginner and intermediate panels (IXD04's undo exercise forces 「復原」's keyboard
 * focus, W17; IXD05's layout exercise has two preview widths) go through the same loop and join the IXD 375px test (the
 * W18c box carries a design mode but no panel, so it is counted apart there). The loop answers each W18c exercise in its
 * HTML editor; a test of its own checks what the learner sees there: index.html is the only editor, style.css and
 * script.js are shown as fixed, the starter fails exactly the checks it lacks and the reference fragment passes them all.
 *
 * IXD-2 (2026-12-08): + IXD06–IXD10. IXD06, IXD07 and IXD09 have a beginner and an intermediate panel exercise and a W18c
 * exercise each (IXD09's two panel exercises force a keyboard focus, W17); IXD08, case-analysis first, a beginner panel
 * exercise and a W18c exercise; IXD10 a beginner panel page and two panel exercises (beginner and intermediate) at 360 px,
 * no W18c. All go through the same loop and join the IXD 375px test; their four W18c exercises join the W18c test.
 *
 * IXD-3 (2026-12-08): + IXD11–IXD13. IXD11 has a beginner and an intermediate panel exercise beside its fixed page, every
 * page of it under D2's reduced-motion model: tests of their own below check the page's simulation under each of the two
 * real system preferences, and its exercises under 'no-preference' (this file's default is 'reduce'). IXD12, case-analysis
 * first, has two fixed prototype pages and no exercise here (as IXD03); IXD13, case-analysis first, a fixed page and a W18c
 * exercise, which joins the W18c test. IXD11 joins the IXD 375px test; IXD12 and IXD13 have no panel.
 *
 * IXD-4 (2026-12-08): + IXD14, the island's capstone (web-code first, with case exercises and challenge stages), and the
 * island is complete (14 of 14). Its three page exercises go through the same loop: an intermediate panel exercise (which
 * joins the IXD 375px test), a W18c exercise (which joins the W18c test) and the first published challenge (D1: an
 * independent implementation against interaction requirements, in its own editors, HTML and CSS, beside a fixed script).
 * The challenge carries a design mode but no panel, so the 375px test counts it apart, as it does the W18c boxes. Tests of
 * their own: the challenge as the learner sees it, and the capstone's five stages, its place as the island's last lesson
 * and the island's completion.
 */
type Panel = WebDesignPanel & { solution: WebDesignState };
/** A control's fields: `value` is the one that shows its value (hex field, number field or select). */
function controlFields(box: Locator, c: WebControl) {
  switch (c.input) {
    case 'color': return { value: box.getByRole('textbox', { name: c.label, exact: true }) };
    case 'length': case 'number':
      return { value: box.getByRole('spinbutton', { name: c.input === 'length' ? `${c.label}（${c.unit}）` : c.label, exact: true }), slider: box.getByRole('slider', { name: `${c.label}（滑桿）`, exact: true }) };
    default: return { value: box.getByRole('combobox', { name: c.label, exact: true }) };
  }
}
/**
 * UI-2b: what to type into a focused select to pick `target` among `options` (their texts). Chromium's type-to-select
 * moves to the first option, from the selected one on, whose text (leading spaces dropped, case folded) starts with the
 * keys typed within a second; a second key equal to the first cycles through the options starting with that letter
 * instead. So the shortest start of the target's text that no other option shares (never two equal letters only) picks
 * it wherever the selection is: typing a whole font stack could stop on a longer stack that starts with it.
 */
function typeAhead(options: readonly string[], target: string) {
  const fold = (t: string) => t.trimStart().toLowerCase(), text = target.trimStart(), others = options.filter(o => o !== target).map(fold);
  for (let n = 1; n <= text.length; n++) {
    const typed = fold(text.slice(0, n));
    if (n === 2 && typed[0] === typed[1]) continue;
    if (!others.some(o => o.startsWith(typed))) return text.slice(0, n);
  }
  throw new Error(`no start of 「${target}」 is unique among the options`);
}
/** Sets one control from `from` to `to` with the keyboard only: hex typed, slider by arrow keys, select by typing. */
async function setControl(page: Page, box: Locator, c: WebControl, from: WebDesignValue, to: WebDesignValue) {
  const f = controlFields(box, c);
  if (c.input === 'color') {
    await focusReady(f.value);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(String(to));
  } else if (c.input === 'length' || c.input === 'number') {
    const steps = Math.round((Number(to) - Number(from)) / c.step);
    await focusReady(f.slider!);
    for (let i = 0; i < Math.abs(steps); i++) await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft');
    await expect(f.slider!, c.id).toHaveAttribute('aria-valuetext', formatValue(c, to));
  } else if (c.input === 'keyword' || c.input === 'token') {
    // UI-2b: a keyword control (W18b) is a native select listing each value with its name (formatValue), in order.
    // DSY-1: so is a token control (W18d): each option reads var(--name) with the token's name in the learner's words.
    const options = c.values.map(v => formatValue(c, v));
    await expect(f.value, c.id).toHaveJSProperty('tagName', 'SELECT');
    await expect(f.value.locator('option'), c.id).toHaveText(options);
    await pickByTyping(page, f.value, typeAhead(options, formatValue(c, to)), String(to));
  } else {
    await focusReady(f.value);
    const text = cssValue(c, to)!;
    if (!(await typeKeys(page, text))) {
      notKeyboard(page, `typing 「${text}」 into ${c.id} (no key events for these characters), inserted as text`);
      await page.keyboard.insertText(text);
    }
  }
  await expect(f.value, c.id).toHaveValue(String(to));
}
/** One rule's declarations in the generated CSS (designCss writes `selector {` … `}`, the selector's spaces collapsed). */
function ruleOf(css: string, c: WebControl) {
  const selector = 'variable' in c.target ? ':root' : c.target.selector.trim().replace(/\s+/g, ' ');
  const start = css.indexOf(`${selector} {\n`);
  return start < 0 ? '' : css.slice(start, css.indexOf('\n}', start));
}
const declaration = (c: WebControl, v: WebDesignValue) => `  ${'variable' in c.target ? c.target.variable : c.target.property}: ${cssValue(c, v)};`;
/** UI-2a: the comment an intermediate panel writes above a control's declaration: its label on one line (controls.ts). */
const labelComment = (c: WebControl) => `  /* ${c.label.replace(/\s+/g, ' ').replace(/\*\//g, '* /').trim()} */`;
/** UI-4: the CSS of a panel, by its mode: a read-only block (beginner, intermediate) or, in the advanced mode, an editor. */
function panelCss(page: Page, view: Locator, title: string, mode: WebDesignPanel['mode']) {
  const advanced = mode === 'advanced';
  const summaryText = advanced ? 'CSS（style.css，可以直接修改）' : '控制項產生的 CSS（style.css，唯讀）';
  const css = advanced ? view.getByRole('textbox', { name: `${title}：CSS`, exact: true }) : view.getByLabel(`${title}：控制項產生的 CSS`, { exact: true });
  return {
    css, summaryText, summary: view.locator('summary', { hasText: summaryText }), details: view.locator('details', { has: page.locator('summary', { hasText: summaryText }) }),
    text: () => advanced ? css.inputValue() : css.textContent(),
  };
}
/**
 * A panel exercise through the real panel, driven by its controls and the keyboard only: 檢查 on the starting design does
 * not pass; every control set to the reference solution by keyboard passes, with the focus left on 檢查; the generated
 * CSS is designCss's for the panel's mode (in the intermediate and (UI-4) advanced modes with each declaration's control
 * named in a comment above it, in the beginner mode with no comment) and holds each control's declaration with its
 * value, collapses and opens again; 重設 brings the controls and the CSS back. Beginner and intermediate panels have no
 * CSS to edit; an advanced one (UI-4) shows its CSS in an editor, which the controls keep writing as long as nothing is
 * typed into it (the controls stay enabled; a hand edit is the test of its own below).
 */
async function panelExercise(page: Page, box: Locator, exercise: WebExercise, design: Panel) {
  const initial = design.initial, solution = { ...design.initial, ...design.solution }, advanced = design.mode === 'advanced';
  const check = box.getByRole('button', { name: '檢查' }), reset = box.getByRole('button', { name: '重設' });
  const { css, summary, summaryText, details, text: cssText } = panelCss(page, box, exercise.title, design.mode);
  await expect(box, exercise.id).toHaveAttribute('data-design-mode', design.mode);
  // UI-2a: the beginner and intermediate modes show the CSS read-only; UI-4: the advanced mode's summary and editor differ.
  await expect(summary, exercise.id).toHaveText(summaryText);
  // Beginner and intermediate: nothing edits CSS; the CSS is a read-only block. Advanced: the CSS is the one editor.
  await expect(box.locator('textarea, [contenteditable]:not([contenteditable="false"])'), exercise.id).toHaveCount(advanced ? 1 : 0);
  await expect(box.getByRole('textbox', { name: /CSS/ }), exercise.id).toHaveCount(advanced ? 1 : 0);
  // Playwright reads a colour picker (<input type="color">) as a textbox as well: each colour control has its picker and
  // its hex field, and nothing else in the exercise takes text (but the advanced mode's CSS editor).
  const colors = design.controls.filter(c => c.input === 'color');
  await expect(box.getByRole('textbox'), exercise.id).toHaveCount(colors.length * 2 + (advanced ? 1 : 0));
  await expect(box.locator('input[type="text"]'), exercise.id).toHaveCount(colors.length);
  for (const c of colors) {
    await expect(box.getByRole('textbox', { name: c.label, exact: true }), c.id).toHaveAttribute('type', 'text');
    await expect(box.getByRole('textbox', { name: `${c.label}（色彩選擇器）`, exact: true }), c.id).toHaveAttribute('type', 'color');
  }
  await expect(css).toHaveJSProperty('tagName', advanced ? 'TEXTAREA' : 'PRE');
  await expect.poll(cssText, `${exercise.id} starting CSS`).toBe(designCss(design, initial));
  // The starting design does not pass (the first press may come before the panel's chunk has hydrated: press again).
  await expect(async () => {
    await check.focus();
    await page.keyboard.press('Enter');
    await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 10_000 });
  }, `${exercise.id} starter`).toPass({ timeout: 60_000 });
  for (const c of design.controls) await setControl(page, box, c, initial[c.id], solution[c.id]);
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。'), `${exercise.id} solution`).toBeVisible({ timeout: 30_000 });
  await expect(box.locator('li[data-ok="false"]'), `${exercise.id} solution`).toHaveCount(0);
  await expect(check).toBeFocused();
  // The generated CSS is the solution's, and each control's declaration is in its own rule with the solution's value.
  await expect.poll(cssText, `${exercise.id} solution CSS`).toBe(designCss(design, solution));
  const text = (await cssText())!;
  for (const c of design.controls) expect(ruleOf(text, c), c.id).toContain(declaration(c, solution[c.id]));
  // UI-2a: an intermediate panel names each declaration's control on the line above it, one comment per declaration;
  // a beginner panel writes none. UI-4: so does an advanced one, whose note says the CSS may be edited instead.
  if (design.mode !== 'beginner') {
    await expect(box, exercise.id).toContainText(advanced ? '直接修改之後控制項會停用' : '每一條宣告上面的註解，寫著它來自哪一個控制項');
    for (const c of design.controls) expect(ruleOf(text, c), c.id).toContain(`${labelComment(c)}\n${declaration(c, solution[c.id])}`);
    expect(text.match(/\/\*/g)?.length, `${exercise.id} comments`).toBe(design.controls.length);
  } else expect(text, exercise.id).not.toContain('/*');
  // UI-4: driven by the controls, an advanced panel never locked them (nothing was typed into its CSS).
  if (advanced) {
    await expect(panelFieldset(box), exercise.id).toHaveJSProperty('disabled', false);
    await expect(box.getByText('你直接修改了 CSS'), exercise.id).toHaveCount(0);
  }
  // Shown but collapsible, by keyboard.
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(details).toHaveJSProperty('open', false);
  await expect(css).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(details).toHaveJSProperty('open', true);
  await expect(css).toBeVisible();
  // 重設: the controls and the CSS are the starting design again, and the result is gone.
  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('已重設：控制項回到練習開始時的值，頁面重新載入。')).toBeVisible();
  for (const c of design.controls) await expect(controlFields(box, c).value, `${c.id} after 重設`).toHaveValue(String(initial[c.id]));
  await expect.poll(cssText, `${exercise.id} CSS after 重設`).toBe(designCss(design, initial));
  await expect(box.getByText('全部通過。')).toHaveCount(0);
}

test('網頁課的範例（WEB01）：頁面在沙盒框架裡執行，點擊後 DOM 樹與主控台跟著更新；修改後重新執行、再還原', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'WEB01')!, web = curriculum.contents.WEB01!.webCode!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The example whose stated facts include a click followed by a text check: do the same click by hand.
  const example = web.examples.find(e => e.files.js && e.observe.some(s => !isWebCheck(s) && s.do === 'click'))!;
  const click = example.observe.find(s => !isWebCheck(s) && s.do === 'click') as { selector: string };
  const after = example.observe.slice(example.observe.findIndex(s => s === click)).find(s => isWebCheck(s) && s.check === 'text') as { selector: string; text: string };
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const frame = view.locator('iframe');
  await expect(frame).toHaveAttribute('sandbox', WEB_SANDBOX);
  await expect(frame).toHaveAttribute('title', `${example.title}：頁面預覽`);
  await view.locator('summary', { hasText: '瀏覽器建立的 DOM 樹' }).click();
  await expect(view.locator('details pre').first()).toContainText('html');
  await view.frameLocator('iframe').locator(click.selector).click();
  await expect(view.frameLocator('iframe').locator(after.selector)).toHaveText(after.text);
  // The files are shown as highlighted code, and the verified facts are listed.
  await expect(view.locator('figure pre .tk-keyword').first()).toBeVisible();
  await view.locator('summary', { hasText: '這個頁面在瀏覽器裡的事實' }).click();
  await expect(view.locator('details ul li')).toHaveCount(example.observe.filter(isWebCheck).length);
  // Edit and run: the preview and the DOM outline show the edited page; 還原 brings the original back.
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  const html = view.getByRole('textbox', { name: `${example.title}：HTML` });
  await html.fill('<p id="e2e-edit">改過的頁面</p>');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(view.frameLocator('iframe').locator('#e2e-edit')).toHaveText('改過的頁面');
  await expect(view.locator('details pre').first()).toContainText('p#e2e-edit  "改過的頁面"');
  await view.getByRole('button', { name: '還原' }).click();
  await expect(view.frameLocator('iframe').locator(click.selector)).toBeVisible();
  await expect(html).toHaveValue(example.files.html);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('網頁課的練習（WEB02）：只用鍵盤也能操作；Tab 不會困在編輯區，檢查後焦點留在「檢查」，結果以文字宣告', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'WEB02')!, exercise = curriculum.contents.WEB02!.webCode!.exercises[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  const editor = box.getByRole('textbox').first();
  await focusReady(editor);
  await page.keyboard.press(tabKey(page));
  await expect(box.getByRole('button', { name: '執行' })).toBeFocused();
  await page.keyboard.press(tabKey(page));
  const check = box.getByRole('button', { name: '檢查' });
  await expect(check).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(box.locator('[aria-live="polite"]').last()).toContainText('還沒通過');
  await expect(check).toBeFocused();
  // Every check of the exercise was listed before it ran, and now carries its result in words.
  const checks = exercise.steps.filter(isWebCheck);
  await expect(box.locator('li[data-step="check"]')).toHaveCount(checks.length);
  await expect(box.locator('li[data-step="check"][data-ok]')).toHaveCount(checks.length);
  await expect(box.locator('li[data-step="check"][data-ok="false"]').first()).toContainText('未通過：');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('響應式課的預覽寬度（RWD01）：按下寬度，框架裡的頁面就依那個寬度排版，媒體查詢跟著生效；頁面本身不橫向捲動', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'RWD01')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The example with one min-width: 400px query: three links stacked below it, in one row from it.
  const view = page.locator('[data-web-example="rwd01-first-query"]');
  const group = view.getByRole('group', { name: /預覽寬度/ });
  await group.scrollIntoViewIfNeeded();
  const inside = () => view.frameLocator('iframe').locator('#to-books').evaluate(el => ({ width: window.innerWidth, top: Math.round(el.getBoundingClientRect().top) }));
  // The first width is shown at the start.
  await expect(group.getByRole('button', { name: '360px' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(inside).toEqual({ width: 360, top: 52 });
  await group.getByRole('button', { name: '768px' }).click();
  await expect(group.getByRole('button', { name: '768px' })).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button', { name: '360px' })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(inside).toEqual({ width: 768, top: 0 });
  // A frame wider than its column is drawn smaller, and says so; it never makes the lesson page scroll sideways.
  const drawn = await view.locator('iframe').boundingBox(), room = await view.locator('iframe').locator('..').boundingBox();
  expect(drawn!.width).toBeLessThanOrEqual(room!.width + 1);
  if (room!.width < 768) await expect(group).toContainText(/頁面寬 768px，縮小成 \d+% 顯示/);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  // Keyboard: the buttons are ordinary buttons in the tab order.
  await group.getByRole('button', { name: '400px' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(inside).toEqual({ width: 400, top: 0 });
  await group.getByRole('button', { name: '填滿欄位' }).click();
  await expect(group.getByRole('button', { name: '填滿欄位' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await inside()).width).toBeGreaterThan(200);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

for (const lesson of webLessons) {
  test(`${lesson.lessonId} ${lesson.title}：每個練習的起始內容未通過，填入參考解答後全部通過`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`/curriculum/${lesson.slug}`);
    for (const exercise of curriculum.contents[lesson.lessonId]!.webCode!.exercises) {
      const box = exerciseBox(page, exercise);
      // UI-1: a design panel exercise (W18) has no editors; its controls are driven by keyboard (panelExercise). UI-2a:
      // intermediate panels (UI05) are driven the same way. UI-4: and advanced ones (UI12–UI14), by their controls too.
      if (isPanel(exercise.design)) {
        await panelExercise(page, box, exercise, exercise.design);
        continue;
      }
      await box.getByRole('button', { name: '檢查' }).click();
      await expect(box.getByText(/還沒通過：\d+ 項未通過。/), `${exercise.id} starter`).toBeVisible({ timeout: checkTime(exercise) });
      for (const kind of fileKinds(exercise.starter))
        await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
      // W12: a module page's editable modules are editors of their own, named by file.
      for (const name of moduleNames(exercise.starter))
        await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name]);
      await box.getByRole('button', { name: '檢查' }).click();
      await expect(box.getByText('全部通過。'), `${exercise.id} solution`).toBeVisible({ timeout: checkTime(exercise) });
      await expect(box.locator('li[data-ok="false"]'), `${exercise.id} solution`).toHaveCount(0);
      // 重設 brings the starter back.
      await box.getByRole('button', { name: '重設' }).click();
      for (const kind of fileKinds(exercise.starter))
        await expect(box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` })).toHaveValue(exercise.starter[kind]!);
      for (const name of moduleNames(exercise.starter))
        await expect(box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true })).toHaveValue(exercise.starter.modules![name]);
    }
    expect(await noOverflow(page), '沒有水平溢出').toBeLessThanOrEqual(0);
  });
}

test('網頁基礎島開放：課綱目錄列出 15 堂、已撰寫的可點；群島總覽標示已開放；測驗的 HTML 片段有語法上色', async ({ page }) => {
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /網頁基礎島/ });
  await expect(island.getByRole('listitem')).toHaveCount(15);
  await expect(island.getByRole('link', { name: /網頁如何運作/ })).toHaveAttribute('href', '/curriculum/how-the-web-works');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'web-foundations').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-web-foundations')).toContainText('網頁基礎島');
  await page.goto('/curriculum/how-the-web-works');
  await expect(page.locator('#quiz pre .tk-keyword').first()).toBeVisible();
  await expect(page.getByRole('note').filter({ hasText: '沙盒框架' })).toBeVisible();
});

test('行動課的指標步驟（MOB04）：課程頁列出「用手指按下、移動、放開」的步驟，檢查在頁面上實際執行', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'MOB04')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const exercise = curriculum.contents.MOB04!.webCode!.exercises.find(x => x.steps.some(s => 'do' in s && s.do === 'pointer'))!;
  const box = exerciseBox(page, exercise);
  await expect(box.locator('li', { hasText: /用(手指|滑鼠)在/ }).first()).toBeVisible();
  for (const kind of fileKinds(exercise.starter)) await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText('全部通過。')).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('行動課的 Service Worker（MOB09）：預覽顯示模擬的 worker 與快取；重新執行等於再造訪一次，切斷網路後由快取回答，移除後回到第一次造訪', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'MOB09')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The first example: a first visit (no staged worker), sw.js precaches on install and answers from the cache first.
  const example = curriculum.contents.MOB09!.webCode!.examples.find(e => e.files.sw !== undefined && !e.setup?.worker && !e.setup?.caches)!;
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const panel = view.getByRole('list', { name: `${example.title}：Service Worker 與快取` });
  const inside = view.frameLocator('iframe');
  // A first visit: the worker installs and activates, and this page is not its yet.
  await expect(panel).toContainText('Service Worker：已啟用；尚未控制這個頁面');
  await expect(panel).toContainText('網路：連線中');
  await expect(panel.locator('li', { hasText: '快取 shell-v1' })).toContainText('/offline.json');
  await expect(inside.locator('#control')).toHaveText('沒有被控制');
  // Running the page again is the next visit: the same sw.js is in control from the start, with the cache it left.
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  await expect(view.getByRole('textbox', { name: `${example.title}：Service Worker` })).toHaveValue(example.files.sw!);
  await view.getByRole('button', { name: '執行' }).click();
  await expect(panel).toContainText('Service Worker：已啟用；已控制這個頁面');
  await expect(inside.locator('#control')).toHaveText('由 Service Worker 控制');
  // With the network away the controlled page is still answered, from the cache.
  await view.getByRole('button', { name: '切斷網路連線' }).click();
  await expect(panel).toContainText('網路：離線');
  await inside.locator('#shop').click();
  await expect(inside.locator('#out')).toContainText('滿 300 元免運費');
  await expect(view.getByRole('button', { name: '恢復網路連線' })).toHaveAttribute('aria-pressed', 'true');
  // Starting over: no worker and no caches, a first visit again.
  await view.getByRole('button', { name: '移除 Service Worker 與快取並重新載入' }).click();
  await expect(panel).toContainText('Service Worker：已啟用；尚未控制這個頁面');
  await expect(inside.locator('#control')).toHaveText('沒有被控制');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// FE-5: a test page's tests click and type in their frame. The check no longer runs while the preview runs the same tests
// (the two frames took the keyboard focus from each other, and FE15's reference answer failed), and after either run
// the focus is back on the button the learner pressed. FIX-HYDRATION: the editors are disabled until the page is
// hydrated, so fill() waits for them (text typed before that was put back to the starter, and the starter was checked).
test('測試頁面（FE15 第五關）：用鍵盤檢查參考解答全部通過，檢查與執行之後焦點留在按鈕上', async ({ page }) => {
  test.setTimeout(120_000);
  const lesson = webLessons.find(l => l.lessonId === 'FE15')!, exercise = curriculum.contents.FE15!.webCode!.exercises.find(x => x.id === 'fe15-x-tests')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  for (const name of moduleNames(exercise.starter))
    await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name]);
  const check = box.getByRole('button', { name: '檢查' }), run = box.getByRole('button', { name: '執行' });
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: checkTime(exercise) });
  await expect(box.locator('li[data-ok="false"]')).toHaveCount(0);
  const results = box.getByRole('status', { name: `${exercise.title}：測試結果` });
  await expect(results).toContainText('5 個測試：5 個通過、0 個失敗', { timeout: 20_000 });
  await expect(check).toBeFocused();
  await run.focus();
  await page.keyboard.press('Enter');
  // The summary reads the same before and after this run: give the run the time to take the focus and give it back.
  await page.waitForTimeout(2_000);
  await expect(results).toContainText('5 個測試：5 個通過、0 個失敗', { timeout: 20_000 });
  await expect(run).toBeFocused();
});

test('前端開發島開放：課綱目錄列出 15 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /前端開發島/ });
  await expect(island.getByRole('listitem')).toHaveCount(15);
  await expect(island.getByRole('link', { name: /為什麼需要框架與元件/ })).toHaveAttribute('href', '/curriculum/why-frameworks-and-components');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'frontend').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-frontend')).toContainText('前端開發島');
});

/*
 * FE-0 (W11): the TypeScript compiler is this site's own lazily loaded worker chunk. `watchCompiler` records what a page
 * did about it: the workers it started, the responses that carried the compiler (its file defines versionMajorMinor),
 * and any request to another origin.
 */
function watchCompiler(page: Page, baseURL: string) {
  const seen = { workers: [] as string[], compiler: [] as string[], foreign: [] as string[] };
  const origin = new URL(baseURL).origin;
  page.on('worker', w => seen.workers.push(w.url()));
  page.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== origin) seen.foreign.push(r.url()); });
  page.on('response', async r => { if (!/\.js(\?|#|$)/.test(r.url())) return; try { if ((await r.body()).includes('versionMajorMinor')) seen.compiler.push(r.url()); } catch { /* a body already gone */ } });
  return seen;
}
const fe02 = () => ({ lesson: webLessons.find(l => l.lessonId === 'FE02')!, web: curriculum.contents.FE02!.webCode! });
const typeStatus = (page: Page, title: string) => page.locator('[data-web-example]').getByRole('status', { name: `${title}：型別檢查` });

test('TypeScript 編譯器只在 TypeScript 的課程頁載入：首頁、課綱與其他網頁課沒有 Worker、不下載編譯器；所有請求都是本站', async ({ page, baseURL }) => {
  const seen = watchCompiler(page, baseURL!);
  for (const path of ['/', '/curriculum', `/curriculum/${webLessons.find(l => l.lessonId === 'WEB01')!.slug}`]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  await expect(page.locator('[data-web-example]').first().locator('iframe')).toBeVisible();
  expect(seen.workers, '沒有 TypeScript 的頁面不啟動 Worker').toEqual([]);
  expect(seen.compiler, '沒有 TypeScript 的頁面不下載編譯器').toEqual([]);
  const { lesson, web } = fe02();
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(typeStatus(page, web.examples[0].title)).toContainText('TS', { timeout: 30_000 });
  expect(seen.workers).toHaveLength(1);
  expect(new URL(seen.workers[0]).origin).toBe(new URL(baseURL!).origin);
  expect(seen.compiler.length).toBeGreaterThan(0);
  for (const url of seen.compiler) expect(new URL(url).pathname).toMatch(/^\/_next\/static\//);
  expect(seen.foreign, '不向其他網站請求編譯器或任何檔案').toEqual([]);
  // The compiler's license and third-party notices travel with it.
  const worker = page.workers()[0];
  expect(await worker.evaluate(() => (self as unknown as { TYPESCRIPT_LICENSE?: string }).TYPESCRIPT_LICENSE ?? '')).toMatch(/Apache License[\s\S]*TypeScript ThirdPartyNotices/);
});

test('TypeScript 頁面（FE02）：診斷列出行與代碼，頁面照樣執行；改正後沒有型別錯誤；語法錯誤也列出', async ({ page }) => {
  const { lesson, web } = fe02(), example = web.examples[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const checks = typeStatus(page, example.title);
  const errors = example.observe.filter(s => isWebCheck(s) && s.check === 'types' && 'error' in s) as { error: number; line?: number }[];
  expect(errors.length).toBeGreaterThan(0);
  for (const e of errors) await expect(checks).toContainText(e.line ? `第 ${e.line} 行` : `TS${e.error}`, { timeout: 30_000 });
  for (const e of errors) await expect(checks).toContainText(`TS${e.error}`);
  // The page still runs with the type error: its frame is there.
  await expect(view.locator('iframe')).toHaveAttribute('sandbox', WEB_SANDBOX);
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  const ts = view.getByRole('textbox', { name: `${example.title}：${WEB_FILE_LABELS.ts}` });
  await ts.fill('const total: number = 320 + 130;\nconsole.log(total);\n');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('沒有型別錯誤。');
  await ts.fill('const total: number = ;\n');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('第 1 行');
  await expect(checks).toContainText('TS1109');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// Failing to load the compiler logs the failed downloads to the console (that is the point here), so this test uses the
// plain fixture and asserts no uncaught page error instead.
base('編譯器載入失敗：範例說無法載入、練習的檢查一項也不算通過；連線恢復後再執行就好了', async ({ page, context }) => {
  base.setTimeout(90_000);
  const uncaught: string[] = [];
  page.on('pageerror', error => uncaught.push(error.message));
  let blocked = true;
  await context.route('**/_next/static/**/*.js', async route => {
    const response = await route.fetch();
    const body = await response.body();
    if (blocked && body.includes('versionMajorMinor')) return route.abort('internetdisconnected');
    return route.fulfill({ response, body });
  });
  try {
    const { lesson, web } = fe02(), example = web.examples[0], exercise = web.exercises[0];
    await page.goto(`/curriculum/${lesson.slug}`);
    const checks = typeStatus(page, example.title);
    await expect(checks).toContainText('無法載入 TypeScript 編譯器', { timeout: 60_000 });
    // An exercise checked without a compiler passes nothing, even with the reference solution.
    const box = exerciseBox(page, exercise);
    for (const kind of fileKinds(exercise.starter)) await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
    await box.getByRole('button', { name: '檢查' }).click();
    // FIX-CHECK-TURNS: no check could be made, so every one is unfinished, with the reason: not passed, and not said to be wrong.
    const checked = exercise.steps.filter(isWebCheck).length, items = checked + (exercise.variants?.length ?? 0), results = box.locator('li[data-step="check"]');
    await expect(box.getByText(`沒有檢查完：${items} 項還沒有結果，不算通過。`)).toBeVisible({ timeout: 60_000 });
    await expect(results).toHaveCount(checked);
    for (const result of await results.all()) { await expect(result).toContainText('沒有檢查完'); await expect(result).toContainText(TS_UNAVAILABLE_MESSAGE); }
    await expect(box.locator('li[data-step="check"][data-ok]')).toHaveCount(0);
    await expect(box.getByText(/全部通過|還沒通過/)).toHaveCount(0);
    // The connection is back: the next run starts a new worker and the compiler answers.
    blocked = false;
    const view = page.locator(`[data-web-example="${example.id}"]`);
    await view.locator('summary', { hasText: '動手改這個範例' }).click();
    await view.getByRole('button', { name: '執行' }).click();
    await expect(checks).toContainText('TS', { timeout: 30_000 });
    await expect(checks).not.toContainText('無法載入');
    await box.getByRole('button', { name: '檢查' }).click();
    await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
  } finally {
    // As in case-board-hydration.spec.ts: handler calls still in flight finish before teardown closes the context, also
    // when a check fails; 'wait' does not swallow their errors, and what they cause is still counted below.
    await context.unrouteAll({ behavior: 'wait' });
  }
  expect(uncaught).toEqual([]);
});

test('編譯器的 Worker 被終止：這次的檢查回報已重新啟動，下一次執行由新的 Worker 回答', async ({ page }) => {
  test.setTimeout(90_000);
  const { lesson, web } = fe02(), example = web.examples[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const checks = typeStatus(page, example.title);
  await expect(checks).toContainText('TS', { timeout: 30_000 });
  // The worker ends itself without a word (as a crashed one would): the next question gets no answer.
  await page.workers()[0].evaluate(() => (self as unknown as { close(): void }).close());
  const view = page.locator(`[data-web-example="${example.id}"]`);
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('已經重新啟動', { timeout: 40_000 });
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('TS', { timeout: 30_000 });
  await expect(checks).not.toContainText('已經重新啟動');
});

test('在嚴格的內容安全政策下（只准本站的 Worker 與指令稿、不准 eval）編譯器照樣運作，沒有違規', async ({ page, context }) => {
  const { lesson, web } = fe02();
  await context.route(`**/curriculum/${lesson.slug}`, async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "worker-src 'self'; script-src 'self' 'unsafe-inline'" } });
  });
  const violations: string[] = [];
  await page.exposeFunction('reportCspViolation', (v: string) => violations.push(v));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => (window as unknown as { reportCspViolation(v: string): void }).reportCspViolation(`${e.violatedDirective} ${e.blockedURI}`)));
  try {
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(typeStatus(page, web.examples[0].title)).toContainText('TS', { timeout: 30_000 });
  } finally {
    await context.unrouteAll({ behavior: 'wait' });
  }
  expect(violations).toEqual([]);
});

test('行動應用島開放：課綱目錄列出 13 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /行動應用島/ });
  await expect(island.getByRole('listitem')).toHaveCount(13);
  await expect(island.getByRole('link', { name: /行動情境與限制/ })).toHaveAttribute('href', '/curriculum/mobile-context-and-constraints');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'mobile-apps').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-mobile-apps')).toContainText('行動應用島');
});

test('響應式設計島開放：課綱目錄列出 12 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /響應式設計島/ });
  await expect(island.getByRole('listitem')).toHaveCount(12);
  await expect(island.getByRole('link', { name: /響應式原則與行動優先/ })).toHaveAttribute('href', '/curriculum/responsive-principles-mobile-first');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'responsive-design').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-responsive-design')).toContainText('響應式設計島');
});

// ---- UI-1 (2026-12-06): UI 設計島, the design region's first open island, on the design control panel -------------------
const uiLessons = webLessons.filter(l => l.islandId === 'ui-design');
const uiIsland = islands.find(i => i.id === 'ui-design')!;
/** Every panel page and exercise of a lesson, with the locator of its view. */
function panelViews(page: Page, lessonId: (typeof uiLessons)[number]['lessonId']) {
  const web = curriculum.contents[lessonId]!.webCode!;
  return [...web.examples.filter(e => isPanel(e.design)).map(e => ({ id: e.id, view: page.locator(`[data-web-example="${e.id}"]`) })),
    ...web.exercises.filter(x => isPanel(x.design)).map(x => ({ id: x.id, view: exerciseBox(page, x) }))];
}

/**
 * At 375px, every panel page and exercise of each lesson stacks its controls, preview and CSS in that order, all inside the
 * screen, and the page does not scroll sideways (the UI 375px test's check; IXD-1a: shared with IXD's).
 */
async function panelsAt375(page: Page, list: typeof webLessons) {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const lesson of list) {
    await page.goto(`/curriculum/${lesson.slug}`);
    const views = panelViews(page, lesson.lessonId);
    expect(views.length, lesson.lessonId).toBeGreaterThan(0);
    // IXD-1b: an advanced exercise on the page's HTML fragment (W18c) carries a design mode as well, but no panel: every
    // other element with a design mode is one of the panels below, and the W18c boxes are the lesson's own (none on UI's).
    // IXD-4: so does a challenge (IXD14's, the first published), counted apart the same way.
    const exercises = curriculum.contents[lesson.lessonId]!.webCode!.exercises;
    const fragments = exercises.filter(x => isHtmlFragment(x.design)), challenges = exercises.filter(x => x.design?.mode === 'challenge');
    await expect(page.locator('[data-design-mode]:not([data-design-edit]):not([data-design-mode="challenge"])'), lesson.lessonId).toHaveCount(views.length);
    await expect(page.locator('[data-design-edit="html"]'), lesson.lessonId).toHaveCount(fragments.length);
    await expect(page.locator('[data-design-mode="challenge"]'), lesson.lessonId).toHaveCount(challenges.length);
    for (const { id, view } of views) {
      const controls = view.getByRole('group', { name: '設計控制項' }), preview = view.locator('figure').filter({ has: page.locator('iframe') }).first();
      // UI-4: an advanced panel's CSS is under 「CSS（style.css，可以直接修改）」.
      const css = view.locator('details').filter({ has: page.locator('summary', { hasText: /^(控制項產生的 CSS（style\.css，唯讀）|CSS（style\.css，可以直接修改）)$/ }) });
      await controls.scrollIntoViewIfNeeded();
      const [a, b, c] = await Promise.all([controls.boundingBox(), preview.boundingBox(), css.boundingBox()]);
      expect(a && b && c, id).toBeTruthy();
      // Stacked in this order (each one starts below the one before), none wider than the screen.
      expect(a!.y + a!.height, `${id}: controls above the preview`).toBeLessThanOrEqual(b!.y + 1);
      expect(b!.y + b!.height, `${id}: preview above the CSS`).toBeLessThanOrEqual(c!.y + 1);
      for (const [name, r] of [['controls', a!], ['preview', b!], ['css', c!]] as const) {
        expect(r.x, `${id} ${name} left`).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width, `${id} ${name} right`).toBeLessThanOrEqual(375 + 0.5);
      }
    }
    expect(await noOverflow(page), `${lesson.lessonId} 375 px 沒有水平溢出`).toBeLessThanOrEqual(0);
  }
}

test('UI 設計島開放（UI-1、UI-2a、UI-2b、UI-3、UI-4、UI-5）：課綱目錄列出 15 堂、15 堂全部可點；數位設計群島總覽標示已開放並連到課綱', async ({ page }) => {
  // UI-2a: + UI05–UI06. UI-2b: + UI07–UI09. UI-3: + UI10 (case-analysis first; its † web-code page puts it here too) and UI11.
  // UI-4: + UI12–UI14. UI-5: + UI15 (the capstone); nothing on the island is planned any more, so the island's card on the
  // region page says 已開放 (published === lessonCount, region-page.tsx), not 部分開放.
  expect(uiLessons.map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15']);
  expect(uiLessons.map(l => l.lessonId)).toEqual(lessons.filter(l => l.islandId === 'ui-design').map(l => l.lessonId));
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /UI 設計島/ });
  await expect(island.getByRole('listitem')).toHaveCount(15);
  await expect(island.getByRole('link', { name: /介面設計是什麼/ })).toHaveAttribute('href', `/curriculum/${uiLessons[0].slug}`);
  await expect(island.locator('ol a')).toHaveCount(uiLessons.length);
  for (const l of uiLessons) await expect(island.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(island.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(15 - uiLessons.length);
  await page.goto('/regions/design');
  const card = page.getByRole('article', { name: new RegExp(uiIsland.name) });
  await expect(card).toContainText('已開放');
  await expect(card).not.toContainText('部分開放');
  await expect(card.getByRole('link')).toHaveAttribute('href', '/curriculum#island-ui-design');
  await expect(card.getByRole('link')).toContainText(`${uiLessons.length} 堂已開放`);
});

test('UI 課的面板在 375 px（UI01–UI15）：每個面板依序是控制項、預覽、產生的 CSS 上下排列，都在畫面寬度之內；頁面不水平捲動', async ({ page }) => {
  // UI-2a: + UI05 and UI06 (their 1280px and 1024px previews are drawn smaller and never widen the page).
  // UI-2b: + UI07 (its keyword menus, whose options carry long font stacks, stay inside the column), UI08 and UI09.
  // UI-3: + UI10 (its † page beside the case board's colour tables) and UI11; 30 s more for each of the two.
  // UI-4: + UI12 (its state switchers above the preview), UI13 and UI14 (advanced panels: their CSS is an editor); 30 s more each.
  // UI-5: + UI15 (ten panels, intermediate and advanced, two with state switchers, beside its challenge stages); 30 s more.
  expect(uiLessons.map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15']);
  test.setTimeout(450_000);
  await panelsAt375(page, uiLessons);
});

// ---- IXD-1a (2026-12-07): 互動設計島, the design region's second open island, on the same panels --------------------
const ixdLessons = webLessons.filter(l => l.islandId === 'interaction-design');
const ixdIsland = islands.find(i => i.id === 'interaction-design')!;

test('互動設計島開放（IXD-1a、IXD-1b、IXD-2、IXD-3、IXD-4）：課綱目錄列出 14 堂、14 堂全部可點；數位設計群島總覽標示已開放並連到課綱', async ({ page }) => {
  // IXD03 is case-analysis first; its two fixed web-code pages put it among the web-code lessons too. IXD-1b: + IXD04–IXD05.
  // IXD-2: + IXD06–IXD10 (IXD08 case-analysis first, its panel and HTML exercises putting it here too).
  // IXD-3: + IXD11–IXD13 (IXD12's fixed pages and IXD13's page and W18c exercise put those two, case-analysis first, here too).
  // IXD-4: + IXD14 (the capstone, web-code first); nothing on the island is planned any more, so the island's card on the
  // region page says 已開放 (published === lessonCount, region-page.tsx), not 部分開放, as UI's after UI-5.
  expect(ixdLessons.map(l => l.lessonId)).toEqual(['IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14']);
  expect(ixdLessons.map(l => l.lessonId)).toEqual(lessons.filter(l => l.islandId === 'interaction-design').map(l => l.lessonId));
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /互動設計島/ });
  await expect(island.getByRole('listitem')).toHaveCount(14);
  await expect(island.locator('ol a')).toHaveCount(ixdLessons.length);
  for (const l of ixdLessons) await expect(island.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(island.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(14 - ixdLessons.length);
  await page.goto('/regions/design');
  const card = page.getByRole('article', { name: new RegExp(ixdIsland.name) });
  await expect(card).toContainText('已開放');
  await expect(card).not.toContainText('部分開放');
  await expect(card.getByRole('link')).toHaveAttribute('href', '/curriculum#island-interaction-design');
  await expect(card.getByRole('link')).toContainText(`${ixdLessons.length} 堂已開放`);
});

test('IXD 課的面板在 375 px（IXD01、IXD02、IXD04–IXD11、IXD14）：每個面板依序是控制項、預覽、產生的 CSS 上下排列，都在畫面寬度之內；頁面不水平捲動', async ({ page }) => {
  // IXD01: three beginner panels (one example, two exercises; the feedback exercise has a state switcher above its preview).
  // IXD02: three beginner panels beside its two fixed pages. IXD03 has fixed pages only (no panel), so it is not here.
  // IXD-1b: IXD04 and IXD05, a beginner and an intermediate panel exercise each (IXD04's undo exercise has a state
  // switcher, IXD05's layout exercise two preview widths) beside an advanced exercise on the page's HTML (W18c, no panel).
  // IXD-2: IXD06, IXD07 and IXD09 like IXD04 (IXD09's two panel exercises have state switchers); IXD08 one beginner panel
  // exercise beside its W18c exercise; IXD10 three panels (a beginner page and two exercises at 360 px), no W18c. 60 s a
  // lesson, as IXD-1b's four lessons had (240 s).
  // IXD-3: IXD11 two panel exercises (beginner and intermediate) beside its fixed page, each with the page's motion bar.
  // IXD12 (fixed pages only) and IXD13 (a fixed page and a W18c exercise) have no panel, so they are not here (as IXD03).
  // IXD-4: IXD14, one intermediate panel exercise beside its W18c exercise, its challenge (counted apart, as the W18c box)
  // and its case board; 60 s more, as each lesson before it.
  const withPanels = ixdLessons.filter(l => !['IXD03', 'IXD12', 'IXD13'].includes(l.lessonId));
  expect(withPanels.map(l => l.lessonId)).toEqual(['IXD01', 'IXD02', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD14']);
  test.setTimeout(60_000 * withPanels.length);
  await panelsAt375(page, withPanels);
});

// DSY-3: DSY09 is case-analysis alone, so the island's lessons come from the curriculum and its pages from webLessons.
const dsyLessons = lessons.filter(l => l.islandId === 'design-systems'), dsyPages = webLessons.filter(l => l.islandId === 'design-systems');
const dsyIsland = { ...islands.find(i => i.id === 'design-systems')!, lessonCount: getIsland('design-systems')!.lessonCount };

test('設計系統島開放（DSY-1、DSY-2、DSY-3、DSY-4）：課綱目錄列出 12 堂、12 堂全部可點；數位設計群島總覽標示已開放並連到課綱', async ({ page }) => {
  // DSY-1 (2026-12-09): the island opens with DSY01 (case-analysis first; its fixed web-code page puts it among the web-code
  // lessons too), DSY02 and DSY03; DSY-2 adds DSY04–DSY06; DSY-3 adds DSY07–DSY10 (DSY09 has no page); DSY-4 adds
  // DSY11 (BPMN, no page) and DSY12 (the capstone). Nothing is planned any more, so the island's card says 已開放
  // (published === lessonCount), not 部分開放, as IXD's after IXD-4.
  expect(dsyLessons.map(l => l.lessonId)).toEqual(['DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY09', 'DSY10', 'DSY11', 'DSY12']);
  expect(dsyLessons).toHaveLength(dsyIsland.lessonCount);
  expect(dsyLessons.filter(l => !dsyPages.includes(l)).map(l => l.lessonId)).toEqual(['DSY09', 'DSY11']);
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /設計系統島/ });
  await expect(island.getByRole('listitem')).toHaveCount(dsyIsland.lessonCount);
  await expect(island.locator('ol a')).toHaveCount(dsyLessons.length);
  for (const l of dsyLessons) await expect(island.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(island.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(dsyIsland.lessonCount - dsyLessons.length);
  await page.goto('/regions/design');
  const card = page.getByRole('article', { name: new RegExp(dsyIsland.name) });
  await expect(card).toContainText('已開放');
  await expect(card).not.toContainText('部分開放');
  await expect(card.getByRole('link')).toHaveAttribute('href', '/curriculum#island-design-systems');
  await expect(card.getByRole('link')).toContainText(`${dsyLessons.length} 堂已開放`);
});

test('DSY 課的面板在 375 px（DSY02–DSY05、DSY07、DSY12）：每個面板依序是控制項、預覽、產生的 CSS 上下排列，都在畫面寬度之內；頁面不水平捲動', async ({ page }) => {
  // DSY01's, DSY06's and DSY08's pages are fixed examples (no panel), so they are not here; nor is DSY10, whose two
  // exercises are HTML fragments (W18c). DSY03's and DSY04's token controls (W18d) are native selects. DSY-4: + DSY12
  // (one token panel beside its HTML fragment and its challenge, each counted apart).
  const withPanels = dsyPages.filter(l => panelViews(page, l.lessonId).length > 0);
  expect(withPanels.map(l => l.lessonId)).toEqual(['DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY07', 'DSY12']);
  test.setTimeout(60_000 * withPanels.length);
  await panelsAt375(page, withPanels);
});

/**
 * IXD-1b (2026-12-08): the advanced exercise on the page's HTML fragment (W18c) of IXD04 and IXD05, and which of its checks
 * the starter passes (in order; probed with checkWebExercise in Chromium): IXD04's starter has no aria-describedby and a
 * message with neither cause nor fix, but its script already marks the field aria-invalid; IXD05's lacks every change.
 * IXD-2 (2026-12-08): + the W18c exercises of IXD06–IXD09 (IXD10 has none), probed the same way. IXD06's export starter
 * draws the bar and 取消匯出 with divs and the message as a plain paragraph, so none of its five checks passes; IXD07's
 * 選單 is a div with no aria-expanded at first, which the page's script opens on a click (aria-expanded="true", the one
 * check it passes) but Enter cannot reach; IXD08's cart and IXD09's cart lack every change.
 * IXD-3 (2026-12-08): + IXD13's (IXD10–IXD12 have none), probed the same way. Its cancel-order starter names the button
 * 取消 and the dialog 確定嗎？, draws 確定 as a div (no role, no name, so Enter does nothing and the result stays empty) and
 * names 取消 in the dialog 關閉對話框, so none of its six checks passes.
 * IXD-4 (2026-12-08): + IXD14's keyboard exercise (its form exercise is a panel, its confirm step a challenge), probed the
 * same way. Its starter draws the time slots as spans in a div under a paragraph (no radio button, no fieldset, no legend)
 * and leaves the next step's heading unfocusable, so Tab does not reach a slot, the group has no name and Enter on 下一步
 * does not move on; with no outline it fails both outline checks: its width is not drawn (the scale check reads the style
 * with the width since IXD-4; Chromium reports the initial width, medium, 3px, for an element with no outline) and its contrast.
 */
const HTML_FRAGMENTS = [
  ['IXD04', 'ixd04-x-message-markup', [true, false, true, false, false]],
  ['IXD05', 'ixd05-x-markup', [false, false, false, false, false, false]],
  ['IXD06', 'ixd06-x-export', [false, false, false, false, false]],
  ['IXD07', 'ixd07-x-menu-markup', [false, false, true, false, false, false]],
  ['IXD08', 'ixd08-x-markup', [false, false, false, false, false]],
  ['IXD09', 'ixd09-x-cart', [false, false, false, false, false]],
  ['IXD13', 'ixd13-x-cancel-order', [false, false, false, false, false, false]],
  ['IXD14', 'ixd14-x-keyboard', [false, false, false, false, false]],
] as const;

/** Each W18c exercise of a lesson list, in order, on its real lesson page: its starter's checks, its solution's, and 重設. */
async function htmlFragments(page: Page, list: typeof webLessons, table: readonly (readonly [string, string, readonly boolean[]])[]) {
  // Every published W18c exercise of the island is in the table, in order.
  expect(table.map(([lessonId, id]) => [lessonId, id])).toEqual(list.flatMap(l => curriculum.contents[l.lessonId]!.webCode!.exercises
    .filter(x => isHtmlFragment(x.design)).map(x => [l.lessonId, x.id])));
  for (const [lessonId, id, starter] of table) {
    const lesson = list.find(l => l.lessonId === lessonId)!, exercise = curriculum.contents[lesson.lessonId]!.webCode!.exercises.find(x => x.id === id)!;
    // The learner's one file is index.html; the page's styles and script are fixed files.
    expect([exercise.id, Object.keys(exercise.starter), Object.keys(exercise.fixed ?? {})], lessonId).toEqual([id, ['html'], ['css', 'js']]);
    expect(exercise.steps.filter(isWebCheck), id).toHaveLength(starter.length);
    await page.goto(`/curriculum/${lesson.slug}`);
    const box = exerciseBox(page, exercise), mode = page.locator('[data-design-edit="html"]').filter({ has: box });
    // The advanced mode on the markup, said in words, with no panel.
    await expect(mode, id).toHaveAttribute('data-design-mode', 'advanced');
    await expect(mode.getByText(/修改頁面的 HTML 片段/), id).toContainText('頁面的樣式與指令稿固定');
    await expect(mode.getByRole('group', { name: '設計控制項' }), id).toHaveCount(0);
    // One editor, index.html, as the exercise starts; style.css and script.js shown as code that cannot be edited.
    await expect(box.getByRole('textbox'), id).toHaveCount(1);
    const html = box.getByRole('textbox', { name: `${exercise.title}：HTML`, exact: true });
    await expect(html, id).toHaveValue(exercise.starter.html!);
    await expect(box.locator('figcaption').filter({ hasText: '固定' }), id).toHaveText(['style.css（固定，不能修改）', 'script.js（固定，不能修改）']);
    // The starter fails exactly the checks it lacks (the first press may come before the box has hydrated: press again).
    const check = box.getByRole('button', { name: '檢查' }), checks = box.locator('li[data-step="check"]');
    await expect(async () => {
      await check.focus();
      await page.keyboard.press('Enter');
      await expect(box.getByText(`還沒通過：${starter.filter(ok => !ok).length} 項未通過。`)).toBeVisible({ timeout: 10_000 });
    }, `${id} starter`).toPass({ timeout: 60_000 });
    await expect(checks, id).toHaveCount(starter.length);
    for (const [i, ok] of starter.entries()) await expect(checks.nth(i), `${id} check ${i + 1}`).toHaveAttribute('data-ok', String(ok));
    // The reference fragment in index.html: every check passes, and the focus stays on 檢查.
    await html.fill(exercise.solution.html!);
    await check.focus();
    await page.keyboard.press('Enter');
    await expect(box.getByText('全部通過。'), `${id} solution`).toBeVisible({ timeout: 30_000 });
    await expect(box.locator('li[data-ok="false"]'), `${id} solution`).toHaveCount(0);
    await expect(box.locator('li[data-step="check"][data-ok="true"]'), `${id} solution`).toHaveCount(starter.length);
    await expect(check).toBeFocused();
    // 重設 brings the starter back.
    await box.getByRole('button', { name: '重設' }).click();
    await expect(html, `${id} after 重設`).toHaveValue(exercise.starter.html!);
    expect(await noOverflow(page), `${lessonId} 沒有水平溢出`).toBeLessThanOrEqual(0);
  }
}

test('IXD 的進階 HTML 片段（IXD04–IXD09、IXD13、IXD14，W18c）：只改 index.html，style.css 與 script.js 標示為固定；起始的片段只通過它不缺的檢查，填入參考解答後全部通過，重設回到起始的片段', async ({ page }) => {
  // IXD10–IXD12 have none; IXD14 has one. 60 s a fragment, as IXD-1b's two had (120 s); IXD-3: seven fragments (420 s);
  // IXD-4: eight (480 s).
  test.setTimeout(60_000 * HTML_FRAGMENTS.length);
  await htmlFragments(page, ixdLessons, HTML_FRAGMENTS);
});

/*
 * DSY-3 (2026-12-11): DSY07's fragment (the menu's markup, which the component's fixed script only toggles) and DSY10's
 * two, whose answer is the JSON in the page's `<pre id="source">` (the fixed script is the token pipeline). Probed with
 * checkWebExercise in Chromium. DSY07's starter has native buttons with the right names, the two checks it passes, and no
 * state, group name or aria-controls. DSY10's first starter builds, and only that check passes (a colour only in the
 * output, a hard-coded alias); its second's source has two strings the pipeline cannot read, so nothing is built and no
 * check passes. DSY-4: DSY12's third stage, the booking form drawn right and marked up wrong: its starter shows no error
 * yet, and passes only the two checks that say so.
 */
const DSY_FRAGMENTS = [
  ['DSY07', 'dsy07-x-markup', [false, true, false, false, false, false, false, true, false, false]],
  ['DSY10', 'dsy10-x-source', [true, false, false, false, false, false]],
  ['DSY10', 'dsy10-x-unit', [false, false, false, false, false, false]],
  ['DSY12', 'dsy12-x-markup', [false, false, false, false, false, true, false, false, true, false]],
] as const;

test('DSY 的進階 HTML 片段（DSY07、DSY10、DSY12，W18c）：只改 index.html，style.css 與 script.js 標示為固定；起始的片段只通過它不缺的檢查，填入參考解答後全部通過，重設回到起始的片段', async ({ page }) => {
  test.setTimeout(60_000 * DSY_FRAGMENTS.length);
  await htmlFragments(page, dsyPages, DSY_FRAGMENTS);
});

/** A lesson's one challenge on its real page (IXD-4's test, its body moved here; DSY-4: DSY12's runs it too). */
async function challenge(page: Page, lesson: (typeof webLessons)[number], id: string, starter: readonly boolean[], categories: readonly string[]) {
  // Room for the hydration retry below (60 s) on top of the page's own steps (two checks, each waiting for the reply).
  test.setTimeout(120_000);
  const challenges = curriculum.contents[lesson.lessonId]!.webCode!.exercises.filter(x => x.design?.mode === 'challenge');
  expect(challenges.map(x => x.id)).toEqual([id]);
  const exercise = challenges[0], checks = exercise.steps.filter(isWebCheck);
  // The learner's files are the page's HTML and CSS; its script is fixed, not the learner's to write.
  expect([Object.keys(exercise.starter), Object.keys(exercise.solution), Object.keys(exercise.fixed ?? {})]).toEqual([['html', 'css'], ['html', 'css'], ['js']]);
  expect(checks).toHaveLength(starter.length);
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise), mode = page.locator('[data-design-mode="challenge"]').filter({ has: box });
  // The challenge mode, said in words, with no panel and no W18c mark.
  await expect(mode).toHaveCount(1);
  await expect(mode).not.toHaveAttribute('data-design-edit');
  await expect(mode.getByText('挑戰', { exact: true })).toBeVisible();
  await expect(mode).toContainText('依互動需求自己完成頁面：下面的編輯器是可以修改的檔案（HTML，也可能有 CSS），其餘固定');
  await expect(mode).toContainText('每一項設計檢查都標出它的性質');
  await expect(mode.getByRole('group', { name: '設計控制項' })).toHaveCount(0);
  // Two editors, index.html and style.css, as the exercise starts; script.js shown as code that cannot be edited.
  await expect(box.getByRole('textbox')).toHaveCount(2);
  const editors = (['html', 'css'] as const).map(kind => [kind, box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}`, exact: true })] as const);
  for (const [kind, editor] of editors) await expect(editor, kind).toHaveValue(exercise.starter[kind]!);
  await expect(box.locator('figcaption').filter({ hasText: '固定' })).toHaveText(['script.js（固定，不能修改）']);
  // The design checks carry their categories.
  await expect(box.locator('li[data-step="check"] [data-category]')).toHaveText([...categories]);
  // The starter's checks (the first press may come before the box has hydrated: press again).
  const check = box.getByRole('button', { name: '檢查' }), results = box.locator('li[data-step="check"]');
  await expect(async () => {
    await check.focus();
    await page.keyboard.press('Enter');
    await expect(box.getByText(`還沒通過：${starter.filter(ok => !ok).length} 項未通過。`)).toBeVisible({ timeout: 10_000 });
  }, 'starter').toPass({ timeout: 60_000 });
  await expect(results).toHaveCount(checks.length);
  for (const [i, ok] of starter.entries()) await expect(results.nth(i), `check ${i + 1}`).toHaveAttribute('data-ok', String(ok));
  // The reference files in the two editors: every check passes, and the focus stays on 檢查.
  for (const [kind, editor] of editors) await editor.fill(exercise.solution[kind]!);
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。'), 'solution').toBeVisible({ timeout: 30_000 });
  await expect(box.locator('li[data-ok="false"]'), 'solution').toHaveCount(0);
  await expect(box.locator('li[data-step="check"][data-ok="true"]'), 'solution').toHaveCount(checks.length);
  await expect(check).toBeFocused();
  // 重設 (by keyboard) brings the starter back, in both editors.
  await box.getByRole('button', { name: '重設' }).focus();
  await page.keyboard.press('Enter');
  for (const [kind, editor] of editors) await expect(editor, `${kind} after 重設`).toHaveValue(exercise.starter[kind]!);
  await expect(box.getByText('已重設：檔案回到練習開始時的內容。')).toBeVisible();
  expect(await noOverflow(page), '沒有水平溢出').toBeLessThanOrEqual(0);
}

/*
 * IXD-4 (2026-12-08, D1): IXD14's fifth stage is the island's first published challenge, on the real lesson page: the
 * learner completes the reservation's confirm step against interaction requirements, in the page's own editable files
 * (index.html and style.css) beside the page's fixed script. The mode is said in words (挑戰, MARKUP_CHALLENGE in
 * webcode-controls.tsx), with no panel and no W18c mark; every design check is tagged with its category and the legend says
 * what each one means. The starter fails all six checks (probed with checkWebExercise in Chromium); the reference files,
 * typed into the two editors, pass them all; 重設 brings the starter back.
 */
test('IXD 的挑戰（IXD14 第五關，D1）：用文字標示挑戰模式、沒有控制項；只有 index.html 與 style.css 可以修改，script.js 標示為固定；起始內容六項都未通過，填入參考解答後全部通過，重設回到起始內容', async ({ page }) => {
  // The button's height (B) and its focus outline's contrast (A).
  await challenge(page, ixdLessons.find(l => l.lessonId === 'IXD14')!, 'ixd14-x-confirm', [false, false, false, false, false, false], ['B 本課規範', 'A 標準']);
});

/*
 * DSY-4 (2026-12-11): DSY12's fourth stage, a component the learner writes on their own (a notice that can be closed) in the
 * page's HTML and CSS, with its checks in the light theme and again in the dark one. The starter has no notice: the one
 * check it passes says the notice is gone after the close button is pressed, which holds because it was never there.
 */
test('DSY 的挑戰（DSY12 第四關）：用文字標示挑戰模式、沒有控制項；只有 index.html 與 style.css 可以修改，script.js 標示為固定；起始內容未通過，填入參考解答後在兩個主題都通過，重設回到起始內容', async ({ page }) => {
  await challenge(page, dsyPages.find(l => l.lessonId === 'DSY12')!, 'dsy12-x-notice', [false, false, false, false, false, false, false, false, false, false, true, false],
    ['B 本課規範', 'A 標準', 'A 標準', 'B 本課規範', 'A 標準', 'A 標準']);
});

// UX-4: UX13 is the UX research island's one lesson with pages: fixed wireframes, and one beginner panel on the screen its flow starts with.
test('UX 課的面板在 375 px（UX13）：控制項、預覽、產生的 CSS 上下排列，都在畫面寬度之內；頁面不水平捲動', async ({ page }) => {
  const list = webLessons.filter(l => l.islandId === 'ux-research');
  expect(list.map(l => l.lessonId)).toEqual(['UX13']);
  await panelsAt375(page, list);
});

/**
 * An island's capstone (the last lesson of `list`) on the shared challenge stepper, and its island's completion (IXD-4's
 * test, its body moved here; DSY-4: DSY12's runs it too).
 */
async function capstone(page: Page, list: readonly (typeof lessons)[number][], stages: readonly (readonly [string, readonly string[]])[]) {
  const lesson = list.at(-1)!, before = list.at(-2)!, island = islands.find(i => i.id === lesson.islandId)!, title = (id: string) => lessons.find(l => l.lessonId === id)!.title;
  const viz = curriculum.contents[lesson.lessonId]!.visualization!;
  if (viz.kind !== 'challenge-stages') throw new Error(`${lesson.lessonId}'s visualization is ${viz.kind}`);
  expect(viz.stages.map(s => [s.title, s.concepts])).toEqual(stages.map(([name, used]) => [name, [...used]]));
  for (const s of viz.stages) for (const text of [s.title, s.goal, s.detail]) expect(text, `${s.title}: no backtick`).not.toContain('`');
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(page.getByRole('navigation', { name: '本課內容' }).getByRole('link', { name: '互動視覺化' })).toHaveAttribute('href', '#visualization');
  const box = page.locator('#visualization'), body = box.locator('[aria-live="polite"]');
  await expect(box.getByRole('heading', { level: 2 })).toHaveText(`互動視覺化：${viz.title}`);
  const heading = (i: number) => box.getByRole('heading', { level: 4, name: `階段 ${i + 1}：${stages[i][0]}`, exact: true });
  const [reset, prev, next] = ['重來', '上一步', '下一步'].map(name => box.getByRole('button', { name, exact: true }));
  await expect(box.getByRole('group', { name: '階段控制（方向鍵也可以切換）' })).toBeVisible();
  // Hydrated: End on 下一步 jumps to the last stage (pressed again if it came too early); Home goes back to the first.
  await expect(async () => {
    await next.focus();
    await page.keyboard.press('End');
    await expect(heading(stages.length - 1)).toBeVisible({ timeout: 5_000 });
  }, 'stepper hydrated').toPass({ timeout: 60_000 });
  // 下一步 is disabled on the last stage, so focus moves to 上一步 and stays in the group.
  await expect(prev).toBeFocused();
  await page.keyboard.press('Home');
  await expect(heading(0)).toBeVisible();
  await expect(next).toBeFocused();
  for (const [i, [, used]] of stages.entries()) {
    const s = viz.stages[i];
    await expect(heading(i)).toBeVisible();
    await expect(body).toContainText(`目標：${s.goal}`);
    await expect(body).toContainText(s.detail);
    await expect(body).not.toContainText('`');
    for (const id of used) await expect(body.getByText(`${id} ${title(id)}`, { exact: true }), `${s.title}: ${id}`).toBeVisible();
    await expect(box.getByText('✓ 完成', { exact: true })).toHaveCount(i);
    await expect(box.getByText('▶ 目前', { exact: true })).toHaveCount(1);
    await expect(box.getByText('待做', { exact: true })).toHaveCount(stages.length - 1 - i);
    await expect(box.getByText(`階段 ${i + 1}／${stages.length}`, { exact: true })).toBeVisible();
    await expect(next).toBeEnabled({ enabled: i < stages.length - 1 });
    if (i < stages.length - 1) {
      await expect(next).toBeFocused();
      await page.keyboard.press('Enter');
    }
  }
  await expect(prev).toBeFocused();
  await expect(box.locator('ol li').filter({ hasText: '待做' })).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(heading(stages.length - 2)).toBeVisible();
  // 重來 by keyboard: it is before 上一步 in the group; afterwards it is disabled and focus moves to 下一步.
  await page.keyboard.press(tabBackKey(page));
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(0)).toBeVisible();
  await expect(box.getByText('✓ 完成', { exact: true })).toHaveCount(0);
  await expect(reset).toBeDisabled();
  await expect(next).toBeFocused();
  // The capstone ends the island: no next lesson, nothing planned after it; the lesson before it now leads to it.
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByText('規劃中，尚未開放')).toHaveCount(0);
  await expect(page.getByRole('link', { name: new RegExp(`本島課程已到最後一堂.*返回${island.name}課綱`) })).toHaveAttribute('href', `/curriculum#island-${lesson.islandId}`);
  await expect(page.getByRole('region', { name: '本島課程已到最後一堂' })).toContainText(`這是${island.name}的最後一堂。`);
  await expect(page.locator('a[rel="prev"]')).toHaveAttribute('href', `/curriculum/${before.slug}`);
  expect(list).toHaveLength(getIsland(lesson.islandId)!.lessonCount);
  await page.evaluate(ids => {
    const at = '2026-12-08T10:00:00.000Z', done: Record<string, unknown> = {};
    for (const id of ids) done[id] = { startedAt: at, readAt: at, quiz: { correct: 8, total: 8, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: done }));
  }, list.map(l => l.lessonId));
  await page.goto(`/curriculum/${before.slug}`);
  await expect(page.locator('a[rel="next"]')).toHaveAttribute('href', `/curriculum/${lesson.slug}`);
  await page.goto('/curriculum');
  const region = page.getByRole('region', { name: new RegExp(island.name) });
  await expect(region).toContainText(`${island.name}：已完成 ${list.length}／${list.length} 堂`);
  await expect(region.getByText(`${island.name}全部完成！`)).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
}

// IXD-4 (2026-12-08): IXD14 is the island's capstone, on the shared challenge stepper (as UI15). Its five stages, one per
// stage of its exercises, are stepped by keyboard the same way; ChallengeStages prints a stage's title, goal and detail as
// plain text, so none has a backtick, in the data or on the page. The island ends with IXD14, and its completion shows
// once all 14 are done.
test('互動設計島綜合專題（IXD14）：五個關卡用鍵盤依序前進並列出用到的課程，目標與說明不出現反引號；IXD14 是本島最後一堂；14 堂都完成後顯示互動設計島全部完成', async ({ page }) => {
  const stages = [['互動規格', ['IXD01', 'IXD03', 'IXD06']], ['表單與錯誤', ['IXD04', 'IXD05']], ['鍵盤與焦點', ['IXD08', 'IXD09']],
    ['測試與迭代', ['IXD12']], ['依互動需求完成確認步驟', ['IXD01', 'IXD06', 'IXD09', 'IXD10']]] as const;
  await capstone(page, ixdLessons, stages);
});

test('設計系統島綜合專題（DSY12）：五個關卡用鍵盤依序前進並列出用到的課程，目標與說明不出現反引號；DSY12 是本島最後一堂；12 堂都完成後顯示設計系統島全部完成', async ({ page }) => {
  const stages = [['token 架構', ['DSY02', 'DSY03', 'DSY04']], ['元件規格', ['DSY05', 'DSY06', 'DSY07']], ['標記契約', ['DSY07']],
    ['自己做元件', ['DSY04', 'DSY05', 'DSY07']], ['文件與版本計畫', ['DSY08', 'DSY09']]] as const;
  await capstone(page, dsyLessons, stages);
});

// UX-4 (2026-12-14): UX15 is the UX research island's capstone, on the same stepper (case-analysis and diagrams, no page);
// with it every island of 數位設計群島 is complete.
test('UX 研究島綜合專題（UX15）：五個關卡用鍵盤依序前進並列出用到的課程，目標與說明不出現反引號；UX15 是本島最後一堂；15 堂都完成後顯示 UX 研究島全部完成', async ({ page }) => {
  const stages = [['研究計畫', ['UX03', 'UX04', 'UX11']], ['研究整理', ['UX06', 'UX07', 'UX08']], ['旅程與架構', ['UX05', 'UX09', 'UX10']],
    ['流程與測試', ['UX12', 'UX14']], ['設計建議與報告', ['UX03', 'UX07', 'UX13']]] as const;
  await capstone(page, lessons.filter(l => l.islandId === 'ux-research'), stages);
});

/*
 * IXD-3 (2026-12-08, D2 approved): IXD11's page-level reduced-motion simulation, on the real lesson page, under each of the
 * two real system preferences (Playwright's reducedMotion; this file's default is 'reduce', playwright.config.ts). The
 * simulation is the page's own labelled native select (跟隨系統（預設）／模擬減少動態) with a reset button and a note that it
 * changes no system setting. It defaults to the system: nothing is marked, and the page moves or not as the browser asks.
 * Choosing 模擬減少動態 marks <html data-motion="reduce"> and the page reduces; 重設為跟隨系統 removes the mark and the select
 * reads 跟隨系統 again. Under a system that asks for reduced motion the page starts reduced, and the simulation cannot bring
 * motion back (it can only add reduction). The page watched is the example ixd11-shelf: its 「新書」 badge (.new-badge)
 * floats (animation-name: float) and its reduced version stops it (animation-name: none), the same rule under the media
 * query and under the mark. The essential feedback of 「加入購物車」 (a role="status" message, not only the pulse) is in the
 * data (tests/ixd-capability.test.ts) and in its exercise's checks. And every check of IXD11 holds under either preference:
 * its exercises pass under 'no-preference' as well as under this file's 'reduce' (the loop above).
 */
for (const pref of ['no-preference', 'reduce'] as const) test.describe(`系統的減少動態設定：${pref === 'reduce' ? '要求減少' : '沒有要求'}`, () => {
  test.use({ reducedMotion: pref });

  test(`IXD11 減少動態的模擬（D2，系統${pref === 'reduce' ? '要求減少' : '沒有要求'}）：預設跟隨系統、有標籤、說明不改系統設定；選「模擬減少動態」才標上 data-motion 並減少，重設回到跟隨系統`, async ({ page }) => {
    // Room for the hydration retry below (60 s) on top of the page's own steps.
    test.setTimeout(90_000);
    const lesson = ixdLessons.find(l => l.lessonId === 'IXD11')!, web = curriculum.contents.IXD11!.webCode!;
    const example = web.examples.find(e => e.id === 'ixd11-shelf')!;
    await page.goto(`/curriculum/${lesson.slug}`);
    const view = page.locator(`[data-web-example="${example.id}"]`), frame = view.frameLocator('iframe');
    await view.scrollIntoViewIfNeeded();
    // The page's own control: a native select named by its visible label, two options, the system first and selected.
    const select = frame.getByRole('combobox', { name: '動態', exact: true });
    await expect(select).toHaveValue('system');
    await expect(select.locator('option')).toHaveText(['跟隨系統（預設）', '模擬減少動態']);
    await expect(frame.locator('.motion-note')).toHaveText('模擬只影響這個預覽，不會改變作業系統的設定。');
    const reset = frame.getByRole('button', { name: '重設為跟隨系統', exact: true });
    await expect(reset).toBeVisible();
    // What the frame sees: the real preference (the emulated media reaches the sandboxed frame), the mark, the badge.
    const look = () => frame.locator('html').evaluate(el => ({
      system: matchMedia('(prefers-reduced-motion: reduce)').matches,
      mark: el.getAttribute('data-motion'),
      badge: getComputedStyle(el.querySelector('.new-badge')!).animationName,
    }));
    const start = { system: pref === 'reduce', mark: null, badge: pref === 'reduce' ? 'none' : 'float' };
    await expect.poll(look, 'by default the page follows the system').toEqual(start);
    // 模擬減少動態, chosen on the focused select: the page is marked and reduced, whatever the system asks. (If the preview
    // is drawn again after the first choice, as the frame may be while the page hydrates, the choice is made again.)
    await expect(async () => {
      await select.focus();
      await select.selectOption('reduce');
      await expect(select).toHaveValue('reduce');
      await expect.poll(look, { message: 'simulated', timeout: 5_000 }).toEqual({ ...start, mark: 'reduce', badge: 'none' });
    }, 'simulated').toPass({ timeout: 60_000 });
    // 跟隨系統 again: the mark is removed.
    await select.selectOption('system');
    await expect.poll(look, 'back to the system by the select').toEqual(start);
    // And 重設為跟隨系統 (pressed with Enter) from the simulation: the select reads the system again and the mark is gone.
    await select.selectOption('reduce');
    await expect.poll(look).toEqual({ ...start, mark: 'reduce', badge: 'none' });
    await reset.focus();
    await page.keyboard.press('Enter');
    await expect(select).toHaveValue('system');
    await expect.poll(look, 'after 重設為跟隨系統').toEqual(start);
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('系統沒有要求減少動態', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('IXD11 的練習在系統沒有要求減少動態時：起始的設計未通過，參考解答全部通過（檢查不依賴系統的設定）', async ({ page }) => {
    test.setTimeout(120_000);
    const lesson = ixdLessons.find(l => l.lessonId === 'IXD11')!;
    await page.goto(`/curriculum/${lesson.slug}`);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
    for (const exercise of curriculum.contents.IXD11!.webCode!.exercises) {
      const design = exercise.design;
      if (!isPanel(design)) throw new Error(`${exercise.id} is not a panel exercise`);
      await panelExercise(page, exerciseBox(page, exercise), exercise, design);
    }
  });
});

// UI-5 (2026-12-07): UI15 is the island's capstone, on the shared challenge stepper (as PL20 and WEB15). Its five stages are
// drawn on the server and stepped by keyboard: End and Home (which move to a stage, so pressing them again before the page
// has hydrated changes nothing), Enter on 下一步, the arrow keys and 重來. ChallengeStages prints a stage's title, goal
// and detail as plain text, so a `code` mark would show its backticks (UI15's draft had one in a goal, fixed before UI-5):
// none is in the data or on the page. The island ends with UI15, and its completion shows once all 15 are done.
test('UI 設計島綜合專題（UI15）：五個關卡用鍵盤依序前進並列出用到的課程，目標與說明不出現反引號；UI15 是本島最後一堂；15 堂都完成後顯示 UI 設計島全部完成', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI15')!, title = (id: string) => lessons.find(l => l.lessonId === id)!.title;
  const viz = curriculum.contents.UI15!.visualization!;
  if (viz.kind !== 'challenge-stages') throw new Error(`UI15's visualization is ${viz.kind}`);
  const stages = [['評估與修正', ['UI01', 'UI02', 'UI03', 'UI04', 'UI10', 'UI12']], ['格線與間距', ['UI04', 'UI05']], ['字體', ['UI06', 'UI07']],
    ['色彩、對比與深色', ['UI08', 'UI09', 'UI10', 'UI13']], ['狀態', ['UI09', 'UI12']]] as const;
  expect(viz.stages.map(s => [s.title, s.concepts])).toEqual(stages.map(([name, used]) => [name, [...used]]));
  for (const s of viz.stages) for (const text of [s.title, s.goal, s.detail]) expect(text, `${s.title}: no backtick`).not.toContain('`');
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(page.getByRole('navigation', { name: '本課內容' }).getByRole('link', { name: '互動視覺化' })).toHaveAttribute('href', '#visualization');
  const box = page.locator('#visualization'), body = box.locator('[aria-live="polite"]');
  await expect(box.getByRole('heading', { level: 2 })).toHaveText(`互動視覺化：${viz.title}`);
  const heading = (i: number) => box.getByRole('heading', { level: 4, name: `階段 ${i + 1}：${stages[i][0]}`, exact: true });
  const [reset, prev, next] = ['重來', '上一步', '下一步'].map(name => box.getByRole('button', { name, exact: true }));
  await expect(box.getByRole('group', { name: '階段控制（方向鍵也可以切換）' })).toBeVisible();
  // Hydrated: End on 下一步 jumps to the last stage (pressed again if it came too early); Home goes back to the first.
  await expect(async () => {
    await next.focus();
    await page.keyboard.press('End');
    await expect(heading(4)).toBeVisible({ timeout: 5_000 });
  }, 'stepper hydrated').toPass({ timeout: 60_000 });
  // 下一步 is disabled on the last stage, so focus moves to 上一步 and stays in the group.
  await expect(prev).toBeFocused();
  await page.keyboard.press('Home');
  await expect(heading(0)).toBeVisible();
  await expect(next).toBeFocused();
  for (const [i, [, used]] of stages.entries()) {
    const s = viz.stages[i];
    await expect(heading(i)).toBeVisible();
    await expect(body).toContainText(`目標：${s.goal}`);
    await expect(body).toContainText(s.detail);
    await expect(body).not.toContainText('`');
    for (const id of used) await expect(body.getByText(`${id} ${title(id)}`, { exact: true }), `${s.title}: ${id}`).toBeVisible();
    await expect(box.getByText('✓ 完成', { exact: true })).toHaveCount(i);
    await expect(box.getByText('▶ 目前', { exact: true })).toHaveCount(1);
    await expect(box.getByText('待做', { exact: true })).toHaveCount(stages.length - 1 - i);
    await expect(box.getByText(`階段 ${i + 1}／${stages.length}`, { exact: true })).toBeVisible();
    await expect(next).toBeEnabled({ enabled: i < stages.length - 1 });
    if (i < stages.length - 1) {
      await expect(next).toBeFocused();
      await page.keyboard.press('Enter');
    }
  }
  await expect(prev).toBeFocused();
  await expect(box.locator('ol li').filter({ hasText: '待做' })).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(heading(3)).toBeVisible();
  // 重來 by keyboard: it is before 上一步 in the group; afterwards it is disabled and focus moves to 下一步.
  await page.keyboard.press(tabBackKey(page));
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(0)).toBeVisible();
  await expect(box.getByText('✓ 完成', { exact: true })).toHaveCount(0);
  await expect(reset).toBeDisabled();
  await expect(next).toBeFocused();
  // UI15 ends the island: no next lesson, nothing planned after it; UI14 now leads to it.
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByText('規劃中，尚未開放')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /本島課程已到最後一堂.*返回UI 設計島課綱/ })).toHaveAttribute('href', '/curriculum#island-ui-design');
  await expect(page.getByRole('region', { name: '本島課程已到最後一堂' })).toContainText(`這是${uiIsland.name}的最後一堂。`);
  await expect(page.locator('a[rel="prev"]')).toHaveAttribute('href', `/curriculum/${uiLessons.find(l => l.lessonId === 'UI14')!.slug}`);
  await page.evaluate(ids => {
    const at = '2026-12-07T10:00:00.000Z', done: Record<string, unknown> = {};
    for (const id of ids) done[id] = { startedAt: at, readAt: at, quiz: { correct: 8, total: 8, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: done }));
  }, uiLessons.map(l => l.lessonId));
  await page.goto(`/curriculum/${uiLessons.find(l => l.lessonId === 'UI14')!.slug}`);
  await expect(page.locator('a[rel="next"]')).toHaveAttribute('href', `/curriculum/${lesson.slug}`);
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /UI 設計島/ });
  await expect(island).toContainText(`${uiIsland.name}：已完成 15／15 堂`);
  await expect(island.getByText(`${uiIsland.name}全部完成！`)).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('UI 課的預覽寬度（UI02 閱讀動線的範例）：用鍵盤切換寬度，框架裡的頁面就依那個寬度排版；頁面不水平捲動', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI02')!;
  const example = curriculum.contents.UI02!.webCode!.examples.find(e => isPanel(e.design) && e.widths?.length)!;
  expect([example.id, example.widths]).toEqual(['ui02-path', [600, 360]]);
  await page.goto(`/curriculum/${lesson.slug}`);
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const group = view.getByRole('group', { name: `${example.title}：預覽寬度` });
  await group.scrollIntoViewIfNeeded();
  const inside = () => view.frameLocator('iframe').locator('body').evaluate(() => window.innerWidth);
  const [wide, narrow] = example.widths!;
  await expect(group.getByRole('button', { name: `${wide}px` })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(inside).toBe(wide);
  await group.getByRole('button', { name: `${narrow}px` }).focus();
  await page.keyboard.press('Enter');
  await expect(group.getByRole('button', { name: `${narrow}px` })).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button', { name: `${wide}px` })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(inside).toBe(narrow);
  // The panel still drives the narrow page: its CSS reaches the frame without a reload.
  const css = await view.getByLabel(`${example.title}：控制項產生的 CSS`, { exact: true }).textContent();
  expect(css).toBe(designCss(example.design!, example.design!.initial));
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// UI-2a: a UI05 exercise with three preview widths (its checks resize the page to each): the width buttons by keyboard.
test('UI 課的預覽寬度（UI05 分類方格的練習）：用鍵盤切換 360、768、1280px，框架裡的頁面就依那個寬度排版、媒體查詢跟著生效；頁面不水平捲動', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI05')!;
  const exercise = curriculum.contents.UI05!.webCode!.exercises.find(x => x.id === 'ui05-x-tiles')!;
  const design = exercise.design;
  if (!isPanel(design)) throw new Error(`${exercise.id} is not a panel exercise`);
  expect([design.mode, exercise.widths, exercise.viewport]).toEqual(['intermediate', [360, 768, 1280], undefined]);
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  const group = box.getByRole('group', { name: `${exercise.title}：預覽寬度` });
  await group.scrollIntoViewIfNeeded();
  // The frame's width, and which of the page's two media queries (600px and 1024px, its mid and wide tokens) apply.
  const inside = () => box.frameLocator('iframe').locator('body').evaluate(() => [window.innerWidth, matchMedia('(min-width: 600px)').matches, matchMedia('(min-width: 1024px)').matches]);
  const widths = exercise.widths!;
  // The first width is shown at the start.
  await expect(group.getByRole('button', { name: `${widths[0]}px` })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(inside).toEqual([360, false, false]);
  for (const [width, mid, wide] of [[768, true, false], [1280, true, true], [360, false, false]] as const) {
    await group.getByRole('button', { name: `${width}px` }).focus();
    await page.keyboard.press('Enter');
    for (const w of widths) await expect(group.getByRole('button', { name: `${w}px` }), `${width}: ${w}px`).toHaveAttribute('aria-pressed', String(w === width));
    await expect.poll(inside, `${width}px`).toEqual([width, mid, wide]);
    // A frame wider than its column is drawn smaller, and says so; the lesson page never scrolls sideways.
    const room = await box.locator('iframe').locator('..').boundingBox();
    if (room!.width < width) await expect(group).toContainText(new RegExp(`頁面寬 ${width}px，縮小成 \\d+% 顯示`));
    expect(await noOverflow(page), `${width}px`).toBeLessThanOrEqual(0);
  }
  // The panel still drives the page at every width: its CSS (with the intermediate comments) is the starting design's.
  await expect.poll(() => box.getByLabel(`${exercise.title}：控制項產生的 CSS`, { exact: true }).textContent()).toBe(designCss(design, design.initial));
});

/** UI-4: a colour as getComputedStyle writes it. */
const rgbOf = (hex: string) => `rgb(${parseHex(hex)!.join(', ')})`;

// UI-4: the first advanced exercise typed by hand (W18 record §3): a correct CSS written into the editor locks the
// controls (they keep the values they had) and passes; the starting values written by hand do not; 回到控制項 gives the
// controls back and the CSS is theirs again.
test('UI 課的進階面板（UI14 待出貨訂單）：直接在 CSS 寫入正確的解答，控制項停用、檢查通過；回到控制項之後 CSS 再由控制項產生', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI14')!;
  const exercise = curriculum.contents.UI14!.webCode!.exercises.find(x => x.id === 'ui14-x-orders')!;
  const design = exercise.design;
  if (!isPanel(design)) throw new Error(`${exercise.id} is not a panel exercise`);
  expect(design.mode).toBe('advanced');
  const initial = design.initial, solution = { ...design.initial, ...(design as Panel).solution };
  // The hand-written CSS: the solution's declarations, without the panel's comments (so it is not the generated text).
  const byHand = (state: WebDesignState) => designCss({ ...design, mode: 'beginner' }, state);
  expect(byHand(solution)).not.toBe(designCss(design, solution));
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  const { css, text: cssText } = panelCss(page, box, exercise.title, design.mode);
  const check = box.getByRole('button', { name: '檢查' }), fieldset = panelFieldset(box);
  const back = box.getByRole('button', { name: '回到控制項（放棄手寫的修改）' });
  // Hydrated: the starting design does not pass (the first press may come before the panel's chunk has hydrated).
  await expect(async () => {
    await check.focus();
    await page.keyboard.press('Enter');
    await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 10_000 });
  }, `${exercise.id} starter`).toPass({ timeout: 60_000 });
  await expect(fieldset).toHaveJSProperty('disabled', false);
  await expect(back).toHaveCount(0);
  const write = async (text: string) => {
    await css.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.insertText(text);
    await expect.poll(cssText).toBe(text);
  };
  // The starting values, typed by hand: the controls lock, and the check (on the CSS as typed) still fails.
  await write(byHand(initial));
  await expect(fieldset).toHaveJSProperty('disabled', true);
  for (const c of design.controls) {
    await expect(controlFields(box, c).value, `${c.id} locked`).toBeDisabled();
    await expect(controlFields(box, c).value, `${c.id} keeps its value`).toHaveValue(String(initial[c.id]));
  }
  await expect(box.getByText(/你直接修改了 CSS：控制項已停用/)).toBeVisible();
  await expect(back).toBeVisible();
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText(/還沒通過：\d+ 項未通過。/), `${exercise.id} starting values by hand`).toBeVisible({ timeout: 30_000 });
  // The solution, typed by hand: it passes, with the controls still locked at their starting values.
  await write(byHand(solution));
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。'), `${exercise.id} solution by hand`).toBeVisible({ timeout: 30_000 });
  await expect(box.locator('li[data-ok="false"]')).toHaveCount(0);
  await expect(check).toBeFocused();
  await expect(fieldset).toHaveJSProperty('disabled', true);
  for (const c of design.controls) await expect(controlFields(box, c).value, c.id).toHaveValue(String(initial[c.id]));
  // 回到控制項, by keyboard: the hand-written CSS is dropped, the controls are enabled and write the CSS again.
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('已回到控制項：CSS 再由控制項產生，手寫的修改已放棄。')).toBeVisible();
  await expect(fieldset).toHaveJSProperty('disabled', false);
  await expect(back).toHaveCount(0);
  await expect.poll(cssText).toBe(designCss(design, initial));
  await expect(box.getByText('全部通過。')).toHaveCount(0);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// UI-4: W17's state switcher on its first lesson (UI12's 「一個按鈕的五種狀態」): one radiogroup per listed element; the
// arrow keys move through 預設、滑過、鍵盤焦點、按下, and each forces that state on the element in the preview.
test('UI 課的強制狀態（UI12 一個按鈕的五種狀態）：用方向鍵切換「加入購物車」的狀態，預覽裡的按鈕跟著改變；回到預設就恢復', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI12')!;
  const example = curriculum.contents.UI12!.webCode!.examples.find(e => e.id === 'ui12-button-states')!;
  const design = example.design!;
  expect([example.states, design.mode]).toEqual([[{ selector: '#buy', label: '加入購物車' }, { selector: '#sold', label: '已售完' }], 'intermediate']);
  await page.goto(`/curriculum/${lesson.slug}`);
  const view = page.locator(`[data-web-example="${example.id}"]`);
  await expect(view.getByRole('radiogroup')).toHaveCount(example.states!.length);
  for (const t of example.states!) await expect(view.getByRole('radiogroup', { name: `${example.title}：${t.label}的狀態` }), t.label).toBeVisible();
  const group = view.getByRole('radiogroup', { name: `${example.title}：加入購物車的狀態` });
  const radios = ['預設', '滑過', '鍵盤焦點', '按下'];
  await expect(group.getByRole('radio')).toHaveCount(radios.length);
  for (const [i, name] of radios.entries()) await expect(group.getByRole('radio', { name }), name).toBeChecked({ checked: i === 0 });
  // The button in the preview: its background, its outline and the forced state's token (the frame's mechanism).
  const look = () => view.frameLocator('iframe').locator('#buy').evaluate(el => {
    const s = getComputedStyle(el);
    return { background: s.backgroundColor, outline: s.outlineStyle, state: el.getAttribute('data-li-state') };
  });
  await group.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await look()).state).toBeNull();
  const start = await look();
  expect(start.background).not.toBe(rgbOf(String(design.initial['buy-hover'])));
  await focusReady(group.getByRole('radio', { name: '預設' }));
  // The colours the panel gives each state (its starting values), and a solid outline for the keyboard focus.
  const expected: Record<string, Partial<Awaited<ReturnType<typeof look>>>> = {
    滑過: { background: rgbOf(String(design.initial['buy-hover'])), state: 'hover' },
    鍵盤焦點: { outline: 'solid', state: 'focus-visible' },
    按下: { background: rgbOf(String(design.initial['buy-press'])), state: 'active' },
  };
  for (const name of radios.slice(1)) {
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('radio', { name }), name).toBeChecked();
    await expect(group.getByRole('radio', { name }), name).toBeFocused();
    const { state, ...rest } = expected[name];
    await expect.poll(async () => { const now = await look(); return [now.state?.split(' ').includes(state!) ?? false, ...Object.keys(rest).map(k => now[k as keyof typeof now])]; }, name)
      .toEqual([true, ...Object.values(rest)]);
  }
  // Past 按下 the arrow wraps to 預設: nothing is forced, and the button looks as it did. WebKit stops at the last one
  // (every group of radio buttons there does), so a learner goes back through the others with the other arrow.
  await page.keyboard.press('ArrowRight');
  if (engineOf(page) === 'webkit') for (const name of [...radios].reverse()) {
    await expect(group.getByRole('radio', { name }), `back to ${name}`).toBeChecked();
    await expect(group.getByRole('radio', { name }), `back to ${name}`).toBeFocused();
    if (name !== radios[0]) await page.keyboard.press('ArrowLeft');
  }
  await expect(group.getByRole('radio', { name: '預設' })).toBeChecked();
  await expect.poll(look).toEqual(start);
  // The other element's group was never touched.
  await expect(view.getByRole('radiogroup', { name: `${example.title}：已售完的狀態` }).getByRole('radio', { name: '預設' })).toBeChecked();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// UI-4: UI13's theme switch is the page's own button (the checks click it: a `click` step), not the site's theme. In the
// preview it is pressed by keyboard; the panel's dark tokens apply to the dark theme live, without reloading the page.
test('UI 課的主題切換（UI13 本週新書的深色文字）：預覽裡的「深色模式」是頁面自己的按鈕，用鍵盤按下就切換 data-theme；面板的深色 token 即時套用', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI13')!;
  const exercise = curriculum.contents.UI13!.webCode!.exercises.find(x => x.id === 'ui13-x-dark-text')!;
  const design = exercise.design;
  if (!isPanel(design)) throw new Error(`${exercise.id} is not a panel exercise`);
  // Its checks press the page's button themselves before measuring the dark theme.
  expect(exercise.steps[0]).toEqual({ do: 'click', selector: '#theme' });
  const solution = { ...design.initial, ...(design as Panel).solution };
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise), frame = box.frameLocator('iframe');
  const toggle = frame.getByRole('button', { name: '深色模式' });
  await box.scrollIntoViewIfNeeded();
  const look = () => frame.locator('.card').first().evaluate(card => ({
    theme: document.documentElement.dataset.theme, card: getComputedStyle(card).backgroundColor,
    title: getComputedStyle(card.querySelector('.book-title')!).color, meta: getComputedStyle(card.querySelector('.meta')!).color,
  }));
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await look()).theme).toBe('light');
  // Pressed by keyboard (Enter): the page's dark theme, on the panel's starting dark tokens.
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(look).toEqual({ theme: 'dark', card: rgbOf(String(design.initial['dark-card'])), title: rgbOf(String(design.initial['dark-primary'])), meta: rgbOf(String(design.initial['dark-secondary'])) });
  // The panel's controls set by keyboard: the dark theme takes them at once (the page is not reloaded: still dark).
  for (const c of design.controls) await setControl(page, box, c, design.initial[c.id], solution[c.id]);
  await expect.poll(look).toEqual({ theme: 'dark', card: rgbOf(String(solution['dark-card'])), title: rgbOf(String(solution['dark-primary'])), meta: rgbOf(String(solution['dark-secondary'])) });
  // Pressed again (Space): back to the light theme.
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await look()).theme).toBe('light');
  // The check does not depend on the preview's theme: it presses the button in its own frame, and the solution passes.
  const check = box.getByRole('button', { name: '檢查' });
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// UI-4: UI14's 「320px 寬的分店比較表」 (an advanced page) at its two preview widths, by keyboard: the table keeps its
// 520px and scrolls inside its frame at 320px, and the page itself never scrolls sideways (WCAG 1.4.10, as the lesson
// says); its one control, set to 「不處理」, makes the 320px page scroll sideways instead.
test('UI 課的預覽寬度（UI14 320px 寬的分店比較表）：用鍵盤切換 320、600px；表格在自己的外框裡捲動，頁面不左右捲動；控制項改成不處理就撐寬頁面', async ({ page }) => {
  const lesson = uiLessons.find(l => l.lessonId === 'UI14')!;
  const example = curriculum.contents.UI14!.webCode!.examples.find(e => e.id === 'ui14-branches')!;
  const design = example.design!;
  expect([design.mode, example.widths, design.initial]).toEqual(['advanced', [320, 600], { 'wrap-overflow': 'auto' }]);
  await page.goto(`/curriculum/${lesson.slug}`);
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const group = view.getByRole('group', { name: `${example.title}：預覽寬度` });
  await group.scrollIntoViewIfNeeded();
  const inside = () => view.frameLocator('iframe').locator('.table-wrap').evaluate(wrap => ({
    width: window.innerWidth, page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    table: Math.round(document.getElementById('branch')!.getBoundingClientRect().width), scrolls: wrap.scrollWidth > wrap.clientWidth,
  }));
  await expect(group.getByRole('button', { name: '320px' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(inside).toEqual({ width: 320, page: 0, table: 520, scrolls: true });
  await group.getByRole('button', { name: '600px' }).focus();
  await page.keyboard.press('Enter');
  await expect(group.getByRole('button', { name: '600px' })).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button', { name: '320px' })).toHaveAttribute('aria-pressed', 'false');
  // At 600px the table (width: 100%; min-width: 520px) fills the frame and nothing scrolls.
  await expect.poll(inside).toEqual({ width: 600, page: 0, table: 600, scrolls: false });
  await group.getByRole('button', { name: '320px' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(inside).toEqual({ width: 320, page: 0, table: 520, scrolls: true });
  // The advanced page's CSS is an editor; its keyword control, set by keyboard, writes the CSS and the page widens.
  const { text: cssText } = panelCss(page, view, example.title, design.mode);
  await expect.poll(cssText).toBe(designCss(design, design.initial));
  const control = design.controls[0];
  await setControl(page, view, control, 'auto', 'visible');
  await expect.poll(cssText).toBe(designCss(design, { 'wrap-overflow': 'visible' }));
  await expect.poll(async () => (await inside()).page).toBeGreaterThan(0);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('UI 課的進度（UI01）：觀念測驗全對＋讀完才完成，重新整理後保留，課綱也標示已完成', async ({ page }) => {
  const lesson = uiLessons[0], quiz = page.locator('#quiz');
  await page.goto(`/curriculum/${lesson.slug}`);
  const questions = quiz.locator('fieldset');
  await expect(questions).toHaveCount(curriculum.contents[lesson.lessonId]!.quiz.length);
  const count = await questions.count();
  // As e2e/curriculum.spec.ts does: answer, read which options were right from the feedback, then answer them all right.
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').first().check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toContainText('答對');
  const right = await questions.evaluateAll(sets => sets.map(set => [...set.querySelectorAll('label')].findIndex(l => l.getAttribute('data-correct') === 'true')));
  expect(right.every(i => i >= 0)).toBe(true);
  await quiz.getByRole('button', { name: '重新作答' }).click();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').nth(right[i]).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText(`答對 ${count}／${count} 題，通過！`);
  const progress = page.getByRole('region', { name: '學習進度' });
  await expect(progress.getByText('進行中')).toBeVisible();
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(progress.getByText('已完成', { exact: true })).toBeVisible();
  await page.reload();
  const again = page.getByRole('region', { name: '學習進度' });
  await expect(again.getByText('已完成', { exact: true })).toBeVisible();
  await expect(again).toContainText(`${uiIsland.name}：已完成 1／${uiLessons.length} 堂`);
  await page.goto('/curriculum');
  await openLists(page, 'ui-design');
  const row = page.getByRole('region', { name: /UI 設計島/ }).getByRole('listitem').filter({ hasText: lesson.title });
  await expect(row.getByText('已完成', { exact: true })).toBeVisible();
});

test('設計面板與設計檢查只在用到它們的課程頁載入：首頁、課綱與沒有面板的網頁課都不請求；UI 課的頁面載入面板，第一次檢查才載入設計檢查', async ({ page }) => {
  test.setTimeout(90_000);
  // Strings found only in each chunk: the panel's legend (webcode-controls.tsx) and a W16 grouping message (design.ts).
  const seen = { panel: [] as string[], checks: [] as string[] };
  page.on('response', async r => {
    if (!/\.js(\?|#|$)/.test(r.url())) return;
    try { const t = await r.text(); if (t.includes('設計控制項')) seen.panel.push(r.url()); if (t.includes('組間至少要是組內的')) seen.checks.push(r.url()); } catch { /* a body already gone */ }
  });
  for (const path of ['/', '/curriculum']) { await page.goto(path); await page.waitForLoadState('networkidle'); }
  expect(seen, '/ and /curriculum').toEqual({ panel: [], checks: [] });
  // A web-code lesson without a panel or a design check, checked once: still nothing new.
  const web02 = curriculum.contents.WEB02!.webCode!.exercises[0];
  await page.goto(`/curriculum/${webLessons.find(l => l.lessonId === 'WEB02')!.slug}`);
  await exerciseBox(page, web02).getByRole('button', { name: '檢查' }).click();
  await expect(exerciseBox(page, web02).getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(seen, 'WEB02').toEqual({ panel: [], checks: [] });
  // A UI lesson: the panel comes with its page; the design checks with the first check that measures.
  const exercise = curriculum.contents.UI02!.webCode!.exercises[0];
  await page.goto(`/curriculum/${uiLessons.find(l => l.lessonId === 'UI02')!.slug}`);
  await expect.poll(() => seen.panel.length, 'panel chunk on a UI lesson page').toBeGreaterThan(0);
  await page.waitForLoadState('networkidle');
  expect(seen.checks, 'no design checks before a check').toEqual([]);
  const box = exerciseBox(page, exercise);
  await expect(async () => {
    await box.getByRole('button', { name: '檢查' }).click();
    await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 10_000 });
  }).toPass({ timeout: 60_000 });
  await expect.poll(() => seen.checks.length, 'design checks after a check').toBeGreaterThan(0);
  for (const url of [...seen.panel, ...seen.checks]) expect(new URL(url).pathname).toMatch(/^\/_next\/static\//);
});

/** sRGB from a computed colour (rgb(), rgba(), or color(srgb …) as color-mix(in srgb, …) computes); alpha 0–1. */
function parseColor(css: string): [number, number, number, number] {
  let m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(css);
  if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
  m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(css);
  if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255, m[4] === undefined ? 1 : +m[4]];
  throw new Error(`not an sRGB colour: ${css}`);
}
const over = ([r, g, b, a]: [number, number, number, number], [R, G, B]: Rgb): Rgb => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];

test.describe('深色主題', () => {
  test.use({ colorScheme: 'dark' });
  test('UI 課在深色主題（UI02）：設計面板、檢查清單與產生的 CSS 的文字對背景至少 4.5:1；主控台沒有錯誤', async ({ page }) => {
    const lesson = uiLessons.find(l => l.lessonId === 'UI02')!, exercise = curriculum.contents.UI02!.webCode!.exercises[0];
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const box = exerciseBox(page, exercise);
    await expect(box.getByRole('group', { name: '設計控制項' })).toBeVisible();
    // A failed check first, so the list carries its results and the verdict is shown too.
    await expect(async () => {
      await box.getByRole('button', { name: '檢查' }).click();
      await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 10_000 });
    }).toPass({ timeout: 60_000 });
    // Every element of the panel that draws text (its own text, or a field's value): its colour and the backgrounds
    // under it, from itself out to the first opaque one. The lesson page in the frame is the lesson's, not the panel's.
    const samples = await box.evaluate(root => [...root.querySelectorAll('*')].filter(el => {
      if (el.closest('iframe') || el.tagName === 'OPTION' || !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return false;
      return el.matches('input[type=text], input[type=number], select') || [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
    }).map(el => {
      const chain: string[] = [];
      let opacity = 1;
      for (let at: Element | null = el; at; at = at.parentElement) {
        const s = getComputedStyle(at);
        opacity *= Number(s.opacity);
        chain.push(s.backgroundColor);
        if (/^rgb\(|^color\(srgb [^/]+\)$/.test(s.backgroundColor)) break;
      }
      const field = el.matches('input, select');
      return { text: field ? (el as HTMLInputElement).value : el.textContent!.trim().slice(0, 30), tag: el.tagName, color: getComputedStyle(el).color, chain, opacity };
    }));
    expect(samples.length).toBeGreaterThan(20);
    const low: string[] = [];
    for (const s of samples) {
      const layers = s.chain.map(parseColor);
      expect(layers.at(-1)![3], `${s.tag} 「${s.text}」 has an opaque background`).toBe(1);
      let bg: Rgb = [layers.at(-1)![0], layers.at(-1)![1], layers.at(-1)![2]];
      for (const layer of layers.slice(0, -1).reverse()) bg = over(layer, bg);
      const ratio = contrastRatio(over(parseColor(s.color), bg), bg);
      if (s.opacity < 1 || ratio < 4.5) low.push(`${s.tag} 「${s.text}」 ${s.color} on ${bg.map(Math.round).join(',')}: ${ratio.toFixed(2)}:1, opacity ${s.opacity}`);
    }
    expect(low).toEqual([]);
  });
});
