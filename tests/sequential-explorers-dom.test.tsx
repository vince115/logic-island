// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { RecurrentExplorerView } from '@/components/curriculum/recurrent-explorer';
import { SelfAttentionExplorerView } from '@/components/curriculum/self-attention-explorer';
import { TransformerBlockExplorerView } from '@/components/curriculum/transformer-block-explorer';
import { WindowExplorerView } from '@/components/curriculum/window-explorer';
import type { SequentialExplorer } from '@/lib/ml/sequential';
import { splitWindows } from '@/lib/ml/windows';
import { BLOCK, HEADS, RECURRENT, SELF_ATTENTION, WINDOW } from './support/sequential-examples';

/* ENG-DL6: the recurrent and self-attention explorers. Every control is labelled, every chart named with its numbers in a table, and what they show is worked out by hand. */
afterEach(cleanup);
const view = (x: SequentialExplorer) => x.type === 'window' ? <WindowExplorerView explorer={x}/> : x.type === 'recurrent' ? <RecurrentExplorerView explorer={x}/> : x.type === 'transformer-block' ? <TransformerBlockExplorerView explorer={x}/> : <SelfAttentionExplorerView explorer={x}/>;
const show = (x: SequentialExplorer, v: string) => render(view({ ...x, views: [v] } as SequentialExplorer));
const rows = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const set = (name: string, value: string | number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

it('every view renders the same on the server, with every control labelled, every chart named and no broken number', () => {
  for (const x of [RECURRENT, SELF_ATTENTION, HEADS, BLOCK, WINDOW]) for (const v of x.views) {
    const shown = view({ ...x, views: [v] } as SequentialExplorer), what = `${x.id} ${v}`; expect(renderToString(shown), what).toBe(renderToString(shown));
    const { container, unmount } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
    expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/); unmount();
  }
});

describe('RecurrentExplorerView', () => {
  it('an RNN step by step: tanh(x + 0.5 × the state before)', () => {
    show(RECURRENT, 'steps'); const h = [Math.tanh(1), Math.tanh(0.5 * Math.tanh(1))]; expect(rows('每一步').map(r => r[0])).toEqual(['第 1 步 ●', '第 2 步', '第 3 步']); expect(rows('每一步').slice(0, 2).map(r => Number(r[2]))).toEqual(h.map(v => Number(v.toFixed(4)))); expect(status()).toContain('第 1 步：tanh(1 × 1 + 0.5 × 0 + 0) = ');
    set('看哪一步', 1); expect(rows('每一步')[1][0]).toBe('第 2 步 ●'); expect(status()).toContain('前一步的狀態是 0.76');
  });
  it('an LSTM shows its three gates, the candidate, the memory and the state, and a GRU its two gates', () => {
    show(RECURRENT, 'steps'); const head = () => [...screen.getByRole('region', { name: '每一步' }).querySelectorAll('thead th')].map(c => c.textContent);
    set('哪一種單元', 1); expect(head()).toEqual(['步', '輸入', '遺忘門', '輸入門', '輸出門', '候選值', '記憶', '狀態']); expect(status()).toMatch(/記憶 = 遺忘門 0\.98\d* × 舊的記憶 0 \+ 輸入門 0\.5 × 候選值 0\.76\d* = 0\.38/);
    set('哪一種單元', 2); expect(head()).toEqual(['步', '輸入', '更新門', '重設門', '候選值', '狀態']); expect(status()).not.toContain('重設門'); set('看哪一步', 1); expect(status()).toContain('重設門 0.5 決定');
  });
  it('a shorter sequence keeps the step inside it', () => { show(RECURRENT, 'steps'); set('輸入的序列', 1); set('看哪一步', 3); expect(rows('每一步')).toHaveLength(4); set('輸入的序列', 0); expect(rows('每一步')[2][0]).toBe('第 3 步 ●'); });
  it('the influence of the first input: a line and a column for each cell, and the LSTM that forgets little keeps the most', () => {
    const { container } = show(RECURRENT, 'fade'); expect(rows('每一步的影響')).toHaveLength(5); expect(container.querySelectorAll('svg polyline')).toHaveLength(3); set('序列多長', 20); expect(rows('每一步的影響')).toHaveLength(20);
    expect(status()).toMatch(/20 步之後.*RNN 是 .* × 10⁻.*LSTM 是 0\.0/); expect(status()).toContain('不是訓練出來的');
  });
});

