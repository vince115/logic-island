// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { BayesExplorerView } from '@/components/curriculum/bayes-explorer';
import { ClassificationExplorerView } from '@/components/curriculum/classification-explorer';
import { fitClassifier, neighborsOf, scoreClassifier } from '@/lib/ml/classification';
import { BAYES_VIEWS, CLASSIFICATION_VIEWS, datasetOf, type BayesExplorer, type BayesView, type ClassificationExplorer, type ClassificationView } from '@/lib/ml/lesson';
import { classificationContent, leaf, leaves, members, renewal } from './support/ml-fixture';

/*
 * ENG-ML3a: the classification and naive Bayes explorers. Every control is labelled; every chart has a name and its
 * numbers in a table; the views recompute from their settings, share them, and say so when nothing can be trained.
 */
afterEach(cleanup);
const content = classificationContent();
const [LEAF, RENEW, SPAM] = [0, 1, 2];
const explorer = (which: number, views?: ClassificationView[], patch: Partial<ClassificationExplorer> = {}) => {
  const x = content.explorers[which] as ClassificationExplorer;
  return <ClassificationExplorerView explorer={{ ...x, views: views ?? x.views, ...patch }} dataset={datasetOf(content, x.dataset)}/>;
};
const spam = (views?: BayesView[]) => { const x = content.explorers[SPAM] as BayesExplorer; return <BayesExplorerView explorer={{ ...x, views: views ?? x.views }} dataset={datasetOf(content, x.dataset)}/>; };
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const live = (container: HTMLElement) => container.querySelector('[aria-live]')!.textContent!;
const table = (name: string) => body(screen.getByRole('table', { name }));

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(120_000);
}

