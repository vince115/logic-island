// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PipelineExplorerView } from '@/components/curriculum/pipeline-explorer';
import { columnIndex, rowsOf } from '@/lib/ml/data';
import { PIPE_VIEWS, stackFolds, type PipeExplorer } from '@/lib/ml/lesson';
import { fitPipe, learn, pipeFinal, pipeFolds, pipeScores, teamAnswers, teamScores, type PipeSpec } from '@/lib/ml/pipe';
import { chance, chancePipe, signupPipe, signups } from './support/ml-fixture';

/* ENG-ML9a: the pipeline explorer shows what src/lib/ml/pipe.ts computes; controls are labelled, charts named. */
afterEach(() => { cleanup(); vi.useRealTimers(); });
const d = signups(), s = signupPipe(), c = chance(), cp = chancePipe(), team: PipeSpec[] = [s, signupPipe({ model: { kind: 'knn', k: 7, metric: 'euclidean' } }), signupPipe({ model: { kind: 'tree', depth: 2, leaf: 8 } })], names = ['邏輯迴歸', 'k-NN', '決策樹'];
const x: PipeExplorer = { type: 'pipeline', id: 'x-pipe', title: '報名', description: '試試看。', dataset: d.id, views: [...PIPE_VIEWS], pipe: s, k: 5, seed: 1, team: { members: team.map((pipe, i) => ({ label: names[i], pipe })), inner: 5 } };
const luck: PipeExplorer = { ...x, dataset: c.id, views: ['leak', 'steps'], pipe: cp, team: undefined };
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(e => e.textContent!));
const set = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const status = () => document.querySelector('p[role=status]')!.textContent!;
const open = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const three = (v: number | undefined) => v!.toFixed(3), two = (v: number) => v.toFixed(2).replace(/^-0\.00$/, '0.00');

