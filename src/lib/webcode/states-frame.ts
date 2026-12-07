import type { WebRunner } from './lesson';

/*
 * UI-0 (W17): forced element states, the part of the frame that does what the browser devtools' "force element state"
 * does, in one module that only a lazy import reaches: frame.ts loadStatesLazily, the first time a run has a `state`
 * step (lesson.ts isStateStep), and the preview's state switcher (webcode-states.tsx, a lazy chunk), only on a page
 * that lists `states`. A run without a `state` step never loads it: its document, its style sheets and its DOM are as
 * they were before W17 (no rewriting, no attribute).
 *
 * The first time a state is forced, every style sheet of the document (the page's <style> elements and style.css, which
 * webDocument writes into the document) is walked, into @media, @supports, @layer, @container and nested rules; a
 * selector that has :hover, :focus-visible, :focus or :active gets each of them widened in place to
 * `:is(:hover, [data-li-state~="hover"])`. :is() takes the specificity of its most specific argument, and both
 * arguments are one pseudo-class or attribute (0,1,0): the rule keeps its specificity and its place in the cascade, and
 * it still holds in the real state. In place, not as a copy after the rule, so that a negation stays right: with a copy,
 * `.a:not(:hover)` would still match a forced element through the original rule.
 * A forced state is a token in the element's data-li-state attribute: hover and active also on its ancestors (as the real
 * states hold for them), focus-visible with focus. The focus does not move (document.activeElement is as it was), so the
 * focus check answers as before. A check frame ends the transitions the forcing started (a check reads the state, not the
 * way to it); a preview lets them run. The DOM outline the harness reports leaves data-li-state out. Each run's frame is
 * a new document: nothing forced carries over.
 * A preview (LIVE) takes { li, kind: 'state', states: { selector: state } } from the lesson page, the switcher's choice
 * for each selector (its first match); a selector left out is back to its default. A style sheet replaced later (the
 * design panel's live CSS, live-css.ts) is rewritten as it arrives, and the states stay forced.
 *
 * Known limits (UI0_DESIGN_LAB_CAPABILITY.md, W17): a selector whose attribute value or string has one of these
 * pseudo-classes is left as it is (the text would no longer parse), and so is a state written after a pseudo-element
 * (::-webkit-scrollbar-thumb:hover); a check frame does not rewrite a style sheet added after the last `state` step;
 * shadow DOM and adopted style sheets are not walked; :focus-within is not forced.
 *
 * The text follows harness.ts SOURCE: plain ES2017, no backtick, dollar-brace or closing script tag, whole-line comments,
 * every statement ending with a semicolon (the lines are joined into one). It uses the harness's act, outline, one,
 * acted, LIVE and NONCE, which it finds in the same scope.
 */
