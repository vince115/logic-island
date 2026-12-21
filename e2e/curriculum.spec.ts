import { test as base, expect, type Page } from '@playwright/test';
import { engineOf, isSiteConsoleError, isSitePageError, notCovered, requestsDone, trackNavigation } from './browser-input';
import { openLists } from './support/catalog';
import { curriculum, lessons } from '@/content/curriculum';
import { blanksOf, decisionBlanks, scenarioOf } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { decisionTableById } from '@/lib/case/query';
import type { CaseExercise } from '@/lib/case/types';
import { catalogCounts, catalogLessons, lessonsOfIsland, unopenedCount } from '@/content/world/catalog';
import { labRegistry } from '@/content/world/labs';

/*
 * Phase E.1 curriculum: the /curriculum directory, the five complete lessons (F01..F05) and the planned outlines, on
 * desktop and phone. Progress lives in localStorage, so each test starts from a fresh browser context.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    // WEB-1: a web-code lesson's pages run the learner's code in sandboxed frames (about:srcdoc); what such a page logs
    // (its own console.error, a blocked network resource) is the page's, not the site's. Outside Chromium, the engine's
    // own messages listed in e2e/browser-input.ts are recorded on the test, not counted.
    trackNavigation(page);
    page.on('console', message => { if (isSiteConsoleError(page, message)) errors.push(message.text()); });
    page.on('pageerror', error => { if (isSitePageError(page, error)) errors.push(error.message); });
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const phone = () => test.info().project.name.startsWith('mobile');
const COMPLETE = ['programs-and-algorithms', 'variables-and-types', 'input-and-output', 'operators-and-precedence', 'conditionals'];
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const quiz = (page: Page) => page.locator('#quiz');
/** E.3: the structures-island lessons written so far, and the visualization tests' pages. */
const STRUCTURE_PAGES = lessons.filter(l => l.islandId === 'structures' && l.lessonStatus === 'complete').map(l => l.slug);

// Phase F.1a: the database island's planned lessons are listed (規劃中, no link) next to its written ones.
const DB_PLANNED = lessonsOfIsland('databases').filter(l => l.lessonStatus === 'planned').length;
// Multi-archipelago v2: /curriculum lists every region. A planned lesson (of any region) is a list entry marked 規劃中
// with no link; planned islands and regions carry the same word outside the lesson lists, so the count is scoped to them.
const PLANNED = catalogLessons.filter(l => l.lessonStatus === 'planned').length;
const plannedEntries = (page: Page) => page.locator('main ol').getByText('規劃中', { exact: true });
// An island that is partly open links its published lessons and marks the rest 規劃中. How many are published is counted
// from the catalog (2026-12-09, CURRICULUM_COUNT_AUDIT): which lessons those are is pinned by the route snapshot and each
// island's own lesson-id tests, and the loops below check every published lesson's link. Island totals stay literal.
const openOn = (islandId: string) => catalogLessons.filter(l => l.islandId === islandId && l.lessonStatus === 'complete').length;

