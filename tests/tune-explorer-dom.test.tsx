// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { TuneExplorerView } from '@/components/curriculum/tune-explorer';
import { classOf } from '@/lib/ml/classification';
import { finalScore, foldsOf } from '@/lib/ml/cv';
import { TUNE_VIEWS, tuneFolds, type TuneExplorer } from '@/lib/ml/lesson';
import { bestOf, bestSoFar, gridOf, modelWith, nested, randomOf, search, searchRows, type Space } from '@/lib/ml/tune';
import { bend, curve, members, renewal } from './support/ml-fixture';

/* ENG-ML8d: the settings explorer shows what src/lib/ml/tune.ts computes; controls are labelled, charts named. */
afterEach(cleanup);
const d = curve(), space: Space = { model: { type: 'regression', spec: bend({ scale: 'standard', model: { kind: 'ridge', alpha: 1 } }) }, axes: [{ setting: 'degree', values: [1, 3, 8], range: { lo: 1, hi: 10, scale: 'linear' } }, { setting: 'alpha', values: [0.01, 1, 100], range: { lo: 0.001, hi: 1000, scale: 'log' } }] };
const x: TuneExplorer = { type: 'tune', id: 'x-tune', title: '彎曲的資料', description: '試試看。', dataset: d.id, views: [...TUNE_VIEWS], space, k: 5, inner: 3, seed: 2, draw: 1, metric: 'rmse' };
const m = members(), votes: TuneExplorer = { ...x, dataset: m.id, views: ['grid', 'nested'], metric: 'accuracy', space: { model: { type: 'classification', spec: renewal({ model: { kind: 'knn', k: 1, metric: 'euclidean' } }) }, axes: [{ setting: 'k', values: [1, 2, 5, 9] }, { setting: 'distance', values: ['euclidean', 'manhattan'] }] } };
const grid = gridOf(space), rows = searchRows(d, space), folds = (k: number, seed: number) => foldsOf(rows, tuneFolds(space, k, seed)), at = (k = 5, seed = 2, list = grid) => search(d, space, list, folds(k, seed), 'rmse');
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const status = () => document.querySelector('p[role=status]')!.textContent!;
const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const said = (v: number | undefined) => v!.toFixed(3);

