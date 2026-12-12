// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ClusterExplorerView } from '@/components/curriculum/cluster-explorer';
import { shownNumber } from '@/lib/ml/chart';
import { rowsOf } from '@/lib/ml/data';
import { elbow, finalOf, kMeans, meanOf, silhouettes, toUnits } from '@/lib/ml/cluster';
import { CLUSTER_VIEWS, type ClusterExplorer, type ClusterView } from '@/lib/ml/lesson';
import { shoppers, shopping } from './support/ml-fixture';

/*
 * ENG-ML7a: the cluster explorer. Every control is labelled; every chart has a name and its numbers in a table; the steps
 * go round by round; the settings recompute the run.
 */
afterEach(cleanup);
const d = shoppers(), spec = shopping();
const explorer: ClusterExplorer = { type: 'cluster', id: 'x-shoppers', title: '分群', description: '試試看。', dataset: 'shoppers', views: [...CLUSTER_VIEWS], clustering: spec, scaleToggle: true };
const view = (views: ClusterView[] = explorer.views, patch: Partial<ClusterExplorer> = {}) => <ClusterExplorerView explorer={{ ...explorer, views, ...patch }} dataset={d}/>;
const body = (table: Element) => [...table.querySelectorAll('tbody tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent!));
const table = (name: string) => screen.getByRole('region', { name }).querySelector('table')!;
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;

function sound(container: HTMLElement, what: string) {
  for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${what} ${c.outerHTML}`).toBeTruthy();
  for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), what).toBeTruthy();
  for (const t of container.querySelectorAll('table')) for (const th of t.querySelectorAll('th')) expect(th.getAttribute('scope'), what).toBeTruthy();
  expect(container.innerHTML, what).not.toMatch(/NaN|Infinity|undefined/);
  expect(container.innerHTML.length, what).toBeLessThan(200_000);
}

describe('ClusterExplorerView', () => {
  it('starts with the first view, says the data is illustrative, and switches views', () => {
    const { container } = render(view());
    expect(container.querySelector('[data-ml-explorer="cluster"]')!.textContent).toContain('示意資料');
    const views = within(screen.getByRole('group', { name: '檢視方式' })).getAllByRole('button');
    expect(views.map(b => b.textContent)).toEqual(['一步一步', '手肘圖', '輪廓係數', '資料表']);
    fireEvent.click(views[2]);
    expect(views.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
  });
  it('renders every view the same on the server, with every control labelled and every chart named', () => {
    for (const v of CLUSTER_VIEWS) {
      const shown = view([v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      sound(container, v);
      unmount();
    }
  });
  it('the steps: the start, then each round\'s assignment and update, to the end', () => {
    const c = kMeans(d, spec), rounds = c.run.rounds;
    render(view(['steps']));
    expect(status()).toContain('起點：3 個中心放在課程指定的列上');
    expect(body(table('每一群的點數與中心')).map(r => r[1])).toEqual(['—', '—', '—']);
    expect(button('上一步').disabled).toBe(true);
    fireEvent.click(button('下一步'));
    expect(status()).toContain(`第 1 輪・指派`);
    expect(status()).toContain(shownNumber(rounds[0].assigned, 2));
    expect(body(table('每一群的點數與中心')).map(r => r[1])).toEqual([0, 1, 2].map(k => String(rounds[0].assign.filter(a => a === k).length)));
    fireEvent.click(button('下一步'));
    expect(status()).toContain(`第 1 輪・更新`);
    expect(body(table('每一群的點數與中心'))[0][2]).toBe(shownNumber(toUnits(c.space, rounds[0].centers[0])[0], 1));
    fireEvent.click(button('跑到停'));
    expect(status()).toContain(`k-means 停止（${rounds.length} 輪）`);
    expect(button('下一步').disabled).toBe(true);
    expect(body(table('每一群的點數與中心'))[2][3]).toBe(shownNumber(toUnits(c.space, finalOf(c.run).centers[2])[1], 0));
    fireEvent.click(button('從頭開始'));
    expect(status()).toContain('起點');
  });
  it('the steps: a new k, start or scale runs again from the start', () => {
    render(view(['steps']));
    fireEvent.click(button('跑到停'));
    fireEvent.change(screen.getByLabelText('起點'), { target: { value: '3' } });
    expect(status()).toContain('由 k-means++（種子 3）挑出');
    fireEvent.change(screen.getByLabelText('群數 k'), { target: { value: '2' } });
    fireEvent.click(button('跑到停'));
    const two = kMeans(d, shopping({ k: 2, init: { plus: 3 } }));
    expect(status()).toContain(`（${two.run.rounds.length} 輪）`);
    expect(body(table('每一群的點數與中心'))).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('縮放'), { target: { value: 'none' } });
    expect(status()).toContain('起點');
    expect(screen.getByText(/沒有縮放：花費（元）最大和最小差 .+，來店（次）只差 /)).toBeTruthy();
  });
  it('warns about scaling only when one column\'s range is several times another\'s', () => {
    const even = { ...d, recipe: undefined, rows: rowsOf(d).map(r => [r[0], r[1], (r[1] as number) * 1.5]) };
    render(<ClusterExplorerView explorer={{ ...explorer, views: ['steps'], clustering: shopping({ scale: 'none' }) }} dataset={even}/>);
    expect(screen.queryByText(/沒有縮放/)).toBeNull();
  });
  it('the elbow: every k\'s inertia, the drop and the silhouette, with the k chosen marked', () => {
    const list = elbow(d, spec);
    render(view(['elbow']));
    const rows = body(table('每個 k 的慣性與輪廓係數'));
    expect(rows.map(r => r[1])).toEqual(list.map(e => shownNumber(e.inertia, 2)));
    expect(rows[2]).toEqual(['3（標出）', shownNumber(list[2].inertia, 2), shownNumber(list[1].inertia - list[2].inertia, 2), shownNumber(list[2].silhouette!, 3)]);
    expect(rows[0][3]).toBe('—');
    fireEvent.change(screen.getByLabelText('標出的 k'), { target: { value: '5' } });
    expect(body(table('每個 k 的慣性與輪廓係數'))[4][0]).toBe('5（標出）');
    expect(screen.getByText(/種子 1，重來 10 次取慣性最小的/)).toBeTruthy();
  });
  it('the silhouettes: each cluster\'s mean, its least and its negative points, and every point\'s bar', () => {
    const c = kMeans(d, spec), assign = finalOf(c.run).assign, s = silhouettes(c.space.points, assign, 3);
    const { container } = render(view(['silhouette']));
    const rows = body(table('每一群的輪廓係數'));
    expect(rows[0].slice(0, 3)).toEqual(['群 1', String(assign.filter(a => a === 0).length), shownNumber(meanOf(s.filter((_, i) => assign[i] === 0)), 3)]);
    expect(rows[3].slice(0, 3)).toEqual(['全部', String(rowsOf(d).length), shownNumber(meanOf(s), 3)]);
    expect(container.querySelectorAll('rect[data-series]')).toHaveLength(90);
    fireEvent.change(screen.getByLabelText('群數 k'), { target: { value: '6' } });
    expect(body(table('每一群的輪廓係數'))).toHaveLength(7);
    expect(container.querySelectorAll('[data-series="5"]').length).toBeGreaterThan(0);
  });
  it('the table: each row\'s cluster and its distance to the center, as new columns', () => {
    const { container } = render(view(['table']));
    expect([...container.querySelectorAll('th[data-fresh]')].map(th => th.textContent)).toEqual(['群新', '到中心的距離（標準化後）新']);
    const last = finalOf(kMeans(d, spec).run);
    expect(container.querySelector('tbody tr')!.textContent).toContain(`群 ${last.assign[0] + 1}`);
  });
});
