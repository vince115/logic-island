// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DataExplorerView } from '@/components/curriculum/data-explorer';
import { MlExerciseBox } from '@/components/curriculum/ml-exercise';
import { MlExerciseView } from '@/components/curriculum/ml-lesson';
import { datasetOf, type DataExplorer, type DataView } from '@/lib/ml/lesson';
import { mlContent } from './support/ml-fixture';

/*
 * ENG-ML1a: the data explorer and its exercises. Every control is labelled; every chart has a name and its numbers in a
 * table; the preparation view recomputes the split, the fitted values and the scores from its settings.
 */
afterEach(cleanup);
const content = mlContent();
const explorer = (views?: DataView[], which = 0) => {
  const x = content.explorers[which] as DataExplorer;
  return <DataExplorerView explorer={views ? { ...x, views } : x} dataset={datasetOf(content, x.dataset)}/>;
};
const cells = (row: HTMLElement) => [...row.querySelectorAll('th, td')].map(c => c.textContent);
const body = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map(cells);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('DataExplorerView', () => {
  it('starts with the first view, says the data is illustrative, and switches views', () => {
    const { container } = render(explorer());
    expect(container.textContent).toContain('示意資料');
    expect(container.textContent).toContain('共 40 列、5 欄');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['資料表', '摘要統計', '分布', '分組比較', '兩欄關係', '前處理與評分']);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false', 'false', 'false']);
    fireEvent.click(views[1]);
    expect(views[1].getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('table', { name: '數值欄' })).toBeTruthy();
  });
  it('renders the same on the server', () => { expect(renderToString(explorer(['relation']))).toBe(renderToString(explorer(['relation']))); });
  it('lists ten rows and then all of them, with missing values marked', () => {
    render(explorer(['table']));
    expect(screen.queryByRole('group', { name: '檢視方式' })).toBeNull();
    const table = screen.getByRole('table');
    expect(body(table)).toHaveLength(10);
    expect(body(table)[4]).toEqual(['5', '晴', '28.3', '（缺）', '2951', '忙']);
    fireEvent.click(screen.getByRole('button', { name: '顯示全部 40 列' }));
    expect(body(screen.getByRole('table'))).toHaveLength(40);
  });
  it('summarizes number and category columns', () => {
    render(explorer(undefined, 1));
    expect(body(screen.getByRole('table', { name: '數值欄' }))[0]).toEqual(['價格（元）', '7', '1', '81.43', '50', '90.62', '20', '35', '65', '300']);
    expect(body(screen.getByRole('table', { name: '類別欄' }))[0]).toEqual(['種類', '8', '0', '茶', '茶 3、咖啡 3、果汁 2']);
  });
  it('draws a histogram and a box plot with the numbers beside them', () => {
    const { container } = render(explorer(['distribution']));
    expect(screen.getByRole('img', { name: /營業額的直方圖：6 組，最多的一組有 39 筆/ })).toBeTruthy();
    expect(container.textContent).toContain('第 12 列（99999）');
    fireEvent.change(screen.getByLabelText('直方圖分成幾組'), { target: { value: '4' } });
    expect(body(container.querySelector('details table')!).map(r => r[2])).toEqual(['39', '0', '0', '1']);
    choose('欄位', 'temp');
    expect(screen.getByRole('img', { name: /氣溫的箱型圖/ })).toBeTruthy();
  });
  it('compares groups', () => {
    render(explorer(['groups']));
    choose('比較哪一欄', 'visitors');
    const rows = body(screen.getByRole('table'));
    expect(rows.map(r => r[0])).toEqual(['晴', '雨']);
    expect(Number(rows[0][2])).toBeGreaterThan(Number(rows[1][2]));
  });
  it('plots two columns, tells series by shape with a legend, and gives r and the points as text', () => {
    const { container } = render(explorer(['relation']));
    expect(screen.getByRole('img', { name: /來客數與營業額的散佈圖，39 個點/ })).toBeTruthy();
    expect(within(screen.getByRole('list', { name: '忙不忙的圖例' })).getAllByRole('listitem').map(l => l.textContent)).toEqual(['不忙', '忙']);
    expect(container.querySelectorAll('svg[role="img"] g[data-series="0"] circle').length + container.querySelectorAll('svg[role="img"] g[data-series="1"] rect').length).toBe(39);
    expect(body(container.querySelector('details table')!)[0]).toEqual(['1', '62', '3112', '忙']);
    expect(container.querySelector('[aria-live="polite"]')!.textContent).toMatch(/相關係數 r = /);
    // The two axes never show the same column.
    expect([...(screen.getByLabelText('縱軸') as HTMLSelectElement).options].map(o => o.value)).toEqual(['temp', 'sales']);
    choose('依類別區分', '');
    expect(screen.queryByRole('list', { name: '忙不忙的圖例' })).toBeNull();
  });
  it('recomputes the preparation from its settings, warns about a leak, and restores', () => {
    const { container } = render(explorer(['prep']));
    const live = () => container.querySelector('[aria-live="polite"]')!.textContent;
    expect(live()).toBe('訓練集 27 列、測試集 12 列；刪掉 1 列。正確率（越高越好）：訓練集 88.89%（24／27）、測試集 100%（12／12）。');
    choose('模型', 'baseline');
    expect(live()).toContain('測試集 66.67%（8／12）');
    expect(screen.queryByLabelText('鄰居數 k')).toBeNull();
    choose('補值與縮放看哪些列', 'all');
    expect(live()).toContain('補值與縮放看過了測試集');
    choose('驗證集的比例', '0.2');
    expect(live()).toContain('驗證集 8 列');
    fireEvent.click(screen.getByLabelText('先刪除重複的列'));
    expect(live()).not.toContain('刪掉');
    fireEvent.change(screen.getByLabelText('切分的亂數種子'), { target: { value: 'x' } });
    expect(screen.getByLabelText('切分的亂數種子').getAttribute('aria-invalid')).toBe('true');
    expect(container.textContent).toContain('目前仍使用 7');
    fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
    expect(live()).toContain('測試集 100%（12／12）');
    fireEvent.change(screen.getByLabelText('鄰居數 k'), { target: { value: '99' } });
    expect(screen.getByRole('status').textContent).toMatch(/資料不夠/);
  });
});

