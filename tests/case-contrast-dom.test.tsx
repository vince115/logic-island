// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { CaseExerciseBox } from '@/components/curriculum/case-board';
import { CASE_EXERCISE_NOTICE, CaseExerciseView, CaseScenarioView, caseExerciseNotice, CONTRAST_EXERCISE_NOTICE, RULES_EXERCISE_NOTICE } from '@/components/curriculum/case-lesson';
import { CaseDataTable } from '@/components/curriculum/case-tables';
import { resolveScenario } from '@/lib/case/derive';
import type { CaseExercise, CaseTable } from '@/lib/case/types';
import { contrastRatio, parseHex, THRESHOLDS } from '@/lib/contrast';
import { caseContent } from './support/case-fixture';
import { misContent } from './support/case-mis-fixture';
import { fixes, pairs, themes, ui10Content, ui10Exercises } from './support/case-ui10-fixture';

/*
 * UI-3 (CA4) in the DOM: a colour column draws a decorative swatch (aria-hidden, bordered in the table's own text
 * colour, which has at least 3:1 against the table in both themes) before each hex value, and the table's text and
 * accessible structure are exactly those of the same table without `colors`; a contrast number blank and a level
 * choice are answered from the keyboard and announced in the status region; the reference names both roundings; the
 * lesson notice says what a contrast answer accepts, only on lessons that ask one.
 */
afterEach(cleanup);
const ex = (id: string) => ui10Exercises().find(e => e.id === id)!;
const scenarioOf = (e: CaseExercise) => resolveScenario(ui10Content().scenarios.find(s => s.id === e.scenario)!);
const box = (e: CaseExercise) => render(<CaseExerciseBox exercise={e} scenario={scenarioOf(e)}/>);
const status = () => screen.getByRole('status').textContent;
const PASSED = '全部通過：每一條規則都符合。';
/** Enter or Space on the focused 檢查 button sends a click; focus stays on it. */
const checkByKeyboard = () => { const b = screen.getByRole('button', { name: '檢查' }); b.focus(); fireEvent.click(b); expect(document.activeElement).toBe(b); };
const rgbText = (hex: string) => `rgb(${parseHex(hex)!.join(', ')})`;
const structure = (root: HTMLElement) => ({
  caption: root.querySelector('caption')?.textContent,
  columns: within(root).getAllByRole('columnheader').map(c => c.textContent),
  rows: within(root).getAllByRole('row').slice(1).map(r => [...r.querySelectorAll('th, td')].map(c => `${c.tagName}:${c.getAttribute('scope') ?? ''}:${c.textContent}`)),
});

describe('a colour table', () => {
  it('draws one aria-hidden swatch per colour cell, filled with the colour and bordered in currentColor, before the hex text', () => {
    const { container } = render(<CaseScenarioView scenario={pairs()} hidden={new Map()}/>);
    const swatches = [...container.querySelectorAll<HTMLElement>('[data-swatch]')];
    const t = pairs().tables![0], colours = t.rows.flatMap(r => [r[1], r[2]]);
    expect(swatches).toHaveLength(14);
    for (const [i, s] of swatches.entries()) {
      expect(s.getAttribute('aria-hidden')).toBe('true');
      expect(s.textContent).toBe('');
      expect(s.style.background || s.style.backgroundColor).toContain(rgbText(colours[i]));
      // The hex value follows its swatch as text: the colour is never only a picture.
      expect(s.parentElement!.textContent).toBe(colours[i]);
    }
    // Drawn on the server: the page's HTML has every swatch, bordered in currentColor (jsdom's style parser drops it).
    const html = renderToStaticMarkup(<CaseDataTable table={t}/>);
    expect(html.match(/<span aria-hidden="true" data-swatch="" style="[^"]*"><\/span>/g)).toHaveLength(14);
    expect(html).toContain('border:1px solid currentColor');
    expect(html).toContain(`background:${colours[0]}"></span>${colours[0]}</td>`);
    // Only colour columns get swatches; the size and bold columns are text as before.
    expect(screen.getAllByRole('cell').filter(c => c.querySelector('[data-swatch]')).map(c => c.textContent)).toEqual(t.rows.flatMap(r => [r[1], r[2]]));
  });
  it('keeps the table\'s text and accessible structure: the same caption, headers, row headers and cells as without colors', () => {
    for (const authored of [pairs(), fixes(), themes()]) {
      const t = resolveScenario(authored).tables![0], { colors, ...plain } = t;
      expect(colors?.length, authored.id).toBe(2);
      const withSwatches = render(<CaseDataTable table={t}/>).container, without = render(<CaseDataTable table={plain as CaseTable}/>).container;
      expect(structure(withSwatches), authored.id).toEqual(structure(without));
      const stripped = withSwatches.cloneNode(true) as HTMLElement;
      stripped.querySelectorAll('[data-swatch]').forEach(s => s.remove());
      expect(stripped.innerHTML, authored.id).toBe(without.innerHTML);
      cleanup();
    }
  });
  it('borders the swatch in the table\'s text colour, which is at least 3:1 (WCAG 1.4.11) on the table in both themes', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
    const token = (block: string, name: string) => new RegExp(`(?:^|\\n)${block.replace(/[[\]]/g, '\\$&')}\\{[^}]*--${name}:(#[0-9a-f]{3,6})[;}]`, 'i').exec(css)?.[1];
    for (const theme of [':root', '[data-theme=dark]']) {
      const text = token(theme, 'text'), panel = token(theme, 'panel');
      expect(text && panel, theme).toBeTruthy();
      expect(contrastRatio(parseHex(text!)!, parseHex(panel!)!), `${theme} ${text} on ${panel}`).toBeGreaterThanOrEqual(THRESHOLDS.nonText);
    }
  });
});