describe('SelfAttentionExplorerView', () => {
  it('a head that tells nothing apart is said to look at every place alike, not to look most at all of them', () => {
    show(HEADS, 'heads'); set('從哪個位置看', 1); expect(status()).toContain('第 1 個頭裡，「追」平均看每個位置，權重 0.25。'); expect(status()).toContain('第 2 個頭裡，「追」最注意「追」和「跑」');
    set('遮罩', 'causal'); set('從哪個位置看', 2); expect(status()).toContain('第 2 個頭裡，「狗」平均看沒被遮住的每個位置，權重 0.3333。'); set('從哪個位置看', 0); expect(status()).toContain('第 1 個頭裡，「貓」最注意「貓」，權重 1。');
  });
  it('one token worked out, with the same words alike', () => {
    show(SELF_ATTENTION, 'one'); const shown = rows('一個位置的注意力'); expect(shown.map(r => r[0])).toEqual(['1. 貓', '2. 追', '3. 狗']); expect(shown.map(r => r[2])).toEqual(['1', '0', '1']); expect(shown[0][4]).toBe(shown[2][4]); expect(shown[0][3]).toMatch(/^0\.71?/);
    expect(status()).toContain('「貓」最注意「貓」和「狗」，權重'); set('從哪個位置看', 1); expect(status()).toContain('「追」最注意「追」');
  });
  it('a masked place says so, and its share is 0', () => {
    show(SELF_ATTENTION, 'one'); set('遮罩', 'causal'); expect(rows('一個位置的注意力').map(r => r.slice(3, 5))).toEqual([[expect.any(String), '1'], ['遮住', '0'], ['遮住', '0']]); expect(status()).toContain('有 2 個位置被遮住，權重剛好是 0');
  });
  it('the map masks what comes later, or the padding, in words', () => {
    show(SELF_ATTENTION, 'map'); set('遮罩', 'causal'); expect(rows('注意力權重').map(r => r.slice(1).map(c => c === '遮住'))).toEqual([[false, true, true], [false, false, true], [false, false, false]]);
    set('哪一句', 1); set('遮罩', 'padding'); expect(rows('注意力權重').map(r => r[3])).toEqual(['遮住', '遮住', '遮住']); set('遮罩', 'none'); expect(rows('注意力權重').flat()).not.toContain('遮住'); expect(rows('注意力權重')[0][0]).toBe('1. 貓（選的列）');
  });
  it('other weights change the shares and the length of the values; the button puts everything back', () => {
    show(SELF_ATTENTION, 'one'); const before = rows('一個位置的注意力'); set('用哪一組權重', 1); expect(rows('一個位置的注意力')[1][5]).toBe('(3)'); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(rows('一個位置的注意力')).toEqual(before);
  });
  it('every head has its own map, and the shapes lead from the input to the output', () => {
    show(HEADS, 'heads'); // 貓's first number is 2: scores 4, 0, 4, 0 in the first head, all 0 in the second.
    expect(rows('聽第一個數')[0].slice(1).map(Number)).toEqual([0.491, 0.009, 0.491, 0.009].map(v => expect.closeTo(v, 3))); expect(rows('聽第二個數')[0].slice(1)).toEqual(['0.25', '0.25', '0.25', '0.25']);
    expect(rows('形狀').map(r => r[1])).toEqual(['4 × 2', '2 × 4 × 1', '2 × 4 × 1', '2 × 4 × 4', '2 × 4 × 1', '4 × 2', '4 × 2']);
    expect(status()).toContain('第 1 個頭裡，「貓」最注意「貓」和「狗」'); expect(status()).toMatch(/接起來是 \(1\.96\d*, 1\)，乘上輸出矩陣是 \(1, 1\.96\d*\)/);
    set('遮罩', 'causal'); expect(rows('聽第二個數')[1].slice(1)).toEqual(['0.018', '0.982', '遮住', '遮住'].map(v => v === '遮住' ? v : expect.stringMatching(new RegExp(`^${v.slice(0, 4)}`)))); expect(screen.queryByLabelText('用哪一組權重')).toBeNull();
  });
  it('the codes, their products by distance alone, and what they change', () => {
    show(HEADS, 'positions'); expect(rows('位置編碼')[0]).toEqual(['1. 貓 ●', '0', '0', '1']); expect(Number(rows('位置編碼')[1][2])).toBeCloseTo(Math.sin(1), 3);
    const p = rows('位置編碼的內積').map(r => r.slice(1)); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) expect(p[a][b]).toBe(p[a + 1][b + 1]); expect(p[0][0]).toBe('1'); expect(status()).toContain('「貓」在位置 0：(2, 0) 加上編碼 (0, 1) 是 (2, 1)'); cleanup();
    show(HEADS, 'one'); const at = (i: number) => { set('從哪個位置看', i); return status().split('整個輸出是')[1]; }; expect(at(0)).toBe(at(2)); set('位置編碼', 'added'); expect(at(0)).not.toBe(at(2)); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect((screen.getByLabelText('位置編碼') as HTMLSelectElement).value).toBe('none');
  });
});