describe('MlExerciseBox', () => {
  const ex = (id: string) => content.exercises.find(e => e.id === id)!;
  it('checks a number, then clears', () => {
    const { container } = render(<MlExerciseBox exercise={ex('x-median')}/>);
    fireEvent.change(screen.getByLabelText('價格的中位數'), { target: { value: '81.4' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));
    expect(container.querySelector('[aria-live="polite"]')!.textContent).toContain('還沒通過');
    fireEvent.change(screen.getByLabelText('價格的中位數'), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));
    expect(container.querySelector('[aria-live="polite"]')!.textContent).toBe('正確。');
    fireEvent.click(screen.getByRole('button', { name: '清除' }));
    expect((screen.getByLabelText('價格的中位數') as HTMLInputElement).value).toBe('');
  });
  it('classifies by labelled menus and gives the reason for a wrong one', () => {
    render(<MlExerciseBox exercise={ex('x-task')}/>);
    for (const [label, value] of [['預測明天的營業額', '0'], ['預測明天忙不忙', '1'], ['把客人分成幾種習慣相近的人', '1']]) choose(label, value);
    fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));
    expect(screen.getByText('「把客人分成幾種習慣相近的人」不是「分類」：沒有標準答案，要從資料找出群組。')).toBeTruthy();
  });
  it('offers the options of a choice and the blanks of a table, all labelled', () => {
    render(<><MlExerciseBox exercise={ex('x-best')}/><MlExerciseBox exercise={ex('x-problems')}/></>);
    expect(screen.getAllByRole('radio').map(r => (r as HTMLInputElement).closest('label')!.textContent)).toEqual(['茶', '咖啡', '果汁']);
    expect(screen.getAllByRole('textbox')).toHaveLength(4);
    expect(screen.getByLabelText('重複的列')).toBeTruthy();
  });
  it('shows hints, mistakes and the reference around the form', () => {
    const { container } = render(<MlExerciseView exercise={ex('x-task')}/>);
    expect([...container.querySelectorAll('summary')].map(s => s.textContent)).toEqual(['提示（1）', '常見錯誤（1）', '參考解答']);
    expect(container.textContent).toContain('預測明天的營業額：迴歸。答案是一個數值。');
  });
});
