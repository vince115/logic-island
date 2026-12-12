// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ErrorExplorerView, MetricExplorerView } from '@/components/curriculum/metric-explorer';
import { confusionAt, fitClassifier, positives } from '@/lib/ml/classification';
import { ERROR_VIEWS, METRIC_VIEWS, type ErrorExplorer, type MetricExplorer } from '@/lib/ml/lesson';
import { aucOf, averagePrecision, cheapest, costOf, curveOf, RATES, rateOf, residualsOf, scoreOfResiduals, THRESHOLDS, withOutlier } from '@/lib/ml/metrics';
import { fitRegression } from '@/lib/ml/regression';
import { members, renewal, rent, rooms } from './support/ml-fixture';

/* ENG-ML8a: the metric explorers show what src/lib/ml/metrics.ts counts; controls are labelled, charts named. */
afterEach(cleanup);
const d = members(), flats = rooms(), clf = fitClassifier(d, renewal()), test = positives(d, clf, 'test'), train = positives(d, clf, 'train');
const metric: MetricExplorer = { type: 'metric', id: 'x-m', title: '續約', description: '試試看。', dataset: d.id, views: [...METRIC_VIEWS], classification: renewal(), threshold: 0.5, cost: { fp: 1, fn: 5 } };
const errors: ErrorExplorer = { type: 'errors', id: 'x-e', title: '房租', description: '試試看。', dataset: flats.id, views: [...ERROR_VIEWS], regression: rent(), extra: { max: 1000, step: 100 } };
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (name: string | RegExp, value: string) => { const e = screen.getByLabelText(name); fireEvent[e.tagName === 'SELECT' ? 'change' : 'input'](e, { target: { value } }); };
/** The line above the chart (a slider's <output> is a status too). */
const status = () => document.querySelector('p[role=status]')!;
const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const shown = (v: number | undefined) => v === undefined ? '沒有（分母是 0）' : v.toFixed(3);

describe('the metric explorers', () => {
  const views: [string, ReactElement][] = [...METRIC_VIEWS.map((v): [string, ReactElement] => [v, <MetricExplorerView key={v} explorer={{ ...metric, views: [v] }} dataset={d}/>]),
    ...ERROR_VIEWS.map((v): [string, ReactElement] => [v, <ErrorExplorerView key={v} explorer={{ ...errors, views: [v] }} dataset={flats}/>])];
  it.each(views)('%s: the same on the server, every control labelled, every chart named', (v, shownView) => {
    expect(renderToString(shownView)).toBe(renderToString(shownView));
    const { container } = render(shownView);
    for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), c.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('the matrix and its rates follow the threshold and the part, and the other views keep them', () => {
    render(<MetricExplorerView explorer={metric} dataset={d}/>);
    for (const [part, list] of [['test', test], ['train', train]] as const) for (const i of [1, 10, 19]) {
      set('看哪一份資料', part); set('決策門檻', String(i));
      const c = confusionAt(list, THRESHOLDS[i - 1]);
      expect(body('混淆矩陣').map(r => r.slice(1).map(x => parseInt(x)))).toEqual([[c.tp, c.fn], [c.fp, c.tn]]);
      expect(body('指標').map(r => r[2])).toEqual(RATES.map(r => shown(rateOf(c, r))));
    }
    open('ROC 曲線');
    const c = confusionAt(train, 0.95);
    expect(status().textContent).toBe(`門檻 95%：偽陽性率 ${shown(rateOf(c, 'fpr'))}，召回率 ${shown(rateOf(c, 'recall'))}。AUC ＝ ${shown(aucOf(train))}。`);
    expect(body('曲線上的每一點')).toHaveLength(curveOf(train).length);
    open('恢復預設設定'); open('PR 曲線');
    expect(status().textContent).toContain(`平均精確率（AP）＝ ${shown(averagePrecision(test))}`);
  });
  it('the cost at each threshold, and every cheapest one named', () => {
    render(<MetricExplorerView explorer={{ ...metric, views: ['cost'] }} dataset={d}/>);
    for (const [fp, fn] of [[1, 5], [10, 1]]) {
      set('一次誤報的代價', String(fp)); set('一次漏報的代價', String(fn));
      const best = cheapest(test, THRESHOLDS, { fp, fn });
      expect(status().textContent).toContain(`最低的成本是 ${best.cost}，門檻 ${best.thresholds.map(t => `${Math.round(t * 100)}%`).join('、')}。`);
      expect(body('每一個門檻的成本').map(r => Number(r[3]))).toEqual(THRESHOLDS.map(t => costOf(confusionAt(test, t), { fp, fn })));
    }
  });
  it('one worse row: the metrics before and after', () => {
    render(<ErrorExplorerView explorer={errors} dataset={flats}/>);
    const list = residualsOf(flats, fitRegression(flats, rent()), 'test'), was = scoreOfResiduals(list);
    expect(body('三個指標').map(r => r[1])).toEqual(body('三個指標').map(r => r[2]));
    set(/的誤差再加大/, '10');
    const is = scoreOfResiduals(withOutlier(list, 1000));
    expect(body('三個指標').map(r => r.slice(1))).toEqual([[was.mae, is.mae], [was.rmse, is.rmse], [was.r2, is.r2]].map(p => p.map(v => v.toFixed(3))));
    open('恢復預設設定');
    expect((screen.getByLabelText(/的誤差再加大/) as HTMLInputElement).value).toBe('0');
  });
});
