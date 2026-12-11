// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CaseExerciseBox } from '@/components/curriculum/case-board';
import { CaseScenarioView, hiddenCells } from '@/components/curriculum/case-lesson';
import { referenceCaseAnswer } from '@/lib/case/check';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { campus, caseContent, defects, exercises, finance, methods, stories, workedFinance } from './support/case-fixture';

/*
 * SA-0a: the case-analysis exercise box (case-board.tsx) and the server-drawn scenarios (case-lesson.tsx). Every control
 * is a native select, input or button with a name (nothing is dragged); 「檢查」 announces the result in a status region
 * and names the rule that failed; ordering keeps focus on the moved item and announces its new place.
 */
afterEach(cleanup);
const ex = (id: string) => exercises().find(e => e.id === id)!;
const box = (e: CaseExercise, s: CaseScenario) => render(<CaseExerciseBox exercise={e} scenario={s}/>);
const status = () => screen.getByRole('status').textContent;
const checkButton = () => screen.getByRole('button', { name: '檢查' });
const choose = (name: string, value: string) => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } });

describe('every control is native and named', () => {
  it('uses only buttons, selects and inputs with accessible names, and nothing draggable', () => {
    for (const e of exercises()) {
      const s = caseContent().scenarios.find(x => x.id === e.scenario)!;
      const { container, unmount } = box(e, s);
      expect(container.querySelector('[draggable="true"]'), e.id).toBeNull();
      for (const el of container.querySelectorAll('select, input, button')) {
        const name = el.getAttribute('aria-label') || (el.id && container.querySelector(`label[for="${el.id}"]`)?.textContent) || el.closest('label')?.textContent || el.textContent;
        expect(name?.trim(), `${e.id}: ${el.outerHTML.slice(0, 60)}`).toBeTruthy();
      }
      unmount();
    }
  });
});

describe('classify', () => {
  it('checks the categories chosen, marks the item and announces the first rule that failed', () => {
    const e = ex('x-phases') as CaseExercise & { kind: 'classify' };
    box(e, campus());
    const reference = e.answer;
    for (const [item, category] of Object.entries(reference)) {
      const text = campus().cards!.find(c => c.id === item)!.text;
      choose(`「${text.length > 24 ? `${text.slice(0, 24)}…` : text}」的類別`, item === 'w5' ? 'design' : category);
    }
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 1 個地方不符合規則，第一個是「項目放在對的類別」。');
    expect(screen.getByRole('list', { name: '檢查結果' }).textContent).toBe('項目放在對的類別：「撰寫並執行借書功能的單元測試」不屬於「設計」。');
    const item = screen.getByRole('group', { name: '撰寫並執行借書功能的單元測試' });
    expect(item.getAttribute('data-ok')).toBe('false');
    expect(within(item).getByText('「撰寫並執行借書功能的單元測試」不屬於「設計」。')).toBeTruthy();
    // An accepted category passes too.
    choose('「撰寫並執行借書功能的單元測試」的類別', 'build');
    expect(screen.getByRole('status').textContent).toBe('');
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect((screen.getByRole('combobox', { name: '「估算專案的預算與時程」的類別' }) as HTMLSelectElement).value).toBe('');
  });
  it('shows each category\'s total against its limit as the choices change', () => {
    box(ex('x-moscow'), stories());
    const totals = screen.getByRole('table', { name: /各類別的「估點」合計/ });
    const must = () => within(totals).getByRole('rowheader', { name: 'Must' }).parentElement!.textContent;
    expect(must()).toBe('Must0至多 8');
    choose('「S1 讀者可以用學號登入」的類別', 'must');
    choose('「S3 讀者可以線上續借」的類別', 'must');
    expect(must()).toBe('Must8至多 8');
  });
});

