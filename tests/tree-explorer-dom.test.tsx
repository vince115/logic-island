// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { EnsembleExplorerView } from '@/components/curriculum/ensemble-explorer';
import { TreeExplorerView } from '@/components/curriculum/tree-explorer';
import { shownNumber } from '@/lib/ml/chart';
import { rowsWhere } from '@/lib/ml/data';
import { BOOSTING_VIEWS, datasetOf, FOREST_VIEWS, TREE_VIEWS, type EnsembleExplorer, type EnsembleView, type TreeExplorer, type TreeView } from '@/lib/ml/lesson';
import { accuracyByDepth, accuracyByTrees, cutsOf, elected, errorsByRound, fitBoosting, fitForest, fitTree, leavesOf, outOfBag, pathOf, reportSplit, residualsAt, stability, votesOf } from '@/lib/ml/tree';
import { boosting, curve, forest, leaves, tree, treeContent } from './support/ml-fixture';

/*
 * ENG-ML4a: the tree and ensemble explorers. Every control is labelled; every chart has a name and its numbers in a
 * table; the views recompute from their settings, share them, and say so when nothing can be trained.
 */
afterEach(cleanup);
const content = treeContent();
const one = (views?: TreeView[], patch: Partial<TreeExplorer> = {}) => { const x = content.explorers[0] as TreeExplorer; return <TreeExplorerView explorer={{ ...x, views: views ?? x.views, ...patch }} dataset={datasetOf(content, x.dataset)}/>; };
const many = (which: 1 | 2, views?: EnsembleView[], patch: Partial<EnsembleExplorer> = {}) => { const x = content.explorers[which] as EnsembleExplorer; return <EnsembleExplorerView explorer={{ ...x, views: views ?? x.views, ...patch }} dataset={datasetOf(content, x.dataset)}/>; };
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const live = (container: HTMLElement) => [...container.querySelectorAll('[aria-live]')].map(e => e.textContent!).join(' ');
const table = (name: string | RegExp) => body(screen.getByRole('table', { name }));
const percent = (p: number) => `${shownNumber(p * 100)}%`;

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  for (const ul of container.querySelectorAll('ul')) expect([...ul.children].every(c => c.tagName === 'LI'), what).toBe(true);
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(120_000);
}

describe('both explorers', () => {
  it('start with the first view, say the data is illustrative, and switch views', () => {
    const { container, unmount } = render(one());
    expect(container.querySelector('[data-ml-explorer="tree"]')!.textContent).toContain('示意資料');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['試一個問題', '長出一棵樹', '決策邊界', '深度與準確率', '資料表']);
    fireEvent.click(views[4]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'false', 'true']);
    unmount();
    render(many(1));
    expect(within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button').map(b => b.textContent)).toEqual(['抽出來的列', '投票', '樹的數量', '穩定嗎', '資料表']);
    cleanup();
    render(many(2));
    expect(within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button').map(b => b.textContent)).toEqual(['一輪一輪補殘差', '輪數與誤差', '資料表']);
  });
  it('render every view the same on the server, with every control labelled and every chart named', () => {
    const shown = [...TREE_VIEWS.map(v => [v, one([v])] as const), ...FOREST_VIEWS.map(v => [`forest ${v}`, many(1, [v])] as const), ...BOOSTING_VIEWS.map(v => [`boosting ${v}`, many(2, [v])] as const)];
    for (const [name, view] of shown) {
      expect(renderToString(view), name).toBe(renderToString(view));
      const { container, unmount } = render(view);
      sound(container, name);
      unmount();
    }
  });
  it('say so when the settings leave nothing to train on', () => {
    const none = { test: 0.99, seed: 5 };
    for (const v of ['tree', 'boundary', 'depths'] as const) { render(one([v], { tree: tree({ split: none }) })); expect(screen.getByText(/切不出可以訓練的資料/)).toBeTruthy(); cleanup(); }
    for (const v of ['bootstrap', 'votes', 'trees', 'stability'] as const) { render(many(1, [v], { ensemble: forest({ split: none }) })); expect(screen.getByText(/切不出可以訓練的資料/)).toBeTruthy(); cleanup(); }
    for (const v of ['residuals', 'rounds'] as const) { render(many(2, [v], { ensemble: boosting({ split: none }) })); expect(screen.getByText(/切不出可以訓練的資料/)).toBeTruthy(); cleanup(); }
  });
});

