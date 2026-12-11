// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { classes, member } from '@/lib/model/build';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { CLASS_LINKS, CLASS_NODES, classExample, classExercise, domain, enrolment, swap } from './support/class-fixture';
import { exercise as useCaseExercise } from './support/model-fixture';

/*
 * MD3: the same structured editor on class diagrams (model-editor.tsx, model-editor-class.tsx) and their drawing
 * (model-class-view.tsx). Members come from the exercise's member bank; the two ends of a relationship carry
 * multiplicities, named after the element there; a class may become an abstract class; an element may be joined to
 * itself. The reference, built with the controls alone, passes.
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
const editor = (e: ModelExercise = classExercise()) => render(<ModelEditor exercise={e}/>);
/** The exercise starting from another diagram (the editor's own state starts there; the reference is unchanged). */
const startingFrom = (starter: ModelExercise['starter'], over: Partial<ModelExercise> = {}) => classExercise({ starter, ...over });
const addElement = (kind: string, term: string) => { pick('新增元素的種類', kind); pick('新增元素：詞庫中的詞', term); fireEvent.click(button('新增元素')); };
const VISIBILITY: Record<string, string> = { '+': '+ 公開', '-': '- 私有' };
function addMember(owner: string, text: string, shown: string) {
  pick('新增成員：加進哪一個', owner); pick('新增成員：成員庫中的成員', shown);
  const mark = VISIBILITY[text[0]];
  if (mark) pick('新增成員的可見性', mark);
  fireEvent.click(button('新增成員'));
}
const KIND: Record<string, string> = { association: '關聯', navigable: '單向關聯', aggregation: '聚合', composition: '組合', generalization: '繼承', realization: '實作', dependency: '相依' };
const pickKind = (kind: string) => { const s = select('新增關係的種類'); pick('新增關係的種類', [...s.options].find(o => o.textContent!.startsWith(`${KIND[kind]}（`))!.textContent!); };
const pickEnd = (label: RegExp, name: string) => {
  const s = screen.getAllByRole('combobox').find(x => label.test(x.getAttribute('aria-label') ?? '')) as HTMLSelectElement;
  const option = [...s.options].find(o => o.textContent!.endsWith(`：${name}`));
  if (!option) throw new Error(`no ${name} in ${s.getAttribute('aria-label')}: ${[...s.options].map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
};
/** The roles a relationship's two ends are called in the form, whatever the kind. */
const ENDS = (kind: string): [RegExp, RegExp] => {
  pickKind(kind);
  const labels = screen.getAllByRole('combobox').map(x => x.getAttribute('aria-label') ?? '').filter(l => l.startsWith('新增關係：') && !l.endsWith('多重性') && l !== '新增關係：名稱');
  return labels.map(l => new RegExp(`^${l}$`)) as [RegExp, RegExp];
};
function addEdge(kind: string, from: string, to: string, ends?: [string, string], label?: string) {
  const [a, b] = ENDS(kind);
  pickEnd(a, from); pickEnd(b, to);
  if (ends) { pick(`新增關係：「${from}」那一端的多重性`, ends[0]); pick(`新增關係：「${to}」那一端的多重性`, ends[1]); }
  if (label) pick('新增關係：名稱', label);
  fireEvent.click(button('新增關係'));
}

describe('the reference, built with the controls alone', () => {
  it('passes every rule and requirement', () => {
    editor();
    const kinds: Record<string, string> = { class: '類別', abstract: '抽象類別', interface: '介面', enumeration: '列舉' };
    for (const [kind, name] of CLASS_NODES) if (name !== '課程') addElement(kinds[kind], name);
    for (const [kind, name, list] of CLASS_NODES) for (const text of list ?? []) {
      const m = member(text, kind === 'enumeration'), label = m.kind === 'attribute' ? '屬性' : m.kind === 'operation' ? '操作' : '值';
      addMember(`${kinds[kind]}：${name}`, kind === 'enumeration' ? '' : text, `${label}：${m.name}${m.params !== undefined ? `(${m.params})` : ''}${m.type ? `：${m.type}` : ''}${m.abstract ? '（抽象）' : ''}`);
    }
    for (const [kind, from, to, ends, label] of CLASS_LINKS) addEdge(kind, from, to, ends, label);
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion().sort()).toEqual(describeModel(enrolment()).sort());
  });
});

describe('every control is native and named', () => {
  it('names each select and button, in rows grouped by kind and name', () => {
    const { container } = editor(startingFrom(enrolment()));
    for (const el of container.querySelectorAll<HTMLElement>('select, button')) {
      expect((el.getAttribute('aria-label') ?? el.textContent)?.trim(), el.outerHTML.slice(0, 80)).toBeTruthy();
      expect(el.getAttribute('tabindex')).toBeNull();
      if (el.tagName === 'BUTTON') expect(el.getAttribute('type')).toBe('button');
    }
    const names = [...container.querySelectorAll('select')].map(s => s.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(names.length);
    expect(container.querySelectorAll('canvas, [draggable]').length).toBe(0);
    const row = within(screen.getByRole('group', { name: '類別：學生' }));
    expect(row.getByRole('list', { name: '「學生」的成員' }).textContent).toContain('屬性：學號：String');
    expect((row.getByRole('combobox', { name: '「學生」的屬性「學號：String」的可見性' }) as HTMLSelectElement).value).toBe('-');
    expect(row.getByRole('button', { name: '刪除成員：「學生」的學號：String' })).toBeTruthy();
    expect(screen.getByRole('group', { name: '組合：「課程」 → 「章節」（1 對 1..*）' })).toBeTruthy();
    expect(select('「課程」 → 「章節」：「章節」那一端的多重性').value).toBe('1..*');
    expect(options('「課程」 → 「章節」：「章節」那一端的多重性')).toEqual(['（不寫）', '1', '0..1', '0..*', '1..*', '*']);
  });
});

describe('members', () => {
  it('offers the members a class may hold and does not have, adds one with its visibility and keeps focus there', () => {
    editor(startingFrom(classes({ nodes: [['class', '課程'], ['enumeration', '課程狀態'], ['interface', '可匯出']] })));
    expect(options('新增成員：加進哪一個')).toEqual(['類別：課程', '列舉：課程狀態', '介面：可匯出']);
    expect(options('新增成員：成員庫中的成員')).toContain('操作：通知(訊息)（抽象）');
    expect(options('新增成員：成員庫中的成員')).not.toContain('值：開放');
    addMember('類別：課程', '-', '屬性：名稱：String');
    expect(screen.getByText('已在「課程」新增屬性「名稱：String」。')).toBeTruthy();
    expect(document.activeElement).toBe(select('新增成員：成員庫中的成員'));
    expect(options('新增成員：成員庫中的成員')).not.toContain('屬性：名稱：String');
    expect(textVersion()[0]).toBe('類別「課程」：屬性 名稱：String（私有）。');
    // An enumeration holds only values, which have no visibility; another class may have the same member.
    pick('新增成員：加進哪一個', '列舉：課程狀態');
    expect(options('新增成員：成員庫中的成員')).toEqual(['值：開放', '值：額滿', '值：關閉']);
    expect(screen.queryByRole('combobox', { name: '新增成員的可見性' })).toBeNull();
    pick('新增成員：加進哪一個', '介面：可匯出');
    expect(options('新增成員：成員庫中的成員')).toContain('操作：匯出()：String');
    expect(options('新增成員：成員庫中的成員')).not.toContain('值：開放');
  });
  it('changes a member\'s visibility and deletes it, moving focus to the next one, or to the class after the last', () => {
    editor(startingFrom(classes({ nodes: [['class', '課程', ['-名稱：String', '+是否額滿()：boolean']]] })));
    const see = select('「課程」的屬性「名稱：String」的可見性');
    fireEvent.change(see, { target: { value: '#' } });
    expect(screen.getByText('「課程」的屬性「名稱：String」現在是保護。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「課程」的屬性「名稱：String」的可見性'));
    fireEvent.change(select('「課程」的屬性「名稱：String」的可見性'), { target: { value: '' } });
    expect(textVersion()[0]).toBe('類別「課程」：屬性 名稱：String；操作 是否額滿()：boolean（公開）。');
    fireEvent.click(button('刪除成員：「課程」的名稱：String'));
    expect(document.activeElement).toBe(select('「課程」的操作「是否額滿()：boolean」的可見性'));
    fireEvent.click(button('刪除成員：「課程」的是否額滿()：boolean'));
    expect(textVersion()[0]).toBe('類別「課程」。');
    expect(document.activeElement).toBe(button('刪除元素：課程'));
    fireEvent.click(button('復原上一步'));
    expect(textVersion()[0]).toContain('是否額滿()');
  });
  it('asks for no visibility when no correct diagram writes one, and for no members without a bank', () => {
    const bare = enrolment(CLASS_LINKS, CLASS_NODES.map(([k, n, m]) => [k, n, m?.map(t => t.replace(/^[-+]/, ''))]));
    const { unmount } = editor(classExercise({ solution: bare, starter: bare }));
    expect(screen.queryAllByRole('combobox', { name: /可見性/ })).toEqual([]);
    expect(button('刪除成員：「學生」的學號：String')).toBeTruthy();
    unmount();
    editor(classExercise({ members: undefined, solution: domain(), starter: domain() }));
    expect(screen.queryByRole('group', { name: '新增成員' })).toBeNull();
  });
});

describe('kinds and relationships', () => {
  it('turns a class into an abstract class with its members and relationships, where its term offers both', () => {
    editor(startingFrom(classes({ nodes: [['class', '使用者', ['-帳號：String']], ['class', '學生'], ['class', '課程']], links: [['generalization', '學生', '使用者']] })));
    expect(options('「使用者」的種類')).toEqual(['類別', '抽象類別']);
    // 課程 is offered as a class only: it has no kind to choose.
    expect(screen.queryByRole('combobox', { name: '「課程」的種類' })).toBeNull();
    pick('「使用者」的種類', '抽象類別');
    expect(screen.getByText('「使用者」現在是抽象類別。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「使用者」的種類'));
    expect(textVersion()).toEqual(['抽象類別「使用者」：屬性 帳號：String（私有）。', '類別「學生」。', '類別「課程」。', '「學生」繼承「使用者」：「學生」是「使用者」的一種。']);
  });
  it('writes the multiplicities of a new relationship, changes one, and keeps them with their elements when it is reversed', () => {
    editor(startingFrom(classes({ nodes: [['class', '課程'], ['class', '章節']] })));
    addEdge('composition', '課程', '章節', ['1', '0..*']);
    expect(screen.getByText('已新增組合：「課程」 → 「章節」（1 對 0..*）。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「課程」 → 「章節」：「課程」那一端的多重性'));
    pick('「課程」 → 「章節」：「章節」那一端的多重性', '1..*');
    expect(screen.getByText('「課程」 → 「章節」：「章節」那一端的多重性是 1..*。')).toBeTruthy();
    expect(document.activeElement).toBe(select('「課程」 → 「章節」：「章節」那一端的多重性'));
    fireEvent.click(button('反轉方向：「課程」 → 「章節」'));
    expect(select('「章節」 → 「課程」：「章節」那一端的多重性').value).toBe('1..*');
    expect(textVersion().at(-1)).toContain('「章節」由「課程」組成');
    // Generalization has no multiplicities; the form shows none.
    pickKind('generalization');
    expect(screen.queryAllByRole('combobox', { name: /^新增關係：.*多重性$/ })).toEqual([]);
  });
  it('joins a class to itself where the notation allows, with two named ends, and never for inheritance', () => {
    editor(startingFrom(classes({ nodes: [['class', '課程'], ['class', '章節']] })));
    addEdge('navigable', '課程', '章節');
    const [a, b] = ENDS('navigable');
    pickEnd(a, '課程'); pickEnd(b, '課程');
    const ends = screen.getAllByRole('combobox', { name: /^新增關係：「課程」(一端|另一端)的多重性$/ });
    expect(ends).toHaveLength(2);
    fireEvent.change(ends[0], { target: { value: '0..*' } });
    fireEvent.click(button('新增關係'));
    expect(textVersion().at(-1)).toContain('「課程」單向關聯到自己');
    expect(screen.queryByRole('button', { name: '反轉方向：「課程」 → 「課程」' })).toBeNull();
    const [g, h] = ENDS('generalization');
    pickEnd(g, '課程');
    expect(() => pickEnd(h, '課程')).toThrow('no 課程');
  });
  it('offers an association\'s name only where the exercise has names to choose', () => {
    const { unmount } = editor(startingFrom(enrolment()));
    pickKind('association');
    expect(options('新增關係：名稱')).toEqual(['（不寫名稱）', '選修', '開設']);
    expect(select('「教師」 — 「課程」的名稱').value).toBe('開設');
    pick('「教師」 — 「課程」的名稱', '選修');
    expect(select('「教師」 — 「課程」：「課程」那一端的多重性').value).toBe('1..*');
    unmount();
    editor(startingFrom(enrolment(), { labels: undefined }));
    pickKind('association');
    expect(screen.queryByRole('combobox', { name: '新增關係：名稱' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: '「教師」 — 「課程」的名稱' })).toBeNull();
  });
});

describe('檢查', () => {
  it('says what UML requires and what this lesson asks for, about the learner\'s own diagram', () => {
    editor(startingFrom(swap(CLASS_LINKS[4], ['composition', '課程', '章節', ['*', '1..*']])));
    fireEvent.click(button('檢查'));
    expect(status()).toContain('組合的整體那一端');
    const results = within(screen.getByRole('list', { name: '檢查結果' }));
    const failed = results.getAllByRole('listitem').filter(li => li.getAttribute('data-ok') === 'false');
    expect(failed.map(li => li.textContent)).toEqual([expect.stringContaining('一個部分同時只能屬於一個整體'), expect.stringContaining('「課程」那一端的多重性不對（你寫的是 *）')]);
    expect(within(screen.getByRole('group', { name: '組合：「課程」 → 「章節」（* 對 1..*）' })).getByText(/違反：/)).toBeTruthy();
  });
  it('marks a missing multiplicity as the lesson\'s rule and says what UML allows', () => {
    editor(startingFrom(swap(CLASS_LINKS[2], ['association', '學生', '課程', undefined, '選修'])));
    fireEvent.click(button('檢查'));
    const row = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').find(li => li.textContent!.startsWith('未通過：本課的規則：'))!;
    expect(row.textContent).toContain('「學生」與「課程」的關聯沒有寫出');
    expect(row.textContent).toContain('UML 允許');
  });
  it('never names the bank members or terms that are not needed', () => {
    editor();
    fireEvent.click(screen.getByText(/^檢查的項目/));
    const list = screen.getByRole('list', { name: '檢查的項目' });
    expect(list.textContent).not.toMatch(/畫面背景|按鈕/);
    expect(list.textContent).toContain('詞庫與成員庫中不需要的詞與成員沒有畫進圖裡');
  });
});

describe('the drawing and the lesson parts', () => {
  it('draws boxes, symbols, multiplicities and names, with the text version under it', () => {
    const { container } = render(<ModelDiagramView diagram={enrolment()} title="選課系統的類別圖"/>);
    const svg = screen.getByRole('img', { name: /選課系統的類別圖/ });
    expect(svg.tagName).toBe('svg');
    const texts = [...svg.querySelectorAll('text')].map(t => t.textContent);
    expect(texts).toEqual(expect.arrayContaining(['使用者', '{abstract}', '«interface»', '«enumeration»', '- 學號：String', '+ 通知(訊息) {abstract}', '選修', '1..*', '開放']));
    // Two dashed lines (realization, dependency); their meaning is in the text version too.
    expect([...svg.querySelectorAll('path')].filter(p => p.style.strokeDasharray || p.getAttribute('style')?.includes('dasharray'))).toHaveLength(2);
    expect([...container.querySelectorAll('figcaption li')].map(li => li.textContent)).toEqual(describeModel(enrolment()));
  });
  it('marks what breaks a rule in words, not only in colour', () => {
    const wrong = swap(CLASS_LINKS[4], ['composition', '課程', '章節', ['*', '1..*']]);
    const { container } = render(<ModelDiagramView diagram={wrong} title="圖" violations={new Map([['e5', ['組合的整體那一端']]])}/>);
    expect(container.querySelector('figcaption')!.textContent).toContain('組合的整體那一端');
  });
  it('follows an example\'s cells and has a legend for every relationship', () => {
    const at = { n1: [0, 0], n2: [0, 1], n3: [1, 1], n4: [2, 1], n5: [3, 1], n6: [2, 0], n7: [3, 0] } as const;
    render(<ModelDiagramExampleView example={classExample({ at })}/>);
    expect(screen.getByRole('img').querySelectorAll('rect').length).toBe(7);
    cleanup();
    const { container } = render(<ModelLegend notation="class"/>);
    for (const word of ['關聯', '單向關聯', '聚合', '組合', '繼承', '實作', '相依', '抽象類別', '介面', '列舉', '可見性', '多重性']) expect(container.textContent, word).toContain(word);
  });
  it('says in an exercise that members come from the bank; a use-case exercise says nothing about members', () => {
    const { container, unmount } = render(<ModelExerciseView exercise={classExercise()}/>);
    expect(container.textContent).toContain('成員庫');
    unmount();
    const other = render(<ModelExerciseView exercise={useCaseExercise()}/>);
    expect(other.container.textContent).not.toMatch(/成員庫|多重性/);
  });
});

describe('other notations', () => {
  it('show no member, kind or multiplicity control', () => {
    editor(useCaseExercise());
    expect(screen.queryByRole('group', { name: '新增成員' })).toBeNull();
    expect(screen.queryAllByRole('combobox', { name: /多重性|可見性|的種類$/ }).map(s => s.getAttribute('aria-label'))).toEqual(['新增元素的種類', '新增關係的種類']);
  });
});
