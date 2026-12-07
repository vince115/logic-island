// Scratch only (not committed): UI15 acceptance against Production, every stage.
// Per stage: the stage card's heading, goal, detail and lesson chips equal the data with no literal backtick; its
// exercise's starting design fails; every common mistake (the solution with one thing wrong) fails on the check it
// names; the reference solution passes with nothing failing; 重設 brings the controls back. Then the stepper's 重來,
// the lesson's completion and its persistence after a reload. Keyboard only for the controls (helpers copied from
// e2e/webcode-lessons.spec.ts).
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { cssValue, formatValue, isPanel } from '@/lib/webcode/controls';
import type { WebControl, WebDesignState, WebDesignValue } from '@/lib/webcode/lesson';

const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error' && m.location().url !== 'about:srcdoc') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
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
 * Types text as key presses into the focused element (as e2e/case-analysis.spec.ts does): a focused select picks the
 * option whose name starts with what is typed, without opening its menu, on both projects (Chromium).
 */
async function typeKeys(page: Page, text: string) {
  const cdp = await page.context().newCDPSession(page);
  for (const ch of text) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch });
  }
  await cdp.detach();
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
    await f.value.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(String(to));
  } else if (c.input === 'length' || c.input === 'number') {
    const steps = Math.round((Number(to) - Number(from)) / c.step);
    await f.slider!.focus();
    for (let i = 0; i < Math.abs(steps); i++) await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft');
    await expect(f.slider!, c.id).toHaveAttribute('aria-valuetext', formatValue(c, to));
  } else if (c.input === 'keyword') {
    // UI-2b: a keyword control (W18b) is a native select listing each value with its name (formatValue), in order.
    const options = c.values.map(v => formatValue(c, v));
    await expect(f.value, c.id).toHaveJSProperty('tagName', 'SELECT');
    await expect(f.value.locator('option'), c.id).toHaveText(options);
    await f.value.focus();
    await typeKeys(page, typeAhead(options, formatValue(c, to)));
  } else {
    await f.value.focus();
    await typeKeys(page, cssValue(c, to)!);
  }
  await expect(f.value, c.id).toHaveValue(String(to));
}

