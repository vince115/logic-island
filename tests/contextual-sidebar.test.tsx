// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lessons } from '@/content/curriculum';
import { islandsInRegion, orderedRegions, subjectIslands } from '@/content/world';
import { SiteSidebar } from '@/components/nav/site-sidebar';
import { empty, markRead, recordQuiz, STORAGE_KEY } from '@/lib/progress';
import { courseTree, islandCover, islandPreviews, islandsOfTree, labTree, lessonIdsIn, nodesOf, OVERVIEW_PREVIEW, regionCards, registryId, scopeOf, type NavArea } from '@/lib/nav/site-nav';

/*
 * V1.0.1: the sidebar beside a lesson or an island shows that island alone, beside a region that region alone, and the whole tree
 * only beside the whole curriculum. The real sidebar with the real tree, for every island, region and lesson of the registry: no name or
 * number is written here. e2e/contextual-sidebar.spec.ts goes through the pages in a browser.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let path = '/', root: Root, box: HTMLElement;
vi.mock('next/navigation', () => ({ usePathname: () => path }));
vi.mock('next/link', () => ({ default: ({ prefetch, ...rest }: { prefetch?: unknown; href: string }) => <a {...rest} data-ahead={String(prefetch)}/> }));
vi.mock('next/image', () => ({ default: ({ src }: { src: string }) => <span data-image={src}/> }));

const tree = courseTree(), previews = islandPreviews(), regions = regionCards();
const slug = (l: { slug: string }) => `/curriculum/${l.slug}`, lessonsOf = (id: string) => lessons.filter(l => l.islandId === id);
const hrefs = (el: Element | null) => [...el!.querySelectorAll('a')].map(a => a.getAttribute('href')!);
const nav = (name: string) => box.querySelector(`#site-sidebar nav[aria-label="${name}"]`);
const go = async (address: string, area: NavArea = 'curriculum') => {
  history.replaceState(null, '', address); path = location.pathname;
  await act(async () => root.render(<SiteSidebar area={area} tree={area === 'labs' ? labTree() : tree} previews={previews} overview={OVERVIEW_PREVIEW} regions={regions} trials={false}><main/></SiteSidebar>));
};
/** Opens every closed group within `at`, so that all it holds is in the page: a layer at a time, each layer in one render (one render a click took seconds in CI). */
const openAll = async (at: Element = box.querySelector('#site-sidebar')!) => {
  for (let closed; (closed = [...at.querySelectorAll<HTMLButtonElement>('nav [aria-expanded="false"]')]).length;) await act(async () => closed.forEach(b => b.click()));
};

beforeEach(() => { localStorage.clear(); box = document.body.appendChild(document.createElement('div')); root = createRoot(box); });
afterEach(async () => { await act(async () => root.unmount()); box.remove(); });

/** What the sidebar of one island is to have, and nothing else. */
async function expectIsland(id: string) {
  const island = subjectIslands.find(i => i.id === id)!, region = orderedRegions.find(r => r.id === island.regionId)!, own = lessonsOf(id), side = box.querySelector('#site-sidebar')!;
  expect(side.querySelector('strong')!.textContent).toBe(island.name);
  expect(side.textContent).toContain(`島嶼 · ${region.name}`);
  expect(side.querySelector('[data-image]')!.getAttribute('data-image')).toBe(islandCover(id));
  expect(side.textContent).toContain(`已完成 0／${own.length} 堂`);
  expect(hrefs(nav('上一層'))).toEqual([`/regions/${region.id}`]); expect(nav('上一層')!.textContent).toBe(`返回${region.name}`);
  expect(hrefs(nav('學習區域'))).toEqual(['/', '/curriculum']);
  await openAll();
  const list = nav(`${island.name}目錄`);
  expect(hrefs(list).sort()).toEqual(own.map(slug).sort());
  // By level, and nothing above a level: no region and no island is a row here.
  expect([...list!.querySelectorAll('button')].every(b => b.dataset.kind === 'level')).toBe(true);
  for (const other of [...orderedRegions.filter(r => r !== region), ...subjectIslands.filter(i => i !== island)]) expect(side.querySelector('nav[aria-label$="目錄"]')!.textContent, other.name).not.toContain(other.name);
  // The only addresses of lessons in the whole sidebar are this island's.
  expect(hrefs(side).filter(h => h.startsWith('/curriculum/')).length).toBe(own.length);
  // Twice: in the panel and in the narrow rail that stands in its place when it is collapsed.
  expect([...new Set(hrefs(side).filter(h => h.startsWith('/regions/')))]).toEqual([`/regions/${region.id}`]);
}

