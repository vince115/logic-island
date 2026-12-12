/*
 * FIX-FOCUS: the keyboard focus of a page in a frame that the learner is not in.
 *
 * A frame shares one keyboard focus with the lesson page. focus() in a check's frame, or in a preview running its tests,
 * takes it from the learner: what they type goes into the frame, Enter does not reach the button they are on, and
 * Chromium scrolls the lesson page to the frame. showModal, show, closing a dialog, reporting an invalid form, a label's
 * click and select() move the focus as well; no attribute of the frame (inert, tabindex, a permissions policy) prevents
 * it in Chromium or WebKit.
 *
 * So while the window's focus is elsewhere (document.hasFocus() of the browser says so) the focus is kept here: the page
 * asks document.activeElement and gets the element it focused, with the blur, focusout, focus and focusin events a
 * browser sends, in its order (tests/webcode-focus.test.ts holds the two to each other). As soon as the learner comes
 * into the frame the browser's own focus is used, and nothing here acts.
 *
 * The page's style sheets follow: on a page with a :focus, :focus-visible or :focus-within rule, these are widened in
 * place (widen-frame.ts) to the attributes data-li-focus, on the element, and data-li-focus-within, on it and its
 * ancestors. :focus-visible holds with :focus, as in a frame in which nobody has pressed anything. A page without such a
 * rule gets no attribute.
 *
 * Known limits: the browser's own focus ring is not drawn, and a script's matches(':focus') or querySelector(':focus')
 * finds nothing (document.activeElement does); when the element is taken out of the page, its :focus rules hold until the
 * script has ended or asks for document.activeElement; style sheets of a shadow tree and adopted ones are not widened; an element
 * taken out of the page loses the focus without a blur event (as in WebKit; Chromium sends one); a popover with autofocus,
 * a fragment address, a frame in the page and delegatesFocus still use the browser's focus (frame.ts and
 * webcode-lesson.tsx then give it back).
 *
 * The text follows harness.ts SOURCE: plain ES2017, no backtick, dollar-brace or closing script tag, whole-line comments,
 * every statement ending with a semicolon (the lines are joined into one). It has a scope of its own and uses the harness's
 * realFrame and realSetTimeout, and widenSheets (widen-frame.ts).
 */