const ui15 = curriculum.contents.UI15!;
const viz = ui15.visualization as Extract<NonNullable<typeof ui15.visualization>, { kind: 'challenge-stages' }>;
const plain = (t: string) => t.replace(/`/g, '');
const titleOf = (id: string) => lessons.find(l => l.lessonId === id)!.title;

test('UI15 每一關：目標正確顯示、起始與每個常見錯誤未通過且指出對的檢查、參考解答通過、重設；階段前進與重來；完成並在重新整理後保留', async ({ page }) => {
  test.setTimeout(900_000);
  const log: string[] = [];
  await page.goto('/curriculum/ui-design-capstone');
  const list = page.locator('ol[class*="stageList"]'), box = list.locator('..');
  const [restart, prev, next] = ['重來', '上一步', '下一步'].map(name => box.getByRole('button', { name, exact: true }));
  const exercises = ui15.webCode!.exercises;
  expect(exercises.length).toBe(viz.stages.length);
  for (const [i, stage] of viz.stages.entries()) {
    // The stage card: heading, goal, detail and lesson chips as in the data; no backtick in the data or on the page.
    const body = box.locator('[class*="stageBody"]');
    await expect(body.locator('h4')).toHaveText(`階段 ${i + 1}：${stage.title}`);
    await expect(body.locator('p').nth(0)).toHaveText(`目標：${stage.goal}`);
    await expect(body.locator('p').nth(1)).toHaveText(stage.detail);
    await expect(body.locator('p').nth(2).locator('span').nth(0)).toHaveText('用到的課程');
    for (const id of stage.concepts) await expect(body.getByText(`${id} ${titleOf(id)}`, { exact: true })).toBeVisible();
    expect(`${stage.title}${stage.goal}${stage.detail}`).not.toContain('`');
    expect(await body.innerText()).not.toContain('`');
    await expect(list.locator('li[data-state="done"]')).toHaveCount(i);
    await expect(list.locator('li[data-state="current"]')).toHaveCount(1);
    await expect(list.locator('li[data-state="next"]')).toHaveCount(viz.stages.length - i - 1);

    // The stage's exercise.
    const ex = exercises[i], design = ex.design;
    if (!design || design.mode === 'challenge' || 'edit' in design) throw new Error(`${ex.id}: a panel exercise in a control mode`);
    expect(isPanel(design), ex.id).toBe(true);
    const ebox = page.locator(`[data-web-exercise="${ex.id}"]`), check = ebox.getByRole('button', { name: '檢查' });
    const failing = ebox.locator('li[data-ok="false"]');
    await ebox.scrollIntoViewIfNeeded();
    await expect(async () => {
      await check.focus(); await page.keyboard.press('Enter');
      await expect(ebox.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 10_000 });
    }, `${ex.id} starter`).toPass({ timeout: 60_000 });
    const starterFails = await failing.count();
    let cur: WebDesignState = { ...design.initial };
    const moveTo = async (to: WebDesignState) => {
      for (const c of design.controls) if (String(cur[c.id]) !== String(to[c.id])) await setControl(page, ebox, c, cur[c.id], to[c.id]);
      cur = { ...to };
    };
    const mistakes = (ex.mistakes ?? []) as { state: WebDesignState; fails: string }[];
    for (const [m, mistake] of mistakes.entries()) {
      await moveTo(mistake.state);
      await check.focus(); await page.keyboard.press('Enter');
      await expect(ebox.getByText(/還沒通過：\d+ 項未通過。/), `${ex.id} mistake ${m + 1}`).toBeVisible({ timeout: 30_000 });
      await expect(failing.filter({ hasText: plain(mistake.fails) }), `${ex.id} mistake ${m + 1} fails its check`).not.toHaveCount(0);
    }
    await moveTo({ ...design.initial, ...design.solution });
    await check.focus(); await page.keyboard.press('Enter');
    await expect(ebox.getByText('全部通過。'), `${ex.id} solution`).toBeVisible({ timeout: 30_000 });
    await expect(failing, `${ex.id} solution`).toHaveCount(0);
    await ebox.getByRole('button', { name: '重設' }).focus(); await page.keyboard.press('Enter');
    await expect(ebox.getByText('已重設：控制項回到練習開始時的值，頁面重新載入。')).toBeVisible();
    for (const c of design.controls) await expect(controlFields(ebox, c).value, `${c.id} after 重設`).toHaveValue(String(design.initial[c.id]));
    await expect(ebox.getByText('全部通過。')).toHaveCount(0);
    log.push(`stage ${i + 1} ${ex.id}: starter failed (${starterFails} checks), ${mistakes.length} mistakes failed on their named check, solution passed, reset ok`);

    if (i < viz.stages.length - 1) { await box.scrollIntoViewIfNeeded(); await next.focus(); await page.keyboard.press('Enter'); }
  }
  // Last stage: 下一步 disabled; 重來 back to stage 1.
  await expect(next).toBeDisabled();
  await expect(list.locator('li[data-state="done"]')).toHaveCount(viz.stages.length - 1);
  await restart.focus(); await page.keyboard.press('Enter');
  await expect(box.locator('h4')).toHaveText(`階段 1：${viz.stages[0].title}`);
  await expect(list.locator('li[data-state="done"]')).toHaveCount(0);
  await expect(prev).toBeDisabled();
  log.push('stepper: last stage reached, 重來 returned to stage 1');

  // Completion: the quiz all right, then 我已讀完本課內容; kept after a reload. Exercise results are not stored.
  const quiz = page.locator('#quiz'), qs = quiz.locator('fieldset');
  for (const [n, q] of ui15.quiz.entries()) await qs.nth(n).getByRole('radio').nth(q.answer).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText(`答對 ${ui15.quiz.length}／${ui15.quiz.length} 題，通過！`);
  const progress = page.getByRole('region', { name: '學習進度' });
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(progress.getByText('已完成', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('已完成', { exact: true })).toBeVisible();
  await expect(page.locator('[data-web-exercise] >> text=全部通過。')).toHaveCount(0);
  await expect(box.locator('h4')).toHaveText(`階段 1：${viz.stages[0].title}`);
  log.push('completion: quiz passed, 已完成 kept after reload; stepper and exercise results start over (not stored)');
  console.log(log.join('\n'));
});
