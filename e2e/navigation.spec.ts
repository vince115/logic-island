import { expect, test } from '@playwright/test';
import { engineOf, notCovered } from './browser-input';
import { courses } from '../src/content/courses';
import { lessons } from '../src/content/curriculum/lessons';
import { DIFFICULTY_LABELS } from '../src/content/curriculum/registry';
import { getIsland } from '@/content/world';
import { catalogLessons, getCatalogLesson } from '@/content/world/catalog';
import { getLearningPath } from '@/content/world/paths';

/*
 * Phase E.5 (2026-11-02): Navigation & Learning Entry Consolidation. The header reads 探索群島／完整課綱／互動實驗島;
 * /visualize and /visualize/<slug> redirect permanently to /learn; every lab and every curriculum lesson still opens;
 * no internal link points at a page that is gone.
 */
const F01 = lessons.find(l => l.lessonId === 'F01')!;
/*
 * How many lessons are open is counted from the catalog (2026-12-09, CURRICULUM_COUNT_AUDIT): which lessons are published is
 * pinned by the route snapshot and each island's own lesson-id tests, so the pages are checked against the catalog instead of
 * a number every batch had to edit. Totals, statuses and what is planned (which changes only when an island opens) stay literal.
 */
const openIn = (keep: (lesson: (typeof catalogLessons)[number]) => boolean) => catalogLessons.filter(l => l.lessonStatus === 'complete' && keep(l)).length;
const openOn = (islandId: string) => openIn(l => l.islandId === islandId);
const openInRegion = (regionId: string) => openIn(l => getIsland(l.islandId)?.regionId === regionId);
const openOnPath = (pathId: string) => getLearningPath(pathId)!.lessons.filter(id => getCatalogLesson(id)?.lessonStatus === 'complete').length;
/** A path's line on a region page: its length, the open lessons and the rest planned; a fully open (learnable) path has no planned part (region-page.tsx). */
const pathLine = (pathId: string, total: number) => openOnPath(pathId) === total
  ? `路線共 ${total} 堂 · 已開放 ${total} 堂`
  : `路線共 ${total} 堂 · 已開放 ${openOnPath(pathId)} 堂 · 其餘 ${total - openOnPath(pathId)} 堂規劃中`;
/** A build made with LOGIC_ISLAND_P9_PROTOTYPE=1: / is the P9 world overview instead of the home map. */
const P9 = process.env.LOGIC_ISLAND_P9_PROTOTYPE === '1';
// The tool labs with a page, in registry order (P4, R7, R8, P7).
const TOOL_LABS = ['/learn/color-contrast', '/learn/flexbox-playground', '/learn/css-grid-playground', '/learn/responsive-layout', '/learn/mobile-ux', '/learn/linux-terminal'];

test('/visualize 與 /visualize/<slug> 永久轉址到 /learn，保留 slug 與查詢參數', async ({ request }) => {
  for (const [from, to] of [['/visualize', '/learn'], ['/visualize/array', '/learn/array'], ['/visualize/bfs?ref=bookmark&x=1', '/learn/bfs?ref=bookmark&x=1']]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers().location, from).toBe(to);
  }
  // Followed, the redirect lands on the lab itself.
  const lab = await request.get('/visualize/array');
  expect(lab.status()).toBe(200);
  expect(lab.url()).toMatch(/\/learn\/array$/);
});

