// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { frameScale, scaledDocument, wholeScale } from '@/lib/webcode/frame-scale';
import { WEB_SANDBOX } from '@/lib/webcode/lesson';

/*
 * PAGE-ZOOM (P1-57): when a check's page gets a zoom of its own, and which. jsdom lays nothing out, so the browser's
 * answer is given here; what real browsers make of it: e2e/page-zoom.spec.ts.
 */
function browser(ratio: number, { obeys = true, inner = 1280, outer = 1280 } = {}) {
  vi.stubGlobal('devicePixelRatio', ratio); vi.stubGlobal('innerWidth', inner); vi.stubGlobal('outerWidth', outer);
  const asked: number[] = [];
  vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockImplementation(function (this: HTMLIFrameElement) {
    asked.push(Number(/zoom:\s*([\d.]+)/.exec(this.getAttribute('style') ?? '')?.[1]));
    return { innerWidth: obeys ? 599 : 1366, innerHeight: 701, matchMedia: () => ({ matches: obeys }) } as unknown as Window;
  });
  return asked;
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
/** The screen's pixels to one of the page's, as a browser works it out: in single precision. */
const pixels = (ratio: number, scale = wholeScale(ratio)) => scale && Math.fround(scale.zoom * Math.fround(ratio));

describe('the scale of a check page', () => {
  it('a page that is not zoomed keeps its frame as it was, and none is tried', () => {
    for (const ratio of [1, 2, 3]) { const asked = browser(ratio); expect(frameScale()).toBeUndefined(); expect(asked).toEqual([]); vi.restoreAllMocks(); }
  });
  it('at every zoom a pixel of the page is a whole number of the screen’s, and is drawn as large as before', () => {
    for (const screen of [1, 1.25, 1.5, 1.75, 2, 2.625, 2.75, 3]) for (const zoom of [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5]) {
      const ratio = Math.fround(screen * zoom);
      expect(pixels(ratio)! % 1, `${screen} at ${zoom}`).toBe(0);
      expect(pixels(ratio), `${screen} at ${zoom}`).toBeGreaterThan(0);
      const { zoom: by, shrink } = wholeScale(ratio)!;
      expect(by * shrink).toBeCloseTo(1, 12);
    }
  });
  it('a zoomed page tries that scale on a frame, which it takes away again', () => {
    const asked = browser(1.25);
    expect(frameScale()).toEqual(wholeScale(1.25));
    expect([...new Set(asked)]).toEqual([wholeScale(1.25)!.zoom]);
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
  });
  it('2.625 has no 3 in single precision, and takes 2', () => expect(pixels(2.625)).toBe(2));
  it('zoomed out to a whole number (a screen of 2 at 50%), it is told by the window', () => {
    browser(1, { inner: 2560, outer: 1280 });
    expect(frameScale()).toEqual({ zoom: 1, shrink: 1 });
  });
  it('a browser whose frames do not obey (WebKit) keeps the frame as it was, and none is left behind', () => {
    browser(1.25, { obeys: false });
    expect(frameScale()).toBeUndefined();
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
  });
});

describe('the document around the page', () => {
  const doc = scaledDocument('<p>one</p></script><script>two()</script>\u2028', { width: 640, height: 480 }, { zoom: 0.8, shrink: 1.25 });
  it('gives the page the sandbox of every check, and no text of the page ends its script', () => {
    expect(doc).toContain(JSON.stringify(WEB_SANDBOX));
    expect(doc.match(/<\/?script/g)).toEqual(['<script', '</script']);
    expect(doc).not.toContain('\u2028');
  });
  it('the page comes out as it went in, at its size', () => {
    const given = /\}\)\((\{.*\})\);<\/script>/s.exec(doc)![1];
    expect(JSON.parse(given)).toEqual({ page: '<p>one</p></script><script>two()</script>\u2028', size: { width: 640, height: 480 }, zoom: 0.8, shrink: 1.25, sandbox: WEB_SANDBOX });
  });
});
