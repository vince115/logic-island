// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { lazy, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alone } from '@/components/curriculum/part-boundary';

/*
 * PRESS-KEPT: what is pressed stays under the pointer when a part above it arrives (src/components/curriculum/press-kept.ts).
 * jsdom lays nothing out, so each test says where the button is; e2e/press-kept.spec.ts presses real ones in a real page.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, box: HTMLElement, top = 0, arrive: () => void;
const scrollBy = vi.fn<(to: { top: number }) => void>(), button = () => box.querySelector('button')!, There = () => <p>探索器</p>;
const fire = (type: string, at: Element | Window = button()) => at.dispatchEvent(new Event(type, { bubbles: true }));
/** A change of the page that puts the button `by` px further down; its observers are told in the same turn. */
const change = async (by: number) => { top += by; await act(async () => { box.append(document.createElement('hr')); }); };

beforeEach(async () => {
  top = 500; scrollBy.mockReset(); vi.stubGlobal('scrollBy', scrollBy);
  vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top }) as DOMRect);
  const Part = lazy(() => new Promise<{ default: typeof There }>(yes => { arrive = () => yes({ default: There }); })), A = alone(Part, { words: '探索器正在載入…', height: 300 });
  box = document.body.appendChild(document.createElement('div')); root = createRoot(box);
  await act(async () => { root.render(<><A/><button type="button">提示</button></>); });
  expect(box.querySelector('[role=status]')).not.toBeNull();
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('按著按鈕時，上面的部分載入完成', () => {
  it('scrolls by as much as the button was moved, so it is where it was', async () => {
    fire('pointerdown'); top = 921; await act(async () => { arrive(); await Promise.resolve(); });
    expect(box.textContent).toBe('探索器提示'); expect(scrollBy).toHaveBeenCalledWith({ top: 421, behavior: 'instant' });
  });
  it('two parts that arrive during one press are both made up for, once each', async () => {
    scrollBy.mockImplementation(({ top: by }: { top: number }) => { top -= by; });
    fire('pointerdown'); await change(40); await change(25); fire('scroll', window); await change(-10);
    expect(scrollBy.mock.calls.map(([to]) => to.top)).toEqual([40, 25, -10]); expect(top).toBe(500);
  });
  it('a browser that scrolls whole pixels (WebKit): less than one is left alone, and what is left over does not add up', async () => {
    let y = 1000; scrollBy.mockImplementation(({ top: by }: { top: number }) => { const to = Math.floor(y + by); top -= to - y; y = to; });
    fire('pointerdown'); await change(-0.094); expect(scrollBy).not.toHaveBeenCalled();
    for (const by of [421.7, 0.6, 310.4, -0.9, 12.8, 0.7]) { await change(by); fire('scroll', window); expect(Math.abs(top - 500), `after ${by}`).toBeLessThan(1); }
  });
  it('does nothing when the button did not move, when nothing is pressed, or when what is pressed is no control', async () => {
    await change(40); fire('pointerdown', box); await change(40); fire('pointerup', box); fire('pointerdown'); await change(0);
    expect(scrollBy).not.toHaveBeenCalled();
  });
  for (const end of ['pointerup', 'pointercancel']) it(`ends with ${end}: what the press itself changes, or a finger that scrolls, is left alone`, async () => {
    fire('pointerdown'); fire(end); await change(40); expect(scrollBy).not.toHaveBeenCalled();
  });
  it('a page that is scrolled meanwhile stays where it was scrolled to', async () => {
    fire('pointerdown'); top = 300; fire('scroll', window); await change(0); expect(scrollBy).not.toHaveBeenCalled();
    await change(25); expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 25, behavior: 'instant' });
  });
  it('a button that is taken away is not followed', async () => { const gone = box.appendChild(document.createElement('button')); fire('pointerdown', gone); gone.remove(); await change(40); expect(scrollBy).not.toHaveBeenCalled(); });
  it('once every part is there, a press is nobody’s business', async () => {
    await act(async () => { arrive(); await Promise.resolve(); });
    fire('pointerdown'); await change(40); expect(scrollBy).not.toHaveBeenCalled();
  });
});

it('comes only with what shows 「正在載入」: part-alone.tsx, which the home page has for useHydrated(), does not bring it', () => {
  const source = (file: string) => readFileSync(`src/components/${file}.tsx`, 'utf8'), words = /正在載入…/;
  expect(source('curriculum/part-alone')).not.toContain('press-kept');
  for (const file of ['curriculum/part-boundary', 'curriculum/case-lazy', 'labs/terminal-lab-lazy']) expect(source(file), file).toContain('usePressKept();');
  for (const file of ['curriculum/case-lazy', 'labs/terminal-lab-lazy', 'curriculum/devops-lazy', 'curriculum/terminal-lazy']) expect(source(file), file).toMatch(words);
});
