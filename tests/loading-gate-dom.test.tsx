// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { HydrationGate, LoadingGate, PAGE_LOADING, PageLoadingNote } from '@/components/curriculum/hydration-gate';

/* FIX-LOAD-GATES: the gate of an example or an explorer, and the page's one note (load-gates.test.tsx has every lesson). */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(() => { act(() => root?.unmount()); root = undefined; document.body.innerHTML = ''; vi.restoreAllMocks(); });
const put = (html = '') => { const c = document.createElement('div'); c.innerHTML = html; document.body.append(c); return c; };
const page = <><PageLoadingNote/><a href="#x">連結</a><LoadingGate><p>文字</p><input defaultValue="1"/><button type="button" disabled>停用</button></LoadingGate></>;

it('is off in the server HTML with one note, and on once hydrated: the same nodes, no error, the focus where it was', async () => {
  const c = put(renderToString(page)), input = c.querySelector('input')!, [own] = c.querySelectorAll('button');
  expect(input.matches(':disabled')).toBe(true);
  expect(c.textContent).toContain(PAGE_LOADING);
  // No group for a screen reader, and no second note: the fieldset only switches its controls.
  expect(c.querySelector('fieldset')!.getAttribute('role')).toBe('none');
  expect(c.querySelector('[aria-describedby]')).toBeNull();
  c.querySelector('a')!.focus();
  const errors: unknown[] = [], logged = vi.spyOn(console, 'error');
  await act(async () => { root = hydrateRoot(c, page, { onRecoverableError: e => errors.push(e) }); });
  expect([errors, logged.mock.calls]).toEqual([[], []]);
  expect(c.querySelector('input')).toBe(input);
  expect(input.matches(':disabled')).toBe(false);
  expect(own.matches(':disabled'), 'a control that is off on its own stays off').toBe(true);
  expect(c.textContent).not.toContain(PAGE_LOADING);
  expect(document.activeElement).toBe(c.querySelector('a'));
});

it('is on from the first render after a client-side navigation', () => {
  const c = put();
  act(() => { root = createRoot(c); root.render(page); });
  expect(c.querySelector('input')!.matches(':disabled')).toBe(false);
  expect(c.textContent).not.toContain(PAGE_LOADING);
});

it('adds nothing inside an exercise, whose own gate and note are already there', () => {
  const c = put(renderToString(<HydrationGate><LoadingGate><input defaultValue="1"/></LoadingGate></HydrationGate>));
  expect(c.querySelectorAll('fieldset')).toHaveLength(1);
  expect(c.querySelector('input')!.matches(':disabled')).toBe(true);
});
