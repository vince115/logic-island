// @vitest-environment jsdom
import { fireEvent, getByRole } from '@testing-library/react';
import { act, type ReactElement } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CaseExerciseBox } from '@/components/curriculum/case-board';
import { LOADING_BAR } from '@/components/curriculum/hydration-gate';
import { curriculum } from '@/content/curriculum';
import { scenarioOf } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { customers, misExercises } from './support/case-mis-fixture';

/*
 * The case-analysis board is rendered on the server and then hydrated (case-lazy.tsx). Until it is hydrated, every
 * control is in one disabled fieldset described by a note that says why, so nothing can be chosen or typed that React
 * would not grade; the server HTML and the first client render are the same (no recoverable error, the server's nodes
 * are kept), and after hydration the fieldset is enabled, the note is gone and 「檢查」 announces its result. A board
 * mounted without hydration (after a client-side navigation) is enabled from its first render. SA01's real exercises
 * (order, classify, number, choice), the rules exercise of the MIS fixture (checkboxes in a fieldset of their own) and
 * MIS17's portfolio (CA11: a select per project, and totals that follow the choices).
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const LOADING = '練習正在載入：載入完成前不能作答，「檢查」與「重設」也還不能使用。如果一直停在這裡，請重新整理頁面。';
const START = /^還有 \d+ 個地方不符合規則，第一個是「.+」。$/;
const sa01 = curriculum.contents.SA01!.cases!;
const mis17 = curriculum.contents.MIS17!.cases!, portfolio = mis17.exercises.find(e => e.kind === 'portfolio')!;
const boards: [string, () => ReactElement][] = [
  ...sa01.exercises.map(e => [e.id, () => <CaseExerciseBox exercise={e} scenario={resolveScenario(scenarioOf(sa01.scenarios, e))}/>] as [string, () => ReactElement]),
  ['m-rules', () => <CaseExerciseBox exercise={misExercises().find(e => e.id === 'm-rules')!} scenario={customers()}/>],
  [portfolio.id, () => <CaseExerciseBox exercise={portfolio} scenario={resolveScenario(scenarioOf(mis17.scenarios, portfolio))}/>],
];

const mounted: { root?: Root; container: HTMLElement }[] = [];
afterEach(() => {
  for (const m of mounted.splice(0)) { if (m.root) act(() => m.root!.unmount()); m.container.remove(); }
  vi.restoreAllMocks();
});
const container = (html = '') => { const c = document.createElement('div'); c.innerHTML = html; document.body.append(c); mounted.push({ container: c }); return c; };
/** The board's own fieldset (the first child of the board), which wraps every control. */
const fieldsetOf = (c: HTMLElement) => c.querySelector<HTMLFieldSetElement>(':scope > div > fieldset')!;
const controlsOf = (c: HTMLElement) => [...fieldsetOf(c).querySelectorAll<HTMLElement>('select, input, button')];
const statusOf = (c: HTMLElement) => c.querySelector('[role="status"]')!;
const check = (c: HTMLElement) => fireEvent.click(getByRole(c, 'button', { name: '檢查' }));

describe('the server HTML (before hydration)', () => {
  it.each(boards)('%s: every control is in one disabled fieldset, described by the loading note', (_, board) => {
    const c = container(renderToString(board()));
    const fieldset = fieldsetOf(c), controls = controlsOf(c);
    expect(fieldset.hasAttribute('disabled')).toBe(true);
    expect(controls.length).toBeGreaterThan(2);
    for (const el of controls) expect(el.matches(':disabled'), el.outerHTML.slice(0, 80)).toBe(true);
    // Nothing on the board is left outside the fieldset.
    expect([...c.querySelectorAll('select, input, textarea, button')]).toEqual(controls);
    // 「檢查」 and 「重設」 are disabled by the fieldset, not by attributes of their own.
    for (const name of ['檢查', '重設']) expect(getByRole(c, 'button', { name }).hasAttribute('disabled'), name).toBe(false);
    const note = document.getElementById(fieldset.getAttribute('aria-describedby')!)!;
    expect(note.textContent).toBe(LOADING);
    // CLICK-LOST-A: what one sees, the same bar for every part; a screen reader has the note.
    expect([...c.querySelectorAll('[data-loading-bar]')].map(b => [b.textContent, b.getAttribute('aria-hidden'), b.previousElementSibling])).toEqual([[LOADING_BAR, 'true', note]]);
    expect(fieldset.contains(note)).toBe(false);
    // The status region and the results are outside the fieldset; the status is empty.
    expect(fieldset.contains(statusOf(c))).toBe(false);
    expect(statusOf(c).textContent).toBe('');
  });
});