test('主選單：探索群島／完整課綱／互動實驗島，目前頁面標示；開始學習開啟 F01', async ({ page }, info) => {
  for (const [path, active] of [['/', '探索群島'], ['/curriculum', '完整課綱'], [`/curriculum/${F01.slug}`, '完整課綱'], ['/learn', '互動實驗島'], ['/learn/stack', '互動實驗島']]) {
    await page.goto(path);
    const menu = page.getByRole('navigation', { name: '主選單' });
    // 2026-11-12: a build with the trial system (LOGIC_ISLAND_TRIALS=1) adds 模擬考試 to the header.
    await expect(menu.getByRole('link')).toHaveText(['探索群島', '完整課綱', '互動實驗島', ...process.env.LOGIC_ISLAND_TRIALS === '1' ? ['模擬考試'] : []]);
    await expect(menu.locator('a.active'), path).toHaveText(active);
  }
  const start = page.getByRole('banner').getByRole('link', { name: /開始學習/, includeHidden: true });
  await expect(start).toHaveAttribute('href', `/curriculum/${F01.slug}`);
  // Phones hide 開始學習 (an existing header rule), so only the desktop clicks it.
  if (info.project.name.startsWith('desktop')) await start.click(); else await page.goto(`/curriculum/${F01.slug}`);
  await expect(page).toHaveURL(`/curriculum/${F01.slug}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(F01.title);
});

test('互動實驗島列出六個實驗；實驗頁沒有模式切換，麵包屑回到互動實驗島', async ({ page }) => {
  await page.goto('/learn');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('互動實驗島');
  await expect(page).toHaveTitle(/^互動實驗島 \| Logic Island$/);
  // Multi-archipelago v2 (P4): the six algorithm labs, plus the tool labs that are open; planned ones are not links.
  await expect(page.locator('a.course-card:not([data-kind])')).toHaveCount(6);
  // R7: open tool labs are links, the planned ones cards without a link; P7 adds the Linux Terminal Simulator.
  // R8: the open tool labs, in registry order (CSS Grid from R8.1).
  expect(await page.locator('a.course-card[data-kind="tool"]').evaluateAll(as => as.map(a => a.getAttribute('href')))).toEqual(TOOL_LABS);
  await expect(page.locator('.course-card[data-status="planned"]').first()).toBeVisible();
  await expect(page.locator('a.course-card[data-status="planned"]')).toHaveCount(0);
  await page.goto('/learn/array');
  await expect(page.getByRole('link', { name: /專注互動實驗|閱讀完整教材/ })).toHaveCount(0);
  // Lab code tabs read C++, Java, Python, JavaScript (2026-11-02).
  await expect(page.getByRole('group', { name: '程式語言' }).getByRole('button')).toHaveText(['C++', 'Java', 'Python', 'JavaScript']);
  await page.locator('.breadcrumbs').getByRole('link', { name: '互動實驗島' }).click();
  await expect(page).toHaveURL('/learn');
});

test('完整課綱開頭的簡介：Think · Visualize · Code，從 F01 開始或先到互動實驗島', async ({ page }) => {
  await page.goto('/curriculum');
  const approach = page.getByRole('region', { name: /Think · Visualize · Code/ });
  await expect(approach.getByRole('listitem')).toHaveCount(3);
  await expect(page.locator('.hero, .hero-world')).toHaveCount(0);
  await approach.getByRole('link', { name: /先到互動實驗島/ }).click();
  await expect(page).toHaveURL('/learn');
  await page.goto('/curriculum');
  await page.getByRole('region', { name: /Think · Visualize · Code/ }).getByRole('link', { name: new RegExp(`從 F01`) }).click();
  await expect(page).toHaveURL(`/curriculum/${F01.slug}`);
});

// 2026-12-14: the site had no icon, so every full browser logged a 404 for /favicon.ico (KNOWN_ISSUES); the small Chromium
// these tests use does not ask for it by itself.
test('網站圖示：首頁、課程頁與 404 頁都連到圖示，兩個檔案都讀得到，/favicon.ico 不再是 404', async ({ page, request }) => {
  for (const path of ['/', `/curriculum/${F01.slug}`, '/nowhere']) {
    await page.goto(path);
    const icons = await page.locator('head link[rel="icon"]').evaluateAll(all => all.map(l => (l as HTMLLinkElement).getAttribute('href')!));
    expect(icons.map(h => h.split('?')[0]).sort(), path).toEqual(['/favicon.ico', '/icon.svg']);
    for (const href of icons) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
      expect(res.headers()['content-type'], href).toMatch(href.startsWith('/icon.svg') ? /^image\/svg\+xml/ : /^image\/(x-icon|vnd\.microsoft\.icon)/);
    }
  }
  expect((await request.get('/favicon.ico')).status()).toBe(200);
});

test('404 頁指向完整課綱與互動實驗島', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.locator('main').getByRole('link', { name: /完整課綱/ })).toHaveAttribute('href', '/curriculum');
  await expect(page.locator('main').getByRole('link', { name: /互動實驗島/ })).toHaveAttribute('href', '/learn');
});

test('六個實驗與所有課綱頁（含資料庫應用島已開放的課）都能開啟，頁面內的站內連結沒有失效', async ({ page, request }, info) => {
  test.skip(!info.project.name.startsWith('desktop'), 'Same pages on both projects; one pass is enough.');
  test.setTimeout(240_000);
  // P4, R7: the open tool labs are crawled too (/learn/color-contrast, /learn/flexbox-playground); P7 adds /learn/linux-terminal.
  // R6: and the region overviews (P6 adds sys).
  const pages = ['/', '/learn', '/curriculum', ...['cs', 'ai', 'design', 'web', 'sys'].map(r => `/regions/${r}`), ...courses.map(c => `/learn/${c.slug}`), ...TOOL_LABS, ...lessons.map(l => `/curriculum/${l.slug}`)];
  expect(pages).toHaveLength(3 + 5 + courses.length + TOOL_LABS.length + lessons.length);
  const links = new Set<string>();
  for (const path of pages) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    for (const href of await page.locator('a[href^="/"]').evaluateAll(as => as.map(a => a.getAttribute('href')!)))
      links.add(href.split('#')[0]);
  }
  // No internal link may lead to /visualize (now only a redirect) or to a page that does not exist.
  expect([...links].filter(href => href.startsWith('/visualize'))).toEqual([]);
  const broken: string[] = [];
  for (const href of links) if (href && !pages.includes(href)) {
    const res = await request.get(href, { maxRedirects: 0 });
    if (res.status() !== 200) broken.push(`${href} → ${res.status()}`);
  }
  expect(broken).toEqual([]);
});

// 2026-12-16: every island of /curriculum has its own picture, planned ones too, and a row's cards line up.
test('完整課綱：每座島都有自己的封面，同一列對齊，只有地圖上的島有 3D 入口', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', r => { if (r.url().includes('/images/islands/') && r.status() !== 200) missing.push(`${r.status()} ${r.url()}`); });
  await page.goto('/curriculum');
  const pictures = page.locator('main article img');
  await expect(pictures).toHaveCount(29);
  for (const picture of await pictures.all()) { await picture.scrollIntoViewIfNeeded(); await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(960); }
  expect(missing).toEqual([]);
  expect(new Set(await pictures.evaluateAll(all => all.map(i => i.getAttribute('src')))).size).toBe(29);
  const seen = await page.locator('main article').filter({ has: page.locator('img') }).evaluateAll(all => all.map(a => {
    const box = a.querySelector('img')!.parentElement!, top = (q: string) => { const e = a.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
    return { ratio: box.clientWidth / box.clientHeight, card: a.getAttribute('aria-labelledby')!, row: Math.round(a.getBoundingClientRect().top + scrollY), title: top('h3'), link: top('a[href^="#island-"]:not([aria-hidden])') };
  }));
  for (const s of seen) expect(Math.abs(s.ratio - 16 / 9), s.card).toBeLessThan(.02);
  const rows = Map.groupBy(seen.filter(s => s.card.startsWith('card-')), s => s.row);
  for (const row of rows.values()) for (const part of ['title', 'link'] as const)
    expect(Math.max(...row.map(s => s[part]!)) - Math.min(...row.map(s => s[part]!)), `${part}: ${row.map(s => s.card)}`).toBeLessThanOrEqual(1);
  expect(await page.locator('main article a[href^="/?island="]').evaluateAll(all => all.map(a => a.getAttribute('href')!.split('=')[1]).sort())).toEqual(['algorithms', 'databases', 'foundations', 'structures']);
});

test('側欄：不在 3D 地圖上的島顯示自己的封面，不假稱有 3D 島嶼', async ({ page }, info) => {
  await page.goto(`/curriculum/${lessons.find(l => l.islandId === 'networks')!.slug}`);
  if (info.project.name.startsWith('mobile')) await page.getByRole('button', { name: '選單' }).click();
  const sidebar = page.locator('#site-sidebar');
  await expect(sidebar.locator('img')).toHaveAttribute('src', '/images/islands/networks.webp');
  await expect(sidebar.getByRole('link', { name: '返回 3D 世界' })).toHaveAttribute('href', '/');
  await expect(sidebar.getByRole('link', { name: '在 3D 世界中查看' })).toHaveCount(0);
});

// 2026-11-12 unified sidebar: the tree opens the way to the current lesson, the island card leads back to its 3D island,
// and on phones the menu is a drawer that Escape closes.
// V1.0.1: beside a lesson the sidebar lists that lesson's island alone (contextual-sidebar.spec.ts goes through all of them).
test('側欄：目前課程所在的島與難度自動展開並標示，島嶼卡片回到 3D 島嶼；手機版是可用 Escape 關閉的抽屜', async ({ page }, info) => {
  const D10 = lessons.find(l => l.lessonId === 'D10')!;
  await page.goto(`/curriculum/${D10.slug}`);
  const sidebar = page.locator('#site-sidebar');
  if (info.project.name.startsWith('mobile')) {
    await expect(sidebar).toBeHidden();
    await page.getByRole('button', { name: '選單' }).click();
    await expect(sidebar).toBeVisible();
    await expect(page.getByRole('button', { name: '關閉導覽選單' })).toBeFocused();
  }
  const tree = sidebar.getByRole('navigation', { name: '資料結構島目錄' });
  // The lesson's level is open, the island's other levels are closed, and no other island or region is there at all.
  await expect(tree.getByRole('button', { expanded: true })).toHaveCount(1);
  await expect(tree.getByRole('button', { expanded: true })).toHaveAccessibleName(new RegExp(`^${DIFFICULTY_LABELS[D10.difficulty]}`));
  await expect(tree.getByRole('button', { expanded: false })).toHaveCount(new Set(lessons.filter(l => l.islandId === D10.islandId).map(l => l.difficulty)).size - 1);
  await expect(sidebar.getByRole('button', { name: /島/ })).toHaveCount(0);
  await expect(sidebar.getByRole('link', { name: '返回程式與資訊群島' }).filter({ visible: true })).toHaveAttribute('href', '/regions/cs');
  await expect(tree.locator('a[aria-current="page"]')).toHaveAttribute('href', `/curriculum/${D10.slug}`);
  // Never all 80 at once: only the open level's lessons are listed.
  expect(await tree.locator('a[href^="/curriculum/"]').count()).toBeLessThan(20);
  await expect(sidebar.getByRole('link', { name: '在 3D 世界中查看' })).toHaveAttribute('href', '/?island=structures');
  await expect(sidebar.getByText('島嶼 · 程式與資訊群島')).toBeVisible();
  await expect(page.getByRole('navigation', { name: '麵包屑' })).toHaveText(/探索群島.*程式與資訊群島.*資料結構島.*D10/);
  if (info.project.name.startsWith('mobile')) {
    await page.keyboard.press('Escape');
    await expect(sidebar).toBeHidden();
    await expect(page.getByRole('button', { name: '選單' })).toBeFocused();
  }
  await page.goto('/?island=structures');
  await expect(page.getByRole('navigation', { name: '主選單' })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('island')).toBe('structures');
});

// Multi-archipelago v2 (P2): every planned lesson is shown as 規劃中 and never linked, in the sidebar and on /curriculum.
test('規劃中的群島與課程看得到但不能點：側欄停用列與完整課綱的大綱都沒有連結', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('desktop'), 'Same data on both projects.');
  await page.goto('/curriculum');
  await expect(page.getByRole('navigation', { name: '五大群島' }).getByRole('link')).toHaveCount(5);
  const ai = page.locator('#region-ai');
  await expect(ai.locator('#region-ai-title')).toContainText('AI 人工智慧群島');
  // AIF-1 (2026-11-22): AI 基礎島 is open, so the region lists its card and lessons, then its planned islands; LLM-1
  // opened 大型語言模型島 and GEN-1 生成式 AI 島 too. AG-1 opened AI 代理島, the last outline: seven open cards, no planned island.
  await expect(ai.locator('article')).toHaveCount(7);
  await expect(ai.getByRole('heading', { level: 2, name: /^大型語言模型島/ })).toBeVisible();
  await expect(ai.getByRole('heading', { level: 2, name: /^生成式 AI 島/ })).toBeVisible();
  await expect(ai.getByRole('heading', { level: 2, name: /^AI 基礎島/ })).toBeVisible();
  await expect(ai.getByRole('heading', { level: 2, name: /^AI 代理島/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^規劃中的主題島/ })).toHaveCount(0);
  const tree = page.locator('#site-sidebar').getByRole('navigation', { name: '學習群島目錄' });
  await tree.getByRole('button', { name: /^AI 人工智慧群島/ }).click();
  await tree.getByRole('button', { name: /^生成式 AI 與大型語言模型/ }).click();
  await tree.getByRole('button', { name: /^大型語言模型島/ }).click();
  // LLM-4d: LLM01–LLM25 are all written (links under their levels), so no row is disabled any more; its capstone is the last of them.
  const rows = tree.locator('[aria-disabled="true"]');
  await expect(rows).toHaveCount(25 - openOn('large-language-models'));
  const levels = tree.locator(`#${await tree.getByRole('button', { name: /^大型語言模型島/ }).getAttribute('aria-controls')}`);
  await levels.getByRole('button', { name: /^進階/ }).click();
  await expect(levels.locator('a[href="/curriculum/llm-app-capstone"]')).toHaveCount(1);
  // GEN-1: under 生成式 AI 島, GEN01–GEN02 are links under 入門, GEN03–GEN05 (GEN-2), GEN07 and GEN08 (GEN-3), GEN09, GEN10 and GEN12 (GEN-4) under 中級, GEN06 and GEN11 under 高級; the other lessons are disabled rows.
  const genButton = tree.getByRole('button', { name: /^生成式 AI 島/ });
  await genButton.click();
  const gen = tree.locator(`#${await genButton.getAttribute('aria-controls')}`);
  await expect(gen.locator('[aria-disabled="true"]')).toHaveCount(20 - openOn('generative-ai'));
  await gen.getByRole('button', { name: /^入門/ }).click();
  await expect(gen.locator('a[href^="/curriculum/"]')).toHaveCount(2);
  await expect(gen.locator('a[href="/curriculum/generative-models-overview"]')).toHaveCount(1);
  await expect(gen.locator('a[href="/curriculum/autoregressive-generative-models"]')).toHaveCount(1);
  // GEN-9 wrote GEN20, the island's capstone: a link under 進階 and a page. (A lesson nobody wrote has no page: sql.spec.ts.)
  await gen.getByRole('button', { name: /^進階/ }).click();
  await expect(gen.locator('a[href="/curriculum/generative-ai-capstone"]')).toHaveCount(1);
  expect((await page.request.get('/curriculum/generative-ai-capstone')).status()).toBe(200);
});

// Multi-archipelago v2 (P4): 色彩與無障礙實驗室 computes WCAG ratios as the learner types, and its fix passes.
test('色彩與無障礙實驗室：輸入顏色即時判定 AA／AAA，套用建議色後通過', async ({ page }) => {
  await page.goto('/learn/color-contrast');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('色彩與無障礙實驗室');
  const verdict = page.locator('[aria-live="polite"]');
  await expect(verdict).toContainText('對比率 2.67：1');
  await expect(verdict).toContainText('AA 未通過');
  const text = page.getByRole('textbox', { name: '文字顏色', exact: true });
  await text.fill('#767676');
  await expect(verdict).toContainText('對比率 4.54：1');
  await expect(verdict).toContainText('AA 通過');
  await text.fill('#9e9e9e');
  await page.getByRole('button', { name: /^套用 #/ }).first().click();
  await expect(verdict).toContainText('AA 通過');
  // Large text: 24px passes AA at 3:1.
  await text.fill('#949494');
  await page.getByRole('slider', { name: /^字級/ }).fill('24');
  await expect(verdict).toContainText('大型文字');
  await expect(verdict).toContainText('AA 通過');
  // The lessons that will use it are listed as planned, never linked.
  // UI-2b: UI08 and UI09 (written on web-code pages) are published and linked; UI10 and UI13 stay planned, unlinked text.
  // UI-3: UI10 (a case-analysis lesson on the contrast query) is published and linked too; UI13 stays planned, unlinked.
  // UI-4: UI13 (dark mode and theming) is published and linked too: all four lessons are links, none is planned.
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  await expect(lessons.getByText('UI13')).toBeVisible();
  await expect(lessons.getByText('UI08')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /色彩基礎/ })).toHaveAttribute('href', '/curriculum/color-fundamentals');
  await expect(lessons.getByRole('link', { name: /色彩系統與語意色/ })).toHaveAttribute('href', '/curriculum/color-systems-and-semantic-colors');
  await expect(lessons.getByRole('link', { name: /對比與可讀性/ })).toHaveAttribute('href', '/curriculum/contrast-and-readability');
  await expect(lessons.getByRole('link', { name: /深色模式與主題/ })).toHaveAttribute('href', '/curriculum/dark-mode-and-theming');
  await expect(lessons.getByRole('link')).toHaveCount(4);
  await expect(lessons.locator('[data-status]')).toHaveCount(4);
  await expect(lessons.locator('[data-status="planned"]')).toHaveCount(0);
});

// P7: Linux Terminal Simulator. Commands run on a virtual file system in the page; a task completes from the result,
// permissions are enforced for the non-root learner, and a reset restores the starting machine.
test('Linux Terminal Simulator：指令改變虛擬檔案系統、任務依結果完成、權限有效、可重設', async ({ page }) => {
  await page.goto('/learn/linux-terminal');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Linux Terminal Simulator');
  const input = page.getByRole('textbox', { name: /^輸入指令/ });
  const screen = page.getByRole('log', { name: '終端機輸出' });
  const tasks = page.getByRole('region', { name: /完成 \d+／7/ });
  await expect(tasks.getByRole('heading', { level: 2 })).toContainText('完成 0／7');
  await input.fill('mkdir projects');
  await input.press('Enter');
  await input.fill('cd projects');
  await input.press('Enter');
  await expect(input).toHaveAccessibleName('輸入指令（目前位置 ~/projects）');
  await input.fill('echo "hello" > notes.txt');
  await input.press('Enter');
  await input.fill('cat notes.txt');
  await input.press('Enter');
  await expect(screen).toContainText('hello');
  await expect(tasks.getByRole('heading', { level: 2 })).toContainText('完成 2／7');
  await input.fill('cat /etc/shadow');
  await input.press('Enter');
  await expect(screen).toContainText('cat: /etc/shadow: Permission denied');
  await input.fill('ls | grep a');
  await input.press('Enter');
  await expect(screen).toContainText('不支援');
  // History: ↑ brings the last command back.
  await input.press('ArrowUp');
  await expect(input).toHaveValue('ls | grep a');
  await page.getByRole('button', { name: '重設環境' }).click();
  await expect(tasks.getByRole('heading', { level: 2 })).toContainText('完成 0／7');
  await expect(page.getByLabel('家目錄的檔案樹，含權限與目前位置')).not.toContainText('projects');
  // The lessons that use it: LNX-1 published LNX02, now a link to its page; the planned ones stay unlinked text.
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  await expect(lessons.getByText('LNX02')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /終端機與 Shell 基礎/ })).toHaveAttribute('href', '/curriculum/terminal-and-shell-basics');
  for (const href of await lessons.getByRole('link').evaluateAll(links => links.map(a => a.getAttribute('href') ?? '')))
    expect((await page.request.get(href)).status(), href).toBe(200);
});

