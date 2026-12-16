// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { HeatmapExplorerView, HEAT_LABEL } from '@/components/curriculum/heatmap-explorer';
import { ServingExplorerView } from '@/components/curriculum/serving-explorer';
import { outcome } from '@/lib/ml/deploy';
import { clearOf, examOf, teaching, without } from '@/lib/ml/inspect';
import { look, rightOf } from '@/lib/ml/picture-net';
import { arrivals } from '@/lib/ml/serving';
import { CLASS, HEATMAP, SERVING } from './support/heatmap-serving-examples';

/* ENG-DL10: the two explorers of DL23 and DL24. What they show is compared with the engine, and what the conditions of the spec's §7 ask for is on the page. */
afterEach(cleanup);
const rows = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const set = (name: string, value: string | number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });
const short = { ...HEATMAP, learn: { ...CLASS.learn, passes: 12 } };

it('every view renders the same on the server, with every control labelled, every chart named and no broken number', () => {
  for (const shown of [...HEATMAP.views.map(v => <HeatmapExplorerView key={v} explorer={{ ...HEATMAP, views: [v] }}/>), <ServingExplorerView key="s" explorer={SERVING}/>]) {
    expect(renderToString(shown)).toBe(renderToString(shown)); const { container, unmount } = render(shown);
    for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), c.outerHTML).toBeTruthy();
    for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden')).toBeTruthy();
    for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/); unmount();
  }
});

describe('HeatmapExplorerView', () => {
  const nets = HEATMAP.nets.map(n => { const l = teaching(short, n.marking); l.go(12); return l.net; }), n2 = (v: number) => String(Math.round(v * 100) / 100 || 0);
  const trained = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: '開始訓練' })); }); await waitFor(() => expect(status()).toContain('3 個網路都練好了'), { timeout: 4000 }); };
  it('says that nothing has learned yet, and then shows what the engine gives', async () => {
    render(<HeatmapExplorerView explorer={short}/>); expect(status()).toContain('還沒訓練'); await trained(); expect(status()).not.toContain('還沒訓練');
    set('亮點放在哪裡', 2); set('用哪一種熱圖', 'signed');
    const at = clearOf(short, 'cross', 6).findIndex(q => !q.plus), p = clearOf(short, 'cross', 6)[at], { score } = look(nets[0], p.cells); expect(p.plus).toBe(false); expect(p.marked).toBe(true);
    set('看哪一張圖', at); expect(status()).toContain(`第 ${at + 1} 張圖，圖章是「×」，右上角有亮點。亮點都跟著「＋」的網路給 ${n2(score)} 分`); expect(status()).toContain(score > 0 ? '回答「＋」，答錯' : '回答「×」，答對');
    const table = rows('分數從哪裡來'); expect(table.map(r => r[0])).toEqual(['圖章那一塊', '亮點那一塊', '其他地方', '合計']); expect(table.map(r => r[2])).toEqual([n2(without(short, nets[0], p, 'stamp')), n2(without(short, nets[0], p, 'mark')), '—', '—']); expect(Math.abs(Number(table[3][1]) - (score - nets[0].offset))).toBeLessThan(0.006);
    set('看哪一個網路', 1); expect(rows('分數從哪裡來')[1][2]).toBe(n2(without(short, nets[1], p, 'mark')));
  });
  it('has a number for every cell, tells the two sides apart without colour, and adds nothing up where adding means nothing', () => {
    const { container } = render(<HeatmapExplorerView explorer={short}/>); set('用哪一種熱圖', 'signed');
    const cells = rows('熱圖的每一格').flatMap(r => r.slice(1).map(Number)), board = container.querySelectorAll(`svg[role="img"]`)[1]; expect(cells).toHaveLength(64); expect(cells.some(v => v < 0)).toBe(true); expect(board.getAttribute('aria-label')).toContain(HEAT_LABEL.signed); const most = Math.max(...cells.map(Math.abs)); expect(board.querySelectorAll('line').length).toBeGreaterThanOrEqual(cells.filter(v => v < -most / 50).length);
    set('用哪一種熱圖', 'cam'); expect(container.querySelectorAll('svg[role="img"]')[1].querySelectorAll('line')).toHaveLength(0); expect(rows('熱圖的每一格').flatMap(r => r.slice(1).map(Number)).every(v => v >= 0)).toBe(true);
    set('用哪一種熱圖', 'cover'); expect(rows('分數從哪裡來').map(r => r[0])).not.toContain('合計');
  });
  it('counts every network on every exam, and starts anew with another seed', async () => {
    render(<HeatmapExplorerView explorer={{ ...short, views: ['check'], heats: undefined, shown: undefined }}/>); await trained();
    expect(rows('每個網路在每份考卷對了幾張')).toEqual(HEATMAP.nets.map((l, i) => [l.label, ...HEATMAP.exams.map(e => `${rightOf(nets[i], examOf(short, e.marking))}／200`)]));
    set('起始權重的亂數種子', 2); expect(status()).toContain('還沒訓練'); expect(rows('每個網路在每份考卷對了幾張')[0][0]).toContain('還沒訓練');
    fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect((screen.getByLabelText('起始權重的亂數種子') as HTMLInputElement).value).toBe('1');
  });
});