const REWRITE_SOURCE = String.raw`
  var STATE_PSEUDO = /^(hover|focus-visible|focus|active)(?![\w-])/i;
  // A selector with each :hover, :focus-visible, :focus and :active widened to hold for the forced state too, or null when
  // it has none. An escaped character is copied as it is; after a pseudo-element, up to the next combinator, nothing is
  // widened (a pseudo-class there is not one :is() may stand for).
  function stateSelector(text) {
    var out = '', changed = false, after = false, i = 0, m;
    while (i < text.length) {
      var ch = text.charAt(i);
      if (ch === '\\') { out += text.slice(i, i + 2); i += 2; continue; }
      if (ch === ':' && text.charAt(i + 1) === ':') { out += '::'; i += 2; after = true; continue; }
      if (ch === ' ' || ch === '>' || ch === '+' || ch === '~' || ch === ',' || ch === '(' || ch === ')') after = false;
      if (ch === ':' && !after && (m = STATE_PSEUDO.exec(text.slice(i + 1)))) {
        var name = m[1].toLowerCase();
        out += ':is(:' + name + ', [data-li-state~="' + name + '"])';
        i += 1 + m[1].length;
        changed = true;
        continue;
      }
      out += ch;
      i++;
    }
    return changed ? out : null;
  }
  // Every rule of a list, and the rules inside its grouping and nested rules: a style rule's selector is widened (a rule
  // whose new selector does not parse keeps its own). How many selectors changed.
  function stateWalk(rules) {
    var n = 0;
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (typeof r.selectorText === 'string') {
        var wider = stateSelector(r.selectorText);
        if (wider !== null) { var before = r.selectorText; r.selectorText = wider; if (r.selectorText !== before) n++; }
      }
      var inner = null;
      try { inner = r.cssRules; } catch (x) { inner = null; }
      if (inner && inner.length) n += stateWalk(inner);
    }
    return n;
  }
`;
const FORCE_SOURCE = String.raw`
  var STATE_NAMES = { hover: 1, active: 1, 'focus-visible': 1 }, STATE_ORDER = ['hover', 'active', 'focus-visible', 'focus'];
  var stateSheets = new WeakSet(), stateForced = [], stateWatching = false;
  // The document's style sheets not yet rewritten (a sheet replaced since is a new one).
  function stateRewrite() {
    var sheets = document.styleSheets;
    for (var i = 0; i < sheets.length; i++) {
      var sheet = sheets[i], rules = null;
      if (stateSheets.has(sheet)) continue;
      stateSheets.add(sheet);
      try { rules = sheet.cssRules; } catch (x) { rules = null; }
      if (rules) stateWalk(rules);
    }
  }
  function stateFind(selector) { try { return document.querySelector(selector); } catch (x) { return null; } }
  // Each element's tokens, from what is forced now: written where they changed, taken away where nothing is forced.
  function stateApply() {
    var list = [];
    function add(el, name) {
      for (var k = 0; k < list.length; k++) if (list[k].el === el) { if (list[k].names.indexOf(name) < 0) list[k].names.push(name); return; }
      list.push({ el: el, names: [name] });
    }
    for (var i = 0; i < stateForced.length; i++) {
      var f = stateForced[i], el = f.preview ? stateFind(f.selector) : f.el;
      if (!el || !el.isConnected) continue;
      if (f.state === 'focus-visible') { add(el, 'focus-visible'); add(el, 'focus'); }
      else for (var up = el; up; up = up.parentElement) add(up, f.state);
    }
    var had = document.querySelectorAll('[data-li-state]');
    for (var h = 0; h < had.length; h++) {
      var kept = false;
      for (var k = 0; k < list.length; k++) if (list[k].el === had[h]) kept = true;
      if (!kept) had[h].removeAttribute('data-li-state');
    }
    list.forEach(function (item) {
      var value = STATE_ORDER.filter(function (name) { return item.names.indexOf(name) >= 0; }).join(' ');
      if (item.el.getAttribute('data-li-state') !== value) item.el.setAttribute('data-li-state', value);
    });
  }
  // A check reads the forced state itself: transitions it started end at once (an endless animation cannot, and runs on).
  function stateSettle() {
    if (LIVE || typeof document.getAnimations !== 'function') return;
    var running = document.getAnimations();
    for (var i = 0; i < running.length; i++) if (typeof CSSTransition === 'function' && running[i] instanceof CSSTransition) { try { running[i].finish(); } catch (x) { void x; } }
  }
  var statePlainAct = act;
  act = function (s) {
    if (!s || s.do !== 'state') return statePlainAct(s);
    if (!STATE_NAMES[s.state]) return Promise.resolve({ ok: false, error: 'unknown-action' });
    var el = one(s.selector);
    if (!el) return Promise.resolve({ ok: false, missing: true });
    stateRewrite();
    stateForced = stateForced.filter(function (f) { return f.preview || f.el !== el || f.state !== s.state; });
    if (s.on !== false) stateForced.push({ el: el, state: s.state });
    stateApply();
    stateSettle();
    return acted().then(function () { return { ok: true }; });
  };
  // The outline: an element's attributes as the harness lists them, without data-li-state (its rows are in tree order).
  var statePlainOutline = outline;
  outline = function () {
    var rows = statePlainOutline(), all = document.getElementsByTagName('*');
    for (var i = 0; i < rows.length && i < all.length; i++) {
      var el = all[i];
      if (!el.hasAttribute('data-li-state')) continue;
      var attrs = [];
      for (var k = 0; k < el.attributes.length && attrs.length < MAX_ATTRS; k++) {
        var a = el.attributes[k];
        if (a.name === 'id' || a.name === 'class' || a.name === 'data-li-state') continue;
        attrs.push([a.name, a.value.length > MAX_ATTR ? a.value.slice(0, MAX_ATTR) + '…' : a.value]);
      }
      rows[i].a = attrs;
    }
    return rows;
  };
  // A preview: the switcher's choices; a style sheet that arrives later (live CSS, a page's script) is rewritten too.
  function stateChanged() { if (stateForced.length) { stateRewrite(); stateApply(); } }
  if (LIVE) window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.li !== NONCE || e.source !== window.parent || d.kind !== 'state' || !d.states || typeof d.states !== 'object') return;
    stateForced = stateForced.filter(function (f) { return !f.preview; });
    for (var selector in d.states) if (Object.prototype.hasOwnProperty.call(d.states, selector) && STATE_NAMES[d.states[selector]]) stateForced.push({ preview: true, selector: selector, state: d.states[selector] });
    if (stateForced.length) stateRewrite();
    stateApply();
    if (!stateWatching && stateForced.length && typeof MutationObserver === 'function') {
      stateWatching = true;
      new MutationObserver(stateChanged).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
    }
  });
`;
const oneLine = (source: string) => source.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
/** The rewrite alone (stateSelector, stateWalk), as one line: pure functions of a selector and of a rule list, which the tests run in Node. */
export const HARNESS_STATE_REWRITE = oneLine(REWRITE_SOURCE);
/** The states part as one line (comment lines dropped, the rest joined), like HARNESS_SOURCE: it adds no line to the document. */
export const HARNESS_STATES = `${HARNESS_STATE_REWRITE} ${oneLine(FORCE_SOURCE)}`;
/** Where the part goes: just before the harness's own error listener, as the module, design and live CSS parts do. */
export const STATES_ANCHOR = "window.addEventListener('error', function (e) {";
/** A harness with the states part in it (webDocument's harness part). */
export const withStatesPart = (harness: string): string => harness.replace(STATES_ANCHOR, () => `${HARNESS_STATES} ${STATES_ANCHOR}`);

/**
 * A runner that answers `state` steps: the page runs with the states part in its frame (after any part the page already
 * has: the design checks'), and the harness answers the step as an action.
 */
export const withStates = (run: WebRunner): WebRunner => page => {
  const design = page.design;
  return run({ ...page, design: design ? harness => withStatesPart(design(harness)) : withStatesPart });
};
