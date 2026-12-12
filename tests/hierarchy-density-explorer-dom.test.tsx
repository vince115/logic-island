// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DensityExplorerView } from '@/components/curriculum/density-explorer';
import { HierarchyExplorerView } from '@/components/curriculum/hierarchy-explorer';
import { ML17 } from '@/content/curriculum/content/ML17';
import { shownNumber } from '@/lib/ml/chart';
import { meanOf, silhouettes, spaceOf } from '@/lib/ml/cluster';
import type { MlDataset } from '@/lib/ml/data';
import { agglomerate, cut, dbscan, kDistances, leafOrder, LINKAGES, median } from '@/lib/ml/density';
import { DENSITY_VIEWS, HIERARCHY_VIEWS, type DensityExplorer, type DensityView, type HierarchyExplorer, type HierarchyView } from '@/lib/ml/lesson';

/*
 * ENG-ML7b: the hierarchy and density explorers, with ML17's own shops and check-ins. Every control is labelled; every
 * chart has a name and its numbers in a table or the status line; what they show is what src/lib/ml/density.ts finds.
 */
afterEach(cleanup);
const [shops, checkins] = ML17.ml!.datasets;
const tree = ML17.ml!.explorers.find(x => x.id === 'ml17-x-tree') as HierarchyExplorer;
const dense = ML17.ml!.explorers.find(x => x.id === 'ml17-x-density') as DensityExplorer;
const hierarchy = (views: HierarchyView[] = [...HIERARCHY_VIEWS], patch: Partial<HierarchyExplorer> = {}) => <HierarchyExplorerView explorer={{ ...tree, views, ...patch }} dataset={shops}/>;
const density = (views: DensityView[] = [...DENSITY_VIEWS], patch: Partial<DensityExplorer> = {}, dataset = checkins) => <DensityExplorerView explorer={{ ...dense, views, ...patch }} dataset={dataset}/>;
const shopSpace = spaceOf(shops, tree.hierarchy), checkinSpace = spaceOf(checkins, dense.density);
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const table = (name: string) => screen.getByRole('region', { name }).querySelector('table')!;
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(200_000);
}

describe('HierarchyExplorerView', () => {
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    for (const v of HIERARCHY_VIEWS) {
      const shown = hierarchy([v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      sound(container, v);
      expect(container.querySelector('[data-ml-explorer="hierarchy"]')!.textContent).toContain('示意資料');
      unmount();
    }
  });
  it('merges step by step: each distance and size from the engine, to one cluster and back', () => {
    const h = agglomerate(shopSpace, 'single');
    render(hierarchy(['merges']));
    expect(status()).toContain('共 24 群');
    press('下一步');
    const first = h.merges[0];
    expect(status()).toContain(`含第 ${first.a + 1} 列的群（1 點）和含第 ${first.b + 1} 列的群（1 點），single 距離 ${first.height.toFixed(3)}。剩 23 群`);
    press('合併到剩一群');
    const rows = body(table('做過的合併'));
    expect(rows).toHaveLength(23);
    expect(rows.map(r => r[2])).toEqual(h.merges.map(m => m.height.toFixed(3)));
    expect(rows[22]).toEqual(['23', `第 ${h.merges[22].a + 1} 列＋第 ${h.merges[22].b + 1} 列`, '1.936', '24']);
    // Another linkage starts again.
    choose('linkage（群與群的距離）', 'complete');
    expect(status()).toContain('共 24 群');
    expect(screen.queryByRole('region', { name: '做過的合併' })).toBeNull();
  });
  it('the dendrogram: the engine\'s leaves from left to right, and each cluster\'s rows at the cut', () => {
    const { container } = render(hierarchy(['dendrogram']));
    const leaves = () => [...container.querySelectorAll('svg[role="img"] > g > text')].map(t => t.textContent!).filter(t => /^\d+$/.test(t)).slice(-24);
    expect(leaves()).toEqual(leafOrder(agglomerate(shopSpace, 'single')).map(r => String(r + 1)));
    for (const linkage of LINKAGES) {
      choose('linkage（群與群的距離）', linkage);
      for (const k of [2, 3, 6]) {
        choose('切成幾群 k', String(k));
        const labels = cut(agglomerate(shopSpace, linkage), k), rows = body(table('切成 k 群時每一群的列'));
        expect(rows.map(r => r[1]), `${linkage} ${k}`).toEqual(Array.from({ length: k }, (_, c) => String(labels.filter(l => l === c).length)));
        expect(rows[0][2].split('、').map(Number)).toEqual(labels.flatMap((l, i) => l === 0 ? [i + 1] : []));
      }
    }
  });
  it('the four linkages side by side, each with its sizes and its mean silhouette', () => {
    const { container } = render(hierarchy(['linkages']));
    expect(container.querySelectorAll('figure svg[role="img"]')).toHaveLength(4);
    choose('切成幾群 k', '3');
    const rows = body(table('四種 linkage 的比較'));
    expect(rows.map(r => r.slice(1, 4).map(Number))).toEqual(LINKAGES.map(l => { const labels = cut(agglomerate(shopSpace, l), 3); return [0, 1, 2].map(c => labels.filter(x => x === c).length); }));
    expect(rows.map(r => r[4])).toEqual(LINKAGES.map(l => shownNumber(meanOf(silhouettes(shopSpace.points, cut(agglomerate(shopSpace, l), 3), 3)), 3)));
  });
  it('the table adds each row\'s cluster', () => {
    render(hierarchy(['table']));
    press('顯示全部 24 列');
    const labels = cut(agglomerate(shopSpace, 'single'), 3);
    expect(body(screen.getByRole('region', { name: `${shops.title}的資料表` }).querySelector('table')!).map(r => r[3])).toEqual(labels.map(l => `群 ${l + 1}`));
  });
  it('warns when two merges tie', () => {
    const tied: MlDataset = { ...shops, rows: [[0, 0], [1, 0], [2, 0], [5, 0], [9, 0], [14, 0], [20, 0], [27, 0]] };
    render(<HierarchyExplorerView explorer={{ ...tree, views: ['merges'] }} dataset={tied}/>);
    expect(screen.getByText(/先合併哪一對取決於電腦的捨入/)).toBeTruthy();
  });
});

