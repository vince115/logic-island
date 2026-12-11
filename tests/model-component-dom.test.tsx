// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, modelExerciseNotice, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { kindLabel, PROFILES } from '@/lib/model/profiles';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { CALLS, containerExample, containerExercise, containers, context, CONTEXT, DEALS, INSIDE, layered, layeredExample, layeredExercise, LAYERS, PARTS, services, withCall } from './support/component-fixture';
import { exercise as useCaseExercise } from './support/model-fixture';

/*
 * MD6: the structured editor on architecture diagrams (kinds only the exercise's terms may be, layers that move up and
 * down, relationships only between what they may join), the drawing and its text version, and what a change affects. The
 * references, built with the controls alone, pass.
 */
afterEach(cleanup);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
const options = (name: string) => [...select(name).options].map(o => o.textContent);
function pick(name: string, text: string) {
  const s = select(name), list = [...s.options], option = list.find(o => o.textContent === text) ?? list.find(o => o.textContent!.startsWith(text));
  if (!option) throw new Error(`${name} has no option ${text}: ${list.map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const status = () => screen.getByRole('status').textContent;
const said = () => document.querySelector('.visually-hidden[aria-live="polite"]')!.textContent;
const focused = () => document.activeElement?.getAttribute('aria-label');
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
const editor = (e: ModelExercise) => render(<ModelEditor exercise={e}/>);
const label = (kind: string) => kindLabel(PROFILES.component, kind);
const all = [...PARTS, ...INSIDE, ...services().nodes.map(n => [n.kind, n.name] as [string, string])];
const who = (name: string) => `${label(all.find(([, n]) => n === name)![0])}：${name}`;
function add(kind: string, name: string, where?: string) {
  pick('新增元素的種類', label(kind)); pick('新增元素：詞庫中的詞', name);
  if (where !== undefined) pick('新增元素的位置', where);
  fireEvent.click(button('新增元素'));
}
function link(kind: string, a: string, b: string) {
  const [from, to] = PROFILES.component.edges[kind].roles!;
  pick('新增關係的種類', `${label(kind)}（`); pick(`新增關係：${from}`, who(a)); pick(`新增關係：${to}`, who(b));
  fireEvent.click(button('新增關係'));
}

describe('the references, built with the controls alone', () => {
  it('a layered architecture passes every rule and requirement', () => {
    editor(layeredExercise());
    for (const [kind, name, where] of PARTS.slice(1)) add(kind, name, where ? `在層「${where}」內` : '不在任何層裡');
    for (const [kind, a, b] of CALLS) link(kind, a, b);
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(layered()));
  });
  it('a container diagram passes, with the context diagram beside it', () => {
    editor(containerExercise());
    for (const [kind, name, where] of INSIDE) add(kind, name, where ? '在系統邊界「網路商店」內' : '不在任何系統邊界裡');
    for (const [kind, a, b] of DEALS) link(kind, a, b);
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(containers(), new Map(), CONTEXT));
  });
});

describe('what is offered', () => {
  it('only the kinds the exercise\'s terms may be, and the relationships that may join two of them', () => {
    editor(layeredExercise());
    expect(options('新增元素的種類')).toEqual(['元件', '資料庫', '層']);
    expect(options('新增關係的種類').map(o => o!.split('（')[0])).toEqual(['呼叫', '讀取', '寫入', '管線']);
    cleanup();
    editor(containerExercise());
    expect(options('新增元素的種類').map(o => o!.replace(/（.*/, ''))).toEqual(['資料庫', '人物', '系統', '外部系統', '容器', '系統邊界']);
    expect(options('新增關係的種類').map(o => o!.split('（')[0])).toEqual(['使用', '呼叫', '讀取', '寫入', '管線']);
    // Other notations offer every kind they have, as before.
    cleanup();
    editor({ ...useCaseExercise(), terms: useCaseExercise().terms.filter(t => t.kinds.includes('boundary')) });
    expect(options('新增元素的種類')).toContain('使用案例');
  });
  it('only ends a relationship may join, the other way round only where that may be too', () => {
    editor(layeredExercise({ starter: layered() }));
    pick('新增關係的種類', '讀取');
    // The two ends are named after what they do.
    expect(options('新增關係：讀取的')).toEqual(['購物頁', '訂單管理', '庫存管理', '訂單存取'].map(who));
    expect(options('新增關係：資料庫')).toEqual([who('訂單庫')]);
    expect(screen.queryByRole('button', { name: /^反轉方向：.*「訂單庫」/ })).toBeNull();
    fireEvent.click(button('反轉方向：「購物頁」 → 「訂單管理」'));
    expect(said()).toBe('已反轉方向：「訂單管理」 → 「購物頁」。');
  });
  it('words for a relationship only where the exercise has some', () => {
    editor(containerExercise({ starter: containers() }));
    expect(options('新增關係：說明')).toEqual(['（不寫說明）', '購物', '請款']);
    pick('「顧客」 → 「購物網站」的說明', '購物');
    expect([said(), focused()]).toEqual(['「顧客」 → 「購物網站」的說明：購物。', '「顧客」 → 「購物網站」的說明']);
    expect(textVersion()).toContain('人物「顧客」使用容器「購物網站」：購物。');
    cleanup();
    editor(layeredExercise({ starter: layered() }));
    expect(screen.queryByRole('combobox', { name: /說明/ })).toBeNull();
  });
  it('a place inside first, except for what belongs outside', () => {
    editor(containerExercise());
    pick('新增元素的種類', '容器');
    expect(select('新增元素的位置').selectedOptions[0].textContent).toBe('在系統邊界「網路商店」內');
    pick('新增元素的種類', '人物');
    expect(select('新增元素的位置').selectedOptions[0].textContent).toBe('不在任何系統邊界裡');
    pick('新增元素的種類', '資料庫');
    expect(select('新增元素的位置').selectedOptions[0].textContent).toBe('在系統邊界「網路商店」內');
  });
  it('moving an element that could also be another kind keeps the focus on its place, not on its kind', () => {
    const e = containerExercise({ starter: containers() });
    editor({ ...e, terms: e.terms.map(t => t.name === '購物網站' ? { ...t, kinds: ['container', 'component'] } : t) });
    expect(options('「購物網站」的種類')).toEqual(['容器', '元件']);
    pick('「購物網站」的位置', '在系統邊界外');
    expect([said(), focused(), select('「購物網站」的種類').value]).toEqual(['「購物網站」現在在「網路商店」外。', '「購物網站」的位置', 'container']);
    pick('「購物網站」的位置', '在系統邊界「網路商店」內');
    expect(focused()).toBe('「購物網站」的位置');
    pick('「購物網站」的種類', '元件');
    expect(focused()).toBe('「購物網站」的種類');
  });
  it('every control has a name of its own', () => {
    editor(layeredExercise({ starter: layered() }));
    const names = [...screen.getAllByRole('combobox'), ...screen.getAllByRole('button')].map(c => c.getAttribute('aria-label')).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
    // Two relationships between the same two elements say which kind each is.
    expect(names).toEqual(expect.arrayContaining(['刪除關係：「訂單存取」 → 「訂單庫」（讀取）', '刪除關係：「訂單存取」 → 「訂單庫」（寫入）', '刪除關係：「購物頁」 → 「訂單管理」']));
    expect(document.querySelector('input, canvas, [draggable="true"]')).toBeNull();
  });
});

describe('layers', () => {
  const order = () => textVersion().filter(t => t!.startsWith('層「')).map(t => /「(.+?)」/.exec(t!)![1]);
  it('move up and down, said and with the focus kept, never past the ends', () => {
    editor(layeredExercise({ starter: layered() }));
    expect([button('上移：介面層').disabled, button('下移：介面層').disabled, button('上移：資料層').disabled, button('下移：資料層').disabled]).toEqual([true, false, false, true]);
    fireEvent.click(button('上移：資料層'));
    expect([order(), said(), focused()]).toEqual([['介面層', '資料層', '業務層'], '「資料層」現在是由上到下第 2 個層。', '上移：資料層']);
    fireEvent.click(button('上移：資料層'));
    // At the top it cannot go further up: the focus goes to the other button.
    expect([order(), said(), focused()]).toEqual([['資料層', '介面層', '業務層'], '「資料層」現在是由上到下第 1 個層。', '下移：資料層']);
    fireEvent.click(button('下移：資料層')); fireEvent.click(button('下移：資料層'));
    expect([order(), focused()]).toEqual([LAYERS, '上移：資料層']);
    fireEvent.click(button('檢查'));
    expect(status()).toContain('全部通過');
  });
  it('in the wrong order break the layered style, until undone', () => {
    editor(layeredExercise({ starter: layered() }));
    fireEvent.click(button('下移：介面層'));
    fireEvent.click(button('檢查'));
    expect(status()).toMatch(/^還有 \d 項不符合，第一項是「本課的規則：分層/);
    expect(screen.getByText('下層「介面層」的元件「購物頁」呼叫了上層「業務層」的元件「訂單管理」（本課的規則：分層只連到同一層或更下面的層）。')).toBeTruthy();
    fireEvent.click(button('復原上一步'));
    expect(order()).toEqual(LAYERS);
  });
  it('are the only groups that move: a boundary does not, nor do other notations\' groups', () => {
    editor(layeredExercise({ starter: layered({ boundary: '商店' }) }));
    expect([button('下移：業務層').disabled, button('下移：資料層').disabled, screen.queryByRole('button', { name: '上移：商店' })]).toEqual([false, true, null]);
    cleanup();
    for (const e of [containerExercise({ starter: containers() }), useCaseExercise()]) { editor({ ...e, starter: e.solution }); expect(screen.queryByRole('button', { name: /^(上移|下移)：/ })).toBeNull(); cleanup(); }
  });
  it('can be added in any order, and deleted with what is in them moved out', () => {
    editor(layeredExercise({ starter: layered({ layers: LAYERS.slice(1), nodes: PARTS.slice(1), links: [] }) }));
    add('layer', '介面層');
    expect([order(), said()]).toEqual([['業務層', '資料層', '介面層'], '已新增層「介面層」。']);
    fireEvent.click(button('刪除元素：資料層'));
    expect(said()).toBe('已刪除層「資料層」，原本在裡面的元素移到外面。');
    expect(textVersion()).toContain('元件「訂單存取」（在層外）。');
  });
});

describe('檢查', () => {
  it('marks what breaks a rule beside it, in the text version and with the words of the failed check', () => {
    editor(layeredExercise({ starter: withCall(['call', '訂單存取', '購物頁']) }));
    fireEvent.click(button('檢查'));
    expect(within(screen.getByRole('group', { name: '呼叫：「訂單存取」 → 「購物頁」' })).getByText(/^違反：本課的規則：分層/)).toBeTruthy();
    expect(textVersion().find(t => t!.startsWith('元件「訂單存取」呼叫元件「購物頁」'))).toMatch(/（違反：本課的規則：.*）$/);
    expect(screen.getByText(/^依你的圖，改動「購物頁」會影響/)).toBeTruthy();
    expect(screen.getAllByText(/分層/).length).toBeGreaterThan(1);
  });
  it('says what the container diagram lost from the context diagram', () => {
    editor(containerExercise({ starter: containers({ links: DEALS.slice(1) }) }));
    fireEvent.click(button('檢查'));
    expect(screen.getByText('脈絡圖有「顧客」連到「網路商店」，這張圖裡沒有任何容器接這件事（本課的規則：容器圖與脈絡圖往來的對象與方向都相同）。')).toBeTruthy();
  });
});

describe('the drawing and the lesson parts', () => {
  it('draws every element with its name and its kind in brackets, the layers with theirs', () => {
    render(<ModelDiagramView diagram={layered()} title="商店"/>);
    const svg = screen.getByRole('img', { name: '商店（架構圖，文字版在圖下方）' }), words = [...svg.querySelectorAll('text')].map(t => t.textContent);
    expect(words).toEqual(expect.arrayContaining([...LAYERS, ...PARTS.map(([, n]) => n), '[元件]', '[資料庫]', '讀取', '寫入']));
    expect(words.filter(w => w === '[元件]')).toHaveLength(4);
    expect(textVersion()).toEqual(describeModel(layered()));
  });
  it('tells the shapes and the lines apart without colour', () => {
    render(<ModelDiagramView diagram={services()} title="s"/>);
    const svg = screen.getByRole('img'), dashed = [...svg.querySelectorAll('path')].filter(p => p.style.strokeDasharray);
    expect(dashed).toHaveLength(3);
    expect([...svg.querySelectorAll('path')].some(p => p.getAttribute('d')!.includes('A'))).toBe(true);
    cleanup();
    render(<ModelDiagramView diagram={context()} title="c"/>);
    expect(screen.getByRole('img').querySelectorAll('circle')).toHaveLength(1);
  });
  it('has a legend in words', () => {
    render(<ModelLegend notation="component"/>);
    const legend = screen.getByRole('list', { name: '架構圖符號說明' }).textContent!;
    for (const word of ['資料庫', '佇列', '人物', '層', '系統邊界', '使用', '呼叫', '讀取', '寫入', '發布', '訂閱', '管線']) expect(legend).toContain(word);
  });
  it('follows the changes an example names, below the drawing', () => {
    render(<ModelDiagramExampleView example={layeredExample()}/>);
    expect(screen.getByText(/^改動的影響/).textContent).toContain('「依賴」是可能受影響');
    expect(screen.getByText('改動「訂單存取」：直接依賴它的是「訂單管理」，再經由它們依賴它的是「購物頁」，一共 2 個要檢查。')).toBeTruthy();
    expect(screen.getByText('改動「購物頁」：圖上沒有別的元素依賴它。')).toBeTruthy();
    cleanup();
    render(<ModelDiagramExampleView example={layeredExample({ impact: undefined })}/>);
    expect(screen.queryByText(/^改動的影響/)).toBeNull();
  });
  it('says which of C4\'s views an example is, and what it breaks on purpose', () => {
    render(<ModelDiagramExampleView example={containerExample({ diagram: containers({ links: DEALS.slice(1) }), shows: ['c4.refine'] })} context={CONTEXT}/>);
    expect(textVersion()[0]).toBe('這張是 C4 的容器圖：把系統「網路商店」打開來，畫出裡面的容器。');
    expect(screen.getByRole('note').textContent).toContain('這張圖刻意示範錯誤');
    expect(screen.getByRole('note').textContent).toContain('脈絡圖有「顧客」連到「網路商店」');
  });
  it('says in an exercise which way relationships point and how layers move', () => {
    render(<ModelExerciseView exercise={layeredExercise()}/>);
    expect(screen.getByText(/架構圖的關係從主動的一方指向對方；圖上有層時，用「上移／下移」調整層的上下順序。/)).toBeTruthy();
    expect(modelExerciseNotice({ diagrams: [], exercises: [layeredExercise()] })).toContain('每種關係都要看種類與方向，說明依名稱比對');
  });
});
