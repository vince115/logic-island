// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { exampleContext } from '@/lib/model/validate';
import { bpmnExercise, context, dfdExamples, dfdExercise, FIXED, level1, order, unpaired } from './support/model-flow-fixture';

/*
 * MD2: the same structured editor on BPMN and DFD (model-editor.tsx) and their drawings (model-flow-view.tsx). Where a new
 * element goes is chosen when adding it (「新增元素的位置」: a lane, or outside every pool and lane), a lane says which pool
 * it is in, conditions and data are chosen from the exercise's labels, and the preview reads the exercise's fixed
 * diagrams (a DFD's level and numbers). The reference of each exercise, built with the controls alone, passes.
 */
afterEach(cleanup);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
const options = (name: string) => [...select(name).options].map(o => o.textContent);
function pick(name: string, text: string) {
  const s = select(name), option = [...s.options].find(o => o.textContent === text);
  if (!option) throw new Error(`${name} has no option ${text}: ${[...s.options].map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const button = (name: string) => screen.getByRole('button', { name });
const status = () => screen.getByRole('status').textContent;
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
const editor = (e: ModelExercise) => render(<ModelEditor exercise={e}/>);
function addElement(kind: string, term: string, where?: string) {
  pick('新增元素的種類', kind); pick('新增元素：詞庫中的詞', term);
  if (where) pick('新增元素的位置', where);
  fireEvent.click(button('新增元素'));
}
function addEdge(kind: string, from: string, to: string, label?: [string, string]) {
  pick('新增關係的種類', kind); pick('新增關係：從', from); pick('新增關係：到', to);
  if (label) pick(`新增關係：${label[0]}`, label[1]);
  fireEvent.click(button('新增關係'));
}
const SEQ = '順序流（同一個池裡的下一步）', FLOW = '資料流（處理、資料儲存與外部實體之間）';
const SALES = '在泳道「業務」內', STORE = '在泳道「倉庫」內';

/** The order flow's elements, added with the controls into the lanes the reference puts them in. */
function addOrderElements() {
  addElement('工作', '確認庫存', SALES); addElement('互斥閘道', '庫存足夠？', SALES); addElement('工作', '通知缺貨', SALES);
  addElement('工作', '揀貨', STORE); addElement('平行閘道', '同時準備', STORE); addElement('工作', '包裝', STORE);
  addElement('工作', '開立發票', SALES); addElement('平行閘道', '準備完成', STORE); addElement('工作', '寄出商品', STORE);
  addElement('互斥閘道', '處理完畢', SALES); addElement('結束事件', '訂單完成', SALES);
}
/** The order flow's sequence flows and conditions, added with the controls. */
function connectOrder() {
  const seq = (a: string, b: string, condition?: string) => addEdge(SEQ, a, b, condition ? ['條件', condition] : undefined);
  seq('開始事件：收到訂單', '工作：確認庫存'); seq('工作：確認庫存', '互斥閘道：庫存足夠？');
  seq('互斥閘道：庫存足夠？', '工作：揀貨', '有庫存'); seq('互斥閘道：庫存足夠？', '工作：通知缺貨', '缺貨');
  seq('工作：揀貨', '平行閘道：同時準備'); seq('平行閘道：同時準備', '工作：包裝'); seq('平行閘道：同時準備', '工作：開立發票');
  seq('工作：包裝', '平行閘道：準備完成'); seq('工作：開立發票', '平行閘道：準備完成'); seq('平行閘道：準備完成', '工作：寄出商品');
  seq('工作：寄出商品', '互斥閘道：處理完畢'); seq('工作：通知缺貨', '互斥閘道：處理完畢'); seq('互斥閘道：處理完畢', '結束事件：訂單完成');
}
/** The BPMN exercise starting from another diagram (the editor's own state starts there; the reference is unchanged). */
const startingFrom = (starter: ModelExercise['starter']): ModelExercise => ({ ...bpmnExercise(), starter });

describe('BPMN in the editor: placing elements in lanes and lanes in pools', () => {
  it('asks where a new element goes (a lane by default) and moves focus to its row', () => {
    editor(bpmnExercise());
    pick('新增元素的種類', '工作');
    expect(options('新增元素的位置')).toEqual([SALES, STORE, '不在任何池或泳道裡']);
    expect(select('新增元素的位置').value).toBe('g2');
    addElement('工作', '揀貨', STORE);
    expect(screen.getByText('已新增工作「揀貨」（在「倉庫」內）。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「揀貨」的位置'));
    // An element's row offers the lanes, never the pool that has lanes.
    expect(options('「揀貨」的位置')).toEqual([SALES, STORE, '在池、泳道外']);
    expect(textVersion()).toContain('工作「揀貨」（在泳道「倉庫」內）。');
    // A space between 「你的」 and a notation named in Latin letters (「你的 BPMN 流程圖」), none before a Chinese name.
    expect(screen.getByRole('img', { name: '你的 BPMN 流程圖（BPMN 流程圖，文字版在圖下方）' })).toBeTruthy();
  });
  it('puts a new lane in a pool, says which pool a lane is in, and lets it out', () => {
    editor(bpmnExercise());
    addElement('泳道', '財務', '在池「網路商店」內');
    expect(screen.getByText('已新增泳道「財務」（在池「網路商店」內）。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「財務」所屬的池'));
    expect(options('「業務」所屬的池')).toEqual(['在池「網路商店」內', '不在任何池裡']);
    fireEvent.change(select('「業務」所屬的池'), { target: { value: '' } });
    expect(screen.getByText('「業務」現在不在任何池裡。')).toBeTruthy();
    expect(textVersion()).toContain('泳道「業務」：裡面有開始事件「收到訂單」。');
    // Deleting the pool takes its lanes out of it too.
    fireEvent.click(button('刪除元素：網路商店'));
    expect(textVersion().filter(l => l!.includes('（在池'))).toEqual([]);
    expect(screen.queryByRole('combobox', { name: '「倉庫」所屬的池' })).toBeNull();
  });
  it('says a kind of group is full: drawn already (one at most) or at its limit', () => {
    const three = { ...bpmnExercise(), terms: [...bpmnExercise().terms, { name: '顧客', kinds: ['pool'] }, { name: '供應商', kinds: ['pool'] }] };
    editor(three);
    addElement('池', '顧客'); addElement('池', '供應商');
    const pool = [...select('新增元素的種類').options].find(o => o.textContent!.startsWith('池'))!;
    expect([pool.disabled, pool.textContent]).toEqual([true, '池（已達上限）']);
  });
  it('offers sequence flows only between legal ends, with the exercise\'s conditions, and no reversing into an illegal one', () => {
    editor(bpmnExercise());
    addElement('工作', '確認庫存', SALES);
    pick('新增關係的種類', SEQ);
    expect(options('新增關係：從')).toEqual(['開始事件：收到訂單', '工作：確認庫存']);
    pick('新增關係：從', '工作：確認庫存');
    // A start event takes no sequence flow in.
    expect(options('新增關係：到')).toEqual(['（沒有可以連接的另一端）']);
    expect(options('新增關係：條件')).toEqual(['（不寫條件）', '有庫存', '缺貨']);
    addEdge(SEQ, '開始事件：收到訂單', '工作：確認庫存');
    expect(screen.queryByRole('button', { name: /反轉方向/ })).toBeNull();
    expect(options('新增關係的種類')).toEqual([SEQ, '訊息流（不同的池之間）']);
  });
  // The reference is built with the controls in two steps (the elements, then the flows), so that each test stays short.
  it('puts each element of the reference in its lane with the controls alone', () => {
    editor(bpmnExercise());
    addOrderElements();
    const inLane = (lines: readonly (string | null)[]) => lines.filter(l => l!.includes('（在泳道')).sort();
    expect(inLane(textVersion())).toEqual(inLane(describeModel(order())));
  });
  it('passes the check once the flows and conditions are added with the controls', () => {
    editor(startingFrom({ ...order(), edges: [] }));
    connectOrder();
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
  });
  it('names a lesson rule and BPMN\'s own apart', () => {
    editor(startingFrom(order()));
    // Delete the parallel merge, so the parallel branches meet at 寄出商品.
    fireEvent.click(button('刪除元素：準備完成'));
    addEdge(SEQ, '工作：包裝', '工作：寄出商品'); addEdge(SEQ, '工作：開立發票', '工作：寄出商品');
    fireEvent.click(button('檢查'));
    const items = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem');
    const pairing = items.find(li => li.textContent!.startsWith('未通過：本課的規則：分歧與合併成對'))!;
    expect(within(pairing).getByText(/^BPMN 不要求閘道成對/)).toBeTruthy();
    expect(items.find(li => li.textContent!.includes('BPMN 的規定：互斥閘道的分歧'))!.getAttribute('data-ok')).toBe('true');
    expect(screen.getByRole('group', { name: '平行閘道：同時準備' }).getAttribute('data-ok')).toBe('false');
  });
});

describe('DFD in the editor: numbers and balance from the fixed context diagram', () => {
  it('numbers processes and stores in the preview, under the level the exercise refines', () => {
    editor(dfdExercise());
    expect(screen.queryByRole('combobox', { name: '新增元素的位置' })).toBeNull();
    // The preview's name: no space before a notation named in Chinese.
    expect(screen.getByRole('img', { name: '你的資料流程圖（資料流程圖，文字版在圖下方）' })).toBeTruthy();
    addElement('處理', '接收訂單'); addElement('資料儲存', '訂單檔');
    expect(textVersion().slice(0, 3)).toEqual(['這張是處理 0「線上訂單系統」的分解圖（第 1 層）。', '外部實體「顧客」。', '外部實體「金流公司」。']);
    expect(textVersion()).toContain('處理 1「接收訂單」。');
    expect(textVersion()).toContain('資料儲存 D1「訂單檔」。');
    addEdge(FLOW, '外部實體：顧客', '處理：接收訂單', ['資料', '訂單']);
    expect(screen.getByText('已新增資料流：「顧客」 → 「接收訂單」（資料：訂單）。')).toBeTruthy();
    // Any data flow may be reversed (every pair of ends is drawable; dfd.process-end reports the illegal ones).
    expect(button('反轉方向：「顧客」 → 「接收訂單」')).toBeTruthy();
    expect(select('「顧客」 → 「接收訂單」的資料').value).toBe('訂單');
  });
  it('passes the check once the level-1 flows are added with the controls', () => {
    const e = dfdExercise();
    editor({ ...e, starter: { ...e.solution, edges: [] } });
    const f = (from: string, to: string, data: string) => addEdge(FLOW, from, to, ['資料', data]);
    f('外部實體：顧客', '處理：接收訂單', '訂單'); f('處理：接收訂單', '資料儲存：訂單檔', '新訂單'); f('處理：接收訂單', '處理：處理付款', '應付金額');
    f('處理：處理付款', '外部實體：金流公司', '付款請求'); f('外部實體：金流公司', '處理：處理付款', '付款結果'); f('處理：處理付款', '資料儲存：訂單檔', '付款狀態');
    f('資料儲存：訂單檔', '處理：安排出貨', '已付款訂單'); f('處理：安排出貨', '外部實體：物流公司', '出貨單'); f('處理：安排出貨', '外部實體：顧客', '訂單確認');
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
  });
  it('reports a reversed flow by the balance rule', () => {
    const e = dfdExercise();
    editor({ ...e, starter: e.solution });
    fireEvent.click(button('反轉方向：「金流公司」 → 「處理付款」'));
    fireEvent.click(button('檢查'));
    const balance = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').find(li => li.textContent!.includes('與上一層平衡'))!;
    expect(balance.getAttribute('data-ok')).toBe('false');
    expect(balance.textContent).toContain('資料流「付款結果」的方向與上一層相反');
  });
});

describe('the drawings, the fixed diagram and the legends', () => {
  it('draws BPMN shapes, lanes and conditions over the model\'s own text version', () => {
    render(<ModelDiagramView diagram={order()} title="訂單處理"/>);
    expect(screen.getByRole('img', { name: '訂單處理（BPMN 流程圖，文字版在圖下方）' })).toBeTruthy();
    expect(screen.getByRole('region', { name: '訂單處理（可左右捲動）' }).getAttribute('tabindex')).toBe('0');
    expect(textVersion()).toEqual(describeModel(order()));
    expect(document.querySelectorAll('svg circle')).toHaveLength(2);
    const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent);
    for (const name of ['網路商店', '業務', '倉庫', '庫存足夠？', '有庫存', '缺貨']) expect(texts, name).toContain(name);
    expect(document.querySelector('canvas, [draggable="true"]')).toBeNull();
  });
  it('draws DFD numbers in the shapes, from the context the diagram refines', () => {
    render(<ModelDiagramView diagram={level1(FIXED)} title="第 1 層" context={{ [FIXED]: context() }}/>);
    const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent);
    expect(texts.filter(t => /^(\d|D\d)/.test(t!))).toEqual(['1', '2', '3', 'D1']);
    expect(textVersion()[0]).toBe('這張是處理 0「線上訂單系統」的分解圖（第 1 層）。');
  });
  it('shows an unbalanced example with the rule it breaks, read against the lesson\'s other examples', () => {
    render(<ModelDiagramExampleView example={dfdExamples()[2]} context={exampleContext(dfdExamples())}/>);
    expect(within(screen.getByRole('note')).getAllByRole('listitem')[0].textContent).toMatch(/^本課的規則：與上一層平衡.*上一層有處理 0「線上訂單系統」 → 「顧客」的「訂單確認」，這一層沒有/);
    cleanup();
    render(<ModelDiagramExampleView example={unpaired()}/>);
    expect(document.querySelectorAll('svg rect[style*="stroke-dasharray"]').length).toBeGreaterThan(0);
  });
  it('shows an exercise\'s fixed diagram read-only above the editor', () => {
    render(<ModelExerciseView exercise={dfdExercise()}/>);
    expect(screen.getByRole('img', { name: '線上訂單系統的環境圖（第 0 層）（資料流程圖，文字版在圖下方）' })).toBeTruthy();
    expect(screen.getByText('這張是環境圖（第 0 層）：整個系統畫成一個處理，只畫它與外部實體之間的資料流。')).toBeTruthy();
    // The reference answer reads the fixed diagram too.
    expect(screen.getByText('這張是處理 0「線上訂單系統」的分解圖（第 1 層）。')).toBeTruthy();
  });
  it('explains each notation\'s symbols', () => {
    render(<><ModelLegend notation="bpmn"/><ModelLegend notation="dfd"/></>);
    expect(within(screen.getByRole('list', { name: 'BPMN 流程圖符號說明' })).getAllByRole('listitem')).toHaveLength(6);
    expect(within(screen.getByRole('list', { name: '資料流程圖符號說明' })).getAllByRole('listitem').map(li => li.textContent)).toContain('▭外部實體（粗框方框）');
  });
});