describe('the settings explorer', () => {
  it.each(TUNE_VIEWS)('%s: the same on the server, every control labelled, every chart named', v => {
    const shown = <TuneExplorerView explorer={{ ...x, views: [v] }} dataset={d}/>;
    expect(renderToString(shown)).toBe(renderToString(shown));
    const { container } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(container.querySelector(`label[for="${c.id}"]`), c.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('grid: every pairing in its cell, the best marked and said; k and the seed cut the folds again', () => {
    render(<TuneExplorerView explorer={x} dataset={d}/>);
    for (const [k, seed] of [[5, 2], [3, 2], [3, 9]]) {
      set('折數 k', String(k)); set('切折的亂數種子', String(seed));
      const trials = at(k, seed), b = bestOf(trials, 'rmse')!, cells = body('每一組設定的平均分數');
      expect(cells.map(r => r[0])).toEqual(['1', '3', '8']);
      expect(cells.flatMap(r => r.slice(1))).toEqual(trials.map((t, i) => (i === b ? '★ ' : '') + said(t.scores.mean)));
      expect(document.querySelectorAll('td[data-best]')).toHaveLength(1);
      expect(status()).toContain(`9 組設定 × ${k} 折，加上最後一次，共訓練 ${9 * k + 1} 次`);
      expect(status()).toContain(`次數 ${grid[b][0]}、懲罰強度 α ${grid[b][1]}：${said(trials[b].scores.mean)}`);
    }
    const heat = [...document.querySelectorAll<HTMLElement>('tbody td')].map(c => parseInt(c.style.getPropertyValue('--heat')));
    expect([Math.min(...heat), Math.max(...heat)]).toEqual([0, 45]);
  });
  it('the test part is scored on request only, and again once another setting wins', () => {
    render(<TuneExplorerView explorer={x} dataset={d}/>);
    const trials = at(), best = trials[bestOf(trials, 'rmse')!], note = () => document.querySelector('[data-ml-explorer] [class*=note][aria-live]')!.textContent!;
    expect(note()).toContain('測試集沒有參加搜尋');
    open('用測試集評一次分');
    expect(note()).toContain(`是 ${said(finalScore(d, modelWith(space, best.values), 'rmse'))}；搜尋時的平均是 ${said(best.scores.mean)}`);
    expect(note()).not.toContain('你已經看過');
    set('切折的亂數種子', '9');
    open('用測試集評一次分');
    expect(note()).toContain('你已經看過 2 次測試分數');
  });
  it('random: as many as the grid has, on the same folds; each tries its own number of values', () => {
    render(<TuneExplorerView explorer={x} dataset={d}/>);
    open('網格與隨機');
    for (const draw of [1, 5]) {
      set('隨機抽樣的種子', String(draw));
      const list = randomOf(space, 9, draw), trials = at(5, 2, list), b = trials[bestOf(trials, 'rmse')!];
      const [g, r] = body('兩種搜尋的比較');
      expect(g.slice(0, 3)).toEqual(['網格', '3', '3']);
      expect(r).toEqual(['隨機', String(new Set(list.map(v => v[0])).size), String(new Set(list.map(v => v[1])).size), `次數 ${b.values[0]}、懲罰強度 α ${b.values[1]}`, said(b.scores.mean)]);
      expect(body('試過的每一組').map(t => t[3])).toEqual(trials.map(t => said(t.scores.mean)));
    }
  });
  it('progress: the best so far after each candidate', () => {
    render(<TuneExplorerView explorer={x} dataset={d}/>);
    open('越試越多');
    for (const n of [5, 40]) {
      set('隨機試幾組', String(n));
      const trials = at(5, 2, randomOf(space, n, 1)), so = bestSoFar(trials, 'rmse');
      expect(status()).toContain(`試了 ${n} 組，訓練 ${5 * n + 1} 次`);
      expect(status()).toContain(`從第 1 組的 ${said(so[0])} 變成 ${said(so[n - 1])}`);
      expect(body('試過的每一組').map(t => t.slice(3))).toEqual(trials.map((t, i) => [said(t.scores.mean), said(so[i])]));
    }
  });
  it('nested: the best mean, the nested one, and what each outer fold picked', () => {
    render(<TuneExplorerView explorer={votes} dataset={m}/>);
    open('分數可信嗎');
    const list = gridOf(votes.space), outer = foldsOf(searchRows(m, votes.space), tuneFolds(votes.space, 5, 2), r => classOf(m, renewal(), r)), trials = search(m, votes.space, list, outer, 'accuracy'), own = nested(m, votes.space, list, outer, tuneFolds(votes.space, 3, 2), 'accuracy');
    expect(body('兩種估計')).toEqual([['搜尋時最好的一組', said(trials[bestOf(trials, 'accuracy')!].scores.mean), '41'], ['巢狀交叉驗證', said(own.scores.mean), '125']]);
    expect(body('每一外折選中的設定')).toEqual(own.picks.map((p, i) => [String(i + 1), String(p.values[0]), p.values[1] === 'euclidean' ? '歐氏' : '曼哈頓', said(p.inner), said(p.score)]));
  });
  it('a setting no fold can train has no score; when none has, a sentence and no crash; the way back restores the lesson\'s settings', () => {
    const with_ = (values: number[]): TuneExplorer => ({ ...votes, space: { ...votes.space, axes: [{ setting: 'k', values }, votes.space.axes[1]] } });
    const { unmount } = render(<TuneExplorerView explorer={with_([70, 60])} dataset={m}/>);
    expect(document.body.textContent).toContain('這種切法有的模型訓練不出來');
    unmount();
    render(<TuneExplorerView explorer={with_([1, 60])} dataset={m}/>);
    expect(body('每一組設定的平均分數')[1]).toEqual(['60', '沒有', '沒有']);
    expect(document.body.textContent).toContain('寫著「沒有」的設定');
    set('折數 k', '3'); open('恢復預設設定');
    expect((screen.getByLabelText('折數 k') as HTMLSelectElement).value).toBe('5');
  });
});
