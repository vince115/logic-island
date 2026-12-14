// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CaseExplorer } from '@/components/curriculum/case-explorer';
import { CaseScenarioView } from '@/components/curriculum/case-lesson';
import { CaseDataTable, DecisionTableGrid } from '@/components/curriculum/case-tables';
import { columnWidth } from '@/components/curriculum/column-width';
import { StateTableView } from '@/components/curriculum/model-state-view';
import type { CaseTable, DecisionTable } from '@/lib/case/types';
import { methods } from './support/case-fixture';
import { schedule } from './support/schedule-fixture';
import { order } from './support/state-fixture';

/*
 * UX-3 (2026-12-14): on a phone, a table of many columns used to squeeze a column of Chinese to one character a line (the
 * browser may break between any two) before its frame would scroll. A column now holds at least four characters a line (all
 * of its longest text when that is shorter, up to eight when it is long), at the same text size, and the frame scrolls
 * instead. What a browser makes of it, at 375 px in every case lesson, is e2e/case-analysis.spec.ts's.
 */
const widths = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('thead th')].map(th => th.style.minWidth);
const chars = (n: number) => `calc(var(--text-base) * ${n})`;
const held = (width: unknown) => Number(/\* ([\d.]+)\)$/.exec(String(width ?? ''))?.[1] ?? 0);
/** The columns of a drawn table that hold less than the text they show (a cell of several lines: each line) asks for. */
const short = (table: HTMLTableElement) => [...table.querySelectorAll<HTMLElement>('thead th')].flatMap((th, i) => {
  const shown = [...table.rows].map(r => r.cells[i]).filter(c => !c.querySelector('input, select')).flatMap(c => c.children.length ? [...c.children] : [c]).map(c => c.textContent!.trim());
  const needs = held(columnWidth(shown)?.minWidth);
  return held(th.style.minWidth) < needs ? [`${th.textContent}: ${held(th.style.minWidth)} < ${needs}`] : [];
});

describe('the least width of a case table column', () => {
  it('is four characters for Chinese text, or the longest text when that is shorter', () => {
    expect(columnWidth(['放不放得進去'])).toMatchObject({ minWidth: chars(4) });
    expect(columnWidth(['R3', '是', '放不放得進去', '？'])).toMatchObject({ minWidth: chars(4) });
    expect(columnWidth(['是', '－', '次數多'])).toMatchObject({ minWidth: chars(3) });
    // The padding comes on top.
    expect(columnWidth(['次數多'])).toMatchObject({ boxSizing: 'content-box' });
  });
  it('is half the longest text, up to eight characters, when that is more: a sentence is not squeezed to make room', () => {
    expect(columnWidth(['一二三四五六七八九十'])).toMatchObject({ minWidth: chars(5) });
    expect(columnWidth(['短', '一二三四五六七八九十一二三四五六'])).toMatchObject({ minWidth: chars(8) });
    expect(columnWidth(['倉庫的試算表、會計軟體，以及門市每天晚上用電子郵件寄來的營收報表'])).toMatchObject({ minWidth: chars(8) });
    // A line of Latin text breaks at its spaces, so it needs room as well (SA17's critical paths).
    expect(columnWidth(['A → B → C → E → G → I'])).toMatchObject({ minWidth: chars(6.5) });
    expect(columnWidth(['Machine Learning'])).toMatchObject({ minWidth: chars(4) });
  });
  it('is left to the browser where no line can break inside a word: one character, numbers, one Latin word', () => {
    for (const texts of [[], ['是', '否'], ['✓', '？', ''], ['1,200', '−35'], ['unsigned', 'R1']]) expect(columnWidth(texts), texts.join()).toBeUndefined();
  });
  it('counts what is shown: no `code` marks, and a letter or a digit as half a character', () => {
    expect(columnWidth(['`年齡`'])).toMatchObject({ minWidth: chars(2) });
    expect(columnWidth(['第 1 週'])).toMatchObject({ minWidth: chars(3.5) });
  });
  it('is set on each head of a data table and of a decision table, from the whole column', () => {
    const table = { id: 't', title: 'T', head: ['代號', '問題', 'F1'], rows: [['P1', '找不到取消預約的按鈕', '2'], ['P2', '忘了', '0']] } as CaseTable;
    expect(widths(render(<CaseDataTable table={table}/>).container)).toEqual([chars(2), chars(5), '']);
    // A worked-out column's head is drawn with 「（算出）」 after its name: that is what has to fit.
    const derived = { ...table, head: ['代號', '問題', '應有'], numeric: ['應有'], derive: [{ name: '應有', show: true }] } as unknown as CaseTable;
    expect(widths(render(<CaseDataTable table={derived}/>).container)).toEqual([chars(2), chars(5), chars(4)]);
    const decision = { id: 'd', title: 'D', conditions: [{ id: 'c', label: '想知道的是', values: ['放不放得進去', '名稱'] }], actions: [{ id: 'a', label: '測試' }],
      rules: [{ id: 'R1', when: { c: '放不放得進去' }, then: ['a'] }, { id: 'R2', when: { c: '名稱' }, then: [] }] } as unknown as DecisionTable;
    expect(widths(render(<DecisionTableGrid table={decision}/>).container)).toEqual([chars(4), chars(4), chars(2)]);
    // A hidden cell is drawn as 「？」: its column is no wider than what it shows, so the width gives no answer away.
    expect(widths(render(<DecisionTableGrid table={decision} hidden={new Set(['R1.c', 'R1.a'])}/>).container)).toEqual([chars(4), '', chars(2)]);
  });
  it('is measured on what the cells show, marks and all: worked-out tables draw more than the names in them', () => {
    const decisions = methods(), tasks = schedule().schedule!.tasks.map(t => ({ ...t, name: `${t.name}並請使用者確認` }));
    Object.assign(decisions.decisionTables![0], { expand: true, actions: [{ id: 'v', label: 'V 模型' }, { id: 'scrum', label: 'Scrum' }, { id: 'iter', label: '先試點，依結果重新估計' }] });
    const { container: decision } = render(<CaseScenarioView scenario={decisions} hidden={new Map()}/>);
    const tables = [...decision.querySelectorAll('table')]; expect(tables).toHaveLength(2);
    const { container: state } = render(<StateTableView diagram={order()} title="訂單"/>);
    const { container: explorer } = render(<CaseExplorer title="時程" data={{ tasks }}/>);
    expect([...tables, state.querySelector('table')!, explorer.querySelector('table')!].map(short)).toEqual([[], [], [], []]);
  });
});
