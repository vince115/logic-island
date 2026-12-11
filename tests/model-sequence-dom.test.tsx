// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, modelExerciseNotice, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { classExample, classExercise } from './support/class-fixture';
import { exercise as useCaseExercise } from './support/model-fixture';
import { besideClasses, borrow, changed, FRAGMENTS, LIFELINES, MESSAGES, returning, sequenceExample, sequenceExercise } from './support/sequence-fixture';

/*
 * MD4: the structured editor on sequence diagrams (model-editor.tsx, model-editor-sequence.tsx): messages in order and
 * the fragments around them; the drawing (model-sequence-view.tsx), and the messages a scenario sends
 * (model-sequence-player.tsx). The reference, built with the controls alone, passes.
 */
afterEach(cleanup);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
const options = (name: string) => [...select(name).options].map(o => o.textContent);
const shown = (name: string) => select(name).selectedOptions[0]?.textContent;
/** Picks the option that says this, or the only one that starts so. */
function pick(name: string, text: string) {
  const s = select(name), list = [...s.options], found = list.filter(o => o.textContent === text), option = found[0] ?? list.find(o => o.textContent!.startsWith(text));
  if (!option) throw new Error(`${name} has no option ${text}: ${list.map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const status = () => screen.getByRole('status').textContent;
const said = () => document.querySelector('.visually-hidden[aria-live="polite"]')!.textContent;
const focused = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
const legends = (list: string) => [...within(screen.getByRole('list', { name: list })).queryAllByRole('listitem')].map(li => li.querySelector('legend')!.textContent!.replace('　', ' '));
const rows = () => legends('圖上的訊息，依時間排列');
const fragments = () => legends('圖上的片段');
const editor = (e: ModelExercise = sequenceExercise()) => render(<ModelEditor exercise={e}/>);
const from = (starter: ModelExercise['starter'], over: Partial<ModelExercise> = {}) => editor(sequenceExercise({ starter, ...over }));
const KIND: Record<string, string> = { sync: '同步呼叫', async: '非同步訊息', reply: '回覆', create: '建立訊息' };
const ends: Record<string, [string, string]> = { sync: ['送出者', '接收者'], async: ['送出者', '接收者'], reply: ['送出者', '接收者'], create: ['送出者', '被建立的'] };
const who = (name: string) => { const [kind, , type] = LIFELINES.find(([, n]) => n === name)!; return `${kind === 'actor' ? '參與者' : '生命線'}：${name}${type ? `:${type}` : ''}`; };
function addMessage(kind: string, a: string, b: string, label = '', order?: string) {
  pick('新增訊息的種類', `${KIND[kind]}（`);
  pick(`新增訊息：${ends[kind][0]}`, who(a)); pick(`新增訊息：${ends[kind][1]}`, who(b));
  pick('新增訊息：訊息', label || '（不寫訊息）');
  if (order) pick('新增訊息的順序', order);
  fireEvent.click(button('新增訊息'));
}
function addFragment(kind: string, guard: string, first: number, last: number) {
  pick('新增片段的種類', `${kind}（`); pick('新增片段：守衛', `[${guard}]`);
  pick('新增片段：第一則訊息', `第 ${first} 則`); pick('新增片段：最後一則訊息', `第 ${last} 則`);
  fireEvent.click(button('新增片段'));
}

describe('the reference, built with the controls alone', () => {
  it('passes every rule and requirement, beside a class diagram too', () => {
    editor(besideClasses());
    for (const [, name, type] of LIFELINES.slice(2)) { pick('新增元素的種類', '生命線'); pick('新增元素：詞庫中的詞', `${name}:${type}`); fireEvent.click(button('新增元素')); }
    for (const [kind, a, b, label] of MESSAGES) addMessage(kind, a, b, label);
    addFragment('alt', '有庫存', 4, 5);
    fireEvent.click(button('新增操作數：第 1 個片段'));
    pick('第 1 個片段的第 2 個操作數的守衛', '[else]');
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(borrow()));
  });
});

describe('every control is native and named', () => {
  it('names each select and button, with messages and fragments in the place of relationships', () => {
    from(borrow());
    expect(screen.getAllByRole('heading', { level: 4 }).map(h => h.textContent)).toEqual(expect.arrayContaining(['元素（5）', '訊息（7）', '片段（1）', '依情境展開']));
    for (const c of [...screen.getAllByRole('combobox'), ...screen.getAllByRole('button')]) expect(c.getAttribute('aria-label') || c.textContent || c.closest('label')?.textContent, c.outerHTML.slice(0, 120)).toBeTruthy();
    const names = [...screen.getAllByRole('combobox'), ...screen.getAllByRole('button')].map(c => c.getAttribute('aria-label')).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
    expect(names.some(n => /新增關係|多重性|新增成員/.test(n!))).toBe(false);
    expect(rows()).toEqual(['第 1 則 同步呼叫：「讀者」 → 「櫃台」：借書(書號)', '第 2 則 同步呼叫：「櫃台」 → 「庫存」：查詢(書號)', '第 3 則 回覆：「庫存」 → 「櫃台」：可借', '第 4 則 建立訊息：「櫃台」 → 「紀錄」：建立(讀者)',
      '第 5 則 非同步訊息：「櫃台」 → 「通知」：寄出(到期日)', '第 6 則 同步呼叫：「櫃台」 → 「櫃台」：登記預約(書號)', '第 7 則 回覆：「櫃台」 → 「讀者」：結果']);
    expect(fragments()).toEqual(['alt 片段（第 4 到第 6 則）']);
    expect(document.querySelector('input:not([type="checkbox"]), canvas, [draggable="true"]')).toBeNull();
  });
  it('shows no fragment control when the exercise has no guards and no fragments', () => {
    editor(sequenceExercise({ guards: undefined }));
    expect(screen.queryByRole('button', { name: '新增片段' })).toBeNull();
    cleanup();
    from(borrow(), { guards: undefined });
    expect(button('新增片段')).toBeTruthy();
  });
});

describe('messages', () => {
  it('offers only ends a kind allows, and text a kind may have', () => {
    from(borrow([]));
    expect(options('新增訊息的種類')).toEqual(['同步呼叫（送出後等對方做完）', '非同步訊息（送出後不等）', '回覆（把結果送回給呼叫者）', expect.stringMatching(/^建立訊息（/)]);
    // A call goes to a lifeline, the sender's own included; an asynchronous message goes to the others only.
    expect(shown('新增訊息：送出者')).toBe('參與者：讀者');
    expect(options('新增訊息：接收者')).toEqual(LIFELINES.slice(1).map(([, n]) => who(n)));
    pick('新增訊息：送出者', who('櫃台'));
    expect(options('新增訊息：接收者')).toEqual(LIFELINES.slice(1).map(([, n]) => who(n)));
    expect(shown('新增訊息：接收者')).toBe(who('庫存'));
    expect(options('新增訊息：訊息')).not.toContain('（不寫訊息）');
    pick('新增訊息的種類', '非同步訊息（'); pick('新增訊息：送出者', who('櫃台'));
    expect(options('新增訊息：接收者')).not.toContain(who('櫃台'));
    // A reply may go to an actor and may say nothing.
    pick('新增訊息的種類', '回覆（');
    expect(options('新增訊息：送出者')).not.toContain('參與者：讀者');
    expect(options('新增訊息：接收者')).toContain('參與者：讀者');
    expect(options('新增訊息：訊息')[0]).toBe('（不寫訊息）');
  });
  it('adds one at the end or before another, saying which message it became, with the focus on its row', () => {
    from(borrow([]));
    addMessage('sync', '讀者', '櫃台', '借書(書號)');
    expect([said(), focused()]).toEqual(['已新增第 1 則訊息，同步呼叫：「讀者」 → 「櫃台」：借書(書號)。', '第 1 則的訊息']);
    addMessage('reply', '櫃台', '讀者');
    addMessage('sync', '櫃台', '庫存', '查詢(書號)', '第 2 則：回覆 之前');
    expect(said()).toBe('已新增第 2 則訊息，同步呼叫：「櫃台」 → 「庫存」：查詢(書號)。');
    expect(rows()).toEqual(['第 1 則 同步呼叫：「讀者」 → 「櫃台」：借書(書號)', '第 2 則 同步呼叫：「櫃台」 → 「庫存」：查詢(書號)', '第 3 則 回覆：「櫃台」 → 「讀者」']);
    expect(options('新增訊息的順序')).toEqual(['排在最後', '第 1 則：借書(書號) 之前', '第 2 則：查詢(書號) 之前', '第 3 則：回覆 之前']);
  });
  it('moves one, saying 「借書()」現在是第 3 則訊息, keeping the focus on the button or its neighbour at either end', () => {
    from(borrow());
    expect([button('上移：第 1 則 「借書(書號)」').disabled, button('下移：第 7 則 「結果」').disabled]).toEqual([true, true]);
    fireEvent.click(button('上移：第 3 則 「可借」'));
    expect([said(), focused()]).toEqual(['「可借」現在是第 2 則訊息。', '上移：第 2 則 「可借」']);
    fireEvent.click(button('上移：第 2 則 「可借」'));
    expect([said(), focused()]).toEqual(['「可借」現在是第 1 則訊息。', '下移：第 1 則 「可借」']);
    fireEvent.click(button('下移：第 6 則 「登記預約(書號)」'));
    expect([said(), focused()]).toEqual(['「登記預約(書號)」現在是第 7 則訊息。', '上移：第 7 則 「登記預約(書號)」']);
    // The fragment stays where it was.
    expect(fragments()).toEqual(['alt 片段（第 4 到第 6 則）']);
    fireEvent.click(button('復原上一步'));
    expect(rows().at(-1)).toContain('結果');
  });
  it('deletes one, and the fragment around it when it was the only one, moving the focus to the next', () => {
    from(borrow());
    fireEvent.click(button('刪除訊息：第 4 則 「建立(讀者)」'));
    expect([said(), focused(), fragments()]).toEqual(['已刪除第 4 則訊息，建立訊息：「櫃台」 → 「紀錄」：建立(讀者)。', '第 4 則的訊息', ['alt 片段（第 4 到第 5 則）']]);
    fireEvent.click(button('刪除訊息：第 4 則 「寄出(到期日)」'));
    fireEvent.click(button('刪除訊息：第 4 則 「登記預約(書號)」'));
    expect(said()).toContain('只包住它的片段也一起刪除');
    expect(fragments()).toEqual([]);
    for (let n = 4; n > 0; n--) fireEvent.click(screen.getAllByRole('button', { name: /^刪除訊息：/ })[0]);
    expect([rows(), focused()]).toEqual([[], '新增訊息的種類']);
  });
  it('changes what one says; a reply may say nothing', () => {
    from(borrow());
    pick('第 2 則的訊息', '列印()');
    expect([said(), focused(), rows()[1]]).toEqual(['第 2 則訊息改成「列印()」。', '第 2 則的訊息', '第 2 則 同步呼叫：「櫃台」 → 「庫存」：列印()']);
    expect(options('第 2 則的訊息')).not.toContain('（不寫訊息）');
    pick('第 3 則的訊息', '（不寫訊息）');
    expect([said(), rows()[2]]).toEqual(['第 3 則訊息不寫訊息。', '第 3 則 回覆：「庫存」 → 「櫃台」']);
    expect(button('上移：第 3 則 回覆')).toBeTruthy();
  });
  it('go with the lifeline they join, and so do fragments left empty; a lifeline gets its term\'s class', () => {
    from(borrow());
    fireEvent.click(screen.getAllByRole('button', { name: /^刪除/ }).find(b => /櫃台/.test(b.getAttribute('aria-label') ?? '') && !/訊息/.test(b.getAttribute('aria-label') ?? ''))!);
    expect(said()).toBe('已刪除生命線「櫃台」與它的 7 則訊息。');
    expect([rows(), fragments()]).toEqual([[], []]);
    pick('新增元素的種類', '生命線');
    expect(options('新增元素：詞庫中的詞')).toContain('櫃台:借閱服務');
    pick('新增元素：詞庫中的詞', '櫃台:借閱服務'); fireEvent.click(button('新增元素'));
    expect(screen.getByRole('group', { name: '生命線：櫃台:借閱服務' })).toBeTruthy();
  });
});

describe('fragments', () => {
  it('are added around a run of messages, whose end is never before its start', () => {
    from(borrow(MESSAGES, []));
    pick('新增片段：第一則訊息', '第 4 則');
    expect(options('新增片段：最後一則訊息')).toEqual(['第 4 則：建立(讀者)', '第 5 則：寄出(到期日)', '第 6 則：登記預約(書號)', '第 7 則：結果']);
    expect(shown('新增片段：最後一則訊息')).toBe('第 4 則：建立(讀者)');
    addFragment('alt', '有庫存', 4, 5);
    expect([said(), focused(), fragments()]).toEqual(['已新增 alt 片段（第 4 到第 5 則），守衛 [有庫存]。', '第 1 個片段的第 1 個操作數的守衛', ['alt 片段（第 4 到第 5 則）']]);
    // else is offered to an alt only.
    expect(options('新增片段：守衛')).toEqual(['[有庫存]', '[逾期]', '[else]']);
    pick('新增片段的種類', 'opt（');
    expect(options('新增片段：守衛')).toEqual(['[有庫存]', '[逾期]']);
  });
  it('an alt gets more parts: the next messages, a guard not used yet; parts change and go', () => {
    from(borrow(MESSAGES, [['alt', [['有庫存', 4, 5]]]]));
    fireEvent.click(button('新增操作數：第 1 個片段'));
    expect([said(), focused()]).toEqual(['alt 片段（第 4 到第 6 則）新增了第 2 個操作數，守衛 [逾期]。', '第 1 個片段的第 2 個操作數的守衛']);
    pick('第 1 個片段的第 2 個操作數的守衛', '[else]');
    expect(said()).toBe('alt 片段（第 4 到第 6 則）的第 2 個操作數，守衛改成 [else]。');
    pick('第 1 個片段的第 2 個操作數的最後一則訊息', '第 7 則');
    expect([said(), focused()]).toEqual(['alt 片段（第 4 到第 7 則）的第 2 個操作數，最後一則改成第 7 則。', '第 1 個片段的第 2 個操作數的最後一則訊息']);
    fireEvent.click(button('刪除第 1 個片段的第 1 個操作數'));
    expect([said(), focused()]).toEqual(['alt 片段（第 6 到第 7 則）刪除了第 1 個操作數。', '第 1 個片段的第 1 個操作數的守衛']);
    expect(screen.queryByRole('button', { name: /^刪除第 1 個片段的第/ })).toBeNull();
    fireEvent.click(button('刪除片段：第 1 個片段'));
    expect([said(), focused(), rows().length]).toEqual(['已刪除 alt 片段（第 6 到第 7 則），裡面的訊息還在。', '新增片段的種類', 7]);
  });
  it('an opt and a loop have one part', () => {
    from(borrow(MESSAGES, [['loop', [['逾期', 2, 3]]]]));
    expect(screen.queryByRole('button', { name: /新增操作數/ })).toBeNull();
    expect(shown('第 1 個片段的守衛')).toBe('[逾期]');
  });
  it('say at once, before 檢查, when a part covers no run or two fragments cross', () => {
    from(borrow(MESSAGES, [['opt', [['有庫存', 2, 3]]]]));
    expect(screen.queryByText(/片段（第 .*交錯|沒有包住/)).toBeNull();
    pick('第 1 個片段的最後一則訊息', '第 1 則');
    expect(screen.getByText(/opt 片段的第 1 個操作數沒有包住訊息/)).toBeTruthy();
    pick('第 1 個片段的最後一則訊息', '第 3 則');
    addFragment('loop', '逾期', 3, 4);
    expect(screen.getAllByText(/^opt 片段（第 2 到第 3 則）與 loop 片段（第 3 到第 4 則）交錯/)).toHaveLength(2);
    expect(status()).not.toContain('交錯');
    pick('第 2 個片段的第一則訊息', '第 4 則');
    expect(screen.queryByText(/片段（第 .*交錯/)).toBeNull();
  });
});

describe('檢查', () => {
  it('says what UML requires and what this lesson asks for, about the learner\'s own diagram', () => {
    from(changed(2, ['sync', '讀者', '庫存', '查詢(書號)']));
    fireEvent.click(button('檢查'));
    const results = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').map(li => li.textContent!);
    const control = results.find(t => t.includes('訊息由握有控制權的那一方送出'))!;
    expect(control).toContain('第 2 則「查詢(書號)」由「讀者」送出，但這時控制權在「櫃台」');
    expect(control).toContain('本課的規則');
    const at = screen.getByRole('group', { name: /^第 2 則/ });
    expect(within(at).getByText(/^違反：.*本課的規則/)).toBeTruthy();
    expect(textVersion()[2]).toMatch(/（違反：.*）$/);
  });
  it('marks a fragment that breaks a rule, and its list never names the terms that are not needed', () => {
    from(borrow(MESSAGES, [['alt', [['有庫存', 4, 6]]]]));
    expect(screen.getByRole('list', { name: '檢查的項目', hidden: true }).textContent).not.toMatch(/印表機|列印|逾期/);
    fireEvent.click(button('檢查'));
    expect(within(screen.getByRole('group', { name: /^alt 片段（第 4 到第 6 則）/ })).getByText(/^違反：/)).toBeTruthy();
  });
});

describe('a scenario', () => {
  it('is the reader\'s choice of guards and loop counts; each message says who has control after it', () => {
    render(<ModelEditor play={returning()} title="還書"/>);
    const list = () => within(screen.getByRole('list', { name: '這個情境送出的訊息' })).getAllByRole('listitem').map(li => li.textContent);
    expect(screen.getByRole('group', { name: '還書：依情境展開' })).toBeTruthy();
    expect(list()).toHaveLength(6);
    const live = () => document.querySelector('p[aria-live="polite"]')!.textContent;
    expect(live()).toBe('第 1 則：「讀者」 → 「櫃台」：還書(清單)（同步呼叫）。這時控制權在「櫃台」。');
    for (let i = 0; i < 2; i++) fireEvent.click(button('下一步'));
    expect(live()).toBe('第 3 則：「櫃台」 → 「罰款」：計算(天數)（同步呼叫）。這時控制權在「罰款」。');
    fireEvent.click(screen.getByRole('checkbox', { name: '[逾期] 成立' }));
    fireEvent.change(screen.getByRole('combobox', { name: /\[每一本書\] 重複/ }), { target: { value: '3' } });
    // A changed scenario starts again.
    expect(live()).toMatch(/^第 1 則/);
    expect(list().map(t => t!.slice(0, 16))).toEqual(['1. 「讀者」 → 「櫃台」：還', '2. 「櫃台」 → 「櫃台」：登', '3. 「櫃台」 → 「櫃台」：登', '4. 「櫃台」 → 「櫃台」：登', '5. 「櫃台」 → 「讀者」：提', '6. 「櫃台」 → 「讀者」（回']);
    for (let i = 0; i < 4; i++) fireEvent.click(button('下一步'));
    expect(live()).toBe('第 5 則：「櫃台」 → 「讀者」：提醒繳費（非同步訊息）。這時控制權在「櫃台」。');
    fireEvent.click(screen.getByRole('checkbox', { name: '[有罰款] 成立' }));
    expect(list()[4]).toContain('完成');
  });
  it('says when a message is another one in the drawing, and when nothing is sent', () => {
    render(<ModelEditor play={borrow()} title="借書"/>);
    fireEvent.click(screen.getByRole('checkbox', { name: '[有庫存] 成立' }));
    for (let i = 0; i < 3; i++) fireEvent.click(button('下一步'));
    expect(document.querySelector('p[aria-live="polite"]')!.textContent).toBe('第 4 則：「櫃台」 → 「櫃台」：登記預約(書號)（同步呼叫），圖上的第 6 則。這時控制權在「櫃台」。');
    cleanup();
    render(<ModelEditor play={borrow(MESSAGES.slice(0, 1), [['opt', [['有庫存', 1, 1]]]])} title="x"/>);
    fireEvent.click(screen.getByRole('checkbox', { name: '[有庫存] 成立' }));
    expect(screen.getByText('這個情境沒有送出任何訊息。')).toBeTruthy();
  });
  it('follows the learner\'s own diagram in the editor', () => {
    editor();
    expect(screen.queryByText('依情境展開')).toBeNull();
    addMessage('sync', '讀者', '櫃台', '借書(書號)');
    expect(within(screen.getByRole('list', { name: '這個情境送出的訊息' })).getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('the drawing and the lesson parts', () => {
  it('draws heads, messages, bars, fragments and guards, numbered as in the text version under it', () => {
    const { container } = render(<ModelDiagramView diagram={returning()} title="還書"/>);
    const svg = screen.getByRole('img', { name: /^還書/ }), words = [...svg.querySelectorAll('text')].map(t => t.textContent);
    expect(words).toEqual(expect.arrayContaining(['讀者', '櫃台:借閱服務', 'loop', 'opt', 'alt', '[每一本書]', '[逾期]', '[有罰款]', '[else]', '1. 還書(清單)', '2. 登記(書)', '7.']));
    expect(svg.querySelectorAll('circle')).toHaveLength(1);
    // Guards and message texts are drawn after the bars, so no bar covers them.
    const all = [...svg.querySelectorAll('*')], last = (q: string) => Math.max(...[...svg.querySelectorAll(q)].map(x => all.indexOf(x)));
    const guard = all.findIndex(x => x.textContent === '[逾期]' && x.tagName === 'text');
    expect(guard).toBeGreaterThan(last('rect'));
    expect(textVersion()).toEqual(describeModel(returning()));
    // Narrow screens show the text version instead (the rule is in the page's own style).
    expect(container.querySelector('.model-sequence-drawing svg') ?? container.querySelector('[class*="model-sequence-drawing"] svg')).toBe(svg);
    expect([...document.querySelectorAll('style')].map(s => s.textContent).join()).toContain('.model-sequence-drawing { display: none; }');
  });
  it('marks what breaks a rule in words, not only in colour', () => {
    render(<ModelDiagramExampleView example={sequenceExample({ diagram: changed(3, ['reply', '櫃台', '庫存', '可借']), shows: ['seq.reply'] })}/>);
    expect(textVersion()[3]).toMatch(/^3\. .*（違反：UML 的規定：回覆/);
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/借書/);
  });
  it('has a legend for every message and for fragments; an example plays only when it says so', async () => {
    render(<ModelLegend notation="sequence"/>);
    const legend = screen.getByRole('list', { name: /循序圖.*符號說明/ }).textContent!;
    for (const word of ['生命線', '參與者', '同步呼叫', '非同步訊息', '回覆', '建立訊息', 'alt', 'opt', 'loop', '守衛']) expect(legend).toContain(word);
    cleanup();
    render(<ModelDiagramExampleView example={sequenceExample()}/>);
    expect(screen.queryByText('依情境展開')).toBeNull();
    cleanup();
    render(<ModelDiagramExampleView example={sequenceExample({ play: true })}/>);
    await waitFor(() => expect(screen.getByRole('group', { name: '借書：依情境展開' })).toBeTruthy());
  });
  it('says in an exercise how messages and fragments are drawn and what is compared; a fixed class diagram stands beside', () => {
    render(<ModelExerciseView exercise={besideClasses()}/>);
    expect(screen.getByText(/循序圖的關係是訊息/).textContent).toContain('片段包住連續的幾則訊息');
    expect(modelExerciseNotice({ diagrams: [], exercises: [besideClasses()] })).toContain('訊息要看送出者、接收者與順序');
    expect(screen.getByRole('img', { name: /^圖書館的類別圖/ })).toBeTruthy();
    cleanup();
    render(<ModelExerciseView exercise={useCaseExercise()}/>);
    expect(screen.queryByText(/循序圖的關係是訊息/)).toBeNull();
  });
});

describe('other notations', () => {
  it('have their relationships, no messages, fragments or scenarios, and no style of a sequence diagram', () => {
    for (const e of [useCaseExercise(), classExercise()]) {
      render(<ModelEditor exercise={{ ...e, starter: e.solution }}/>);
      expect(screen.getByRole('button', { name: '新增關係' })).toBeTruthy();
      expect(screen.queryByText(/^訊息（|^片段（|依情境展開/)).toBeNull();
      cleanup();
    }
    render(<ModelDiagramExampleView example={classExample()}/>);
    expect(document.querySelector('.model-sequence-drawing')).toBeNull();
    expect(FRAGMENTS).toHaveLength(1);
  });
});
