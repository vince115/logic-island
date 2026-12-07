import { DISTINCT_PROPERTIES, DISTINCT_STYLES, designResults } from './design';
import { HARNESS_SOURCE } from './harness';
import type { WebRunner } from './lesson';

/*
 * UI-0 (W15, W16): the design checks' part of the frame, in one module that only a lazy import reaches (frame.ts
 * loadDesignLazily), the first time a run has a design step (lesson.ts isDesignStep). A run without one never loads it:
 * its document, its checks and its initial JavaScript are as they were before W15.
 *
 * The frame only measures; design.ts, in the parent page, judges. The part wraps the harness's `check` for the design
 * steps and returns what it measured (`measured`) for each: computed colors with the solid colors behind them (each
 * element on the way to the root) and the first element that paints a box overlapping the part without being one of
 * them, lengths and computed values, boxes in page coordinates, each element described as <tag#id.class> with its place
 * among the selector's matches. Only drawn elements count (getClientRects is not empty).
 *
 * The part's text follows harness.ts SOURCE: plain ES2017, no backtick, dollar-brace or closing script tag; whole-line
 * comments; every statement ends with a semicolon (the lines are joined into one). It uses the harness's own functions
 * (check, one, describe, norm), which it finds in the same scope.
 */
const DESIGN_SOURCE = String.raw`
  var designPlainCheck = check;
  var DESIGN_STEPS = { contrast: 1, color: 1, scale: 1, rank: 1, grouping: 1, align: 1, same: 1, distinct: 1 };
  var DESIGN_EVERY = { text: 1, attr: 1, style: 1, box: 1, name: 1, role: 1, contrast: 1, color: 1 };
  var DESIGN_DISTINCT = __LI_DISTINCT__, DESIGN_DISTINCT_STYLES = __LI_DISTINCT_STYLES__;
  function designBad(selector) { var e = new Error('selector'); e.liSelector = selector; return e; }
  function designQuery(selector) { try { return document.querySelectorAll(selector); } catch (x) { throw designBad(selector); } }
  function designFirst(selector) { try { return document.querySelector(selector); } catch (x) { throw designBad(selector); } }
  // The matches of a selector that are drawn, each with its place among all the matches (from 1).
  function designDrawn(selector) {
    var all = designQuery(selector), drawn = [];
    for (var i = 0; i < all.length; i++) if (all[i].getClientRects().length > 0) drawn.push({ el: all[i], n: i + 1 });
    return { total: all.length, drawn: drawn };
  }
  // What was measured of the drawn matches: every one, or (one) the first only.
  function designItems(selector, firstOnly, measure) {
    var found = designDrawn(selector), list = firstOnly ? found.drawn.slice(0, 1) : found.drawn.slice(0, 200), items = [];
    for (var i = 0; i < list.length; i++) { var m = measure(list[i].el); m.n = list[i].n; if (!m.el) m.el = describe(list[i].el); items.push(m); }
    return { total: found.total, drawn: found.drawn.length, items: items };
  }
  function designNumber(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  // A box in page coordinates (scrolling does not move it).
  function designBox(el) {
    var r = el.getBoundingClientRect(), x = window.scrollX, y = window.scrollY;
    return { left: r.left + x, top: r.top + y, right: r.right + x, bottom: r.bottom + y, width: r.width, height: r.height };
  }
  function designLayer(cs, name) {
    var backdrop = cs.getPropertyValue('backdrop-filter'), mask = cs.getPropertyValue('mask-image') || cs.getPropertyValue('-webkit-mask-image');
    return { el: name, bg: cs.backgroundColor, image: cs.backgroundImage !== 'none', opacity: cs.opacity, filter: cs.filter !== 'none' ? cs.filter : '', backdrop: backdrop && backdrop !== 'none' ? backdrop : '', blend: cs.mixBlendMode, mask: mask && mask !== 'none' ? mask : '' };
  }
  // A color that shows (not transparent, not at alpha 0).
  function designSeen(color) { return !!color && color !== 'transparent' && !/^rgba\([^)]*,\s*0\)$/.test(color) && !/\/\s*0\)$/.test(color); }
  var DESIGN_REPLACED = { IMG: 1, SVG: 1, VIDEO: 1, CANVAS: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, PROGRESS: 1, METER: 1 }, designPainted = null;
  // Every drawn element that paints a box of its own (a background, a border, a shadow, an outline, an image or a
  // control), with its boxes: what may lie behind or over another element without being its ancestor. Read once a check.
  function designPaints() {
    if (designPainted) return designPainted;
    designPainted = [];
    var all = document.body ? document.body.querySelectorAll('*') : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.ownerSVGElement) continue;
      var rects = el.getClientRects();
      if (!rects.length) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility !== 'visible') continue;
      var paints = !!DESIGN_REPLACED[el.tagName.toUpperCase()] || designSeen(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && designNumber(cs.outlineWidth) > 0 && designSeen(cs.outlineColor));
      for (var k = 0; k < 4 && !paints; k++) {
        var side = ['top', 'right', 'bottom', 'left'][k], style = cs.getPropertyValue('border-' + side + '-style');
        paints = style !== 'none' && style !== 'hidden' && designNumber(cs.getPropertyValue('border-' + side + '-width')) > 0 && designSeen(cs.getPropertyValue('border-' + side + '-color'));
      }
      if (paints) designPainted.push({ el: el, rects: Array.prototype.slice.call(rects) });
    }
    return designPainted;
  }
  function designMeets(a, b) { return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5; }
  // Where a part is drawn: the text's own runs (its own text nodes, or else all of its text), kept within its border box;
  // for the other parts (and a pseudo-element) the border box, grown by the outline for an outline.
  function designRegion(el, part, pseudo, c) {
    var box = el.getBoundingClientRect(), out = [];
    if (part === 'text' && !pseudo) {
      var own = [], all = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node;
      while ((node = walker.nextNode())) if (/\S/.test(node.nodeValue)) (node.parentNode === el ? own : all).push(node);
      var nodes = own.length ? own : all;
      for (var i = 0; i < nodes.length; i++) {
        var range = document.createRange();
        range.selectNodeContents(nodes[i]);
        var rects = range.getClientRects();
        for (var j = 0; j < rects.length; j++) {
          var r = { left: Math.max(rects[j].left, box.left), top: Math.max(rects[j].top, box.top), right: Math.min(rects[j].right, box.right), bottom: Math.min(rects[j].bottom, box.bottom) };
          if (r.right > r.left && r.bottom > r.top) out.push(r);
        }
      }
      if (out.length) return out;
    }
    var grow = part === 'outline' ? Math.max(0, (c.offset || 0) + (c.width || 0)) : 0;
    return [{ left: box.left - grow, top: box.top - grow, right: box.right + grow, bottom: box.bottom + grow }];
  }
  // The first element that paints a box over the region and is not the element itself or one of its ancestors (for its
  // own text, a descendant counts too: a badge laid over the text). Then the DOM chain is not what is drawn there.
  function designOverlap(el, part, pseudo, c) {
    var region = designRegion(el, part, pseudo, c), list = designPaints(), inside = part === 'text' && !pseudo;
    for (var i = 0; i < list.length; i++) {
      var other = list[i].el;
      if (other === el || other.contains(el) || (!inside && el.contains(other))) continue;
      for (var j = 0; j < list[i].rects.length; j++) for (var k = 0; k < region.length; k++) if (designMeets(list[i].rects[j], region[k])) return describe(other);
    }
    return '';
  }
  function designLayers(el) {
    var layers = [];
    for (var x = el; x && x.nodeType === 1; x = x.parentElement) layers.push(designLayer(getComputedStyle(x), describe(x)));
    return layers;
  }
  // The colors of a part of an element (or of its pseudo-element) and of every element behind it, up to the root.
  function designColors(el, pseudo, part) {
    var own = getComputedStyle(el, pseudo || null), who = describe(el) + (pseudo || ''), layers = designLayers(el);
    if (pseudo) layers.unshift(designLayer(own, who));
    var c = { el: who, part: part, layers: layers, scheme: getComputedStyle(document.documentElement).colorScheme, size: designNumber(own.fontSize), weight: designNumber(own.fontWeight) };
    if (part === 'border') { c.fg = own.borderTopColor; c.style = own.borderTopStyle; c.width = designNumber(own.borderTopWidth); }
    else if (part === 'outline') { c.fg = own.outlineColor; c.style = own.outlineStyle; c.width = designNumber(own.outlineWidth); c.offset = designNumber(own.outlineOffset); }
    else if (part === 'background') c.fg = own.backgroundColor;
    else { c.fg = own.color; c.fill = own.getPropertyValue('-webkit-text-fill-color'); }
    c.overlap = designOverlap(el, part, pseudo, c);
    return c;
  }
  function designContrast(s, el) {
    var c = designColors(el, s.pseudo, s.part || 'text');
    if (s.against) { var other = designFirst(s.against); c.against = other ? { el: describe(other), layers: designLayers(other) } : null; }
    return c;
  }
  // Computed values (whitespace collapsed), and the measures: the border box's :width and :height (numbers), the text as
  // drawn (:text), the pseudo-elements' content (:before, :after) and how many svg and img it has (:icons).
  function designValues(el, properties) {
    var cs = getComputedStyle(el), v = {}, box = null;
    for (var i = 0; i < properties.length; i++) {
      var p = properties[i];
      if (p === ':width' || p === ':height') { if (!box) box = el.getBoundingClientRect(); v[p] = p === ':width' ? box.width : box.height; }
      else if (p === ':text') v[p] = norm(typeof el.innerText === 'string' ? el.innerText : el.textContent || '');
      else if (p === ':before' || p === ':after') v[p] = getComputedStyle(el, ':' + p).getPropertyValue('content');
      else if (p === ':icons') v[p] = String(el.querySelectorAll('svg, img').length + (/^(svg|img)$/i.test(el.tagName) ? 1 : 0));
      else v[p] = norm(cs.getPropertyValue(p));
    }
    return v;
  }
  // W15: a style check by includes, on one element: the computed value contains the text (case aside).
  function designIncludes(s, el) {
    var actual = norm(getComputedStyle(el, s.pseudo || null).getPropertyValue(s.property)).toLowerCase(), values = Array.isArray(s.value) ? s.value : [s.value], hit = false;
    for (var i = 0; i < values.length; i++) if (actual.indexOf(norm(values[i]).toLowerCase()) >= 0) hit = true;
    return { ok: hit, actual: actual };
  }
  // W15: an existing check on one element (every): the harness's own check, with the selector's first match being it.
  function designEach(s, el) {
    if (s.check === 'style' && s.match === 'includes') return designIncludes(s, el);
    var before = one, taken = false;
    one = function (selector) { if (!taken && selector === s.selector) { taken = true; return el; } return before(selector); };
    try { return designPlainCheck(s); } finally { one = before; }
  }
  function designRank(s) {
    var groups = [];
    for (var g = 0; g < s.selectors.length; g++) {
      var found = designDrawn(s.selectors[g]), items = [];
      for (var i = 0; i < found.drawn.length && i < 200; i++) {
        var el = found.drawn[i].el, item = { el: describe(el) };
        if (s.by === 'contrast' || s.by === 'luminance') item.colors = designColors(el, '', s.part === 'background' ? 'background' : 'text');
        else if (s.by === 'top' || s.by === 'left') item.value = designBox(el)[s.by];
        else if (s.by === 'area') { var b = el.getBoundingClientRect(); item.value = b.width * b.height; }
        else item.value = designNumber(getComputedStyle(el).getPropertyValue(s.by));
        items.push(item);
      }
      groups.push({ selector: s.selectors[g], total: found.total, items: items });
    }
    return { groups: groups };
  }
  function designAlign(s) {
    var m = designItems(s.selector, false, designBox);
    if (s.grid) {
      var c = designFirst(s.grid.container);
      if (!c || !c.getClientRects().length) m.grid = { missing: !c };
      else {
        var cs = getComputedStyle(c), b = designBox(c), l = designNumber(cs.borderLeftWidth) + designNumber(cs.paddingLeft), r = designNumber(cs.borderRightWidth) + designNumber(cs.paddingRight);
        m.grid = { el: describe(c), left: b.left + l, width: b.width - l - r };
      }
    }
    return m;
  }
  function designDistinct(s) {
    var properties = (s.properties || DESIGN_DISTINCT).concat(DESIGN_DISTINCT_STYLES), items = [];
    for (var g = 0; g < s.selectors.length; g++) {
      var found = designDrawn(s.selectors[g]), first = found.drawn[0];
      items.push(first ? { selector: s.selectors[g], total: found.total, el: describe(first.el), v: designValues(first.el, properties) } : { selector: s.selectors[g], total: found.total });
    }
    return { items: items };
  }
  function widthStyles(properties) {
    var out = [];
    for (var i = 0; i < properties.length; i++) { var m = /^(outline|border-(top|right|bottom|left))-width$/.exec(properties[i]); if (m) out.push(m[1] + '-style'); }
    return out;
  }
  function designMeasure(s) {
    var c = s.check;
    if (c === 'contrast') return designItems(s.selector, !s.every, function (el) { return designContrast(s, el); });
    if (c === 'color') return designItems(s.selector, !s.every, function (el) { return { el: describe(el) + (s.pseudo || ''), value: norm(getComputedStyle(el, s.pseudo || null).getPropertyValue(s.property || 'color')) }; });
    // A width that has a style (an outline's, a border side's) is measured with that style, so the result can tell a
    // width that is not drawn (style none or hidden; Chromium still computes outline-width as medium, 3px) from one that is.
    if (c === 'scale') return designItems(s.selector, false, function (el) { return { fs: designNumber(getComputedStyle(el).fontSize), v: designValues(el, s.properties.concat(widthStyles(s.properties))) }; });
    if (c === 'same') return designItems(s.selector, false, function (el) { return { v: designValues(el, s.properties) }; });
    if (c === 'grouping') return designItems(s.selector, false, designBox);
    if (c === 'align') return designAlign(s);
    if (c === 'rank') return designRank(s);
    if (c === 'distinct') return designDistinct(s);
    return designItems(s.selector, false, function (el) { return { r: designEach(s, el) }; });
  }
  check = function (s) {
    designPainted = null;
    var every = s && s.every === true && DESIGN_EVERY[s.check];
    if (!s || !(DESIGN_STEPS[s.check] || every || (s.check === 'style' && s.match === 'includes'))) return designPlainCheck(s);
    // A style check by includes on the first match is answered as a style check is (its words are judge()'s).
    if (!every && s.check === 'style') { var el = one(s.selector); return el ? designIncludes(s, el) : { ok: false, missing: true }; }
    try { return { ok: false, measured: designMeasure(s) }; }
    catch (x) { if (x && x.liSelector !== undefined) return { ok: false, error: 'selector', measured: { bad: x.liSelector } }; throw x; }
  };
`;
/** The design part as one line (comment lines dropped, the rest joined), like HARNESS_SOURCE: it adds no line to the document. */
export const HARNESS_DESIGN = DESIGN_SOURCE.replace('__LI_DISTINCT__', () => JSON.stringify(DISTINCT_PROPERTIES)).replace('__LI_DISTINCT_STYLES__', () => JSON.stringify(DISTINCT_STYLES))
  .split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
/** Where the design part goes in the harness: just before the harness's own error listener, as the module part does (modules-frame.ts). */
export const DESIGN_ANCHOR = "window.addEventListener('error', function (e) {";
if (HARNESS_SOURCE.split(DESIGN_ANCHOR).length !== 2) throw new Error('the harness has no single place for the design part');
/** A harness with the design part in it (webDocument's `design`). */
export const withDesignPart = (harness: string): string => harness.replace(DESIGN_ANCHOR, () => `${HARNESS_DESIGN} ${DESIGN_ANCHOR}`);

/**
 * A runner that answers design steps: the page runs with the design part in its frame, and each design step's result is
 * judged from what the frame measured (design.ts); every other step's result is the runner's own.
 */
export const withDesign = (run: WebRunner): WebRunner => async page => {
  const r = await run({ ...page, design: withDesignPart });
  return { ...r, results: designResults(page.steps, r.results) };
};