export const FOCUS_SOURCE = String.raw`
  (function () {
  var ownActive = Object.getOwnPropertyDescriptor(Document.prototype, 'activeElement').get, ownHasFocus = Document.prototype.hasFocus, ownWindowFocus = window.focus;
  // The element that has the focus here; null: none; undefined: the focus was never moved here.
  var holder, moves = 0, modals = [], openers = new WeakMap(), lent = null, refused = null, checking = 0, drawing = false;
  function away() { return !ownHasFocus.call(document); }
  function active() {
    if (holder === undefined || !away()) return ownActive.call(document);
    if (holder) seen(watching.takeRecords());
    if (!holder || !holder.isConnected) return document.body;
    var el = holder, root = el.getRootNode();
    while (root !== document && root.host) { el = root.host; root = el.getRootNode(); }
    return el;
  }
  function current() { var el = active(); return el === document.body || el === document.documentElement ? null : el; }
  function isModal(d) { try { return d.open && d.isConnected && d.matches(':modal'); } catch (x) { return false; } }
  // What focus() accepts: drawn, not disabled, not inert, not behind a modal dialog, and of a kind that takes the focus.
  function focusable(el) {
    if (!el || !el.isConnected || el.ownerDocument !== document || el.matches(':disabled')) return false;
    var inert = el.closest('[inert]');
    if (inert && inert === lent) inert = inert.parentElement && inert.parentElement.closest('[inert]');
    if (inert) return false;
    var top = modals.filter(isModal).pop();
    if (top && !top.contains(el)) return false;
    if (!el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return false;
    if (!isNaN(parseInt(el.getAttribute('tabindex'), 10))) return true;
    if (el.isContentEditable) return !(el.parentElement && el.parentElement.isContentEditable);
    var tag = el.tagName.toLowerCase();
    if (tag === 'a' || tag === 'area') return el.hasAttribute('href') || el.hasAttribute('xlink:href');
    if (tag === 'summary') return !!el.parentElement && el.parentElement.tagName === 'DETAILS' && el.parentElement.querySelector(':scope > summary') === el;
    if (tag === 'audio' || tag === 'video') return el.hasAttribute('controls');
    return /^(button|input|select|textarea|iframe|dialog)$/.test(tag);
  }
  function tell(el, type, other) { el.dispatchEvent(new FocusEvent(type, { bubbles: type === 'focusin' || type === 'focusout', composed: true, relatedTarget: other, view: window })); }
  // The page's own :focus rules: widened to the attributes below, which are written only where there is such a rule.
  var sheets = new WeakSet(), styled = false, marked = [];
  function mark(name) { return name === 'focus-within' ? '[data-li-focus-within]' : '[data-li-focus]'; }
  // Between two elements (next: where the focus is going) the ancestors they share keep :focus-within, as in a browser.
  function paint(next) {
    if (holder && widenSheets(sheets, /^(focus-visible|focus-within|focus)(?![\w-])/i, mark)) styled = true;
    var now = [];
    if (styled) for (var up = holder || next; up; up = up.parentElement || (up.getRootNode().host || null)) if (holder || marked.indexOf(up) >= 0) now.push(up);
    marked.forEach(function (el) { el.removeAttribute('data-li-focus'); if (now.indexOf(el) < 0) el.removeAttribute('data-li-focus-within'); });
    now.forEach(function (el, i) { if (el === holder) el.setAttribute('data-li-focus', ''); if (!el.hasAttribute('data-li-focus-within')) el.setAttribute('data-li-focus-within', ''); });
    marked = now;
  }
  // What has changed in the page since the focus came to the element. Taken out of the page (even when it is put back),
  // none has the focus; no longer able to have it, none has it once the page is drawn again.
  function seen(list) {
    var i, k, added = false;
    if (!holder || !list.length) return;
    for (i = 0; i < list.length; i++) {
      for (k = 0; k < list[i].removedNodes.length; k++) if (list[i].removedNodes[k].contains(holder)) { moves++; holder = null; watching.disconnect(); paint(); return; }
      if (list[i].addedNodes.length) added = true;
    }
    if (added) paint();
    if (drawing) return;
    drawing = true;
    realFrame(function () { realSetTimeout(function () { drawing = false; if (holder && away() && !focusable(holder)) move(null); }, 0); });
  }
  var watching = new MutationObserver(seen);
  // The focus goes to an element (null: to none). A handler that moves it on has the last word.
  function move(to) {
    var from = current();
    if (from === to) return;
    var turn = ++moves;
    holder = null;
    watching.disconnect();
    paint(to);
    if (from) { tell(from, 'blur', to); tell(from, 'focusout', turn === moves ? to : null); }
    if (turn !== moves) return;
    if (!to) { paint(); return; }
    holder = to;
    paint();
    watching.observe(document, { subtree: true, childList: true, attributes: true });
    tell(to, 'focus', from);
    if (turn === moves) tell(to, 'focusin', from);
  }
  // Into view in this page only (the browser's scrollIntoView goes on to the lesson page): to the middle when it is out
  // of sight, to the nearest edge when a part of it shows.
  function shift(start, end, from, to) {
    if (start >= from && end <= to || start <= from && end >= to) return 0;
    if (end <= from || start >= to) return (start + end - from - to) / 2;
    return (start < from) === (end - start <= to - from) ? start - from : end - to;
  }
  function reveal(el) {
    var root = document.scrollingElement || document.documentElement;
    for (var box = el; box; box = box.parentElement) {
      var style = getComputedStyle(box);
      if (box !== el && (box === root || /auto|scroll|hidden/.test(style.overflowX + style.overflowY))) {
        var r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), page = box === root;
        var top = page ? 0 : b.top + box.clientTop, left = page ? 0 : b.left + box.clientLeft;
        var y = shift(r.top, r.bottom, top, top + box.clientHeight), x = shift(r.left, r.right, left, left + box.clientWidth);
        if (y) box.scrollTop += y;
        if (x) box.scrollLeft += x;
      }
      if (style.position === 'fixed') return;
    }
  }
  function take(el) { if (focusable(el)) { move(el); reveal(el); } }
  [window.HTMLElement, window.SVGElement, window.MathMLElement].forEach(function (type) {
    var proto = type && type.prototype, ownFocus = proto && proto.focus, ownBlur = proto && proto.blur;
    if (!ownFocus) return;
    proto.focus = function focus(options) {
      if (!away() || this.ownerDocument !== document) ownFocus.apply(this, arguments);
      else if (options && options.preventScroll) { if (focusable(this)) move(this); }
      else take(this);
    };
    proto.blur = function blur() { if (!away() || this.ownerDocument !== document) ownBlur.call(this); else if (this === current()) move(null); };
  });
  Object.defineProperty(Document.prototype, 'activeElement', { configurable: true, enumerable: true, get: function () { return this === document ? active() : ownActive.call(this); } });
  Document.prototype.hasFocus = function hasFocus() { return ownHasFocus.call(this) || this === document && !!holder; };
  window.focus = function focus() { if (!away()) ownWindowFocus.call(window); };
  // The learner comes into the frame: from now on the focus is the browser's. The first focus event the browser itself sends
  // says so (to the window in Chromium and WebKit; in Firefox to the document or to the element they pressed).
  window.addEventListener('focus', function (e) {
    if (!e.isTrusted || holder === undefined || away()) return;
    var el = holder && holder.isConnected ? holder : null;
    moves++;
    holder = undefined;
    watching.disconnect();
    paint();
    if (el) { tell(el, 'blur', null); tell(el, 'focusout', null); }
  }, true);
  // The browser moves no focus to an inert element: what it does besides is done, the focus is moved here.
  function quietly(el, own) {
    var had = el.hasAttribute('inert');
    if (!had) el.setAttribute('inert', '');
    try { own.call(el); } finally { if (!had) el.removeAttribute('inert'); }
  }
  // A dialog: the focus goes to its autofocus element, else the first that takes the focus, else the dialog; closed, back to
  // where it was (a dialog that is not modal: when the focus was in it).
  function firstIn(d) {
    if (d.hasAttribute('autofocus')) return d;
    var all = Array.prototype.filter.call(d.querySelectorAll('*'), focusable);
    return all.filter(function (el) { return el.hasAttribute('autofocus'); })[0] || all[0] || d;
  }
  function closed(d) {
    var was = openers.get(d);
    if (!was || d.open) return;
    openers.delete(d);
    if (away() && was.from && (was.modal || d.contains(current())) && focusable(was.from)) move(was.from);
  }
  var dialogs = window.HTMLDialogElement && HTMLDialogElement.prototype;
  if (dialogs) {
    ['show', 'showModal'].forEach(function (name) {
      var own = dialogs[name], modal = name === 'showModal';
      dialogs[name] = function () {
        var d = this, was = d.open, from = current(), here = away();
        if (here && !was) quietly(d, own); else own.call(d);
        if (was || !d.open) return;
        if (modal) modals = modals.filter(function (m) { return m !== d; }).concat(d);
        if (here) { openers.set(d, { from: from, modal: modal }); move(firstIn(d)); }
      };
    });
    var ownClose = dialogs.close;
    dialogs.close = function close() { ownClose.apply(this, arguments); closed(this); };
    window.addEventListener('close', function (e) { if (e.target instanceof HTMLDialogElement) closed(e.target); }, true);
  }
  // An invalid form that is sent or reported: the browser focuses the first field whose invalid event was not cancelled,
  // and shows its message. Cancelled here, after the page's own handlers, the focus is moved here (checkValidity moves none).
  function report() { var el = refused; refused = null; if (el && away()) take(el); }
  window.addEventListener('invalid', function (e) {
    if (checking || !away()) return;
    e.target.addEventListener('invalid', function (x) {
      if (x.defaultPrevented) return;
      x.preventDefault();
      if (!refused) { refused = x.target; Promise.resolve().then(report); }
    }, { once: true });
  }, true);
  function around(type, name, before, after) {
    var proto = window[type] && window[type].prototype, own = proto && proto[name];
    if (own) proto[name] = function () { before(); try { return own.apply(this, arguments); } finally { after(); } };
  }
  function nothing() {}
  ['HTMLFormElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'HTMLButtonElement', 'HTMLFieldSetElement', 'HTMLOutputElement', 'HTMLObjectElement', 'ElementInternals'].forEach(function (type) {
    around(type, 'checkValidity', function () { checking++; }, function () { checking--; });
    around(type, 'reportValidity', nothing, report);
  });
  around('HTMLFormElement', 'requestSubmit', nothing, report);
  around('HTMLElement', 'click', nothing, report);
  // A label's click: the browser focuses its control, then clicks it. The control is inert until this script has ended, so
  // the browser clicks it only; the focus is moved here when that click arrives.
  window.addEventListener('click', function (e) {
    if (!away()) return;
    if (lent) { if (e.target === lent) take(lent); return; }
    var label = e.target.closest && e.target.closest('label'), control = label && label.control;
    if (!control || control.contains(e.target) || control.hasAttribute('inert')) return;
    lent = control;
    control.setAttribute('inert', '');
    Promise.resolve().then(function () { lent = null; control.removeAttribute('inert'); });
  }, true);
  [HTMLInputElement, HTMLTextAreaElement].forEach(function (type) {
    var own = type.prototype.select;
    type.prototype.select = function select() {
      if (!away()) { own.call(this); return; }
      var can = focusable(this);
      quietly(this, own);
      if (can) take(this);
    };
  });
  })();
`;