describe('the pipeline explorer', () => {
  it.each(PIPE_VIEWS)('%s: the same on the server, every control labelled, every chart named', v => {
    const shown = <PipelineExplorerView explorer={{ ...x, views: [v] }} dataset={d}/>;
    expect(renderToString(shown)).toBe(renderToString(shown));
    const { container } = render(shown);
    for (const e of container.querySelectorAll('input:not([type=checkbox]), select')) expect(container.querySelector(`label[for="${e.id}"]`), e.outerHTML).toBeTruthy();
    for (const e of container.querySelectorAll('input[type=checkbox]')) expect(e.closest('label')?.textContent).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('steps: what each fold learned, and a row of that fold on its way to the answer', () => {
    render(<PipelineExplorerView explorer={x} dataset={d}/>);
    const folds = pipeFolds(d, s, 5, 1);
    for (const i of [0, 3]) {
      set('第幾折當考題', String(i));
      const { train, test } = folds[i], fitted = fitPipe(d, s, train), l = fitted.learned, numbers = l.fitted.flatMap(f => f.type === 'number' ? [f] : []);
      expect(status()).toContain(`從 ${train.length} 列訓練資料學習；第 ${i + 1} 折的 ${test.length} 列沒有參加`);
      expect(body('數字欄學到的').map(r => r.slice(1))).toEqual(numbers.map(f => [f.fill, f.center, f.spread].map(two)));
      for (const row of [test[0], test[1]]) {
        set('送哪一列進去', String(row));
        const own = rowsOf(d)[row], shown = body('一列資料走過流程'), a = fitted.answer(row);
        expect(shown.map(r => r[0])).toEqual(l.columns.map(k => k.label));
        numbers.forEach((f, j) => { const v = own[columnIndex(d, f.column)] as number | null; expect(shown[j].slice(1)).toEqual([v === null ? '空白' : String(v), two(((v ?? f.fill) - f.center) / f.spread)]); });
        expect(document.body.textContent).toContain(`「有來」的機率 ${three(a.p)}，所以答「${['沒來', '有來'][a.said]}」；實際是「${own[5]}」`);
      }
    }
    // Fold 4 never saw a party: it makes no column of it, says so, and its party rows have zeros in both.
    expect(document.body.textContent).toContain('訓練資料沒出現過「團體」');
    set('送哪一列進去', String(folds[3].test.find(r => rowsOf(d)[r][3] === '團體')!));
    expect(body('一列資料走過流程').filter(r => r[1] === '團體').map(r => r[2])).toEqual(['0', '0']);
  });
  it('leak: both ways on every fold, the test part, and the columns each fold kept; another number kept learns again', () => {
    render(<PipelineExplorerView explorer={luck} dataset={c}/>);
    for (const keep of [2, 1]) {
      set('留下幾欄', String(keep));
      const pipe = chancePipe({ keep }), folds = pipeFolds(c, pipe, 5, 1), inside = pipeScores(c, pipe, folds, 'inside'), outside = pipeScores(c, pipe, folds, 'outside');
      expect(body('每一折的準確率')).toEqual([...folds.map((f, i) => [String(i + 1), three(inside.folds[i]), three(outside.folds[i]), learn(c, pipe, f.train).kept.map(j => inside.learned[i].columns[j].label).join('、')]), ['平均', three(inside.mean), three(outside.mean), '']]);
      expect(status()).toContain(`每一折裡面才學是 ${three(inside.mean)}，切折之前先學是 ${three(outside.mean)}`);
      expect(status()).toContain(`是 ${three(pipeFinal(c, pipe))}。`);
    }
    open('一步一步看');
    expect(body('選欄').filter(r => r[2] === '留下')).toHaveLength(1);
    open('恢復預設設定');
    expect((screen.getByLabelText('留下幾欄') as HTMLSelectElement).value).toBe('2');
  });
  it('combine: the members, the votes and the mean; only the rows they disagree on, or all', () => {
    render(<PipelineExplorerView explorer={x} dataset={d}/>);
    open('三個模型一起答');
    const folds = pipeFolds(d, s, 5, 1), answers = teamAnswers(d, team, folds), split = answers.filter(a => new Set(a.members.map(m => m.said)).size > 1), mark = (v: number, y: number) => `${['沒來', '有來'][v]} ${v === y ? '✓' : '✗'}`;
    expect(body('各自與一起的準確率')).toEqual(([[names[0], 0], [names[1], 1], [names[2], 2], ['多數決', 'hard'], ['平均機率', 'soft']] as const).map(([n, w]) => { const t = teamScores(folds, answers, w); return [n, three(t.mean), three(t.sd)]; }));
    const line = (a: typeof answers[number]) => [String(a.row + 1), ...a.members.map(m => two(m.p)), mark(a.hard, a.y), `${two(a.soft.p)} ${mark(a.soft.said, a.y)}`, ['沒來', '有來'][a.y]];
    expect(body('每一列的答案')).toEqual(split.map(line));
    expect(status()).toContain(`意見不同的有 ${split.length} 列；多數決與平均機率答得不一樣的有 ${answers.filter(a => a.hard !== a.soft.said).length} 列`);
    fireEvent.click(screen.getByLabelText('只看三個模型意見不同的列'));
    expect(body('每一列的答案')).toEqual(answers.map(line));
  });
  it('the stack is worked out on request, a fold at a time, and again for other folds', () => {
    vi.useFakeTimers();
    render(<PipelineExplorerView explorer={x} dataset={d}/>);
    open('三個模型一起答');
    const rows = () => body('各自與一起的準確率'), press = () => fireEvent.click(screen.getByRole('button', { name: '再算堆疊的分數' }));
    for (const seed of [1, 2]) {
      set('切折的亂數種子', String(seed));
      expect(rows()).toHaveLength(5);
      press();
      expect((screen.getByRole('button', { name: '訓練中：0 ／ 5 折' }) as HTMLButtonElement).disabled).toBe(true);
      act(() => { vi.advanceTimersToNextTimer(); });
      expect(screen.getByRole('button', { name: '訓練中：1 ／ 5 折' })).toBeTruthy();
      for (let i = 0; i < 4; i++) act(() => { vi.advanceTimersToNextTimer(); });
      const folds = pipeFolds(d, s, 5, seed), want = teamScores(folds, teamAnswers(d, team, folds, stackFolds(5, seed)), 'stack');
      expect(rows()[5]).toEqual(['堆疊', three(want.mean), three(want.sd)]);
      expect(screen.queryByRole('button', { name: /訓練中|再算堆疊/ })).toBeNull();
    }
  });
});
