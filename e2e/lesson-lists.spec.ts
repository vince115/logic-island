import { expect, test, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '../src/content/curriculum';

/*
 * The lists of the lesson pages show their marks (LIST-MARKERS, 2026-12-14): 1, 2, 3 where the order counts, a bullet
 * otherwise. Tailwind's reset takes the marks of every list away, and for a long time the lists did not ask for them
 * back. The style alone does not show that a reader sees them, so the tests also look for their ink. Three parts:
 * - every list of every lesson has a mark and the room for it, or is one of UNMARKED (this page's HTML, without scripts);
 * - of each kind of list, one lesson: the mark is drawn, inside the list, and nothing is wider than the page;
 * - of each island, one lesson's own text lists, the same.
 * Not covered: a list that only comes after an answer is checked or an explorer is used, but for the ranking of a beam search (LLM07).
 */
const WIDTHS = [320, 375, 1440];
const textLists = (id: (typeof lessons)[number]['lessonId']) => curriculum.contents[id]!.sections.flatMap(s => s.blocks).filter(b => b.type === 'list');
const plain = (s: string) => s.replace(/`/g, '');
/** One lesson of each island: the first with both kinds of list, else the first with any. */
const SAMPLE = [...new Set(lessons.map(l => l.islandId))].flatMap(island => {
  const written = lessons.filter(l => l.islandId === island && curriculum.contents[l.lessonId] && textLists(l.lessonId).length);
  return written.find(l => new Set(textLists(l.lessonId).map(b => !!b.ordered)).size === 2) ?? written[0] ?? [];
});

/**
 * Where the mark of a list's item is drawn, in px from the left edge of the list: the first and the last column of ink
 * between 12 px left of the list and the item's text; null when there is none. A page still moves while its previews
 * grow, and WebKit and Firefox may paint a moment after they scroll or lay out, so a picture counts only when the
 * beginning of the item's text is in it, the next picture is the same and the item has not moved.
 */
async function mark(page: Page, item: Locator) {
  const TEXT = 24;
  const place = () => item.evaluate((li, text) => { const r = li.getBoundingClientRect(), list = li.parentElement!.getBoundingClientRect(); return { x: list.left - 12, y: r.top, width: r.left - list.left + 12 + text, height: Math.min(r.height, 29) }; }, TEXT);
  const ink = (shot: string, width: number) => page.evaluate(async ({ shot, width, text }) => {
    const image = new Image(); image.src = `data:image/png;base64,${shot}`; await image.decode();
    const canvas = document.createElement('canvas'), w = canvas.width = image.width, h = canvas.height = image.height, k = canvas.getContext('2d')!; k.drawImage(image, 0, 0);
    const { data } = k.getImageData(0, 0, w, h), value = (x: number, y: number) => data[(y * w + x) * 4] + data[(y * w + x) * 4 + 1] + data[(y * w + x) * 4 + 2];
    const inked = Array.from({ length: w }, (_, x) => x).filter(x => { for (let y = 0; y < h; y++) if (Math.abs(value(x, y) - value(x, 0)) > 150) return true; return false; }).map(x => x * width / w);
    const marks = inked.filter(x => x < width - text);
    return { text: inked.length > marks.length, mark: marks.length ? { from: marks[0] - 12, to: marks[marks.length - 1] + width / w - 12 } : null };
  }, { shot, width, text: TEXT });
  let found: Awaited<ReturnType<typeof ink>> | undefined;
  await expect(async () => {
    // In the middle: at the top it could be under the page's header.
    await item.evaluate(li => li.scrollIntoView({ block: 'center' }));
    const at = await place(), picture = async () => (await page.screenshot({ clip: at })).toString('base64');
    const shot = await picture();
    found = await ink(shot, at.width);
    expect(found.text, 'the text of the item is painted').toBe(true);
    expect(await picture() === shot, 'the same picture twice').toBe(true);
    expect(await place()).toEqual(at);
  }).toPass();
  return found!.mark;
}
/** The list has the style, its first item's mark is drawn, and the mark lies inside the list. */
async function marked(page: Page, list: Locator, style: 'OL decimal' | 'UL disc', name: string) {
  expect(await styleOf(list), name).toBe(style);
  const ink = await mark(page, list.locator('> li').first());
  expect(ink, `${name}: the mark is drawn`).not.toBeNull();
  expect(ink!.from, `${name}: inside the list`).toBeGreaterThanOrEqual(0);
}
const styleOf = (list: Locator) => list.evaluate(l => `${l.tagName} ${getComputedStyle(l).listStyleType}`);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const lesson of SAMPLE) test(`${lesson.lessonId}：課文的清單有順序的顯示編號，其他的顯示項目符號；記號不超出清單`, async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    for (const ordered of [true, false]) {
      const block = textLists(lesson.lessonId).find(b => !!b.ordered === ordered);
      if (!block) continue;
      const list = page.locator(`main ${ordered ? 'ol' : 'ul'}`).filter({ hasText: plain(block.items[0]).slice(0, 20) }).first(), name = `${lesson.lessonId} ${width} px ${ordered ? 'ol' : 'ul'}`;
      expect(await styleOf(list), name).toBe(ordered ? 'OL decimal' : 'UL disc');
      const ink = await mark(page, list.locator('> li').nth(1));
      expect(ink, `${name}: the mark is drawn`).not.toBeNull();
      expect(ink!.from, `${name}: inside the list`).toBeGreaterThanOrEqual(0);
    }
    await marked(page, page.getByRole('region', { name: '學習進度', exact: true }).getByRole('listitem').filter({ hasText: '讀完本課內容' }).locator('..'), 'UL disc', `${lesson.lessonId} ${width} px 完成標準`);
    // On purpose: the contents are links to the page's own sections, and a number would read as a lesson's or a section's.
    expect(await styleOf(page.getByRole('navigation', { name: '本課內容', exact: true }).locator('ol')), '本課內容').toBe('OL none');
    expect(await overflow(page), `${lesson.lessonId} ${width} px`).toBeLessThanOrEqual(0);
  }
});

/** The lists without marks, by the class of the list (or of what it is in, and its tag), each with the reason. */
const UNMARKED: Record<string, string> = {
  // Links and labels.
  'toc>ol': 'links to the sections of the page: a number would read as a lesson\'s or a section\'s',
  facts: 'the lesson\'s facts at the top, a row of labels', objectives: 'a tick before each', 'prereqs>ul': 'a tick or a circle before each lesson',
  'schemaTables>ul': 'the columns of a table', fds: 'a row of boxes', erLegend: 'the symbol before each', legend: 'the colour or the line before each',
  // Numbers or marks of their own.
  order: 'the items of an exercise, in boxes with their place and buttons to move them', messages: 'each begins with its number', 'erText>ul[role=list]': 'a sequence diagram\'s messages, each with its number; indented by the fragment they are in',
  'part>ol[role=list]': 'the messages sent so far, each with its number', checks: 'what was checked: a tick or a cross, or the test\'s own number', 'steps>ol': 'the checks of an exercise: a tick, a cross or a circle before each',
  flow: 'the steps of a Transformer block, a button each, with its number',
  steps: 'a decomposition, a box a step', hidden: 'the hidden checks, as the steps above them', stageList: 'the stages of a run, in a row; ▶ is before the current one', stages: 'the stages of a pipeline\'s run, a box each, which begins with its number',
  // Boxes, cells, rows and trees.
  terms: 'boxes, each with a menu', rows: 'the parts of a diagram, each with its controls', members: 'the members of a class, each with a button', nodes: 'the columns of a message diagram',
  parts: 'boxes, a table each', analysis: 'lines of a box, each begins with what it is', frames: 'the call stack, a box a call', loops: 'the running loops, a box each', branches: 'the branches of a condition, a box each', models: 'boxes',
  lampRow: 'small pictures side by side, each with its caption', dsRow: 'the cells of a structure', chain: 'the nodes of a chain', adjList: 'a line a vertex, each begins with it', tree: 'the rows of a B+ tree; a decision tree, with lines', treeRow: 'the nodes of a level', 'tree>ul': 'the branches of a decision tree, with lines',
  tokens: 'the tokens, in boxes', bars: 'a bar each', chips: 'boxes', waterfall: 'a bar each', requests: 'a framed log: each begins with the request or the place', 'diagnostics>ol': 'the compiler\'s messages, each begins with its line',
};

// LLM-2b: it comes with the last step, so the list of every page's HTML below does not have it. Its numbers were outside, where nobody sees them.
test('LLM07：beam search 按到最後，排名的編號畫得出來，也不超出清單；各句的長條從同一個地方開始', async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'LLM07')!.slug}`);
    const explorer = page.locator('main [data-llm-explorer="beam"]').first(), next = explorer.getByRole('button', { name: '下一步' });
    await expect(next).toBeEnabled({ timeout: 30_000 });
    for (let i = 0; i < 12 && await next.isEnabled(); i++) await next.click();
    await marked(page, explorer.getByRole('list', { name: '最後的排名' }), 'OL decimal', `${width} px 最後的排名`);
    if (width > 560) expect(new Set(await explorer.locator('[class*="_barTrack"]').evaluateAll(all => all.map(t => Math.round(t.getBoundingClientRect().left)))).size, `${width} px 長條的起點`).toBe(1);
    expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test.describe('每一堂課的每個清單都有記號與放得下的空間，或在刻意不加的名單裡', () => {
  test.use({ javaScriptEnabled: false });
  for (const island of new Set(lessons.map(l => l.islandId))) test(island, async ({ page }) => {
    const missing: string[] = [];
    for (const lesson of lessons.filter(l => l.islandId === island && curriculum.contents[l.lessonId])) {
      await page.goto(`/curriculum/${lesson.slug}`);
      const found = await page.evaluate(() => {
        const names = (e: Element) => [...e.classList].map(c => c.slice(c.lastIndexOf('_') + 1));
        return [...document.querySelectorAll<HTMLElement>('main ol, main ul')].filter(e => e.children.length && !e.closest('[class*="_srOnly"]')).map(e => {
          let up = e.parentElement!; while (up.tagName !== 'MAIN' && !up.classList.length) up = up.parentElement!;
          const tag = e.tagName.toLowerCase(), role = e.getAttribute('role'), style = getComputedStyle(e), font = parseFloat(style.fontSize), ordered = tag === 'ol';
          const marks = style.listStyleType === (ordered ? 'decimal' : 'disc') && [...e.children].every(li => getComputedStyle(li).display === 'list-item');
          // Measured in Chromium, WebKit and Firefox at 12 to 16 px: 「•」 and 「4.」 take up to 1.2 em, 「28.」 1.7.
          const room = (parseFloat(style.paddingLeft) + parseFloat(style.marginLeft)) / font >= (ordered && e.children.length > 9 ? 1.7 : 1.2) - 0.01;
          return { kinds: e.classList.length ? names(e) : names(up).map(n => `${n}>${tag}${role ? `[role=${role}]` : ''}`), marks, room, text: e.textContent!.trim().slice(0, 30) };
        });
      });
      expect(found.length, `${lesson.lessonId}: lists`).toBeGreaterThan(0);
      for (const l of found) if (!(l.marks && l.room) && !l.kinds.some(k => k in UNMARKED)) missing.push(`${lesson.lessonId} ${l.kinds.join(' ')}${l.marks ? ' (no room)' : ''} 「${l.text}」`);
    }
    expect(missing).toEqual([]);
  });
});

/** A folded part of a page by the words its line begins with. */
const folded = (page: Page, words: string) => page.locator('main details').filter({ has: page.locator('summary', { hasText: new RegExp(`^${words}`) }) });
/**
 * Unfolds it without a press. These tests are about the lists; a press on a page that is still moving can miss in WebKit
 * (CLICK-LOST, KNOWN_ISSUES), which is a fault of the page with a test of its own to come, not one to hide here.
 */
const unfold = (part: Locator) => part.evaluate(d => { (d as HTMLDetailsElement).open = true; });
const inCaption = (page: Page, words: string) => page.locator('main figcaption').filter({ hasText: words }).locator('> ul').first();
/** One lesson for each kind of list that is not a text list of the lesson (those: one lesson of each island, below). `open` is what has to be unfolded first. */
const KINDS: { kind: string; lesson: string; list: (page: Page) => Locator; open?: (page: Page) => Locator; ordered?: true }[] = [
  { kind: '提示', lesson: 'F07', open: page => folded(page, '提示').first(), list: page => folded(page, '提示').first().locator('ul') },
  { kind: '常見錯誤', lesson: 'SA07', open: page => folded(page, '常見錯誤').first(), list: page => folded(page, '常見錯誤').first().locator('> ul') },
  { kind: '參考解答', lesson: 'ML07', open: page => folded(page, '參考解答').filter({ has: page.locator('> ul') }).first(), list: page => folded(page, '參考解答').locator('> ul').first() },
  { kind: '檢查方式', lesson: 'DB20', open: page => folded(page, '檢查方式').first(), list: page => folded(page, '檢查方式').first().locator('> ol'), ordered: true },
  { kind: '寫成規則', lesson: 'ML12', open: page => folded(page, '寫成規則').first(), list: page => folded(page, '寫成規則').first().locator('> ol'), ordered: true },
  { kind: '限制', lesson: 'F07', list: page => page.locator('main dl dd ul').first() },
  { kind: '頁面的事實', lesson: 'WEB02', open: page => folded(page, '.*事實').first(), list: page => folded(page, '.*事實').first().locator('> ul') },
  { kind: '檢查的項目', lesson: 'SA07', open: page => folded(page, '.*檢查').filter({ has: page.getByRole('list', { name: '檢查的項目', exact: true, includeHidden: true }) }).first(), list: page => page.getByRole('list', { name: '檢查的項目', exact: true }).first() },
  { kind: '可以用的樣式', lesson: 'CICD12', list: page => page.getByRole('list', { name: '可以用的樣式', exact: true }).first() },
  { kind: '遮蔽的結果', lesson: 'CICD12', list: page => page.getByRole('list', { name: '遮蔽的結果', exact: true }).first() },
  { kind: '發布的設定', lesson: 'CICD13', list: page => page.locator('main [data-devops-explorer="rollout"] ul').first() },
  { kind: '有事情發生的日子', lesson: 'OPS12', list: page => page.locator('main [data-devops-explorer="retraining"] h4 + ul').first() },
  { kind: '模型圖的文字版', lesson: 'SA07', list: page => inCaption(page, '（文字版）') },
  { kind: 'ER 圖的文字版', lesson: 'DB08', list: page => inCaption(page, '實體「') },
  { kind: '決策表的文字版', lesson: 'SA16', list: page => inCaption(page, '表示執行這個動作') },
  { kind: '決策表格狀檢視的文字版', lesson: 'MIS18', list: page => inCaption(page, '格子是那一組條件執行的動作') },
];
for (const { kind, lesson, list, open, ordered } of KINDS) test(`${lesson}：「${kind}」的清單顯示${ordered ? '編號' : '項目符號'}，收合與展開都不會比畫面寬`, async ({ page }) => {
  for (const width of WIDTHS) {
    const name = `${lesson} ${width} px ${kind}`;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === lesson)!.slug}`);
    if (open) {
      await expect(list(page), `${name}: folded`).toBeHidden();
      expect(await overflow(page), `${name}: folded`).toBeLessThanOrEqual(0);
      await unfold(open(page));
      await expect(list(page), `${name}: unfolded`).toBeVisible();
    }
    await marked(page, list(page), ordered ? 'OL decimal' : 'UL disc', name);
    // What is in an item (a statement in a box of its own scrolls in it) stays in the list.
    expect(await list(page).evaluate(l => Math.max(...[...l.querySelectorAll('*')].filter(e => !e.parentElement!.closest('pre')).map(e => e.getBoundingClientRect().right)) - l.getBoundingClientRect().right), `${name}: inside the list`).toBeLessThanOrEqual(0.5);
    expect(await overflow(page), name).toBeLessThanOrEqual(0);
  }
});

test('「檢查方式」有 11 步時，兩位數的編號看得完整（DB20）', async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'DB20')!.slug}`);
    const part = folded(page, '檢查方式').first(), items = part.locator('> ol > li');
    await unfold(part);
    expect(await items.count()).toBeGreaterThan(9);
    const one = await mark(page, items.nth(0)), ten = await mark(page, items.nth(9));
    expect(ten!.from, `${width} px: 10. is inside the list`).toBeGreaterThanOrEqual(0);
    expect(ten!.to - ten!.from, `${width} px: both digits show`).toBeGreaterThan((one!.to - one!.from) * 1.4);
  }
});

