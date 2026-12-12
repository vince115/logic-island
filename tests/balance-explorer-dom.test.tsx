// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BalanceExplorerView, WAY_LABEL } from '@/components/curriculum/balance-explorer';
import { classWeights } from '@/lib/ml/balance';
import { classOf, confusionAt } from '@/lib/ml/classification';
import { foldAucs, foldsOf, learningRows, outOfFold, resampledFirst, trainedOn } from '@/lib/ml/cv';
import { BALANCE_VIEWS, BALANCE_WAYS, balanceOf, type BalanceExplorer, type BalanceWay } from '@/lib/ml/lesson';
import { rateOf } from '@/lib/ml/metrics';
import { rare, rareSpec } from './support/ml-fixture';

// The real functions, counted.
vi.mock('@/lib/ml/cv', async original => { const cv = await original<typeof import('@/lib/ml/cv')>(); return { ...cv, outOfFold: vi.fn(cv.outOfFold) }; });

/* ENG-ML8c: the imbalance explorer shows what src/lib/ml/balance.ts and cv.ts compute; controls are labelled, charts named. */
afterEach(cleanup);
const d = rare(), one = rareSpec({ model: { kind: 'knn', k: 1, metric: 'euclidean' } });
const x: BalanceExplorer = { type: 'balance', id: 'x-balance', title: '臨時取消', description: '試試看。', dataset: d.id, views: [...BALANCE_VIEWS], models: [{ label: '邏輯迴歸', classification: rareSpec() }, { label: '1-NN', classification: one }], ways: [...BALANCE_WAYS], k: 5, neighbors: 3, seed: 1, threshold: 0.5 };
const rows = learningRows(d, { type: 'classification', spec: rareSpec() }), folds = (seed: number) => foldsOf(rows, { kind: 'stratified', k: 5, seed }, r => classOf(d, rareSpec(), r));
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const status = () => document.querySelector('p[role=status]')!.textContent!;
const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const said = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3), rates = ['accuracy', 'precision', 'recall', 'f1'] as const;

describe('the imbalance explorer', () => {
  it.each(BALANCE_VIEWS)('%s: the same on the server, every control labelled, every chart named', v => {
    const shown = <BalanceExplorerView explorer={{ ...x, views: [v] }} dataset={d}/>;
    expect(renderToString(shown)).toBe(renderToString(shown));
    const { container } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(container.querySelector(`label[for="${c.id}"]`), c.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('what each way makes of the training rows', () => {
    render(<BalanceExplorerView explorer={x} dataset={d}/>);
    for (const way of BALANCE_WAYS) {
      set('做法', way);
      const train = trainedOn(d, rareSpec({ balance: balanceOf(way, 3, 1) }), rows), n = [0, 1].map(y => train.filter(t => t.y === y).length);
      expect(status(), way).toContain(`${WAY_LABEL[way]}：訓練資料有「照常」${n[0]} 列、「臨時取消」${n[1]} 列`);
      expect(document.querySelectorAll('[data-ml-explorer] svg[role=img] g[data-hollow]').length, way).toBe(train.filter(t => t.row < 0).length);
      if (way === 'weight') expect(status()).toContain(`算 ${classWeights(train)[1].toFixed(3)} 次`);
      expect(screen.queryByLabelText('亂數種子') !== null, way).toBe(way !== 'none' && way !== 'weight');
    }
  });
  it('the ways side by side follow the threshold, the seed and the model; weights are not offered to k-NN', () => {
    render(<BalanceExplorerView explorer={x} dataset={d}/>);
    open('比較做法'); set('決策門檻', '7'); set('亂數種子', '3');
    const line = (way: BalanceWay, spec = rareSpec()) => { const s = outOfFold(d, { ...spec, balance: balanceOf(way, 3, 3) }, folds(3)), c = confusionAt(s, 0.35); return [WAY_LABEL[way], String(c.tp), String(c.fp), String(c.fn), ...rates.map(r => said(rateOf(c, r))), said(foldAucs(folds(3), s).mean)]; };
    expect(body('每一種做法的分數')).toEqual(BALANCE_WAYS.map(w => line(w)));
    set('模型', '1');
    expect(body('每一種做法的分數')).toEqual(BALANCE_WAYS.filter(w => w !== 'weight').map(w => line(w, one)));
  });
  it.each(['compare', 'leak'] as const)('%s: moving the threshold trains nothing again; another seed does', view => {
    render(<BalanceExplorerView explorer={{ ...x, views: [view] }} dataset={d}/>);
    vi.mocked(outOfFold).mockClear();
    for (const step of ['3', '8', '19']) set('決策門檻', step);
    expect(outOfFold).not.toHaveBeenCalled();
    set('亂數種子', '9');
    expect(outOfFold).toHaveBeenCalled();
  });
  it('inside the folds against before them, and the test part', () => {
    render(<BalanceExplorerView explorer={{ ...x, views: ['leak', 'points'], models: [x.models[1]], ways: ['none', 'over', 'smote'] }} dataset={d}/>);
    expect([...(screen.getByLabelText('做法') as HTMLSelectElement).options].map(o => o.value)).toEqual(['over', 'smote']);
    for (const way of ['over', 'smote'] as const) {
      set('做法', way);
      const how = { ...one, balance: balanceOf(way, 3, 1) }, early = resampledFirst(d, how, rows, 5, 1), [first, inside] = body('折內與折外的分數');
      expect(status()).toContain(`評分的 ${early.scored.length} 列裡，有 ${early.seen} 列`);
      expect(first.slice(3)).toEqual(rates.map(r => said(rateOf(confusionAt(early.scored, 0.5), r))));
      expect(inside.slice(3)).toEqual(rates.map(r => said(rateOf(confusionAt(outOfFold(d, how, folds(1)), 0.5), r))));
      expect(body('折內與折外的分數')[2][1]).toBe('50');
    }
    set('做法', 'smote'); open('恢復預設設定');
    expect((screen.getByLabelText('做法') as HTMLSelectElement).value).toBe('over');
  });
});
