// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ArchitectureExplorerView } from '@/components/curriculum/architecture-explorer';
import { ConvExplorerView } from '@/components/curriculum/conv-explorer';
import type { VisionExplorer } from '@/lib/ml/vision';
import { ARCHITECTURE, CONV } from './support/vision-examples';

/* ENG-DL5: the convolution and architecture explorers. Every control is labelled, every chart named with its numbers in a table, and what they show is worked out by hand. */
afterEach(cleanup);
const view = (x: Exclude<VisionExplorer, { type: 'heatmap' }>) => x.type === 'conv' ? <ConvExplorerView explorer={x}/> : <ArchitectureExplorerView explorer={x}/>;
const show = (x: VisionExplorer, v: string) => render(view({ ...x, views: [v] } as typeof CONV));
const rows = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const caption = (name: string) => screen.getByRole('region', { name }).querySelector('caption')!.textContent;
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const set = (name: string, value: string | number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });
const STRIDE = 'stride（一次走幾格）', PADDING = 'padding（外圍補幾圈 0）';

it('every view renders the same on the server, with every control labelled, every chart named and no broken number', () => {
  for (const x of [CONV, ARCHITECTURE]) for (const v of x.views) {
    const shown = view({ ...x, views: [v] } as typeof CONV), what = `${x.id} ${v}`;
    expect(renderToString(shown), what).toBe(renderToString(shown));
    const { container, unmount } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
    expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
    unmount();
  }
});

describe('ConvExplorerView', () => {
  it('marks what the kernel covers, writes out the products and the side', () => {
    show(CONV, 'slide');
    expect(rows('特徵圖')).toEqual([['1', '0（選的格子）', '5', '0'], ['2', '-1', '-1', '2'], ['3', '3', '-1', '3']]);
    expect(rows('圖')).toEqual([['1', '1（蓋住）', '2（蓋住）', '0', '1'], ['2', '0（蓋住）', '1（蓋住）', '3', '1'], ['3', '2', '0', '1', '0'], ['4', '1', '1', '0', '2']]);
    set('輸出的欄', 1); expect(status()).toContain('第 1 列第 2 欄：2 × 1 + 0 × (-1) + 1 × 0 + 3 × 1 = 5。'); expect(status()).toContain('⌊(4 + 2 × 0 − 2) ÷ 1⌋ + 1 = 3'); expect(status()).toContain('原圖的每一格都蓋到了。'); expect(status()).not.toContain('沒蓋到');
    expect(rows('圖')[0]).toEqual(['1', '1', '2（蓋住）', '0（蓋住）', '1']);
  });
  it('shows the padding and what is left over, and keeps the chosen cell inside a smaller map', () => {
    show(CONV, 'slide'); set('輸出的列', 2); set('輸出的欄', 2); set(STRIDE, 3);
    expect(rows('特徵圖')).toEqual([['1', '0（選的格子）']]); expect(status()).toContain('原圖的第 3、4 列、第 3、4 欄從來沒有被蓋到，這些數字漏掉了。'); expect(status()).not.toContain('補上去的 0');
    set(STRIDE, 1); set(PADDING, 1); set('用哪個卷積核', 1);
    expect(caption('圖')).toContain('外圍補了 1 圈 0'); expect(rows('圖')[0]).toEqual(['補上1', '0', '0', '0', '0', '0', '0']); expect(rows('圖')).toHaveLength(6); expect(rows('特徵圖')).toHaveLength(4);
  });
  it('tells the picture’s own cells that no place covers from the 0s of the padding', () => {
    show(CONV, 'slide'); set(STRIDE, 2); set(PADDING, 1); set('用哪個卷積核', 1);
    expect(status()).toContain('原圖的每一格都蓋到了。補上去的 0 有「補下1」列、「補右1」欄沒蓋到，不影響原圖。'); expect(status()).not.toContain('漏掉');
    set(STRIDE, 3); set('用哪個卷積核', 0); expect(status()).toContain('原圖的第 2 列、第 2 欄從來沒有被蓋到，這些數字漏掉了。補上去的 0 有「補下1」列、「補右1」欄沒蓋到。');
  });
  it('frames the covered cells and tints by the number, so a stroke can be seen', () => {
    const { container } = show(CONV, 'slide'), cells = [...container.querySelectorAll<HTMLElement>('[aria-label="圖"] td')]; expect(cells.map(c => c.dataset.best !== undefined)).toEqual([true, true, false, false, true, true, ...Array(10).fill(false)]); expect(cells.slice(4, 8).map(c => c.style.getPropertyValue('--heat'))).toEqual(['0%', '15%', '45%', '15%']);
  });
  it('puts the largest and the mean side by side', () => {
    show(CONV, 'pool');
    expect(rows('最大池化')).toEqual([['1', '2（選的格子）', '3'], ['2', '2', '2']]); expect(rows('平均池化')).toEqual([['1', '1（選的格子）', '1.25'], ['2', '1', '0.75']]); expect(status()).toContain('窗格裡是 1、2、0、1：最大的是 2，平均是 1。16 格變成 4 格');
    set('用哪張圖', 1); expect(rows('最大池化')[0]).toEqual(['1', '0（選的格子）', '0']);
  });
  it('follows the side and the receptive field down a stack', () => {
    show(CONV, 'stack');
    expect(rows('每一層的輸出與感受野').map(r => r.slice(5))).toEqual([['24 × 24', '5 × 5'], ['12 × 12', '6 × 6'], ['8 × 8', '14 × 14'], ['4 × 4', '16 × 16']]);
    expect(status()).toContain('它從 8 × 8 來，⌊(8 + 2 × 0 − 2) ÷ 2⌋ + 1 = 4'); set('看哪一層', 0); expect(status()).toContain('它從 28 × 28 來');
    set('疊法', 1); expect(status()).toContain('第 2 層的輸出是 4 × 4'); expect(status()).toContain('5 × 5 格，比原圖還大');
  });
});