describe('a card\'s source (SA-1)', () => {
  it('follows the card\'s text in classify and order, in the scenario\'s style, and nowhere else', () => {
    // The scenario drawn on the server: the speaker in （） after the text, in a muted span.
    const scenario = render(<CaseScenarioView scenario={campus()} hidden={new Map()}/>);
    const shown = scenario.getByText('（館員訪談）');
    const style = { tag: shown.tagName, className: shown.className };
    expect(style.className).toMatch(/muted/);
    expect(shown.previousSibling?.textContent).toBe('訪談館員，整理借還書流程的問題');
    scenario.unmount();
    // classify: in the item's legend, so its group is named with the speaker too; the select's name stays the text.
    box(ex('x-phases'), campus());
    const item = screen.getByRole('group', { name: '訪談館員，整理借還書流程的問題（館員訪談）' });
    const source = within(item).getByText('（館員訪談）');
    expect({ tag: source.tagName, className: source.className }).toEqual(style);
    expect(screen.getByRole('combobox', { name: '「訪談館員，整理借還書流程的問題」的類別' })).toBeTruthy();
    // A card without a source has no （）.
    expect(screen.getByRole('group', { name: '估算專案的預算與時程' })).toBeTruthy();
    cleanup();
    // order: after the item's text; the buttons keep their names.
    const said = { ...campus(), cards: campus().cards!.map(c => c.id === 'g-backup' ? { ...c, source: '資訊組' } : c) };
    box(ex('x-golive'), said);
    const row = within(screen.getByRole('list', { name: '目前的順序' })).getAllByRole('listitem')[2];
    expect(row.textContent).toBe('3備份舊系統資料（資訊組）上移下移');
    expect({ tag: within(row).getByText('（資訊組）').tagName, className: within(row).getByText('（資訊組）').className }).toEqual(style);
    expect(screen.getByRole('button', { name: '上移「備份舊系統資料」' })).toBeTruthy();
  });
});

describe('order', () => {
  it('moves items with named buttons, keeps focus on the moved item and announces its new place', () => {
    const e = ex('x-sdlc');
    box(e, campus());
    const items = () => within(screen.getByRole('list', { name: '目前的順序' })).getAllByRole('listitem').map(li => li.textContent!.replace(/上移下移$/, '').replace(/^\d+/, ''));
    expect(items()).toEqual(['測試', '規劃', '設計', '分析', '上線', '實作']);
    expect((screen.getByRole('button', { name: '上移「測試」' }) as HTMLButtonElement).disabled).toBe(true);
    const down = screen.getByRole('button', { name: '下移「測試」' });
    down.focus();
    fireEvent.click(down);
    expect(items()).toEqual(['規劃', '測試', '設計', '分析', '上線', '實作']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '下移「測試」' }));
    expect(screen.getByText('「測試」現在是第 2 項（共 6 項）。')).toBeTruthy();
    // Moving to the last place disables 下移, so focus goes to the same item's 上移.
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: '下移「測試」' }));
    expect(items().at(-1)).toBe('測試');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '上移「測試」' }));
    fireEvent.click(checkButton());
    // 規劃, 設計, 分析, 上線, 實作, 測試: 分析 must come before 設計 and 測試 before 上線.
    expect(status()).toBe('還有 2 個地方不符合規則，第一個是「先後關係」。');
    expect(screen.getByRole('list', { name: '檢查結果' }).textContent).toBe('先後關係：「設計」排在「分析」之前；「分析」要先於「設計」。先後關係：「上線」排在「測試」之前；「測試」要先於「上線」。');
  });
  it('names a card in plain words: its `code` marks are drawn as code but never spoken (IXD-2)', () => {
    // IXD08's cards are the first whose marks fall in the first 24 characters: the buttons' names, the announcement and the
    // checker's messages read the text without backticks, while the card itself shows the marked part as code.
    const marked = { ...campus(), cards: campus().cards!.map(c => c.id === 'p-test' ? { ...c, text: '跑 `npm test` 的測試' } : c) };
    box(ex('x-sdlc'), marked);
    const row = within(screen.getByRole('list', { name: '目前的順序' })).getAllByRole('listitem')[0];
    expect(row.textContent).toBe('1跑 npm test 的測試上移下移');
    expect(within(row).getByText('npm test').tagName).toBe('CODE');
    const down = screen.getByRole('button', { name: '下移「跑 npm test 的測試」' });
    expect(screen.getByRole('button', { name: '上移「跑 npm test 的測試」' })).toBeTruthy();
    fireEvent.click(down);
    expect(screen.getByText('「跑 npm test 的測試」現在是第 2 項（共 6 項）。')).toBeTruthy();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: '下移「跑 npm test 的測試」' }));
    fireEvent.click(checkButton());
    expect(screen.getByRole('list', { name: '檢查結果' }).textContent).toContain('「上線」排在「跑 npm test 的測試」之前；「跑 npm test 的測試」要先於「上線」。');
    for (const el of document.querySelectorAll('[aria-label]')) expect(el.getAttribute('aria-label'), el.outerHTML.slice(0, 60)).not.toContain('`');
    expect(document.body.textContent).not.toContain('`');
  });
  it('passes once the order keeps every pair, and 重設 restores the starting order', () => {
    const e = ex('x-golive');
    box(e, campus());
    const first = () => within(screen.getByRole('list', { name: '目前的順序' })).getAllByRole('listitem')[0].textContent;
    // Starting order: 切換, 訓練, 備份, 公告, 轉移. Moving 切換 to the end keeps every pair (備份 before 轉移, all before 切換).
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 3 個地方不符合規則，第一個是「先後關係」。');
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: '下移「切換到新系統」' }));
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
    const reset = screen.getByRole('button', { name: '重設' });
    reset.focus();
    fireEvent.click(reset);
    expect(first()).toContain('切換到新系統');
    // 重設 keeps focus where it is (it does not jump back to the last moved item).
    expect(document.activeElement).toBe(reset);
  });
});

