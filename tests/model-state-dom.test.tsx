// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, modelExerciseNotice, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { machine } from '@/lib/model/build';
import { describeModel } from '@/lib/model/text';
import { MODEL_LIMITS, type ModelExercise } from '@/lib/model/types';
import { classExercise } from './support/class-fixture';
import { exercise as useCaseExercise } from './support/model-fixture';
import { sequenceExercise } from './support/sequence-fixture';
import { ACTIONS, activityExercise, EVENTS, FLOWS, handling, IGNORES, order, PARTITIONS, stateExample, stateExercise, STATES, TRANSITIONS, withTransition } from './support/state-fixture';

/*
 * MD5: the structured editor on state machines and activity diagrams (model-editor.tsx, model-editor-edges.tsx,
 * model-editor-state.tsx), the drawing and its state table (model-state-view.tsx), and the events the reader sends
 * (model-state-player.tsx). The references, built with the controls alone, pass.
 */
afterEach(cleanup);
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
const options = (name: string) => [...select(name).options].map(o => o.textContent);
const shown = (name: string) => select(name).selectedOptions[0]?.textContent;
function pick(name: string, text: string) {
  const s = select(name), list = [...s.options], option = list.find(o => o.textContent === text) ?? list.find(o => o.textContent!.startsWith(text));
  if (!option) throw new Error(`${name} has no option ${text}: ${list.map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const box = (name: string, within_: HTMLElement = document.body) => within(within_).getByRole('checkbox', { name }) as HTMLInputElement;
const status = () => screen.getByRole('status').textContent;
const said = () => document.querySelector('.visually-hidden[aria-live="polite"]')!.textContent;
const focused = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
const rows = () => [...within(screen.getByRole('list', { name: '圖上的關係' })).queryAllByRole('listitem')].map(li => li.querySelector('legend')!.textContent!);
const editor = (e: ModelExercise = stateExercise()) => render(<ModelEditor exercise={e}/>);
const from = (starter: ModelExercise['starter'], over: Partial<ModelExercise> = {}) => editor(stateExercise({ starter, ...over }));
const player = () => screen.getByRole('group', { name: /：逐一送出事件$/ });
const sent = () => within(player()).queryByRole('list', { name: '送出的事件' }) ? within(within(player()).getByRole('list', { name: '送出的事件' })).getAllByRole('listitem').map(li => li.textContent) : [];
const now = () => player().querySelector('p[aria-live="polite"]')!.textContent;
const send = (event: string) => fireEvent.click(within(within(player()).getByRole('group', { name: '送出一個事件' })).getByRole('button', { name: event }));
const named = () => [...screen.getAllByRole('combobox'), ...screen.getAllByRole('button')];
const KIND: Record<string, string> = { initial: '起始點', state: '狀態', final: '結束狀態' };
const who = (name: string) => `${KIND[STATES.find(([, n]) => n === name)![0]]}：${name}`;
function addTransition(a: string, b: string, text = '') {
  const [, event, guard, action] = /^([^[/]*?)\s*(?:\[(.+)\])?\s*(?:\/ (.+))?$/.exec(text)!;
  pick('新增關係：從', who(a)); pick('新增關係：到', who(b));
  pick('新增關係：事件', event || '（不寫事件）'); pick('新增關係：守衛', guard ?? '（不寫守衛）'); pick('新增關係：動作', action ?? '（不寫動作）');
  fireEvent.click(button('新增關係'));
}

describe('the references, built with the controls alone', () => {
  it('a state machine with guards, actions and ignored events passes every rule and requirement', () => {
    editor();
    for (const [kind, name] of STATES.slice(2)) { pick('新增元素的種類', KIND[kind]); pick('新增元素：詞庫中的詞', name); fireEvent.click(button('新增元素')); }
    for (const [a, b, text] of TRANSITIONS) addTransition(a, b, text);
    for (const [state, events] of IGNORES) for (const e of events) fireEvent.click(box(e, screen.getByRole('group', { name: `「${state}」忽略的事件` })));
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(order()));
  });
  it('an activity diagram with partitions passes every rule and requirement', () => {
    editor(activityExercise());
    const kinds: Record<string, string> = { initial: '起始點', action: '動作', decision: '決策', merge: '合併', fork: '分叉', join: '匯合', final: '終點' };
    for (const [kind, name, where] of ACTIONS.slice(2)) { pick('新增元素的種類', kinds[kind]); pick('新增元素：詞庫中的詞', name); pick('新增元素的位置', `在泳道「${where}」內`); fireEvent.click(button('新增元素')); }
    const at = (name: string) => `${kinds[ACTIONS.find(([, n]) => n === name)![0]]}：${name}`;
    for (const [a, b, guard] of FLOWS) { pick('新增關係：從', at(a)); pick('新增關係：到', at(b)); pick('新增關係：守衛', guard ?? '（不寫守衛）'); fireEvent.click(button('新增關係')); }
    fireEvent.click(button('檢查'));
    expect(status()).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(handling()));
    // An activity diagram has no events to send, and its flows no actions.
    expect(screen.queryByText('逐一送出事件')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(options('新增元素的種類')).toEqual(expect.arrayContaining(['泳道']));
    expect(PARTITIONS).toHaveLength(3);
  });
});

describe('every control is native and named', () => {
  it('names each select, checkbox and button, each differently', () => {
    from(order());
    expect(screen.getAllByRole('heading', { level: 4 }).map(h => h.textContent)).toEqual(expect.arrayContaining(['元素（7）', '關係（8）', '逐一送出事件']));
    for (const c of [...named(), ...screen.getAllByRole('checkbox')]) expect(c.getAttribute('aria-label') || c.textContent || c.closest('label')?.textContent, c.outerHTML.slice(0, 120)).toBeTruthy();
    const names = named().map(c => c.getAttribute('aria-label')).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
    expect(document.querySelector('input:not([type="checkbox"]), canvas, [draggable="true"]')).toBeNull();
    expect(rows()).toEqual(['轉移：「開始」 → 「購物中」', '轉移：「購物中」 → 「購物中」（事件：加入商品；動作：重算總額）', '轉移：「購物中」 → 「待付款」（事件：結帳；守衛：有商品）', '轉移：「待付款」 → 「已付款」（事件：付款；守衛：金額正確；動作：寄出收據）',
      '轉移：「待付款」 → 「購物中」（事件：加入商品）', '轉移：「待付款」 → 「取消」（事件：取消訂單）', '轉移：「已付款」 → 「已出貨」（事件：出貨）', '轉移：「已出貨」 → 「結案」（事件：送達）']);
  });
  it('tells apart the transitions between the same two states', () => {
    from(machine({ nodes: STATES.slice(0, 3), transitions: [['開始', '購物中'], ['購物中', '待付款', '結帳 [有商品]'], ['購物中', '待付款', '付款']] }));
    expect(select('「購物中」 → 「待付款」（第 1 條）的事件').value).toBe('結帳');
    expect(select('「購物中」 → 「待付款」（第 2 條）的事件').value).toBe('付款');
    fireEvent.click(button('刪除關係：「購物中」 → 「待付款」（第 1 條）'));
    expect(select('「購物中」 → 「待付款」的事件').value).toBe('付款');
    const names = named().map(c => c.getAttribute('aria-label')).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
  });
  it('offers guards, actions and ignored events only where the exercise has them', () => {
    from(order(), { guards: undefined, actions: undefined, rules: undefined });
    expect(screen.queryByRole('combobox', { name: /守衛|動作/ })).toBeNull();
    expect(screen.queryByRole('group', { name: /忽略的事件/ })).toBeNull();
    cleanup();
    for (const e of [useCaseExercise(), classExercise(), sequenceExercise(), activityExercise()]) {
      render(<ModelEditor exercise={{ ...e, starter: e.solution }}/>);
      expect(screen.queryByRole('combobox', { name: /的動作$|：動作$/ })).toBeNull();
      expect(screen.queryByText('逐一送出事件')).toBeNull();
      cleanup();
    }
  });
});

describe('transitions', () => {
  it('may lead back to the same state, never into the start or out of the end; what is written is said', () => {
    editor();
    expect(options('新增關係：從')).toEqual([who('開始'), who('購物中')]);
    expect(options('新增關係：到')).toEqual([who('購物中')]);
    pick('新增關係：從', who('購物中'));
    expect(options('新增關係：到')).toEqual([who('購物中')]);
    addTransition('購物中', '購物中', '加入商品 / 重算總額');
    expect([said(), focused()]).toEqual(['已新增轉移：「購物中」 → 「購物中」（事件：加入商品；動作：重算總額）。', '「購物中」 → 「購物中」的事件']);
    // The form keeps the event's select and clears the guard and the action.
    expect([shown('新增關係：守衛'), shown('新增關係：動作')]).toEqual(['（不寫守衛）', '（不寫動作）']);
    expect(screen.queryByRole('button', { name: /^反轉方向/ })).toBeNull();
  });
  it('change their event, guard and action one at a time, keeping the rest and the focus', () => {
    from(order());
    const pay = '「待付款」 → 「已付款」';
    pick(`${pay}的守衛`, '有商品');
    expect([said(), focused(), rows()[3]]).toEqual([`${pay}的守衛：有商品。`, `${pay}的守衛`, `轉移：${pay}（事件：付款；守衛：有商品；動作：寄出收據）`]);
    pick(`${pay}的動作`, '（不寫動作）');
    expect([said(), focused(), rows()[3]]).toEqual([`${pay}不寫動作。`, `${pay}的動作`, `轉移：${pay}（事件：付款；守衛：有商品）`]);
    pick(`${pay}的事件`, '出貨');
    expect([said(), focused(), rows()[3]]).toEqual([`${pay}的事件：出貨。`, `${pay}的事件`, `轉移：${pay}（事件：出貨；守衛：有商品）`]);
    fireEvent.click(button('復原上一步'));
    expect(rows()[3]).toContain('事件：付款');
    fireEvent.click(button(`反轉方向：${pay}`));
    expect(rows()[3]).toBe('轉移：「已付款」 → 「待付款」（事件：付款；守衛：有商品）');
  });
});

describe('the events a state ignores', () => {
  const at = (state: string) => screen.getByRole('group', { name: `「${state}」忽略的事件` });
  it('are checkboxes in the state\'s row, one per event; only states have them', () => {
    from(order());
    expect(within(at('購物中')).getAllByRole('checkbox').map(c => c.closest('label')!.textContent)).toEqual(EVENTS);
    expect(within(at('購物中')).getAllByRole('checkbox').map(c => (c as HTMLInputElement).checked)).toEqual([false, false, true, true, true, true]);
    expect(screen.queryByRole('group', { name: /「(開始|結案|取消)」忽略的事件/ })).toBeNull();
    fireEvent.click(box('付款', at('購物中')));
    expect([said(), box('付款', at('購物中')).checked]).toEqual(['「購物中」不再忽略「付款」。', false]);
    fireEvent.click(box('付款', at('購物中')));
    expect(said()).toBe('「購物中」現在忽略「付款」。');
    fireEvent.click(button('檢查'));
    expect(status()).toContain('全部通過');
  });
  it('go with their state', () => {
    from(order());
    fireEvent.click(button('刪除元素：已付款'));
    expect(said()).toBe('已刪除狀態「已付款」與它的 2 條轉移。');
    expect(textVersion().join()).not.toContain('已付款');
    fireEvent.click(button('檢查'));
    expect(status()).toMatch(/^還有 \d+ 項不符合/);
  });
});

describe('檢查', () => {
  it('says which event was refused, and nothing of a hidden sequence but that it failed', () => {
    from(withTransition(3, ['購物中', '待付款', '結帳']));
    fireEvent.click(button('檢查'));
    const results = within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').map(li => li.textContent!);
    const hidden = results.find(t => t.includes('沒有公開的事件序列'))!;
    expect(hidden).toContain('有一組沒有公開的事件序列');
    expect(hidden).not.toMatch(/加入商品|結帳/);
    expect(results.find(t => t.includes('本課的規則：每個狀態'))).toBeTruthy();
    cleanup();
    from(withTransition(4, ['待付款', '已付款', '付款 / 寄出收據']));
    fireEvent.click(button('檢查'));
    expect(screen.getByText('依序收到「結帳」（「有商品」成立） → 「付款」，第 2 個事件「付款」應該被拒絕，你的圖卻接受了它。')).toBeTruthy();
  });
  it('marks the transitions that break a rule, beside them and in the text version', () => {
    from(machine({ nodes: STATES.slice(0, 3), transitions: [['開始', '購物中'], ['購物中', '待付款']] }));
    fireEvent.click(button('檢查'));
    expect(within(screen.getByRole('group', { name: '轉移：「購物中」 → 「待付款」' })).getByText(/^違反：本課的規則：/)).toBeTruthy();
    expect(textVersion().find(t => t!.includes('沒有寫事件'))).toMatch(/（違反：本課的規則：.*）$/);
  });
});

describe('sending events', () => {
  const play = (diagram = order()) => render(<ModelEditor play={diagram} title="訂單"/>);
  it('takes one at a time, with the guards that hold, and says what each did', () => {
    play();
    expect(player().getAttribute('aria-label')).toBe('訂單：逐一送出事件');
    expect(now()).toBe('還沒有送出事件。現在在狀態「購物中」。');
    expect(within(screen.getByRole('group', { name: '送出一個事件' })).getAllByRole('button').map(b => b.textContent)).toEqual(EVENTS);
    send('結帳');
    expect(now()).toBe('第 1 個事件：在「購物中」收到「結帳」：被拒絕，有轉移在等這個事件，但守衛不成立，留在原來的狀態。現在在狀態「購物中」。');
    fireEvent.click(box('[有商品]'));
    send('結帳');
    expect(now()).toBe('第 2 個事件：在「購物中」收到「結帳」（「有商品」成立）：換到「待付款」。現在在狀態「待付款」。');
    send('取消訂單'); send('加入商品');
    expect(now()).toBe('第 4 個事件：在「取消」收到「加入商品」（「有商品」成立）：被拒絕，已經到了結束狀態，留在原來的狀態。現在在結束狀態「取消」。');
    expect(sent()).toHaveLength(4);
    expect(sent()[2]).toBe('在「待付款」收到「取消訂單」（「有商品」成立）：換到「取消」。');
    // Which guards hold was fixed when each event was sent.
    fireEvent.click(box('[有商品]'));
    expect(sent()[1]).toContain('「有商品」成立');
  });
  it('takes the last one back, or starts again', () => {
    play();
    send('加入商品'); send('出貨');
    expect(sent()).toEqual(['在「購物中」收到「加入商品」：留在原來的狀態，並執行「重算總額」。', '在「購物中」收到「出貨」：圖上寫明這個狀態忽略它，留在原來的狀態。']);
    fireEvent.click(button('收回上一個事件'));
    expect(sent()).toHaveLength(1);
    fireEvent.click(button('重新開始'));
    expect([sent(), now()]).toEqual([[], '還沒有送出事件。現在在狀態「購物中」。']);
    fireEvent.click(button('收回上一個事件'));
    expect(sent()).toEqual([]);
  });
  it('stops taking events at the limit, and says that being refused is this site\'s word', () => {
    play();
    for (let i = 0; i < MODEL_LIMITS.play; i++) send('加入商品');
    expect(within(screen.getByRole('group', { name: '送出一個事件' })).getAllByRole('button').every(b => (b as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByText(`最多送出 ${MODEL_LIMITS.play} 個事件；按「重新開始」可以再試一次。`)).toBeTruthy();
    expect(screen.getByText(/「被拒絕」是本站的說法：UML 本身會直接略過/)).toBeTruthy();
    fireEvent.click(button('收回上一個事件'));
    expect(screen.queryByText(/^最多送出/)).toBeNull();
  });
  it('follows the learner\'s own diagram: the same events, replayed on what it is now', () => {
    editor();
    expect(player().textContent).toContain('圖上還沒有起始點指出一開始在哪個狀態，還不能送出事件。');
    addTransition('開始', '購物中');
    expect(within(player()).getByRole('group', { name: '送出一個事件' })).toBeTruthy();
    send('加入商品');
    expect(sent()[0]).toContain('沒有轉移在等這個事件');
    addTransition('購物中', '購物中', '加入商品');
    expect(sent()).toEqual(['在「購物中」收到「加入商品」：留在原來的狀態。']);
    expect(player().getAttribute('aria-label')).toBe('你的狀態圖：逐一送出事件');
  });
  it('has nothing to send when no transition has an event', () => {
    play(machine({ nodes: STATES.slice(0, 2), transitions: [['開始', '購物中']] }));
    expect(player().textContent).toContain('圖上的轉移還沒有寫事件，沒有事件可以送出。');
  });
});

describe('the drawing and the lesson parts', () => {
  it('draws each kind with its own shape, and the texts of the transitions', () => {
    render(<ModelDiagramView diagram={order()} title="訂單"/>);
    const svg = screen.getByRole('img', { name: /^訂單/ }), words = [...svg.querySelectorAll('text')].map(t => t.textContent);
    expect(words).toEqual(expect.arrayContaining(['購物中', '加入商品 / 重算總額', '結帳 [有商品]', '付款 [金額正確] / 寄出收據', '取消訂單']));
    expect(textVersion()).toEqual(describeModel(order()));
    cleanup();
    render(<ModelDiagramView diagram={handling()} title="處理訂單"/>);
    const drawn = [...screen.getByRole('img', { name: /^處理訂單/ }).querySelectorAll('text')].map(t => t.textContent);
    expect(drawn).toEqual(expect.arrayContaining([...PARTITIONS, '送出訂單', '[庫存足夠]', '[else]']));
    expect(screen.queryByRole('table')).toBeNull();
  });
  it('has the state table of a state machine, its cells saying where each event leads', () => {
    render(<ModelDiagramView diagram={order()} title="訂單"/>);
    const table = within(screen.getByRole('region', { name: '訂單的狀態表（可左右捲動）' })).getByRole('table');
    expect(within(table).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['狀態', ...EVENTS]);
    expect(within(table).getAllByRole('rowheader').map(h => h.textContent)).toEqual(['購物中', '待付款', '已付款', '已出貨']);
    const cells = within(within(table).getAllByRole('row')[2]).getAllByRole('cell').map(c => c.textContent);
    expect(cells).toEqual(['→ 購物中', '忽略', '[金額正確] → 已付款 / 寄出收據', '忽略', '忽略', '→ 取消']);
    cleanup();
    render(<ModelDiagramView diagram={machine({ nodes: STATES.slice(0, 2), transitions: [['開始', '購物中']] })} title="x"/>);
    expect(screen.queryByRole('table')).toBeNull();
  });
  it('has legends in words, and an example plays only when it says so', async () => {
    for (const [notation, all] of [['state', ['起始點', '結束狀態', '狀態', '轉移', '事件 [守衛] / 動作']], ['activity', ['起始點', '終點', '動作', '決策', '合併', '分叉', '匯合', '泳道', '控制流', '守衛']]] as const) {
      render(<ModelLegend notation={notation}/>);
      const legend = screen.getByRole('list', { name: /符號說明/ }).textContent!;
      for (const word of all) expect(legend).toContain(word);
      cleanup();
    }
    render(<ModelDiagramExampleView example={stateExample({ play: undefined })}/>);
    expect(screen.queryByText('逐一送出事件')).toBeNull();
    cleanup();
    render(<ModelDiagramExampleView example={stateExample()}/>);
    await waitFor(() => expect(screen.getByRole('group', { name: '訂單：逐一送出事件' })).toBeTruthy());
  });
  it('says in an exercise how transitions and flows are written and what is compared', () => {
    render(<ModelExerciseView exercise={stateExercise()}/>);
    expect(screen.getByText(/事件 \[守衛\] \/ 動作/).textContent).toBeTruthy();
    expect(modelExerciseNotice({ diagrams: [], exercises: [stateExercise()] })).toContain('轉移');
    expect(modelExerciseNotice({ diagrams: [], exercises: [activityExercise()] })).toContain('控制流');
  });
});