test('課綱目錄：二十九座島，F／D／A／PL／DB／CN／AIF 各 20 堂、Linux 系統島 15 堂、網路與伺服器島 14 堂、網頁基礎島 15 堂、響應式設計島 12 堂、行動應用島 13 堂、Docker 容器島 15 堂、DevOps 與 CI/CD 島 15 堂、Kubernetes 與可靠性工程島 15 堂全部可點，機器學習島 25 堂、深度學習島 25 堂、大型語言模型島 25 堂、生成式 AI 島 20 堂、前端開發島 15 堂、系統分析與設計島 20 堂、管理資訊系統島 20 堂、UI 設計島 15 堂、UX 研究島 15 堂與互動設計島 14 堂中已開放的可點、其餘標示規劃中', async ({ page }) => {
  await page.goto('/curriculum');
  // Course production added 程式語言島 in five batches (PL01–PL20, all written by batch 5), 計算機網路島 from CN-1 and
  // AI 基礎島 from AIF-1, Linux 系統島 from LNX-1, 網路與伺服器島 from SRV-1, 大型語言模型島 from LLM-1, 生成式 AI 島 from
  // GEN-1, 網頁基礎島 from WEB-1, 響應式設計島 from RWD-1, 行動應用島 from MOB-1 (all 13 written since MOB-3), Docker 容器島 from DKR-1 (all 15 written since DKR-6), DevOps 與 CI/CD 島
  // from CICD-1 (all 15 written since CICD-7) and Kubernetes 與可靠性工程島 from KUB-1 (all 15 written since KUB-5) and 前端開發島 from FE-1 (unwritten lessons are listed 規劃中).
  // SA-1: 系統分析與設計島 joins with SA01–SA05, the nineteenth island. MIS-1: 管理資訊系統島 joins with MIS01–MIS03, the twentieth.
  // UI-1: UI 設計島 joins with UI01–UI04, the twenty-first (the design region's first).
  // IXD-1a: 互動設計島 joins with IXD01–IXD03, the twenty-second (the design region's second).
  // OPS-1: AI 工程與 MLOps 島 joins with OPS01–OPS04, the twenty-third (the ai region's fourth open island).
  // DSY-1: 設計系統島 joins with DSY01–DSY03 (the design region's third open island); CLD-1: 雲端基礎設施島 with CLD01–CLD02
  // (the systems region's sixth: every island of the region open). Twenty-five islands.
  // ML-1: 機器學習島 joins with ML01–ML04 (the ai region's fifth open island), the twenty-sixth.
  // UX-1: UX 研究島 joins with UX01–UX04 (every island of the design region open), the twenty-seventh.
  // DL-1: 深度學習島 joins with DL01–DL03 (the ai region's sixth open island), the twenty-eighth.
  // AG-1: AI 代理島 joins with AG01, AG02 (every island of every region open), the twenty-ninth and last.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${lessons.length} 堂課，二十九座島。`);
  await openLists(page);
  for (const island of ['基礎程式島', '資料結構島', '演算法島', '程式語言島', '資料庫應用島', '計算機網路島', 'AI 基礎島']) {
    const list = page.getByRole('region', { name: new RegExp(island) }).getByRole('listitem');
    await expect(list, island).toHaveCount(20);
  }
  // LNX-1 to LNX-5: Linux 系統島 lists its 15 lessons, all written since LNX-5.
  await expect(page.getByRole('region', { name: /Linux 系統島/ }).getByRole('listitem')).toHaveCount(15);
  // SRV-1 to SRV-5: 網路與伺服器島 lists its 14 lessons, all written since SRV-5.
  await expect(page.getByRole('region', { name: /網路與伺服器島/ }).getByRole('listitem')).toHaveCount(14);
  // ML-1: 機器學習島 lists its 25 lessons: the published ones (ML01–ML04 at ML-1) are links, the rest are marked 規劃中.
  const ml = page.getByRole('region', { name: /機器學習島/ });
  await expect(ml.getByRole('listitem')).toHaveCount(25);
  await expect(ml.locator('ol a')).toHaveCount(openOn('machine-learning'));
  for (const l of lessons.filter(l => l.islandId === 'machine-learning')) await expect(ml.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ml.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(25 - openOn('machine-learning'));
  // DL-1: 深度學習島 lists its 25 lessons the same way (all of them links since DL-6d).
  const dl = page.getByRole('region', { name: /深度學習島/ });
  await expect(dl.getByRole('listitem')).toHaveCount(25);
  await expect(dl.locator('ol a')).toHaveCount(openOn('deep-learning'));
  for (const l of lessons.filter(l => l.islandId === 'deep-learning')) await expect(dl.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(dl.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(25 - openOn('deep-learning'));
  // LLM-1: 大型語言模型島 lists its 25 lessons: the published ones (LLM01–LLM25 since LLM-4d) are links, the others are marked 規劃中 and not linked.
  const llm = page.getByRole('region', { name: /大型語言模型島/ });
  await expect(llm.getByRole('listitem')).toHaveCount(25);
  await expect(llm.locator('ol a')).toHaveCount(openOn('large-language-models'));
  for (const l of lessons.filter(l => l.islandId === 'large-language-models')) await expect(llm.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(llm.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(25 - openOn('large-language-models'));
  // GEN-1: 生成式 AI 島 lists its 20 lessons: GEN01–GEN05 are links since GEN-2, GEN06–GEN08 since GEN-3, GEN09–GEN12 since GEN-4, the rest are marked 規劃中 and not linked.
  const gen = page.getByRole('region', { name: /生成式 AI 島/ });
  await expect(gen.getByRole('listitem')).toHaveCount(20);
  await expect(gen.locator('ol a')).toHaveCount(openOn('generative-ai'));
  for (const l of lessons.filter(l => l.islandId === 'generative-ai')) await expect(gen.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(gen.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(20 - openOn('generative-ai'));
  // AG-1: AI 代理島 lists its 25 lessons the same way.
  const ag = page.getByRole('region', { name: /AI 代理島/ });
  await expect(ag.getByRole('listitem')).toHaveCount(25);
  await expect(ag.locator('ol a')).toHaveCount(openOn('ai-agents'));
  for (const l of lessons.filter(l => l.islandId === 'ai-agents')) await expect(ag.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ag.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(25 - openOn('ai-agents'));
  // CLD-1: 雲端基礎設施島 lists its 15 lessons: the published ones (CLD01–CLD02 at CLD-1, CLD01–CLD05 at CLD-2, CLD01–CLD07 at CLD-3a, + CLD08 at CLD-3b, CLD09–CLD10 at CLD-4, CLD11–CLD13 at CLD-5, CLD14–CLD15 at CLD-6, counted from the catalog) are links,
  // the rest are marked 規劃中 and not linked.
  const cld = page.getByRole('region', { name: /雲端基礎設施島/ });
  await expect(cld.getByRole('listitem')).toHaveCount(15);
  await expect(cld.locator('ol a')).toHaveCount(openOn('cloud-infrastructure'));
  for (const l of lessons.filter(l => l.islandId === 'cloud-infrastructure')) await expect(cld.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(cld.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(15 - openOn('cloud-infrastructure'));
  // OPS-1: AI 工程與 MLOps 島 lists its 20 lessons: the published ones (OPS01–OPS20 since OPS-17) are links, the others are marked 規劃中 and not linked.
  const ops = page.getByRole('region', { name: /AI 工程與 MLOps 島/ });
  await expect(ops.getByRole('listitem')).toHaveCount(20);
  await expect(ops.locator('ol a')).toHaveCount(openOn('ai-engineering'));
  for (const l of lessons.filter(l => l.islandId === 'ai-engineering')) await expect(ops.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ops.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(20 - openOn('ai-engineering'));
  // DKR-1 to DKR-6: Docker 容器島 lists its 15 lessons, all written since DKR-6.
  const dkr = page.getByRole('region', { name: /Docker 容器島/ });
  await expect(dkr.getByRole('listitem')).toHaveCount(15);
  await expect(dkr.locator('ol a')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'docker-containers')) await expect(dkr.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(dkr.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  // CICD-1 to CICD-7: DevOps 與 CI/CD 島 lists its 15 lessons, all written since CICD-7.
  const cicd = page.getByRole('region', { name: /DevOps 與 CI\/CD 島/ });
  await expect(cicd.getByRole('listitem')).toHaveCount(15);
  await expect(cicd.locator('ol a')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'devops-cicd')) await expect(cicd.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(cicd.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  // KUB-1 to KUB-5: Kubernetes 與可靠性工程島 lists its 15 lessons, all written since KUB-5.
  const kub = page.getByRole('region', { name: /Kubernetes 與可靠性工程島/ });
  await expect(kub.getByRole('listitem')).toHaveCount(15);
  await expect(kub.locator('ol a')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'kubernetes-reliability')) await expect(kub.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(kub.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  // MOB-1 to MOB-3: 行動應用島 lists its 13 lessons, all written since MOB-3.
  await expect(page.getByRole('region', { name: /行動應用島/ }).getByRole('listitem')).toHaveCount(13);
  await expect(page.getByRole('region', { name: /行動應用島/ }).locator('ol a')).toHaveCount(13);
  // FE-1 to FE-5: 前端開發島 lists its 15 lessons, all written since FE-5: every one is a link and none is marked 規劃中.
  const fe = page.getByRole('region', { name: /前端開發島/ });
  await expect(fe.getByRole('listitem')).toHaveCount(15);
  await expect(fe.locator('ol a')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'frontend')) await expect(fe.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(fe.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  // WEB-1 to WEB-5: 網頁基礎島 lists its 15 lessons, all written since WEB-5.
  await expect(page.getByRole('region', { name: /網頁基礎島/ }).getByRole('listitem')).toHaveCount(15);
  // SA-1: 系統分析與設計島 lists its 20 lessons: SA01–SA05 are links, the other 15 are marked 規劃中 and not linked.
  // SA-2a: + SA06: six links, the other 14 規劃中. SA-2b: + SA07: seven links, the other 13 規劃中. SA-2c: + SA08–SA09: nine, the other 11. SA-3: + SA10–SA11: eleven, the other 9. SA-4: + SA12–SA16: sixteen, the other 4. SA-5 and SA-6: + SA17–SA20: all twenty.
  const sa = page.getByRole('region', { name: /系統分析與設計島/ });
  await expect(sa.getByRole('listitem')).toHaveCount(20);
  await expect(sa.locator('ol a')).toHaveCount(openOn('systems-analysis'));
  for (const l of lessons.filter(l => l.islandId === 'systems-analysis')) await expect(sa.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(sa.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(20 - openOn('systems-analysis'));
  // MIS-1: 管理資訊系統島 lists its 20 lessons: MIS01–MIS03 are links, the other 17 are marked 規劃中 and not linked.
  // MIS-2: + MIS04–MIS05: five links, the other 15 規劃中. MIS-3: + MIS06–MIS09: nine links, the other 11 規劃中.
  // MIS-4b: + MIS10–MIS14: fourteen links, the other 6 規劃中. MIS-4a of 2026-12-12: + MIS15–MIS16: sixteen links, the other 4.
  // MIS-4b of 2026-12-12: + MIS17–MIS19: nineteen links, only MIS20 規劃中. MIS-5: + MIS20 (the capstone): all twenty are links.
  const mis = page.getByRole('region', { name: /管理資訊系統島/ });
  await expect(mis.getByRole('listitem')).toHaveCount(20);
  await expect(mis.locator('ol a')).toHaveCount(openOn('information-systems'));
  for (const l of lessons.filter(l => l.islandId === 'information-systems')) await expect(mis.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(mis.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(20 - openOn('information-systems'));
  // UI-1: UI 設計島 lists its 15 lessons: UI01–UI04 are links, the other 11 are marked 規劃中 and not linked.
  // UI-2a: + UI05–UI06: six links, the other 9 規劃中. UI-2b: + UI07–UI09: nine links, the other 6 規劃中.
  // UI-3: + UI10–UI11: eleven links, the other 4 規劃中. UI-4: + UI12–UI14: fourteen links, only UI15 規劃中.
  // UI-5: + UI15 (the capstone): all fifteen are links and nothing is 規劃中.
  const ui = page.getByRole('region', { name: /UI 設計島/ });
  await expect(ui.getByRole('listitem')).toHaveCount(15);
  await expect(ui.locator('ol a')).toHaveCount(15);
  for (const l of lessons.filter(l => l.islandId === 'ui-design')) await expect(ui.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ui.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  // UX-1: UX 研究島 lists its 15 lessons: the published ones (UX01–UX04 at UX-1, + UX05–UX09 at UX-2, + UX10–UX12 at UX-3, + UX13–UX15 at UX-4) are links; nothing is 規劃中 any more.
  const ux = page.getByRole('region', { name: /UX 研究島/ });
  await expect(ux.getByRole('listitem')).toHaveCount(15);
  await expect(ux.locator('ol a')).toHaveCount(openOn('ux-research'));
  for (const l of lessons.filter(l => l.islandId === 'ux-research')) await expect(ux.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ux.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(15 - openOn('ux-research'));
  // IXD-1a: 互動設計島 lists its 14 lessons: IXD01–IXD03 are links, the other 11 are marked 規劃中 and not linked.
  // IXD-1b: + IXD04–IXD05: five links, the other 9 規劃中. IXD-2: + IXD06–IXD10: ten links, the other 4 規劃中.
  // IXD-3: + IXD11–IXD13: thirteen links, IXD14 規劃中. IXD-4: + IXD14 (the capstone): all fourteen are links and nothing
  // is 規劃中.
  const ixd = page.getByRole('region', { name: /互動設計島/ });
  await expect(ixd.getByRole('listitem')).toHaveCount(14);
  await expect(ixd.locator('ol a')).toHaveCount(14);
  for (const l of lessons.filter(l => l.islandId === 'interaction-design')) await expect(ixd.locator(`ol a[href="/curriculum/${l.slug}"]`), l.lessonId).toHaveCount(1);
  await expect(ixd.locator('ol').getByText('規劃中', { exact: true })).toHaveCount(0);
  const complete = lessons.filter(l => l.lessonStatus === 'complete').length;
  await expect(page.getByText('完整教材', { exact: true })).toHaveCount(complete);
  expect(lessons.length - complete + DB_PLANNED, 'every lesson of the four written islands has its page').toBe(0);
  await expect(plannedEntries(page)).toHaveCount(PLANNED);
  // Listed once in the catalog (Phase E.5: the header's 開始學習 and the intro also link F01).
  for (const slug of COMPLETE) await expect(page.locator(`main ol a[href="/curriculum/${slug}"]`)).toHaveCount(1);
  // Every listed link opens a lesson page; planned database lessons are not links.
  const hrefs = await page.locator('main ol a').evaluateAll(links => links.map(a => a.getAttribute('href')));
  expect(hrefs).toHaveLength(lessons.length);
  for (const href of [hrefs[0], hrefs[29], hrefs[59]]) expect((await page.request.get(href!)).status(), href!).toBe(200);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('完整教材 F01：目標、三語範例切換（全頁同步、鍵盤）、變數追蹤逐步執行', async ({ page }) => {
  await page.goto('/curriculum/programs-and-algorithms');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('程式與演算法入門');
  await expect(page.getByRole('heading', { name: '學習目標' })).toBeVisible();
  expect(await page.locator('main .objectives li').count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByRole('note').filter({ hasText: '規劃中' })).toHaveCount(0);
  const panels = page.getByRole('tabpanel');
  await expect(panels.first()).toContainText('#include <iostream>');
  await page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab', { name: 'Python' }).click();
  // One choice switches every code block on the page.
  for (let i = 0; i < await panels.count(); i++) await expect(panels.nth(i)).not.toContainText('#include');
  await expect(panels.first()).toContainText('print("Hello, Logic Island!")');
  // Tabs read C++, Java, Python (2026-11-02), so Java is to the left of Python.
  await expect(page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab')).toHaveText(['C++', 'Java', 'Python', 'JavaScript']);
  // F01 also offers JavaScript (2026-11-02).
  await page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab', { name: 'JavaScript' }).click();
  await expect(panels.first()).toContainText('console.log("Hello, Logic Island!");');
  await expect(page.getByText('輸出（JavaScript）').first()).toBeVisible();
  await page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab', { name: 'Python' }).click();
  await page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab', { name: 'Python' }).press('ArrowLeft');
  await expect(page.getByRole('tablist', { name: '第一支程式：程式語言' }).getByRole('tab', { name: 'Java', exact: true })).toBeFocused();
  await expect(panels.first()).toContainText('public class Main');
  // The choice is remembered on the next page.
  await page.goto('/curriculum/variables-and-types');
  await expect(page.getByRole('tabpanel').first()).toContainText('public class Main');
  await page.goto('/curriculum/programs-and-algorithms');
  const viz = page.locator('#visualization');
  await expect(viz.getByText('步驟 1／7')).toBeVisible();
  await expect(viz.getByRole('button', { name: '上一步' })).toBeDisabled();
  for (let i = 0; i < 4; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('步驟 5／7')).toBeVisible();
  await expect(viz.locator('tbody tr').filter({ hasText: 'average' })).toContainText('83');
  await expect(viz.locator('[aria-current="step"]')).toContainText('average = total // 3');
  await viz.getByRole('button', { name: '下一步' }).click();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByRole('button', { name: '下一步' })).toBeDisabled();
  await expect(viz.getByText('average = 83', { exact: false }).last()).toBeVisible();
  await viz.getByRole('button', { name: '重來' }).click();
  await expect(viz.getByText('步驟 1／7')).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('程式碼複製：複製目前選的語言', async ({ page, context }) => {
  test.skip(phone(), '剪貼簿權限在桌機 Chromium 測試');
  // Reading the clipboard back needs Playwright's clipboard permissions, which only Chromium has (e2e/browser-input.ts).
  const readBack = engineOf(page) === 'chromium';
  if (readBack) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/curriculum/input-and-output');
  const first = page.locator('figure').first();
  await first.getByRole('tab', { name: 'C++' }).click();
  await first.getByRole('button', { name: '複製 C++ 程式碼' }).click();
  await expect(first.getByRole('status')).toHaveText('已複製到剪貼簿');
  if (readBack) expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('std::cin >> a >> b;');
  else notCovered(page, 'reading the copied code back from the clipboard (clipboard permissions are Chromium-only in Playwright)');
});

test('觀念測驗與進度：未答完不送出；答錯顯示解析與差幾題；全對＋讀完才完成，重新整理後保留', async ({ page }) => {
  await page.goto('/curriculum/conditionals');
  const status = quiz(page).getByRole('status');
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  await expect(status).toHaveText('還有題目沒有作答。');
  const questions = quiz(page).locator('fieldset');
  const count = await questions.count();
  expect(count).toBeGreaterThanOrEqual(3);
  // Wrong first: pick the first option everywhere, then read which were right from the feedback.
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').first().check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  await expect(status).toContainText('答對');
  const feedback = quiz(page).locator('[data-result]').filter({ has: page.locator('p') });
  await expect(feedback.first()).toBeVisible();
  for (let i = 0; i < count; i++) await expect(questions.nth(i).getByText(/答對了|答錯了，正確答案是/).first()).toBeVisible();
  const correctIndex = await questions.evaluateAll(sets => sets.map(set => [...set.querySelectorAll('label')].findIndex(l => l.getAttribute('data-correct') === 'true')));
  expect(correctIndex.every(i => i >= 0)).toBe(true);
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('進行中')).toBeVisible();
  // Retry, all right.
  await quiz(page).getByRole('button', { name: '重新作答' }).click();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').nth(correctIndex[i]).check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  await expect(status).toHaveText(`答對 ${count}／${count} 題，通過！`);
  const progress = page.getByRole('region', { name: '學習進度' });
  await expect(progress.getByText('進行中')).toBeVisible();  // the reading is not confirmed yet
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(progress.getByText('已完成', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('已完成', { exact: true })).toBeVisible();
  await page.goto('/curriculum');
  await openLists(page, 'foundations');
  const row = page.getByRole('listitem').filter({ hasText: '條件判斷' }).first();
  await expect(row.getByText('已完成', { exact: true })).toBeVisible();
  // The next lesson (planned) still shows the completed prerequisite.
  await page.goto('/curriculum/logical-operators');
  await expect(page.getByRole('complementary', { name: '建議先完成' }).getByText('已完成', { exact: true })).toBeVisible();
});

test('條件分支視覺化：邊界值走進正確的分支', async ({ page }) => {
  await page.goto('/curriculum/conditionals');
  const viz = page.locator('#visualization');
  const value = viz.getByRole('spinbutton');
  for (const [score, result] of [[85, 'B'], [90, 'A'], [89, 'B'], [60, 'D'], [59, 'F'], [-1, 'Invalid'], [101, 'Invalid']] as const) {
    await value.fill(String(score));
    await expect(viz.locator('[aria-live]'), String(score)).toContainText(`輸出 ${result}`);
  }
  await value.fill('59');
  await expect(viz.locator('li[data-state="taken"]')).toContainText('else');
  await expect(viz.locator('li[data-state="skipped"]')).toHaveCount(0);
});

test('規劃中課程只有大綱（全部完成後目錄不再有規劃中）；有互動實驗的課程連到實驗', async ({ page }) => {
  // Data-driven: while some lesson is still planned, its page shows the outline only; once all 60 are complete, none is.
  const planned = lessons.find(l => l.lessonStatus === 'planned');
  if (planned) {
    await page.goto(`/curriculum/${planned.slug}`);
    await expect(page.getByRole('note').filter({ hasText: '這一課還在規劃中' })).toBeVisible();
    await expect(page.getByText(`規劃中 v${planned.version}`)).toBeVisible();
    for (const id of ['#quiz', '#exercises', '#visualization']) await expect(page.locator(id)).toHaveCount(0);
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('region', { name: '學習進度' })).toHaveCount(0);
    expect(await page.locator('main .objectives li').count()).toBeGreaterThanOrEqual(3);
  } else {
    // Every lesson with a page is complete; only the database island's planned lessons (no page) say 規劃中.
    await page.goto('/curriculum');
    await expect(plannedEntries(page)).toHaveCount(PLANNED + DB_PLANNED);
    await expect(page.getByText('完整教材', { exact: true })).toHaveCount(lessons.length);
  }
  // Lessons with an existing lab link to it (the six labs are not rebuilt).
  for (const [slug, name, lab] of [['stacks', /Stack · 堆疊/, 'stack'], ['binary-search', /Binary Search · 二分搜尋/, 'binary-search'], ['breadth-first-search', /BFS · 廣度優先搜尋/, 'bfs']] as const) {
    await page.goto(`/curriculum/${slug}`);
    await page.getByRole('link', { name }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${lab}$`));
  }
});

test('上一堂／下一堂只在同一座島內（F.1b）；先修只提示不封鎖', async ({ page }) => {
  await page.goto('/curriculum/programs-and-algorithms');
  await expect(page.locator('a[rel="prev"]')).toHaveCount(0);
  await expect(page.locator('a[rel="next"]')).toHaveAttribute('href', '/curriculum/variables-and-types');
  await expect(page.getByText('這是起點，不需要先修課程。')).toBeVisible();
  await page.locator('a[rel="next"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('變數與資料型別');
  await expect(page.getByRole('complementary', { name: '建議先完成' }).getByRole('link')).toHaveText('F01 程式與演算法入門');
  // The last lesson of an island has no next lesson: back to the island's catalog, other islands offered as such.
  await page.goto('/curriculum/foundations-challenge');
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: '上一堂與下一堂' }).getByRole('link', { name: /本島課程已到最後一堂.*返回基礎程式島課綱/ })).toHaveAttribute('href', '/curriculum#island-foundations');
  const end = page.getByRole('region', { name: '本島課程已到最後一堂' });
  await expect(end.getByRole('link', { name: '資料結構島' })).toHaveAttribute('href', '/curriculum#island-structures');
  await expect(end.getByText('推薦學習路線')).toBeVisible();
  await expect(end.getByRole('link', { name: 'D01 資料結構概論' })).toBeVisible();
  // The first lesson of an island has no previous lesson.
  await page.goto('/curriculum/data-structures-overview');
  await expect(page.locator('a[rel="prev"]')).toHaveCount(0);
  await expect(page.locator('a[rel="next"]')).toHaveAttribute('href', `/curriculum/${lessons.find(l => l.lessonId === 'D02')!.slug}`);
  // An advanced lesson opens directly, without its prerequisites done.
  await page.goto('/curriculum/algorithms-challenge');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('演算法島綜合試煉');
});

test('進度資料：無法讀取的舊資料先備份；較新版本的資料不被覆寫', async ({ page }) => {
  await page.goto('/curriculum');
  await page.evaluate(() => localStorage.setItem('logic-island.progress', '{broken'));
  await page.goto('/curriculum/programs-and-algorithms');
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('進行中')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('logic-island.progress.backup'))).toBe('{broken');
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('logic-island.progress')))!)).toMatchObject({ version: 1, lessons: { F01: {} } });
  const newer = JSON.stringify({ version: 2, lessons: { F01: { kept: true } } });
  await page.evaluate(value => localStorage.setItem('logic-island.progress', value), newer);
  await page.reload();
  await expect(page.getByText('此瀏覽器的進度由較新版本的網站儲存')).toBeVisible();
  await page.getByRole('button', { name: '我已讀完本課內容' }).click();
  expect(await page.evaluate(() => localStorage.getItem('logic-island.progress'))).toBe(newer);
});

test('無障礙：每個按鈕、連結與輸入都有名稱；標題只有一個 h1；練習標明沒有線上評測', async ({ page }) => {
  for (const slug of [COMPLETE[0], COMPLETE[4], 'for-loops', 'recursion-basics', 'complexity-basics', 'foundations-challenge', 'basic-sorting', ...STRUCTURE_PAGES]) {
    await page.goto(`/curriculum/${slug}`);
    await expect(page.locator('h1')).toHaveCount(1);
    const unnamed = await page.locator('main').evaluate(main => [...main.querySelectorAll('button, a[href], input, select, [role="tab"]')]
      .filter(el => !(el.getAttribute('aria-label') || el.textContent?.trim() || (el.id && main.querySelector(`label[for="${el.id}"]`)) || el.closest('label')))
      .map(el => el.outerHTML.slice(0, 80)));
    expect(unnamed, slug).toEqual([]);
  }
  await page.goto(`/curriculum/${COMPLETE[2]}`);
  await expect(page.getByRole('note').filter({ hasText: '目前沒有線上評測' })).toBeVisible();
  for (const fieldset of await quiz(page).locator('fieldset').all()) await expect(fieldset.locator('legend')).not.toBeEmpty();
});

test('既有教材不變：/learn（互動實驗島）仍是六份互動教材，並連到課綱', async ({ page }) => {
  await page.goto('/learn');
  // The six algorithm labs keep their cards; the tool labs added since (multi-archipelago P4) have their own, and a
  // planned lab is a card without a link.
  await expect(page.locator('a.course-card:not([data-kind="tool"])')).toHaveCount(6);
  await expect(page.locator('a.course-card')).toHaveCount(labRegistry.filter(l => l.status === 'implemented').length);
  await expect(page.locator('.course-card[data-status="planned"]')).toHaveCount(labRegistry.filter(l => l.status === 'planned').length);
  await page.getByRole('link', { name: new RegExp(`查看 ${lessons.length} 堂完整課綱`) }).click();
  await expect(page).toHaveURL(/\/curriculum$/);
  await page.goto('/learn/array');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Array');
  // Phase E.5: /visualize redirects to /learn.
  await page.goto('/visualize');
  await expect(page).toHaveURL(/\/learn$/);
});

/*
 * Phase E.2: the shared trace (loops, arrays, call stack), the compound-condition view, complexity and challenge
 * stages. Every state is also written out in words, not only shown by colour.
 */
test('迴圈視覺化（F07）：每一輪的條件與次數，條件不成立時說明迴圈結束', async ({ page }) => {
  await page.goto('/curriculum/for-loops');
  const viz = page.locator('#visualization');
  await expect(viz.getByText('步驟 1／9')).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText(/for i 第 1 輪/).first()).toBeVisible();
  await expect(viz.getByText('成立，繼續')).toBeVisible();
  for (let i = 0; i < 6; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText(/第 4 輪/).first()).toBeVisible();
  await expect(viz.getByText('不成立，結束迴圈')).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.locator('pre').last()).toHaveText('6');
});

test('巢狀迴圈視覺化（F09）：同時顯示外層與內層的輪次', async ({ page }) => {
  await page.goto('/curriculum/nested-loops');
  const viz = page.locator('#visualization');
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText(/外層 i 第 1 輪/).first()).toBeVisible();
  await expect(viz.getByText(/內層 j 第 1 輪/).first()).toBeVisible();
});

test('陣列與字串視覺化（F10）：讀取的格子以文字標示，越界時說明範圍', async ({ page }) => {
  await page.goto('/curriculum/string-basics');
  const viz = page.locator('#visualization');
  for (let i = 0; i < 2; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.locator('td[data-mark="read"]')).toHaveCount(2);
  await expect(viz.getByText('讀取', { exact: true }).first()).toBeVisible();
  for (let i = 0; i < 2; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('越界：索引 5 不在 0～4 之內')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('複合條件（F06）：短路略過的比較以文字標示', async ({ page }) => {
  await page.goto('/curriculum/logical-operators');
  const viz = page.locator('#visualization');
  await viz.getByRole('spinbutton').fill('8');
  await expect(viz.locator('[aria-live]')).toContainText('輸出 半票');
  // age = 8: in "age < 12 || age >= 65" the right side is never computed.
  await expect(viz.getByText('短路，未計算')).toBeVisible();
  await viz.getByRole('spinbutton').fill('30');
  await expect(viz.locator('[aria-live]')).toContainText('輸出 全票');
});


test('函式呼叫視覺化（F13）：呼叫時堆疊多一層並標示執行中與等待中，return 後消失', async ({ page }) => {
  await page.goto('/curriculum/functions');
  const viz = page.locator('#visualization');
  await expect(viz.getByText('呼叫堆疊（1 層，最上面正在執行）')).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('呼叫堆疊（2 層，最上面正在執行）')).toBeVisible();
  await expect(viz.getByText('（執行中）')).toHaveCount(1);
  await expect(viz.getByText('（等待中）')).toHaveCount(1);
  for (let i = 0; i < 2; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText(/回傳 9/)).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('呼叫堆疊（1 層，最上面正在執行）')).toBeVisible();
});

test('二維陣列視覺化（F12）：列與行的索引，以及越界的鄰居以文字說明', async ({ page }) => {
  await page.goto('/curriculum/two-dimensional-arrays');
  const viz = page.locator('#visualization');
  await expect(viz.locator('figcaption')).toHaveText('g：3 列 × 3 行');
  for (let i = 0; i < 2; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText(/越界：索引 \[-1\]\[0\]/)).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.locator('td[data-mark="read"]')).toContainText('4');
});

test('遞迴視覺化（F18）：堆疊長到終止條件，再一層層回傳', async ({ page }) => {
  await page.goto('/curriculum/recursion-basics');
  const viz = page.locator('#visualization');
  for (let i = 0; i < 3; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('呼叫堆疊（4 層，最上面正在執行）')).toBeVisible();
  await expect(viz.locator('[class*="frameName"]').filter({ hasText: '回傳 1' })).toBeVisible();
  for (let i = 0; i < 3; i++) await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByText('呼叫堆疊（1 層，最上面正在執行）')).toBeVisible();
  await expect(viz.locator('pre').last()).toHaveText('6');
});

test('複雜度示意模型（F19）：標明是公式計算的次數，不是實測時間', async ({ page }) => {
  await page.goto('/curriculum/complexity-basics');
  const viz = page.locator('#visualization');
  await expect(viz.getByRole('note')).toContainText('不是實際執行時間的量測');
  await viz.getByRole('spinbutton').fill('10');
  const quadratic = viz.getByRole('listitem').filter({ hasText: 'O(n²)' });
  await expect(quadratic).toContainText('100 次');
  await expect(viz.locator('[aria-live]')).toContainText('n = 10 時，最多的是 O(n²)：100 次');
});

test('綜合挑戰（F20）：逐階段前進，每階段列出用到的課程', async ({ page }) => {
  await page.goto('/curriculum/foundations-challenge');
  const viz = page.locator('#visualization');
  await expect(viz.getByRole('heading', { name: '階段 1：讀入與驗證' })).toBeVisible();
  await expect(viz.getByText('F05 條件判斷')).toBeVisible();
  await viz.getByRole('button', { name: '下一步' }).click();
  await expect(viz.getByRole('heading', { name: '階段 2：計算總分與各科最高' })).toBeVisible();
  await expect(viz.getByText('✓ 完成')).toHaveCount(1);
});

// Course production batch 5: PL20 is the PL island's capstone. The shared stepper shows its five stages in order (it has no
// lock of its own); the island completes like the others, from every lesson's progress, while its 3D map stays planned.
test('綜合挑戰（PL20）：五個關卡依序前進並列出用到的課程；20 堂都完成後顯示程式語言島全部完成', async ({ page }) => {
  const title = (id: string) => lessons.find(l => l.lessonId === id)!.title;
  await page.goto('/curriculum/programming-languages-capstone');
  const viz = page.locator('#visualization');
  const stages = [['lexer：把每一行切成 token', ['PL10']], ['parser：遞迴下降建出 AST', ['PL11']], ['求值：環境、閉包與遞迴', ['PL12', 'PL06']],
    ['型別檢查與錯誤訊息', ['PL04', 'PL09']], ['測試與設計取捨', ['PL19', 'PL17']]] as const;
  for (const [i, [name, used]] of stages.entries()) {
    await expect(viz.getByRole('heading', { name: `階段 ${i + 1}：${name}` })).toBeVisible();
    for (const id of used) await expect(viz.getByText(`${id} ${title(id)}`)).toBeVisible();
    await expect(viz.getByText('✓ 完成')).toHaveCount(i);
    await expect(viz.getByRole('button', { name: '下一步' })).toBeEnabled({ enabled: i < stages.length - 1 });
    if (i < stages.length - 1) await viz.getByRole('button', { name: '下一步' }).click();
  }
  await viz.getByRole('button', { name: '重來' }).click();
  await expect(viz.getByRole('heading', { name: `階段 1：${stages[0][0]}` })).toBeVisible();
  // PL20 ends the island with nothing planned after it.
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByText('規劃中，尚未開放')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /本島課程已到最後一堂.*返回程式語言島課綱/ })).toHaveAttribute('href', '/curriculum#island-programming-languages');
  await page.evaluate(() => {
    const at = '2026-11-20T10:00:00.000Z', done: Record<string, unknown> = {};
    for (let i = 1; i <= 20; i++) done[`PL${String(i).padStart(2, '0')}`] = { startedAt: at, readAt: at, quiz: { correct: 6, total: 6, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: done }));
  });
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /程式語言島/ });
  await expect(island).toContainText('程式語言島：已完成 20／20 堂');
  await expect(island.getByText('程式語言島全部完成！')).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('新教材的進度（F13）：全對＋讀完才完成，重新整理後保留', async ({ page }) => {
  await page.goto('/curriculum/functions');
  const questions = quiz(page).locator('fieldset');
  const count = await questions.count();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').first().check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  const right = await questions.evaluateAll(sets => sets.map(set => [...set.querySelectorAll('label')].findIndex(l => l.getAttribute('data-correct') === 'true')));
  await quiz(page).getByRole('button', { name: '重新作答' }).click();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').nth(right[i]).check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  const progress = page.getByRole('region', { name: '學習進度' });
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(progress.getByText('已完成', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('已完成', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: '學習進度' })).toContainText('基礎程式島：已完成 1／20 堂');
});

test('基礎程式島整體完成：20 堂都完成後，目錄與 F20 都顯示全部完成；既有進度不被覆寫', async ({ page }) => {
  await page.goto('/curriculum');
  await page.evaluate(() => {
    const at = '2026-11-01T10:00:00.000Z', lessons: Record<string, unknown> = {};
    for (let i = 1; i <= 20; i++) lessons[`F${String(i).padStart(2, '0')}`] = { startedAt: at, readAt: at, quiz: { correct: 4, total: 4, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons }));
  });
  await page.reload();
  const island = page.getByRole('region', { name: /基礎程式島/ });
  await expect(island).toContainText('基礎程式島：已完成 20／20 堂');
  await expect(island.getByText('基礎程式島全部完成！')).toBeVisible();
  await page.goto('/curriculum/foundations-challenge');
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('基礎程式島全部完成！')).toBeVisible();
  // Opening the lesson again keeps the stored progress as it was.
  const stored = JSON.parse((await page.evaluate(() => localStorage.getItem('logic-island.progress')))!);
  expect(stored.lessons.F20).toMatchObject({ completedAt: '2026-11-01T10:00:00.000Z', quiz: { correct: 4, total: 4 } });
  expect(Object.keys(stored.lessons)).toHaveLength(20);
});


// GOV-CI-02 (2026-12-12): sixty lessons a test, each group with the time the whole sweep had. On GitHub's runner 362 in
// one test passed 180 s; the number of lessons grows, the time for a group does not.
const SWEEP = 60, sweepLessons = lessons.filter(l => l.lessonStatus === 'complete');
for (let from = 0; from < sweepLessons.length; from += SWEEP) test(`所有完整教材（第 ${from + 1} 堂起）：每頁都沒有水平溢出，長程式碼、樹與圖只在自己的區塊內捲動`, async ({ page }) => {
  // Time for the whole sweep, not a speed check: nothing here measures how fast a page is. On Production, Playwright's
  // WebKit took up to 300 s for the 318 lessons with one worker and nothing else running (iPhone 13; 80 s on desktop),
  // Chromium about 80 s (CROSS_BROWSER_ACCEPTANCE §6.4). Chromium keeps 180 s; other engines get twice the slowest run.
  test.setTimeout(engineOf(page) === 'chromium' ? 180_000 : 600_000);
  // WebKit and Firefox report what leaving a page cuts off as an error, Chromium does not: there the next page waits.
  const done = engineOf(page) === 'chromium' ? null : requestsDone(page);
  for (const lesson of sweepLessons.slice(from, from + SWEEP)) {
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    expect(await noOverflow(page), lesson.lessonId).toBeLessThanOrEqual(0);
    // Code blocks that are wider than the screen scroll inside themselves.
    const wide = await page.locator('pre, [class*="dsScroll"], figure[class*="cells"]').evaluateAll(els => els.filter(p => p.scrollWidth > p.clientWidth + 1).map(p => getComputedStyle(p).overflowX));
    for (const overflow of wide) expect(['auto', 'scroll'], lesson.lessonId).toContain(overflow);
    await done?.();
  }
});

// IXD-1b (2026-12-08): IXD04 and IXD05 on a phone's widths. Each page holds design panels, an HTML editor with fixed code
// beside it (W18c) and two case boards; at 320, 375 and 390 px the page does not scroll sideways, and every select and
// radio button of the case boards (a select per classified item, a radio per option of a choice) is inside the screen.
// IXD-2 (2026-12-08): + IXD06–IXD10 (IXD08 case-analysis first, its boards still in #case-exercises after its design
// exercises). Their boards add an order (上移 and 下移 per item), a decision table (a select per blanked condition and
// action) and a table (a text field per blank): those controls are counted and kept inside the screen too. 90 s a
// lesson, as IXD-1b's two had (180 s).
// IXD-3 (2026-12-08): + IXD11–IXD13. IXD12 is case-analysis first with no web-code exercise, so its boards are in
// #exercises (database-lesson.tsx pairs the two sections only when both have exercises); IXD11's and IXD13's are in
// #case-exercises. IXD13 adds a matrix (a select per cell, row by row: 8 places in the draft × 7 candidate words),
// counted and kept inside the screen too.
// IXD-4 (2026-12-08): + IXD14, the capstone (its boards in #case-exercises after its three page exercises): a matrix (5
// parts × 4 states, a select per cell) and a classify (9 findings, a select each), counted and kept inside the screen too;
// 90 s more, as each lesson before it.
/** The controls a case board draws for an exercise (case-board.tsx). */
function boardControls(lessonId: string, e: CaseExercise) {
  if (e.kind === 'classify' || e.kind === 'portfolio') return e.items.length;
  if (e.kind === 'choice') return e.options.length;
  if (e.kind === 'order') return 2 * e.items.length;
  if (e.kind === 'matrix') return e.rows.length * e.columns.length;
  if (e.kind === 'decision-table') {
    const cases = curriculum.contents[lessonId as 'IXD04']!.cases!;
    return decisionBlanks(e, decisionTableById(resolveScenario(scenarioOf(cases.scenarios, e)), e.table)).length;
  }
  return blanksOf(e).length;
}
/**
 * IXD-1b to IXD-4: a case lesson's boards at 320, 375 and 390 px: no horizontal scroll, every select, radio button, text
 * field and move button inside the screen. DSY-1 (2026-12-09): the same for the design systems lessons (the body moved
 * here unchanged so both islands' tests run it). UX-1 (2026-12-11): and the UX research lessons.
 */
async function boardsFitPhones(page: Page, list: typeof lessons) {
  for (const [width, height] of [[320, 568], [375, 812], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (const lesson of list) {
      const at = `${lesson.lessonId} ${width} px`, content = curriculum.contents[lesson.lessonId]!, exercises = content.cases!.exercises;
      await page.goto(`/curriculum/${lesson.slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
      // The boards are a lazy chunk: each case exercise is drawn once its 檢查 button is there. IXD-3: a lesson without a
      // web-code exercise (IXD12) has its boards in #exercises.
      const section = page.locator(content.webCode?.exercises.length ? '#case-exercises' : '#exercises');
      const boards = exercises.map(e => section.getByRole('article', { name: e.title, exact: true }));
      // DSY-3: the exact name; DSY10 orders steps whose text has 檢查 in it, and so do their move buttons' names.
      for (const board of boards) await expect(board.getByRole('button', { name: '檢查', exact: true }), at).toBeVisible();
      await expect.poll(() => noOverflow(page), `${at} 沒有水平溢出`).toBeLessThanOrEqual(0);
      // A classify has one select per item, a choice one radio button per option; IXD-2: an order two move buttons per item,
      // a decision table one select per blank, a table one text field per blank; IXD-3: a matrix one select per cell.
      const expected = exercises.reduce((n, e) => n + boardControls(lesson.lessonId, e), 0);
      const controls = 'select, input[type="radio"], input:not([type]), button[aria-label^="上移「"], button[aria-label^="下移「"]';
      const boxes = (await Promise.all(boards.map(b => b.locator(controls).evaluateAll(all => all.map(c => {
        const r = c.getBoundingClientRect();
        return { left: r.left, right: r.right, screen: document.documentElement.clientWidth };
      }))))).flat();
      expect(boxes, at).toHaveLength(expected);
      for (const [i, b] of boxes.entries()) {
        expect(b.left, `${at}: control ${i + 1} left`).toBeGreaterThanOrEqual(0);
        expect(b.right, `${at}: control ${i + 1} right`).toBeLessThanOrEqual(b.screen + 0.5);
      }
    }
  }
}

test('互動設計島 IXD04–IXD14 在 320、375、390 px：頁面不水平捲動，個案分析練習的每個選單、選項、欄位與移動按鈕都在畫面寬度之內', async ({ page }) => {
  const ixd = lessons.filter(l => l.islandId === 'interaction-design' && Number(l.lessonId.slice(3)) >= 4);
  expect(ixd.map(l => l.lessonId)).toEqual(['IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14']);
  test.setTimeout(90_000 * ixd.length);
  await boardsFitPhones(page, ixd);
});

test('UX 研究島 UX01–UX15 在 320、375、390 px：頁面不水平捲動，個案分析練習的每個選單、選項、欄位與移動按鈕都在畫面寬度之內', async ({ page }) => {
  const ux = lessons.filter(l => l.islandId === 'ux-research');
  expect(ux.map(l => l.lessonId)).toEqual(['UX01', 'UX02', 'UX03', 'UX04', 'UX05', 'UX06', 'UX07', 'UX08', 'UX09', 'UX10', 'UX11', 'UX12', 'UX13', 'UX14', 'UX15']);
  test.setTimeout(90_000 * ux.length);
  await boardsFitPhones(page, ux);
});

test('設計系統島 DSY01–DSY12 在 320、375、390 px：頁面不水平捲動，個案分析練習的每個選單、選項、欄位與移動按鈕都在畫面寬度之內', async ({ page }) => {
  const dsy = lessons.filter(l => l.islandId === 'design-systems');
  expect(dsy.map(l => l.lessonId)).toEqual(['DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY09', 'DSY10', 'DSY11', 'DSY12']);
  test.setTimeout(90_000 * dsy.length);
  await boardsFitPhones(page, dsy);
});

test('320 px：個案板的選單與測驗題目裡的長網址不讓頁面水平溢出；選單的名稱與選項不變', async ({ page }) => {
  // The five lessons that overflowed at 320 px: case boards whose native select grew to its widest option, and quiz
  // questions with a URL or an IPv6 address that could not wrap.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 800 });
  for (const slug of ['affordances-signifiers-and-feedback', 'requirements-elicitation', 'https-and-tls', 'ip-addressing-and-subnets', 'network-security-basics']) {
    await page.goto(`/curriculum/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await noOverflow(page), slug).toBeLessThanOrEqual(0);
  }
  await page.goto('/curriculum/affordances-signifiers-and-feedback');
  const select = page.getByRole('combobox', { name: /的類別$/ }).first();
  await expect(select).toBeVisible();
  const box = await select.boundingBox();
  expect(box!.x + box!.width, '選單在畫面之內').toBeLessThanOrEqual(320);
  await expect(select.locator('option')).toContainText(['請選擇', '看起來可以，卻不能（假的可供性）', '看起來不行，卻可以（隱藏的可供性）']);
});

// ---- E.3 data-structure visualizations ---------------------------------------------------------------------------
const viz = (page: Page) => page.locator('#visualization');
const stepper = (page: Page) => viz(page).getByRole('group', { name: /步驟控制/ }).first();
/**
 * To the last step, by keyboard, once the page is ready. Before that a key does nothing: the steps of 「自己試試」 are disabled,
 * which focus() does not wait for as click() does, and the other step buttons look ready (KNOWN_ISSUES). No gate left off says both work.
 */
const toEnd = async (scope: ReturnType<Page['locator']>) => {
  const page = scope.page();
  await expect(page.locator('main fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
  await scope.getByRole('button', { name: '下一步' }).first().focus();
  await page.keyboard.press('End');
};

test('堆疊視覺化（D05）：逐步 push／pop，頂端以文字標示；方向鍵可切換步驟；自己試試會限制輸入範圍並說明 underflow', async ({ page }) => {
  await page.goto('/curriculum/stacks');
  const v = viz(page);
  await expect(v.getByText('堆疊與佇列（Implemented）')).toBeVisible();
  await expect(v.getByText(/步驟 1／\d+/)).toBeVisible();
  await stepper(page).getByRole('button', { name: '下一步' }).click();
  await expect(v.getByText(/步驟 2／\d+/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(v.getByText(/步驟 3／\d+/)).toBeVisible();
  await page.keyboard.press('Home');
  await expect(v.getByText(/步驟 1／\d+/)).toBeVisible();
  await expect(v.getByRole('figure').first()).toContainText(/頂端|空的/);
  // Try it yourself: values are clamped to 0..99; popping an empty stack is an underflow that changes nothing.
  const pg = v.getByRole('region', { name: /自己試試/ });
  await pg.getByLabel('值').fill('150');
  await expect(pg.getByLabel('值')).toHaveValue('99');
  await pg.getByRole('button', { name: 'push(99)' }).click();
  await expect(pg.getByText('push 99：放到頂端，大小變成 1。')).toBeVisible();
  await pg.getByRole('button', { name: 'pop', exact: true }).click();
  await pg.getByRole('button', { name: 'pop', exact: true }).click();
  await expect(pg.getByText(/Underflow/).first()).toBeVisible();
  await pg.getByRole('button', { name: '清空' }).click();
  await expect(pg.getByText('還沒有任何操作。')).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('鏈結串列視覺化（D04）：節點、next 與 null 結尾以文字呈現；搜尋沿著節點逐一前進', async ({ page }) => {
  await page.goto('/curriculum/linked-lists');
  const v = viz(page);
  await expect(v.getByText('鏈結串列（Implemented）')).toBeVisible();
  await expect(v.getByRole('figure').first()).toContainText('null');
  await expect(v.getByRole('figure').first()).toContainText('head');
  const pg = v.getByRole('region', { name: /自己試試/ });
  for (const value of ['3', '7']) { await pg.getByLabel('值').fill(value); await pg.getByRole('button', { name: `push_back(${value})` }).click(); }
  await pg.getByLabel('值').fill('8');
  await pg.getByRole('button', { name: 'find(8)' }).click();
  await expect(pg.getByText('cur 走到 null（串列的結尾）：找不到 8。')).toBeVisible();
  await expect(pg.getByRole('figure')).toContainText('cur = null');
});

test('動態陣列視覺化（D02）：容量已滿時擴容並說明複製成本；自己試試最多 10 個元素', async ({ page }) => {
  await page.goto('/curriculum/arrays-and-dynamic-arrays');
  const v = viz(page);
  const next = stepper(page).getByRole('button', { name: '下一步' });
  while (!(await v.getByText(/容量已滿/).count()) && await next.isEnabled()) await next.click();
  await expect(v.getByText(/容量已滿.*配置容量 \d+ 的新空間/)).toBeVisible();
  await expect(v.getByRole('figure').first()).toContainText(/容量 \d+/);
  const pg = v.getByRole('region', { name: /自己試試/ });
  for (let i = 0; i < 10; i++) await pg.getByRole('button', { name: /^push_back/ }).click();
  await expect(pg.getByRole('button', { name: /^push_back/ })).toBeDisabled();
  await expect(pg.getByText('已達 10 個元素的上限，請先移除元素。')).toBeVisible();
  await expect(pg.getByRole('figure')).toContainText('長度 10、容量 16');
});

test('資料結構比較（D01）：勾選需要的操作，表格以文字標示適合／較慢並列出都適合的結構', async ({ page }) => {
  await page.goto('/curriculum/data-structures-overview');
  const v = viz(page);
  await expect(v.getByText('資料結構比較（Implemented）')).toBeVisible();
  const boxes = v.getByRole('checkbox');
  expect(await boxes.count()).toBeGreaterThanOrEqual(2);
  for (const box of await boxes.all()) if (await box.isChecked()) await box.uncheck();
  await expect(v.getByText('請至少選一項操作。')).toBeVisible();
  await expect(v.getByRole('table')).toHaveCount(0);
  await boxes.first().check();
  await expect(v.getByRole('table')).toContainText(/適合|較慢/);
  await expect(v.getByText(/這些操作都適合的結構|沒有一種結構/)).toBeVisible();
});

test('佇列與雙端佇列（D06、D07）：先進先出，兩端都能操作，空的時候以文字說明', async ({ page }) => {
  await page.goto('/curriculum/queues');
  let pg = viz(page).getByRole('region', { name: /自己試試/ });
  for (const value of ['1', '2']) { await pg.getByLabel('值').fill(value); await pg.getByRole('button', { name: `push(${value})` }).click(); }
  await pg.getByRole('button', { name: 'pop', exact: true }).click();
  await expect(pg.getByText('pop：從前端移除最早進入的 1（先進先出）。')).toBeVisible();
  await expect(pg.getByRole('figure')).toContainText('前端／尾端');
  await page.goto('/curriculum/deques');
  pg = viz(page).getByRole('region', { name: /自己試試/ });
  await pg.getByLabel('值').fill('4');
  await pg.getByRole('button', { name: 'push_back(4)' }).click();
  await pg.getByLabel('值').fill('3');
  await pg.getByRole('button', { name: 'push_front(3)' }).click();
  await expect(pg.getByRole('figure').getByRole('listitem')).toHaveText([/^3/, /^4/]);
  for (let i = 0; i < 3; i++) await pg.getByRole('button', { name: 'pop_back' }).click();
  await expect(pg.getByText(/Underflow/).first()).toBeVisible();
});

test('雜湊視覺化（D08、D10）：鍵依 hash mod m 放進桶，碰撞與重複以文字說明，只比對同一個桶', async ({ page }) => {
  await page.goto('/curriculum/hash-tables');
  const v = viz(page);
  await expect(v.getByText('雜湊表（Implemented）')).toBeVisible();
  const pg = v.getByRole('region', { name: /自己試試/ });
  for (const value of ['3', '8']) { await pg.getByLabel('值').fill(value); await pg.getByRole('button', { name: `add(${value})` }).click(); }
  await expect(pg.getByText(/hash\(8\)：8 mod 5 = 3 → 桶 3。桶 3 已經有元素（碰撞）/)).toBeVisible();
  await expect(pg.getByRole('row', { name: /桶 3/ })).toContainText('3');
  await pg.getByLabel('值').fill('13');
  await pg.getByRole('button', { name: 'contains(13)' }).click();
  await expect(pg.getByText(/只在桶 3 的串列中比對（2 個元素）：沒有 13/)).toBeVisible();
  await page.goto('/curriculum/sets');
  const set = viz(page).getByRole('region', { name: /自己試試/ });
  await set.getByLabel('值').fill('4');
  await set.getByRole('button', { name: 'add(4)' }).click();
  await set.getByRole('button', { name: 'add(4)' }).click();
  await expect(set.getByText(/4 已在集合中：集合不存重複元素/)).toBeVisible();
});

test('樹與 BST 視覺化（D13、D14）：走訪到最後輸出完整順序；BST 的插入、搜尋與刪除有文字版結構', async ({ page }) => {
  await page.goto('/curriculum/tree-traversal');
  let v = viz(page);
  await expect(v.getByText('樹的走訪（Implemented）')).toBeVisible();
  await toEnd(stepper(page));
  // At the last step the whole visiting order has been printed.
  await expect(v.locator('[class*="vizOutput"] pre')).toHaveText(/\S+( \S+){3,}/);
  await expect(v.getByRole('list', { name: /的結構/ }).first()).toContainText('根：');
  await page.goto('/curriculum/binary-search-trees');
  v = viz(page);
  const pg = v.getByRole('region', { name: /自己試試/ });
  for (const value of ['50', '30', '70', '60']) { await pg.getByLabel('值').fill(value); await pg.getByRole('button', { name: `insert(${value})` }).click(); }
  const outline = pg.getByRole('list', { name: 'BST的結構' });
  await expect(outline).toContainText('根：50');
  await expect(outline).toContainText('左：30');
  await pg.getByLabel('值').fill('60');
  await pg.getByRole('button', { name: 'search(60)' }).click();
  await expect(pg.getByText('60 > 50：往右子樹。')).toBeVisible();
  await expect(pg.getByText('找到 60。比較次數等於所在深度 + 1。')).toBeVisible();
  await pg.getByLabel('值').fill('50');
  await pg.getByRole('button', { name: 'remove(50)' }).click();
  await expect(pg.getByText('50 有兩個孩子：找右子樹中最小的節點（後繼）來取代它。')).toBeVisible();
  await expect(outline).toContainText('根：60');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('堆積視覺化（D15）：push 逐步上浮、pop 逐步下沉，陣列與樹同時顯示', async ({ page }) => {
  await page.goto('/curriculum/heaps-and-priority-queues');
  const pg = viz(page).getByRole('region', { name: /自己試試/ });
  for (const value of ['5', '3', '8', '1']) { await pg.getByLabel('值').fill(value); await pg.getByRole('button', { name: `push(${value})` }).click(); }
  await expect(pg.getByText(/往上浮一層/).first()).toBeVisible();
  await pg.getByRole('button', { name: 'top', exact: true }).click();
  await expect(pg.getByText('top：最小值永遠在根（索引 0）：1。O(1)。')).toBeVisible();
  await pg.getByRole('button', { name: 'pop', exact: true }).click();
  await expect(pg.getByText('pop：取出根的 1，把最後一個元素 5 搬到根。')).toBeVisible();
  await expect(pg.getByRole('figure').first()).toContainText('heap：長度 3');
  await expect(pg.getByRole('list', { name: /heap（以樹呈現）的結構/ })).toContainText('根：3');
});

test('圖與並查集視覺化（D17、D18）：鄰接串列與矩陣是圖的文字版；並查集合併、路徑壓縮與集合清單', async ({ page }) => {
  await page.goto('/curriculum/graph-representations');
  const v = viz(page);
  await expect(v.getByText('圖的走訪（Implemented）')).toBeVisible();
  await toEnd(stepper(page));
  await expect(v.getByText('鄰接串列（adjacency list）')).toBeVisible();
  await expect(v.getByText(/鄰接矩陣（adjacency matrix）/)).toBeVisible();
  await expect(v.getByRole('figure').first()).toContainText(/有向.*圖，\d+ 個頂點、\d+ 條邊/);
  await page.goto('/curriculum/disjoint-set-union');
  const pg = viz(page).getByRole('region', { name: /自己試試/ });
  const pair = async (a: string, b: string, op: string) => { await pg.getByLabel('a', { exact: true }).fill(a); await pg.getByLabel('b', { exact: true }).fill(b); await pg.getByRole('button', { name: `${op}(${a}, ${b})` }).click(); };
  await pair('0', '1', 'union');
  await pair('2', '3', 'union');
  await pair('1', '3', 'union');
  await expect(pg.getByText(/集合：\{0, 1, 2, 3\}/)).toBeVisible();
  await pg.getByLabel('a', { exact: true }).fill('99');
  await expect(pg.getByLabel('a', { exact: true })).toHaveValue('7');
  await pair('0', '5', 'connected');
  await expect(pg.getByText(/0 與 5 的根分別是 0 與 5：不同集合/)).toBeVisible();
});

test('資料結構島的進度（D05）：全對＋讀完才完成，重新整理後保留，不改動基礎程式島的進度', async ({ page }) => {
  await page.goto('/curriculum');
  await page.evaluate(() => {
    const at = '2026-11-01T10:00:00.000Z';
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: { F01: { startedAt: at, readAt: at, quiz: { correct: 4, total: 4, at }, completedAt: at } } }));
  });
  await page.goto('/curriculum/stacks');
  const progress = page.getByRole('region', { name: '學習進度' });
  await expect(progress.getByText('進行中', { exact: true })).toBeVisible();
  const questions = quiz(page).locator('fieldset');
  const count = await questions.count();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').first().check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  const right = await questions.evaluateAll(sets => sets.map(set => [...set.querySelectorAll('label')].findIndex(l => l.getAttribute('data-correct') === 'true')));
  await quiz(page).getByRole('button', { name: '重新作答' }).click();
  for (let i = 0; i < count; i++) await questions.nth(i).getByRole('radio').nth(right[i]).check();
  await quiz(page).getByRole('button', { name: '提交答案' }).click();
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(progress.getByText('已完成', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: '學習進度' })).toContainText(`資料結構島：已完成 1／${STRUCTURE_PAGES.length} 堂`);
  const stored = JSON.parse((await page.evaluate(() => localStorage.getItem('logic-island.progress')))!);
  expect(stored.lessons.F01).toEqual({ startedAt: '2026-11-01T10:00:00.000Z', readAt: '2026-11-01T10:00:00.000Z', quiz: { correct: 4, total: 4, at: '2026-11-01T10:00:00.000Z' }, completedAt: '2026-11-01T10:00:00.000Z' });
  expect(stored.lessons.D05.quiz).toMatchObject({ correct: count, total: count });
  // Previous / next follow the recommended order within the island.
  await expect(page.locator('a[rel="prev"]')).toHaveAttribute('href', '/curriculum/linked-lists');
  await expect(page.locator('a[rel="next"]')).toHaveAttribute('href', '/curriculum/queues');
});

test('資料結構島整體完成：20 堂都完成後，目錄與 D20 都顯示全部完成；目錄的完整教材數與資料一致', async ({ page }) => {
  await page.goto('/curriculum');
  await page.evaluate(() => {
    const at = '2026-11-01T10:00:00.000Z', lessons: Record<string, unknown> = {};
    for (let i = 1; i <= 20; i++) lessons[`D${String(i).padStart(2, '0')}`] = { startedAt: at, readAt: at, quiz: { correct: 4, total: 4, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons }));
  });
  await page.reload();
  await expect(page.getByText('完整教材', { exact: true })).toHaveCount(lessons.filter(l => l.lessonStatus === 'complete').length);
  const island = page.getByRole('region', { name: /資料結構島/ });
  await expect(island).toContainText('資料結構島：已完成 20／20 堂');
  await expect(island.getByText('資料結構島全部完成！')).toBeVisible();
  await expect(page.getByRole('region', { name: /基礎程式島/ })).toContainText('基礎程式島：已完成 0／20 堂');
  await page.goto('/curriculum/structures-challenge');
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('資料結構島全部完成！')).toBeVisible();
  // F.1b: D20 ends its island; the algorithms island is offered across the bridge, not as the next lesson.
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByRole('region', { name: '本島課程已到最後一堂' }).getByRole('link', { name: '演算法島' })).toHaveAttribute('href', '/curriculum#island-algorithms');
  const stored = JSON.parse((await page.evaluate(() => localStorage.getItem('logic-island.progress')))!);
  expect(Object.keys(stored.lessons)).toHaveLength(20);
});

// ---- E.4 algorithm visualizations ---------------------------------------------------------------------------------
const tryIt = (page: Page) => viz(page).getByRole('region', { name: /自己試試/ });

test('搜尋（A03、A04）：範圍、指標與迴圈不變量；自己試試檢查輸入並要求排序', async ({ page }) => {
  await page.goto('/curriculum/binary-search');
  const v = viz(page);
  await expect(v.getByText('陣列與字串（Implemented）')).toBeVisible();
  await expect(v.getByText(/迴圈不變量/).first()).toBeVisible();
  await stepper(page).getByRole('button', { name: '下一步' }).click();
  await expect(v.getByRole('figure').first()).toContainText(/↑.*mid/);
  const t = tryIt(page);
  await t.getByLabel('資料').fill('5, 1, 3');
  await expect(t.getByRole('alert')).toHaveText('二分搜尋需要由小到大排好的資料。');
  await t.getByLabel('資料').fill('1, 3, 5, 7, 9');
  await t.getByLabel('目標', { exact: true }).fill('7');
  await toEnd(t);
  await expect(t.getByText('找到目標 7，索引是 3。')).toBeVisible();
  await t.getByLabel('資料').fill('1, 3, 500');
  await expect(t.getByRole('alert')).toHaveText('每個數都必須是 −99 到 99 的整數。');
  await page.goto('/curriculum/linear-search');
  const l = tryIt(page);
  await l.getByLabel('資料').fill('4 8 4');
  await l.getByLabel('目標', { exact: true }).fill('6');
  await toEnd(l);
  await expect(l.getByText(/走完整個陣列都沒有 6，回傳 −1/)).toBeVisible();
});

test('排序（A05）：逐步比較與交換、最後輸出排好的陣列；自己試試使用 Bubble Sort 實驗的引擎', async ({ page }) => {
  await page.goto('/curriculum/basic-sorting');
  const v = viz(page);
  await expect(v.getByText('排序步驟（Implemented）')).toBeVisible();
  await toEnd(stepper(page));
  const out = v.locator('[class*="vizOutput"] pre').first();
  const numbers = (await out.textContent())!.trim().split(/\s+/).map(Number);
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  const t = tryIt(page);
  await t.getByLabel('資料').fill('3, -2, 3, 1');
  await t.getByRole('button', { name: '下一步' }).click();
  await expect(t.getByText('比較相鄰元素 3 與 -2。')).toBeVisible();
  await toEnd(t);
  await expect(t.locator('[class*="vizOutput"] pre')).toHaveText('-2 1 3 3');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('進階排序（A06、A07）：逐步執行到最後陣列已排好；自己試試排出正確結果（含重複與負數）', async ({ page }) => {
  for (const slug of ['merge-sort', 'quick-sort']) {
    await page.goto(`/curriculum/${slug}`);
    const v = viz(page);
    await expect(v.getByText('排序步驟（Implemented）')).toBeVisible();
    await toEnd(stepper(page));
    const numbers = (await v.locator('[class*="vizOutput"] pre').first().textContent())!.trim().split(/\s+/).map(Number);
    expect(numbers, slug).toEqual([...numbers].sort((a, b) => a - b));
    const t = tryIt(page);
    await t.getByLabel('資料').fill('9, -4, 0, 9, 3, -4');
    await toEnd(t);
    await expect(t.locator('[class*="vizOutput"] pre')).toHaveText('-4 -4 0 3 9 9');
  }
});

test('雙指標、滑動視窗、前綴和（A08～A10）：指標與範圍以文字標示；視窗拒絕負數', async ({ page }) => {
  await page.goto('/curriculum/two-pointers');
  let t = tryIt(page);
  await t.getByLabel('資料').fill('1, 2, 4, 7, 11');
  await t.getByLabel('目標', { exact: true }).fill('11');
  await expect(t.getByRole('figure').first()).toContainText(/↑left/);
  await toEnd(t);
  await expect(t.locator('[class*="vizOutput"] pre')).toHaveText('2 3');
  await page.goto('/curriculum/sliding-window');
  t = tryIt(page);
  await t.getByLabel('資料').fill('2, -1, 3');
  await expect(t.getByRole('alert')).toContainText('只適用於非負整數');
  await t.getByLabel('資料').fill('2, 3, 1, 2, 4, 3');
  await t.getByLabel('目標和').fill('7');
  await toEnd(t);
  await expect(t.locator('[class*="vizOutput"] pre')).toHaveText('2');
  await page.goto('/curriculum/prefix-sums');
  const v = viz(page);
  await stepper(page).getByRole('button', { name: '下一步' }).click();
  await expect(v.getByRole('figure', { name: 'P' }).first()).toBeVisible();
});

test('遞迴樹與回溯（A11、A12）：呼叫樹有文字大綱，呼叫堆疊同步顯示', async ({ page }) => {
  for (const slug of ['recursion-and-divide-and-conquer', 'backtracking']) {
    await page.goto(`/curriculum/${slug}`);
    const v = viz(page);
    await expect(v.getByText('遞迴樹（Implemented）')).toBeVisible();
    for (let i = 0; i < 4; i++) await stepper(page).getByRole('button', { name: '下一步' }).click();
    await expect(v.getByRole('list', { name: /的結構/ }).first()).toContainText('根：');
    await expect(v.getByText(/呼叫堆疊（\d+ 層/)).toBeVisible();
    await page.keyboard.press('End');
    await expect(v.locator('[class*="vizOutput"] pre')).not.toBeEmpty();
  }
});

test('貪心（A13）：候選逐一標示選取或捨棄與原因', async ({ page }) => {
  await page.goto('/curriculum/greedy');
  const v = viz(page);
  await expect(v.getByText('貪心選擇（Implemented）')).toBeVisible();
  await toEnd(stepper(page));
  const table = v.getByRole('table').filter({ has: page.locator('caption') }).last();
  await expect(table).toContainText('選取');
  await expect(table).toContainText(/捨棄/);
});

test('BFS 與 DFS（A14、A15）：佇列／堆疊、距離與父節點表；自己試試選起點，到不了的節點以文字說明', async ({ page }) => {
  await page.goto('/curriculum/breadth-first-search');
  let t = tryIt(page);
  await expect(t.getByRole('table', { name: '距離與父節點' })).toBeVisible();
  await expect(t.getByRole('figure').filter({ hasText: '佇列（frontier）' })).toBeVisible();
  await toEnd(t);
  await expect(t.getByText(/佇列空了，走訪順序/)).toBeVisible();
  const options = await t.getByLabel('起點').locator('option').allTextContents();
  await t.getByLabel('起點').selectOption(options.at(-1)!);
  await toEnd(t);
  await expect(t.getByText(new RegExp(`佇列空了，走訪順序 ${options.at(-1)}`))).toBeVisible();
  await page.goto('/curriculum/depth-first-search');
  t = tryIt(page);
  await expect(t.getByRole('figure').filter({ hasText: '堆疊' })).toBeVisible();
  await toEnd(t);
  await expect(t.getByText(/堆疊空了，拜訪順序/)).toBeVisible();
});

test('最短路徑（A16）：距離表、鬆弛與路徑還原；Dijkstra 要求非負權重', async ({ page }) => {
  await page.goto('/curriculum/shortest-paths');
  const v = viz(page);
  await expect(page.locator('main').getByText(/非負/).first()).toBeVisible();
  await toEnd(stepper(page));
  await expect(v.getByRole('table', { name: '距離表' }).first()).toBeVisible();
  await expect(v.getByText(/沿著 parent 從 .+ 倒推回/).first()).toBeVisible();
  const t = tryIt(page);
  await toEnd(t);
  await expect(t.getByRole('table', { name: '距離表' })).toContainText('是');
});

test('動態規劃與背包（A17、A18）：表格的列與行有標籤，讀取與寫入的格子以文字標示；容量輸入受限', async ({ page }) => {
  await page.goto('/curriculum/dynamic-programming-intro');
  let v = viz(page);
  await expect(v.getByText('動態規劃表（Implemented）')).toBeVisible();
  for (let i = 0; i < 3; i++) await stepper(page).getByRole('button', { name: '下一步' }).click();
  await expect(v.getByRole('figure').filter({ hasText: '寫入' }).first()).toBeVisible();
  await page.goto('/curriculum/knapsack');
  v = viz(page);
  const t = tryIt(page);
  await t.getByLabel(/背包容量/).fill('99');
  await expect(t.getByLabel(/背包容量/)).toHaveValue('12');
  await toEnd(t);
  await expect(t.getByText(/最佳價值 dp\[\d+\]\[12\]/)).toBeVisible();
  await expect(t.getByRole('figure').first()).toContainText('w=12');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('課綱全部完成：A20 是演算法島最後一堂，不接到 DB01（F.1b）；所有開放的課都完成時，有課程規劃中就顯示已完成所有目前開放的課程', async ({ page }) => {
  const db = lessons.filter(l => l.islandId === 'databases'), all = lessons.length, unopened = unopenedCount(), total = catalogCounts().total;
  // 2026-12-08 (KNOWN_ISSUES P2): 「N 堂課全部完成！」 only once nothing is planned; until then the open lessons are finished.
  const overall = async () => {
    if (unopened > 0) {
      await expect(page.getByText('已完成所有目前開放的課程').first()).toBeVisible();
      await expect(page.getByText(`還有 ${unopened} 堂規劃中`).first()).toBeVisible();
      await expect(page.getByText(/堂課全部完成！/)).toHaveCount(0);
    } else await expect(page.getByText(`${total} 堂課全部完成！`).first()).toBeVisible();
  };
  await page.goto('/curriculum/algorithms-challenge');
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.locator(`a[href="/curriculum/${db[0].slug}"]`)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /本島課程已到最後一堂.*返回演算法島課綱/ })).toHaveAttribute('href', '/curriculum#island-algorithms');
  const end = page.getByRole('region', { name: '本島課程已到最後一堂' });
  await expect(end).toContainText('這是這條路線的最後一堂。');
  await expect(end.getByRole('link', { name: '互動實驗島' })).toHaveAttribute('href', '/learn');
  await expect(page.locator('a[rel="prev"]')).toHaveAttribute('href', '/curriculum/apcs-strategies');
  await page.goto('/curriculum/structures-challenge');
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await page.goto(`/curriculum/${db[0].slug}`);
  await expect(page.locator('a[rel="prev"]')).toHaveCount(0);
  // Every open lesson, from the curriculum (F, D, A, DB and, since course production batch 1, PL01–PL05).
  await page.evaluate(ids => {
    const at = '2026-11-01T10:00:00.000Z', lessons: Record<string, unknown> = {};
    for (const id of ids) lessons[id] = { startedAt: at, readAt: at, quiz: { correct: 5, total: 5, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons }));
  }, lessons.filter(l => l.lessonStatus === 'complete').map(l => l.lessonId));
  await page.goto('/curriculum');
  await expect(page.getByText('完整教材', { exact: true })).toHaveCount(all);
  await expect(page.getByText(`全部課程：已完成 ${all}／${all} 堂`)).toBeVisible();
  await overall();
  await expect(page.getByRole('region', { name: /演算法島/ })).toContainText('演算法島全部完成！');
  await page.goto('/curriculum/algorithms-challenge');
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('演算法島全部完成！')).toBeVisible();
  await overall();
  // DB20 ends the database island (written to the end in F.1d): no next lesson, the island's end, the overall completion.
  await page.goto(`/curriculum/${db.at(-1)!.slug}`);
  await expect(page.locator('a[rel="next"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '本島課程已到最後一堂' })).toBeVisible();
  await expect(page.getByRole('region', { name: '學習進度' }).getByText('資料庫應用島全部完成！')).toBeVisible();
  await overall();
});

/*
 * 2026-12-08 (KNOWN_ISSUES P2): a partly open island (SA, MIS, LLM, GEN when this was written) said 「〇〇島全部完成！」
 * once its open lessons were completed. Learning progress (completed of the open lessons) and publication progress (the
 * approved lessons not open yet) are now apart: 「已完成所有目前開放的課程」 with the planned count, and 「全部完成！」 only
 * for a fully open island (UI, IXD). Which is which is read from the registry, never written here.
 */
const ISSUE_ISLANDS = ['systems-analysis', 'information-systems', 'machine-learning', 'deep-learning', 'large-language-models', 'generative-ai', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems'];
test('島嶼進度：部分開放的島完成開放的課後顯示已完成所有目前開放的課程與規劃中的堂數，全部開放的島才顯示全部完成', async ({ page }) => {
  test.setTimeout(90_000);
  const open = (id: string) => lessons.filter(l => l.islandId === id && l.lessonStatus === 'complete');
  const store = (ids: string[]) => page.evaluate(list => {
    const at = '2026-12-08T10:00:00.000Z', entries: Record<string, unknown> = {};
    for (const id of list) entries[id] = { startedAt: at, readAt: at, quiz: { correct: 5, total: 5, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: entries }));
  }, ids);
  await page.goto('/curriculum');
  // Learning: one open lesson of each island short of the end.
  await store(ISSUE_ISLANDS.flatMap(id => open(id).slice(1).map(l => l.lessonId)));
  await page.reload();
  for (const id of ISSUE_ISLANDS) {
    const name = curriculum.islands.find(i => i.id === id)!.name, list = open(id), unopened = unopenedCount(id);
    const progress = page.locator(`section:has(> details #island-${id}) [data-state]`);
    await expect(progress, id).toContainText(`${name}：已完成 ${list.length - 1}／${list.length} 堂`);
    await expect(progress, id).toHaveAttribute('data-state', 'learning');
    if (unopened > 0) await expect(progress, id).toContainText(`目前開放 ${list.length} 堂，另有 ${unopened} 堂規劃中`);
    await expect(progress.locator('strong'), id).toHaveCount(0);
  }
  // Every open lesson of these islands completed.
  await store(ISSUE_ISLANDS.flatMap(id => open(id).map(l => l.lessonId)));
  await page.reload();
  for (const id of ISSUE_ISLANDS) {
    const name = curriculum.islands.find(i => i.id === id)!.name, unopened = unopenedCount(id);
    const card = page.getByRole('article', { name, exact: true });
    for (const where of [page.locator(`section:has(> details #island-${id}) [data-state]`), card.locator('p[data-state]')]) {
      if (unopened > 0) {
        await expect(where, id).toHaveAttribute('data-state', 'open-complete');
        await expect(where.locator('strong'), id).toHaveText('已完成所有目前開放的課程');
        await expect(where, id).toContainText(`還有 ${unopened} 堂規劃中`);
        await expect(where, id).not.toContainText('全部完成');
      } else {
        await expect(where, id).toHaveAttribute('data-state', 'complete');
        await expect(where.locator('strong'), id).toHaveText(`${name}全部完成！`);
        await expect(where, id).not.toContainText('規劃中');
      }
    }
  }
  // The lesson page's progress panel says the same, on each island's last open lesson.
  for (const id of ISSUE_ISLANDS) {
    const name = curriculum.islands.find(i => i.id === id)!.name, unopened = unopenedCount(id);
    await page.goto(`/curriculum/${open(id).at(-1)!.slug}`);
    const panel = page.getByRole('region', { name: '學習進度' }).locator('p[data-state]');
    await expect(panel, id).toContainText(`${name}：已完成 ${open(id).length}／${open(id).length} 堂`);
    if (unopened > 0) {
      await expect(panel.locator('strong'), id).toHaveText('已完成所有目前開放的課程');
      await expect(panel, id).toContainText(`還有 ${unopened} 堂規劃中`);
    } else await expect(panel.locator('strong'), id).toHaveText(`${name}全部完成！`);
  }
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

/*
 * 2026-11-02 JavaScript pilot: F05 (and F01) offer JavaScript (Node.js) next to C++, Java and Python; other lessons show no
 * JavaScript tab. The remembered choice survives a lesson without JavaScript, which shows C++ meanwhile.
 */
test('JavaScript（F05 試點起，全部課程）：四個語言分頁、輸出與解答，選擇跨課程保留', async ({ page }) => {
  // Every lesson offers JavaScript now (2026-11-02): the introduction says so once; the list rows carry no tag.
  await page.goto('/curriculum');
  await expect(page.locator('main > p').first()).toContainText('C++、Java、Python、JavaScript 四語對照');
  await expect(page.getByText('+ JavaScript')).toHaveCount(0);
  await page.goto('/curriculum/conditionals');
  await expect(page.getByText('語言', { exact: true }).locator('..')).toContainText('C++ / Java / Python / JavaScript');
  const tabs = page.getByRole('tablist', { name: '及格或不及格：程式語言' });
  await expect(tabs.getByRole('tab')).toHaveText(['C++', 'Java', 'Python', 'JavaScript']);
  await tabs.getByRole('tab', { name: 'JavaScript' }).click();
  // One choice switches every block on the page, the reference solution included.
  const panels = page.getByRole('tabpanel');
  await expect(panels.first()).toContainText('require("fs").readFileSync(0, "utf8")');
  await expect(page.getByText('輸出（JavaScript）').first()).toBeVisible();
  await page.getByText('參考解答', { exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'JavaScript' }).last()).toContainText('console.log("Invalid")');
  await expect(page.getByRole('note').filter({ hasText: '目前沒有線上評測' })).toContainText('node main.js < input.txt');
  await tabs.getByRole('tab', { name: 'JavaScript' }).press('ArrowLeft');
  await expect(tabs.getByRole('tab', { name: 'Python' })).toBeFocused();
  await tabs.getByRole('tab', { name: 'JavaScript' }).click();
  // Another lesson keeps the choice: JavaScript is selected there too.
  await page.goto('/curriculum/logical-operators');
  await expect(page.getByRole('tablist').first().getByRole('tab')).toHaveText(['C++', 'Java', 'Python', 'JavaScript']);
  await expect(page.getByRole('tablist').first().getByRole('tab', { name: 'JavaScript' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('note').filter({ hasText: '目前沒有線上評測' })).toContainText('Node.js');
  await page.goto('/curriculum/conditionals');
  await expect(page.getByRole('tablist').first().getByRole('tab', { name: 'JavaScript' })).toHaveAttribute('aria-selected', 'true');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});