describe('TreeExplorerView', () => {
  it('a question: both sides counted, the gain of every threshold, and the best one', () => {
    const { container } = render(one(['split']));
    const d = leaves(), all = rowsWhere(d), cuts = cutsOf(d, 'length', all);
    const check = (feature: string, threshold: number, criterion: 'gini' | 'entropy' = 'gini') => {
      const s = reportSplit(d, 'kind', criterion, feature, threshold, all)!;
      expect(table(/^問「/)).toEqual([['分裂前', s.counts, s.before], ['是（左邊）', s.left.counts, s.left.impurity], ['否（右邊）', s.right.counts, s.right.impurity]].map(([side, counts, value]) =>
        [side as string, ...(counts as number[]).map(String), String((counts as number[]).reduce((a, b) => a + b)), shownNumber(value as number, 2)]));
      expect(live(container)).toContain(`少了 ${shownNumber(s.gain, 2)}`);
    };
    check('length', cuts[Math.floor(cuts.length / 2)]);
    set('門檻', '20');
    check('length', cuts[20]);
    expect(live(container)).not.toContain('沒有別的問題');
    fireEvent.click(screen.getByRole('button', { name: '跳到最好的問題' }));
    expect(live(container)).toContain('沒有別的問題減少得更多');
    set('問哪一個特徵', 'width');
    set('不純度的算法', 'entropy');
    const widths = cutsOf(d, 'width', all);
    check('width', widths[Math.floor(widths.length / 2)], 'entropy');
    expect(live(container)).toContain('資訊增益');
  });
  it('the tree: a nested list, a point\'s way down it, and the rules', () => {
    const { container } = render(one(['tree']));
    const f = fitTree(leaves(), tree()), way = pathOf(f.tree, [7, 50]);
    expect(container.querySelectorAll('[data-leaf]')).toHaveLength(leavesOf(f.tree).length);
    expect(container.querySelectorAll('[data-on]')).toHaveLength(way.length);
    expect(live(container)).toContain(`長度 7.0、寬度 50）回答了 ${way.length - 1} 個問題`);
    expect(live(container)).toContain(`走到「${f.classes[way[way.length - 1].value]}」的葉子`);
    expect(container.querySelector('summary')!.textContent).toBe(`寫成規則（${leavesOf(f.tree).length} 條）`);
    set('要分類的寬度', '75');
    expect(live(container)).toContain('走到「羽葉」');
    set('最大深度', '0');
    expect(container.querySelectorAll('[data-leaf]')).toHaveLength(1);
    expect(live(container)).toContain('回答了 0 個問題');
  });
  it('the settings are shared between views and can be restored', () => {
    render(one(['depths', 'tree']));
    const list = accuracyByDepth(leaves(), tree(), 8);
    expect(body(document.querySelector('details table')!)).toEqual(list.map(l => [String(l.depth), String(l.leaves), percent(l.accuracy.train!), percent(l.accuracy.test!)]));
    set('最大深度', '5');
    expect(document.querySelector('[aria-live]')!.textContent).toContain(`最大深度 5（${list[5].leaves} 片葉子）`);
    fireEvent.click(screen.getByRole('button', { name: '長出一棵樹' }));
    expect((screen.getByLabelText('最大深度') as HTMLInputElement).value).toBe('5');
    fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
    expect((screen.getByLabelText('最大深度') as HTMLInputElement).value).toBe('3');
  });
  it('the boundary colours every class, and follows the seed', () => {
    const { container } = render(one(['boundary']));
    expect(container.querySelectorAll('path[class*="region"]')).toHaveLength(3);
    const before = container.querySelector('path[class*="region"]')!.getAttribute('d');
    set('切分的亂數種子', '9');
    expect(container.querySelector('path[class*="region"]')!.getAttribute('d')).not.toBe(before);
    set('切分的亂數種子', 'x');
    expect(container.textContent).toContain('目前仍使用 9');
  });
});

