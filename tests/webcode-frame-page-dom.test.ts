// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * WEBKIT-PREVIEW: which way a page goes into its frame. jsdom runs no script in a frame, so here the frames are told
 * what a browser's would say (the browsers themselves: e2e/preview-errors.spec.ts).
 */
const frames = () => [...document.querySelectorAll('iframe')];
/** A browser that hides the errors of a page without an address: an event without the error, once the script is in. */
function hideErrors() {
  const real = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentDocument')!.get!;
  vi.spyOn(HTMLIFrameElement.prototype, 'contentDocument', 'get').mockImplementation(function (this: HTMLIFrameElement) {
    const inside = real.call(this) as Document, root = inside.documentElement, append = root.append;
    root.append = (...nodes) => { append.apply(root, nodes); const w = inside.defaultView!; w.dispatchEvent(new w.ErrorEvent('error', { message: 'Script error.' })); };
    return inside;
  });
}
const trialSays = (liTrial: string, source: Window | null = frames()[0].contentWindow) => window.dispatchEvent(new MessageEvent('message', { data: { liTrial }, source }));
/** The module keeps what it knows: a new one for each test. */
const fresh = () => import('@/lib/webcode/frame-page').then(m => m.whenKnown);
beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren(); });

describe('how a page goes into its frame', () => {
  it('nothing is hidden: srcdoc, said at once, and no frame is left', async () => {
    const tell = vi.fn();
    (await fresh())(tell);
    expect(tell.mock.calls).toEqual([[false]]);
    expect(frames()).toEqual([]);
  });

  it('errors are hidden and a page as an address tells them: that way, after one trial for everyone who asks', async () => {
    hideErrors();
    const whenKnown = await fresh(), [first, second, gone, later] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    whenKnown(first); whenKnown(second); whenKnown(gone)();
    expect(frames()).toHaveLength(1);
    expect(frames()[0].getAttribute('sandbox')).toBe('allow-scripts allow-forms');
    expect(first).not.toHaveBeenCalled();
    trialSays('RangeError 3', window);
    expect(frames(), 'a message from elsewhere is not the trial').toHaveLength(1);
    trialSays('RangeError 3');
    await vi.advanceTimersByTimeAsync(0);
    expect([first, second, gone].map(f => f.mock.calls)).toEqual([[[true]], [[true]], []]);
    expect(frames()).toEqual([]);
    whenKnown(later);
    expect(later.mock.calls).toEqual([[true]]);
  });

  it.each([['the error is hidden there too', 'null 0'], ['its line is another one', 'RangeError 2'], ['nothing is heard for two seconds', '']])('errors are hidden, but %s: srcdoc', async (_, said) => {
    hideErrors();
    const tell = vi.fn();
    (await fresh())(tell);
    if (said) trialSays(said);
    await vi.advanceTimersByTimeAsync(said ? 0 : 1999);
    if (!said) { expect(tell).not.toHaveBeenCalled(); await vi.advanceTimersByTimeAsync(1); }
    expect(tell.mock.calls).toEqual([[false]]);
    expect(frames()).toEqual([]);
  });
});