describe('hydrating the server HTML', () => {
  it.each(boards)('%s: no recoverable error, the same nodes, then enabled without the note; 檢查 announces the start state', async (_, board) => {
    const c = container(renderToString(board()));
    const before = fieldsetOf(c), errors: unknown[] = [];
    const consoleError = vi.spyOn(console, 'error');
    await act(async () => { mounted.at(-1)!.root = hydrateRoot(c, board(), { onRecoverableError: e => errors.push(e) }); });
    expect(errors).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
    // Hydrated, not rendered again: the server's fieldset is the one React kept.
    expect(fieldsetOf(c)).toBe(before);
    expect(before.disabled).toBe(false);
    expect(before.hasAttribute('aria-describedby')).toBe(false);
    expect(c.textContent).not.toContain(LOADING);
    expect(c.querySelector('[data-loading-bar]')).toBeNull();
    // Only controls disabled on their own remain so (order: 上移 on the first item, 下移 on the last).
    for (const el of controlsOf(c)) if (el.matches(':disabled')) expect(el.hasAttribute('disabled'), el.outerHTML.slice(0, 80)).toBe(true);
    check(c);
    expect(statusOf(c).textContent).toMatch(START);
  });

  it('m-rules: answers given after hydration are the ones graded', async () => {
    const board = boards.find(([id]) => id === 'm-rules')![1];
    const c = container(renderToString(board()));
    await act(async () => { mounted.at(-1)!.root = hydrateRoot(c, board()); });
    for (const name of ['電話是十位數字', '電話必填']) fireEvent.click(getByRole(c, 'checkbox', { name }));
    check(c);
    expect(statusOf(c).textContent).toBe('全部通過：每一條規則都符合。');
  });
});

describe('a portfolio (CA11)', () => {
  const board = boards.find(([id]) => id === portfolio.id)![1];
  const totalsOf = (c: HTMLElement) => [...c.querySelectorAll('table tbody td')].map(td => td.textContent);
  const choices = (c: HTMLElement) => [...c.querySelectorAll<HTMLSelectElement>('select')];

  it('the server HTML has one disabled select per project, every one 「不投資」, and totals of nothing chosen', () => {
    const c = container(renderToString(board()));
    expect(portfolio.kind === 'portfolio' && choices(c).length === portfolio.items.length).toBe(true);
    for (const s of choices(c)) { expect(s.matches(':disabled')).toBe(true); expect(s.value).toBe(''); }
    expect(totalsOf(c)).toEqual(['0', '5,000,000', '0']);
  });

  it('a choice given after hydration is in the totals and is the one graded', async () => {
    const c = container(renderToString(board()));
    await act(async () => { mounted.at(-1)!.root = hydrateRoot(c, board()); });
    for (const s of choices(c)) expect(s.matches(':enabled')).toBe(true);
    for (const s of choices(c)) if (/^「P[2345] /.test(s.getAttribute('aria-label')!)) fireEvent.change(s, { target: { value: 'yes' } });
    expect(totalsOf(c)).toEqual(['4,700,000', '5,000,000', '1,719,854']);
    check(c);
    expect(statusOf(c).textContent).toBe('全部通過：每一條規則都符合。');
  });
});

describe('mounting without hydration (a client-side navigation)', () => {
  it.each(boards)('%s: enabled from the first render, the note never shown', async (_, board) => {
    const c = container();
    const observer = new MutationObserver(() => {});
    observer.observe(c, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-describedby'] });
    await act(async () => { const root = createRoot(c); mounted.at(-1)!.root = root; root.render(board()); });
    const records = observer.takeRecords();
    observer.disconnect();
    expect(records.flatMap(r => [...r.addedNodes]).some(n => n.textContent?.includes(LOADING))).toBe(false);
    expect(records.filter(r => r.type === 'attributes' && r.target === fieldsetOf(c))).toEqual([]);
    expect(fieldsetOf(c).disabled).toBe(false);
    expect(c.textContent).not.toContain(LOADING);
    check(c);
    expect(statusOf(c).textContent).toMatch(START);
  });
});
