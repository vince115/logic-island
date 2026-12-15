// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivationExplorerView } from '@/components/curriculum/activation-explorer';
import { NetworkExplorerView } from '@/components/curriculum/network-explorer';
import { SurfaceExplorerView } from '@/components/curriculum/surface-explorer';
import { DL01 } from '@/content/curriculum/content/DL01';
import { DL02 } from '@/content/curriculum/content/DL02';
import { DL03 } from '@/content/curriculum/content/DL03';
import { DL11 } from '@/content/curriculum/content/DL11';
import { shownNumber } from '@/lib/ml/chart';
import { isDeep, type ActivationExplorer, type DeepExplorer, type NetworkExplorer, type SurfaceExplorer } from '@/lib/ml/deep';
import { softmax } from '@/lib/ml/net';
import { pairsOf } from '@/lib/ml/stats';
import { batchWalk } from '@/lib/ml/surface';

/*
 * ENG-DL1: the network, activation and surface explorers with DL01–DL03's and DL11's own. Every control is labelled; every chart has
 * a name and its numbers in a table or the status line; what they show is what src/lib/ml/net.ts and surface.ts find.
 */
afterEach(cleanup);
const content = [DL01, DL02, DL03, DL11].map(l => l.ml!), all = content.flatMap(c => c.explorers.map(x => ({ x, d: c.datasets.find(d => d.id === x.dataset) })));
const view = ({ x, d }: { x: DeepExplorer; d: typeof all[number]['d'] }) => x.type === 'network' ? <NetworkExplorerView explorer={x} dataset={d}/> : x.type === 'activation' ? <ActivationExplorerView explorer={x}/> : <SurfaceExplorerView explorer={x} dataset={d}/>;
const show = (id: string, views?: string[]) => { const found = all.find(a => a.x.id === id)!; return render(view({ d: found.d, x: { ...found.x, ...(views ? { views } : {}) } as DeepExplorer })); };
const rows = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const set = (name: string, value: string | number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('every explorer of DL01–DL03 and DL11', () => {
  it('renders each view the same on the server, with every control labelled, every chart named and no broken number', () => {
    expect(all.every(a => isDeep(a.x))).toBe(true);
    for (const { x, d } of all) for (const v of x.views) {
      const shown = view({ d, x: { ...x, views: [v] } as DeepExplorer }), what = `${x.id} ${v}`;
      expect(renderToString(shown), what).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
      for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
      for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
      expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
      expect(container.innerHTML.length, what).toBeLessThan(200_000);
      unmount();
    }
  });
});

describe('NetworkExplorerView', () => {
  it('draws a negative weight dashed and a positive one solid', () => {
    const { container } = show('dl01-x-cafe', ['forward']), net = (all.find(a => a.x.id === 'dl01-x-cafe')!.x as NetworkExplorer).nets[0].net;
    expect(container.querySelectorAll('line[data-negative]')).toHaveLength(net.layers.flatMap(l => l.weights.flat()).filter(w => w < 0).length);
    // A second rule of the same name, anywhere in the stylesheet, would style these lines too.
    const css = readFileSync('src/components/curriculum/ml-explorer.module.css', 'utf8'), names = [...css.matchAll(/^\.([a-zA-Z]+) \{/gm)].map(m => m[1]);
    expect(['wire', 'unit', 'band'].map(n => names.filter(m => m === n).length)).toEqual([1, 1, 1]);
    expect(css.match(/^\.wire \{[^}]*\}/m)![0]).not.toContain('dasharray');
  });
  it('one neuron by hand: the safe opens, the stairs never get more than three rows', () => {
    show('dl01-x-neuron', ['neuron']);
    set('甲的權重', 1); set('乙的權重', 1); set('偏差', -1.5);
    expect(status()).toContain('4 列裡對了 4 列');
    expect(rows('每一列的答案').map(r => r.slice(3))).toEqual([['-1.5', '0', '0', '對'], ['-0.5', '0', '0', '對'], ['-0.5', '0', '0', '對'], ['0.5', '1', '1', '對']]);
    set('要學的標籤', 'lamp');
    let best = 0;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1.5, -0.5, 0.5, 1.5]) { set('甲的權重', a); set('乙的權重', b); set('偏差', c); best = Math.max(best, Number(status().match(/4 列裡對了 (\d) 列/)![1])); }
    expect(best).toBe(3);
  });
  it('two layers light the stairs, and each neuron\'s sum is written out', () => {
    show('dl01-x-stairs', ['boundary']);
    expect(status()).not.toContain('對了 4 列');
    set('網路', 1);
    expect(status()).toContain('4 列裡對了 4 列');
    expect(rows('每一列走過網路').map(r => r.slice(-2))).toEqual([['0', '0'], ['1', '1'], ['1', '1'], ['0', '0']]);
  });
  it('the café: the matrix view counts nine parameters and follows the inputs', () => {
    const { unmount } = show('dl01-x-cafe', ['matrix']);
    expect(rows('每一層的參數').at(-1)!.at(-1)).toBe('9');
    unmount();
    show('dl01-x-cafe', ['forward']);
    const spec = (all.find(a => a.x.id === 'dl01-x-cafe')!.x as NetworkExplorer), l = spec.nets[0].net.layers[0], before = rows('每個神經元的計算');
    expect(before[0].at(-1)).toBe(shownNumber(Math.max(0, l.weights[0][0] * spec.at[0] + l.weights[0][1] * spec.at[1] + l.bias[0]), 2));
    set('輸入溫差', -6);
    expect(rows('每個神經元的計算')).not.toEqual(before);
  });
});

