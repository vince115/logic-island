// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ExplainExplorerView } from '@/components/curriculum/explain-explorer';
import { columnIndex, columnOf, rowsOf } from '@/lib/ml/data';
import { dependenceOf, explainRows, featuresOfPipe, groupsOf, permutationImportances, shapleyOf, treeImportances, valuesFor, weightsOf } from '@/lib/ml/explain';
import { DEPEND_STEPS, EXPLAIN_VIEWS, SHUFFLES, type ExplainExplorer } from '@/lib/ml/lesson';
import { fitPipe, pipeParts } from '@/lib/ml/pipe';
import { loanPipe, loans } from './support/ml-fixture';

/* ENG-ML9b: the explanation explorer shows what src/lib/ml/explain.ts computes; controls are labelled, charts named. */
afterEach(cleanup);
const d = loans(), table = rowsOf(d), specs = [loanPipe(), loanPipe({ numbers: ['past', 'days'], model: { kind: 'tree', depth: 4, leaf: 4 } })], pipes = specs.map(s => fitPipe(d, s, pipeParts(d, s).learning));
const x: ExplainExplorer = { type: 'explain', id: 'x-why', title: '為什麼', description: '試試看。', dataset: d.id, views: [...EXPLAIN_VIEWS], seed: 1, groups: 'elder', models: [{ label: '邏輯迴歸', pipe: specs[0] }, { label: '決策樹', pipe: specs[1] }] };
const train = explainRows(d, pipes[0], 'train'), test = explainRows(d, pipes[0], 'test');
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(e => e.textContent!));
const set = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const value = (name: string) => (screen.getByLabelText(name) as HTMLSelectElement).value;
const status = () => document.querySelector('p[role=status]')!.textContent!, open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const three = (v: number) => v.toFixed(3).replace(/^-0\.000$/, '0.000'), signed = (v: number) => v > 0 && three(v) !== '0.000' ? `+${three(v)}` : three(v), label = (f: string) => columnOf(d, f).label;

describe('the explanation explorer', () => {
  it.each(EXPLAIN_VIEWS)('%s: the same on the server, every control labelled, every chart named', v => {
    const shown = <ExplainExplorerView explorer={{ ...x, views: [v] }} dataset={d}/>;
    expect(renderToString(shown)).toBe(renderToString(shown));
    const { container } = render(shown);
    for (const e of container.querySelectorAll('input, select')) expect(container.querySelector(`label[for="${e.id}"]`), e.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('global: each model’s own measure, and both shuffles; another seed shuffles again; reset goes back', () => {
    render(<ExplainExplorerView explorer={x} dataset={d}/>);
    const want = (i: number, seed: number) => {
      const p = pipes[i], how = { repeats: SHUFFLES, seed, metric: 'accuracy' as const }, a = permutationImportances(d, p, train, how), b = permutationImportances(d, p, test, how);
      expect(status()).toContain(`訓練資料 ${three(a.base)}，測試集 ${three(b.base)}（${test.length} 列）`);
      return featuresOfPipe(p).map((f, j) => [label(f), ...p.tree ? [three(treeImportances(p)[j])] : [], ...[a, b].map(r => `${three(r.list[j].mean)} ± ${three(r.list[j].sd)}`)]);
    };
    expect(body('每個特徵的重要性')).toEqual(want(0, 1));
    expect(body('邏輯迴歸的係數')).toEqual(weightsOf(pipes[0]).columns.map(c => [c.label, signed(c.weight)]));
    set('模型', '1');
    expect(body('每個特徵的重要性')).toEqual(want(1, 1));
    expect(screen.queryByRole('region', { name: '邏輯迴歸的係數' })).toBeNull();
    set('打散的亂數種子', '7');
    expect(body('每個特徵的重要性')).toEqual(want(1, 7));
    open('恢復預設設定');
    expect([value('模型'), value('打散的亂數種子')]).toEqual(['0', '1']);
    expect(body('每個特徵的重要性')).toEqual(want(0, 1));
  });
  it('one: from the mean to the answer, the largest part first; the row stays when the model changes', () => {
    render(<ExplainExplorerView explorer={x} dataset={d}/>);
    open('這一筆為什麼');
    for (const [i, r] of [[0, test[0]], [0, test[5]], [1, test[5]]]) {
      set('模型', String(i)); if (value('解釋哪一列') !== String(r)) set('解釋哪一列', String(r));
      const p = pipes[i], s = shapleyOf(d, p, table[r], train), features = featuresOfPipe(p), rows = body('從平均走到這一筆'), a = p.answer(r);
      expect(status()).toBe(`第 ${r + 1} 列「逾期」的機率是 ${three(s.answer)}，模型答「${['準時', '逾期'][a.said]}」；實際是「${table[r][columnIndex(d, 'late')]}」。訓練資料的平均機率是 ${three(s.base)}。`);
      expect(rows[0]).toEqual(['平均', '', '', three(s.base)]);
      expect(rows.slice(1).map(c => c[2]).sort()).toEqual(s.values.map(signed).sort());
      const sizes = rows.slice(1).map(c => Math.abs(Number(c[2]))); expect([...sizes].sort((m, n) => n - m)).toEqual(sizes);
      for (const c of rows.slice(1)) { const j = features.findIndex(f => c[0].startsWith(label(f))); expect([c[1], c[2]]).toEqual([String(table[r][columnIndex(d, features[j])]), signed(s.values[j])]); }
      expect(rows[rows.length - 1][3]).toBe(three(p.answer(r).p));
    }
  });
  it('depend: the mean and the range at each value, a line for each row; a feature the next model has not is left', () => {
    render(<ExplainExplorerView explorer={x} dataset={d}/>);
    open('換一個值會怎樣');
    const check = (i: number, f: string) => {
      const dep = dependenceOf(d, pipes[i], f, valuesFor(d, f, test, DEPEND_STEPS), test);
      expect(value('換哪一個特徵')).toBe(f);
      expect(body('每個值的平均機率')).toEqual(dep.at.map((v, k) => [String(v), three(dep.mean[k]), three(Math.min(...dep.lines.map(l => l.p[k]))), three(Math.max(...dep.lines.map(l => l.p[k])))]));
      expect(document.querySelectorAll('svg[role=img] polyline')).toHaveLength(test.length + 1);
    };
    check(0, 'past');
    set('換哪一個特徵', 'area'); check(0, 'area');
    set('換哪一個特徵', 'price'); check(0, 'price');
    set('模型', '1'); check(1, 'past');
  });
  it('groups: the answers of each model, by a column that is not a feature', () => {
    render(<ExplainExplorerView explorer={x} dataset={d}/>);
    open('分組比較');
    for (const i of [0, 1]) {
      set('模型', String(i));
      const list = groupsOf(d, pipes[i], 'elder', test);
      expect(body('各組的答案')).toEqual(list.map(g => [g.group, String(g.n), String(g.yes), three(g.said), three(g.found!), three(g.wronged!)]));
      expect(status()).toContain('「年齡層」不是這個模型的特徵');
    }
  });
});