describe('DensityExplorerView', () => {
  const counts = (eps: number, minSamples: number) => { const r = dbscan(checkinSpace, eps, minSamples); return { r, text: `${r.clusters} 群；核心點 ${r.kinds.filter(k => k === 'core').length}、邊界點 ${r.kinds.filter(k => k === 'border').length}、雜訊 ${r.kinds.filter(k => k === 'noise').length}` }; };
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    for (const v of DENSITY_VIEWS) {
      const shown = density([v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      sound(container, v);
      expect(container.querySelector('[data-ml-explorer="density"]')!.textContent).toContain('示意資料');
      unmount();
    }
  });
  it('counts clusters, core, border and noise points as the engine does, for each eps and min_samples', () => {
    const { container } = render(density(['dbscan']));
    expect(status()).toContain(`eps ＝ 0.4、min_samples ＝ 5：${counts(0.4, 5).text}`);
    // More than three clusters: numbers on the plot instead of colours, and no legend.
    expect(screen.queryByRole('list', { name: '群的圖例' })).toBeNull();
    expect(container.querySelectorAll('svg[role="img"] text[class*="clusterLabel"]')).toHaveLength(counts(0.4, 5).r.clusters);
    fireEvent.change(screen.getByLabelText('eps（鄰居的半徑）'), { target: { value: '1' } });
    expect(status()).toContain(`eps ＝ 1、min_samples ＝ 5：${counts(1, 5).text}`);
    expect(within(screen.getByRole('list', { name: '群的圖例' })).getAllByRole('listitem')).toHaveLength(2);
    expect(container.querySelectorAll('path[class*="noise"]')).toHaveLength(13);
    choose('min_samples（含自己）', '10');
    expect(status()).toContain(counts(1, 10).text);
    const rows = body(table('每一群的點數'));
    expect(rows.at(-1)).toEqual(['雜訊', '—', '—', String(counts(1, 10).r.kinds.filter(k => k === 'noise').length)]);
  });
  it('draws a row\'s eps range and says what the row is', () => {
    const { container } = render(density(['dbscan'], { density: { ...dense.density, eps: 1 } }));
    expect(container.querySelector('ellipse')).toBeNull();
    choose('畫出這一列的 eps 範圍', '129');
    expect(container.querySelector('ellipse')).toBeTruthy();
    expect(screen.getByText(/^第 130 列：eps 內有 3 點（含自己），是邊界點，在群 2。/)).toBeTruthy();
    choose('畫出這一列的 eps 範圍', '120');
    expect(screen.getByText(/^第 121 列：eps 內有 \d+ 點（含自己），是雜訊。/)).toBeTruthy();
  });
  it('the k-distances: their median and how many are above eps', () => {
    render(density(['kdistance'], { density: { ...dense.density, eps: 1 } }));
    const ks = kDistances(checkinSpace, 5);
    expect(status()).toContain(`線上方有 ${ks.filter(v => v > 1).length} 點不是核心點`);
    expect(status()).toContain(`k-距離的中位數 ${median(ks).toFixed(3)}`);
    choose('min_samples（含自己）', '10');
    expect(status()).toContain(`k-距離的中位數 ${median(kDistances(checkinSpace, 10)).toFixed(3)}`);
  });
  it('the table names each row\'s cluster and kind', () => {
    render(density(['table'], { density: { ...dense.density, eps: 1 } }));
    press('顯示全部 135 列');
    const rows = body(screen.getByRole('region', { name: `${checkins.title}的資料表` }).querySelector('table')!), { r } = counts(1, 5);
    expect(rows[129].slice(3)).toEqual(['群 2', '邊界點']);
    expect(rows.map(x => x[4])).toEqual(r.kinds.map(k => ({ core: '核心點', border: '邊界點', noise: '雜訊' })[k]));
  });
  it('keeps eps and min_samples from view to view, until they are restored', () => {
    render(density());
    press('k-距離圖');
    fireEvent.change(screen.getByLabelText('eps（鄰居的半徑）'), { target: { value: '1' } });
    press('DBSCAN');
    expect(status()).toContain(`eps ＝ 1、min_samples ＝ 5：${counts(1, 5).text}`);
    press('資料表');
    expect(screen.getByRole('columnheader', { name: /^群（eps 1、min_samples 5）/ })).toBeTruthy();
    press('DBSCAN');
    press('恢復預設設定');
    expect(status()).toContain(`eps ＝ 0.4、min_samples ＝ 5：${counts(0.4, 5).text}`);
  });
  it('warns when a pair of points is exactly eps apart', () => {
    const grid: MlDataset = { ...checkins, rows: Array.from({ length: 20 }, (_, i) => [i % 5, Math.floor(i / 5)]) };
    render(density(['dbscan'], { density: { ...dense.density, eps: 1 } }, grid));
    expect(screen.getByText(/它們算不算鄰居取決於電腦的捨入/)).toBeTruthy();
  });
});