describe('matrix', () => {
  it('lists its rules, has a named select per cell and names the rule and line that fail', () => {
    const e = ex('x-trace') as CaseExercise & { kind: 'matrix' };
    box(e, stories());
    expect(screen.getByText('每個測試都驗證某個需求（沒有孤兒測試）')).toBeTruthy();
    expect(screen.getAllByRole('combobox')).toHaveLength(15);
    for (const [key, v] of Object.entries(e.reference)) {
      const [r, c] = key.split('|');
      choose(`${e.rows.find(x => x.id === r)!.label} × ${e.columns.find(x => x.id === c)!.label}`, v);
    }
    choose('R3 續借 × T3 續借測試', '');
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 2 個地方不符合規則，第一個是「每列或每欄的數量規則」。');
    expect(screen.getByRole('group', { name: 'R3 續借' }).textContent).toContain('「R3 續借」不符合「每個需求至少有一個測試」：目前 0 個。');
    choose('R3 續借 × T3 續借測試', 'x');
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
  });
  it('lists a label shared by several rules once, and names only the row of a required cell left blank', () => {
    const e = ex('x-trace') as CaseExercise & { kind: 'matrix' };
    const shared = (row: string, column: string) => ({ rule: 'cell' as const, label: '每個需求都標對了', row, column, value: 'x', must: true });
    box({ ...e, rules: [shared('R2', 'T2'), shared('R3', 'T3')] }, stories());
    expect(screen.getAllByText('每個需求都標對了')).toHaveLength(1);
    fireEvent.click(checkButton());
    const result = screen.getByRole('list', { name: '檢查結果' }).textContent!;
    for (const id of ['R2', 'R3']) expect(result).toContain(`「${e.rows.find(r => r.id === id)!.label}」不符合「每個需求都標對了」。`);
    for (const c of e.columns) expect(result).not.toContain(c.label);
  });
  it('says a row left blank is unanswered instead of marking it as right, until the whole matrix passes', () => {
    const e = ex('x-trace') as CaseExercise & { kind: 'matrix' };
    const name = (id: string) => e.rows.find(r => r.id === id)!.label, row = (id: string) => screen.getByRole('group', { name: name(id) });
    const cell = (id: string, column: string) => `${name(id)} × ${e.columns.find(c => c.id === column)!.label}`;
    // R1 may stay blank, R2 needs T2 and R3 may be marked anywhere.
    box({ ...e, rules: [{ rule: 'cell', label: 'R2 標對了', row: 'R2', column: 'T2', value: 'x', must: true }] }, stories());
    choose(cell('R3', 'T3'), 'x');
    fireEvent.click(checkButton());
    expect([row('R1').getAttribute('data-ok'), within(row('R1')).queryByText('未作答')]).toEqual([null, expect.anything()]);
    expect([row('R2').getAttribute('data-ok'), within(row('R2')).queryByText('未作答')]).toEqual(['false', null]);
    expect([row('R3').getAttribute('data-ok'), within(row('R3')).queryByText('未作答')]).toEqual(['true', null]);
    choose(cell('R2', 'T2'), 'x');
    expect(screen.queryByText('未作答')).toBeNull();
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
    for (const id of ['R1', 'R2', 'R3']) expect(row(id).getAttribute('data-ok')).toBe('true');
    expect(screen.queryByText('未作答')).toBeNull();
  });
});

describe('decision table', () => {
  it('shows ？ for the blanks, fills them with named selects and checks the whole table', () => {
    const e = ex('x-complete');
    const { container } = box(e, methods());
    expect([...container.querySelectorAll('td')].filter(td => td.textContent === '？')).toHaveLength(7);
    for (const [key, v] of Object.entries(e.mistakes[0].answer)) {
      const [rule, field] = key.split('.');
      const label = { req: '條件：需求穩定', size: '條件：團隊規模', reg: '條件：法規要求嚴格', v: '動作：V 模型', scrum: '動作：Scrum', iter: '動作：迭代增量' }[field]!;
      choose(`規則 ${rule} 的${label}`, v);
    }
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 1 個地方不符合規則，第一個是「決策表沒有矛盾：同一組合的規則動作一致」。');
    choose('規則 R3 的條件：團隊規模', '小');
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
    expect(referenceCaseAnswer(e, methods())['R3.size']).toBe('小');
  });
});

