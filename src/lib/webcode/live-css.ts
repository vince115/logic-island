/*
 * UI-0 (W18): the preview's live style sheet, a part of the harness that only the design view (a lazy chunk) puts into
 * a preview with a panel (LivePage `live`).
 *
 * A preview shown with a panel takes the CSS the controls make each time a control changes, without reloading the page:
 * the lesson page posts { li, kind: 'css', css } to the preview's frame, and this part of the frame's harness puts it in
 * place of style.css (the element webDocument made for it, in the place the HTML links it). Text written as webDocument
 * writes it is compared first, so the same CSS changes nothing (and the frame reports no change). The text follows
 * harness.ts SOURCE: plain ES2017, no backtick, dollar-brace or closing script tag, whole-line comments, every
 * statement ending with a semicolon.
 */
const LIVE_SOURCE = String.raw`
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.li !== NONCE || e.source !== window.parent || d.kind !== 'css' || typeof d.css !== 'string') return;
    var sheet = document.querySelector('style[data-file="style.css"]'), text = '\n' + d.css.replace(/<\/style/gi, '<\\/style') + '\n';
    if (sheet && sheet.textContent !== text) sheet.textContent = text;
  });
`;
/** The part as one line, like the harness: it adds no line to the document. */
export const HARNESS_LIVE_CSS = LIVE_SOURCE.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
/** Where the part goes: just before the harness's own error listener, as the module and design parts do. */
export const LIVE_ANCHOR = "window.addEventListener('error', function (e) {";
/** A preview's harness with the live style sheet part (webDocument's harness part, LivePage's `live`). */
export const withLiveCss = (harness: string): string => harness.replace(LIVE_ANCHOR, () => `${HARNESS_LIVE_CSS} ${LIVE_ANCHOR}`);