describe('ClassificationExplorerView', () => {
  it('starts with the first view, says the data is illustrative, and switches views', () => {
    const { container } = render(explorer(LEAF));
    expect(container.querySelector('[data-ml-explorer="classification"]')!.textContent).toContain('示意資料');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['分類一個點', '決策邊界', 'k 與準確率', '維度詛咒', '資料表']);
    fireEvent.click(views[4]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'false', 'true']);
    expect(body(screen.getByRole('table'))).toHaveLength(10);
  });
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    const of: Record<ClassificationView, number> = { table: LEAF, point: LEAF, boundary: LEAF, neighbors: LEAF, dimensions: LEAF, sigmoid: RENEW, threshold: RENEW, loss: RENEW };
    for (const v of CLASSIFICATION_VIEWS) {
      expect(renderToString(explorer(of[v], [v])), v).toBe(renderToString(explorer(of[v], [v])));
      const { container, unmount } = render(explorer(of[v], [v]));
      sound(container, v);
      unmount();
    }
  });
  it('a point: its nearest rows vote, and follow the point, k, the distance and the scale', () => {
    const { container } = render(explorer(LEAF, ['point']));
    expect(live(container)).toContain('長度 7.0、寬度 50）被分為圓葉');
    expect(live(container)).toContain('圓葉 3 票、長葉 1 票、羽葉 1 票');
    const asked = neighborsOf(fitClassifier(leaves(), leaf()), [7, 50]);
    expect(table('最近的鄰居').map(r => r[1])).toEqual(asked.map(n => String(n.row + 1)));
    expect(container.querySelectorAll('line[class*="link"]')).toHaveLength(5);
    fireEvent.click(screen.getByLabelText('先把特徵標準化'));
    expect(table('最近的鄰居').map(r => r[1])).not.toEqual(asked.map(n => String(n.row + 1)));
    set('鄰居的數量 k', '1');
    expect(container.querySelectorAll('line[class*="link"]')).toHaveLength(1);
    set('要分類的寬度', '75');
    expect(live(container)).toContain('寬度 75）被分為羽葉');
    set('距離', 'manhattan');
    expect(table('最近的鄰居')).toHaveLength(1);
    press('恢復預設設定');
    expect(live(container)).toContain('長度 7.0、寬度 50）被分為圓葉');
  });
  it('a point with three classes of logistic regression: scores and softmax', () => {
    render(explorer(LEAF, ['point'], { classification: leaf({ model: { kind: 'logistic', c: 1 } }) }));
    const rows = table('分數經過 softmax 變成機率');
    expect(rows.map(r => r[0])).toEqual(['圓葉', '長葉', '羽葉']);
    expect(rows.reduce((s, r) => s + parseFloat(r[2]), 0)).toBeCloseTo(100, 1);
  });
  it('the boundary: one path per class, test rows hollow, and the scores of the settings', () => {
    const { container } = render(explorer(LEAF, ['boundary']));
    expect(container.querySelectorAll('path[class*="region"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-hollow]')).toHaveLength(36);
    const s = scoreClassifier(leaves(), fitClassifier(leaves(), leaf()), 'test');
    expect(table('分類器的分數')[1].slice(0, 2)).toEqual(['測試集', `${s.correct}／${s.n}`]);
    const before = container.querySelector('path[class*="region"]')!.getAttribute('d');
    set('鄰居的數量 k', '25');
    expect(container.querySelector('path[class*="region"]')!.getAttribute('d')).not.toBe(before);
    set('測試集的比例', '0.1');
    expect(container.querySelectorAll('[data-hollow]')).toHaveLength(12);
  });
  it('the boundary of logistic regression says its line', () => {
    const { container } = render(explorer(RENEW, ['boundary'], { classification: renewal() }));
    expect(container.textContent).toMatch(/「續約」的分數 z ＝ 2\.036 × 來店次數（標準化） ＋ 1\.321 × 消費（標準化） ＋ 0\.111/);
    expect(table('分類器的分數')[1][3]).toBe('0.2553');
    set('C（愈大，正則化愈弱）', '0.01');
    expect(Number(table('分類器的分數')[1][3])).toBeGreaterThan(0.2553);
    expect(scoreClassifier(members(), fitClassifier(members(), renewal()), 'test').correct).toBe(21);
  });
  it('accuracy by k, and the k chosen carries over to the boundary', () => {
    const { container } = render(explorer(LEAF, ['neighbors', 'boundary']));
    expect(body(container.querySelector('details table')!)).toHaveLength(25);
    expect(body(container.querySelector('details table')!)[0].slice(0, 2)).toEqual(['1', '100%']);
    set('鄰居的數量 k', '13');
    expect(live(container)).toContain('k = 13 的準確率');
    press('決策邊界');
    expect((screen.getByLabelText('鄰居的數量 k') as HTMLInputElement).value).toBe('13');
  });
  it('noise columns: the accuracy falls', () => {
    const { container } = render(explorer(LEAF, ['dimensions']));
    const list = body(container.querySelector('details table')!).map(r => r.map(parseFloat));
    expect(list).toHaveLength(7);
    expect(list[6][1]).toBeLessThan(list[0][1]);
    expect(list[6][2]).toBeGreaterThan(list[0][2]);
  });
  it('a curve by hand: the loss follows the sliders, and none beats the best', () => {
    const { container } = render(explorer(RENEW, ['sigmoid']));
    const loss = () => [...live(container).matchAll(/平均交叉熵 = ([\d.]+)/g)].map(m => Number(m[1]));
    expect(loss()).toEqual([0.6931]);
    set('權重', '0.4');
    set('偏差', '-4');
    expect(live(container)).toContain('z ＝ 0.4 × 來店次數 − 4');
    expect(live(container)).toContain('來店次數 ＝ 10。');
    fireEvent.click(screen.getByLabelText('顯示交叉熵最小的曲線'));
    expect(loss()[1]).toBeLessThan(loss()[0]);
    const list = body(container.querySelector('details table')!);
    expect(list).toHaveLength(80);
    expect(list.reduce((s, r) => s + Number(r[6]), 0) / 80).toBeCloseTo(loss()[0], 3);
  });
  it('a threshold: a higher one misses more and raises fewer false alarms', () => {
    const { container } = render(explorer(RENEW, ['threshold'], { classification: renewal() }));
    expect(live(container)).toContain('誤報 3 列、漏掉 0 列');
    set('決策門檻', '95');
    const counts = /誤報 (\d+) 列、漏掉 (\d+) 列/.exec(live(container))!;
    expect(Number(counts[1])).toBeLessThan(3);
    expect(Number(counts[2])).toBeGreaterThan(0);
    set('看哪一份資料', 'train');
    expect(live(container)).toContain('56 列裡');
    expect(body(container.querySelector('details table')!)).toHaveLength(9);
  });
  it('the loss of being wrong with confidence grows without a limit', () => {
    const { container } = render(explorer(RENEW, ['loss']));
    expect(live(container)).toContain('p = 80%：交叉熵 0.2231，誤差平方 0.04');
    set(/模型給「真正那一類」的機率/, '1');
    expect(live(container)).toContain('交叉熵 4.6052，誤差平方 0.9801');
  });
  it('says when nothing can be trained', () => {
    render(explorer(LEAF, ['boundary'], { classification: leaf({ split: { test: 0.96, seed: 5 }, model: { kind: 'knn', k: 4, metric: 'euclidean' } }) }));
    set('鄰居的數量 k', '25');
    expect(screen.getByText(/這組設定訓練不出分類器/).getAttribute('role')).toBe('status');
  });
});

