// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TERMINAL_LAB_LOADING, TerminalLab } from '@/components/labs/terminal-lab';
import { TERMINAL_LAB_FAILED, TerminalLabFailed } from '@/components/labs/terminal-lab-lazy';

/*
 * TERMINAL-LAZY: the terminal lab's file comes after its page. Until it is there, the field on the page is a plain
 * form's: Enter made the browser submit it, which loaded the page again and lost the command. So, as every exercise of
 * a lesson (exercise-hydration-dom.test.tsx), its controls are off until then, and the terminal's screen says why. The
 * lab has notices of its own: the lessons' ones come with the lessons' stylesheet, and speak of a lesson.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no Element.scrollTo, which the lab scrolls its output with.
Element.prototype.scrollTo ??= () => {};
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });
const page = () => { const c = document.body.appendChild(document.createElement('div')); c.innerHTML = renderToString(<TerminalLab/>); return c; };
const controls = (c: Element) => [...c.querySelectorAll<HTMLElement>('input, button')];
const screenOf = (c: Element) => c.querySelector('[role=log]')!;

describe('模擬終端機實驗：載入前', () => {
  it('伺服器的 HTML：所有控制項都停用，由終端機畫面裡的說明描述原因', () => {
    const c = page(), gate = c.querySelector('fieldset[data-hydration-gate]')!;
    expect(controls(c).length).toBeGreaterThan(6);
    for (const el of controls(c)) expect(el.matches(':disabled'), el.outerHTML.slice(0, 90)).toBe(true);
    const note = c.ownerDocument.getElementById(gate.getAttribute('aria-describedby')!)!;
    expect(note.textContent).toBe(TERMINAL_LAB_LOADING);
    expect(screenOf(c).contains(note)).toBe(true);
    expect(screenOf(c).textContent).toBe(TERMINAL_LAB_LOADING);
  });
  it('水合之後：沿用原本的元素，控制項啟用，說明換成歡迎訊息，指令可以執行', async () => {
    const c = page(), before = controls(c), problems: unknown[] = [], error = vi.spyOn(console, 'error');
    await act(async () => { hydrateRoot(c, <TerminalLab/>, { onRecoverableError: e => problems.push(e) }); });
    expect(problems).toEqual([]); expect(error).not.toHaveBeenCalled();
    expect(controls(c)).toEqual(before);
    for (const el of controls(c)) expect(el.matches(':disabled'), el.outerHTML.slice(0, 90)).toBe(false);
    expect(c.querySelector('fieldset')!.hasAttribute('aria-describedby')).toBe(false);
    expect(c.textContent).not.toContain(TERMINAL_LAB_LOADING);
    expect(screenOf(c).textContent).toContain('輸入 help 查看指令');
    await act(async () => { [...c.querySelectorAll('button')].find(b => b.textContent === 'pwd')!.click(); });
    expect(screenOf(c).textContent).toContain('/home/learner');
  });
});

describe('模擬終端機實驗：檔案沒有載入', () => {
  it('在原本的位置說明，並有「重新整理頁面」；說的是這個頁面，不是課文', async () => {
    const c = document.body.appendChild(document.createElement('div'));
    await act(async () => { createRoot(c).render(<TerminalLabFailed/>); });
    const alert = c.querySelector('[role=alert]')!;
    expect(alert.querySelector('p')!.textContent).toBe(TERMINAL_LAB_FAILED);
    expect(alert.querySelector('button')!.textContent).toBe('重新整理頁面');
    expect(TERMINAL_LAB_FAILED).not.toMatch(/課文|這一課/);
  });
});
