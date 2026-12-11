// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { RegressionExplorerView } from '@/components/curriculum/regression-explorer';
import { datasetOf, REGRESSION_VIEWS, type RegressionExplorer, type RegressionView } from '@/lib/ml/lesson';
import { ALPHAS, fitRegression, scorePart } from '@/lib/ml/regression';
import { bend, curve, regressionContent, rent, rooms } from './support/ml-fixture';

/*
 * ENG-ML2a: the regression explorer. Every control is labelled; every chart has a name and its numbers in a table; the
 * views recompute the fit from their settings, share them, and say so when no fit is possible.
 */
afterEach(cleanup);
const content = regressionContent();
const [LINE, MODEL, BEND] = [0, 1, 2];
const explorer = (which: number, views?: RegressionView[], patch: Partial<RegressionExplorer> = {}) => {
  const x = content.explorers[which] as RegressionExplorer;
  return <RegressionExplorerView explorer={{ ...x, views: views ?? x.views, ...patch }} dataset={datasetOf(content, x.dataset)}/>;
};
const cells = (row: HTMLElement) => [...row.querySelectorAll('th, td')].map(c => c.textContent);
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => cells(r as HTMLElement));
const set = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const live = (container: HTMLElement) => container.querySelector('[aria-live]')!.textContent!;
const mse = (text: string) => [...text.matchAll(/MSE = ([\d.e]+)/g)].map(m => Number(m[1]));

