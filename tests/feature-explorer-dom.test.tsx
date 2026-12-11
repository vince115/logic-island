// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { FeatureExplorerView } from '@/components/curriculum/feature-explorer';
import { shownNumber } from '@/lib/ml/chart';
import { bestStep, derive, filterRanking, forwardPath } from '@/lib/ml/features';
import { FEATURE_VIEWS, type FeatureExplorer, type FeatureView } from '@/lib/ml/lesson';
import { fitRegression, scorePart } from '@/lib/ml/regression';
import { lunchShop, shopFeatures, shopSplit } from './support/ml-fixture';

/*
 * ENG-ML6a: the feature explorer. Every control is labelled; every chart has a name and its numbers in a table; the views
 * recompute from their settings; the leak is announced.
 */
afterEach(cleanup);
const source = lunchShop(), features = shopFeatures(), made = derive(source, features);
const explorer: FeatureExplorer = { type: 'feature', id: 'x-shop', title: '做特徵', description: '試試看。', dataset: 'shop', views: [...FEATURE_VIEWS], features,
  candidates: ['temp', 'kind', 'weekend', 'event', 'band', 'warm', 'store'], start: ['temp', 'kind'], bins: { column: 'temp', method: 'quantile', bins: 4 }, encode: { column: 'code', smoothing: 5 }, selection: { alpha: 1 } };
const view = (views: FeatureView[] = explorer.views, patch: Partial<FeatureExplorer> = {}) => <FeatureExplorerView explorer={{ ...explorer, views, ...patch }} dataset={source}/>;
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const table = (name: string) => screen.getByRole('region', { name }).querySelector('table')!;
const rmse = (features: string[]) => scorePart(made.dataset, fitRegression(made.dataset, { features, target: 'sold', split: shopSplit, scale: 'standard', model: { kind: 'ols' } }), 'validation').rmse;
const one = (x: number) => shownNumber(x, 1);

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(200_000);
}

describe('FeatureExplorerView', () => {
  it('starts with the first view, says the data is illustrative, marks the new columns, and switches views', () => {
    const { container } = render(view());
    expect(container.querySelector('[data-ml-explorer="feature"]')!.textContent).toContain('示意資料');
    expect([...container.querySelectorAll('th[data-fresh]')].map(th => th.textContent)).toEqual(features.steps.map(s => `${s.label}新`));
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['資料表', '比較特徵組合', '分箱', '目標編碼', '特徵選擇']);
    fireEvent.click(views[4]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'false', 'true']);
  });
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    for (const v of FEATURE_VIEWS) {
      const shown = view([v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      sound(container, v);
      unmount();
    }
  });
  it('the compare view: the scores of the features ticked, next to the last ones', () => {
    render(view(['compare']));
    expect(body(table('這組特徵的分數'))[1]).toEqual(['驗證集（用來比較）', one(rmse(['temp', 'kind'])), expect.any(String)]);
    fireEvent.click(screen.getByLabelText('週末（新）'));
    const rows = body(table('這組特徵的分數'));
    expect(rows[1].slice(0, 2)).toEqual(['驗證集（用來比較）', one(rmse(['temp', 'kind', 'weekend']))]);
    expect(rows[1][3]).toBe(one(rmse(['temp', 'kind'])));
    expect(rows[1][4]).toBe(`少 ${one(rmse(['temp', 'kind']) - rmse(['temp', 'kind', 'weekend']))}`);
    expect(screen.getByText(/驗證集的 RMSE/).textContent).toContain('變小了');
    fireEvent.click(screen.getByLabelText('氣溫'));
    fireEvent.click(screen.getByLabelText('便當'));
    fireEvent.click(screen.getByLabelText('週末（新）'));
    expect(screen.getByRole('status').textContent).toContain('至少勾選一個特徵');
  });
  it('the bins view: edges from the training rows, a line against the groups, and a refusal when edges coincide', () => {
    const { container } = render(view(['bins']));
    expect(body(table('每一組'))).toHaveLength(4);
    expect(body(table('直線與分箱的 RMSE')).map(r => r[0])).toEqual(['訓練集', '驗證集（用來比較）', '測試集']);
    const cut = derive(source, { ...features, steps: [{ id: 'g', label: 'g', kind: 'bins', from: 'temp', method: 'quantile', bins: 4 }] }).dataset;
    const error = (on: string) => scorePart(cut, fitRegression(cut, { features: [on], target: 'sold', split: shopSplit, scale: 'standard', model: { kind: 'ols' } }), 'validation').rmse;
    expect(body(table('直線與分箱的 RMSE'))[1]).toEqual(['驗證集（用來比較）', one(error('temp')), one(error('g'))]);
    fireEvent.change(screen.getByLabelText('怎麼切'), { target: { value: 'width' } });
    fireEvent.change(screen.getByRole('slider'), { target: { value: '7' } });
    expect(body(table('每一組'))).toHaveLength(7);
    expect(container.querySelectorAll('line[class*="edge"]')).toHaveLength(6);
  });
  it('the encoding view: the means learned from the training rows, and the leak when every row is used', () => {
    render(view(['encoding']));
    const train = body(table('每個類別的編碼'));
    expect(train).toHaveLength(12);
    expect(train.reduce((s, r) => s + Number(r[1]), 0)).toBe(made.split.train.length);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByLabelText('用全部的列（含測試集）來算平均'));
    expect(screen.getByRole('alert').textContent).toContain('資料洩漏');
    expect(body(table('每個類別的編碼')).reduce((s, r) => s + Number(r[1]), 0)).toBe(60);
    const [, , test] = body(table('兩種算法的 RMSE'));
    expect(Number(test[2])).toBeLessThan(Number(test[1]));
  });
  it('the selection view: the filter ranking, the forward path with its best step, and lasso\'s zeros', () => {
    const { container } = render(view(['selection']));
    const ranked = filterRanking(made.dataset, explorer.candidates, 'sold', made.split);
    expect(container.querySelector('svg[aria-label^="每個數值特徵"]')!.getAttribute('aria-label')).toContain(shownNumber(ranked[0].r, 3));
    const path = forwardPath(made.dataset, { features: explorer.candidates, target: 'sold', split: shopSplit, scale: 'standard', model: { kind: 'ols' } });
    const steps = body(table('前向選擇的每一步'));
    expect(steps).toHaveLength(path.length);
    expect(steps[bestStep(path)][3]).toBe('最好的一步');
    const zeros = (alpha: string) => { fireEvent.change(screen.getByLabelText(/Lasso 的 α/), { target: { value: alpha } }); return body(table('Lasso 的權重')).filter(r => r[2].startsWith('變成 0')).length; };
    expect(zeros('10')).toBeGreaterThanOrEqual(zeros('0.1'));
  });
});