describe('ActivationExplorerView', () => {
  it('the slope of every function at one z, and through many layers', () => {
    const { unmount } = show('dl02-x-shape');
    set('加總 z', 0);
    expect(rows('各種激活函數在同一個 z')).toEqual([['sigmoid', '0.5', '0.25'], ['tanh', '0', '1'], ['ReLU', '0', '0'], ['GELU', '0', '0.5']]);
    unmount();
    show('dl02-x-deep');
    set('每一層的加總 z', 0); set('層數', 2);
    expect(rows('各種激活函數穿過很多層').map(r => r[2])).toEqual(['0.0625', '1', '0', '0.25']);
    set('激活函數', 'relu');
    expect(status()).toContain('什麼都不剩');
  });
  it('softmax: adding to every score changes no share', () => {
    show('dl02-x-softmax');
    const { scores } = all.find(a => a.x.id === 'dl02-x-softmax')!.x as ActivationExplorer, shares = () => rows('softmax 的計算').map(r => r[3]), first = shares();
    expect(first.map(Number).map((v, i) => Math.abs(v - softmax(scores!.start)[i]) < 0.001)).toEqual(scores!.start.map(() => true));
    set('每個分數都加上', 10);
    expect(shares()).toEqual(first);
    set('正確答案', 1);
    expect(status()).toContain(`「${scores!.classes[1]}」`);
  });
  it('a confident wrong answer: cross-entropy still pulls, squared error hardly does', () => {
    const { container } = show('dl02-x-loss');
    set('模型的分數 z', -8);
    // p = sigmoid(−8) = 0.000335: 2(p − 1)p(1 − p) = −0.00067 and p − 1 = −0.9997.
    expect([...container.querySelectorAll('tbody tr')].map(r => r.lastElementChild!.textContent)).toEqual(['-6.70 × 10⁻⁴', '-0.9997']);
  });
});

