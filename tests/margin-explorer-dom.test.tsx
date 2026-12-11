// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { MarginExplorerView } from '@/components/curriculum/margin-explorer';
import { shownNumber } from '@/lib/ml/chart';
import { byPenalty, decisionAt, fitClassifier, scoreClassifier, streetAt, streetOf, supportRows } from '@/lib/ml/classification';
import { datasetOf, MARGIN_VIEWS, type MarginExplorer, type MarginView } from '@/lib/ml/lesson';
import { inside, marginContent, side } from './support/ml-fixture';

/*
 * ENG-ML5a: the margin explorer. Every control is labelled; every chart has a name and its numbers in a table; the views
 * recompute from their settings, and say so when nothing can be trained.
 */
afterEach(cleanup);
const content = marginContent(), gap = datasetOf(content, 'gap'), ring = datasetOf(content, 'ring');
const view = (which: 0 | 1, views?: MarginView[], patch: Partial<MarginExplorer> = {}) => { const x = content.explorers[which] as MarginExplorer; return <MarginExplorerView explorer={{ ...x, views: views ?? x.views, ...patch }} dataset={datasetOf(content, x.dataset)}/>; };
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const live = (container: HTMLElement) => [...container.querySelectorAll('[aria-live]')].map(e => e.textContent!).join(' ');
const percent = (p: number) => `${shownNumber(p * 100)}%`;
const at2 = (x: number) => shownNumber(x, 2);

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(200_000);
}

describe('MarginExplorerView', () => {
  it('starts with the first view, says the data is illustrative, and switches views', () => {
    const { container } = render(view(0));
    expect(container.querySelector('[data-ml-explorer="margin"]')!.textContent).toContain('示意資料');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['自己擺一條線', '決策邊界與街', 'C 與準確率', '資料表']);
    fireEvent.click(views[3]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true']);
  });
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    for (const [which, v] of [...MARGIN_VIEWS.filter(v => v !== 'kernels').map(v => [0, v] as const), [1, 'kernels'] as const, [1, 'boundary'] as const]) {
      const shown = view(which, [v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      sound(container, `${which} ${v}`);
      unmount();
    }
  });
  it('the street view: the width of the street around the learner\'s line, and the widest', () => {
    const { container } = render(view(0, ['street'])), s = streetOf(gap, ['x', 'y'], 'side');
    const width = streetAt(s, [1, 9]);
    expect(width).toBeDefined();
    expect(live(container)).toContain(`街寬 ${at2(width!.width)}`);
    // Moving the first height far up crosses the classes.
    const ranges = screen.getAllByRole('slider');
    fireEvent.change(ranges[0], { target: { value: '9.5' } });
    expect(streetAt(s, [9.5, 6])).toBeUndefined();
    expect(live(container)).toContain('沒有');
    fireEvent.change(ranges[0], { target: { value: '0' } });
    fireEvent.change(ranges[1], { target: { value: '10' } });
    const better = streetAt(s, [0, 10])!;
    expect(live(container)).toContain(`街寬 ${at2(better.width)}`);
    fireEvent.click(screen.getByLabelText('顯示最寬的街'));
    expect(live(container)).toContain(`最寬的街（虛線）寬 ${at2(s.widest!.width)}`);
    expect(s.widest!.width).toBeGreaterThanOrEqual(better.width - 1e-9);
    expect(container.querySelectorAll('[data-street="widest"]')).toHaveLength(1);
  });
  it('the boundary view: the scores, the support vectors, and a point\'s decision value', () => {
    const { container } = render(view(0, ['boundary'])), clf = fitClassifier(gap, side());
    expect(body(screen.getByRole('table', { name: /線性核、C ＝ 1 的分數/ }))[0]).toEqual(['訓練集', `${scoreClassifier(gap, clf, 'train').correct}／${clf.split.train.length}`, percent(scoreClassifier(gap, clf, 'train').accuracy)]);
    const list = supportRows(clf);
    expect(body(container.querySelector('[aria-label="支援向量"] table')!)).toHaveLength(list.length);
    expect(container.querySelectorAll('circle[class*="ring"]')).toHaveLength(list.length);
    expect(live(container)).toContain(`f ＝ ${at2(decisionAt(clf, [5, 5]))}`);
    set('核函數', 'rbf');
    const rbf = fitClassifier(gap, side({ model: { kind: 'svm', c: 1, kernel: { type: 'rbf', gamma: 1 } } }));
    expect(container.querySelectorAll('circle[class*="ring"]')).toHaveLength(supportRows(rbf).length);
    expect(screen.getByLabelText(/^γ（/)).toBeTruthy();
  });
  it('the penalties view: one row for each C, with the street of a linear kernel', () => {
    render(view(0, ['penalties']));
    const list = byPenalty(gap, side())!;
    expect(body(screen.getByRole('table', { name: /每一個 C 的結果/ }))).toEqual(list.map(l => [String(l.c), percent(l.accuracy.train!), percent(l.accuracy.test!), String(l.support), at2(l.width!)]));
  });
  it('the kernels view: three planes, each with its scores', () => {
    const { container } = render(view(1, ['kernels']));
    const captions = [...container.querySelectorAll('figcaption')].map(f => f.textContent!);
    expect(captions).toHaveLength(3);
    for (const [i, kernel] of ([{ type: 'linear' }, { type: 'poly', degree: 2 }, { type: 'rbf', gamma: 1 }] as const).entries()) {
      const clf = fitClassifier(ring, inside({ model: { kind: 'svm', c: 1, kernel } }));
      expect(captions[i]).toContain(`測試集 ${percent(scoreClassifier(ring, clf, 'test').accuracy)}`);
    }
  });
  it('says so when the settings leave nothing to train on', () => {
    for (const v of ['boundary', 'penalties'] as const) { render(view(0, [v], { classification: side({ split: { test: 0.99, seed: 2 } }) })); expect(screen.getByText(/訓練不出分類器/)).toBeTruthy(); cleanup(); }
    render(view(1, ['kernels'], { classification: inside({ split: { test: 0.99, seed: 2 } }) }));
    expect(screen.getAllByText(/訓練不出分類器/)).toHaveLength(3);
  });
});
