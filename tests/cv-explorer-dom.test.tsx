// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { CV_SEEDS, CvExplorerView } from '@/components/curriculum/cv-explorer';
import { classOf } from '@/lib/ml/classification';
import { crossValidate, finalScore, foldsOf, heldRows, learningRows, tryFolds, type CvModel } from '@/lib/ml/cv';
import type { MlDataset } from '@/lib/ml/data';
import { CV_VIEWS, cutSpec, type CvExplorer } from '@/lib/ml/lesson';
import { members, renewal } from './support/ml-fixture';

/* ENG-ML8b: the cross-validation explorer shows what src/lib/ml/cv.ts computes; controls are labelled, charts named. */
afterEach(cleanup);
const d = members(), logistic: CvModel = { type: 'classification', spec: renewal() }, knn: CvModel = { type: 'classification', spec: renewal({ model: { kind: 'knn', k: 5, metric: 'euclidean' } }) };
const x: CvExplorer = { type: 'cv', id: 'x-cv', title: '續約', description: '試試看。', dataset: d.id, views: [...CV_VIEWS], models: [{ label: '邏輯迴歸', model: logistic }, { label: 'k-NN', model: knn }], cuts: ['stratified', 'shuffled', 'in-order', 'loo'], k: 5, seed: 1, metric: 'accuracy' };
const daily: MlDataset = { id: 'daily', title: '每日', note: '示意；', columns: [{ id: 'day', label: '天', type: 'number' }, { id: 'sold', label: '售出', type: 'number', unit: '個' }], recipe: { seed: 5, count: 60, columns: { day: { kind: 'row' }, sold: { kind: 'polynomial', of: 'day', coefficients: [20, 1], noise: 3 } } } };
const line = (degree: number): CvModel => ({ type: 'regression', spec: { features: ['day'], target: 'sold', split: { test: 0.2, seed: 1 }, scale: 'none', model: { kind: 'ols' }, degree } });
const inTime: CvExplorer = { type: 'cv', id: 'x-time', title: '售出', description: '試試看。', dataset: daily.id, views: [...CV_VIEWS], models: [{ label: '直線', model: line(1) }, { label: '三次', model: line(3) }], cuts: ['time', 'shuffled'], k: 4, seed: 1, metric: 'rmse', time: 'day' };
const rows = learningRows(d, logistic), classAt = (r: number) => classOf(d, renewal(), r);
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const status = () => document.querySelector('p[role=status]')!.textContent!;
const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('the cross-validation explorer', () => {
  it.each([x, inTime].flatMap(e => CV_VIEWS.map(v => [e.title, v, e] as const)))('%s, %s: the same on the server, every control labelled, every chart named', (_, v, e) => {
    const shown = <CvExplorerView explorer={{ ...e, views: [v] }} dataset={e === x ? d : daily}/>;
    expect(renderToString(shown)).toBe(renderToString(shown));
    const { container } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), c.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('the folds follow the cut and k; the other views keep them', () => {
    render(<CvExplorerView explorer={x} dataset={d}/>);
    for (const [cut, k] of [['stratified', 5], ['shuffled', 4], ['in-order', 10]] as const) {
      set('切法', cut); set('折數 k', String(k));
      const folds = foldsOf(rows, cutSpec(cut, k, 1), classAt);
      expect(body('每一折的列數').map(r => r.slice(1).map(Number))).toEqual(folds.map(f => [f.train.length, f.test.length, f.test.filter(r => classAt(r) === 1).length]));
    }
    set('切法', 'loo');
    expect(status()).toContain(`切成 ${rows.length} 折`);
    expect(screen.queryByLabelText('折數 k')).toBeNull();
    set('切法', 'shuffled'); set('折數 k', '4'); open('每一折的分數'); set('模型', '1'); set('分數', 'recall');
    const s = crossValidate(d, knn, foldsOf(rows, cutSpec('shuffled', 4, 1)), 'recall');
    expect(status()).toContain(`${s.mean!.toFixed(3)} ± ${s.sd!.toFixed(3)}`);
    expect(body('每一折的分數').map(r => r[3])).toEqual(s.folds.map(v => v!.toFixed(3)));
  });
  it('one split against the mean of the folds, over the seeds', () => {
    render(<CvExplorerView explorer={{ ...x, views: ['seeds'] }} dataset={d}/>);
    expect([...(screen.getByLabelText('切法') as HTMLSelectElement).options].map(o => o.value)).toEqual(['stratified', 'shuffled']);
    const tries = Array.from({ length: CV_SEEDS }, (_, i) => tryFolds(d, logistic, foldsOf(rows, cutSpec('stratified', 5, 1 + i), classAt), rows, 'accuracy'));
    expect(body('每一個種子的分數')).toEqual(tries.map((t, i) => [String(1 + i), t.folds[0]!.toFixed(3), t.mean!.toFixed(3)]));
    const means = tries.map(t => t.mean!);
    expect(body('分數晃動多少')[1].slice(1, 3)).toEqual([Math.min(...means).toFixed(3), Math.max(...means).toFixed(3)]);
  });
  it('compares on the same folds, names the best, and opens the test part only when asked', () => {
    render(<CvExplorerView explorer={{ ...inTime, views: ['compare'] }} dataset={daily}/>);
    const days = learningRows(daily, line(1), 'day'), scores = [1, 3].map(n => crossValidate(daily, line(n), foldsOf(days, { kind: 'time', k: 4 }), 'rmse')), best = scores[0].mean! <= scores[1].mean! ? 0 : 1;
    expect(body('每個模型的分數').map(r => r.slice(2))).toEqual(scores.map(s => [s.mean!.toFixed(3), s.sd!.toFixed(3)]));
    expect(status()).toContain(`最好的是 ${['直線', '三次'][best]}`);
    const test = finalScore(daily, line([1, 3][best]), 'rmse', 'day')!.toFixed(3), note = `測試集 ${heldRows(daily, line(1), 'day').length} 列上的RMSE（個）是 ${test}`;
    expect(document.body.textContent).not.toContain(note);
    open('用測試集評一次分');
    expect(document.body.textContent).toContain(note);
    expect(document.body.textContent).not.toContain('你已經看過');
    set('切法', 'shuffled'); open('用測試集評一次分');
    expect(document.body.textContent).toContain('你已經看過 2 種設定的測試分數');
    open('恢復預設設定');
    expect(screen.getByRole('button', { name: '用測試集評一次分' })).toBeTruthy();
  });
  it('says which folds have no score instead of making one up', () => {
    const few: MlDataset = { id: 'few', title: '少數', note: '示意；', columns: [{ id: 'v', label: '值', type: 'number' }, { id: 'c', label: '類別', type: 'category', values: ['甲', '乙'] }], rows: Array.from({ length: 30 }, (_, i) => [i % 2 ? i : 30 - i, i < 10 ? '乙' : '甲']) };
    const m: CvModel = { type: 'classification', spec: { features: ['v'], target: 'c', split: { test: 0.2, seed: 1 }, scale: 'standard', model: { kind: 'logistic', c: 1 } } };
    render(<CvExplorerView explorer={{ ...x, dataset: 'few', views: ['scores'], models: [{ label: '邏輯迴歸', model: m }], cuts: ['in-order'], k: 5, metric: 'recall' }} dataset={few}/>);
    expect(status()).toContain('沒有（有的折算不出分數）');
    expect(document.body.textContent).toMatch(/第 [\d、]+ 折沒有分數/);
    expect(body('每一折的分數').some(r => r[3] === '沒有')).toBe(true);
  });
});
