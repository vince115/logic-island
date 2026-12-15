import { WEB_SANDBOX } from './lesson';

/*
 * WEBKIT-PREVIEW: how a page gets into its frame in this browser.
 *
 * A frame is filled through its `srcdoc`. WebKit then hides every uncaught error of the page's scripts ("Script error.",
 * no kind, no message, no line): it asks whether the page may read the script's address, and nothing may read
 * `about:srcdoc`. That has nothing to do with the sandbox, and only a module's errors while it loads escape it. An address
 * that starts with `data:` is the exception, so where errors are hidden the page itself is the frame's address. Same
 * sandbox, same (opaque) origin, same policy; an error is the browser's own, as on an ordinary page. (WebKit keeps some
 * 1,000 characters of the address in a stack trace.)
 *
 * Other browsers show the errors, and keep `srcdoc` (a `data:` page is no secure context in Chromium). Which one it is, is
 * seen rather than read from the browser's name; and `data:` is used only once a trial has shown that such a page runs
 * here and tells its errors with the right line. Otherwise: `srcdoc`.
 */

/** A `srcdoc` page is in standards mode without a doctype too. Here it gets one for that, and loses it at once. */
const STANDARDS = '<!DOCTYPE html><script data-li-harness>document.doctype.remove(); document.currentScript.remove();</script>';
/** The page as an address. (Half a surrogate pair cannot be in one.) */
export const pageAddress = (page: string) => `data:text/html;charset=utf-8,${encodeURIComponent(`${/^(?:\s|<!--[^]*?-->)*<!doctype/i.test(page) ? '' : STANDARDS}${page}`.replace(/[\ud800-\udfff]/gu, '\ufffd'))}`;

/** Are the errors of a page without an address of its own hidden here? A script in an empty frame runs, and tells, at once. */
function hidesErrors(): boolean {
  let hidden = false;
  const frame = document.createElement('iframe');
  frame.hidden = true;
  document.body.append(frame);
  const inside = frame.contentDocument;
  if (inside?.documentElement) {
    frame.contentWindow!.addEventListener('error', event => { hidden = !event.error; event.preventDefault(); });
    const script = inside.createElement('script');
    script.textContent = "throw new Error('Are errors told here?');";
    inside.documentElement.append(script);
  }
  frame.remove();
  return hidden;
}

/** A page whose module throws in an event, on line 3; what it must tell, and how long it may take. */
const TRIAL = `<!DOCTYPE html><script>addEventListener('error', function (e) { parent.postMessage({ liTrial: (e.error && e.error.name) + ' ' + e.lineno }, '*'); e.preventDefault(); });</script>
<script type="module">
addEventListener('load', function () { throw new RangeError('trial'); });</script>`;
const TOLD = 'RangeError 3', TRIAL_MS = 2000;
function addressTells(): Promise<boolean> {
  return new Promise(resolve => {
    const frame = document.createElement('iframe');
    const end = (told: boolean) => { window.clearTimeout(timer); window.removeEventListener('message', hear); frame.remove(); resolve(told); };
    const hear = (event: MessageEvent) => { if (event.source === frame.contentWindow && event.data?.liTrial) end(event.data.liTrial === TOLD); };
    const timer = window.setTimeout(() => end(false), TRIAL_MS);
    window.addEventListener('message', hear);
    frame.hidden = true;
    frame.setAttribute('sandbox', WEB_SANDBOX);
    frame.src = pageAddress(TRIAL);
    document.body.append(frame);
  });
}

let known: boolean | undefined, asked: Promise<boolean> | undefined;
/**
 * Tells whether a page goes into its frame as an address here: at once when that is known or nothing is hidden (so a
 * preview is there at the first paint), otherwise after the trial. Returns how to stop listening.
 */
export function whenKnown(tell: (asAddress: boolean) => void): () => void {
  if (known === undefined && !asked) {
    if (hidesErrors()) asked = addressTells().then(told => (known = told));
    else known = false;
  }
  let listening = true;
  if (known !== undefined) tell(known);
  else void asked!.then(told => { if (listening) tell(told); });
  return () => { listening = false; };
}