describe('EnsembleExplorerView, a forest', () => {
  it('bootstrap: how often each training row was drawn, tree by tree', () => {
    const { container } = render(many(1, ['bootstrap'])), f = fitForest(leaves(), forest());
    const chips = () => [...screen.getByRole('list', { name: /抽到的列/ }).children];
    expect(chips().map(c => c.textContent)).toEqual(f.split.train.map((r, i) => `${r + 1}×${f.trees[0].drawn[i]}`));
    set('看哪一棵樹', '4');
    expect(chips().filter(c => c.hasAttribute('data-out'))).toHaveLength(outOfBag(f, 3));
    expect(live(container)).toContain(`第 4 棵樹`);
    set('樹的數量', '2');
    expect(live(container)).toContain('第 2 棵樹');
    expect(container.querySelectorAll('details tbody tr')).toHaveLength(2);
  });
  it('votes: one for each tree, and the class with the most', () => {
    const { container } = render(many(1, ['votes'])), f = fitForest(leaves(), forest()), votes = votesOf(f, [7, 50]);
    expect(live(container)).toContain(f.classes.map((c, k) => `${c} ${votes[k]} 票`).join('、'));
    expect(live(container)).toContain(`森林說「${f.classes[elected(votes)]}」`);
    expect(screen.getByRole('list', { name: '每一棵樹投給誰' }).children).toHaveLength(15);
    set('要分類的寬度', '75');
    expect(live(container)).toContain('森林說「羽葉」');
  });
  it('trees: the accuracy of every number of trees, the out-of-bag rows too', () => {
    const { container } = render(many(1, ['trees']));
    expect(body(container.querySelector('details table')!)).toEqual(accuracyByTrees(leaves(), fitForest(leaves(), forest())).map(l => [String(l.trees), percent(l.accuracy.train!), percent(l.accuracy.test!), Number.isFinite(l.oob) ? percent(l.oob) : '—']));
    set('每次分裂抽幾個特徵來挑', '2');
    expect(live(container)).toContain('15 棵樹的準確率');
    set('樹的數量', '1');
    expect(container.querySelectorAll('details tbody tr')).toHaveLength(1);
    sound(container, 'one tree');
  });
  it('stability: one tree and the forest on eight splits', () => {
    const { container } = render(many(1, ['stability']));
    expect(table(/同一份資料切 8 次/)).toEqual(stability(leaves(), forest()).map(l => [String(l.seed), percent(l.tree), percent(l.forest)]));
    expect(live(container)).toMatch(/一棵樹平均 .*；森林平均 /);
  });
});

describe('EnsembleExplorerView, gradient boosting', () => {
  it('residuals: what is left after each round', () => {
    const { container } = render(many(2, ['residuals'])), b = fitBoosting(curve(), boosting());
    expect(live(container)).toContain('還沒有任何樹');
    set('做完幾輪', '10');
    expect(live(container)).toContain('做完 10 輪');
    expect(body(container.querySelector('details table')!).map(r => r[4])).toEqual(residualsAt(curve(), b, 10).map(r => shownNumber(r.residual, 3)));
    set('做完幾輪', '60');
    expect(live(container)).not.toContain('下一棵樹');
    set('學習率', '1');
    sound(container, 'rate 1');
  });
  it('rounds: the error of each part, where the validation error is least', () => {
    const { container } = render(many(2, ['rounds'])), list = errorsByRound(curve(), fitBoosting(curve(), boosting())), best = list.reduce((m, l) => l.errors.validation! < m.errors.validation! ? l : m);
    expect(live(container)).toContain('第 60 輪的 MSE');
    expect(live(container)).toContain(`驗證集的誤差在第 ${best.round} 輪最小`);
    set('停在第幾輪', '7');
    expect(live(container)).toContain(shownNumber(list[7].errors.test!, 3));
    set('總共幾輪', '20');
    expect(screen.getByLabelText('停在第幾輪').getAttribute('max')).toBe('20');
  });
});
