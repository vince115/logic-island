/*
 * Widening a state in a page's style sheets, in place: each `:focus` of a selector becomes `:is(:focus, [mark])`, so that
 * the rule holds for the elements marked with the attribute as well as in the real state. :is() takes the specificity of
 * its most specific argument, and both are one pseudo-class or attribute (0,1,0): the rule keeps its specificity and its
 * place in the cascade; in place, not as a copy, so that a negation stays right.
 *
 * Two parts of the frame use it, with marks of their own: the states a check or the preview's switcher forces (W17,
 * states-frame.ts) and the focus a page has while the learner is not in its frame (FIX-FOCUS, focus-frame.ts).
 *
 * The text follows harness.ts SOURCE: plain ES2017, no backtick, dollar-brace or closing script tag, whole-line comments,
 * every statement ending with a semicolon (the lines are joined into one).
 */
export const WIDEN_SOURCE = String.raw`
  // A selector with each pseudo-class that the pattern finds (after its colon; the first group is its name) widened by the
  // mark for that name, or null when it has none. An escaped character is copied as it is; after a pseudo-element, up to
  // the next combinator, nothing is widened (a pseudo-class there is not one :is() may stand for).
  function widenSelector(text, pattern, mark) {
    var out = '', changed = false, after = false, i = 0, m;
    while (i < text.length) {
      var ch = text.charAt(i);
      if (ch === '\\') { out += text.slice(i, i + 2); i += 2; continue; }
      if (ch === ':' && text.charAt(i + 1) === ':') { out += '::'; i += 2; after = true; continue; }
      if (ch === ' ' || ch === '>' || ch === '+' || ch === '~' || ch === ',' || ch === '(' || ch === ')') after = false;
      if (ch === ':' && !after && (m = pattern.exec(text.slice(i + 1)))) {
        var name = m[1].toLowerCase();
        out += ':is(:' + name + ', ' + mark(name) + ')';
        i += 1 + m[1].length;
        changed = true;
        continue;
      }
      out += ch;
      i++;
    }
    return changed ? out : null;
  }
  // Every rule of a list, and the rules inside its grouping and nested rules (a rule whose new selector does not parse
  // keeps its own). How many selectors changed.
  function widenRules(rules, pattern, mark) {
    var n = 0;
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (typeof r.selectorText === 'string') {
        var wider = widenSelector(r.selectorText, pattern, mark);
        if (wider !== null) { var before = r.selectorText; r.selectorText = wider; if (r.selectorText !== before) n++; }
      }
      var inner = null;
      try { inner = r.cssRules; } catch (x) { inner = null; }
      if (inner && inner.length) n += widenRules(inner, pattern, mark);
    }
    return n;
  }
  // The same for the document's style sheets that are not in the set yet (a sheet replaced since is a new one).
  function widenSheets(known, pattern, mark) {
    var n = 0, sheets = document.styleSheets;
    for (var i = 0; i < sheets.length; i++) {
      var rules = null;
      if (known.has(sheets[i])) continue;
      known.add(sheets[i]);
      try { rules = sheets[i].cssRules; } catch (x) { rules = null; }
      if (rules) n += widenRules(rules, pattern, mark);
    }
    return n;
  }
`;