describe('ArchitectureExplorerView', () => {
  it('counts a network layer by layer', () => {
    show(ARCHITECTURE, 'layers');
    expect(rows('每一層')).toEqual([['卷積一', '卷積', '4 × 8 × 8', '40', '5.797%'], ['池化一', '池化', '4 × 4 × 4', '0', '0%'], ['輸出層', '全連接', '10', '650', '94.203%']]);
    expect(status()).toContain('全部有 690 個參數。最多的一層是輸出層，占 94.203%'); set('架構', 1); expect(rows('每一層')[0]).toEqual(['區塊一', '殘差區塊', '4 × 4 × 4', '288', '96.644%']);
  });
  it('counts one layer, with a bias or a norm', () => {
    show(ARCHITECTURE, 'count');
    expect(rows('參數量')).toEqual([['權重', '3 × 3 × 64 × 64', '36,864'], ['偏差', '64', '64']]); expect(status()).toContain('36,928 個參數'); expect(status()).toContain('只有 4,160 個');
    set('後面接什麼', 'norm'); expect(rows('參數量')[1]).toEqual(['batch norm', '2 × 64', '128']); set('卷積核大小', 1); expect(status()).not.toContain('換成');
  });
  it('sets the gradients with and without shortcuts side by side', () => {
    show(ARCHITECTURE, 'residual');
    expect(rows('每一層的梯度')).toHaveLength(30); expect(rows('每一層的梯度')[0][1]).toMatch(/× 10⁻⁹$/); expect(Number(rows('每一層的梯度')[0][2])).toBeGreaterThan(1); expect(status()).toContain('不是真正的 ResNet');
    set('疊幾層', 5); expect(rows('每一層的梯度')).toHaveLength(5); expect(Number(rows('每一層的梯度')[0][1])).toBeGreaterThan(0.01);
  });
  it('goes back to the author’s settings', () => {
    show(ARCHITECTURE, 'count'); set('卷積核大小', 7); expect(status()).not.toContain('36,928 個參數'); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(status()).toContain('36,928 個參數');
  });
});
