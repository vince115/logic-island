// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { squeezedBelow } from '@/components/curriculum/column-width';
import { TextTable } from '@/components/curriculum/text-table';

/*
 * The tables of the lesson text (2026-12-14). On a phone a browser breaks Chinese between any two characters, so a table of
 * many columns shrank to one or two characters a line. Only a table estimated to be squeezed gets a least width, and only
 * in a frame narrower than the estimate; what browsers make of it is e2e/curriculum.spec.ts's.
 */
const long = '這一格的文字比較長而且會自己換成好幾行';
const four = { head: ['情境', '說明', '原因', '做法'], rows: [['專案管理', long, long, long], ['排程', long, long, long]] };
const lasts = (container: HTMLElement) => ({ frame: container.querySelector('div')!.style.getPropertyValue('--squeezed-below'), least: [...container.querySelectorAll<HTMLElement>('thead th')].map(th => th.style.getPropertyValue('--least')) });

describe('the frame width below which a table of the lesson text is squeezed', () => {
  // In characters of the table's text. A column is as wide as its text on one line (its full width) or, at least, its longest
  // piece no browser breaks; the cell's padding and border are 1.5 more.
  it('is where a browser would leave a column under about two and a half characters', () => {
    // The first column: least 1 + 1.5, full 4 + 1.5; the other three: least 2.5, full 19 + 1.5. Needed: 2.6 + 1.5 = 4.1.
    const full = 5.5 + 3 * 20.5, least = 4 * 2.5;
    const chromium = least + (4.1 - 2.5) * (full - least) / (5.5 - 2.5), webkit = 4.1 * full / 5.5;
    expect(squeezedBelow(four)).toBeCloseTo(Math.max(chromium, webkit), 5);
  });
  it('grows with the text beside the short column, and with more columns', () => {
    const two = squeezedBelow({ head: ['情境', '說明'], rows: [['專案管理', long]] }), three = squeezedBelow({ head: ['情境', '說明', '原因'], rows: [['專案管理', long, long]] });
    expect(three).toBeGreaterThan(two);
    expect(squeezedBelow({ head: ['情境', '說明'], rows: [['專案管理', long + long]] })).toBeGreaterThan(two);
  });
  it('is narrower than any phone when the short column cannot be squeezed: two characters or fewer, a word or a number', () => {
    // The long column alone would be squeezed in a frame of some seven characters; a phone gives twenty.
    for (const first of ['是', '鍵值', 'unsigned', '1,234,567']) expect(squeezedBelow({ head: ['欄', '說明'], rows: [[first, long]] }), first).toBeLessThan(15);
    expect(squeezedBelow({ head: ['欄', '說明'], rows: [['專案管理', long]] })).toBeGreaterThan(15);
    expect(squeezedBelow({ head: ['欄', '值'], rows: [['是', '20']] })).toBe(0);
  });
  it('lets `code` break anywhere, as the page does, and does not count its marks', () => {
    expect(squeezedBelow({ head: ['欄', '說明'], rows: [['`unsigned`', long]] })).toBeGreaterThan(15);
    expect(squeezedBelow({ head: ['欄', '說明'], rows: [['`專案`', long]] })).toBeLessThan(15);
  });
});

describe('a table of the lesson text', () => {
  it('holds three characters in every column, or the longest text when that is shorter, below the estimated width', () => {
    const { frame, least } = lasts(render(<TextTable head={['代號', '情境', '說明', '原因', '做法']} rows={[['A', '專案管理', long, long, long]]}/>).container);
    expect(frame).toBe(String(Math.ceil(squeezedBelow({ head: ['代號', '情境', '說明', '原因', '做法'], rows: [['A', '專案管理', long, long, long]] }))));
    expect(least).toEqual(['2', '3', '3', '3', '3']);
  });
  it('is left as it was when it is not squeezed at any width a phone has', () => {
    const { container } = render(<TextTable head={['名稱', '值']} rows={[['年齡', '20'], ['身高', '170']]}/>);
    expect(container.querySelector('[style]')).toBeNull();
    expect(container.querySelectorAll('div')).toHaveLength(1);
  });
  it('can be reached and scrolled with the keyboard, and has a name, when a phone has to scroll it', () => {
    // Chromium and Firefox let the keyboard into any scrolling frame; Safari only with a tabindex.
    const { container } = render(<TextTable head={['`key`', '', '說明', '原因', '做法', '結果']} rows={[['專案管理', '說明文字', long, long, long, long]]}/>), frame = container.querySelector('div')!;
    expect(frame.getAttribute('role')).toBe('region');
    expect(frame.tabIndex).toBe(0);
    expect(frame.getAttribute('aria-label')).toBe('表格：key、說明、原因、做法、結果（可左右捲動）');
    // A long word that cannot break makes a table scroll as well, squeezed or not.
    expect(render(<TextTable head={['名稱', '值']} rows={[['internationalization_configuration_manager', '20']]}/>).container.querySelector('div')!.tabIndex).toBe(0);
  });
  it('is no stop for the Tab key when it fits a phone', () => {
    for (const rows of [[['年齡', '20']], [['專案管理', long]]]) expect(render(<TextTable head={['名稱', '說明']} rows={rows}/>).container.querySelector('[tabindex], [role="region"]')).toBeNull();
  });
  it('keeps its header cells and draws code', () => {
    const { container } = render(<TextTable head={four.head} rows={[['`age`', long, long, long]]}/>);
    expect([...container.querySelectorAll('thead th')].map(h => h.getAttribute('scope'))).toEqual(['col', 'col', 'col', 'col']);
    expect(container.querySelector('tbody th')!.getAttribute('scope')).toBe('row');
    expect(container.querySelector('tbody th code')!.textContent).toBe('age');
  });
});
