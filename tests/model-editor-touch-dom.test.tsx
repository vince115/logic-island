// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { curriculum, lessons } from '@/content/curriculum';
import { exercise } from './support/model-fixture';

/*
 * P1-62 (2026-12-23, iOS simulator): Safari on an iPhone opens a select's menu as soon as the page focuses it during a
 * press. The editor moved the focus to the first control of the row it had just added (or of the next one after a
 * deletion), so the menu came up by itself over the drawing. No desktop engine opens one, so what is held here is where
 * the focus goes: pressed on a touch screen, to the row (or the form) the select is in, never to the select; from the
 * keyboard, and with a mouse on a device without a touch screen, to the select as before (model-editor-dom.test.tsx).
 * iOS scrolls to a select it focuses, but not to a row: the editor brings the select into view itself (UX10's new page is
 * a screen below the form). jsdom has no layout and no scrollIntoView, so the call is what is held.
 */
const touchScreen = (points: number) => Object.defineProperty(navigator, 'maxTouchPoints', { value: points, configurable: true });
const shown = vi.fn(function (this: Element, options?: ScrollIntoViewOptions) { return [this, options]; });
beforeEach(() => { touchScreen(5); shown.mockClear(); Element.prototype.scrollIntoView = shown as unknown as Element['scrollIntoView']; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); Reflect.deleteProperty(navigator, 'maxTouchPoints'); Reflect.deleteProperty(Element.prototype, 'scrollIntoView'); });
const editor = () => render(<ModelEditor exercise={exercise()}/>);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
const button = (name: string) => screen.getByRole('button', { name });
const group = (name: string) => screen.getByRole('group', { name });
/** A finger or a mouse: the click counts its presses. The keyboard's has none. */
const press = (name: string) => fireEvent.click(button(name), { detail: 1 });
const key = (name: string) => fireEvent.click(button(name), { detail: 0 });
function pick(name: string, text: string) {
  const s = select(name);
  fireEvent.change(s, { target: { value: [...s.options].find(o => o.textContent === text)!.value } });
}
/** Adds 「繳交罰款」 → 「借書」 as an extend, whose row starts with the select of its condition. */
function addExtend(go: (name: string) => void) {
  pick('新增元素的種類', '使用案例');
  pick('新增元素：詞庫中的詞', '繳交罰款');
  go('新增元素');
  pick('新增關係的種類', 'extend（兩個使用案例）');
  pick('新增關係：從', '使用案例：繳交罰款');
  pick('新增關係：到', '使用案例：借書');
  pick('新增關係：條件', '逾期歸還');
  go('新增關係');
}

describe('a press on a touch screen never focuses a select', () => {
  it('adding an element or a relationship focuses its row, and says what was added as before', () => {
    editor();
    addExtend(name => {
      press(name);
      expect(document.activeElement?.tagName, name).toBe('FIELDSET');
    });
    const row = document.activeElement as HTMLElement;
    expect(row.contains(select('「繳交罰款」 → 「借書」的條件'))).toBe(true);
    expect(row.querySelector('legend')!.textContent).toContain('「繳交罰款」 → 「借書」');
    expect(screen.getByText('已新增 extend：「繳交罰款」 → 「借書」（條件：逾期歸還）。')).toBeTruthy();
  });
  it('deleting focuses the next row, or the form when nothing is left', () => {
    editor();
    press('刪除元素：讀者');
    expect(document.activeElement).toBe(group('使用案例：借書'));
    press('刪除元素：借書');
    // The boundary's row starts with a button, which opens nothing: it keeps the focus itself.
    expect(document.activeElement).toBe(button('刪除元素：圖書借閱系統'));
    press('刪除元素：圖書借閱系統');
    expect(document.activeElement).toBe(group('新增元素'));
  });
  it('brings the select into view: to the middle when it is off the screen, and not at all from the keyboard', () => {
    editor();
    press('刪除元素：讀者');
    expect(shown.mock.contexts).toEqual([select('「借書」的位置')]);
    expect(shown).toHaveBeenLastCalledWith({ block: 'nearest' });
    key('復原上一步');
    vi.spyOn(HTMLSelectElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, window.innerHeight + 200, 100, 44));
    press('刪除元素：讀者');
    expect(shown).toHaveBeenLastCalledWith({ block: 'center' });
    key('復原上一步');
    key('刪除元素：讀者');
    expect(shown).toHaveBeenCalledTimes(2);
  });
  it('the row can hold the focus only while it has it: it is no stop of its own for the Tab key', () => {
    editor();
    press('刪除元素：讀者');
    const row = group('使用案例：借書');
    expect(row.getAttribute('tabindex')).toBe('-1');
    button('檢查').focus();
    expect(row.hasAttribute('tabindex')).toBe(false);
  });
  it('choosing from a select keeps the focus on it, where it is already', () => {
    editor();
    const place = select('「借書」的位置');
    place.focus();
    fireEvent.click(place, { detail: 1 });
    fireEvent.change(place, { target: { value: '' } });
    expect(document.activeElement).toBe(place);
  });
});

describe('everything else keeps the focus on the select', () => {
  it('a keyboard used with a touch screen, also after a press', () => {
    editor();
    press('刪除元素：讀者');
    key('復原上一步');
    key('刪除元素：讀者');
    expect(document.activeElement).toBe(select('「借書」的位置'));
  });
  it('a mouse on a device without a touch screen', () => {
    touchScreen(0);
    editor();
    addExtend(press);
    expect(document.activeElement).toBe(select('「繳交罰款」 → 「借書」的條件'));
  });
});

describe('every published exercise', () => {
  const exercises = lessons.flatMap(l => curriculum.contents[l.lessonId]?.models?.exercises ?? []);
  it('has each select the focus may go to in a named row or form of the editor, in every notation', () => {
    expect(new Set(exercises.map(e => e.solution.notation)).size).toBeGreaterThanOrEqual(7);
    for (const e of exercises) {
      // From the reference, so that every kind of row is there.
      const { container, unmount } = render(<ModelEditor exercise={{ ...e, starter: e.solution }}/>);
      const selects = [...container.querySelectorAll<HTMLSelectElement>('select[data-focus]')];
      expect(selects.length, e.id).toBeGreaterThan(0);
      for (const s of selects) {
        const row = s.closest('fieldset');
        expect(row && container.contains(row) && row.querySelector('legend')?.textContent?.trim(), `${e.id}：${s.getAttribute('aria-label')}`).toBeTruthy();
      }
      unmount();
    }
  });
});