test('循序圖的文字版自己寫了 1、2、3，不再加記號（SA20）', async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'SA20')!.slug}`);
  const list = page.locator('main figcaption').getByRole('list').filter({ hasText: '1. 「' }).first();
  expect(await styleOf(list)).toBe('UL none');
});

test('編號有兩位數也不會被切掉；排序題的項目只有項目符號，編號只出現在參考解答（MIS18）', async ({ page }) => {
  const cases = curriculum.contents.MIS18!.cases!, exercise = cases.exercises.find(e => e.kind === 'order' && e.items.length > 9)!;
  const scenario = cases.scenarios.find(s => s.id === exercise.scenario)!;
  const box = page.getByRole('article', { name: exercise.title, exact: true });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'MIS18')!.slug}`);
    await expect(box.getByRole('button', { name: '檢查', exact: true })).toBeEnabled();
    expect(await styleOf(page.getByRole('list', { name: `${scenario.title}的項目`, exact: true })), 'the items to put in order').toBe('UL disc');
    // Before the answer is opened, no numbered list shows the order.
    for (const list of await box.locator('ol').all()) if (await list.isVisible()) expect(await styleOf(list), 'the exercise').toBe('OL none');
    const answer = box.locator('details').filter({ has: page.locator('ol') }).last(), list = answer.locator('ol').first();
    await unfold(answer);
    expect(await styleOf(list)).toBe('OL decimal');
    const one = await mark(page, list.locator('> li').nth(0)), ten = await mark(page, list.locator('> li').nth(9));
    expect(ten, `${width} px: 10.`).not.toBeNull();
    expect(ten!.from, `${width} px: 10. is inside the list`).toBeGreaterThanOrEqual(0);
    expect(ten!.to - ten!.from, `${width} px: both digits show`).toBeGreaterThan((one!.to - one!.from) * 1.4);
    expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});