describe('ServingExplorerView', () => {
  it('shows the engine\'s numbers for what is chosen, and says that they are set, not measured', () => {
    const { container } = render(<ServingExplorerView explorer={SERVING}/>), of = (most: number, every = 12, wait = 0, fixed = 8) => outcome(arrivals(every, 400, 1), every, { fixed, each: 1, most, wait }), n1 = (v: number) => String(Number(v.toFixed(1)));
    expect(container.textContent).toContain('不是在真的機器上量到的'); expect(container.textContent).toContain('指數分布');
    expect(status()).toContain(`一半在 ${n1(of(1).measures.p50)} ms`); expect(status()).not.toContain('來不及');
    expect(rows('各種批次大小的比較').map(r => [r[0], r[2], r[3], r[5]])).toEqual([1, 4, 16].map(m => [`${m} 張${m === 1 ? ' ●' : ''}`, n1(of(m).measures.p50), n1(of(m).measures.p95), '來得及']));
    set('一批最多幾張', 16); set('第一張最多等多久', 20); set('算一批要多久', 1); expect(status()).toContain(`（p50），95% 在 ${n1(of(16, 12, 20, 30).measures.p95)} ms`);
  });
  it('calls each what the lesson calls it: 張 unless it says otherwise, and then nowhere 張', () => {
    const x = { ...SERVING, title: '分批', description: '一台機器，一個一個來。' }, plain = render(<ServingExplorerView explorer={x}/>).container; expect(plain.textContent).toContain('每張圖各自獨立到來'); expect(plain.textContent).toContain('平均多久來一張'); const asPieces = plain.innerHTML.replace('每張圖', '每張').replaceAll('張', '段'); cleanup();
    const { container } = render(<ServingExplorerView explorer={{ ...x, unit: '段' }}/>), ids = (html: string) => html.replace(/_r_\w+_/g, 'id'); expect(ids(container.innerHTML)).toBe(ids(asPieces)); expect(container.innerHTML).not.toContain('張');
    set('平均多久來一段', 6); expect(status()).toContain('只屬於這 400 段'); expect(container.innerHTML).not.toContain('張');
  });
  it('says so when the line only grows, and whose numbers those are', () => {
    render(<ServingExplorerView explorer={SERVING}/>); set('平均多久來一張', 6);
    expect(status()).toContain('來不及，排隊會一直變長。'); expect(status()).toContain('只屬於這 400 張'); expect(rows('各種批次大小的比較').map(r => r[5])).toEqual(['來不及', '來得及', '來得及']);
    set('一批最多幾張', 16); expect(status()).not.toContain('來不及');
  });
  it('draws twelve in a row from where the reader says, with their times in a table', () => {
    render(<ServingExplorerView explorer={SERVING}/>); set('從第幾張看起', 388); const list = rows('時間軸上每一張的時間');
    expect(list.map(r => r[0])).toEqual(Array.from({ length: 12 }, (_, i) => `第 ${389 + i} 張`)); for (const r of list) { expect(Number(r[2])).toBeGreaterThanOrEqual(Number(r[1])); expect(Math.abs(Number(r[3]) - Number(r[1]) - Number(r[4]))).toBeLessThan(0.16); }
    expect(screen.getByRole('img', { name: /第 389 到第 400 張的時間軸/ })).toBeTruthy();
  });
});