describe('TransformerBlockExplorerView', () => {
  const steps = () => screen.getAllByRole('listitem').map(l => l.textContent!), go = (name: string) => fireEvent.click(screen.getAllByRole('button', { name: new RegExp(`^\\d+\\. ${name}`) })[0]);
  it('lists every step with its shape and parameters, says which is looked at, and the order moves the norms', () => {
    show(BLOCK, 'steps'); expect(steps()).toEqual(['1. 正規化（正在看）3 × 2，4 個參數', '2. 自注意力3 × 2，24 個參數', '3. 加回輸入3 × 2', '4. 正規化3 × 2，4 個參數', '5. 交叉注意力3 × 2，24 個參數', '6. 加回輸入3 × 2', '7. 正規化3 × 2，4 個參數', '8. 前饋層3 × 2，12 個參數', '9. 加回輸入3 × 2', '10. 正規化3 × 2，4 個參數', '11. 輸出層3 × 3，6 個參數', '12. softmax3 × 3']);
    expect(screen.getByText(/^全部 82 個參數/)).toBeTruthy(); go('前饋層'); set('正規化放在哪裡', 'post'); expect(steps()[0]).toBe('1. 自注意力3 × 2，24 個參數'); expect(steps()[6]).toContain('前饋層（正在看）');
  });
  it('works out each step: a norm, the maps with what is masked, the feed-forward part, the sum, and the next word', () => {
    show(BLOCK, 'steps'); expect(rows('第 1 步：正規化')[0]).toEqual(['1. 貓 ●', '(3, 1)', '2', '1', '(1, -1)']); expect(status()).toContain('「貓」的第 1 個數：(3 − 2) ÷ 1 = 1'); go('自注意力'); set('遮罩', 'causal');
    expect(rows('第 1 個頭的權重').map(r => r.slice(1).map(c => c === '遮住'))).toEqual([[false, true, true], [false, false, true], [false, false, false]]); go('交叉注意力'); expect(rows('第 1 個頭的權重').map(r => r.length)).toEqual([3, 3, 3]); expect(rows('第 1 個頭的權重').flat()).not.toContain('遮住'); expect(status()).toContain('最注意「cat」');
    go('前饋層'); expect(status()).toContain('「貓」先變成 2 個數字'); go('加回輸入'); const [, around, part, sum] = rows('第 3 步：加回輸入')[0].map(c => c.replace(/[()]/g, '').split(', ').map(Number)); sum.forEach((v, i) => expect(v).toBeCloseTo(around[i] + part[i], 1));
    go('softmax'); for (const r of rows('第 12 步：softmax')) expect(r.slice(1).reduce((a, v) => a + Number(v), 0)).toBeCloseTo(1, 1); expect(status()).toMatch(/看到「貓」為止，下一個詞最可能是「貓」，機率 0\.\d+/);
  });
  it('a model that fills a covered word says so, in the caption and in words (LLM04)', () => {
    const { container } = show({ ...BLOCK, covered: true } as SequentialExplorer, 'steps'); go('softmax');
    expect(container.textContent).toContain('每個位置猜被蓋住的詞的機率'); expect(status()).toMatch(/^從「貓」的位置看，最可能是「貓」，機率 0\.\d+。$/); expect(container.textContent).not.toContain('下一個詞');
  });
  it('without the shortcuts the input is lost, in words; padding is masked; the button puts everything back', () => {
    show(BLOCK, 'steps'); const before = steps(); go('加回輸入'); set('殘差連接', 'off'); expect(steps()[2]).toContain('加回輸入（已關掉）（正在看）'); expect(rows('第 3 步：加回輸入')[0][1]).toBe('沒有加'); expect(status()).toContain('殘差連接關掉了');
    set('哪一句', 1); set('遮罩', 'padding'); go('自注意力'); expect(rows('第 1 個頭的權重').map(r => r[3])).toEqual(['遮住', '遮住', '遮住']); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(steps()).toEqual(before);
  });
});

