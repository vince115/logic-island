// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView } from '@/components/curriculum/model-lesson';
import { describeModel } from '@/lib/model/text';
import { exercise, library, wrong } from './support/model-fixture';

/*
 * MD1: the structured diagram editor (model-editor.tsx) and the server-drawn diagrams (model-diagram.tsx,
 * model-lesson.tsx). Every control is a native select or button with a name (nothing is dragged, nothing is a canvas);
 * adding moves focus to the new row, deleting to the next one; 「檢查」 announces its summary in a status region and lists
 * every rule and requirement; a rule stricter than UML says 「本課的規則」 and what UML itself allows, UML's own says
 * 「UML 的規定」. The diagram has a text version that is the model's, and its scroll box can be reached by keyboard.
 */
afterEach(cleanup);
const editor = () => render(<ModelEditor exercise={exercise()}/>);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
/** Choose an option by the text the learner reads. */
function pick(name: string, text: string) {
  const s = select(name), option = [...s.options].find(o => o.textContent === text);
  if (!option) throw new Error(`${name} has no option ${text}: ${[...s.options].map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const button = (name: string) => screen.getByRole('button', { name });
const status = () => screen.getByRole('status').textContent;
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
const addElement = (kind: string, term: string) => { pick('新增元素的種類', kind); pick('新增元素：詞庫中的詞', term); fireEvent.click(button('新增元素')); };
function addEdge(kind: string, from: string, to: string, condition?: string) {
  pick('新增關係的種類', kind);
  const directed = kind !== '關聯（參與者與使用案例）';
  pick(`新增關係：${directed ? '從' : '一端'}`, from);
  pick(`新增關係：${directed ? '到' : '另一端'}`, to);
  if (condition) pick('新增關係：條件', condition);
  fireEvent.click(button('新增關係'));
}
/** The reference diagram, built from the starting one with the editor's controls only. */
function buildReference() {
  addElement('參與者', '館員');
  for (const c of ['還書', '續借', '驗證身分', '繳交罰款', '管理館藏']) addElement('使用案例', c);
  addEdge('關聯（參與者與使用案例）', '參與者：讀者', '使用案例：還書');
  addEdge('關聯（參與者與使用案例）', '參與者：讀者', '使用案例：續借');
  addEdge('關聯（參與者與使用案例）', '參與者：館員', '使用案例：管理館藏');
  addEdge('include（兩個使用案例）', '使用案例：借書', '使用案例：驗證身分');
  addEdge('include（兩個使用案例）', '使用案例：續借', '使用案例：驗證身分');
  addEdge('extend（兩個使用案例）', '使用案例：繳交罰款', '使用案例：還書', '逾期歸還');
}

describe('every control is native and named', () => {
  it('uses only buttons and selects with accessible names, never a canvas or anything draggable', () => {
    const { container } = editor();
    buildReference();
    expect(container.querySelector('[draggable="true"], canvas')).toBeNull();
    const controls = [...container.querySelectorAll('select, input, button, textarea')];
    expect(controls.length).toBeGreaterThan(30);
    for (const el of controls) {
      expect(['SELECT', 'BUTTON'], el.outerHTML.slice(0, 60)).toContain(el.tagName);
      const name = el.getAttribute('aria-label') || el.closest('label')?.textContent || el.textContent;
      expect(name?.trim(), el.outerHTML.slice(0, 80)).toBeTruthy();
      if (el.tagName === 'BUTTON') expect(el.getAttribute('type')).toBe('button');
      expect(el.getAttribute('tabindex')).toBeNull();
    }
    // Rows are groups named by kind and name; their buttons say what they act on.
    expect(screen.getByRole('group', { name: '使用案例：驗證身分' })).toBeTruthy();
    expect(button('刪除元素：驗證身分')).toBeTruthy();
    expect(button('刪除關係：「讀者」 — 「借書」')).toBeTruthy();
    expect(button('反轉方向：「借書」 → 「驗證身分」')).toBeTruthy();
    expect(select('「繳交罰款」 → 「還書」的條件').value).toBe('逾期歸還');
  });
});

describe('adding and deleting from the keyboard', () => {
  it('adds an element from the term bank, moves focus to its row and announces it; a drawn term is not offered again', () => {
    editor();
    addElement('使用案例', '還書');
    expect(document.activeElement).toBe(select('「還書」的位置'));
    // A use case goes inside the boundary; the learner can move it out.
    expect(select('「還書」的位置').value).toBe('g1');
    expect(screen.getByText('已新增使用案例「還書」（在「圖書借閱系統」內）。')).toBeTruthy();
    expect(textVersion()).toContain('使用案例「還書」（在系統邊界「圖書借閱系統」內）。');
    pick('新增元素的種類', '使用案例');
    expect([...select('新增元素：詞庫中的詞').options].map(o => o.textContent)).not.toContain('還書');
    // The boundary is drawn already (one at most): its kind is offered no more.
    const boundary = [...select('新增元素的種類').options].find(o => o.textContent!.startsWith('系統邊界'))!;
    expect([boundary.disabled, boundary.textContent]).toEqual([true, '系統邊界（已畫出）']);
    fireEvent.change(select('「還書」的位置'), { target: { value: '' } });
    expect(textVersion()).toContain('使用案例「還書」（在系統邊界外）。');
    expect(document.activeElement).toBe(select('「還書」的位置'));
  });
  it('deletes an element with its relationships, moving focus to the next row, or back to 新增元素 after the last', () => {
    editor();
    // Rows: the boundary, 讀者, 借書 (and the association between them).
    fireEvent.click(button('刪除元素：讀者'));
    expect(screen.getByText('已刪除參與者「讀者」與它的 1 條關係。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「借書」的位置'));
    expect(screen.queryByRole('button', { name: /刪除關係/ })).toBeNull();
    fireEvent.click(button('刪除元素：借書'));
    expect(document.activeElement).toBe(button('刪除元素：圖書借閱系統'));
    fireEvent.click(button('刪除元素：圖書借閱系統'));
    expect(document.activeElement).toBe(select('新增元素的種類'));
    expect(screen.getByText('圖上還沒有元素：從詞庫選一個詞與它的種類，再按「新增元素」。')).toBeTruthy();
  });
  it('offers only the ends a relationship may join, adds it, and keeps focus on 反轉方向 when it is used', () => {
    editor();
    addElement('使用案例', '驗證身分');
    pick('新增關係的種類', 'include（兩個使用案例）');
    // include joins two use cases: no actor at either end, and never an element with itself.
    expect([...select('新增關係：從').options].map(o => o.textContent)).toEqual(['使用案例：借書', '使用案例：驗證身分']);
    expect([...select('新增關係：到').options].map(o => o.textContent)).toEqual(['使用案例：驗證身分']);
    pick('新增關係的種類', '關聯（參與者與使用案例）');
    pick('新增關係：一端', '參與者：讀者');
    expect([...select('新增關係：另一端').options].map(o => o.textContent)).toEqual(['使用案例：借書', '使用案例：驗證身分']);
    addEdge('include（兩個使用案例）', '使用案例：驗證身分', '使用案例：借書');
    expect(screen.getByText('已新增 include：「驗證身分」 → 「借書」。')).toBeTruthy();
    const reverse = button('反轉方向：「驗證身分」 → 「借書」');
    expect(document.activeElement).toBe(reverse);
    fireEvent.click(reverse);
    expect(document.activeElement).toBe(button('反轉方向：「借書」 → 「驗證身分」'));
    expect(screen.getByText('已反轉方向：「借書」 → 「驗證身分」。')).toBeTruthy();
    expect(textVersion()).toContain('「借書」 include 「驗證身分」：執行「借書」時一定會執行「驗證身分」。');
    fireEvent.click(button('刪除關係：「借書」 → 「驗證身分」'));
    // The next relationship row's first control takes focus (here the association's delete button).
    expect(document.activeElement).toBe(button('刪除關係：「讀者」 — 「借書」'));
  });
  it('undoes one step (then focus goes to 檢查) and resets to the starting diagram, which undo can bring back', () => {
    editor();
    expect((button('復原上一步') as HTMLButtonElement).disabled).toBe(true);
    addElement('使用案例', '還書');
    fireEvent.click(button('復原上一步'));
    expect(screen.queryByRole('group', { name: '使用案例：還書' })).toBeNull();
    expect(document.activeElement).toBe(button('檢查'));
    expect((button('復原上一步') as HTMLButtonElement).disabled).toBe(true);
    addElement('使用案例', '還書');
    fireEvent.click(button('重設'));
    expect(screen.queryByRole('group', { name: '使用案例：還書' })).toBeNull();
    expect(screen.getByText('已重設為起始圖；按「復原上一步」可以回到重設之前。')).toBeTruthy();
    fireEvent.click(button('復原上一步'));
    expect(screen.getByRole('group', { name: '使用案例：還書' })).toBeTruthy();
  });
});

describe('checking: the status announcement and the list of rules and requirements', () => {
  it('announces the first failing item in a status region and lists every item as passed or not', () => {
    editor();
    expect(screen.getByRole('status').textContent).toBe('');
    fireEvent.click(button('檢查'));
    expect(status()).toBe('還有 5 項不符合，第一項是「需求 R2：每次借書都要先驗證身分」。');
    const items = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem');
    // Nine rules always checked, one turned on, seven requirements, the reference and the distractors.
    expect(items).toHaveLength(19);
    expect(items[0].textContent).toBe('通過：UML 的規定：關係連接的元素種類合乎記法');
    expect(items.find(li => li.textContent!.includes('需求 R5'))!.textContent).toBe('未通過：需求 R5：系統只有讀者與館員兩種使用者參與者有 1 個，要求恰好 2 個。');
    // Any change clears the result (the status region empties).
    addElement('參與者', '館員');
    expect(status()).toBe('');
    expect(screen.queryByRole('list', { name: '檢查結果' })).toBeNull();
  });
  it('passes the reference built with the controls alone', () => {
    editor();
    buildReference();
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').every(li => li.getAttribute('data-ok') === 'true')).toBe(true);
  });
  it('says 「本課的規則」 for a rule stricter than UML, with what UML itself allows, and 「UML 的規定」 for UML\'s own', () => {
    editor();
    buildReference();
    // 繳交罰款 outside the boundary breaks a lesson rule; 館員 inside it breaks UML's.
    fireEvent.change(select('「繳交罰款」的位置'), { target: { value: '' } });
    fireEvent.change(select('「館員」的位置'), { target: { value: 'g1' } });
    fireEvent.click(button('檢查'));
    // UML's rule, the lesson's rule and the reference (繳交罰款 belongs inside the boundary).
    expect(status()).toBe('還有 3 項不符合，第一項是「UML 的規定：參與者畫在系統邊界外」。');
    const items = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem');
    const boundary = items.find(li => li.textContent!.startsWith('未通過：本課的規則：畫出一個系統邊界'))!;
    expect(within(boundary).getByText('使用案例「繳交罰款」畫在系統邊界外（本課的規則：每個使用案例都畫在系統邊界內）。')).toBeTruthy();
    expect(within(boundary).getByText(/^UML 允許使用案例圖不畫系統邊界/)).toBeTruthy();
    const actor = items.find(li => li.textContent!.startsWith('未通過：UML 的規定：參與者畫在系統邊界外'))!;
    expect(actor.textContent).not.toContain('本課的規則');
    // The rows and the text version mark the elements, by the rule's label.
    expect(screen.getByRole('group', { name: '使用案例：繳交罰款' }).getAttribute('data-ok')).toBe('false');
    expect(textVersion()).toContain('使用案例「繳交罰款」（在系統邊界外）。（違反：本課的規則：畫出一個系統邊界，每個使用案例都在邊界內）');
    // Before any check, the list of what is checked names each rule's scope; the notes say the lesson rules are this site's.
    const list = within(screen.getByRole('list', { name: '檢查的項目' })).getAllByRole('listitem').map(li => li.textContent);
    expect(list.filter(x => x!.startsWith('本課的規則：'))).toEqual(['本課的規則：同一種關係在兩個元素之間只畫一次', '本課的規則：畫出一個系統邊界，每個使用案例都在邊界內',
      '本課的規則：每個使用案例都有參與者能觸發', '本課的規則：每個參與者至少使用一個使用案例', '本課的規則：被 include 的使用案例至少由兩個使用案例共用']);
    expect(screen.getByText(/^標明「本課的規則」的，是本站為了教學與自動檢查而加上的限制，比 UML 本身的規定嚴格，不是所有場合都必須遵守/)).toBeTruthy();
  });
});

describe('the diagram and its text version', () => {
  it('draws an image named after the diagram, in a scroll box the keyboard can reach, over the model\'s own text version', () => {
    render(<ModelDiagramView diagram={library()} title="借閱系統"/>);
    expect(screen.getByRole('img', { name: '借閱系統（使用案例圖，文字版在圖下方）' })).toBeTruthy();
    const box = screen.getByRole('region', { name: '借閱系統（可左右捲動）' });
    expect(box.getAttribute('tabindex')).toBe('0');
    expect(textVersion()).toEqual(describeModel(library()));
    expect(document.querySelectorAll('svg ellipse')).toHaveLength(6);
    expect(document.querySelectorAll('svg circle')).toHaveLength(2);
    // include and extend are dashed, with their stereotype and the extend's condition written beside the line.
    expect([...document.querySelectorAll('svg text')].map(t => t.textContent).filter(t => t!.startsWith('«') || t!.startsWith('條件'))).toEqual(['«include»', '«include»', '«extend»', '條件：逾期歸還']);
  });
  it('shows an example that breaks rules on purpose with the rules it breaks, as the engine finds them, scope first', () => {
    render(<ModelDiagramExampleView example={wrong()}/>);
    const note = screen.getByRole('note');
    const items = within(note).getAllByRole('listitem').map(li => li.textContent);
    expect(items[0]).toBe('UML 的規定：參與者畫在系統邊界外：參與者「館員」畫在系統邊界「圖書借閱系統」裡面：參與者代表系統外部的人或其他系統，要畫在邊界外。');
    expect(items[1]).toMatch(/^本課的規則：每個使用案例都有參與者能觸發：沒有任何參與者能觸發使用案例「列印收據」（本課的規則：.*）。（UML 本身不要求每個使用案例都連到參與者；/);
    // Dashed outlines on the two elements, and the marks in the text version.
    expect(document.querySelectorAll('svg rect[style*="stroke-dasharray"]')).toHaveLength(2);
    expect(textVersion().filter(x => x!.includes('（違反：'))).toEqual([
      '參與者「館員」（在系統邊界「圖書借閱系統」內）。（違反：UML 的規定：參與者畫在系統邊界外）',
      '使用案例「列印收據」（在系統邊界「圖書借閱系統」內）。（違反：本課的規則：每個使用案例都有參與者能觸發）',
    ]);
  });
});
