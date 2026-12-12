// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PcaExplorerView } from '@/components/curriculum/pca-explorer';
import type { MlDataset } from '@/lib/ml/data';
import { PCA_VIEWS, type PcaExplorer, type PcaView } from '@/lib/ml/lesson';
import { componentsFor, kept, pca, varianceAlong } from '@/lib/ml/pca';
import { parcels } from './support/ml-fixture';

/* ENG-ML7c: the PCA explorer. What each view shows is what src/lib/ml/pca.ts finds; controls are labelled, charts named. */
afterEach(cleanup);
const plain = parcels(), d: MlDataset = { ...plain, columns: [...plain.columns, { id: 'kind', label: '種類', type: 'category', values: ['箱', '袋'] }], rows: plain.rows!.map((r, i) => [...r, i % 2 ? '袋' : '箱']) };
const features = ['length', 'width', 'weight', 'fee', 'days'], spec = { features, scale: 'standard' as const }, r = pca(d, spec);
const explorer: PcaExplorer = { type: 'pca', id: 'x-box', title: '包裹', description: '試試看。', dataset: 'parcels', views: [...PCA_VIEWS], pca: spec, pair: ['length', 'width'], color: 'kind' };
const view = (views: PcaView[] = explorer.views, patch: Partial<PcaExplorer> = {}) => <PcaExplorerView explorer={{ ...explorer, views, ...patch }} dataset={d}/>;
const body = (name: string) => [...screen.getByRole('region', { name }).querySelectorAll('tbody tr')].map(t => [...t.querySelectorAll('th, td')].map(c => c.textContent!));
const status = () => screen.getAllByRole('status').map(s => s.textContent).join(' ');
const choose = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

describe('PcaExplorerView', () => {
  it('renders every view the same on the server, every control labelled, every chart named', () => {
    for (const v of PCA_VIEWS) {
      const shown = view([v]);
      expect(renderToString(shown), v).toBe(renderToString(shown));
      const { container, unmount } = render(shown);
      for (const c of container.querySelectorAll('input, select')) expect(c.closest('label') ?? container.querySelector(`label[for="${c.id}"]`), `${v} ${c.outerHTML}`).toBeTruthy();
      for (const svg of container.querySelectorAll('svg')) expect(svg.getAttribute('aria-label') ?? svg.getAttribute('aria-hidden') ?? svg.parentElement!.closest('svg'), v).toBeTruthy();
      for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope'), v).toBeTruthy();
      expect(container.innerHTML, v).not.toMatch(/NaN|Infinity|undefined|-0\.000/);
      expect(container.querySelector('[data-ml-explorer="pca"]')!.textContent).toContain('示意資料');
      unmount();
    }
  });
  it('the line turned by hand: the variance along it, and PC1 on request', () => {
    render(view(['direction']));
    const two = pca(d, { features: ['length', 'width'], scale: 'standard' });
    for (const a of [0, 45, 135]) {
      fireEvent.change(screen.getByLabelText('線的角度'), { target: { value: String(a) } });
      expect(status()).toContain(`占兩欄總變異的 ${percent(varianceAlong(two, a) / two.total)}`);
    }
    expect(screen.queryByText(/虛線是 PC1/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '畫出 PC1' }));
    expect(screen.getByText(/虛線是 PC1/).textContent).toContain(percent(two.ratios[0]));
  });
  it('the shares and the fewest components, for each scale', () => {
    render(view(['scree']));
    for (const scale of ['standard', 'none'] as const) {
      choose('縮放', scale);
      const now = pca(d, { features, scale });
      for (const share of [0.5, 0.8, 0.95]) { choose('至少保留多少變異', String(share)); expect(status()).toContain(`最少要 ${componentsFor(now, share)} 個主成分（保留 ${percent(kept(now, componentsFor(now, share)))}）`); }
      expect(body('解釋變異比例').map(x => x.slice(2))).toEqual(now.ratios.map((v, c) => [percent(v), percent(kept(now, c + 1))]));
    }
  });
  it('the projection names what it leaves out, and asks for two components', () => {
    render(view(['projection']));
    expect(status()).toContain(`這張圖留下 ${percent(r.ratios[0] + r.ratios[1])} 的變異`);
    expect(screen.getByRole('list', { name: '種類的圖例' }).textContent).toBe('箱袋');
    choose('橫軸', '1');
    expect(status()).toContain('請選兩個不同的主成分');
  });
  it('the loadings, the rebuilt row, and the scale kept from view to view until it is restored', () => {
    render(view(['loadings', 'rebuild', 'table']));
    expect(body('全部的負荷量').map(x => x.slice(1).map(Number))).toEqual(r.axes.map(a => a.map(v => Number(v.toFixed(3)))));
    choose('縮放', 'none');
    fireEvent.click(screen.getByRole('button', { name: '重建' }));
    expect((screen.getByLabelText('縮放') as HTMLSelectElement).value).toBe('none');
    choose('用前幾個主成分', '5'); choose('看哪一列', '9');
    expect(status()).toContain('重建誤差（平均的距離平方）0。');
    for (const x of body('重建的一列')) { expect(x[2]).toBe(x[1]); expect(x[3]).toBe('0'); }
    fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
    expect((screen.getByLabelText('縮放') as HTMLSelectElement).value).toBe('standard');
  });
});