describe('每座島的側欄只有這座島', () => {
  it('五個群島、二十九座島', () => { expect([orderedRegions.length, subjectIslands.length]).toEqual([5, 29]); });
  it.each(subjectIslands.map(i => [i.name, i.id] as const))('%s：課程頁與島嶼入口', async (_name, id) => {
    const first = lessonsOf(id)[0];
    await go(slug(first)); await expectIsland(id);
    expect(box.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    await go(`/curriculum#island-${id}`); await expectIsland(id);
    expect(box.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
  });
  it('島嶼入口：各難度一開始就展開，每一堂課都看得到；收合後記得', async () => {
    const { id, name } = subjectIslands[0]; await go(`/curriculum#island-${id}`);
    expect(hrefs(nav(`${name}目錄`)).sort()).toEqual(lessonsOf(id).map(slug).sort());
    const level = nav(`${name}目錄`)!.querySelector('button')!; expect(level.getAttribute('aria-expanded')).toBe('true');
    await act(async () => level.click()); expect(level.getAttribute('aria-expanded')).toBe('false');
    await act(async () => level.click()); expect(level.getAttribute('aria-expanded')).toBe('true');
  });
  it('學習進度照舊：完成的課有標記，數字跟著變', async () => {
    const [a] = lessonsOf(subjectIslands[0].id);
    const now = '2026-12-24T00:00:00.000Z'; localStorage.setItem(STORAGE_KEY, JSON.stringify(recordQuiz(markRead(empty(), a.lessonId, now), a.lessonId, 3, 3, now)));
    await go(slug(a)); expect(box.querySelector('#site-sidebar')!.textContent).toContain('已完成 1／');
    expect(box.querySelector('[aria-current="page"] [aria-label="已完成"]')).not.toBeNull();
  });
});

describe('520 堂課的導覽資料', () => {
  it('每一堂課的範圍就是它所屬的島與群島，目前的課在自己的難度裡', () => {
    expect(lessons).toHaveLength(520);
    for (const l of lessons) {
      const scope = scopeOf(tree, slug(l)); if (scope.kind !== 'island') throw new Error(`${l.lessonId}: ${scope.kind}`);
      const island = subjectIslands.find(i => i.id === l.islandId)!;
      expect([registryId(scope.island), registryId(scope.region!)], l.lessonId).toEqual([island.id, island.regionId]);
      const nodes = nodesOf(scope, tree); expect(lessonIdsIn(nodes).sort(), l.lessonId).toEqual(lessonsOf(island.id).map(x => x.lessonId).sort());
      expect(nodes.filter(n => 'children' in n && lessonIdsIn([n]).includes(l.lessonId)).map(n => n.id), l.lessonId).toEqual([`c:${island.id}:${l.difficulty}`]);
    }
  });
  it('島嶼與它的難度錨點都認得，別的錨點與不存在的島是完整課綱', () => {
    for (const { island } of islandsOfTree(tree)) for (const end of ['', '-beginner', '-advanced']) {
      const scope = scopeOf(tree, '/curriculum', `#island-${registryId(island)}${end}`); expect(scope.kind === 'island' && scope.island.id, end).toBe(island.id);
    }
    for (const hash of ['', '#main', '#region-ai', '#island-', '#island-nowhere']) expect(scopeOf(tree, '/curriculum', hash).kind, hash).toBe('all');
  });
});

describe('群島、完整課綱與互動實驗島', () => {
  it.each(orderedRegions.map(r => [r.name, r] as const))('%s：只有自己的學科島，每一座都進得去', async (name, region) => {
    await go(`/regions/${region.id}`); const own = islandsInRegion(region.id), list = nav(`${name}目錄`)!;
    expect(hrefs(list).sort()).toEqual([`/regions/${region.id}`, ...own.map(i => `/curriculum#island-${i.id}`)].sort());
    for (const i of own) expect(list.querySelector(`a[href="/curriculum#island-${i.id}"]`)!.textContent).toBe(`${i.name}${lessonsOf(i.id).length} 堂`);
    expect(list.querySelector('[aria-current="page"]')!.getAttribute('href')).toBe(`/regions/${region.id}`);
    expect(hrefs(nav('學習區域'))).toEqual(['/', '/curriculum']); expect(nav('上一層')).toBeNull();
    const side = box.querySelector('#site-sidebar')!; expect(side.querySelector('strong')!.textContent).toBe(name); expect(side.querySelector('[data-image]')).toBeNull();
    expect(side.textContent).toContain(`已完成 0／${own.reduce((n, i) => n + lessonsOf(i.id).length, 0)} 堂`);
    expect(hrefs(side).filter(h => h.startsWith('/regions/'))).toEqual([`/regions/${region.id}`]);
  });
  it('完整課綱：整棵樹都在，五大群島、每座島與每一堂課', async () => {
    await go('/curriculum'); const list = nav('學習群島目錄')!, islands: string[] = [], seen: string[] = [];
    const rows = (kind: string) => [...list.querySelectorAll<HTMLButtonElement>(`button[data-kind="${kind}"]`)], label = (b: Element) => b.querySelector('span')!.textContent!;
    const lessonLinks = (el: Element) => hrefs(el).filter(h => h.startsWith('/curriculum/'));
    expect(rows('region').map(label).sort()).toEqual(orderedRegions.map(r => r.name).sort()); expect(rows('island')).toEqual([]); expect(lessonLinks(list)).toEqual([]);
    // One region at a time, closed again before the next: while it is open, the whole list has its islands and lessons and no others.
    for (const region of orderedRegions) {
      const own = islandsInRegion(region.id), button = rows('region').find(b => label(b) === region.name)!;
      await act(async () => button.click()); await openAll(button.closest('li')!);
      expect(rows('island').map(label).sort(), region.name).toEqual(own.map(i => i.name).sort());
      for (const row of rows('island')) expect(lessonLinks(row.closest('li')!).sort(), label(row)).toEqual(lessonsOf(own.find(i => i.name === label(row))!.id).map(slug).sort());
      expect(lessonLinks(list).sort(), region.name).toEqual(own.flatMap(i => lessonsOf(i.id)).map(slug).sort());
      seen.push(...lessonLinks(list)); islands.push(...rows('island').map(label));
      await act(async () => button.click()); expect(rows('island'), region.name).toEqual([]); expect(lessonLinks(list), region.name).toEqual([]);
    }
    // All the regions together: every island and every lesson of the registry, once each.
    expect(islands.sort()).toEqual(subjectIslands.map(i => i.name).sort()); expect(seen.sort()).toEqual(lessons.map(slug).sort());
    expect(nav('學習區域')!.querySelector('[aria-current="true"]')!.getAttribute('href')).toBe('/curriculum');
  });
  it('互動實驗島：仍是實驗的目錄與三個入口', async () => {
    await go('/learn/bfs', 'labs'); expect(nav('互動實驗島目錄')!.querySelector('[aria-current="page"]')!.getAttribute('href')).toBe('/learn/bfs');
    expect(hrefs(nav('學習區域'))).toEqual(['/', '/curriculum', '/learn']); expect(nav('上一層')).toBeNull();
  });
});

describe('換頁不留下上一頁的內容', () => {
  it('島 → 別的群島的島 → 群島 → 完整課綱 → 島嶼入口，每一步都只有自己的', async () => {
    const [a, b] = [subjectIslands[0], subjectIslands.find(i => i.regionId !== subjectIslands[0].regionId)!];
    await go(slug(lessonsOf(a.id)[0])); await expectIsland(a.id); await go(slug(lessonsOf(b.id)[0])); await expectIsland(b.id);
    await go(`/regions/${a.regionId}`); expect(hrefs(box.querySelector('#site-sidebar')).filter(h => h.startsWith('/curriculum/'))).toEqual([]);
    await go('/curriculum'); expect(nav('學習群島目錄')).not.toBeNull(); expect(nav('上一層')).toBeNull();
  });
  it('同一頁上只有錨點改變（按連結、上一頁）也跟著換', async () => {
    const [a, b] = [subjectIslands[0], subjectIslands[9]]; await go('/curriculum'); expect(nav('學習群島目錄')).not.toBeNull();
    const to = async (hash: string, event: string) => { await act(async () => { history.replaceState(null, '', `/curriculum${hash}`); dispatchEvent(new Event(event)); }); };
    await to(`#island-${a.id}`, 'hashchange'); expect(nav(`${a.name}目錄`)).not.toBeNull();
    await to(`#island-${b.id}`, 'popstate'); expect(nav(`${b.name}目錄`)).not.toBeNull(); expect(nav(`${a.name}目錄`)).toBeNull();
    await to('', 'popstate'); expect(nav('學習群島目錄')).not.toBeNull();
  });
});