describe('value questions', () => {
  it('labels each blank, takes a number with a unit and says when it is not a number', () => {
    box(ex('x-feasibility'), finance());
    const payback = screen.getByLabelText('回收期（年，一位小數）') as HTMLInputElement;
    expect(payback.inputMode).toBe('text');
    fireEvent.change(payback, { target: { value: '2.5 年' } });
    fireEvent.change(screen.getByLabelText('ROI（%，一位小數）'), { target: { value: '15.4%' } });
    fireEvent.change(screen.getByLabelText('NPV（元，整數）'), { target: { value: '8,930' } });
    fireEvent.change(screen.getByLabelText('第 2 年底的累計現金流量（元）'), { target: { value: '負兩萬' } });
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 1 個地方不符合規則，第一個是「填一個數字」。');
    fireEvent.change(screen.getByLabelText('第 2 年底的累計現金流量（元）'), { target: { value: '-20,000 元' } });
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
    // SA-1: a value copied from the page, where tables print the Unicode minus (U+2212), and the full-width minus pass too.
    for (const typed of ['−20000', '－20,000 元']) {
      fireEvent.change(screen.getByLabelText('第 2 年底的累計現金流量（元）'), { target: { value: typed } });
      fireEvent.click(checkButton());
      expect(status(), typed).toBe('全部通過：每一條規則都符合。');
    }
  });
  it('asks a number question with a plain keyboard (a number pad has no minus sign) and a choice with named radios', () => {
    box(ex('x-total-cost'), defects());
    expect((screen.getByLabelText('各階段的修正成本合計（元）') as HTMLInputElement).inputMode).toBe('text');
    cleanup();
    box(ex('x-method'), methods());
    fireEvent.click(screen.getByRole('radio', { name: 'V 模型' }));
    fireEvent.click(checkButton());
    expect(status()).toBe('還有 1 個地方不符合規則，第一個是「選項與資料算出的相同」。');
    fireEvent.click(screen.getByRole('radio', { name: 'Scrum' }));
    fireEvent.click(checkButton());
    expect(status()).toBe('全部通過：每一條規則都符合。');
  });
});

describe('scenarios drawn on the server', () => {
  const hidden = hiddenCells(caseContent());
  it('are tables and lists with captions, marked as illustrative', () => {
    render(<CaseScenarioView scenario={defects()} hidden={hidden}/>);
    expect(screen.getByText(/示意資料/)).toBeTruthy();
    const t = screen.getByRole('table', { name: '缺陷與修正成本' });
    expect(within(t).getAllByRole('row')).toHaveLength(6);
    expect(screen.getByRole('region', { name: '缺陷與修正成本（可左右捲動）' }).tabIndex).toBe(0);
  });
  it('write a decision table out rule by rule, with ？ where an exercise leaves a blank', () => {
    render(<CaseScenarioView scenario={methods()} hidden={hidden}/>);
    const text = screen.getByText(/選擇開發方法（文字版）/).closest('figcaption')!.textContent!;
    expect(text).toContain('規則 R1：當 「法規要求嚴格」是「是」，執行 「V 模型」。');
    expect(text).toContain('規則 R3：當 「需求穩定」是「？」、「團隊規模」是「？」、「法規要求嚴格」是「？」，執行 「V 模型」（？）、「Scrum」（？）、「迭代增量」（？）。');
    expect(text).toContain('規則 R4：當 「需求穩定」是「否」、「團隊規模」是「？」、「法規要求嚴格」是「否」，執行 「迭代增量」。');
  });
  it('work cash flows out only when the scenario says so, with the arithmetic in words', () => {
    const { container, unmount } = render(<CaseScenarioView scenario={finance()} hidden={hidden}/>);
    expect(container.textContent).not.toContain('回收期');
    unmount();
    const worked = render(<CaseScenarioView scenario={workedFinance()} hidden={hidden}/>).container.textContent!;
    expect(worked).toContain('（3 − 1）＋ 20,000 ÷ 40,000 ＝ 2.5 年');
    expect(worked).toContain('÷ 130,000 × 100% ＝ 15.4%');
    expect(worked).toContain('＝ 8,930 元');
    expect(worked).toContain('−100,000');
  });
});
