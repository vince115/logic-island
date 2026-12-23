import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { focusReady, isSiteConsoleError, isSitePageError, pickByTyping, trackNavigation } from './browser-input';
import { openLists } from './support/catalog';
import { curriculum, islands, lessons } from '@/content/curriculum';
import { blanksOf, cardName, cardText, correctOption, decisionBlanks, formatCaseValue, referenceCaseAnswer, referenceOrder, scenarioOf } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { displayedCards, displayedExercise } from '@/lib/case/display-order';
import { analyzeSchedule, pathText } from '@/lib/case/schedule';
import { explorerKey, explorerRuns } from '@/lib/case/supply';
import { qualityRuleById } from '@/lib/case/quality';
import { caseQueryValue, decisionTableById, rowsWhere } from '@/lib/case/query';
import { contrastRatio, parseHex } from '@/lib/contrast';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { lessonsOfIsland } from '@/content/world/catalog';
import { getIsland } from '@/content/world';

/*
 * SA-1: the case-analysis lessons (系統分析與設計島 SA01–SA05) on their pages, desktop and phone. MIS-1: every published
 * case-analysis lesson, whatever its island, is picked from the data (管理資訊系統島 MIS01–MIS03 too, MIS04–MIS05 since
 * MIS-2, MIS06–MIS09 since MIS-3, MIS10 and MIS12–MIS14 since MIS-4b, MIS15–MIS16 since 2026-12-12, MIS17–MIS19 with CA11's portfolio since the second MIS-4b), never from a fixed list. Every exercise of every case-analysis lesson goes through the real board, by keyboard only: 「檢查」 on the starting state does not pass; the
 * reference answer is then entered the way a keyboard user would (typing an option's name into a focused select, the
 * 上移 button with Enter, a radio with Space, typing into a field) and passes. The board loads lazily, so each exercise
 * first waits for its 「檢查」 button. At 375 px the page does not scroll sideways; the console stays clean. SA-2a: SA06
 * (使用案例建模) is picked up the same way for its use-case description's exercises (its diagram exercise is
 * e2e/model-diagram.spec.ts), and at 375 px every select and text field of the board is at least 16 px (iOS zooms the
 * page on smaller text; a select inside a row used to take the row's 13 px, a text field the site's 12 px).
 *
 * UI-1: a paired lesson (UI 設計島 UI01–UI03: web-code design exercises with † case-analysis exercises, UI0 §6.2a item 1)
 * shows its exercises in two sections, 設計練習 (#exercises) and then 個案分析練習 (#case-exercises): the case
 * exercises are looked for in the second one, and the web exercises (e2e/webcode-lessons.spec.ts) stay in the first.
 *
 * UI-3 (2026-12-07): UI10 is the first UI lesson that is case-analysis first (CA4's contrast queries: relative
 * luminance and ratio as numbers with digits, levels typed into a table, and the candidate fix as a choice), with a †
 * web-code page; UI11 adds † case exercises like UI01–UI03. Both are picked up by the loop below. A paired lesson's
 * page shows 設計練習 before 個案分析練習, UI10's too (a known limitation of the page, not changed here). A test of its
 * own drives what the loop does not: the colour tables' swatches, both roundings and 「:1」 accepted, a digit more and
 * the lesson's common mistakes rejected as wrong values, the notice and the reference answer with both roundings.
 *
 * UI-4 (2026-12-07): UI14 adds a † case exercise (a classify: table, chart or one number) beside its web-code pages, like
 * UI11; the loop below picks it up. UI12 and UI13 have no case exercise.
 *
 * UI-5 (2026-12-07): UI15, the island's capstone (web-code and challenge-stages first), adds two † case exercises: a
 * classify (13 findings into 設計指引、本課規範與標準) and a matrix 「改動 × 原則」 (12 rows × 7 columns). The loop below
 * enters both by keyboard (a select per finding, a select per cell). UI 設計島 is now complete, so its card says 已開放.
 *
 * IXD-1a (2026-12-07): 互動設計島 opens with IXD01–IXD03 (no †: both capabilities are each lesson's own). IXD01 and
 * IXD02 are web-code first with case exercises in their second section (IXD01 two classifies; IXD02 a classify and a
 * matrix), as UI11's; IXD03 is case-analysis first with five exercises (a choice, a decision table, an order, a matrix
 * and a classify) and two fixed web-code pages, no web exercise. The loop below walks all of them by keyboard; the
 * island's card says 部分開放.
 *
 * IXD-1b (2026-12-08): + IXD04 and IXD05, web-code first like IXD01 and IXD02, each with two case exercises in its
 * second section: IXD04 a choice (this lesson's decision table 做錯了能不能挽回 × 做錯的代價, queried) and a classify (eight
 * messages into four categories); IXD05 a classify (eleven fields into 必要／選填／可以拿掉, two of them accepting a second
 * category) and a choice (the first check's timing, from its decision table). The loop below walks them by keyboard. A
 * test of their own checks both pages at 320, 375 and 390 px: no sideways scroll, every select and radio of the case
 * boards inside the screen.
 *
 * IXD-2 (2026-12-08): + IXD06–IXD10, picked up by the loop below. IXD06 a choice (the search's wait, from its decision
 * table) and a classify (eight empty screens into four kinds); IXD07 a classify (ten cues into 在哪裡、去哪裡、怎麼回去)
 * and a choice (a navigation pattern from its decision table); IXD08, case-analysis first (as IXD03), a classify (ten
 * problems into POUR), a decision table (WCAG levels, R1 and R6 blanked) and an order (six problems' fixing order);
 * IXD09 an order (收件資料's ten elements in focus order) and a classify (ten walkthrough notes into five kinds); IXD10 a
 * table (D/W, three blanks) and a classify (eight gestures into three kinds). Their pages at 320, 375 and 390 px join
 * IXD04's and IXD05's test in e2e/curriculum.spec.ts.
 *
 * IXD-3 (2026-12-08): + IXD11–IXD13, picked up by the loop below. IXD11, web-code first, a classify (eight motions into
 * three purposes), a choice (the cover flying into the cart under reduced motion, from its decision table) and a decision
 * table (its reduced-motion table, twelve blanked selects); IXD12, case-analysis first with two fixed prototype pages and
 * no web exercise (as IXD03), so its boards are in the page's one exercise section: a classify (eight round-one findings
 * into four kinds), an order (hypothesis two's iteration record, eight entries), two tables (task two's success rate and
 * time; the two bar charts' gap and how large it looks) and a classify (seven claims of a report into two kinds); IXD13,
 * case-analysis first with a W18c exercise (as IXD08), a classify (nine button texts into three kinds), a matrix (the
 * draft's eight places × seven candidate words, a select per cell), a choice (a message for a successful redemption) and
 * a decision table (the tone, sixteen blanked selects). Their pages at 320, 375 and 390 px join the IXD test in
 * e2e/curriculum.spec.ts.
 *
 * IXD-4 (2026-12-08): + IXD14, the island's capstone (web-code first, its challenge stages after its case exercises), picked
 * up by the loop below: a matrix (the reservation's five parts × four states, a ✓ per state a part has, a select per cell,
 * as UI15's) and a classify (round one's nine findings into 這一輪就修, 列入下一輪 and 記下來，下一輪再看, from its decision
 * table). The island is complete (14 of 14), so its card on the design region's overview says 已開放. Its page at 320,
 * 375 and 390 px joins the IXD test in e2e/curriculum.spec.ts.
 *
 * DSY-1 (2026-12-09): 設計系統島 opens with DSY01–DSY03, picked up by the loop below (both capabilities each lesson's own,
 * as IXD's). DSY01 is case-analysis first with two fixed pages and no web exercise (as IXD03): two classifies (13 team
 * artefacts into three kinds; a year's 11 events into benefits and costs), two choices from its decision table and the
 * table itself (R3 and R5 blanked). DSY02 and DSY03 are web-code first with two classifies each beside their panels
 * (DSY02: token names, hard-coded declarations; DSY03: tokens into tiers, new requests into tiers). Their panel pages at
 * 375 px are in e2e/webcode-lessons.spec.ts.
 *
 * UX-1 (2026-12-11): UX 研究島 opens with UX01–UX04, picked up by the loop below: case-analysis alone, UX02 with a BPMN
 * exercise beside it (e2e/model-diagram.spec.ts). Their boards at 320, 375 and 390 px are in e2e/curriculum.spec.ts.
 * UX-2 (2026-12-11): + UX05–UX09, case-analysis alone; UX05 and UX09 with CA7 tables and CA8 charts.
 * UX-3 (2026-12-14): + UX10–UX12; UX11 with CA7 tables and a CA8 chart, UX10 (site maps) and UX12 (BPMN) with diagram
 * exercises beside their boards (e2e/model-diagram.spec.ts).
 * UX-4 (2026-12-14): + UX13 (with wireframe pages and a panel, e2e/webcode-lessons.spec.ts), UX14 and UX15 (the capstone).
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    // UI-1: a paired lesson's pages run in sandboxed frames (about:srcdoc); what such a page logs is the page's, not the
    // site's (as in e2e/webcode-lessons.spec.ts and e2e/curriculum.spec.ts). SA and MIS lessons have no frames. Outside
    // Chromium, the engine's own messages listed in e2e/browser-input.ts are recorded on the test, not counted.
    trackNavigation(page);
    page.on('console', message => { if (isSiteConsoleError(page, message)) errors.push(message.text()); });
    page.on('pageerror', error => { if (isSitePageError(page, error)) errors.push(error.message); });
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const caseLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.cases);
/** MIS-1: the islands with published case-analysis lessons, in the curriculum's order, and each island's own lessons. */
const caseIslands = [...new Set(caseLessons.map(l => l.islandId))];
const caseLessonsOf = (islandId: string) => caseLessons.filter(l => l.islandId === islandId);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/**
 * UX-3: cells of the case tables (in their own scrolling frames) squeezed narrower than their text needs: the whole text up
 * to four characters, half of it (four to eight characters a line) when it is longer. A table that shrinks like that fits,
 * so nothing overflows.
 * The tables of the lesson text (named 「表格：…」 where they scroll) keep three characters a line: text-tables.spec.ts.
 * A folded reference answer is unfolded first, as a learner reads it: after a resize Chromium's first reading inside a
 * closed <details> is 0.
 */