describe('contrast exercises from the keyboard', () => {
  it('a ratio: typed and checked; 4.47, 4.48 and 4.47:1 pass, 4.478 and 4.50 do not, and the answer is never shown', () => {
    box(ex('c-ratio'));
    const input = screen.getByLabelText('「提示」的對比率（兩位小數）') as HTMLInputElement;
    expect(input.inputMode).toBe('text');
    for (const [typed, ok] of [['4.478', false], ['4.50', false], ['4.47', true], ['4.48', true], ['4.47:1', true]] as const) {
      input.focus();
      fireEvent.change(input, { target: { value: typed } });
      checkByKeyboard();
      if (ok) expect(status(), typed).toBe(PASSED);
      else {
        expect(status(), typed).toMatch(/^還有 1 個地方不符合規則，第一個是「/);
        expect(status(), typed).not.toMatch(/4\.4[78]/);
      }
    }
  });
  it('a level choice: radios named AAA, AA and 未達 AA, chosen with the keyboard (Space sends a click) and checked', () => {
    box(ex('c-level'));
    const radios = screen.getAllByRole('radio');
    expect(radios.map(r => r.closest('label')?.textContent ?? r.getAttribute('aria-label'))).toEqual(['AAA', 'AA', '未達 AA']);
    const pick = (name: string) => { const r = screen.getByRole('radio', { name }); r.focus(); fireEvent.click(r); expect(document.activeElement).toBe(r); expect((r as HTMLInputElement).checked).toBe(true); };
    pick('未達 AA');
    checkByKeyboard();
    expect(status()).toMatch(/^還有 1 個地方不符合規則/);
    pick('AA');
    checkByKeyboard();
    expect(status()).toBe(PASSED);
  });
  it('a level typed in a field: AAA in either case passes, AA does not', () => {
    box(ex('c-large'));
    const input = screen.getByLabelText('「大型提示」達到的等級（AAA、AA 或 未達 AA）');
    fireEvent.change(input, { target: { value: 'AA' } });
    checkByKeyboard();
    expect(status()).toMatch(/^還有 1 個地方不符合規則/);
    fireEvent.change(input, { target: { value: 'aaa' } });
    checkByKeyboard();
    expect(status()).toBe(PASSED);
  });
  it('the fix choice reads hidden columns: the exercise lists their formulas, the scenario table leaves them out', () => {
    render(<CaseScenarioView scenario={fixes()} hidden={new Map()}/>);
    expect(screen.getAllByRole('columnheader').map(c => c.textContent)).toEqual(['候選', '文字色', '背景色', '字級（px）', '粗體', '明度（%）']);
    cleanup();
    render(<CaseExerciseView exercise={ex('c-fix')} content={ui10Content()}/>);
    expect(document.body.textContent).toContain('這題用到「修正候選」沒有列出的欄');
    expect(document.body.textContent).toContain('明度改動（%）');
    cleanup();
    box(ex('c-fix'));
    const pick = (name: string) => { const r = screen.getByRole('radio', { name }); r.focus(); fireEvent.click(r); };
    pick('A #8a8a8a');
    checkByKeyboard();
    expect(status()).toMatch(/^還有 1 個地方不符合規則/);
    pick('C #767676');
    checkByKeyboard();
    expect(status()).toBe(PASSED);
  });
});

describe('the reference and the notice', () => {
  it('names both roundings when they differ, and one value when they agree', () => {
    render(<CaseExerciseView exercise={ex('c-ratio')} content={ui10Content()}/>);
    expect(screen.getByText('參考解答').closest('details')!.textContent).toContain('4.47（無條件捨去）或 4.48（四捨五入）');
    cleanup();
    render(<CaseExerciseView exercise={ex('c-luminance')} content={ui10Content()}/>);
    const reference = screen.getByText('參考解答').closest('details')!.textContent;
    expect(reference).toContain('0.1844（無條件捨去）或 0.1845（四捨五入）');
    expect(reference).toContain('1.0000');
    expect(reference).not.toContain('1.0000（無條件捨去）');
    cleanup();
    render(<CaseExerciseView exercise={ex('c-large')} content={ui10Content()}/>);
    expect(screen.getByText('參考解答').closest('details')!.textContent).toContain('AAA');
  });
  it('adds the contrast notice only to lessons that ask a contrast question', () => {
    expect(caseExerciseNotice(ui10Content())).toBe(CASE_EXERCISE_NOTICE + CONTRAST_EXERCISE_NOTICE);
    expect(caseExerciseNotice(misContent())).toBe(CASE_EXERCISE_NOTICE + RULES_EXERCISE_NOTICE);
    expect(caseExerciseNotice(caseContent())).toBe(CASE_EXERCISE_NOTICE);
    expect(CONTRAST_EXERCISE_NOTICE).toContain('4.497');
  });
});
