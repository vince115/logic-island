import { WEB_SANDBOX } from './lesson';

/*
 * PAGE-ZOOM (KNOWN_ISSUES P1-57): a check's page is as wide as its steps say, whatever the zoom of the lesson's page.
 * A frame is zoomed with the page around it, and the browser then has no 600px for it, nor a border of 4px: at 90% they
 * are 599.65px and 3.33px. Right answers were refused, and a few wrong ones let by. So there the page of a check gets the
 * opposite CSS zoom: a whole number of the screen's pixels to each of its own, as at 100%. What the checks ask for, and how
 * exactly, stays as it is.
 *
 * Not on the check's frame itself. In Chromium that is a process of its own (P1-58), which hears of a zoom only after its
 * page has begun, and whose size is whole units of the screen's scale: with Windows at 150% every third width is off. So
 * the page goes into a frame inside the check's frame, with the same sandbox: there both are right from the start. The
 * document around it only hands the messages on.
 */

/** Its zoom, and what draws it as large as it was: as much of it is in the window as without. */
export interface FrameScale { zoom: number; shrink: number }

/** Not a whole number of pixels, or zoomed out to one (a screen of 2 at 50%): then the page is wider than its window. */
const zoomedPage = () => window.devicePixelRatio % 1 !== 0 || window.innerWidth > window.outerWidth + 1;

/** Does a frame with this zoom have its own size here? WebKit's does not (one of 320px became 732px wide). */
function obeyed(scale: FrameScale): boolean {
  const frame = document.createElement('iframe');
  frame.style.cssText = `position:fixed;left:0;top:0;visibility:hidden;border:0;box-sizing:content-box;transition-property:none;width:599px;height:701px;zoom:${scale.zoom}`;
  document.body.append(frame);
  const inside = frame.contentWindow;
  const exact = !!inside && inside.innerWidth === 599 && inside.innerHeight === 701 && inside.matchMedia('(min-width: 599px) and (max-width: 599px)').matches;
  frame.remove();
  return exact;
}

/**
 * The nearest whole number of pixels that comes out whole: browsers multiply zooms in single precision, and with 3.0000002
 * pixels a container of 700px is 699.98. 2.625, a phone's, has no such 3, but a 2. (Measured inside a sandboxed frame.)
 */
export function wholeScale(ratio: number): FrameScale | undefined {
  const nearest = Math.max(1, Math.round(ratio));
  for (const whole of [nearest, nearest - 1, nearest + 1]) {
    const zoom = Math.fround(whole / ratio);
    if (whole > 0 && Math.fround(zoom * Math.fround(ratio)) === whole) return { zoom, shrink: 1 / zoom };
  }
  return undefined;
}

/** The scale for a check's page as this page is zoomed now; undefined: it needs none, or this browser cannot. */
export function frameScale(): FrameScale | undefined {
  const scale = zoomedPage() ? wholeScale(window.devicePixelRatio) : undefined;
  return scale && obeyed(scale) ? scale : undefined;
}

/** The document for the check's frame: the page (its `srcdoc`) in a frame of its own, with that scale. */
export function scaledDocument(page: string, size: { width: number; height: number }, { zoom, shrink }: FrameScale): string {
  const given = JSON.stringify({ page, size, zoom, shrink, sandbox: WEB_SANDBOX }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<!DOCTYPE html><html><body><script>(function (given) {
  var frame = document.createElement('iframe'), around = window.parent;
  frame.setAttribute('sandbox', given.sandbox);
  frame.style.cssText = 'position:fixed;left:0;top:0;border:0;background:#fff;color-scheme:light;box-sizing:content-box;transform-origin:0 0;transform:scale(' + given.shrink + ');zoom:' + given.zoom + ';width:' + given.size.width + 'px;height:' + given.size.height + 'px';
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (event.source === around) { frame.contentWindow.postMessage(data, '*'); return; }
    if (event.source !== frame.contentWindow || !data) return;
    if (data.kind === 'resize' && data.width >= 240 && data.width <= 1600) {
      frame.style.width = data.width + 'px';
      if (data.height >= 200 && data.height <= 1200) frame.style.height = data.height + 'px';
      void frame.offsetWidth;
    }
    around.postMessage(data, '*');
  });
  document.body.appendChild(frame);
  void frame.offsetWidth;
  frame.srcdoc = given.page;
})(${given});</script></body></html>`;
}