const squeezedCells = (page: Page) => page.evaluate(() => (document.querySelectorAll('main details').forEach(d => d.setAttribute('open', '')), [...document.querySelectorAll<HTMLElement>('main [role="region"]:not([aria-label^="表格："]) > table :is(th, td)')].flatMap(cell => {
  const text = cell.textContent!.trim(), style = getComputedStyle(cell), size = parseFloat(style.fontSize);
  if (!/[\u3400-\u9fff]|\s/.test(text) || cell.querySelector('input, select')) return [];
  const long = [...text].reduce((n, c) => n + (c.charCodeAt(0) < 0x300 ? 0.5 : 1), 0), needs = long <= 4 ? long : Math.min(8, Math.max(4, long / 2)), has = (cell.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / size;
  return needs > 1 && has < needs - 0.1 ? [`${cell.closest('[role="region"]')!.getAttribute('aria-label')}「${text.slice(0, 12)}」: ${has.toFixed(1)}`] : [];
})));
// A control names its card as the board does (check.ts cardName: the text without its `code` marks, shortened to 24
// characters); the card itself is drawn with the marks as code (Rich), so its visible text has no backticks.

/**
 * Picks a select's option by typing its name into the focused select (type-ahead), without opening its menu: key events
 * for every character (e2e/browser-input.ts; Chromium, the DevTools protocol). An engine with no key events for the
 * name's characters sets it with selectOption and the test records `keyboard-not-covered`.
 */
async function choose(page: Page, select: Locator, label: string, value: string) {
  await pickByTyping(page, select, label, value);
  await expect(select, label).toHaveValue(value);
}
async function press(control: Locator, key: string) {
  await focusReady(control);
  await control.page().keyboard.press(key);
}

/** Enters the exercise's reference answer through the board, by keyboard. */
async function enterReference(page: Page, box: Locator, e: CaseExercise, s: CaseScenario) {
  switch (e.kind) {
    case 'classify':
      for (const item of e.items) {
        const category = e.answer[item];
        await choose(page, box.getByRole('combobox', { name: `「${cardName(s, item)}」的類別`, exact: true }), e.categories.find(c => c.id === category)!.label, category);
      }
      return;
    case 'order': {
      // Bring each item of the reference order up to its place with its 上移 button (focus stays on the moved item).
      const order = [...e.items], target = referenceOrder(e)!;
      for (const [i, item] of target.entries()) {
        const at = order.indexOf(item);
        if (at === i) continue;
        const up = box.getByRole('button', { name: `上移「${cardName(s, item)}」`, exact: true });
        await up.focus();
        for (let n = 0; n < at - i; n++) await page.keyboard.press('Enter');
        order.splice(at, 1);
        order.splice(i, 0, item);
      }
      const shown = box.getByRole('list', { name: '目前的順序' }).getByRole('listitem');
      for (const [i, item] of target.entries()) await expect(shown.nth(i), item).toContainText(cardText(s, item).replace(/`/g, ''));
      return;
    }
    case 'matrix':
      for (const [key, value] of Object.entries(e.reference)) {
        const [row, column] = key.split('|');
        const name = `${e.rows.find(r => r.id === row)!.label} × ${e.columns.find(c => c.id === column)!.label}`;
        await choose(page, box.getByRole('combobox', { name, exact: true }), e.values.find(v => v.id === value)!.label, value);
      }
      return;
    case 'decision-table': {
      const reference = referenceCaseAnswer(e, s);
      for (const b of decisionBlanks(e, decisionTableById(s, e.table))) {
        const value = reference[b.key];
        const name = `規則 ${b.rule} 的${b.condition ? `條件：${b.condition.label}` : `動作：${b.action!.label}`}`;
        const label = b.condition ? (value === '-' ? '－（不論是什麼）' : value) : value === 'yes' ? '✓ 執行' : '不執行';
        await choose(page, box.getByRole('combobox', { name, exact: true }), label, value);
      }
      return;
    }
    case 'portfolio': {
      // CA11: a select per item, named by its card; typing 投資 picks it (every item starts as 不投資). The totals follow.
      const reference = referenceCaseAnswer(e, s);
      for (const item of e.items.filter(i => reference[i] === 'yes'))
        await choose(page, box.getByRole('combobox', { name: `「${cardName(s, item)}」是否投資`, exact: true }), '投資', 'yes');
      await expect(box.getByRole('table', { name: /你目前選的組合/ })).not.toContainText('超過預算');
      return;
    }
    case 'rules':
      // A native checkbox per rule, named by the rule's label: Space checks the focused one.
      for (const id of e.reference) {
        const rule = box.getByRole('checkbox', { name: qualityRuleById(s, id).label, exact: true });
        await press(rule, 'Space');
        await expect(rule, id).toBeChecked();
      }
      return;
    case 'choice': {
      const radio = box.getByRole('radio').nth(correctOption(e, s));
      await press(radio, 'Space');
      await expect(radio).toBeChecked();
      return;
    }
    default: {
      // number, field and table: one field per blank, in order; the value as the reference answer shows it.
      const fields = box.getByRole('textbox');
      const blanks = blanksOf(e);
      await expect(fields).toHaveCount(blanks.length);
      for (const [i, b] of blanks.entries()) {
        await fields.nth(i).focus();
        await page.keyboard.type(formatCaseValue(caseQueryValue(b.query, s)));
      }
    }
  }
}

// MIS-5: the items of a classify exercise are shown in an order that tells nothing about their categories
// (src/lib/case/display-order.ts; tests/case-display-order.test.tsx checks every lesson). Here, in the real page, for one
// lesson of each kind of pattern the lessons have: the server's HTML, the hydrated page and a reload have the same
// order, the card list above follows it, the Tab key goes through the board in the order that is seen, and 檢查 and 重設 move nothing
// (consoleGuard above fails on a hydration mismatch).
test('分類題的顯示順序：伺服器、載入後與重新整理後相同，卡片清單一致，Tab 鍵跟著畫面的順序', async ({ page }) => {
  for (const [lessonId, exerciseId] of [['MIS14', 'mis14-x-govern'], ['MIS18', 'mis18-x-levels'], ['MIS02', 'mis02-x-users']] as const) {
    const lesson = lessons.find(l => l.lessonId === lessonId)!, cases = curriculum.contents[lessonId]!.cases!, e = cases.exercises.find(x => x.id === exerciseId)!;
    const shown = displayedExercise(cases, e), s = cases.scenarios.find(x => x.id === e.scenario)!;
    if (shown.kind !== 'classify' || e.kind !== 'classify') throw new Error(`${exerciseId} is not a classify exercise`);
    expect(shown.items, `${exerciseId}: the lesson's own order tells, so another is shown`).not.toEqual(e.items);
    const names = shown.items.map(i => `「${cardName(s, i)}」的類別`);
    const path = `/curriculum/${lesson.slug}`, box = page.locator('main').getByRole('article', { name: e.title, exact: true });
    const order = () => box.locator('select').evaluateAll(list => list.map(x => x.getAttribute('aria-label')));
    const html = await (await page.request.get(path)).text();
    // The server streams a board apart from its article (a Suspense boundary), so its controls are found by name.
    expect(await page.evaluate(([text, wanted]) => [...new DOMParser().parseFromString(text as string, 'text/html').querySelectorAll('select')]
      .map(x => x.getAttribute('aria-label')!).filter(x => wanted.includes(x)), [html, names] as const), `${exerciseId}: the server's HTML`).toEqual(names);
    await page.goto(path);
    await expect(box.getByRole('button', { name: '檢查' })).toBeEnabled();
    expect(await order(), `${exerciseId}: hydrated`).toEqual(names);
    await page.reload();
    await expect(box.getByRole('button', { name: '檢查' })).toBeEnabled();
    expect(await order(), `${exerciseId}: reloaded`).toEqual(names);
    // The card list above the board, as it is written there.
    const cards = displayedCards(cases, s).map(c => c.text.replace(/`/g, ''));
    await expect(page.locator('main').getByRole('list', { name: `${s.title}的項目`, exact: true }).getByRole('listitem')).toHaveText(cards);
    // Seen in that order (row by row, left to right: the board has two columns on a wide screen), and reached in it by Tab.
    const places = await box.getByRole('list', { name: '要分類的項目', exact: true }).getByRole('listitem').evaluateAll(list => list.map(x => { const r = x.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }));
    places.slice(1).forEach((at, i) => expect(at.top >= places[i].bottom || (at.left >= places[i].right && at.top < places[i].bottom), `${exerciseId}: item ${i + 2} comes after item ${i + 1}`).toBe(true));
    await box.locator('select').first().focus();
    for (const name of names) {
      await expect(page.getByRole('combobox', { name, exact: true })).toBeFocused();
      await page.keyboard.press('Tab');
    }
    // Choosing, checking and 重設 move nothing; 重設 clears the choices.
    const first = box.locator('select').first(), wrong = e.categories.find(c => c.id !== e.answer[shown.items[0]])!;
    await first.selectOption(wrong.id);
    await box.getByRole('button', { name: '檢查' }).click();
    await expect(box.getByRole('list', { name: '檢查結果' })).toBeVisible();
    expect(await order(), `${exerciseId}: checked`).toEqual(names);
    await box.getByRole('button', { name: '重設' }).click();
    await expect(first).toHaveValue('');
    expect(await order(), `${exerciseId}: reset`).toEqual(names);
  }
});

for (const lesson of caseLessons) {
  test(`${lesson.lessonId} ${lesson.title}：每個練習的起始狀態未通過，只用鍵盤填入參考解答後全部通過；375 px 不水平捲動`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    const cases = curriculum.contents[lesson.lessonId]!.cases!;
    // Every scenario is shown on the page (drawn on the server, marked as illustrative).
    for (const s of cases.scenarios) await expect(page.locator('h3', { hasText: s.title }).first(), s.id).toBeVisible();
    await expect(page.getByText(/示意資料/).first()).toBeVisible();
    // UI-1: a lesson with web exercises as well has two sections of exercises, in this order, each with its own.
    const web = curriculum.contents[lesson.lessonId]!.webCode?.exercises ?? [];
    const section = web.length ? page.locator('#case-exercises') : page.locator('main');
    if (web.length) {
      await expect(page.locator('#case-exercises').getByRole('heading', { level: 2 })).toHaveText('個案分析練習');
      const headings = await page.locator('main h2').allTextContents();
      const designAt = headings.indexOf(curriculum.contents[lesson.lessonId]!.webCode!.modes ? '設計練習' : '網頁練習');
      expect(designAt, `${lesson.lessonId} h2: ${headings.join(' / ')}`).toBeGreaterThanOrEqual(0);
      expect(headings.indexOf('個案分析練習'), `${lesson.lessonId} h2: ${headings.join(' / ')}`).toBe(designAt + 1);
      expect(await page.evaluate(() => !!(document.querySelector('#exercises')!.compareDocumentPosition(document.querySelector('#case-exercises')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
      await expect(page.locator('#exercises [data-web-exercise]')).toHaveCount(web.length);
      await expect(page.locator('#case-exercises [data-web-exercise]')).toHaveCount(0);
      for (const e of cases.exercises) await expect(page.locator('#exercises').getByRole('article', { name: e.title, exact: true }), e.id).toHaveCount(0);
    }
    for (const e of cases.exercises) {
      const box = section.getByRole('article', { name: e.title, exact: true });
      const status = box.getByRole('status');
      const check = box.getByRole('button', { name: '檢查', exact: true }); // exact: a step's own text can say 檢查 (MIS06), and its 上移／下移 buttons carry that text
      await expect(check, e.id).toBeVisible();
      // The board is server-rendered: 「檢查」 is disabled until it hydrates (a press before that did nothing: UI-1's Production run).
      await expect(check, `${e.id} hydrated`).toBeEnabled();
      await press(check, 'Enter');
      await expect(status, `${e.id} start`).toHaveText(/^還有 \d+ 個地方不符合規則，第一個是「.+」。$/);
      await enterReference(page, box, e, resolveScenario(scenarioOf(cases.scenarios, e)));
      await press(check, 'Enter');
      await expect(status, `${e.id} reference`).toHaveText('全部通過：每一條規則都符合。');
      await expect(check).toBeFocused();
      await expect(box.getByRole('list', { name: '檢查結果' })).toHaveCount(0);
    }
    await page.setViewportSize({ width: 375, height: 812 });
    // IXD-4 (2026-12-08): measure only once the page is laid out at 375 px. On Production a desktop run once read a text
    // field's 12 px (the wide-screen size) right after the resize, before the narrow-screen rule in case-board.module.css
    // applied; a rerun passed 6/6. The 16 px floor is unchanged.
    await page.waitForFunction(() => window.innerWidth === 375 && window.matchMedia('(max-width: 760px)').matches);
    // 2026-12-09: matchMedia answers for the new width at once, but Chromium applies the stylesheets' media rules at the
    // next rendering update. Desktop runs with tracing off failed 4 and 9 lessons: getComputedStyle read 12–13 px while
    // matchMedia matched and innerWidth was 375, and every control read 16 px two animation frames later. Wait for that
    // update; each control is still read once and the 16 px floor is unchanged.
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    expect(await noOverflow(page), '375 px 沒有水平溢出').toBeLessThanOrEqual(0);
    expect(await squeezedCells(page), '375 px 的表格：短的內容一行放得下，長句一行至少八個字，放不下的在自己的框裡捲動').toEqual([]);
    // SA-2a: no control of the board is under 16 px on a phone. iOS zooms only for a control you type or pick text in, so
    // radio buttons and (MIS-3, CA9's rule bank) checkboxes are left out: they carry no text. The floor itself is unchanged.
    for (const e of cases.exercises) {
      const sizes = await page.getByRole('article', { name: e.title, exact: true }).locator('select, input:not([type="radio"]):not([type="checkbox"])')
        .evaluateAll(all => all.map(c => parseFloat(getComputedStyle(c).fontSize)));
      for (const size of sizes) expect(size, `${e.id}：375 px 時控制項的字級（iOS 在 16 px 以下會放大頁面）`).toBeGreaterThanOrEqual(16);
    }
  });
}

// UI-3: CA4's contrast questions on their first lesson, by keyboard.
test('UI10：顏色欄的每一格有裝飾用的色塊、顏色與十六進位相同；對比率接受兩種捨入與「:1」，多一位與常見錯誤都是「不對」；說明與參考解答寫出兩種捨入', async ({ page }) => {
  const lesson = lessons.find(l => l.lessonId === 'UI10')!, cases = curriculum.contents.UI10!.cases!;
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
  // Every colour cell of every scenario's tables (its `colors` columns), drawn once, each after a swatch of its colour
  // that assistive technology skips.
  const cells = cases.scenarios.flatMap(s => (s.tables ?? []).flatMap(t => t.rows.flatMap(r => (t.colors ?? []).map(c => r[t.head.indexOf(c)]))));
  expect(cells.length, 'colour cells').toBeGreaterThan(0);
  const swatches = page.locator('main [data-swatch]');
  await expect(swatches).toHaveCount(cells.length);
  const drawn = await swatches.evaluateAll(all => all.map(s => [s.getAttribute('aria-hidden'), s.parentElement!.textContent!.trim(), getComputedStyle(s).backgroundColor]));
  const rgb = (hex: string) => `rgb(${parseHex(hex)!.join(', ')})`;
  expect(drawn.map(([hidden]) => hidden)).toEqual(cells.map(() => 'true'));
  expect(drawn.map(([, text, bg]) => `${text} ${bg}`).sort()).toEqual(cells.map(c => `${c} ${rgb(c)}`).sort());
  // The notice above the exercises says what a contrast answer accepts, once.
  await expect(page.getByText('是否達到 AA、AAA 一律以未捨入的精確對比率判斷')).toHaveCount(1);
  // The ratio question whose two roundings differ.
  const e = cases.exercises.find(x => x.kind === 'number' && x.blank.query.query === 'contrast' && x.blank.query.measure === 'ratio') as CaseExercise & { kind: 'number' };
  const q = e.blank.query, s = resolveScenario(scenarioOf(cases.scenarios, e)), v = caseQueryValue(q, s);
  if (q.query !== 'contrast' || v.type !== 'number' || !v.roundings) throw new Error(`${e.id}: not a contrast ratio`);
  const down = formatCaseValue({ ...v, value: v.roundings.down }), halfUp = formatCaseValue({ ...v, value: v.roundings.halfUp });
  expect(down, e.id).not.toBe(halfUp);
  const t = s.tables!.find(x => x.id === q.table)!, [row] = rowsWhere(t, q.where);
  const exact = contrastRatio(parseHex(row[t.head.indexOf(q.text)])!, parseHex(row[t.head.indexOf(q.background)])!);
  const longer = (Math.floor(exact * 1000) / 1000).toFixed(3);
  expect([Number(down), Number(halfUp)], e.id).not.toContain(Number(longer));
  const box = page.locator('#case-exercises').getByRole('article', { name: e.title, exact: true });
  const field = box.getByRole('textbox'), check = box.getByRole('button', { name: '檢查' }), status = box.getByRole('status'), results = box.getByRole('list', { name: '檢查結果' });
  await expect(field).toHaveCount(1);
  await expect(check).toBeEnabled();
  const answer = async (text: string) => {
    await field.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await page.keyboard.type(text);
    await press(check, 'Enter');
  };
  for (const ok of [down, halfUp, `${down}:1`, `${halfUp}：1`]) {
    await answer(ok);
    await expect(status, ok).toHaveText('全部通過：每一條規則都符合。');
  }
  // A digit more, and each of the lesson's common mistakes (4.50 among them): a wrong value, not a format error.
  for (const wrong of [longer, ...e.mistakes.map(m => m.answer[e.blank.id])]) {
    await answer(wrong);
    await expect(status, wrong).toHaveText(/^還有 1 個地方不符合規則，第一個是「.+」。$/);
    await expect(results, wrong).toContainText(`「${e.blank.label}」不對`);
    await expect(results, wrong).not.toContainText('要填一個數字');
  }
  // Any other unit is a format error (the ratio takes 「:1」 only).
  await answer(`${down} 倍`);
  await expect(results).toContainText(`「${e.blank.label}」要填一個數字`);
  // The reference answer writes both roundings.
  await press(box.locator('summary', { hasText: '參考解答' }), 'Enter');
  await expect(box.locator('details', { has: page.locator('summary', { hasText: '參考解答' }) })).toContainText(`${down}（無條件捨去）或 ${halfUp}（四捨五入）`);
});

test('SA03：從頁面複製的負數（Unicode 減號 −）照樣是數字；SA04：練習的卡片寫出說話的人', async ({ page }) => {
  // SA-1 engine fixes. The cash-flow tables print a negative amount with U+2212; typed back into a value question, it reads.
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'SA03')!.slug}`);
  const table = page.getByRole('article', { name: '方案甲的回收期、ROI 與 NPV', exact: true });
  await expect(table.getByRole('button', { name: '檢查' })).toBeVisible();
  const first = table.getByRole('textbox').first();
  // The board's controls stay disabled until its code has loaded (MIS-3a); the 檢查 button is drawn before that, so
  // typing as soon as it is visible lands nowhere. Wait for the field, as a learner has to.
  await expect(first).toBeEnabled();
  await first.focus();
  await page.keyboard.type('−76190 元');
  await press(table.getByRole('button', { name: '檢查' }), 'Enter');
  // A wrong value (the sign is wrong), not a format error: the minus sign was read as one.
  const results = table.getByRole('list', { name: '檢查結果' });
  await expect(results).toContainText('「第 1 年淨現金流量的折現值（元，整數）」不對');
  await expect(results).not.toContainText('要填一個數字');
  // The transcript's speaker follows each card in the exercise, as it does in the scenario.
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'SA04')!.slug}`);
  const sentences = page.getByRole('article', { name: '需求候選、待確認還是不是需求', exact: true });
  await expect(sentences.getByRole('button', { name: '檢查' })).toBeVisible();
  const s = curriculum.contents.SA04!.cases!.scenarios.find(x => x.id === 'sa04-transcript')!;
  const exercise = curriculum.contents.SA04!.cases!.exercises.find(x => x.id === 'sa04-x-sentences')! as CaseExercise & { kind: 'classify' };
  for (const item of exercise.items) {
    const card = s.cards!.find(c => c.id === item)!;
    await expect(sentences.getByRole('group', { name: `${card.text}（${card.source}）`, exact: true }), item).toBeVisible();
  }
});

test('系統分析與設計島、管理資訊系統島、UI 設計島與互動設計島開放：課綱目錄各列出全部的課、已發布的課可點；群島總覽標示部分開放（全部發布的島標示已開放）並連到課綱；首頁與課綱不載入練習的程式', async ({ page }) => {
  // SA-1 opened SA (SA01–SA05); MIS-1 opened MIS (MIS01–MIS03), on the same capability. Each island is checked with its
  // own published lessons (SA-1 compared SA's links with every case-analysis lesson, all of them SA's then).
  // UI-1: UI 設計島 (the design region's) pairs UI01–UI03 with case-analysis; UI04 has no case exercise. UI-2a: nor UI05, UI06.
  // UI-2b: nor UI07–UI09 (UI08's † part is not written). UI-3: + UI10, case-analysis first (its † is a web-code page),
  // and UI11, web-code first with † case exercises like UI01–UI03. UI-4: + UI14, like UI11 (UI12 and UI13 have none).
  // UI-5: + UI15, web-code and visualization (its challenge stages) first, with a † classify and a † matrix.
  // IXD-1a: + 互動設計島: IXD01 and IXD02 web-code first with case exercises, IXD03 case-analysis first. IXD-1b: + IXD04
  // and IXD05, web-code first with case exercises. IXD-2: + IXD06, IXD07, IXD09 and IXD10 (web-code first) and IXD08
  // (case-analysis first). IXD-3: + IXD11 (web-code first), IXD12 and IXD13 (case-analysis first). IXD-4: + IXD14 (web-code
  // first, its challenge stages last), the island's last. DSY-1: + 設計系統島: DSY01 case-analysis first, DSY02 and DSY03
  // web-code first with case exercises.
  // CLD-1: + cloud-infrastructure (CLD01, CLD02, case-analysis first; their boards are in the per-lesson test above).
  // UX-1: + UX 研究島 (UX01–UX04, UX-2: + UX05–UX09, case-analysis alone; UX02 also BPMN, e2e/model-diagram.spec.ts), between UI and IXD.
  // GEN-8: + 生成式 AI 島 (GEN19, case-analysis alone).
  expect(caseLessonsOf('generative-ai').map(l => [l.lessonId, l.capabilities, l.activity, curriculum.contents[l.lessonId]!.cases!.exercises.map(e => e.kind)])).toEqual([['GEN19', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'matrix', 'order']]]);
  expect(caseIslands).toEqual(['systems-analysis', 'information-systems', 'generative-ai', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure']);
  expect(caseLessonsOf('ui-design').map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15']);
  expect(caseLessonsOf('ui-design').map(l => [l.lessonId, l.capabilities, l.activity])).toEqual([
    ['UI01', ['web-code', 'case-analysis'], 'dom-explorer'], ['UI02', ['web-code', 'case-analysis'], 'visual-hierarchy'], ['UI03', ['web-code', 'case-analysis'], 'visual-hierarchy'],
    ['UI10', ['case-analysis', 'web-code'], 'case-analysis'], ['UI11', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['UI14', ['web-code', 'case-analysis'], 'dom-explorer'], ['UI15', ['web-code', 'visualization', 'case-analysis'], 'challenge-stages']]);
  // UI15's two † exercises, which the loop above enters by keyboard: 13 findings into three categories, 12 changes × 7 principles.
  const ui15 = curriculum.contents.UI15!.cases!.exercises;
  expect(ui15.map(e => [e.id, e.kind, e.kind === 'classify' ? [e.items.length, e.categories.length] : e.kind === 'matrix' ? [e.rows.length, e.columns.length] : []]))
    .toEqual([['ui15-x-kinds', 'classify', [13, 3]], ['ui15-x-principles', 'matrix', [12, 7]]]);
  // SA's and MIS's lessons are case-analysis first; among the UI lessons only UI10 is.
  expect(caseLessons.filter(l => l.capabilities[0] === 'case-analysis' && l.islandId === 'ui-design').map(l => l.lessonId)).toEqual(['UI10']);
  // UX-1: UX01–UX04, UX-2: + UX05–UX09, UX-3: + UX10–UX12, UX-4: + UX13–UX15, case-analysis first; only UX13 has web-code pages; the loop above enters every exercise by keyboard.
  expect(caseLessonsOf('ux-research').map(l => [l.lessonId, l.capabilities, l.activity, curriculum.contents[l.lessonId]!.cases!.exercises.map(e => e.kind)])).toEqual([
    ['UX01', ['case-analysis'], 'case-analysis', ['classify', 'decision-table', 'classify', 'classify', 'matrix']],
    ['UX02', ['case-analysis', 'model-diagram'], 'case-analysis', ['classify', 'order', 'table', 'decision-table']],
    ['UX03', ['case-analysis'], 'case-analysis', ['classify', 'decision-table', 'choice', 'order', 'classify']],
    ['UX04', ['case-analysis'], 'case-analysis', ['classify', 'order', 'decision-table', 'classify', 'classify']],
    ['UX05', ['case-analysis'], 'case-analysis', ['classify', 'decision-table', 'table', 'table', 'classify']],
    ['UX06', ['case-analysis'], 'case-analysis', ['order', 'decision-table', 'classify', 'classify', 'classify']],
    ['UX07', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'table', 'decision-table', 'classify']],
    ['UX08', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'decision-table', 'matrix', 'classify']],
    ['UX09', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'table', 'classify', 'decision-table']],
    ['UX10', ['case-analysis', 'model-diagram'], 'case-analysis', ['classify', 'classify', 'decision-table']],
    ['UX11', ['case-analysis'], 'case-analysis', ['classify', 'decision-table', 'table', 'table', 'classify']],
    ['UX12', ['case-analysis', 'model-diagram'], 'case-analysis', ['classify', 'decision-table', 'classify']],
    ['UX13', ['case-analysis', 'web-code'], 'case-analysis', ['order', 'classify', 'matrix', 'classify']],
    ['UX14', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'decision-table', 'table', 'order']],
    ['UX15', ['case-analysis', 'model-diagram', 'visualization'], 'challenge-stages', ['classify', 'classify', 'table', 'classify', 'matrix']]]);
  // IXD-1a: IXD01–IXD03, all with case exercises; among them only IXD03 is case-analysis first. IXD-1b: + IXD04–IXD05.
  // IXD-2: + IXD06–IXD10, all with case exercises; IXD08 is case-analysis first too. IXD-3: + IXD11–IXD13, all with case
  // exercises; IXD12 and IXD13 are case-analysis first too. IXD-4: + IXD14, web-code first, with case exercises and its
  // challenge stages (the visualization last, so its activity is its stages', as UI15's).
  expect(caseLessonsOf('interaction-design').map(l => [l.lessonId, l.capabilities, l.activity])).toEqual([
    ['IXD01', ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD02', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['IXD03', ['case-analysis', 'web-code'], 'case-analysis'],
    ['IXD04', ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD05', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['IXD06', ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD07', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['IXD08', ['case-analysis', 'web-code'], 'case-analysis'], ['IXD09', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['IXD10', ['web-code', 'case-analysis'], 'dom-explorer'],
    ['IXD11', ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD12', ['case-analysis', 'web-code'], 'case-analysis'],
    ['IXD13', ['case-analysis', 'web-code'], 'case-analysis'], ['IXD14', ['web-code', 'case-analysis', 'visualization'], 'challenge-stages']]);
  expect(caseLessonsOf('interaction-design').map(l => [l.lessonId, curriculum.contents[l.lessonId]!.cases!.exercises.map(e => e.kind)])).toEqual([
    ['IXD01', ['classify', 'classify']], ['IXD02', ['classify', 'matrix']], ['IXD03', ['choice', 'decision-table', 'order', 'matrix', 'classify']],
    ['IXD04', ['choice', 'classify']], ['IXD05', ['classify', 'choice']],
    ['IXD06', ['choice', 'classify']], ['IXD07', ['classify', 'choice']], ['IXD08', ['classify', 'decision-table', 'order']],
    ['IXD09', ['order', 'classify']], ['IXD10', ['table', 'classify']],
    ['IXD11', ['classify', 'choice', 'decision-table']], ['IXD12', ['classify', 'order', 'table', 'table', 'classify']],
    ['IXD13', ['classify', 'matrix', 'choice', 'decision-table']], ['IXD14', ['matrix', 'classify']]]);
  // DSY-1: DSY01–DSY03, all with case exercises; only DSY01 is case-analysis first. DSY-2: + DSY04 and DSY05 (web-code
  // first, a classify and a matrix beside their panels; DSY05 also a choice on the count) and DSY06 (case-analysis first).
  // DSY-3: + DSY07 and DSY10 (web-code first), DSY08 (case-analysis first) and DSY09 (case-analysis alone).
  // DSY-4: + DSY11 (model-diagram first, e2e/model-diagram.spec.ts) and DSY12 (web-code first, its challenge stages last).
  expect(caseLessonsOf('design-systems').map(l => [l.lessonId, l.capabilities, l.activity, curriculum.contents[l.lessonId]!.cases!.exercises.map(e => e.kind)])).toEqual([
    ['DSY01', ['case-analysis', 'web-code'], 'case-analysis', ['classify', 'classify', 'choice', 'choice', 'decision-table']],
    ['DSY02', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'classify']],
    ['DSY03', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'classify']],
    ['DSY04', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'matrix']],
    ['DSY05', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'classify', 'choice', 'matrix']],
    ['DSY06', ['case-analysis', 'web-code'], 'case-analysis', ['classify', 'matrix', 'choice', 'decision-table']],
    ['DSY07', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'classify', 'matrix']],
    ['DSY08', ['case-analysis', 'web-code'], 'case-analysis', ['classify', 'classify', 'classify', 'order', 'choice']],
    ['DSY09', ['case-analysis'], 'case-analysis', ['classify', 'choice', 'choice', 'classify', 'order', 'decision-table']],
    ['DSY10', ['web-code', 'case-analysis'], 'dom-explorer', ['classify', 'classify', 'order']],
    ['DSY11', ['model-diagram', 'case-analysis'], 'process-model', ['classify', 'classify', 'table', 'classify']],
    ['DSY12', ['web-code', 'case-analysis', 'visualization'], 'challenge-stages', ['matrix', 'decision-table', 'classify']]]);
  // IXD-1b: the two classifies' sizes (items × categories) and the two choices' options, which the loop above enters by keyboard.
  expect(['IXD04', 'IXD05'].flatMap(id => curriculum.contents[id as 'IXD04']!.cases!.exercises.map(e => [e.id, e.kind,
    e.kind === 'classify' ? [e.items.length, e.categories.length] : e.kind === 'choice' ? [e.options.length] : []]))).toEqual([
    ['ixd04-x-safeguard', 'choice', [5]], ['ixd04-x-messages', 'classify', [8, 4]], ['ixd05-x-fields', 'classify', [11, 3]], ['ixd05-x-timing', 'choice', [3]]]);
  // IXD-2: the same for IXD06–IXD10, with each order's items, each decision table's blanked selects (rules × conditions
  // and actions) and each table's text fields, which the loop above enters by keyboard.
  const sizeOf = (lessonId: string, e: CaseExercise) => {
    if (e.kind === 'classify') return [e.items.length, e.categories.length];
    if (e.kind === 'choice' || e.kind === 'order') return [e.kind === 'choice' ? e.options.length : e.items.length];
    const cases = curriculum.contents[lessonId as 'IXD06']!.cases!;
    if (e.kind === 'decision-table') return [decisionBlanks(e, decisionTableById(resolveScenario(scenarioOf(cases.scenarios, e)), e.table)).length];
    // IXD-3: a matrix's rows × columns (a select per cell).
    if (e.kind === 'matrix') return [e.rows.length, e.columns.length];
    return e.kind === 'table' ? [blanksOf(e).length] : [];
  };
  expect(['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10'].flatMap(id => curriculum.contents[id as 'IXD06']!.cases!.exercises.map(e => [e.id, e.kind, sizeOf(id, e)]))).toEqual([
    ['ixd06-x-search-wait', 'choice', [4]], ['ixd06-x-empties', 'classify', [8, 4]],
    ['ixd07-x-cues', 'classify', [10, 3]], ['ixd07-x-pattern', 'choice', [4]],
    ['ixd08-x-pour', 'classify', [10, 4]], ['ixd08-x-levels', 'decision-table', [8]], ['ixd08-x-priority', 'order', [6]],
    ['ixd09-x-order', 'order', [10]], ['ixd09-x-log', 'classify', [10, 5]],
    ['ixd10-x-difficulty', 'table', [3]], ['ixd10-x-gestures', 'classify', [8, 3]]]);
  // IXD-3: the same for IXD11–IXD13, with IXD13's matrix (the draft's places × candidate words).
  expect(['IXD11', 'IXD12', 'IXD13'].flatMap(id => curriculum.contents[id as 'IXD11']!.cases!.exercises.map(e => [e.id, e.kind, sizeOf(id, e)]))).toEqual([
    ['ixd11-x-purpose', 'classify', [8, 3]], ['ixd11-x-fly', 'choice', [4]], ['ixd11-x-policy', 'decision-table', [12]],
    ['ixd12-x-findings', 'classify', [8, 4]], ['ixd12-x-record', 'order', [8]], ['ixd12-x-metrics', 'table', [4]], ['ixd12-x-charts', 'table', [3]],
    ['ixd12-x-claims', 'classify', [7, 2]],
    ['ixd13-x-buttons', 'classify', [9, 3]], ['ixd13-x-terms', 'matrix', [8, 7]], ['ixd13-x-points', 'choice', [4]], ['ixd13-x-tone', 'decision-table', [16]]]);
  // IXD-4: the same for IXD14, the capstone: its matrix (five parts × four states) and its classify (nine findings into three).
  expect(curriculum.contents.IXD14!.cases!.exercises.map(e => [e.id, e.kind, sizeOf('IXD14', e)])).toEqual([
    ['ixd14-x-spec', 'matrix', [5, 4]], ['ixd14-x-triage', 'classify', [9, 3]]]);
  // CLD-1: 雲端基礎設施島 (the systems region's), CLD01–CLD02, case-analysis only (CA1, CA2, CA7; their boards are entered by keyboard above).
  // CLD-2: + CLD05 (CA1, CA2, CA9). CLD-3a: + CLD06 (CA1, CA2, CA7, CA8). CLD-3b: + CLD08 (CA1, CA2). CLD-5: + CLD12 (CA1, CA2, CA9), CLD13 (CA1, CA7–CA9).
  expect(caseLessonsOf('cloud-infrastructure').map(l => [l.lessonId, l.capabilities, l.activity, curriculum.contents[l.lessonId]!.cases!.exercises.map(e => e.kind)])).toEqual([
    ['CLD01', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'matrix', 'classify', 'table']],
    ['CLD02', ['case-analysis'], 'case-analysis', ['table', 'table', 'choice', 'decision-table', 'matrix']],
    ['CLD05', ['case-analysis'], 'case-analysis', ['choice', 'decision-table', 'matrix', 'table', 'rules']], // CLD-2 (CLD03 is terminal, CLD04 a packet journey)
    ['CLD06', ['case-analysis'], 'case-analysis', ['classify', 'table', 'decision-table', 'table', 'table']], // CLD-3a (CLD07 is architecture-diagram)
    ['CLD08', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'decision-table', 'classify', 'classify']], // CLD-3b
    ['CLD12', ['case-analysis'], 'case-analysis', ['classify', 'classify', 'table', 'rules', 'table', 'order']], // CLD-5 (CLD09–CLD11 are terminal)
    ['CLD13', ['case-analysis'], 'kpi-dashboard', ['table', 'classify', 'table', 'table', 'table', 'classify']]]); // CLD-5
  // SA-2a: + SA06 (its use-case description's exercises are case-analysis; its diagram is e2e/model-diagram.spec.ts).
  // SA-4: + SA12, SA15 (with diagrams), SA14 (with a user's flow) and SA16 (with programs). SA-5: + SA17–SA18, SA19 (with programs). SA-6: + SA20 (with diagrams).
  expect(caseLessonsOf('systems-analysis').map(l => l.lessonId)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA12', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20']);
  // MIS-2: + MIS04–MIS05 (their pages are checked exercise by exercise above, picked from the data like the others).
  // MIS-3: + MIS06–MIS09 (MIS07 and MIS09 are kpi-dashboard lessons on the same board, with their charts, CA8).
  // MIS-4b: + MIS10, MIS12–MIS14 (MIS10's supply chain, CA10; MIS12 a kpi-dashboard). MIS11 is the island's SQL lesson
  // (sql-playground, MIS0 §9.1a item 2), with no case exercise: e2e/sql.spec.ts and db-activities.spec.ts check it.
  // MIS-4a of 2026-12-12: + MIS15–MIS16 (information security and privacy, on built stages). MIS-4b: + MIS17–MIS19 (CA11's
  // portfolio in MIS17). MIS-5: + MIS20 (the capstone).
  expect(caseLessonsOf('information-systems').map(l => l.lessonId)).toEqual(['MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20']);
  await page.goto('/curriculum');
  await openLists(page);
  const island = page.getByRole('region', { name: /系統分析與設計島/ });
  await expect(island.getByRole('listitem')).toHaveCount(20);
  await expect(island.getByRole('link', { name: /系統開發生命週期/ })).toHaveAttribute('href', '/curriculum/software-development-life-cycle');
  // SA-2b: SA07 is published without case exercises (its exercises are model diagrams, e2e/model-diagram.spec.ts), so the
  // island's links are its published lessons: the case-analysis ones and SA07. SA-2c: so are SA08 and SA09. SA-3: SA10 and SA11. SA-4: SA13.
  await expect(island.getByRole('link')).toHaveCount(lessons.filter(l => l.islandId === 'systems-analysis').length);
  expect(lessons.filter(l => l.islandId === 'systems-analysis' && !curriculum.contents[l.lessonId]?.cases).map(l => l.lessonId)).toEqual(['SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA13']);
  const mis = page.getByRole('region', { name: /管理資訊系統島/ });
  await expect(mis.getByRole('listitem')).toHaveCount(20);
  await expect(mis.getByRole('link', { name: /資訊系統與組織/ })).toHaveAttribute('href', '/curriculum/information-systems-in-organizations');
  // MIS-4b: every published MIS lesson is a link, MIS11 (no case exercise) included.
  await expect(mis.getByRole('link')).toHaveCount(lessons.filter(l => l.islandId === 'information-systems').length);
  // Every island with case-analysis lessons: its listed lessons are its outline, its links are its published lessons.
  for (const id of caseIslands) {
    const name = islands.find(i => i.id === id)!.name, region = page.getByRole('region', { name: new RegExp(name) });
    await expect(region.getByRole('listitem'), id).toHaveCount(lessonsOfIsland(id).length);
    for (const l of caseLessonsOf(id)) await expect(region.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  }
  // Each island's card on its own region's overview (UI-1: the design region's, the others the cs region's).
  for (const id of caseIslands) {
    await page.goto(`/regions/${getIsland(id)!.regionId}`);
    const name = islands.find(i => i.id === id)!.name, card = page.getByRole('article', { name: new RegExp(name) });
    // UI-5: an island with every lesson published (UI 設計島 since UI15) says 已開放, the others 部分開放 (region-page.tsx).
    // IXD-1a: 互動設計島 (3 of 14) says 部分開放. IXD-1b: 5 of 14, still 部分開放. IXD-2: 10 of 14, still 部分開放.
    // IXD-3: 13 of 14, still 部分開放. IXD-4: 14 of 14 (IXD14, the capstone), 已開放 and not 部分開放.
    const all = lessons.filter(l => l.islandId === id).length === lessonsOfIsland(id).length;
    await expect(card, id).toContainText(all ? '已開放' : '部分開放');
    if (all) await expect(card, id).not.toContainText('部分開放');
    await expect(card.getByRole('link'), id).toHaveAttribute('href', `/curriculum#island-${id}`);
    // The island's published lessons, case-analysis or not (UI-1: UI04 has no case exercise, UI-2a: nor UI05, UI06, UI-2b: nor UI07–UI09; SA's all but SA07 since SA-2b, SA08–SA09 since SA-2c, SA10–SA11 since SA-3 and SA13 since SA-4, MIS's all but MIS11 since MIS-4b).
    // UI-3: UI 設計島 shows 11, of which UI01–UI03, UI10 and UI11 have case exercises. UI-4: 14, + UI14's. UI-5: 15, + UI15's.
    // IXD-4: 互動設計島 shows 14, every one of them with case exercises.
    await expect(card.getByRole('link'), id).toContainText(`${lessons.filter(l => l.islandId === id).length} 堂已開放`);
  }
  // The exercise board (case-board.tsx) is a lazy chunk: the home page and /curriculum never request it, an SA lesson
  // page does once it has rendered an exercise.
  const board = (page: Page) => {
    const seen: string[] = [];
    // The board's verdict, (MIS-2) the rules exercise's rule names and quality.ts's rule text, and (UI-3) CA4's contrast query.
    const marks = ['每一條規則都符合', '規則抓到每一筆有問題的資料', '本站簡化的 Email 規則', 'CA4 measures solid colours only'];
    page.on('response', async r => { if (!/\.js(\?|$)/.test(r.url())) return; try { const text = await r.text(); if (marks.some(m => text.includes(m))) seen.push(r.url()); } catch { /* gone */ } });
    return seen;
  };
  const seen = board(page);
  for (const path of ['/', '/curriculum']) { await page.goto(path); await page.waitForLoadState('networkidle'); }
  expect(seen, 'no board on / and /curriculum').toEqual([]);
  await page.goto('/curriculum/software-development-life-cycle');
  await expect(page.getByRole('button', { name: '檢查' }).first()).toBeVisible();
  await expect.poll(() => seen.length).toBeGreaterThan(0);
});

// MIS-4a (CA10): the week-by-week supply explorer (supply-explorer.tsx) is its own lazy chunk. The home page, /curriculum
// and case lessons without a worked supply chain (an SA lesson, an MIS kpi-dashboard lesson) never request it; a lesson
// with a worked supply example does (none until MIS10 is published).
test('供應鏈的逐週探索器只在有供應鏈範例的課程頁載入', async ({ page }) => {
  const seen: string[] = [];
  // Strings only the explorer's own chunk has: the shared lesson chunk holds its loader's loading and failure lines
  // (「探索器正在載入…」「探索器沒有載入成功」), which is why these are not just「逐週探索器」.
  const marks = ['逐週探索器：', '這組設定的逐週結果'];
  page.on('response', async r => { if (!/\.js(\?|$)/.test(r.url())) return; try { const text = await r.text(); if (marks.some(m => text.includes(m))) seen.push(r.url()); } catch { /* gone */ } });
  for (const path of ['/', '/curriculum', '/curriculum/software-development-life-cycle', '/curriculum/crm-systems']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(seen, 'no explorer before a lesson with a worked supply chain').toEqual([]);
  const worked = lessons.filter(l => curriculum.contents[l.lessonId]?.cases?.scenarios.some(s => s.supply?.worked));
  // MIS-4b: MIS10 is the one lesson with a worked supply chain.
  expect(worked.map(l => l.lessonId)).toEqual(['MIS10']);
  for (const l of worked) {
    await page.goto(`/curriculum/${l.slug}`);
    await expect(page.getByRole('heading', { name: /^逐週探索器：/ }).first(), l.lessonId).toBeVisible();
    await expect.poll(() => seen.length, l.lessonId).toBeGreaterThan(0);
  }
});

test('供應鏈的逐週探索器：鍵盤操作、每一種設定的數字與伺服器算的相同，375 px 不溢出', async ({ page }) => {
  // MIS-4b (MIS0 §16.5): the explorer on a real worked example. Every number it shows is checked against explorerRuns,
  // the server's own precomputed runs, so nothing here is a fixed list; the controls are used by keyboard only.
  await page.setViewportSize({ width: 375, height: 812 });
  const lesson = lessons.find(l => curriculum.contents[l.lessonId]?.cases?.scenarios.some(s => s.supply?.worked))!;
  const scenario = curriculum.contents[lesson.lessonId]!.cases!.scenarios.find(s => s.supply?.worked)!;
  const data = explorerRuns(scenario.supply!);
  await page.goto(`/curriculum/${lesson.slug}`);
  const explorer = page.getByRole('region', { name: `逐週探索器：${scenario.title}` });
  await expect(explorer).toBeVisible();
  const live = explorer.locator('p[aria-live="polite"]'), steps = explorer.getByRole('group', { name: /週控制/ });
  const lineOf = (key: string, week: number) => {
    const run = data.runs[key];
    return `第 ${week + 1} 週（預測：${run.forecast}）：終端需求 ${run.demand[week]}。` + run.tiers.map(t => {
      const w = t.weeks[week];
      return `${t.label}收到 ${w.received}、到貨 ${w.arrival}、訂 ${w.order}${w.cut ? '（算出的訂單小於 0，訂 0）' : ''}、庫存 ${w.inventory}`;
    }).join('；') + '。';
  };
  const summaryOf = (key: string) => {
    const run = data.runs[key];
    return `這組設定下，終端需求的全距是 ${run.demandRange}；${run.tiers.map(t => `${t.label}的訂單全距 ${t.range}（放大 ${t.amplification} 倍）`).join('、')}。`;
  };
  const weeks = scenario.supply!.demand.length;
  let key = explorerKey(data.initial.share, data.initial.forecast);
  await expect(live).toHaveText(lineOf(key, 0));
  await expect(explorer.getByText(summaryOf(key))).toBeVisible();
  // The stepper by keyboard: focus 下一步, then the arrow keys, End and Home; focus stays in the group.
  await focusReady(steps.getByRole('button', { name: '下一步' }));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(steps).toContainText(`第 3 週／共 ${weeks} 週`);
  await expect(live).toHaveText(lineOf(key, 2));
  await expect(explorer.locator('tr[aria-current="step"] th')).toHaveText('▶ 第 3 週');
  await page.keyboard.press('End');
  await expect(live).toHaveText(lineOf(key, weeks - 1));
  await page.keyboard.press('Home');
  await expect(live).toHaveText(lineOf(key, 0));
  expect(await steps.evaluate(el => el.contains(document.activeElement))).toBe(true);
  // Information sharing by keyboard (the arrow key moves the radio group), then week 3 again.
  await explorer.getByRole('radio', { name: /^不分享/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(explorer.getByRole('radio', { name: /^分享/ })).toBeChecked();
  key = explorerKey(true, data.initial.forecast);
  await expect(live).toHaveText(lineOf(key, 0));
  await expect(explorer.getByText(summaryOf(key))).toBeVisible();
  // Every forecast option, with sharing on: the line and the summary follow the server's run for it.
  const select = explorer.getByRole('combobox', { name: '預測方式' });
  for (const option of data.options) {
    await select.focus();
    await select.selectOption(option.value);
    key = explorerKey(true, option.value);
    await expect(live, option.value).toHaveText(lineOf(key, 0));
    await expect(explorer.getByText(summaryOf(key)), option.value).toBeVisible();
  }
  // 375 px: no sideways scroll of the page (the table scrolls in its own focusable region); the native controls are
  // at least 44 px tall.
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  await expect(explorer.getByRole('region', { name: /這組設定的逐週結果/ })).toHaveAttribute('tabindex', '0');
  for (const control of [explorer.locator('label', { has: page.getByRole('radio') }).first(), explorer.locator('label', { has: page.getByRole('radio') }).last(), select]) {
    // To a hundredth of a pixel: Firefox reads a 44 px box as 43.99998474121094 (single-precision floats).
    expect(Math.round((await control.boundingBox())!.height * 100) / 100).toBeGreaterThanOrEqual(44);
  }
});

// CA6 (SA-5): the schedule explorer (schedule-explorer.tsx) on the one lesson with a worked schedule, by keyboard. What it
// says is checked against analyzeSchedule, the engine the server draws the lesson's own table with.
test('時程探索器：鍵盤改每個工作的天數，總工期與要徑和引擎算的相同，375 px 不溢出', async ({ page }) => {
  const worked = lessons.filter(l => curriculum.contents[l.lessonId]?.cases?.scenarios.some(s => s.schedule?.worked));
  expect(worked.map(l => l.lessonId)).toEqual(['SA17']);
  await page.setViewportSize({ width: 375, height: 812 });
  const scenario = curriculum.contents.SA17!.cases!.scenarios.find(s => s.schedule?.worked)!, tasks = scenario.schedule!.tasks, plan = analyzeSchedule(tasks);
  await page.goto(`/curriculum/${worked[0].slug}`);
  const explorer = page.getByRole('region', { name: `時程探索器：${scenario.title}` });
  await expect(explorer).toBeVisible();
  const live = explorer.locator('p[aria-live="polite"]'), field = (id: string) => explorer.getByRole('spinbutton', { name: new RegExp(`^${id} `) });
  const lineOf = (days: Record<string, number>) => {
    const run = analyzeSchedule(tasks.map(t => ({ ...t, days: days[t.id] ?? t.days }))), more = run.total - plan.total;
    return `總工期 ${run.total} 天（${more > 0 ? `比原計畫多 ${more} 天` : more < 0 ? `比原計畫少 ${-more} 天` : '和原計畫一樣'}）；要徑：${run.critical.map(pathText).join('；')}。`;
  };
  await expect(live).toHaveText(lineOf({}));
  // Every task, five days longer and then as planned again: typed over, as a keyboard user would.
  for (const t of tasks) {
    await focusReady(field(t.id));
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(String(t.days + 5));
    await expect(live, t.id).toHaveText(lineOf({ [t.id]: t.days + 5 }));
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(String(t.days));
    await expect(live, t.id).toHaveText(lineOf({}));
  }
  // A number that is not a whole day keeps the plan's, and says so; the button goes back to the plan.
  const first = tasks[0];
  await field(first.id).focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('0');
  await expect(live).toHaveText(`${lineOf({})}「${first.id}」的天數要是 1 到 90 的整數，先用原計畫的 ${first.days} 天計算。`);
  await expect(field(first.id)).toHaveAttribute('aria-invalid', 'true');
  await explorer.getByRole('button', { name: '恢復原計畫' }).focus();
  await page.keyboard.press('Enter');
  await expect(live).toHaveText(lineOf({}));
  await expect(field(first.id)).toHaveValue(String(first.days));
  // 375 px: the page does not scroll sideways (the table and the chart scroll in their own regions); fields are large enough.
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  for (const name of [/可以改天數的時程表/, /改變天數之後的甘特圖/]) await expect(explorer.getByRole('region', { name })).toHaveAttribute('tabindex', '0');
  const box = (await field(first.id).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await field(first.id).evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
});