// ENG-DL7: days 1…20, each number its day, so that every window can be read off.
describe('WindowExplorerView', () => {
  it('cuts the series: what goes in, what is asked, and how many there are', () => {
    show(WINDOW, 'cut'); expect(status()).toBe('20 天的資料切成 16 筆。第 1 筆：看第 1～4 天，猜第 5 天。'); set('看哪一筆', 15); expect(rows('第 16 筆')).toEqual([['輸入', '第 16～19 天', '16、17、18、19'], ['答案', '第 20 天', '20']]);
    // Fewer windows: the one shown is the last there is.
    set('往後猜多久', 3); set('每一筆往後移', 2); expect(status()).toBe('20 天的資料切成 7 筆。第 7 筆：看第 13～16 天，猜第 17～19 天。');
  });
  it('tells a leaked answer from an input out of the past: at random both, by time only the second', () => {
    const { container } = show(WINDOW, 'split'), marks = (kind: number) => container.querySelectorAll(`svg[role="img"] g[data-series="${kind}"]`).length, s = splitWindows(20, { size: 4, ahead: 1, stride: 1 }, { way: 'random', share: 0.3, seed: 1 });
    expect(s.leaked).toBeGreaterThan(0); expect(status()).toContain(`答案洩漏：${s.leaked} 筆`); expect(rows('驗證的每一筆').filter(r => r[3] === '有')).toHaveLength(s.leaked); expect(rows('驗證的每一筆').filter(r => r[4] === '有')).toHaveLength(s.past); expect(marks(2)).toBe(s.leaked);
    set('怎麼分', '0'); expect(screen.queryByLabelText('亂數種子')).toBeNull(); expect(status()).toBe('訓練 10 筆，驗證 6 筆。答案洩漏：0 筆驗證的答案，訓練時已經看過。驗證的答案都是新的。輸入用到訓練看過的數字：4 筆。這不是問題，真的拿來用時，過去的數字本來就看得到。');
    expect([marks(0), marks(1), marks(2)]).toEqual([14, 6, 0]); expect(rows('驗證的每一筆')[0]).toEqual(['第 11 筆', '第 11～14 天', '第 15 天', '沒有', '有']);
    set('怎麼分', '2'); expect(status()).toContain('訓練 10 筆，驗證 4 筆，另外 2 筆兩邊都不用'); expect(status()).toContain('答案洩漏：0 筆'); set('怎麼分', '0'); set('往後猜多久', 3); expect(status()).toContain('訓練 8 筆，驗證 4 筆，另外 2 筆兩邊都不用');
  });
});