// R6: AI 人工智慧群島 has a way in from the home map, /curriculum and the sidebar; its overview shows the seven islands
// under their three groups, every one open since AG-1, and links to no lesson page directly.
test('AI 群島入口：首頁「更多學習群島」→ 群島總覽，七座島三個主題，全部開放；側欄標示目前群島', async ({ page }, info) => {
  const phone = info.project.name.startsWith('mobile');
  await page.goto('/');
  if (P9) {
    // P9.8b: in a build with LOGIC_ISLAND_P9_PROTOTYPE=1, / is the P9 world overview, whose guide is the home page's way
    // in to each archipelago (its P9 region page); the archipelago overview below is the same page in both builds.
    const entry = page.locator('[data-region-entry="ai"]');
    await expect(entry).toHaveAttribute('href', '/ai');
    await expect(entry).toContainText('AI 人工智慧群島');
    await page.goto('/regions/ai');
  } else {
    const more = page.getByRole('navigation', { name: '更多學習群島' });
    if (!await more.isVisible()) await page.getByRole('button', { name: /清單/ }).first().click();
    await expect(more.getByRole('link')).toHaveCount(5); // every region: cs has islands that are not on the map
    // AIF-1 (2026-11-22): the AI foundations island opened its first five lessons; AIF-2 to AIF-5 the other fifteen.
    // LLM-1 opened LLM01–LLM03, GEN-1 GEN01–GEN02, OPS-1 OPS01–OPS04.
    await expect(more.getByRole('link', { name: /AI 人工智慧群島/ })).toContainText(`已開放 ${openInRegion('ai')}／160 堂`);
    await more.getByRole('link', { name: /AI 人工智慧群島/ }).click();
  }
  await expect(page).toHaveURL('/regions/ai');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AI 人工智慧群島');
  const main = page.locator('main');
  for (const group of ['AI 原理與模型', '生成式 AI 與大型語言模型', 'AI 應用與系統工程']) await expect(main.getByRole('heading', { level: 2, name: new RegExp(`^${group}`) })).toBeVisible();
  await expect(main.locator('article')).toHaveCount(7);
  // AIF-5: the complete island's card says 已開放 (部分開放 before AIF20) and leads to its syllabus. No card links a lesson page directly.
  await expect(main.getByRole('article', { name: /AI 基礎島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /AI 基礎島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /AI 基礎島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-ai-foundations');
  // LLM-4d: 大型語言模型島 is complete with its 25 lessons, so its card says 已開放 (部分開放 from LLM-1 until LLM25) and leads to its syllabus, with no folded outline.
  await expect(main.getByRole('article', { name: /大型語言模型島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /大型語言模型島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /大型語言模型島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-large-language-models');
  await expect(main.getByRole('article', { name: /大型語言模型島/ }).getByRole('link')).toContainText(`${openOn('large-language-models')} 堂已開放`);
  await expect(main.getByRole('article', { name: /大型語言模型島/ }).locator('details')).toHaveCount(0);
  // GEN-9: 生成式 AI 島 is complete with its 20 lessons (部分開放 from GEN-1 until GEN20).
  await expect(main.getByRole('article', { name: /生成式 AI 島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /生成式 AI 島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /生成式 AI 島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-generative-ai');
  await expect(main.getByRole('article', { name: /生成式 AI 島/ }).getByRole('link')).toContainText(`${openOn('generative-ai')} 堂已開放`);
  await expect(main.getByRole('article', { name: /生成式 AI 島/ }).locator('details')).toHaveCount(0);
  // AG-6: AI 代理島, the last one to open, is complete with its 25 lessons. OPS-17: AI 工程與 MLOps 島 is complete with its 20 lessons (部分開放 from OPS-1 until OPS20).
  await expect(main.getByRole('article', { name: /AI 代理島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /AI 代理島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /AI 代理島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-ai-agents');
  await expect(main.getByRole('article', { name: /AI 代理島/ }).getByRole('link')).toContainText(`${openOn('ai-agents')} 堂已開放`);
  await expect(main.getByRole('article', { name: /AI 代理島/ }).locator('details')).toHaveCount(0);
  await expect(main.getByRole('article', { name: /AI 工程與 MLOps 島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /AI 工程與 MLOps 島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /AI 工程與 MLOps 島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-ai-engineering');
  await expect(main.getByRole('article', { name: /AI 工程與 MLOps 島/ }).getByRole('link')).toContainText(`${openOn('ai-engineering')} 堂已開放`);
  await expect(main.getByRole('article', { name: /AI 工程與 MLOps 島/ }).locator('details')).toHaveCount(0);
  // ML-7c: 機器學習島 is complete with its 25 lessons, so its card says 已開放 (部分開放 from ML-1 until ML25).
  await expect(main.getByRole('article', { name: /機器學習島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /機器學習島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /機器學習島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-machine-learning');
  await expect(main.getByRole('article', { name: /機器學習島/ }).getByRole('link')).toContainText(`${openOn('machine-learning')} 堂已開放`);
  await expect(main.getByRole('article', { name: /機器學習島/ }).locator('details')).toHaveCount(0);
  // DL-6d: 深度學習島 is complete with its 25 lessons, the same way (部分開放 from DL-1 until DL25).
  await expect(main.getByRole('article', { name: /深度學習島/ })).toContainText('已開放');
  await expect(main.getByRole('article', { name: /深度學習島/ })).not.toContainText('部分開放');
  await expect(main.getByRole('article', { name: /深度學習島/ }).getByRole('link')).toHaveAttribute('href', '/curriculum#island-deep-learning');
  await expect(main.getByRole('article', { name: /深度學習島/ }).getByRole('link')).toContainText(`${openOn('deep-learning')} 堂已開放`);
  await expect(main.getByRole('article', { name: /深度學習島/ }).locator('details')).toHaveCount(0);
  // No card says 規劃中 any more; what a planned one says is checked in tests/outline-island-dom.test.tsx.
  await expect(main.locator('article > div:first-child').getByText('規劃中', { exact: true })).toHaveCount(0);
  await expect(main.locator('article details')).toHaveCount(0);
  await expect(main.locator('a[href^="/curriculum/"]')).toHaveCount(0);
  // The learning paths through the region, path J (AI 架構) among them: since batch 168 every lesson of the three is open.
  const paths = main.locator('section[aria-labelledby="region-paths"] li');
  await expect(paths).toHaveCount(3);
  // A path's length is lessons to take, never lessons written: the open and planned counts are spelled out (R7).
  // SA-1: path J leads through SA01, SA04 and SA05 too (23 → 26 open).
  await expect(paths.filter({ hasText: 'AI 架構' })).toContainText(pathLine('J-ai-architecture', 66));
  // GEN-1: path E (AI 研究) leads through GEN01 and GEN02, so both count as open (60 → 62).
  await expect(paths.filter({ hasText: 'AI 研究' })).toContainText(pathLine('E-ai-research', 142));
  await page.goto('/regions/web');
  await expect(page.locator('section[aria-labelledby="region-paths"] li')).toHaveText([/前端工程.*路線共 62 堂 · 已開放 62 堂/]); // FE-2: + FE04–FE07; FE-3: + FE08–FE09; FE-4: + FE10–FE13; FE-5: + FE14–FE15
  // FE-5: every island of the web region is complete, so path G has nothing planned and the region says 已開放 instead of 部分開放.
  await expect(page.locator('section[aria-labelledby="region-paths"] li')).not.toContainText('規劃中');
  await expect(page.locator('h1 + p em')).toHaveText('已開放');
  await page.goto('/regions/ai');
  await expect(page.getByRole('navigation', { name: '麵包屑' })).toHaveText(/探索群島.*五大群島.*AI 人工智慧群島/);
  const sidebar = page.locator('#site-sidebar');
  if (phone) { await page.getByRole('button', { name: '選單' }).click(); await expect(sidebar).toBeVisible(); }
  // V1.0.1: beside a region the sidebar lists that region alone, its three groups open, every island a way in.
  const tree = sidebar.getByRole('navigation', { name: 'AI 人工智慧群島目錄' });
  await expect(tree.getByRole('button', { expanded: true })).toHaveCount(3);
  await expect(tree.locator('a[href^="/curriculum#island-"]')).toHaveCount(7);
  await expect(tree.locator('a[aria-current="page"]')).toHaveAttribute('href', '/regions/ai');
  if (phone) { await page.keyboard.press('Escape'); await expect(sidebar).toBeHidden(); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // /curriculum leads there too, and an unknown region is a 404.
  await page.goto('/curriculum');
  await expect(page.locator('#region-ai').getByRole('link', { name: 'AI 人工智慧群島總覽' })).toHaveAttribute('href', '/regions/ai');
  expect((await page.request.get('/regions/labs')).status()).toBe(404);
});

// P6 added 系統與雲端工程群島 (six islands, no navigation groups). LNX-1 to LNX-5 opened Linux 系統島 (15 of 15), SRV-1 to
// SRV-5 網路與伺服器島 (14 of 14), DKR-1 to DKR-6 Docker 容器島 (15 of 15) and CICD-1 DevOps 與 CI/CD 島 (CICD01 of 15):
// 59 of the region's 89 lessons (CICD-2: CICD02 too; CICD-3: CICD03–CICD05; CICD-4: CICD06–CICD08; CICD-5: CICD09–CICD11; CICD-6: CICD12–CICD14; CICD-7: CICD15, the island complete).
// KUB-1 opened Kubernetes 與可靠性工程島 with KUB01–KUB04: 63 of 89 (KUB-2: KUB05–KUB07, 66 of 89; KUB-3: KUB08–KUB10, 69 of 89; KUB-4: KUB11–KUB14, 73 of 89; KUB-5: KUB15, 74 of 89, the island complete).
// CLD-1 opened 雲端基礎設施島 with CLD01–CLD02: every island of the region open. CLD-2: + CLD03–CLD05. CLD-6: + CLD15, the region complete (89 of 89).
test(`系統與雲端工程群島：首頁「更多學習群島」已開放 ${openInRegion('sys')}／89 堂，群島總覽六座島，Linux 系統島、網路與伺服器島、Docker 容器島、DevOps 與 CI/CD 島、Kubernetes 與可靠性工程島與雲端基礎設施島全部開放；側欄 Docker 容器島、DevOps 與 CI/CD 島與 Kubernetes 與可靠性工程島各 15 堂可點`, async ({ page }, info) => {
  const phone = info.project.name.startsWith('mobile');
  if (!P9) {
    await page.goto('/');
    const more = page.getByRole('navigation', { name: '更多學習群島' });
    if (!await more.isVisible()) await page.getByRole('button', { name: /清單/ }).first().click();
    await expect(more.getByRole('link', { name: /系統與雲端工程群島/ })).toContainText(`6 座主題島 · 已開放 ${openInRegion('sys')}／89 堂`);
  }
  await page.goto('/regions/sys');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('系統與雲端工程群島');
  const main = page.locator('main');
  await expect(main.locator('header').first()).toContainText(`${openInRegion('sys')} 堂已開放`);
  await expect(main.locator('article')).toHaveCount(6);
  // The complete islands say 已開放 and lead to their syllabus (DKR-6: Docker 容器島 too, 15 of 15; CICD-7: DevOps 與 CI/CD 島, 15 of 15; KUB-5: Kubernetes 與可靠性工程島, 15 of 15).
  for (const [name, id, open] of [[/Linux 系統島/, 'linux-systems', 15], [/網路與伺服器島/, 'network-servers', 14], [/Docker 容器島/, 'docker-containers', 15], [/DevOps 與 CI\/CD 島/, 'devops-cicd', 15], [/Kubernetes 與可靠性工程島/, 'kubernetes-reliability', 15], [/雲端基礎設施島/, 'cloud-infrastructure', 15]] as const) {
    const card = main.getByRole('article', { name });
    await expect(card).toContainText('已開放');
    await expect(card).not.toContainText('部分開放');
    await expect(card.getByRole('link')).toHaveAttribute('href', `/curriculum#island-${id}`);
    await expect(card.getByRole('link')).toContainText(`${open} 堂已開放`);
  }
  await expect(main.getByRole('article', { name: /Docker 容器島/ }).locator('details')).toHaveCount(0);
  await expect(main.getByRole('article', { name: /DevOps 與 CI\/CD 島/ }).locator('details')).toHaveCount(0);
  await expect(main.getByRole('article', { name: /Kubernetes 與可靠性工程島/ }).locator('details')).toHaveCount(0);
  // CLD-1: 雲端基礎設施島 is open with 2 of its 15 lessons (CLD-2: 5; CLD-3a: 7; CLD-3b: 8; CLD-4: 10; CLD-5: 11, then 13; CLD-6: 14, then all 15): in the
  // loop above; no island of the region is planned any more, and none is 部分開放.
  await expect(main.locator('article').filter({ hasText: '部分開放' })).toHaveCount(0);
  await expect(main.locator('article > div:first-child').getByText('規劃中', { exact: true })).toHaveCount(0);
  await expect(main.locator('article details')).toHaveCount(0);
  await expect(main.locator('a[href^="/curriculum/"]')).toHaveCount(0);
  // Paths K, L and M lead mostly through the region; CICD01 is on all three (K 48 → 49, L 36 → 37, M 29 → 30 open; CICD-2: CICD02 too, K 50, L 38, M 31; CICD-3: CICD03–CICD04, K 52, L 40, M 33; CICD-4: CICD06–CICD07, K 54, L 42, M 35; CICD-5: CICD09 on all three, CICD11 on L, CICD10 on M: K 55, L 44, M 37; CICD-6: CICD12 on L, L 45; KUB-1: KUB01–KUB04 on L and M, not K: K 55, L 49, M 41; KUB-2: KUB05 on L only: L 50; KUB-3: KUB08–KUB10 are on none of them; KUB-4: KUB11 on M, KUB12 and KUB13 on L, KUB14 on none: L 52, M 42; KUB-5: KUB15 is on none of them).
  const paths = main.locator('section[aria-labelledby="region-paths"] li');
  await expect(paths).toHaveCount(3);
  await expect(paths.filter({ hasText: '全端部署' })).toContainText(pathLine('K-fullstack-deployment', 62)); // FE-1: + FE01; FE-2: + FE05, FE06; FE-4: + FE10; CLD-1: + CLD01, CLD02; CLD-2: + CLD03 (all open)
  await expect(paths.filter({ hasText: '全端部署' })).not.toContainText('規劃中'); // CLD-2: fully open, so no planned tail
  await expect(paths.filter({ hasText: 'AI 基礎設施' })).toContainText(pathLine('L-ai-infrastructure', 60)); // SA-1: + SA01; OPS-1: + OPS01, OPS02; CLD-1: + CLD01, CLD02; CLD-2: + one of CLD03
  await expect(paths.filter({ hasText: 'AI 基礎設施' })).not.toContainText('規劃中'); // LLM-2c: + LLM09, fully open, so no planned tail
  await expect(paths.filter({ hasText: '雲端與 DevOps 基礎' })).toContainText(pathLine('M-cloud-devops-foundations', 48)); // CLD-1: + CLD01, CLD02; CLD-2: + two of CLD03–CLD05; CLD-4: + CLD09, CLD10 (all open)
  await expect(paths.filter({ hasText: '雲端與 DevOps 基礎' })).not.toContainText('規劃中'); // CLD-4: fully open, so no planned tail
  // The whole tree is beside the whole curriculum (V1.0.1): there the region says its open count of 89 堂 and Docker 容器島 15 堂; all fifteen lessons are links under 入門, 中級 and 進階, no disabled row.
  await page.goto('/curriculum');
  const sidebar = page.locator('#site-sidebar');
  if (phone) { await page.getByRole('button', { name: '選單' }).click(); await expect(sidebar).toBeVisible(); }
  const tree = sidebar.getByRole('navigation', { name: '學習群島目錄' });
  await tree.getByRole('button', { name: /^系統與雲端工程群島/ }).click();
  await expect(tree.getByRole('button', { name: /^系統與雲端工程群島/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(tree.getByRole('button', { name: /^系統與雲端工程群島/ })).toContainText(`${openInRegion('sys')}／89 堂`);
  const dockerButton = tree.getByRole('button', { name: /^Docker 容器島/ });
  // A complete island's button shows its lesson count alone (15 堂), as Linux 系統島 and 網路與伺服器島 do.
  await expect(dockerButton).toContainText('15 堂');
  await expect(dockerButton).not.toContainText('／');
  await dockerButton.click();
  const dkr = tree.locator(`#${await dockerButton.getAttribute('aria-controls')}`);
  await expect(dkr.locator('[aria-disabled="true"]')).toHaveCount(0);
  await dkr.getByRole('button', { name: /^入門/ }).click();
  await dkr.getByRole('button', { name: /^中級/ }).click();
  await dkr.getByRole('button', { name: /^進階/ }).click();
  await expect(dkr.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'docker-containers')) await expect(dkr.locator(`a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  // CICD-7: DevOps 與 CI/CD 島 is complete: its button shows 15 堂 alone; all fifteen lessons are links under 入門, 中級 and 進階, no disabled row.
  const devopsButton = tree.getByRole('button', { name: /^DevOps 與 CI\/CD 島/ });
  await expect(devopsButton).toContainText('15 堂');
  await expect(devopsButton).not.toContainText('／');
  await devopsButton.click();
  const cicd = tree.locator(`#${await devopsButton.getAttribute('aria-controls')}`);
  await expect(cicd.locator('[aria-disabled="true"]')).toHaveCount(0);
  await cicd.getByRole('button', { name: /^入門/ }).click();
  await cicd.getByRole('button', { name: /^中級/ }).click();
  await cicd.getByRole('button', { name: /^進階/ }).click();
  await expect(cicd.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'devops-cicd')) await expect(cicd.locator(`a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  // KUB-5: Kubernetes 與可靠性工程島 is complete: its button shows 15 堂 alone; KUB01–KUB06, KUB09, KUB11 and KUB12 are links under 中級, KUB07, KUB08, KUB10 and KUB13–KUB15 under 進階, no disabled row.
  const kubeButton = tree.getByRole('button', { name: /^Kubernetes 與可靠性工程島/ });
  await expect(kubeButton).toContainText('15 堂');
  await expect(kubeButton).not.toContainText('／');
  await kubeButton.click();
  const kub = tree.locator(`#${await kubeButton.getAttribute('aria-controls')}`);
  await expect(kub.locator('[aria-disabled="true"]')).toHaveCount(0);
  await kub.getByRole('button', { name: /^中級/ }).click();
  await kub.getByRole('button', { name: /^進階/ }).click();
  await expect(kub.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'kubernetes-reliability')) await expect(kub.locator(`a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  if (phone) { await page.keyboard.press('Escape'); await expect(sidebar).toBeHidden(); }
});

// R7: Flexbox Playground — the preview is a real flex container that follows the controls, and the CSS matches it.
test('Flexbox Playground：調整屬性後預覽與 CSS 同步，預設版面可一鍵套用，已發布的課程是連結', async ({ page }) => {
  await page.goto('/learn/flexbox-playground');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flexbox Playground');
  const preview = page.getByTestId('flex-preview'), css = page.locator('pre code');
  await expect(preview.locator('> div')).toHaveCount(4);
  await page.getByLabel('justify-content').selectOption('space-between');
  await page.getByLabel('align-items').selectOption('center');
  await expect(preview).toHaveCSS('justify-content', 'space-between');
  await expect(css).toContainText('justify-content: space-between;');
  await expect(css).toContainText('align-items: center;');
  // The reading list (the copy button has its own status region, R8).
  await expect(page.locator('ul[aria-live="polite"]')).toContainText('頭尾貼齊');
  await page.getByLabel('flex-direction').selectOption('column');
  await expect(preview).toHaveCSS('flex-direction', 'column');
  await expect(page.locator('ul[aria-live="polite"]')).toContainText('主軸是垂直方向');
  await page.getByRole('button', { name: '卡片換行' }).click();
  await expect(preview.locator('> div')).toHaveCount(7);
  await expect(css).toContainText('flex-wrap: wrap;');
  await page.getByLabel('flex-grow: 1 的項目').selectOption('2');
  await expect(preview.locator('> div').nth(1)).toHaveCSS('flex-grow', '1');
  await expect(css).toContainText('.item:nth-child(2)');
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  // RWD-1: RWD03 and RWD04 are published (as web-code lessons); the lab links to them.
  await expect(lessons.getByText('RWD03')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /Flexbox 基礎/ })).toHaveAttribute('href', '/curriculum/flexbox-basics');
  await expect(lessons.getByRole('link', { name: /Flexbox 進階/ })).toHaveAttribute('href', '/curriculum/flexbox-advanced');
  await expect(lessons.locator('a')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

// R8.1: CSS Grid Playground — typed tracks reach the real grid only when valid; placements and presets follow.
test('CSS Grid Playground：輸入軌道與位置即時套用到真實格線，錯誤值標示且不套用，預設版面與 CSS 同步', async ({ page }) => {
  await page.goto('/learn/css-grid-playground');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CSS Grid Playground');
  const preview = page.getByTestId('grid-preview'), css = page.locator('pre code'), cols = page.getByLabel('grid-template-columns');
  await expect(preview.locator('> div')).toHaveCount(6);
  await cols.fill('200px 1fr');
  await expect(preview).toHaveCSS('grid-template-columns', /^200px \d+(\.\d+)?px$/);
  await expect(css).toContainText('grid-template-columns: 200px 1fr;');
  // A half-typed value is flagged and the last valid one stays applied.
  await cols.fill('200px 1f');
  await expect(cols).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('看不懂這個值')).toBeVisible();
  await expect(css).toContainText('grid-template-columns: 200px 1fr;');
  await cols.fill('repeat(3, 1fr)');
  await expect(cols).toHaveAttribute('aria-invalid', 'false');
  await page.getByLabel('grid-column').fill('span 2');
  await expect(preview.locator('> div').first()).toHaveCSS('grid-column-start', 'span 2');
  await expect(css).toContainText('.item:nth-child(1) {\n  grid-column: span 2;');
  await page.getByRole('button', { name: 'Dashboard' }).click();
  await expect(css).toContainText('grid-template-rows: auto 1fr 1fr;');
  await expect(preview.locator('> div').first()).toHaveCSS('grid-column-end', '-1');
  await expect(page.locator('ul[aria-live="polite"]')).toContainText('第 2 個項目：列從第 2 條線到第 4 條線');
  await page.getByRole('checkbox', { name: '列與欄分開設定間距' }).check();
  await page.getByRole('slider').nth(1).fill('24');
  await expect(css).toContainText('column-gap: 24px;');
  // 複製 CSS puts exactly the shown code on the clipboard, and says so.
  // Reading it back needs Playwright's clipboard permissions, which only Chromium has (e2e/browser-input.ts).
  const readBack = engineOf(page) === 'chromium';
  if (readBack) await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: '複製 CSS' }).click();
  await expect(page.getByRole('status')).toHaveText('已複製到剪貼簿。');
  if (readBack) expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await css.textContent());
  else notCovered(page, 'reading the copied CSS back from the clipboard (clipboard permissions are Chromium-only in Playwright)');
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  // RWD-2: RWD05 and RWD06 are published and linked; the planned UI lesson stays unlinked text.
  // UI-2a: that UI lesson, UI05 (版面格線與對齊), is published too: the lab's three lessons are all links.
  await expect(lessons.getByText('RWD05')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /CSS Grid 基礎/ })).toHaveAttribute('href', '/curriculum/css-grid-basics');
  await expect(lessons.getByText('UI05')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /版面格線與對齊/ })).toHaveAttribute('href', '/curriculum/layout-grids-and-alignment');
  await expect(lessons.locator('a')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

// R8.2: Responsive Layout Simulator — the frame is really that wide, so the browser applies the media queries.
test('Responsive Layout Simulator：預覽框以真實寬度套用媒體查詢，斷點可調，頁面不水平溢出', async ({ page }) => {
  await page.goto('/learn/responsive-layout');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Responsive Layout Simulator');
  const frame = page.frameLocator('[data-testid="rwd-frame"]'), queries = page.getByRole('list', { name: '媒體查詢' }).getByRole('listitem');
  const columns = async () => (await frame.locator('.cards').evaluate(e => getComputedStyle(e).gridTemplateColumns)).split(' ').length;
  // Mobile: base rules only, one column.
  await expect(page.getByTestId('rwd-frame')).toHaveAttribute('title', /寬 375px/);
  expect(await frame.locator('.page').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBe(1);
  expect(await columns()).toBe(1);
  await expect(queries).toHaveText([/768px.*未套用/, /1024px.*未套用/]);
  // Tablet: min-width 768 applies (inclusive), two columns.
  await page.getByRole('button', { name: /^Tablet/ }).click();
  await expect(page.getByRole('button', { name: /^Tablet/ })).toHaveAttribute('aria-pressed', 'true');
  // The frame's viewport is exactly the width shown (a border once made it 2px narrower, just under the breakpoint).
  await expect.poll(() => frame.locator('html').evaluate(() => innerWidth)).toBe(768);
  await expect.poll(columns).toBe(2);
  await expect(queries).toHaveText([/768px.*套用中/, /1024px.*未套用/]);
  // Desktop: the page has three columns and the cards three.
  await page.getByRole('button', { name: /^Desktop/ }).click();
  await expect.poll(() => frame.locator('.page').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBe(3);
  // A custom width just under a moved breakpoint falls back to the tier below.
  await page.getByRole('slider', { name: /平板斷點/ }).fill('800');
  await page.getByLabel('自訂寬度（px）').fill('799');
  await expect.poll(columns).toBe(1);
  await expect(page.locator('pre code')).toContainText('@media (min-width: 800px)');
  await expect(page.locator('ul[aria-live="polite"]')).toContainText('視窗寬度 799px：手機');
  // Card layout at 1280: four columns.
  await page.getByRole('button', { name: '卡片列表' }).click();
  await page.getByRole('button', { name: /^Desktop/ }).click();
  await expect.poll(columns).toBe(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  // RWD-1: RWD01 and RWD02 are published and linked; the lessons still planned stay unlinked text.
  await expect(lessons.getByText('RWD01')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /響應式原則與行動優先/ })).toHaveAttribute('href', '/curriculum/responsive-principles-mobile-first');
  // RWD-2: RWD07 and RWD08 are published too; RWD-3: RWD09 and RWD10. (MOB-2 published the MOB lesson as well.)
  await expect(lessons.locator('a')).toHaveCount(7); // MOB-2: MOB06 is published too
  await expect(lessons.getByRole('link', { name: /Media Query 與斷點策略/ })).toHaveAttribute('href', '/curriculum/media-queries-and-breakpoints');
  await expect(lessons.getByText('MOB06')).toBeVisible();
});

// R8.3: Mobile Navigation Simulator — four working patterns, operated by keyboard, with measured touch targets.
test('Mobile Navigation Simulator：四種模式可切換操作，鍵盤、焦點與 ARIA 正確，觸控目標實測至少 48px', async ({ page }) => {
  await page.goto('/learn/mobile-ux');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mobile Navigation Simulator');
  const phone = page.getByTestId('phone'), touch = page.getByText(/^觸控目標：/);
  // Bottom navigation: the current page is aria-current, not only a colour.
  const bottom = phone.getByRole('navigation', { name: '主要導覽' });
  await bottom.getByRole('button', { name: '課程' }).click();
  await expect(bottom.getByRole('button', { name: '課程' })).toHaveAttribute('aria-current', 'page');
  await expect(phone.getByRole('heading', { level: 3 })).toHaveText('課程');
  await expect(touch).toContainText('達到建議的 48×48');
  // Drawer: a modal that takes focus, keeps Tab inside, closes on Escape and gives focus back.
  await page.getByRole('button', { name: 'Navigation Drawer' }).click();
  const opener = phone.getByRole('button', { name: '導覽', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  const dialog = phone.getByRole('dialog', { name: '導覽', exact: true });
  await expect(dialog.getByRole('button', { name: '關閉導覽' })).toBeFocused();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: '關閉導覽' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: '我的' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await opener.click();
  await phone.getByRole('dialog').getByRole('button', { name: '搜尋' }).click();
  await expect(phone.getByRole('heading', { level: 3 })).toHaveText('搜尋');
  await expect(opener).toBeFocused();
  // Tabs: roving tabindex — arrows move selection and focus, Home and End jump.
  await page.getByRole('button', { name: 'Tabs', exact: true }).click();
  const tablist = phone.getByRole('tablist', { name: '課程分頁' });
  await tablist.getByRole('tab', { name: '課程內容' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tablist.getByRole('tab', { name: '討論' })).toBeFocused();
  await expect(tablist.getByRole('tab', { name: '討論' })).toHaveAttribute('aria-selected', 'true');
  await expect(phone.getByRole('tabpanel')).toHaveAccessibleName('討論');
  await page.keyboard.press('End');
  await expect(tablist.getByRole('tab', { name: '作業' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tablist.getByRole('tab', { name: '課程內容' })).toHaveAttribute('aria-selected', 'true');
  await expect(tablist.locator('[tabindex="0"]')).toHaveCount(1);
  // Hamburger: a disclosure that Escape collapses, returning focus to its button.
  await page.getByRole('button', { name: 'Hamburger Menu' }).click();
  const menuButton = phone.getByRole('button', { name: '選單' });
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await phone.getByRole('navigation', { name: '網站選單' }).getByRole('button', { name: '我的' }).focus();
  await page.keyboard.press('Escape');
  await expect(phone.getByRole('navigation', { name: '網站選單' })).toHaveCount(0);
  await expect(menuButton).toBeFocused();
  await expect(touch).toContainText('達到建議的 48×48');
  await expect(page.getByRole('heading', { name: /Hamburger Menu：什麼時候用/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const lessons = page.getByRole('region', { name: '使用這個實驗的課程' });
  // RWD-3: RWD11 is published and linked; the planned lessons stay unlinked text.
  await expect(lessons.getByText('MOB02')).toBeVisible();
  await expect(lessons.getByRole('link', { name: /響應式導覽與表格/ })).toHaveAttribute('href', '/curriculum/responsive-navigation-and-tables');
  // MOB-1: MOB02 and MOB03 are published and linked too.
  await expect(lessons.getByRole('link', { name: /行動 UI 模式/ })).toHaveAttribute('href', '/curriculum/mobile-ui-patterns');
  // IXD-2 (2026-12-08): IXD07 (導覽模式), outlined with this simulator, is published and linked too.
  await expect(lessons.getByRole('link', { name: '導覽模式', exact: true })).toHaveAttribute('href', '/curriculum/navigation-patterns');
  await expect(lessons.locator('a')).toHaveCount(4);
});