describe('BayesExplorerView', () => {
  it('renders every view the same on the server, with every control labelled', () => {
    for (const v of BAYES_VIEWS) {
      expect(renderToString(spam([v])), v).toBe(renderToString(spam([v])));
      const { container, unmount } = render(spam([v]));
      sound(container, v);
      unmount();
    }
  });
  it('every word\'s probability follows the smoothing, and can be sorted by the class it leans to', () => {
    render(spam(['words']));
    expect(table('訓練集裡的每一類')).toEqual([['正常', '3', '33.33%', '10'], ['垃圾', '6', '66.67%', '21']]);
    const row = () => body(screen.getAllByRole('table')[1]).find(r => r[0] === '免費')!;
    expect(row()).toEqual(['免費', '0', '5', '0.0357', '0.1538']);
    set('平滑：每個詞多算幾次', '0');
    expect(row()).toEqual(['免費', '0', '5', '0', '0.2381']);
    set('平滑：每個詞多算幾次', '1');
    set('排列方式', '垃圾');
    expect(body(screen.getAllByRole('table')[1])[0][0]).toBe('免費');
    set('排列方式', '正常');
    expect(body(screen.getAllByRole('table')[1])[0][0]).toBe('明天');
    press('顯示全部 18 個詞');
    expect(body(screen.getAllByRole('table')[1])).toHaveLength(18);
  });
  it('one message, step by step; an unknown word is left out and a zero is explained', () => {
    const { container } = render(spam(['message']));
    expect(live(container)).toMatch(/分類器說是垃圾/);
    set('訊息的例子', '免費 明天 外星人');
    const rows = table('先驗機率，乘上每一個詞的機率');
    expect(rows.map(r => r[0])).toEqual(['先驗機率', '免費', '明天', '全部相乘', '相乘後取 ln（就是 ln 的總和）', '後驗機率']);
    expect(rows[5].slice(1)).toEqual(['32.66%', '67.34%']);
    expect(live(container)).toContain('訓練時沒看過的詞不列入計算：外星人');
    set('平滑：每個詞多算幾次', '0');
    expect(live(container)).toContain('每一類的乘積都是 0');
    set('平滑：每個詞多算幾次', '1');
    set('訊息（詞和詞之間用空格隔開）', '免費 免費');
    expect(table('先驗機率，乘上每一個詞的機率')[1][0]).toBe('免費（2 次）');
    expect((screen.getByLabelText('訊息的例子') as HTMLSelectElement).selectedOptions[0].textContent).toBe('（自己輸入的訊息）');
    set('訊息（詞和詞之間用空格隔開）', '');
    expect(live(container)).toContain('只剩先驗機率');
  });
  it('the test set, message by message', () => {
    const { container } = render(spam(['score']));
    expect(table('分類器的分數')).toEqual([['訓練集', '9／9', '100%'], ['測試集', '3／3', '100%']]);
    expect(container.textContent).toContain('測試集的 3 則訊息');
    expect(container.querySelectorAll('td')).not.toHaveLength(0);
  });
});