describe('SurfaceExplorerView', () => {
  it('one step from the slope, as the lesson writes it', () => {
    show('dl03-x-slope');
    expect(status()).toContain('斜率 -6');
    press('走這一步');
    expect(status()).toContain('w ＝ 0.6：損失 5.76，斜率 -4.8');
  });
  it('six learning rates on one bowl, and a walk that can start again', () => {
    const { unmount } = show('dl03-x-rates', ['rates']);
    expect(Object.fromEntries(rows('每個學習率的結果').map(r => [r[0], r.at(-1)]))).toEqual({ 0.1: '收斂', 0.01: '還在路上', 0.5: '收斂', 0.9: '收斂', 1: '震盪', 1.1: '發散' });
    unmount();
    show('dl03-x-rates', ['path']);
    press('走 10 步');
    expect(status()).toContain('走了 10 步');
    expect(rows('最後幾步的數字')).toHaveLength(8);
    set('學習率', 1.1); press('走 1 步'); press('走 1 步');
    expect(status()).toContain('走了 2 步');
    press('回到起點');
    expect(status()).toContain('走了 0 步');
  });
  it('batches: the updates and the last MSE come from the engine, and another seed changes the small ones only', () => {
    show('dl03-x-batches', ['batches']);
    const { x, d } = all.find(a => a.x.id === 'dl03-x-batches')!, b = (x as SurfaceExplorer).batches!, pairs = pairsOf(d!, b.x, b.y), before = rows('每種批次大小的結果');
    expect(before.map(r => r.slice(1, 3))).toEqual([['1', '10'], ['8', '80'], ['64', '640']]);
    before.forEach((r, i) => { const path = batchWalk(pairs.map(p => p.x), pairs.map(p => p.y), { rate: b.rates[0], batch: b.sizes[i], epochs: b.epochs, seed: b.seed }); expect(Number(r[3].replace(',', ''))).toBeCloseTo(path.at(-1)!.loss, 1); });
    set('打亂順序的亂數種子', 2);
    const after = rows('每種批次大小的結果');
    expect(after[0]).toEqual(before[0]); expect(after[2]).not.toEqual(before[2]);
  });
});

describe('the optimizers and schedule views (ENG-DL4, with DL11\'s own)', () => {
  it('four walks at three rates: the table says who diverged, the status who is drawn, and adam\'s first step is the rate', () => {
    show('dl11-x-walks'); const of = () => rows('每種最佳化器的結果');
    expect(of().map(r => [r[0], r.at(-2), r.at(-1)])).toEqual([['SGD', '1.5217', '還在路上'], ['Momentum', '0.2426', '還在路上'], ['RMSProp', '9.7879', '還在路上'], ['Adam', '26.0373', '還在路上']]);
    set('學習率', 0.3); expect(of().map(r => r.at(-1))).toEqual(['發散', '發散', '收斂', '還在路上']); expect(of()[3].slice(1, 3)).toEqual(['0.3', '-0.3']);
    expect(status()).toContain('已經走出圖的範圍'); set('強調哪一個', 'adam'); expect(status()).toContain('Adam 走了 50 步'); expect(status()).not.toContain('走出圖');
  });
  it('the last steps name only what the optimizer keeps, and one step of adam is the lesson\'s table', () => {
    const { container } = show('dl11-x-adam'), heads = () => [...container.querySelectorAll('table')].at(-1)!.querySelectorAll('thead th').length;
    expect(heads()).toBe(1 + 2 * 4); set('走幾步', 1); expect(rows('Adam 最後幾步的數字')).toEqual([['1', '-8', '-0.8', '0.064', '0.3', '40', '4', '1.6', '-0.3']]);
    set('強調哪一個', 'rmsprop'); expect(heads()).toBe(1 + 2 * 3);
  });
  it('a weight decay: ten times λ changes adamw and not adam with L2', () => {
    show('dl11-x-decay'); const speed = () => Object.fromEntries(rows('每種最佳化器的結果').map(r => [r[0], r[3]])), weak = speed(); set('權重衰減 λ', 1); const strong = speed();
    expect(strong.Adam).toBe(weak.Adam); expect(strong.AdamW).not.toBe(weak.AdamW); expect(strong.AdamW).toBe(strong.SGD);
  });
  it('four schedules: the rate at each step and the losses, for each optimizer offered', () => {
    show('dl11-x-schedule'); const of = () => rows('每種排程的結果').map(r => r.slice(1));
    expect(of().map(r => r[0])).toEqual(['0.1', '0.01', '0.1', '0.01']); expect(of()[0].at(-1)).toBe('40.0001'); expect(of()[2].at(-1)).toBe('0.0562');
    set('最佳化器與最高的學習率', 1); expect(of().map(r => r.at(-2))).toEqual(['94.5', '72', '94.5', '72']);
  });
});
