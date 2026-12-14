import { expect, type Page } from '@playwright/test';
import { islandsInRegion } from '../src/content/world';
import { catalogLessons } from '../src/content/world/catalog';
import { ON, openRegion, test } from './world-helpers';

/*
 * P9 S1: island interaction targets as typed, validated routes. The home map is unchanged (S0 decision 6): its
 * foundations workshop still leads to /learn. On a region map (a build made with LOGIC_ISLAND_REGIONAL_WORLD=1) the
 * workshop leads to the island's own syllabus (S0 decision 4), and a planned island offers no course entry at all.
 */
const places = (page: Page, island: string) => page.getByRole('region', { name: `${island}地點` });
const poi = (page: Page, island: string, node: string) => places(page, island).locator(`button[data-target="${node}"]`);

test('every published island\'s syllabus anchor exists on /curriculum and lands on its heading', async ({ page }) => {
  const published = (['cs', 'ai', 'design', 'web', 'sys'] as const).flatMap(r => islandsInRegion(r)).filter(i => i.status !== 'planned');
  // programming-languages: PL01–PL05 published in course production batch 1.
  // CN-1 (2026-11-22): the computer-networks island opened with CN01–CN05; AIF-1 opened the AI foundations island; LNX-1 the Linux systems island.
  // SRV-1 opened the network and servers island; LLM-1 the large-language-models island, GEN-1 the generative-ai island, WEB-1 the web foundations island, RWD-1 the responsive design island and MOB-1 the mobile apps island (in region order: ai, web, sys).
  // DKR-1 opened the Docker containers island, between the Linux systems and network servers islands (the world's order).
  // CICD-1 opened the DevOps and CI/CD island, after network servers (the cloud infrastructure island between them was planned;
  // CLD-1 opened it).
  // KUB-1 opened the Kubernetes and reliability island, after DevOps and CI/CD.
  // FE-1 opened the frontend island, after the web foundations island.
  // SA-1 opened the systems analysis and design island, after the networks island (the cs region: PL, DB, CN, SA, MIS).
  // MIS-1 opened the information systems island, after the systems analysis and design island (the cs region's last).
  // UI-1 opened the UI design island, the design region's first open island (between the ai and web regions).
  // IXD-1a opened the interaction design island, the design region's second (after UI; UX between them opened in UX-1).
  // OPS-1 opened the AI engineering island, the ai region's last open island (after GEN; AG between them is planned).
  // DSY-1 opened the design systems island, the design region's third (after IXD); CLD-1 the cloud infrastructure island,
  // between the server and DevOps islands.
  // ML-1 opened the machine learning island, between the AI foundations and large language models islands.
  expect(published.map(i => i.id)).toEqual(['foundations', 'structures', 'algorithms', 'programming-languages', 'databases', 'networks', 'systems-analysis', 'information-systems', 'ai-foundations', 'machine-learning', 'deep-learning', 'large-language-models', 'generative-ai', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps', 'linux-systems', 'docker-containers', 'network-servers', 'cloud-infrastructure', 'devops-cicd', 'kubernetes-reliability']);
  for (const island of published) {
    await page.goto(`/curriculum#island-${island.id}`);
    const heading = page.locator(`#island-${island.id}`);
    await expect(heading).toContainText(island.name);
    await expect(heading).toBeInViewport();
    // The syllabus under the anchor lists the island's published lessons.
    const first = catalogLessons.find(l => l.islandId === island.id && l.lessonStatus === 'complete')!;
    await expect(page.locator(`main a[href="/curriculum/${first.slug}"]`).first()).toBeAttached();
  }
});

/**
 * P9.8a: a build made with LOGIC_ISLAND_P9_PROTOTYPE=1 has the P9 world overview at /, not the home map, so the home
 * map's own test runs only where / is the home map; the P9 test below checks the same workshop on the P9 region page.
 */
const P9 = process.env.LOGIC_ISLAND_P9_PROTOTYPE === '1';

test('home map (unchanged): the foundations workshop is named 學習路線 and leads to /learn', async ({ page }) => {
  test.skip(P9, 'with LOGIC_ISLAND_P9_PROTOTYPE=1, / is the P9 world overview (no home map)');
  await page.goto('/?island=foundations');
  const workshop = poi(page, '基礎程式島', 'Building_Workshop');
  await expect(workshop).toBeVisible({ timeout: 30_000 });
  await expect(workshop).toHaveText(/工坊\s*學習路線/);
  await expect(workshop).toHaveAttribute('data-route', 'labs');
  await expect(places(page, '基礎程式島').locator('button[data-target]')).toHaveCount(3);
  await workshop.click();
  await expect(page).toHaveURL(/\/learn$/);
});

test('P9 build: the CS region page\'s foundations workshop leads to the island\'s own syllabus', async ({ page }) => {
  test.skip(!P9, 'needs a build with LOGIC_ISLAND_P9_PROTOTYPE=1');
  await page.goto('/?island=foundations');
  // The P9 world overview has no island to focus; the island lives on its region page.
  await expect(places(page, '基礎程式島')).toHaveCount(0);
  await page.goto('/cs?island=foundations');
  const workshop = poi(page, '基礎程式島', 'Building_Workshop');
  await expect(workshop).toBeVisible({ timeout: 30_000 });
  await expect(workshop).toHaveText(/工坊\s*課綱/);
  await expect(workshop).toHaveAttribute('data-route', 'syllabus');
  await workshop.click();
  await expect(page).toHaveURL(/\/curriculum#island-foundations$/);
});

test.describe('region map (flag on)', () => {
  test.skip(!ON, 'built without LOGIC_ISLAND_REGIONAL_WORLD=1');

  test('the foundations workshop leads to the island\'s own syllabus; lighthouse and dock give information', async ({ page }) => {
    await openRegion(page, '/world/cs?island=foundations');
    const workshop = poi(page, '基礎程式島', 'Building_Workshop');
    await expect(workshop).toHaveText(/工坊\s*課綱/);
    await expect(workshop).toHaveAttribute('data-route', 'syllabus');
    for (const [node, text] of [['Landmark_Lighthouse', '基礎程式島的地標'], ['Dock_Entry', '群島的入口']] as const) {
      const button = poi(page, '基礎程式島', node);
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(places(page, '基礎程式島').getByRole('status')).toContainText(text);
    }
    // Keyboard: the workshop button takes the focus and Enter follows the route.
    await workshop.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/curriculum#island-foundations$/);
    const heading = page.locator('#island-foundations');
    await expect(heading).toContainText('基礎程式島');
    await expect(heading).toBeInViewport();
    // Nothing on the region map sends the foundations island's course entry to /learn any more.
    await page.goBack();
    await expect(places(page, '基礎程式島').locator('button[data-route="labs"]')).toHaveCount(0);
  });

  test('a planned island has no place list and no course entry, in every region that still has one', async ({ page }) => {
    // DKR-1 opened docker-containers, so the systems region's example is cloud-infrastructure (still planned); SA-1 opened
    // systems-analysis, so the CS region's example was information-systems. FE-5 completed the frontend island, the web
    // region's last planned one, and MIS-1 opened information-systems, the CS region's last planned one: neither region
    // has a planned island left, which this asserts instead. UI-1 opened ui-design, the design region's example before,
    // and UX-1 ux-research, the one after it: the design region has no planned island left either.
    expect(islandsInRegion('web').filter(i => i.status === 'planned').map(i => i.id)).toEqual([]);
    expect(islandsInRegion('cs').filter(i => i.status === 'planned').map(i => i.id)).toEqual([]);
    // CLD-1 opened cloud-infrastructure, the systems region's last planned island.
    expect(islandsInRegion('sys').filter(i => i.status === 'planned').map(i => i.id)).toEqual([]);
    expect(islandsInRegion('design').filter(i => i.status === 'planned').map(i => i.id)).toEqual([]);
    // ML-1 opened machine-learning and DL-1 deep-learning, the AI region's examples before: ai-agents (still planned) stands in.
    for (const [region, island] of [['ai', 'ai-agents']] as const) {
      expect(islandsInRegion(region).find(i => i.id === island)?.status, island).toBe('planned');
      await openRegion(page, `/world/${region}?island=${island}`);
      await expect(page.getByRole('region', { name: /地點$/ })).toHaveCount(0);
      await expect(page.locator('button[data-route]')).toHaveCount(0);
      await expect(page.locator('main a[href^="/curriculum/"]')).toHaveCount(0);
      await expect(page.locator('main a[href^="/curriculum#"]')).toHaveCount(0);
    }
  });
});
