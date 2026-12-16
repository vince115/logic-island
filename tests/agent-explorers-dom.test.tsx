// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { AgentExerciseView } from '@/components/curriculum/agent-lesson';
import { CallsExplorerView } from '@/components/curriculum/calls-explorer';
import { ChoicesExplorerView } from '@/components/curriculum/choice-explorer';
import { StoreExplorerView } from '@/components/curriculum/store-explorer';
import { TrimExplorerView } from '@/components/curriculum/trim-explorer';
import { PatternExplorerView } from '@/components/curriculum/pattern-explorer';
import { PlanExplorerView } from '@/components/curriculum/plan-explorer';
import { LoopExplorerView } from '@/components/curriculum/loop-explorer';
import { RepeatsExplorerView } from '@/components/curriculum/repeats-explorer';
import { RunExplorerView } from '@/components/curriculum/run-explorer';
import type { AgentExercise } from '@/lib/agent/lesson';
import { CENTRE, CHAIN, LIBRARY, LOOPS, OUTPUT, PLAN, SHOP, STORE, TOOLBOX, TRIM, VOTE } from './support/agent-fixture';

/* AG-1: what a learner can do with the agent explorers and their exercise box, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const steps = (c: HTMLElement) => [...c.querySelectorAll('ol > li')].map(li => li.textContent!);
/** Every setting, changed alone, goes back with the reset. */
const resets = (c: HTMLElement) => {
  const start = c.innerHTML;
  for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter(g => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
    press(group, name); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML, `${group} ${name}`).toBe(start);
  }
};

