// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CaseDataTable, DecisionTableGrid } from '@/components/curriculum/case-tables';
import { columnWidth } from '@/components/curriculum/column-width';
import type { CaseTable, DecisionTable } from '@/lib/case/types';

/*
 * UX-3 (2026-12-14): on a phone, a table of many columns used to squeeze a column of Chinese to one character a line (the
 * browser may break between any two) before its frame would scroll. A column now holds at least four characters a line, or
 * its longest text when that is shorter, at the same text size, and the frame scrolls instead. What a browser makes of it, at
 * 320 and 375 px in every case lesson, is e2e/case-analysis.spec.ts's.
 */
const widths = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('thead th')].map(th => th.style.minWidth);
const chars = (n: number) => `calc(var(--text-base) * ${n})`;

describe('the least width of a case table column', () => {
  it('is four characters for Chinese text, or the longest text when that is shorter', () => {
    expect(columnWidth(['放不放得進去'])).toMatchObject({ minWidth: chars(4) });
    expect(columnWidth(['R3', '是', '放不放得進去', '？'])).toMatchObject({ minWidth: chars(4) });
    expect(columnWidth(['是', '－', '次數多'])).toMatchObject({ minWidth: chars(3) });
    // The padding comes on top.
    expect(columnWidth(['次數多'])).toMatchObject({ boxSizing: 'content-box' });
  });
  it('is left to the browser where no line can break inside a word: one character, numbers, Latin text', () => {
    for (const texts of [[], ['是', '否'], ['✓', '？', ''], ['1,200', '−35'], ['unsigned', 'R1']]) expect(columnWidth(texts), texts.join()).toBeUndefined();
  });
  it('counts what is shown: no `code` marks, and a letter or a digit as half a character', () => {
    expect(columnWidth(['`年齡`'])).toMatchObject({ minWidth: chars(2) });
    expect(columnWidth(['第 1 週'])).toMatchObject({ minWidth: chars(3.5) });
  });
  it('is set on each head of a data table and of a decision table, from the whole column', () => {
    const table = { id: 't', title: 'T', head: ['代號', '問題', 'F1'], rows: [['P1', '找不到取消預約的按鈕', '2'], ['P2', '忘了', '0']] } as CaseTable;
    expect(widths(render(<CaseDataTable table={table}/>).container)).toEqual([chars(2), chars(4), '']);
    // A worked-out column's head is drawn with 「（算出）」 after its name: that is what has to fit.
    const derived = { ...table, head: ['代號', '問題', '應有'], numeric: ['應有'], derive: [{ name: '應有', show: true }] } as unknown as CaseTable;
    expect(widths(render(<CaseDataTable table={derived}/>).container)).toEqual([chars(2), chars(4), chars(4)]);
    const decision = { id: 'd', title: 'D', conditions: [{ id: 'c', label: '想知道的是', values: ['放不放得進去', '名稱'] }], actions: [{ id: 'a', label: '測試' }],
      rules: [{ id: 'R1', when: { c: '放不放得進去' }, then: ['a'] }, { id: 'R2', when: { c: '名稱' }, then: [] }] } as unknown as DecisionTable;
    expect(widths(render(<DecisionTableGrid table={decision}/>).container)).toEqual([chars(4), chars(4), chars(2)]);
    // A hidden cell is drawn as 「？」: its column is no wider than what it shows, so the width gives no answer away.
    expect(widths(render(<DecisionTableGrid table={decision} hidden={new Set(['R1.c', 'R1.a'])}/>).container)).toEqual([chars(4), '', chars(2)]);
  });
});
