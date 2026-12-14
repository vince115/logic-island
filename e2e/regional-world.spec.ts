import { test as base, expect, type Page } from '@playwright/test';
import { hexToWorld } from '../src/lib/islands/hex';
import { getIsland, islandsInRegion, orderedRegions } from '../src/content/world';
import { MAPPED_REGION_IDS, regionLayout } from '../src/lib/islands/regions/region-layouts';
import { chooseIsland, withoutWebGL } from './fallbacks';
import { catalogLessons } from '../src/content/world/catalog';
import { UNITS } from '../src/content/curriculum/units';
import { ON, REVIEW, expectLabelsClear, islandWidths, openRegion, phone, test, type Probe } from './world-helpers';

// A partly open island's lesson and subject counts come from the catalog and its units (2026-12-09, CURRICULUM_COUNT_AUDIT): which
// lessons are published is pinned by the route snapshot and each island's own lesson-id tests.
const openOn = (islandId: string) => catalogLessons.filter(l => l.islandId === islandId && l.lessonStatus === 'complete').length;
const listed = (islandId: 'systems-analysis' | 'information-systems', name: string) => `${name}${openOn(islandId)} 堂課 · ${UNITS[islandId].length} 個科目`;
// A region's line in the world guide: its subject islands, those with a published lesson in the catalog, and the rest.
const regionLine = (regionId: 'cs' | 'ai' | 'sys') => {
  const islands = islandsInRegion(regionId), open = islands.filter(i => openOn(i.id) > 0).length;
  return `${islands.length} 座學科島 · ${open} 座已開放 · ${islands.length - open} 座規劃中`;
};

/*
 * M3.1 regional world prototype (/world, /world/cs, /world/ai). The pages exist only in a build made with
 * LOGIC_ISLAND_REGIONAL_WORLD=1; run this spec against such a build with the same variable set and the flag-on tests
 * run, otherwise (the default build) only the flag-off tests run. See docs/handoff/TESTING_STATUS.md.
 * P8.3: the world's topology and the phone acceptance checks are in world-topology.spec.ts.
 */
const CS = ['基礎程式島', '資料結構島', '演算法島', '程式語言島', '資料庫應用島', '計算機網路島', '系統分析與設計島', '管理資訊系統島'];
// Islands whose lessons are all planned. 程式語言島 opened PL01–PL20 in course production batches 1–5: its label and panel are a
// written island's, while its landscape stays the planned-island one (the map state, tests/regional-world.test.ts).
const OUTLINE_PAGES = new Set(catalogLessons.filter(l => l.lessonStatus === 'planned').map(l => `/curriculum/${l.slug}`));
// SA-1 opened 系統分析與設計島 (SA01–SA05; its landscape stays planned like PL's): only 管理資訊系統島 was still an outline.
// MIS-1 opened 管理資訊系統島 too (MIS01–MIS03; its landscape stays planned): the CS region has no planned island left.
const CS_PLANNED = new Set<string>([]);
const label = (page: Page, name: string) => page.getByRole('button', { name: `聚焦${name}${CS_PLANNED.has(name) ? '（規劃中）' : ''}`, exact: true });

test.describe('regional world: flag off (default build)', () => {
  test.skip(ON, 'this build has the regional world');
  test('no /world route exists and nothing links to one', async ({ page, request }) => {
    for (const path of ['/world', ...MAPPED_REGION_IDS.map(id => `/world/${id}`), '/world/xx']) expect((await request.get(path)).status(), path).toBe(404);
    await page.goto('/');
    await expect(page.locator('a[href^="/world"]')).toHaveCount(0);
  });
});