describe('RegressionExplorerView', () => {
  it('starts with the first view, says the data is illustrative, and switches views', () => {
    const { container } = render(explorer(LINE));
    expect(container.querySelector('[data-ml-explorer="regression"]')!.textContent).toContain('示意資料');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['手動調直線', '梯度下降', '資料表']);
    fireEvent.click(views[2]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(body(screen.getByRole('table'))).toHaveLength(10);
  });
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    const of: Record<RegressionView, number> = { table: LINE, line: LINE, descent: LINE, model: MODEL, degrees: BEND, learning: BEND, variance: BEND, penalty: MODEL };
    for (const v of REGRESSION_VIEWS) {
      expect(renderToString(explorer(of[v], [v])), v).toBe(renderToString(explorer(of[v], [v])));
      const { container, unmount } = render(explorer(of[v], [v]));
      for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${v} ${c.outerHTML}`).toBeTruthy();
      for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
      expect(container.innerHTML, v).not.toMatch(/NaN|Infinity|undefined/);
      unmount();
    }
  });
  it('a line by hand: the error follows the sliders, and no line beats the least-squares one', () => {
    const { container } = render(explorer(LINE, ['line']));
    const before = mse(live(container))[0];
    set('斜率', '620');
    set('截距', '1500');
    expect(live(container)).toContain('月租 ＝ 620 × 坪數 ＋ 1500');
    expect(mse(live(container))[0]).toBeLessThan(before);
    set('截距', '-500');
    expect(live(container)).toContain('620 × 坪數 − 500');
    fireEvent.click(screen.getByLabelText('顯示最小平方解'));
    const [own, best] = mse(live(container));
    expect(best).toBeLessThan(own);
    const list = body(container.querySelector('details table')!);
    expect(list).toHaveLength(80);
    expect(list.reduce((s, r) => s + Number(r[5]), 0) / 80 / own).toBeCloseTo(1, 3);
    expect(container.querySelectorAll('line[class*="residual"]')).toHaveLength(80);
    fireEvent.click(screen.getByLabelText('畫出每一點的誤差'));
    expect(container.querySelectorAll('line[class*="residual"]')).toHaveLength(0);
    press('恢復預設設定');
    expect(mse(live(container))).toEqual([before]);
  });
  it('gradient descent: the loss falls step by step; too large a rate runs away and stops', () => {
    const { container } = render(explorer(LINE, ['descent']));
    const losses = [mse(live(container))[0]];
    for (const n of [1, 10, 100]) { press(`走 ${n} 步`); losses.push(mse(live(container))[0]); }
    expect(live(container)).toContain('走了 111 步');
    losses.forEach((l, i) => { if (i) expect(l).toBeLessThan(losses[i - 1]); });
    expect(Number(/最小的 MSE 是 ([\d.]+)/.exec(live(container))![1]) / losses[3]).toBeCloseTo(1, 6);
    expect(body(container.querySelector('details table')!).map(r => r[0])).toEqual(['102', '103', '104', '105', '106', '107', '108', '109', '110', '111']);
    set('學習率', '1.2');
    expect(live(container)).toContain('走了 0 步');
    press('走 100 步');
    expect(live(container)).toContain('發散了');
    expect((screen.getByRole('button', { name: '走 1 步' }) as HTMLButtonElement).disabled).toBe(true);
    press('從頭開始');
    expect(live(container)).toContain('走了 0 步');
  });
  it('fits and scores: the tables show the engine\'s numbers, and a category reads as a difference', () => {
    const { container } = render(explorer(MODEL, ['model']));
    set('模型', 'ols');
    fireEvent.click(screen.getByLabelText('先把特徵標準化'));
    const spec = rent({ features: ['area', 'age', 'kind', 'lamps'] }), fit = fitRegression(rooms(), spec), test = scorePart(rooms(), fit, 'test');
    const scores = body(screen.getByRole('table', { name: '模型的分數' }));
    expect(scores.map(r => r.slice(0, 2))).toEqual([['訓練集', '59'], ['測試集', '20']]);
    expect(scores[1][2]).toBe(test.mse.toFixed(0));
    expect(Number(scores[1][4])).toBeCloseTo(test.r2, 3);
    const weights = body(screen.getByRole('table', { name: '模型的係數' }));
    expect(weights.map(r => r[0])).toEqual(['坪數', '屋齡', '房型＝雅房', '房型＝整層', '路燈數', '截距']);
    expect(Number(weights[0][1])).toBeCloseTo(fit.weights[0], 0);
    expect(container.textContent).toContain('「房型」的係數，是和「套房」相比的差');
    fireEvent.click(screen.getByLabelText('路燈數'));
    expect(body(screen.getByRole('table', { name: '模型的係數' }))).toHaveLength(5);
  });
  it('the last feature cannot be dropped, and a single number feature can bend', () => {
    render(explorer(MODEL, ['model'], { regression: rent({ features: ['area', 'age'] }) }));
    expect(screen.queryByLabelText('多項式的次數')).toBeNull();
    fireEvent.click(screen.getByLabelText('屋齡'));
    expect((screen.getByLabelText('坪數') as HTMLInputElement).disabled).toBe(true);
    set('多項式的次數', '3');
    expect(body(screen.getByRole('table', { name: '模型的係數' })).map(r => r[0])).toEqual(['坪數', '坪數²', '坪數³', '截距']);
    fireEvent.click(screen.getByLabelText('屋齡'));
    expect(body(screen.getByRole('table', { name: '模型的係數' })).map(r => r[0])).toEqual(['坪數', '屋齡', '截距']);
  });
  it('says when no fit is possible, and when a seed is not one', () => {
    render(explorer(BEND, ['model'], { regression: bend({ degree: 3 }) }));
    set('模型', 'ridge');
    expect(screen.getByText(/這組設定算不出結果/).getAttribute('role')).toBe('status');
    fireEvent.click(screen.getByLabelText('先把特徵標準化'));
    expect(screen.queryByText(/這組設定算不出結果/)).toBeNull();
    set('切分的亂數種子', '1.5');
    expect(screen.getByLabelText('切分的亂數種子').getAttribute('aria-invalid')).toBe('true');
    expect(document.body.textContent).toContain('目前仍使用 3');
  });
  it('errors by degree, and the degree chosen carries over to the learning curve', () => {
    const { container } = render(explorer(BEND));
    set('多項式的次數', '9');
    expect(live(container)).toContain('9 次多項式的 MSE');
    expect(body(container.querySelector('details table')!).map(r => r[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    press('學習曲線');
    expect((screen.getByLabelText('多項式的次數') as HTMLInputElement).value).toBe('9');
    const list = body(container.querySelector('details table')!).map(r => r.map(Number));
    expect(list[0][0]).toBe(11);
    expect(list[0][1]).toBeLessThan(list[list.length - 1][1]);
    expect(list[0][2]).toBeGreaterThan(list[list.length - 1][2]);
  });
  it('bias and variance: twenty fresh fits, and the table says which degree balances them', () => {
    const { container } = render(explorer(BEND, ['variance']));
    expect(container.querySelectorAll('polyline[class*="sample"]')).toHaveLength(20);
    const list = body(container.querySelector('details table')!).map(r => r.map(Number));
    expect(list).toHaveLength(12);
    expect(list[0][1]).toBeGreaterThan(list[2][1]);
    expect(list[11][2]).toBeGreaterThan(list[2][2]);
  });
  it('the penalty: a stronger lasso drops features, ridge drops none', () => {
    const { container } = render(explorer(MODEL, ['penalty']));
    set('正則化強度 α', String(ALPHAS.indexOf(1000)));
    expect(live(container)).toContain('α = 1000');
    expect(live(container)).toMatch(/剛好是 0 的特徵：.*路燈數/);
    set('模型', 'ridge');
    expect(live(container)).toContain('沒有任何係數剛好是 0');
    const tables = container.querySelectorAll('details table');
    expect(body(tables[0]).map(r => r[0])).toEqual(ALPHAS.map(String));
    expect(body(tables[1])).toHaveLength(ALPHAS.length);
    set('在下圖強調哪一個係數', 'age');
    expect(screen.getByRole('img', { name: /強調屋齡/ })).toBeTruthy();
    set('模型', 'elastic-net');
    expect(screen.getByLabelText('L1 佔的比例')).toBeTruthy();
  });
  it('offers no model without a penalty in the penalty view, whatever another view chose', () => {
    const { container } = render(explorer(MODEL));
    set('模型', 'ols');
    press('正則化強度');
    expect([...(screen.getByLabelText('模型') as HTMLSelectElement).options].map(o => o.value)).toEqual(['ridge', 'lasso', 'elastic-net']);
    expect(live(container)).toContain('α = 100');
  });
  it('the fixture\'s curve is a cubic, so degree 3 fits it', () => { expect(scorePart(curve(), fitRegression(curve(), bend()), 'test').r2).toBeGreaterThan(0.5); });
});