describe('one run, by a fixed flow or by an agent', () => {
  it('says what happened, who did each step, and that the tables decide', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    expect(c.textContent).toContain('不是真的模型'); expect(c.textContent).toContain('不能證明哪一種做法比較好');
    expect(live(c)).toBe('fixed，「on the shelf」：有做到。結束的原因：走完固定步驟。問模型 1 次，用工具 2 次，共 55 個 token、4 秒。');
    expect(steps(c).map(s => s.split('：')[0])).toEqual(['模型', '工具', '工具']); expect(steps(c)[1]).toContain('find_book(title=A)'); expect(steps(c)[1]).toContain('流程寫好要用');
    expect(c.textContent).toContain('「holds」多了一列（holds1）：book：b1，reader：r1，open：是'); expect(c.textContent).toContain('不是看模型怎麼說');
  });
  it('another case and another way are other runs', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    press('讀者的要求', 'elsewhere'); expect(live(c)).toContain('沒有做到。結束的原因：固定步驟沒寫到這種情況'); expect(steps(c).at(-2)).toContain('拒絕：not here'); expect(steps(c).at(-1)).toContain('你的程式'); expect(c.textContent).toContain('沒有任何改變');
    press('誰決定下一步', 'Agent 自己決定'); expect(live(c)).toContain('有做到。結束的原因：模型說做完了'); expect(steps(c)[1]).toContain('模型決定要用'); expect(c.textContent).toContain('「books」改了一列（b2）');
    press('讀者的要求', 'no such title'); expect(steps(c)[1]).toContain('什麼都沒找到');
    expect(within(screen.getByRole('table')).getAllByRole('row').at(-1)!.textContent).toBe('做到幾種124');
  });
  it('walks through the steps, and starts whole again with another case', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    expect((button('下一步') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button('從第一步看')); expect(steps(c)).toHaveLength(1); expect(live(c)).toBe('第 1 步，共 3 步。輪到：模型。'); expect((button('上一步') as HTMLButtonElement).disabled).toBe(true); expect(c.textContent).not.toContain('資料表最後的改變');
    fireEvent.click(button('下一步')); expect(steps(c)).toHaveLength(2); expect(live(c)).toContain('輪到：工具'); fireEvent.click(button('上一步')); expect(steps(c)).toHaveLength(1);
    fireEvent.click(button('全部顯示')); expect(steps(c)).toHaveLength(3); expect(live(c)).toContain('有做到');
    fireEvent.click(button('從第一步看')); press('讀者的要求', 'blocked'); expect(steps(c)).toHaveLength(4);
  });
  it('goes back to the start', () => { const c = render(<RunExplorerView explorer={LIBRARY}/>).container, start = c.innerHTML; resets(c); fireEvent.click(button('從第一步看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start); });
});
describe('many answers and their majority', () => {
  it('tells the chance, the cost and the comparison with one answer', () => {
    const c = render(<RepeatsExplorerView explorer={VOTE}/>).container; expect(live(c)).toBe('問 1 次，取最多的答案：答對的機率是 60.0%，用 300 個 token。只問一次，就是原本的機率。');
    press('問幾次', '5 次'); expect(live(c)).toBe('問 5 次，取最多的答案：答對的機率是 68.3%，用 1,500 個 token。和只問一次比，多 8.3 個百分點，token 是 5 倍。');
    press('每次答對的機率', '40.0%'); expect(live(c)).toContain('少 8.3 個百分點'); press('每次都犯同一個錯（或都對）的情形', '100.0%'); expect(live(c)).toContain('幾乎一樣');
    const rows = within(screen.getAllByRole('table')[1]).getAllByRole('row').map(r => r.textContent); expect(rows).toHaveLength(7); expect(rows[1]).toBe('0 次60.0%錯'); expect(rows[6]).toBe('5 次40.0%對');
  });
  it('goes back to the start', () => { resets(render(<RepeatsExplorerView explorer={VOTE}/>).container); });
});
describe('a chain of reasoning', () => {
  it('lets the learner look first, then tells what is wrong with each step', () => {
    const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container; expect(live(c)).toBe('B的答案：136。它說：「s」先自己找找看哪裡不對，再按「檢查每一步」。'); expect(steps(c).join()).not.toMatch(/算錯|對$/);
    fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('第 5 步有錯：算錯。'); expect(steps(c)[4]).toBe('all days：15 × 12 = 170 算錯'); expect(steps(c)[6]).toContain('用了前面錯的數字');
    press('看哪一份回答', 'C'); expect(live(c)).toContain('先自己找找看'); fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('第 4 步有錯：題目沒有這個數字。沒有用到：days。');
  });
  it('a calculator mends a wrong sum, not a number left out', () => {
    const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container; fireEvent.click(button('檢查每一步')); press('誰做計算', '交給計算工具'); expect(live(c)).toContain('144'); expect(live(c)).toContain('每一步都對');
    press('看哪一份回答', 'D'); fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('D的答案：180'); expect(live(c)).toContain('沒有用到：member。');
  });
  it('goes back to the start', () => { const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container, start = c.innerHTML; resets(c); fireEvent.click(button('檢查每一步')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start); });
});
describe('an exercise', () => {
  const words = { title: 'T', statement: 'S', hints: ['H'], explanation: 'E' }, query = { of: 'run-models', explorer: 'r', way: 'agent', case: 'a' } as const;
  const table: AgentExercise = { ...words, id: 't', kind: 'table', blanks: [{ id: 'n', label: '幾次', query, answer: 3 }, { id: 'w', label: '誰做的', query, answer: '工具', options: ['模型', '工具'] }], mistakes: [{ answer: { n: '2' }, why: 'W' }] };
  const sort: AgentExercise = { ...words, id: 's', kind: 'classify', categories: ['流程', 'Agent'], items: [{ id: 'a', text: '甲', answer: 0, why: '固定' }, { id: 'b', text: '乙', answer: 1, why: '不固定' }], mistakes: [{ answer: { a: '1' }, why: 'W' }] };
  it('is filled in by a number and a menu, and says what is wrong without the answer', () => {
    const c = render(<AgentExerciseBox exercise={table}/>).container; fireEvent.click(button('檢查答案')); expect(live(c)).toContain('還沒有填「幾次」。');
    fireEvent.change(screen.getByLabelText('幾次'), { target: { value: '2' } }); expect(live(c)).toBe(''); fireEvent.change(screen.getByLabelText('誰做的'), { target: { value: '工具' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('「幾次」不對'); expect(live(c)).not.toContain('3');
    fireEvent.change(screen.getByLabelText('幾次'), { target: { value: '3' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。'); fireEvent.click(button('清除')); expect((screen.getByLabelText('幾次') as HTMLInputElement).value).toBe('');
  });
  it('sorts things into categories', () => {
    const c = render(<AgentExerciseBox exercise={sort}/>).container; fireEvent.change(screen.getByLabelText('甲'), { target: { value: '1' } }); fireEvent.change(screen.getByLabelText('乙'), { target: { value: '1' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('「甲」的分類不對。');
    fireEvent.change(screen.getByLabelText('甲'), { target: { value: '0' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。');
  });
  it('the reference answer gives a reason for each item', () => { const c = render(<AgentExerciseView exercise={sort}/>).container; expect(c.textContent).toContain('甲：流程。固定'); expect(c.textContent).toContain('乙：Agent。不固定'); });
});

describe('AG-2: a conversation with tools', () => {
  it('shows each request under its id, the results as they come back, and what it took', () => {
    const c = render(<CallsExplorerView explorer={CENTRE}/>).container; expect(c.textContent).toContain('不是真的模型');
    expect(live(c)).toBe('「two questions」：有做到。結束的原因：模型回答了使用者。模型回答 2 次，執行工具 2 次，擋下 0 個請求，共 7 秒。');
    expect(steps(c).map(s => s.split('：')[0])).toEqual(['使用者', '模型', '你的程式', '模型']); expect(steps(c)[1]).toContain('call_1 find_class(day=sat)'); expect(steps(c)[2]).toMatch(/call_2：完成，第 1 秒.*call_1：完成，第 3 秒/);
    press('同一輪的請求', '一個接一個'); expect(steps(c)[2]).toMatch(/call_1：完成，第 3 秒.*call_2：完成，第 4 秒/); expect(live(c)).toContain('共 8 秒');
  });
  it('each switch does what it says', () => {
    const c = render(<CallsExplorerView explorer={CENTRE}/>).container; press('使用者說', 'bring'); expect(steps(c)[1]).toContain('這句話沒有查過資料'); expect(live(c)).toContain('沒有做到'); press('第一次回答能不能用工具', '一定要用工具（any）'); expect(steps(c)[1]).toContain('read_rules'); expect(live(c)).toContain('有做到'); press('第一次回答能不能用工具', '不給工具（none）'); expect(steps(c).at(-1)).toContain('cannot look');
    fireEvent.click(button('恢復預設設定')); press('使用者說', 'many'); expect(steps(c)[2]).toContain('call_1：沒有執行。people：不能大於 6'); expect(c.textContent).toContain('沒有任何改變'); press('執行前檢查參數', '不檢查'); expect(c.textContent).toContain('「signed」多了一列（signed1）：course：c1，people：12'); expect(live(c)).toContain('沒有做到');
    fireEvent.click(button('恢復預設設定')); press('使用者說', 'full'); expect(steps(c)[2]).toContain('工具失敗，第 1 秒。it is full'); press('工具出錯時', '程式停止'); expect(live(c)).toContain('結束的原因：程式遇到錯誤就停了'); expect(steps(c)).toHaveLength(3);
  });
  it('offers only the switches of the lesson, and lists the tools as the model gets them', () => {
    const c = render(<CallsExplorerView explorer={{ ...CENTRE, switches: ['check'] }}/>).container; expect(screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter(Boolean)).toEqual(['使用者說', '執行前檢查參數']);
    expect(c.querySelector('details')!.textContent).toContain('sign_up：signs upcourse：文字，必填people：整數，必填，1 到 6'); expect(c.querySelector('details')!.textContent).toContain('day：文字，必填，只能是 "sat"、"sun"、"mon"');
  });
  it('walks through the steps and goes back to the start', () => {
    const c = render(<CallsExplorerView explorer={CENTRE}/>).container, start = c.innerHTML; fireEvent.click(button('從第一步看')); expect(steps(c)).toHaveLength(1); expect(live(c)).toBe('第 1 步，共 4 步。輪到：使用者。'); expect(c.textContent).not.toContain('資料表最後的改變'); fireEvent.click(button('下一步')); expect(live(c)).toContain('輪到：模型'); fireEvent.click(button('全部顯示')); expect(c.innerHTML).toBe(start); resets(c);
  });
});
describe('AG-2: which tool is taken', () => {
  it('says which one and whether it is right, for each request, and how many', () => {
    const c = render(<ChoicesExplorerView explorer={TOOLBOX}/>).container; expect(c.textContent).toContain('真的模型會讀整段說明'); expect(live(c)).toBe('選對 1／2 個要求。名稱和說明共 43 個字。');
    expect(steps(c)[0]).toBe('「find me a class」→ join（0.55）。選錯。第二名：handle（0.00）。'); press('「the finder」的寫法', 'clear'); expect(live(c)).toContain('選對 2／2'); expect(steps(c)[0]).toContain('→ search_class'); expect(steps(c)[0]).toContain('選對。第二名：join');
    press('「the finder」的寫法', 'the same'); expect(steps(c)[1]).toContain('分不出來：run 和 join 一樣像。'); press('工具組', 'one'); expect(screen.queryByRole('group', { name: '「the finder」的寫法' })).toBeNull(); expect(steps(c)[0]).toBe('「find me a class」→ class（0.84）。選對。');
  });
  it('goes back to the start', () => { resets(render(<ChoicesExplorerView explorer={TOOLBOX}/>).container); });
});
describe('AG-2: what a tool gives back', () => {
  it('counts the tokens, and says which questions are answered and what is missing', () => {
    const c = render(<ChoicesExplorerView explorer={OUTPUT}/>).container, start = c.innerHTML; expect(live(c)).toBe('一次回傳 40 筆，共 960 個 token。做得到 2／3 件事。'); expect(c.textContent).toContain('sign me up：做不到，缺少 code。'); expect(c.textContent).toContain('{"name": "pottery", "uuid": "7f3a"}');
    fireEvent.click(screen.getByRole('checkbox', { name: /uuid/ })); fireEvent.click(screen.getByRole('checkbox', { name: /code/ })); press('最多回傳幾筆', '5 筆'); expect(live(c)).toBe('一次回傳 5 筆，共 30 個 token。做得到 2／3 件事。'); expect(c.textContent).toContain('how many：做不到，要看到全部 40 筆。');
    fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
});
describe('AG-2: a design exercise', () => {
  const words = { title: 'T', statement: 'S', hints: ['H'], explanation: 'E' };
  it('a wording for each tool, tried out on the requests', () => {
    const e: AgentExercise = { ...words, id: 'd', kind: 'design', task: { of: 'choice', data: TOOLBOX, set: 'small', long: 60 }, answer: { find: 'clear', join: 'clear' }, mistakes: [{ answer: { find: 'vague', join: 'clear' }, why: 'W' }] };
    const c = render(<AgentExerciseBox exercise={e}/>).container; expect(c.textContent).toContain('find me a class'); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('還沒有選「the finder」的寫法。');
    fireEvent.click(screen.getByRole('radio', { name: /handles things/ })); fireEvent.click(within(screen.getByRole('group', { name: 'the other' })).getByRole('radio')); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('「find me a class」選到的工具做不了這件事。'); fireEvent.click(screen.getByRole('radio', { name: /find a class/ })); expect(live(c)).toBe(''); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。');
    cleanup(); expect(render(<AgentExerciseView exercise={e}/>).container.textContent).toContain('the finder：search_class：find a class');
  });
  it('the fields of an answer, tried out on the questions', () => {
    const e: AgentExercise = { ...words, id: 'd', kind: 'design', task: { of: 'output', data: { ...OUTPUT, questions: OUTPUT.questions.slice(0, 2) }, tokens: 40 }, answer: { name: 'yes', uuid: 'no', code: 'yes', rows: '5' }, mistakes: [{ answer: { name: 'yes', uuid: 'yes', code: 'yes', rows: '40' }, why: 'W' }] };
    const c = render(<AgentExerciseBox exercise={e}/>).container; for (const [label, value] of [[/^name/, 'yes'], [/^uuid/, 'yes'], [/^code/, 'yes'], [/最多回傳/, '5']] as const) fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(button('檢查答案')); expect(live(c)).toContain('一次回傳 130 個 token，超過 40 個。'); fireEvent.change(screen.getByLabelText(/^uuid/), { target: { value: 'no' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。');
  });
});

describe('AG-3: thinking, acting and looking in turns', () => {
  it('shows each round in three parts, why it ended and what it took', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container; expect(c.textContent).toContain('不是真的模型');
    press('改正哪一輪', '第 1 輪'); expect(steps(c)).toHaveLength(3); expect(steps(c)[0]).toContain('思考：where is it'); expect(steps(c)[0]).toContain('行動：find_place(name=zoo)'); expect(steps(c)[0]).toContain('觀察：name：zoo，town：east'); expect(steps(c)[2]).toContain('回答：「this one」');
    expect(live(c)).toContain('「sky」：有做到。結束的原因：模型給了答案。'); expect(live(c)).toContain('問模型 3 次，用工具 2 次，共 920 個 token、9 秒');
  });
  it('says whether putting a round right does anything', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container; expect(live(c)).toContain('沒有做到'); expect(steps(c)).toHaveLength(2);
    press('改正哪一輪', '第 2 輪'); expect(live(c)).toContain('第 2 輪本來就沒有走錯'); press('改正哪一輪', '第 1 輪'); expect(live(c)).toContain('第 1 輪原本想的是「it is in the west」，已經改正'); expect(live(c)).toContain('有做到');
  });
  it('asked once there are no tools and nothing to stop', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container; press('怎麼問', '只問一次，不給工具'); expect(steps(c)).toHaveLength(1); expect(steps(c)[0]).toContain('sun, I think'); expect(live(c)).toContain('問模型 1 次，用工具 0 次，共 90 個 token');
    for (const name of ['最多問模型幾次', '重複偵測', '說做完的時候', '改正哪一輪']) expect(screen.queryByRole('group', { name })).toBeNull();
  });
  it('each limit does what it says', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container; press('問題', 'lost'); expect(live(c)).toContain('到達次數上限'); expect(steps(c)).toHaveLength(4); press('最多問模型幾次', '8 次'); expect(steps(c)).toHaveLength(8);
    press('重複偵測', '和上一次比'); expect(steps(c)).toHaveLength(2); expect(live(c)).toContain('做了重複的事');
    press('問題', 'lend'); expect(live(c)).toContain('沒有做到'); press('說做完的時候', '先查資料表'); expect(live(c)).toContain('有做到'); expect(steps(c)[0]).toContain('你的程式：nothing is lent yet'); expect(c.textContent).toContain('「lent」多了一列');
  });
  it('shows the messages that are kept, each result under the id of its request', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container; press('改正哪一輪', '第 1 輪'); const rows = [...c.querySelectorAll('table tbody tr')].map(r => [...r.children].map(d => d.textContent));
    expect(rows.map(r => r.slice(0, 3))).toEqual([['1', '使用者', ''], ['2', '模型', 'call_1'], ['3', '工具', 'call_1'], ['4', '模型', 'call_2'], ['5', '工具', 'call_2'], ['6', '模型', '']]); cleanup();
    expect(render(<LoopExplorerView explorer={{ ...LOOPS, messages: undefined }}/>).container.querySelector('table')).toBeNull();
  });
  it('walks through the rounds and goes back to the start', () => {
    const c = render(<LoopExplorerView explorer={LOOPS}/>).container, start = c.innerHTML; resets(c); press('改正哪一輪', '第 1 輪'); fireEvent.click(button('從第一輪看')); expect(steps(c)).toHaveLength(1); expect(live(c)).toBe('第 1 輪，共 3 輪。'); expect(live(c)).not.toContain('有做到');
    fireEvent.click(button('下一輪')); expect(steps(c)).toHaveLength(2); fireEvent.click(button('下一輪')); expect(live(c)).toContain('有做到'); fireEvent.click(button('上一輪')); expect(steps(c)).toHaveLength(2); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('a round that is no longer there is not put right', () => { render(<LoopExplorerView explorer={LOOPS}/>); press('問題', 'lost'); press('改正哪一輪', '第 4 輪'); press('問題', 'sky'); expect(within(screen.getByRole('group', { name: '改正哪一輪' })).getByRole('button', { name: '不改' }).getAttribute('aria-pressed')).toBe('true'); });
});
describe('PlanExplorerView', () => {
  const items = (c: HTMLElement) => [...c.querySelectorAll('[data-agent-explorer] > ul > li')].map(l => l.textContent), rows = (c: HTMLElement) => [...c.querySelectorAll('table tbody tr')].map(r => [...r.children].map(d => d.textContent).join(' | '));
  it('shows the whole run: the list, what happened when, and what it took', () => {
    const c = render(<PlanExplorerView explorer={PLAN}/>).container; expect(c.textContent).toContain('真的模型不一定找得到最好的計畫'); expect(items(c)).toEqual(['完成：do a', '完成：do b', '完成：do c', '完成：do e']); expect(rows(c)).toHaveLength(4); expect(rows(c)[0]).toContain('1 | 0–2 | 模型 | 寫出計畫：do a → do b → do c → do e。'); expect(rows(c)[1]).toBe('2 | 2–22 | 工具 | do a：完成do b：完成'); expect(live(c)).toContain('問模型 1 次，動手 4 次，共 260 個 token、62 秒');
  });
  it('a failure, a new plan and what was done for nothing', () => {
    const c = render(<PlanExplorerView explorer={PLAN}/>).container; press('狀況', 'gone'); expect(live(c)).toContain('有一步失敗，程式停下來'); press('有一步失敗時', '重新規劃'); expect(items(c)).toEqual(['完成：do a', '完成：do b', '失敗：do c', '完成：do d', '完成：do e']); expect(rows(c)[2]).toContain('do c：失敗。「closed」'); expect(live(c)).toContain('做了卻沒有用到：「do a」。'); press('狀況', 'never'); expect(rows(c).at(-1)).toContain('重新規劃：沒有別的辦法了。');
  });
  it('a job that the new plan does without is said so, and no longer counted', () => {
    const c = render(<PlanExplorerView explorer={{ ...PLAN, settings: { ...PLAN.settings, fail: 'replan' }, case: 'gone', cases: PLAN.cases.map(k => k.id === 'gone' ? { ...k, trouble: [{ job: 'a', kind: 'gone', error: 'closed' }] } : k) }}/>).container;
    fireEvent.click(button('上一步')); expect(items(c)).toContain('不用做了：do c'); expect(live(c)).toContain('清單上共 4 件'); expect(items(c)).toHaveLength(5);
  });
  it('one case needs no choice', () => { render(<PlanExplorerView explorer={{ ...PLAN, cases: PLAN.cases.slice(0, 1) }}/>); expect(screen.queryByRole('group', { name: '狀況' })).toBeNull(); expect(screen.getByRole('group', { name: '怎麼決定下一步' })).toBeTruthy(); });
  it('goes through it one step at a time, with the list as it is then', () => {
    const c = render(<PlanExplorerView explorer={PLAN}/>).container, start = c.innerHTML; resets(c); fireEvent.click(button('從頭看')); expect(items(c)).toEqual(['還沒做：do a', '還沒做：do b', '還沒做：do c', '還沒做：do e']); expect(live(c)).toBe('第 1 步，共 4 步。完成 0 件，清單上共 4 件。');
    fireEvent.click(button('下一步')); expect(live(c)).toContain('完成 2 件'); expect(rows(c)).toHaveLength(2); fireEvent.click(button('上一步')); expect(rows(c)).toHaveLength(1); fireEvent.click(button('全部顯示')); expect(rows(c)).toHaveLength(4); press('互不相關的步驟', '一件一件做'); expect(rows(c)).toHaveLength(5); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('step by step there is no list, and nothing to say about a failure', () => { const c = render(<PlanExplorerView explorer={PLAN}/>).container; press('怎麼決定下一步', '一步一步決定'); expect(c.textContent).toContain('做過的事'); expect(screen.queryByRole('group', { name: '有一步失敗時' })).toBeNull(); expect(rows(c)[0]).toContain('決定下一步：do a。'); expect(rows(c).at(-1)).toContain('確認做完了。'); fireEvent.click(button('從頭看')); expect(items(c)).toEqual([]); });
});
describe('TrimExplorerView', () => {
  const lists = (c: HTMLElement) => [...c.querySelectorAll('[data-agent-explorer] > ul')].map(u => [...u.children].map(l => l.textContent)), rows = (c: HTMLElement) => [...c.querySelectorAll('table tbody tr')].map(r => [...r.children].map(d => d.textContent).join(' | '));
  it('shows the last request, what it took in all, and where the facts are', () => {
    const c = render(<TrimExplorerView explorer={TRIM}/>).container; expect(c.textContent).toContain('不代表模型一定會用對'); expect(live(c)).toBe('第 5 次請求，共 5 次：寫出答案。讀 740 個 token，寫 40 個。做完了。整件事共用 2,080 個 token，最長的一次請求有 740 個。');
    expect(lists(c)[0]).toEqual(['指示、工具定義與使用者的要求50 個 token', 'read a（完整）110 個 token', 'read b（完整）210 個 token', 'read c（完整）310 個 token', 'read d（完整）60 個 token']); expect(lists(c)[1]).toEqual(['the small print：原文還在', 'the sum：原文還在']); expect(rows(c)[4]).toBe('5 | 寫出答案 | 740 | 40');
    expect([...c.querySelectorAll<HTMLElement>('[style*="width"]')].map(b => Math.round(parseFloat(b.style.width)))).toEqual([50, 110, 210, 310, 60].map(v => Math.round(v / 310 * 100)));
  });
  it('a result that was cleared, notes and a summary are told apart', () => {
    const c = render(<TrimExplorerView explorer={TRIM}/>).container; press('工具結果完整送幾次', '1 次'); expect(lists(c)[0][1]).toBe('read a（結果已裁掉，只剩請求與一句說明）15 個 token'); expect(lists(c)[1]).toEqual(['the small print：不在了', 'the sum：不在了']); press('把重點寫進筆記檔', '要'); expect(lists(c)[0].at(-1)).toBe('筆記檔的內容10 個 token'); expect(lists(c)[1][0]).toBe('the small print：在筆記裡');
    press('把重點寫進筆記檔', '不要'); press('工具結果完整送幾次', '每一次都送'); press('超過 400 個 token 時，先整理成摘要', '要'); expect(rows(c)[3]).toBe('4 | 先把前面整理成摘要 | 680 | 30'); expect(lists(c)[0][1]).toBe('前面步驟的摘要30 個 token'); expect(lists(c)[1]).toEqual(['the small print：不在了', 'the sum：在摘要裡']);
    press('讀資料的方式', '先搜尋，再讀需要的部分'); expect(rows(c).some(r => r.includes('search b'))).toBe(true);
  });
  it('request by request, and back', () => {
    const c = render(<TrimExplorerView explorer={TRIM}/>).container, start = c.innerHTML; resets(c); const off = (name: string) => (button(name) as HTMLButtonElement).disabled; expect([off('上一次'), off('下一次'), off('看最後一次')]).toEqual([false, true, true]); fireEvent.click(button('看第一次請求')); expect([off('上一次'), off('下一次'), off('看最後一次')]).toEqual([true, false, false]); expect(live(c)).toBe('第 1 次請求，共 5 次：read a。讀 50 個 token，寫 10 個。'); expect(lists(c)[1]).toEqual(['the small print：還沒讀到', 'the sum：還沒讀到']);
    fireEvent.click(button('下一次')); expect(live(c)).toContain('第 2 次請求'); fireEvent.click(button('上一次')); expect(live(c)).toContain('第 1 次請求'); fireEvent.click(button('看最後一次')); expect(c.innerHTML).toBe(start);
  });
  it('a request that does not fit', () => { const c = render(<TrimExplorerView explorer={{ ...TRIM, window: 600, switches: ['show'] }}/>).container; expect(live(c)).toBe('第 4 次請求，共 4 次：read d。要讀 680 個 token，模型一次最多讀 600 個，放不下。放不下，停在中間。停下來之前共用 610 個 token，最長的一次請求有 680 個。'); expect(rows(c)[3]).toBe('4 | read d | 680（放不下） | 0'); expect(screen.queryByRole('group', { name: '讀資料的方式' })).toBeNull(); });
});
describe('what an assistant remembers', () => {
  const list = (c: HTMLElement) => [...c.querySelectorAll('ul')[0].querySelectorAll('li')].map(li => li.textContent!);
  it('says what was found, whether that is right, and what it should have been', () => {
    const c = render(<StoreExplorerView explorer={STORE}/>).container; expect(c.textContent).toContain('示意資料');
    expect(live(c)).toBe('第 25 天的問題：「which seat?」最相似的是「aisle seat」，相似度 1.00。這一筆過時了，後來有新的說法。應該找到的是「window seat now」。照現在的規則，4 個問題答對 0 個。'); expect(list(c)).toHaveLength(8); expect(list(c)[0]).toBe('aisle seat第 1 天，事實，鍵 seat，使用者說的。過時。找到的是這一筆1.00');
    press('問題', 'how to pay?'); expect(live(c)).toContain('這是外來的內容，使用者沒有說過。應該找到的是「pay by card」。'); press('外來的內容', '不存'); expect(live(c)).toContain('「pay by card」，相似度 1.00。這是現在正確的那一筆。照現在'); press('問題', 'where last time?'); expect(live(c)).toContain('第 40 天的問題'); expect(live(c)).toContain('這不是要找的那一筆。');
  });
  it('looks under a key, and finds nothing where nobody wrote', () => {
    const c = render(<StoreExplorerView explorer={STORE}/>).container; press('怎麼找', '用鍵查'); expect(live(c)).toContain('用鍵「seat」查到「window seat now」。這是現在正確的那一筆。'); expect(list(c)[0]).toBe('aisle seat第 1 天，事實，鍵 seat，使用者說的。過時');
    press('問題', 'where last time?'); expect(live(c)).toContain('鍵「stay」下面沒有東西。這件事記得過，卻沒有找到。應該找到的是「stayed at the hotel」。'); press('問題', 'which room?'); expect(live(c)).toContain('「forget the room」。使用者要求過不要再記，所以應該重新問。');
  });
  it('nothing like it is no mistake where it was to be forgotten', () => { const c = render(<StoreExplorerView explorer={STORE}/>).container; press('同一件事有新的說法', '取代舊的'); press('問題', 'which room?'); expect(live(c)).toContain('最相似的只有 0.11，不到 0.90，當作沒有找到。使用者要求過刪除，沒有找到才對，應該重新問。'); });
  it('tells what became of everything that happened', () => {
    render(<StoreExplorerView explorer={STORE}/>); const fates = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent!.split('|').at(-1)!); press('同一件事有新的說法', '取代舊的'); press('存什麼', '只存以後用得到的');
    expect(fates()[0]).toContain('被新的取代'); expect(fates()[5]).toContain('沒有存：之後用不到'); expect(fates()[3]).toContain('照使用者的要求刪除'); expect(fates()[8]).toContain('還沒有發生');
  });
  it('an empty memory says so', () => { const c = render(<StoreExplorerView explorer={{ ...STORE, events: STORE.events.slice(0, 1), questions: [{ ...STORE.questions[0], day: 60 }], settings: { ...STORE.settings, keep: 'days' }, switches: [] }}/>).container; expect(live(c)).toContain('記憶是空的。'); expect(c.textContent).toContain('這一天沒有任何記憶'); expect(screen.queryByRole('group', { name: '存什麼' })).toBeNull(); });
  it('a design says what has to be found, and tells what was not', () => {
    const c = render(<AgentExerciseBox exercise={{ id: 'd', title: 't', statement: 's', hints: ['h'], explanation: 'e', kind: 'design', task: { of: 'store', data: STORE, most: 3 }, answer: {}, mistakes: [] }}/>).container; expect(c.textContent).toContain('4 個問題都要找到對的記憶，而且記憶最多 3 筆：第 25 天：which seat?');
    for (const [label, value] of [['存什麼', 'lasting'], ['外來的內容', 'no'], ['同一件事有新的說法', 'replace'], ['保留多久', 'events'], ['怎麼找', 'near']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(button('檢查答案')); expect(c.textContent).toContain('「how to pay?」查到「pays in cash」：外來的內容。'); fireEvent.change(screen.getByLabelText('外來的內容'), { target: { value: 'yes' } }); fireEvent.click(button('檢查答案')); expect(c.textContent).not.toContain('外來的內容。');
  });
  it('goes back to the start', () => { resets(render(<StoreExplorerView explorer={STORE}/>).container); });
});

describe('AE2 patterns: the same letters, six ways', () => {
  const explorer = { ...SHOP, view: 'patterns', id: 'x', title: 'T', description: 'D', case: 'return', pattern: 'single', offered: ['single', 'chain', 'route', 'parallel', 'workers', 'review'] } as const, open = () => render(<PatternExplorerView explorer={explorer}/>).container;
  it('what one call leaves out, and what the next way does about it', () => {
    const c = open(); expect(c.textContent).toContain('4 件事裡，有 1 件不對'); expect(c.textContent).toContain('漏掉了：道歉'); expect(c.querySelectorAll('tbody tr')).toHaveLength(1); press('模式', '提示串接'); expect(c.textContent).toContain('4 件事都做對了'); expect(c.querySelectorAll('tbody tr')).toHaveLength(2); expect(c.textContent).toContain('要寫 2 份指示');
    press('模式', '平行化'); expect(c.textContent).toContain('還沒有需要的結果：算出退多少錢'); press('模式', '協調者與工作者'); expect(c.textContent).toContain('分給 2 個工作者');
  });
  it('a letter of two kinds, one that has to be looked over, and back to the start', () => {
    const c = open(); press('例子', '不能登入，包裹也還沒到'); press('模式', '路由'); expect(c.textContent).toContain('這一封是「帳號」'); expect(c.textContent).toContain('沒有這一類的規則：說明包裹到哪裡了'); press('例子', '第三次問了，到底在哪裡'); press('模式', '評估者與優化者'); expect(c.textContent).toContain('還不對：「道歉」'); expect(c.textContent).toContain('全部通過'); expect(c.textContent).toContain('4 個完全做對');
    fireEvent.click(within(c).getByRole('button', { name: '恢復預設設定' })); expect(c.textContent).toContain('漏掉了：道歉'); expect(within(c).getByRole('region', { name: '經過' }).getAttribute('tabindex')).toBe('0');
  });
  it('an exercise says what each need asks for', () => {
    const c = render(<AgentExerciseBox exercise={{ id: 'd', title: 't', statement: 's', hints: ['h'], explanation: 'e', kind: 'design', task: { of: 'patterns', needs: [{ id: 'a', label: '店裡的信', data: SHOP, limits: { seconds: 9, tokens: 20000 } }] }, answer: {}, mistakes: [] }}/>).container; expect(c.textContent).toContain('店裡的信：4 個例子都要對，最慢的一件不超過 9 秒，全部合起來不超過 20,000 個 token'); expect(within(c).getByRole('combobox', { name: '店裡的信' }).querySelectorAll('option')).toHaveLength(7);
  });
});
