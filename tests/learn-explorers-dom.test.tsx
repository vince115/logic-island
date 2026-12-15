// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackpropExplorerView } from '@/components/curriculum/backprop-explorer';
import { NormalizeExplorerView } from '@/components/curriculum/normalize-explorer';
import { GraphExplorerView } from '@/components/curriculum/graph-explorer';
import { TrainingExplorerView } from '@/components/curriculum/training-explorer';
import { TransferExplorerView, WAY_LABEL } from '@/components/curriculum/transfer-explorer';
import { transferRows, type LearnExplorer } from '@/lib/ml/learn';
import { mostRight, resultOf, transfer, WAYS, type Way } from '@/lib/ml/transfer';
import { BACKPROP, GRAPH, HELD, HELD_DATA, NORM, TRAINING, TRANSFER, XOR_DATA } from './support/learn-examples';

/*
 * ENG-DL2: the graph, backpropagation and training explorers. Every control is labelled; every chart has a name and its
 * numbers in a table or the status line; what they show is what is worked out by hand or by src/lib/ml/.
 */
afterEach(() => { cleanup(); vi.useRealTimers(); });
const view = (x: LearnExplorer) => x.type === 'transfer' ? <TransferExplorerView explorer={x} dataset={HELD_DATA}/> : x.type === 'graph' ? <GraphExplorerView explorer={x}/> : x.type === 'backprop' ? <BackpropExplorerView explorer={x}/> : x.type === 'normalize' ? <NormalizeExplorerView explorer={x}/> : <TrainingExplorerView explorer={x} dataset={x.dataset === 'held' ? HELD_DATA : XOR_DATA}/>;
const show = (x: LearnExplorer, v: string) => render(view({ ...x, views: [v] } as LearnExplorer));
const rows = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const set = (name: string, value: string | number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('every view', () => {
  it('renders the same on the server, with every control labelled, every chart named and no broken number', () => {
    for (const x of [GRAPH, BACKPROP, TRAINING, HELD, NORM, TRANSFER]) for (const v of x.views) {
      const shown = view({ ...x, views: [v] } as LearnExplorer), what = `${x.id} ${v}`;
      expect(renderToString(shown), what).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
      for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
      for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
      expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
      unmount();
    }
  });
});

describe('GraphExplorerView', () => {
  it('works out the values and local slopes again when an input moves', () => {
    show(GRAPH, 'values');
    expect(rows('每個節點的值').map(r => r[2])).toEqual(['2', '3', '6', '8', '64']);
    expect(rows('每條線的局部梯度')).toEqual([['a', 'ab', '3'], ['b', 'ab', '2'], ['ab', 's', '1'], ['a', 's', '1'], ['s', 'y', '16']]);
    set('a', 1); expect(status()).toContain('y ＝ 16');
  });
  it('sends the slope back one edge at a time, and adds up the two paths to a', () => {
    show(GRAPH, 'backward');
    expect(status()).toContain('y 對自己的梯度是 1');
    press('往回走一條線'); expect(rows('走過的線')).toEqual([['1', 'y', 's', '1', '16', '16']]);
    press('走到底');
    expect(rows('每個輸入的梯度')).toEqual([['a', '2', '64', '2'], ['b', '3', '32', '1']]);
    expect(rows('走過的線')).toHaveLength(5); expect(screen.getByRole<HTMLButtonElement>('button', { name: '走到底' }).disabled).toBe(true);
    press('重來'); expect(status()).toContain('y 對自己的梯度是 1');
  });
  it('carries one input’s slope forward, to the same answer', () => {
    show(GRAPH, 'forward');
    expect(status()).toContain('y 對 a 的梯度是 64'); expect(status()).toContain('2 個輸入要走 2 趟');
    set('追蹤哪一個輸入', '1'); expect(status()).toContain('y 對 b 的梯度是 32'); expect(rows('每個節點對 b 的梯度')[0]).toEqual(['a', '不受影響：0', '0']);
  });
  it('differs less from the differences as they narrow', () => {
    show(GRAPH, 'check'); const gapOf = () => Number(rows('計算圖的梯度與差分')[0][4]);
    set('往兩邊各移多少（h）', '0.5'); const wide = gapOf(); set('往兩邊各移多少（h）', '0.01');
    expect(gapOf()).toBeLessThanOrEqual(wide); expect(status()).toContain('一共 4 次');
  });
  it('changes the graph, and goes back to the first', () => {
    show(GRAPH, 'values'); set('計算圖', '1'); expect(status()).toContain('d ＝ -3'); press('恢復預設設定'); expect(status()).toContain('y ＝ 64');
  });
});

describe('BackpropExplorerView', () => {
  it('goes through the two passes', () => {
    show(BACKPROP, 'passes');
    expect(rows('前向').map(r => r[3])).toEqual(['1', '2']); expect(screen.queryByRole('region', { name: '誤差訊號' })).toBeNull();
    press('下一步'); expect(document.body.textContent).toContain('平方誤差是 9');
    press('下一步'); expect(rows('誤差訊號').map(r => [r[0], r[2]])).toEqual([['第 2 層之 1', '-6'], ['第 1 層之 1', '-18']]);
    press('下一步'); expect(rows('每個權重的梯度').map(r => r[2])).toEqual(['-18', '-36', '-18', '-6', '-6']);
    set('哪一列資料', '1'); expect(status()).toContain('第 1 步');
  });
  it('finds the program that leaves out a slope', () => {
    // With a tanh, whose slope is nowhere 1; a relu that is on would hide the mistake.
    show({ ...BACKPROP, net: { ...BACKPROP.net, layers: [{ ...BACKPROP.net.layers[0], activation: 'tanh' }, BACKPROP.net.layers[1]] } }, 'check');
    expect(status()).toContain('5 個梯度都和差分吻合');
    fireEvent.click(screen.getByLabelText('故意漏乘隱藏層激活函數的斜率')); expect(status()).toContain('3 個梯度和差分對不上');
  });
  it('updates by the mean gradient, and back to the start', () => {
    show({ ...BACKPROP, rows: [BACKPROP.rows[0]] }, 'update');
    press('走 1 步'); expect(rows('權重')[0].slice(1)).toEqual(['2', '-18', '2.18']); expect(status()).toContain('損失從 9 變成');
    set('學習率', '0.02'); expect(status()).toContain('走了 0 步');
  });
  it('counts the multiplications of any size', () => {
    show(BACKPROP, 'work'); expect(rows('一列資料要做幾次權重的乘法').map(r => r[1])).toEqual(['3', '4', '7', '30']);
    set('隱藏層的神經元', 100); expect(status()).toContain('2-100-1 的網路有 401 個參數');
  });
});

describe('TrainingExplorerView', () => {
  /** Lets the slices run, however many it takes on this machine. */
  const finish = async () => { for (let i = 0; i < 2000 && screen.queryByRole('button', { name: '暫停' }); i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); };
  it('trains in slices to the end, and starts anew with other choices', async () => {
    show(TRAINING, 'train'); expect(status()).toContain('看過 0 輪');
    press('開始訓練'); await finish();
    expect(status()).toContain('看過 400 輪'); expect(status()).toContain('4 列裡對了 4 列'); expect(screen.getByRole<HTMLButtonElement>('button', { name: '訓練完了' }).disabled).toBe(true);
    set('亂數種子', 5); expect(status()).toContain('看過 0 輪');
  });
  it('stops when paused, and when it leaves the page', async () => {
    const { unmount } = show({ ...TRAINING, choices: { ...TRAINING.choices, hidden: [Array(8).fill(16)], epochs: 2000 } }, 'train'); // seconds of work, so it cannot be over before the pause
    press('開始訓練'); await act(async () => { await new Promise(r => setTimeout(r, 20)); }); press('暫停');
    const at = status(); expect(at).not.toContain('看過 0 輪'); expect(at).not.toContain('看過 2000 輪'); await act(async () => { await new Promise(r => setTimeout(r, 60)); }); expect(status()).toBe(at);
    press('繼續訓練'); unmount(); await new Promise(r => setTimeout(r, 30));
  });
  it('keeps rows back: a second line, the counts of both parts, and those rows as outlines', async () => {
    const { container } = show(HELD, 'train'), points = () => container.querySelectorAll('svg [data-hollow]');
    expect(points()).toHaveLength(8); expect(container.querySelectorAll('polyline')).toHaveLength(2);
    expect(screen.getByRole('list', { name: '損失曲線的圖例' }).textContent).toBe('訓練資料（16 列）驗證資料（8 列）');
    press('開始訓練'); await finish();
    expect(status()).toMatch(/看過 150 輪。訓練資料：平均損失 [\d.]+，16 列裡對了 \d+ 列。驗證資料：平均損失 [\d.]+，8 列裡對了 \d 列；到目前為止，驗證損失最低的是第 \d+ 輪的 [\d.]+。/);
    expect([...screen.getByLabelText<HTMLSelectElement>('一批幾列').options].map(o => o.text)).toEqual(['4 列', '全部 16 列']);
    expect(screen.getByRole('img', { name: /驗證資料的從/ })).toBeTruthy(); expect(container.textContent).toContain('空心的是驗證資料');
  });
  it('offers weight decay, dropout and a patience, stops early and uses the best pass', async () => {
    const x = { ...HELD, choices: { ...HELD.choices, rates: [1], decays: [0, 0.05], dropouts: [0, 0.25], patiences: [null, 5], epochs: 400 } }; show(x, 'train');
    expect(['權重衰減 λ', 'dropout', '提早停止'].map(n => [...screen.getByLabelText<HTMLSelectElement>(n).options].map(o => o.text))).toEqual([['不用', '0.05'], ['不用', '關掉 25%'], ['不用，練完全部', '等 5 輪']]);
    set('提早停止', '1'); press('開始訓練'); await finish();
    const said = status().match(/第 (\d+) 輪停下來：驗證損失連續 5 輪沒有更低。留下的是驗證損失最低的第 (\d+) 輪的權重。/); expect(said).toBeTruthy(); expect(Number(said![1]) - Number(said![2])).toBe(5); expect(Number(said![1])).toBeLessThan(400);
    expect(screen.getByRole('img', { name: new RegExp(`第 ${said![2]} 輪的網路把平面切開`) })).toBeTruthy();
    const stopped = status(); set('權重衰減 λ', '1'); press('開始訓練'); await finish(); expect(status()).not.toBe(stopped);
  });
  it('says nothing of validation rows where there are none', () => { const { container } = show(TRAINING, 'train'); expect(container.textContent).not.toContain('驗證'); expect(container.querySelectorAll('[data-hollow], polyline')).toHaveLength(1); });
  it('compares the ways to start', async () => {
    show(TRAINING, 'inits'); press('開始訓練'); await finish();
    const t = rows('每種初始權重的結果'); expect(t.map(r => r.slice(0, 2))).toEqual([['Xavier', '400'], ['全部是 0', '400'], ['很大（±2）', '400']]);
    // From zeros all the rows get the same answer, 0.5, and the loss stays at ln 2.
    expect(t[1].slice(2, 4)).toEqual(['0.6931', '0.6931']); expect(Number(t[0][3])).toBeLessThan(0.1);
  });
  it('shows the gradient of every layer fade before any training', () => {
    show(TRAINING, 'sizes'); set('隱藏層', '1'); set('激活函數', '1');
    expect(rows('每一層的梯度大小')).toHaveLength(6); expect(status()).toMatch(/Xavier：輸出層的梯度是第 1 層的 [\d,.]+ 倍/); expect(status()).toContain('全部是 0：第 1 層的梯度是 0');
    expect(screen.queryByLabelText('學習率')).toBeNull();
  });
  it('shows neurons that stay the same', async () => {
    show({ ...TRAINING, choices: { ...TRAINING.choices, inits: ['zero' as const, 'xavier' as const], batches: [1, 4] } }, 'weights'); press('開始訓練'); await finish();
    expect(status()).toContain('4 個神經元裡，有 1 種不同的權重');
    set('初始權重', '1'); press('開始訓練'); await finish(); expect(status()).toContain('有 4 種不同的權重');
  });
});

describe('NormalizeExplorerView', () => {
  it('along the columns one changed number moves its column, along the rows its row, and a sign says which', () => {
    show(NORM, 'by'); expect(rows('每一欄的平均與標準差')).toEqual([['高', '2', '2.6667', '1.633'], ['寬', '4', '2.6667', '1.633']]); expect(rows('標準化之後').map(r => r[1])).toEqual(['-1.2247', '0', '1.2247']);
    const marked = () => rows('標準化之後').map(r => r.slice(1).map(c => c.endsWith('●')));
    set('改成', 1); expect(marked()).toEqual([[true, false], [true, false], [true, false]]); expect(status()).toContain('有 3 格不同'); expect(rows('原本的數字')[0]).toEqual(['甲', '1 ●', '4']);
    set('方向', 'rows'); expect(marked()).toEqual([[false, false], [false, false], [false, false]]); expect(rows('每一列的平均與標準差')[0]).toEqual(['甲', '2.5', '2.25', '1.5']);
  });
  it('scales and moves what it normalized, and goes back to the lesson\'s table', () => {
    show(NORM, 'by'); set('縮放 γ', 2); set('平移 β', 1); expect(rows('標準化之後').map(r => r[1])).toEqual(['-1.4495', '1', '3.4495']); press('恢復預設設定'); expect(rows('標準化之後')[1][1]).toBe('0');
  });
  it('keeps a tenth of every batch, and then treats one row alone', () => {
    show(NORM, 'kept'); expect(rows('推論時的一筆資料')[1][1]).toBe('1'); press('再看 1 批'); expect(rows('累積的平均與變異數')[0]).toEqual(['高', '1', '0.1', '2', '1.1']);
    press('再看 1 批'); expect(rows('累積的平均與變異數')[0]).toEqual(['高', '5', '0.59', '2', '1.19']); press('再看 10 批'); expect(status()).toContain('看過 12 批'); expect(screen.getByRole<HTMLButtonElement>('button', { name: '再看 1 批' }).disabled).toBe(true);
    press('從頭開始'); expect(status()).toContain('還沒看過資料');
  });
});

// ENG-DL7: every number shown is transfer.ts's, and nothing is there before it has been worked out.
describe('TransferExplorerView', () => {
  const name = '四種做法的結果', finish = () => waitFor(() => expect(screen.getByRole('button', { name: '訓練完了' })).toBeTruthy());
  const worked = (task: number, size: number, tuneRate: number) => { const data = transferRows(TRANSFER, HELD_DATA, TRANSFER.tasks[task].data, TRANSFER.held, size), t = transfer(['a', 'b'], { ...TRANSFER.spec, tuneRate }, data); t.go(Infinity); return { data, of: (w: Way) => resultOf(t, w, data)! }; };
  it('has no result before the training, then the four ways beside always guessing', async () => {
    show(TRANSFER, 'ways'); expect(rows(name).map(r => r[3])).toEqual([expect.stringMatching(/^\d+$/), '還沒練', '還沒練', '還沒練', '還沒練']); expect(status()).toContain('第 0 輪，共 40 輪'); expect(screen.getByText(/骨幹練好之後/)).toBeTruthy();
    press('開始訓練'); await finish(); const { data, of } = worked(0, 8, 0.1);
    expect(rows(name).map(r => [r[0], r[1], r[3], r[4]])).toEqual([['一律猜多數', '—', String(mostRight(data)), '—'], ...WAYS.map(w => [WAY_LABEL[w], String(of(w).learns), String(of(w).heldRight), String(of(w).oldRight)])]);
    expect(rows(name).map(r => r[2]).slice(0, 4)).toEqual(['—', '0', '—', '0']); expect(Number(rows(name)[4][2])).toBeGreaterThan(0);
    const best = Math.max(...WAYS.map(w => of(w).heldRight)); expect(status()).toContain(`，${best} 列。`); for (const w of WAYS) expect(status().includes(`「${WAY_LABEL[w]}」`)).toBe(of(w).heldRight === best);
    expect(screen.getByRole('img', { name: new RegExp(`「全部微調」把平面切開的樣子；12 列驗證資料裡對了 ${of('tune').heldRight} 列`) })).toBeTruthy(); set('看哪一種做法的答案', 'asis'); expect(screen.getByRole('img', { name: new RegExp(`「直接沿用」.*對了 ${of('asis').heldRight} 列`) })).toBeTruthy();
  });
  it('another task, size or rate starts anew, and the settings come back', async () => {
    show(TRANSFER, 'ways'); press('開始訓練'); await finish(); set('新任務', 1); expect(rows(name)[4][3]).toBe('還沒練'); set('新任務有幾列可以學', 12); set('微調的學習率', 5); press('開始訓練'); await finish();
    const { of } = worked(1, 12, 5); expect(rows(name)[4][3].replace('（發散了）', '')).toBe(String(of('tune').heldRight)); press('恢復預設設定'); expect((screen.getByLabelText('新任務') as HTMLSelectElement).value).toBe('0'); expect(rows(name)[4][3]).toBe('還沒練');
  });
});