test.describe('regional world: flag on', () => {
  test.skip(!ON, 'built without LOGIC_ISLAND_REGIONAL_WORLD=1');

  test('overview: every region and the hub, in 3D and in the guide; a region opens its map', async ({ page }) => {
    await page.goto('/world');
    for (const name of [...orderedRegions.map(r => `進入${r.name}`), '前往中央樞紐：互動實驗島']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible({ timeout: 30_000 });
    const guide = page.getByRole('navigation', { name: '世界導覽' });
    // The counts come from the catalog (regionLine): which islands are open is the registry's and the lesson-id tests'
    // contract, not this spec's (CURRICULUM_COUNT_AUDIT). The island totals stay pinned: 8, 7 and 6 subject islands.
    expect(['cs', 'ai', 'sys'].map(r => islandsInRegion(r as 'cs').length)).toEqual([8, 7, 6]);
    await expect(guide.getByRole('link', { name: new RegExp(`程式與資訊群島.*${regionLine('cs')}`) })).toHaveAttribute('href', '/world/cs');
    await expect(guide.getByRole('link', { name: new RegExp(`AI 人工智慧群島.*${regionLine('ai')}`) })).toHaveAttribute('href', '/world/ai');
    await expect(guide.getByRole('link', { name: new RegExp(`系統與雲端工程群島.*${regionLine('sys')}`) })).toHaveAttribute('href', '/world/sys');
    await expect(guide).toContainText('規劃中中央挑戰島');
    await expect(page.locator('a[href*="challenge"]')).toHaveCount(0);
    if (phone()) await page.getByRole('button', { name: '進入程式與資訊群島', exact: true }).tap(); else await page.getByRole('button', { name: '進入程式與資訊群島', exact: true }).click();
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(label(page, '資料庫應用島')).toBeVisible({ timeout: 30_000 });
  });

  test('CS region: eight islands, none planned since MIS-1 (planned ones would be marked), labels clear, every island at least 180 px wide on desktop', async ({ page }) => {
    await openRegion(page, '/world/cs');
    for (const name of CS) await expect(label(page, name)).toBeVisible();
    // MIS-1: no label says 規劃中 (管理資訊系統島's did until MIS-1).
    await expect(page.getByRole('button', { name: /^聚焦.*（規劃中）$/ })).toHaveCount(0);
    await expect(label(page, '基礎程式島')).toHaveAttribute('data-model-source', 'glb', { timeout: 30_000 });
    await expectLabelsClear(page);
    // Desktop: every island meets the 180 px target in the overview. Phones are judged in world-topology.spec.ts
    // (P8.3): the region as a whole in the overview, 88 px for the focused island.
    if (!phone()) for (const [id, w] of Object.entries(await islandWidths(page, 'cs'))) expect(w, id).toBeGreaterThanOrEqual(180);
    const list = page.getByRole('group', { name: '選擇學習島嶼' });
    await expect(list.getByRole('button')).toHaveCount(8);
    await expect(list.getByRole('button').nth(3)).toContainText('程式語言島20 堂課 · 6 個科目');
    // CN-1 to CN-5: 計算機網路島 is written to the end (20 lessons, nine units); SA-1: 系統分析與設計島 has SA01–SA05 in
    // three units; MIS-1: 管理資訊系統島 has MIS01–MIS03 in two units (it was an outline, 規劃中 預計 20 堂).
    // MIS-2: + MIS04–MIS05 in a third unit (流程與 IT 基礎建設). SA-2a: + SA06 in a fourth unit (使用案例與建模).
    // MIS-3: + MIS06–MIS09 in two more units (資料治理與資料品質, 企業系統). MIS-4b: + MIS10–MIS14, MIS10 in 企業系統 and three more
    // units (資料倉儲與商業智慧, 決策支援, 治理、風險與法規).
    await expect(list.getByRole('button').nth(5)).toContainText('計算機網路島20 堂課 · 9 個科目');
    await expect(list.getByRole('button').nth(6)).toContainText(listed('systems-analysis', '系統分析與設計島'));
    await expect(list.getByRole('button').nth(7)).toContainText(listed('information-systems', '管理資訊系統島'));
    await expect(list.getByRole('button').nth(7)).not.toContainText('規劃中');
    await expect(list.getByRole('button').nth(4)).toContainText('資料庫應用島20 堂課 · 6 個科目');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('AI region: seven islands (AI 基礎島 open since AIF-1, 大型語言模型島 since LLM-1, 生成式 AI 島 since GEN-1, AI 工程與 MLOps 島 since OPS-1, 機器學習島 since ML-1, 深度學習島 since DL-1, AI 代理島 planned), labels clear, islands at least 180 px wide on desktop', async ({ page }) => {
    await openRegion(page, '/world/ai');
    await expect(page.getByRole('button', { name: '聚焦AI 基礎島', exact: true })).toBeVisible();
    // LLM-1: its label is a written island's, while its landscape stays the planned-island one (mapState).
    await expect(page.getByRole('button', { name: '聚焦大型語言模型島', exact: true })).toBeVisible();
    // GEN-1: the same for 生成式 AI 島 (its landscape stays planned too).
    await expect(page.getByRole('button', { name: '聚焦生成式 AI 島', exact: true })).toBeVisible();
    // OPS-1: + AI 工程與 MLOps 島 (open, its landscape planned). Every other island is labelled 規劃中 while the catalog has no
    // published lesson on it (2026-12-14, since DL-1: AI 代理島).
    for (const island of islandsInRegion('ai')) await expect(page.getByRole('button', { name: `聚焦${island.name}${openOn(island.id) ? '' : '（規劃中）'}`, exact: true }), island.id).toBeVisible();
    await expectLabelsClear(page);
    // Desktop: 180 px in the overview. Phones: world-topology.spec.ts (P8.3), with no lowered floor here.
    if (!phone()) for (const [id, w] of Object.entries(await islandWidths(page, 'ai'))) expect(w, id).toBeGreaterThanOrEqual(180);
  });

  test('focus follows the address: choose, back, forward, deep link, unknown id, Escape up two levels', async ({ page }) => {
    await openRegion(page, '/world/cs');
    if (phone()) await label(page, '資料庫應用島').tap(); else await label(page, '資料庫應用島').click();
    await expect(page).toHaveURL(/\/world\/cs\?island=databases$/);
    const panel = page.getByRole('complementary', { name: '資料庫應用島科目清單' });
    await expect(panel.getByText('教材：已開放 20／20 堂')).toBeVisible();
    await expect(panel.locator('a[href^="/curriculum/"]')).toHaveCount(20);
    await expect(label(page, '資料庫應用島')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(label(page, '資料庫應用島')).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/island=databases$/);
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(label(page, '資料庫應用島')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/world$/);
    await page.goto('/world/cs?island=no-such-island');
    await expect(page).toHaveURL(/\/world\/cs$/);
    // Other parameters stay when the island changes (the P4 stress case of a review build relies on it).
    await page.goto('/world/cs?stress=glb');
    await expect(page.locator('canvas')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('group', { name: '選擇學習島嶼' }).getByRole('button', { name: /資料庫應用島/ }).click();
    await expect(page).toHaveURL(/\/world\/cs\?stress=glb&island=databases$/);
    await page.getByRole('button', { name: '返回全景' }).click();
    await expect(page).toHaveURL(/\/world\/cs\?stress=glb$/);
  });

  test('CICD-1: DevOps 與 CI/CD 島 is complete (CICD-7: CICD01–CICD15): its subjects panel lists its written lessons, no planned outline link', async ({ page }) => {
    await openRegion(page, '/world/sys?island=devops-cicd');
    await expect(page.getByRole('region', { name: 'DevOps 與 CI/CD 島教材入口' }).getByRole('link', { name: '查看課程大綱' })).toHaveCount(0);
    const subjects = page.getByRole('complementary', { name: 'DevOps 與 CI/CD 島科目清單' });
    await expect(subjects.getByText('DevOps 與 CI/CD 島：已完成 0／15 堂')).toBeVisible();
    await expect(subjects.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  });

  test('MIS-1: 管理資訊系統島 is open (MIS01–MIS03; MIS-2: MIS01–MIS05; MIS-3: MIS01–MIS09; MIS-4b: MIS01–MIS14): its subjects panel lists its written lessons, no planned outline link', async ({ page }) => {
    await openRegion(page, '/world/cs?island=information-systems');
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).toBeAttached();
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' }).getByRole('link', { name: '查看課程大綱' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).not.toContainText('規劃中');
    const subjects = page.getByRole('complementary', { name: '管理資訊系統島科目清單' });
    // MIS-2: + MIS04–MIS05. MIS-3: + MIS06–MIS09. MIS-4b: + MIS10–MIS14.
    await expect(subjects.getByText(`管理資訊系統島：已完成 0／${openOn('information-systems')} 堂`)).toBeVisible();
    await expect(subjects.locator('a[href^="/curriculum/"]')).toHaveCount(openOn('information-systems'));
    // 2026-12-08 (KNOWN_ISSUES P2): with every open lesson completed, the panel names the planned ones and never says 全部完成.
    const mis = catalogLessons.filter(l => l.islandId === 'information-systems'), open = mis.filter(l => l.lessonStatus === 'complete').map(l => l.lessonId);
    const unopened = mis.length - open.length;
    await page.evaluate(ids => {
      const at = '2026-12-08T10:00:00.000Z', lessons: Record<string, unknown> = {};
      for (const id of ids) lessons[id] = { startedAt: at, readAt: at, quiz: { correct: 5, total: 5, at }, completedAt: at };
      localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons }));
      dispatchEvent(new StorageEvent('storage', { key: 'logic-island.progress' }));
    }, open);
    await expect(subjects).toContainText(`管理資訊系統島：已完成 ${open.length}／${open.length} 堂`);
    if (unopened > 0) {
      await expect(subjects.getByText('已完成所有目前開放的課程')).toBeVisible();
      await expect(subjects).toContainText(`還有 ${unopened} 堂規劃中`);
      await expect(subjects).not.toContainText('全部完成');
    } else await expect(subjects.getByText('管理資訊系統島全部完成！')).toBeVisible();
  });

  test('KUB-1: Kubernetes 與可靠性工程島 is open (KUB-2: KUB01–KUB07; KUB-3: KUB01–KUB10; KUB-4: KUB01–KUB14); KUB-5: complete (KUB01–KUB15): its subjects panel lists its written lessons, no planned outline link', async ({ page }) => {
    await openRegion(page, '/world/sys?island=kubernetes-reliability');
    await expect(page.getByRole('region', { name: 'Kubernetes 與可靠性工程島教材入口' }).getByRole('link', { name: '查看課程大綱' })).toHaveCount(0);
    const subjects = page.getByRole('complementary', { name: 'Kubernetes 與可靠性工程島科目清單' });
    await expect(subjects.getByText('Kubernetes 與可靠性工程島：已完成 0／15 堂')).toBeVisible();
    await expect(subjects.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  });

  /* P1-37: `?stress=glb` is a review tool. What the map holds once it has stopped changing (the GLB arrives late). */
  const csName = orderedRegions.find(r => r.id === 'cs')!.name;
  const mapContents = async (page: Page) => {
    const read = () => page.evaluate(() => { const { meshes, instanced, instances } = (document.querySelector('canvas') as unknown as { __hexPerf: () => { meshes: number; instanced: number; instances: number } }).__hexPerf(); return `${meshes}/${instanced}/${instances}`; });
    let last = '', same = 0;
    await expect.poll(async () => { const now = await read(); same = now === last ? same + 1 : 0; last = now; return same; }, { timeout: 30_000, intervals: [400] }).toBeGreaterThanOrEqual(4);
    return last;
  };

  test('release build: /world/cs?stress=glb is the ordinary map, no stand-in models and no「效能測試替身」', async ({ page }) => {
    test.skip(REVIEW, 'a review build (LOGIC_ISLAND_WORLD_REVIEW=1) reads the parameter on purpose');
    await openRegion(page, '/world/cs');
    await expect(label(page, '資料庫應用島')).toBeVisible();
    const plain = await mapContents(page);
    for (const query of ['?stress=glb', '?stress=glb&review=1', '?STRESS=glb&stress=glb']) {
      await openRegion(page, `/world/cs${query}`);
      await expect(label(page, '資料庫應用島')).toBeVisible();
      expect(await mapContents(page), query).toBe(plain);
      await expect(page.getByRole('region', { name: `${csName}地圖`, exact: true })).toBeVisible();
      await expect(page.getByText('效能測試替身')).toHaveCount(0);
      expect(await page.locator('[aria-label*="效能測試替身"]').count(), query).toBe(0);
    }
  });

  test('review build only: /world/cs?stress=glb adds the stand-in models and says so', async ({ page }) => {
    test.skip(!REVIEW, 'built without LOGIC_ISLAND_WORLD_REVIEW=1');
    await openRegion(page, '/world/cs');
    await expect(label(page, '資料庫應用島')).toBeVisible();
    const plain = await mapContents(page);
    await openRegion(page, '/world/cs?stress=glb');
    await expect(page.getByRole('region', { name: `${csName}地圖（效能測試替身）`, exact: true })).toBeVisible();
    await expect.poll(() => mapContents(page), { timeout: 60_000 }).not.toBe(plain);
  });

  test('a planned island: its description and「規劃中」, no lesson link, no progress, no「已開放」', async ({ page }) => {
    // The AI region: UX-1 opened UX 研究島, the design region's last planned island and the example before (UI 設計島 was,
    // until UI-1), and DL-1 深度學習島, the next one: AI 代理島, still an outline, stands in for it.
    await openRegion(page, '/world/ai?island=ai-agents');
    const detail = page.getByRole('region', { name: 'AI 代理島教材入口' });
    await expect(detail).toContainText('規劃中預計 25 堂，尚未開放課程');
    // P8.2 (D4): its one link is its outline on the region's 2D overview; no lesson page exists to link to.
    await expect(detail.getByRole('link')).toHaveCount(1);
    await expect(detail.getByRole('link', { name: '查看課程大綱' })).toHaveAttribute('href', '/regions/ai#island-ai-agents');
    for (const text of ['已開放', '已完成', '進行中']) await expect(page.getByText(text)).toHaveCount(0);
    // (The site header's 開始學習 links F01; the map and its list link nothing.)
    await expect(page.locator('main a[href^="/curriculum/"]')).toHaveCount(0);
  });

  test('keyboard: a label takes focus and Enter focuses its island', async ({ page }) => {
    await openRegion(page, '/world/cs');
    // MIS-1 opened 管理資訊系統島 (the planned example before; SA-1 opened 系統分析與設計島, the one before that): the CS
    // region has no planned island, so its label is an open island's.
    await label(page, '管理資訊系統島').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/island=information-systems$/);
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).toBeAttached();
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).not.toContainText('規劃中');
    // A planned island, in the AI region (AI 代理島, still an outline; CLD-1 opened 雲端基礎設施島, the systems region's last).
    await openRegion(page, '/world/ai');
    await page.getByRole('button', { name: '聚焦AI 代理島（規劃中）', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/island=ai-agents$/);
    await expect(page.getByRole('region', { name: 'AI 代理島教材入口' })).toContainText('規劃中');
  });

  test('mouse hover over an island lights its label', async ({ page }) => {
    test.skip(phone(), '觸控沒有 hover');
    await openRegion(page, '/world/cs');
    const world = regionLayout('cs').layout.world, center = world.settlements.find(s => s.islandId === 'systems-analysis')!.center;
    const [x, z] = hexToWorld(center, world.size);
    const point = await page.evaluate(([px, pz]) => { const p = (document.querySelector('canvas') as unknown as Probe).__hexProject(px, .55, pz); return Array.isArray(p) ? p : [p.x, (p as { y: number }).y]; }, [x, z]);
    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.move(box.x + point[0], box.y + point[1]);
    await expect(label(page, '系統分析與設計島')).toHaveAttribute('data-hovered', 'true');
  });

  test('phones: each pin has a 44 px touch area', async ({ page }) => {
    test.skip(!phone(), '只在手機');
    await openRegion(page, '/world/cs');
    const area = await label(page, '程式語言島').evaluate(b => { const s = getComputedStyle(b, '::before'); return [parseFloat(s.width), parseFloat(s.height)]; });
    expect(area).toEqual([44, 44]);
  });

  /* ------------------------------------------------------------------ P8.2 multi-region world */

  test('P8.2 overview: one guide entry and one label per registry region, labels apart and on the stage, no sideways scroll', async ({ page }) => {
    await page.goto('/world');
    const guide = page.getByRole('navigation', { name: '世界導覽' });
    for (const region of orderedRegions) {
      await expect(page.getByRole('button', { name: `進入${region.name}`, exact: true })).toBeVisible({ timeout: 30_000 });
      await expect(guide.locator(`a[data-region-entry="${region.id}"]`)).toHaveAttribute('href', `/world/${region.id}`);
      // The way in without WebGL stays beside it.
      await expect(guide.getByRole('link', { name: `${region.name}的清單總覽（不需 3D）` })).toHaveAttribute('href', `/regions/${region.id}`);
    }
    await expect(guide.locator('a[data-region-entry]')).toHaveCount(orderedRegions.length);
    await expect(guide).toContainText(`${String(orderedRegions.length).padStart(2, '0')} REGIONS`);
    const geo = await page.evaluate(() => {
      const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom }; };
      const guide = document.querySelector('nav[aria-label="世界導覽"]')!;
      return { canvas: rect(document.querySelector('canvas')!), guide: rect(guide), wide: innerWidth > 780,
        labels: [...document.querySelectorAll('button[data-target]')].map(b => ({ id: (b as HTMLElement).dataset.target!, ...rect(b) })) };
    });
    expect(geo.labels.map(l => l.id).sort()).toEqual([...orderedRegions.map(r => r.id as string), 'hub'].sort());
    for (const [i, a] of geo.labels.entries()) for (const b of geo.labels.slice(i + 1)) expect(a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b, `${a.id}／${b.id} 重疊`).toBe(false);
    for (const l of geo.labels) {
      expect(l.x >= geo.canvas.x - 1 && l.r <= geo.canvas.r + 1 && l.y >= geo.canvas.y - 1 && l.b <= geo.canvas.b + 1, `${l.id} 在場景內`).toBe(true);
      if (geo.wide) expect(l.r > geo.guide.x && l.x < geo.guide.r && l.b > geo.guide.y && l.y < geo.guide.b, `${l.id} 不在導覽下`).toBe(false);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  for (const regionId of MAPPED_REGION_IDS.filter(id => regionLayout(id).source === 'lattice')) {
    const region = orderedRegions.find(r => r.id === regionId)!, islands = islandsInRegion(regionId);
    test(`P8.2 ${regionId} region: every registry island on the map and in the list, planned ones marked, labels clear`, async ({ page }) => {
      await openRegion(page, `/world/${regionId}`);
      for (const island of islands) await expect(page.getByRole('button', { name: `聚焦${island.name}${island.status === 'planned' ? '（規劃中）' : ''}`, exact: true })).toBeVisible();
      await expectLabelsClear(page);
      const list = page.getByRole('group', { name: '選擇學習島嶼' });
      await expect(list.getByRole('button')).toHaveCount(islands.length);
      // AIF-1 (2026-11-22): an open island (AI 基礎島) lists its written lessons; a planned one says 規劃中 and its count.
      for (const [i, island] of islands.entries()) {
        const choice = list.getByRole('button').nth(i), open = catalogLessons.filter(l => l.islandId === island.id && l.lessonStatus === 'complete').length;
        if (island.status === 'planned') await expect(choice).toContainText(`${island.name}規劃中 預計 ${island.lessonCount} 堂`);
        else { await expect(choice).toContainText(`${island.name}${open} 堂課`); await expect(choice).not.toContainText('規劃中'); }
      }
      // The lab island is offered as the shared hub, not as one of the region's islands; the 2D overview is the other way.
      const more = page.getByRole('navigation', { name: `${region.name}以外` });
      await expect(more).toContainText(`${region.name}共 ${islands.length} 座學科島`);
      await expect(more.getByRole('link', { name: /互動實驗島/ })).toHaveAttribute('href', '/learn');
      await expect(more.getByRole('link', { name: /清單總覽/ })).toHaveAttribute('href', `/regions/${regionId}`);
      await expect(page.locator('main a[href^="/curriculum/"]')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('P8.2 (D5) a focused island is at least 88 px wide on phones (180 px on desktop) in every region', async ({ page }) => {
    test.setTimeout(120_000);
    for (const regionId of MAPPED_REGION_IDS) {
      const ids = islandsInRegion(regionId).map(i => i.id), id = ids.at(-1)!;
      await openRegion(page, `/world/${regionId}?island=${id}`);
      await expect(page.getByRole('region', { name: `${getIsland(id)!.name}教材入口` })).toBeVisible();
      // The camera lands at once with reduced motion; the probe reads the settled view.
      await expect.poll(async () => (await islandWidths(page, regionId))[id], { timeout: 15_000, message: `${regionId}/${id}` }).toBeGreaterThanOrEqual(phone() ? 88 : 180);
    }
  });

  test('P8.2 CS region: the lab island is the shared hub, not one of the eight', async ({ page }) => {
    await openRegion(page, '/world/cs');
    await expect(page.getByRole('group', { name: '選擇學習島嶼' }).getByRole('button', { name: /互動實驗島/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^聚焦互動實驗島/ })).toHaveCount(0);
    const more = page.getByRole('navigation', { name: '程式與資訊群島以外' });
    await expect(more).toContainText('程式與資訊群島共 8 座學科島。互動實驗島是各群島共用的工具島，不屬於這個群島。');
    await expect(more.getByRole('link', { name: /互動實驗島/ })).toHaveAttribute('href', '/learn');
  });

  test('P8.2 keyboard map controls: arrows pan, 0 returns to the overview, Escape gives the focus back level by level', async ({ page }) => {
    test.skip(phone(), '鍵盤操作在桌機驗證');
    await openRegion(page, '/world/cs');
    const map = page.getByRole('group', { name: /^地圖鍵盤操作/ }), reset = page.getByRole('button', { name: '返回全景' });
    await expect(reset).toBeDisabled();
    const before = await islandWidths(page, 'cs');
    const center = () => page.evaluate(() => { const p = (document.querySelector('canvas') as unknown as Probe).__hexProject(0, .55, 0); return Array.isArray(p) ? p[0] : p.x; });
    const x0 = await center();
    await map.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(reset).toBeEnabled();
    expect(Math.abs((await center()) - x0), '地圖平移').toBeGreaterThan(60);
    await page.keyboard.press('0');
    await expect(reset).toBeDisabled();
    expect(Math.abs((await center()) - x0), '回到全景').toBeLessThan(2);
    await page.keyboard.press('+');
    await expect(reset).toBeEnabled();
    expect((await islandWidths(page, 'cs')).databases).toBeGreaterThan(before.databases * 1.1);
    await page.keyboard.press('Home');
    await expect(reset).toBeDisabled();
    // Camera bounds: however far the keys push, the map's middle stays on the stage.
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
    const box = (await page.locator('canvas').boundingBox())!;
    await expect.poll(async () => { const x = await center(); return x > -box.width && x < box.width * 2; }).toBe(true);
    await page.keyboard.press('0');
    // Focus management: Escape from an island puts the focus on its label; Escape again on the region's guide entry.
    await label(page, '資料庫應用島').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/island=databases$/);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(label(page, '資料庫應用島')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/world$/);
    await expect(page.locator('a[data-region-entry="cs"]')).toBeFocused();
  });

  test('P8.2 phones: the map takes two fingers for zoom and pan, one for turning; the overview labels are 44 px targets', async ({ page }) => {
    test.skip(!phone(), '只在手機');
    await page.goto('/world');
    const sys = page.getByRole('button', { name: '進入系統與雲端工程群島', exact: true });
    await expect(sys).toBeVisible({ timeout: 30_000 });
    const target = await sys.evaluate(b => { const s = getComputedStyle(b, '::before'), r = b.getBoundingClientRect(); return { height: parseFloat(s.height), width: r.width }; });
    expect(target.height).toBe(44);
    expect(target.width).toBeGreaterThanOrEqual(44);
    await sys.tap();
    await expect(page).toHaveURL(/\/world\/sys$/);
    await expect(page.locator('canvas')).toBeVisible({ timeout: 30_000 });
    // One finger still scrolls the page vertically (touch-action pan-y on the map).
    await expect.poll(() => page.locator('canvas').evaluate(c => getComputedStyle(c).touchAction)).toBe('pan-y');
    await page.getByRole('group', { name: '選擇學習島嶼' }).getByRole('button', { name: /Docker 容器島/ }).tap();
    await expect(page).toHaveURL(/\/world\/sys\?island=docker-containers$/);
    // DKR-1: Docker 容器島 is open, so it has a subjects panel with its written lessons instead of a planned island's outline link.
    await expect(page.getByRole('region', { name: 'Docker 容器島教材入口' }).getByRole('link', { name: '查看課程大綱' })).toHaveCount(0);
    const subjects = page.getByRole('complementary', { name: 'Docker 容器島科目清單' });
    await expect(subjects.getByText('Docker 容器島：已完成 0／15 堂')).toBeVisible();
    await expect(subjects.locator('a[href^="/curriculum/"]')).toHaveCount(15);
  });

  // Without WebGL the renderer logs its failure, so this one runs without the console guard (as on the home page).
  base('without WebGL: the overview guide and each region list still reach every island; planned ones say so', async ({ page }) => {
    await withoutWebGL(page);
    await page.goto('/world');
    await expect(page.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('navigation', { name: '世界導覽' }).getByRole('link', { name: /程式與資訊群島.*座學科島/ }).click();
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(page.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
    // MIS-1 opened 管理資訊系統島, the CS region's planned example before (SA-1 opened 系統分析與設計島, the one before
    // that): it is listed as open now, and a planned island is checked in the systems region below.
    await chooseIsland(page, '管理資訊系統島').click();
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).toBeVisible();
    await expect(page.getByRole('region', { name: '管理資訊系統島教材入口' })).not.toContainText('規劃中');
    // 程式語言島 is written to the end (course production batches 1–5): it is listed as open, not planned, and the page
    // links no outline-only lesson of any island.
    // (Its subjects open in the panel over the 3D map, which this no-WebGL list does not have, as for 資料庫應用島.)
    await chooseIsland(page, '程式語言島').click();
    await expect(page.getByRole('region', { name: '程式語言島教材入口' })).toBeVisible();
    await expect(page.getByRole('region', { name: '程式語言島教材入口' })).not.toContainText('規劃中');
    const hrefs = await page.locator('a[href^="/curriculum/"]').evaluateAll(links => links.map(a => a.getAttribute('href')));
    expect(hrefs.filter(href => OUTLINE_PAGES.has(href!))).toEqual([]);
    await chooseIsland(page, '資料庫應用島').click();
    await expect(page).toHaveURL(/island=databases$/);
    // With no map there is no label to wait for: Escape puts the focus on the island's list entry.
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/world\/cs$/);
    await expect(chooseIsland(page, '資料庫應用島')).toBeFocused();
    // A planned island (MIS-1 left the CS region without one, CLD-1 the systems region): AI 代理島 in the AI region says so,
    // and its one link is its outline, never a lesson page.
    await page.goto('/world/ai');
    await expect(page.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
    await chooseIsland(page, 'AI 代理島').click();
    await expect(page.getByRole('region', { name: 'AI 代理島教材入口' })).toContainText('規劃中');
    await expect(page.getByRole('region', { name: 'AI 代理島教材入口' }).getByRole('link')).toHaveCount(1);
    await expect(page.getByRole('region', { name: 'AI 代理島教材入口' }).locator('a[href^="/curriculum/"]')).toHaveCount(0);
  });

  // P1-38: the central hub stands for all of /learn, so the number it states is the number of labs /learn offers.
  test('the central hub states as many labs as /learn has open: the same number on every region map and on /learn', async ({ page }) => {
    await page.goto('/learn');
    const open = await page.locator('a.course-card').count();
    expect(open).toBeGreaterThan(await page.locator('a.course-card:not([data-kind="tool"])').count());
    await expect(page.locator('.catalog-summary')).toContainText(`${String(open).padStart(2, '0')} 個互動實驗開放中`);
    for (const regionId of MAPPED_REGION_IDS) {
      await page.goto(`/world/${regionId}`);
      const hub = page.locator('nav[aria-label$="以外"] a[href="/learn"]');
      await expect(hub, regionId).toContainText(`${open} 個互動實驗`);
      expect((await hub.innerText()).match(/\d+ 個互動實驗/g), regionId).toEqual([`${open} 個互動實驗`]);
    }
  });
});
