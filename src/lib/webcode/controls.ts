import type { WebControl, WebDesignMode, WebDesignPanel, WebDesignState, WebDesignValue, WebExample, WebExercise, WebFiles, WebFilesPart, WebLessonContent, WebStep } from './lesson';

/*
 * UI-0 (W18): the design control panel's pure part (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, W18 實作紀錄). A
 * panel's state (each control's value by its id) is the one source of truth; the page's style.css is made from it here,
 * deterministically: custom properties first (on :root), then one rule per selector in the order the controls first name
 * it, each declaration in the controls' order; from the intermediate mode on, each declaration is annotated with the
 * label of the control it comes from. A value the control does not allow is never written (a color is #rrggbb, a number
 * within its range and on its step, a scale's or weight's one of its values, a keyword one of its values that cannot end
 * the declaration: W18b), so no text from a value reaches the CSS but what the lesson lists. W18d (DSY-0): a token
 * reference is one of the token names its control lists, written as var(--name); and a rule's declaration may set a
 * custom property (a token scoped to a selector: a theme's or a brand's override).
 * Nothing here parses CSS back into a state: in the advanced mode, CSS edited by hand replaces the panel's CSS until the
 * learner goes back to the controls (components/curriculum/webcode-controls.tsx).
 *
 * The lesson page's panel (a chunk of its own) and the validator (lesson.ts webContentProblems) use this module; so do the
 * course files, which build a panel exercise or example from its states (designExercise, designExample). It declares
 * and computes nothing at its top level (no call, no spread): lesson.ts is on every lesson page, and a bundler drops an
 * import it can see has no side effects, so the validator's import brings none of this module to the pages.
 */

export const DESIGN_MODES: readonly WebDesignMode[] = ['beginner', 'intermediate', 'advanced', 'challenge'];
const PANEL_MODES: readonly WebDesignMode[] = ['beginner', 'intermediate', 'advanced'];
/** A design with a panel (beginner, intermediate or advanced), not a challenge. W18c: nor an advanced HTML fragment (`edit`). */
export const isPanel = <T extends { mode: WebDesignMode }>(d: T | undefined): d is Exclude<T, { mode: 'challenge' } | { edit: 'html' }> => !!d && d.mode !== 'challenge' && !('edit' in d);
/** W18c: an advanced exercise on the page's HTML fragment (lesson.ts WebHtmlFragmentDesign): the editor, no panel. */
export const isHtmlFragment = (d: { mode: WebDesignMode } | undefined): boolean => !!d && 'edit' in d;

/** The lengths a length or a scale may set: font size, line height, margins, paddings and gaps; W17: an outline's width. */
const LENGTHS = ['font-size', 'line-height', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'margin-block', 'margin-inline',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'padding-block', 'padding-inline', 'gap', 'row-gap', 'column-gap', 'outline-width'];
/**
 * The CSS properties each kind of control may set: the controls W18 builds for the first UI lessons (color and
 * background, font size and weight, line height, spacing and padding), and W18b's keywords for UI07 (a font stack and
 * how text breaks into lines). W17: the keyboard focus's outline (its width and color, for UI12; the rule's selector
 * names the state, `.btn:focus-visible`). W18d: a reference to a token (var(--name)) for the colors, lengths, weight and
 * font. A custom property (a token, on :root or W18d in a rule) may hold any kind.
 */
export const CONTROL_PROPERTIES: Readonly<Record<WebControl['input'], readonly string[]>> = {
  color: ['color', 'background-color', 'outline-color'],
  length: LENGTHS,
  number: ['line-height'],
  scale: LENGTHS,
  weight: ['font-weight'],
  keyword: ['font-family', 'white-space', 'overflow-wrap', 'word-break', 'line-break'],
  // W18d: a component's property may follow a token: its colors, lengths, weight and font.
  token: ['color', 'background-color', 'outline-color', ...LENGTHS, 'font-weight', 'font-family'],
};
/**
 * W18b: the keywords a keyword control may set each line-breaking property to: CSS Text 3's (Candidate Recommendation
 * Draft 2026-08-14), which CSS Text 4 keeps (white-space's six as values of the shorthand). Left out: word-break's
 * deprecated break-word (it is overflow-wrap: anywhere), CSS Text 4's further values (white-space's longhand keywords
 * such as wrap or collapse; word-break: auto-phrase, for Japanese), none of which UI07 needs.
 */
export const KEYWORD_VALUES: Readonly<Record<string, readonly string[]>> = {
  'white-space': ['normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces'],
  'overflow-wrap': ['normal', 'break-word', 'anywhere'],
  'word-break': ['normal', 'break-all', 'keep-all'],
  'line-break': ['auto', 'loose', 'normal', 'strict', 'anywhere'],
};
/** One family of a font stack: a "quoted name" (no quote or backslash inside), or names of letters, digits and - (not starting with a digit), spaces between. */
const FAMILY = /^ *(?:"[^"\\]+"|-?\p{L}[\p{L}\p{N}-]*(?: +-?\p{L}[\p{L}\p{N}-]*)*) *$/u;
/**
 * W18b: a keyword control's value nothing can break out of: the shape of a font stack (families separated by commas),
 * at most 200 characters, no control characters, ; { } < > or comment marks. Every value a keyword control may list has
 * this shape (a line-breaking keyword, a font stack, a single keyword for a token), so `cssValue` also asks it.
 */
const stackShape = (v: string) => v.length > 0 && v.length <= 200 && v === v.trim() && !/[\p{Cc};{}<>]|\/\*|\*\//u.test(v) && v.split(',').every(f => FAMILY.test(f));
/** The CSS-wide keywords (and default), which no family name may contain: a stack with one is not a font-family value. */
const CSS_WIDE = ['inherit', 'initial', 'unset', 'revert', 'revert-layer', 'default'];
/** W18b: a font-family value: a font stack, its unquoted names none of the CSS-wide keywords. */
export const fontStack = (v: unknown): v is string => typeof v === 'string' && stackShape(v)
  && v.split(',').every(f => /^ *"/.test(f) || !f.trim().split(/ +/).some(w => CSS_WIDE.includes(w.toLowerCase())));
/** W18b: whether a keyword control may list a value for its target: the property's keywords, a font stack, or for a token a font stack or a single keyword. */
export function keywordAllowed(target: WebControl['target'], v: unknown): boolean {
  if (typeof v !== 'string') return false;
  if ('variable' in target || isToken(target.property)) return fontStack(v) || /^[a-z][a-z-]*$/.test(v);
  return target.property === 'font-family' ? fontStack(v) : Object.hasOwn(KEYWORD_VALUES, target.property) && KEYWORD_VALUES[target.property].includes(v);
}
const UNITS = ['px', 'rem', 'em', '%'];
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
/** What each font weight is called (the panel and the reference solution say both). */
export const WEIGHT_NAMES: Readonly<Record<number, string>> = { 100: '極細', 200: '特細', 300: '細', 400: '一般', 500: '中等', 600: '半粗', 700: '粗', 800: '特粗', 900: '極粗' };
const HEX = /^#[0-9a-f]{6}$/i;
/** A custom property's name, as a control's target. */
export const VARIABLE = /^--[a-zA-Z][\w-]*$/;
/** W18d: whether a rule's property is a custom property (a token scoped to the rule's selector). */
const isToken = (property: unknown): property is `--${string}` => typeof property === 'string' && VARIABLE.test(property);
/** A selector a control may write a rule for: no braces, semicolons, comments, angle brackets or escapes, quotes in pairs. */
export const safeSelector = (s: unknown): s is string => typeof s === 'string' && s.trim() !== '' && s.length <= 200 && /^[\w\s.#:>+~*[\]=^$|"'(),-]+$/.test(s)
  && (s.match(/"/g) ?? []).length % 2 === 0 && (s.match(/'/g) ?? []).length % 2 === 0;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** A number as CSS writes it: at most four decimals, no trailing zeros, no float noise (0.1 + 0.2 is 0.3). */
const num = (n: number) => String(Math.round(n * 1e4) / 1e4);
const onStep = (v: number, from: number, step: number) => { const k = (v - from) / step; return Math.abs(k - Math.round(k)) < 1e-6; };

/** A control's value as CSS, or undefined when the control does not allow the value (then nothing is written for it). */
export function cssValue(c: WebControl, v: WebDesignValue | undefined): string | undefined {
  switch (c.input) {
    case 'color': return typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : undefined;
    case 'length': case 'number':
      return isNumber(v) && v >= c.min - 1e-9 && v <= c.max + 1e-9 && onStep(v, c.min, c.step) ? `${num(v)}${c.input === 'length' ? c.unit : ''}` : undefined;
    case 'scale': return isNumber(v) && c.values.includes(v) ? `${num(v)}${c.unit}` : undefined;
    case 'weight': return isNumber(v) && c.values.includes(v) ? String(v) : undefined;
    // W18b: one of the listed values, as written; and never one that could end the declaration (the validator holds the list to its property).
    case 'keyword': return typeof v === 'string' && Array.isArray(c.values) && c.values.includes(v) && stackShape(v) ? v : undefined;
    // W18d: one of the listed token names, written as a reference (a name is letters, digits, _ and -: nothing breaks out).
    case 'token': return typeof v === 'string' && Array.isArray(c.values) && (c.values as readonly string[]).includes(v) && VARIABLE.test(v) ? `var(${v})` : undefined;
    default: return undefined;
  }
}
/** A value as the learner reads it: the CSS value, and a weight's name (700（粗）) or a keyword's name if it has one (anywhere（任何位置都可以斷行）). */
export const formatValue = (c: WebControl, v: WebDesignValue | undefined): string => {
  const css = cssValue(c, v);
  if (css === undefined) return String(v ?? '');
  if (c.input === 'weight') return `${css}（${WEIGHT_NAMES[v as number]}）`;
  const name = c.input === 'keyword' ? c.names?.[c.values.indexOf(css)] : c.input === 'token' ? c.names?.[(c.values as readonly string[]).indexOf(v as string)] : undefined;
  return name ? `${css}（${name}）` : css;
};
/** The values a control allows, in the learner's words (shown beside a field and when a typed value is outside them). */
export function rangeText(c: WebControl): string {
  switch (c.input) {
    case 'color': return '#rrggbb 的顏色，例如 #1e3a5f';
    case 'length': return `${num(c.min)}–${num(c.max)}${c.unit}，每次 ${num(c.step)}${c.unit}`;
    case 'number': return `${num(c.min)}–${num(c.max)}，每次 ${num(c.step)}`;
    case 'scale': return `尺度上的值：${c.values.map(v => num(v) + c.unit).join('、')}`;
    case 'weight': return `字重：${c.values.join('、')}`;
    case 'keyword': return `可以選的值：${c.values.join('、')}`;
    case 'token': return `可以選的 token：${c.values.join('、')}`;
    default: return '';
  }
}
/** The same for a course author (the validator's words). */
function constraintText(c: WebControl): string {
  switch (c.input) {
    case 'color': return '#rrggbb';
    case 'length': return `${num(c.min)}–${num(c.max)}${c.unit} in steps of ${num(c.step)}`;
    case 'number': return `${num(c.min)}–${num(c.max)} in steps of ${num(c.step)}`;
    case 'scale': case 'weight': return `one of ${c.values.join(', ')}`;
    // A font stack has commas of its own: the choices are separated by |.
    case 'keyword': return `one of ${Array.isArray(c.values) ? c.values.join(' | ') : ''}`;
    case 'token': return `one of the tokens ${Array.isArray(c.values) ? c.values.join(', ') : ''}`;
    default: return '';
  }
}

/** A control's label as a CSS comment: one line, never closing the comment early. */
const comment = (label: string) => label.replace(/\s+/g, ' ').replace(/\*\//g, '* /').trim();
const targetOk = (c: WebControl) => 'variable' in c.target ? VARIABLE.test(c.target.variable)
  : safeSelector(c.target.selector) && ((CONTROL_PROPERTIES[c.input] ?? []).includes(c.target.property) || isToken(c.target.property));

/**
 * The page's style.css from a panel's state. Custom properties first, on :root; then a rule per selector (in the order
 * the controls first name it, its whitespace collapsed), declarations in the controls' order. The beginner mode writes
 * the declarations alone; the other modes put the control's label above each (`/* 標題的字級 *\/`).
 */
export function designCss(design: { mode: WebDesignMode; controls: readonly WebControl[] }, state: WebDesignState): string {
  const notes = design.mode !== 'beginner', rules = new Map<string, string[]>();
  const put = (selector: string, property: string, c: WebControl) => {
    const value = cssValue(c, state[c.id]);
    if (value === undefined) return;
    const lines = rules.get(selector) ?? [];
    if (notes) lines.push(`  /* ${comment(c.label)} */`);
    lines.push(`  ${property}: ${value};`);
    rules.set(selector, lines);
  };
  for (const c of design.controls) if ('variable' in c.target && targetOk(c)) put(':root', c.target.variable, c);
  for (const c of design.controls) if ('selector' in c.target && targetOk(c)) put(c.target.selector.trim().replace(/\s+/g, ' '), c.target.property, c);
  return [...rules].map(([selector, lines]) => `${selector} {\n${lines.join('\n')}\n}`).join('\n\n');
}

/** Two states with the same value for every control. */
export const sameState = (a: WebDesignState, b: WebDesignState) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);

// ---- building a panel exercise or example from its states --------------------------------------------------------
/** A panel exercise as a course writes it: states instead of files (each state lists only what it changes). */
export interface DesignExerciseSource extends Omit<WebExercise, 'starter' | 'solution' | 'mistakes' | 'design'> {
  design: WebDesignPanel;
  /** The reference solution: the controls it changes from the initial state. */
  solution: WebDesignState;
  /** Each typical mistake: the controls it changes from the initial state, why it is wrong, and the label of the check it fails. */
  mistakes: { state: WebDesignState; why: string; fails: string }[];
}
/**
 * A panel exercise: its starter, solution and mistakes are the CSS the controls make from the initial state, the
 * solution's and each mistake's (a state lists what it changes; the rest keep their initial values).
 */
export function designExercise(x: DesignExerciseSource): WebExercise {
  const { design, solution, mistakes, ...rest } = x;
  const full = (s: WebDesignState): WebDesignState => ({ ...design.initial, ...s });
  const files = (s: WebDesignState): WebFilesPart => ({ css: designCss(design, s) });
  const solved = full(solution);
  return { ...rest, design: { ...design, solution: solved }, starter: files(design.initial), solution: files(solved),
    mistakes: mistakes.map(m => ({ files: files(full(m.state)), why: m.why, fails: m.fails, state: full(m.state) })) };
}
/** A panel example as a course writes it: its page without style.css (made from the initial state). */
export interface DesignExampleSource extends Omit<WebExample, 'files' | 'design'> { files: Omit<WebFiles, 'css'>; design: WebDesignPanel }
export function designExample(e: DesignExampleSource): WebExample {
  const { files, design, ...rest } = e;
  return { ...rest, files: { ...files, css: designCss(design, design.initial) }, design };
}

// ---- validation (webContentProblems) -------------------------------------------------------------------------------
const LINK = /<link\b[^>]*\bhref\s*=\s*(["'])(?:\.\/)?style\.css\1[^>]*>/i;
/** The class names and ids the HTML writes (in its class and id attributes). */
function namesIn(html: string): { classes: Set<string>; ids: Set<string> } {
  const classes = new Set<string>(), ids = new Set<string>();
  for (const m of html.matchAll(/\b(class|id)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (m[1].toLowerCase() === 'class') for (const name of value.split(/\s+/)) { if (name) classes.add(name); }
    else ids.add(value);
  }
  return { classes, ids };
}
/**
 * What a page shown with a panel needs: its HTML links style.css after its own styles (so the controls' values apply
 * last), the classes and ids the controls' selectors name are in its HTML, and the tokens they set are used there.
 */
function panelPageProblems(html: string, design: WebDesignPanel, at: string): string[] {
  const p: string[] = [], link = LINK.exec(html);
  if (!link) p.push(`${at}: the page's HTML links style.css (<link rel="stylesheet" href="style.css">) after its own styles, so the controls' CSS applies last`);
  else if (html.toLowerCase().lastIndexOf('<style') > link.index) p.push(`${at}: the page's HTML links style.css after its own <style>, so the controls' CSS applies last`);
  const { classes, ids } = namesIn(html);
  const controls = Array.isArray(design.controls) ? design.controls : [];
  // W18d: a token is used when the page references it, or when a token control may point at it.
  const listed = new Set(controls.flatMap(c => c?.input === 'token' && Array.isArray(c.values) ? c.values : []));
  const set = new Set(controls.map(c => tokenSet(c?.target)).filter((v): v is string => !!v));
  for (const c of controls) {
    if (!c?.target) continue;
    const token = tokenSet(c.target);
    if (token && VARIABLE.test(token) && !html.includes(`var(${token}`) && !listed.has(token)) p.push(`${at}: control ${c.id} sets ${token}, which the page never uses (no var(${token}) in its HTML)`);
    // W18d: every token a reference may name exists: the page declares it (--name: in its HTML) or a control sets it.
    if (c.input === 'token' && Array.isArray(c.values)) for (const v of c.values) if (typeof v === 'string' && !set.has(v) && !html.includes(`${v}:`)) p.push(`${at}: control ${c.id} may point at ${v}, which neither the page (no ${v}: in its HTML) nor a control sets`);
    if ('variable' in c.target) continue;
    if (!safeSelector(c.target.selector)) continue;
    for (const m of c.target.selector.replace(/(["']).*?\1/g, '').matchAll(/([.#])(-?[_a-zA-Z][\w-]*)/g)) {
      if (!(m[1] === '.' ? classes : ids).has(m[2])) p.push(`${at}: control ${c.id} targets ${c.target.selector}, and the page's HTML has no ${m[1] === '.' ? 'class' : 'id'} ${m[2]}`);
    }
  }
  return p;
}
const FONT_STACK_TEXT = 'a font stack: families separated by commas, each a "quoted name" (no quotes, backslashes or control characters inside) or a name of letters, digits, hyphens and spaces, its words not starting with a digit (a generic family such as sans-serif is one), none of them inherit, initial, unset, revert, revert-layer or default; no ; { } < > or comments; at most 200 characters';
/**
 * W18b: a keyword control: 2–12 different values, each one its target may take (the property's keywords, a font stack,
 * or for a token a font stack or a single keyword), and names (if any) one per value, 1–40 characters each. Whether the
 * property is one a keyword control sets is controlProblems' rule, as for every kind.
 */
function keywordProblems(c: Extract<WebControl, { input: 'keyword' }>, at: string): string[] {
  const values: unknown = c.values, names: unknown = c.names, p: string[] = [];
  if (!Array.isArray(values) || values.length < 2 || values.length > 12 || !values.every(v => typeof v === 'string') || new Set(values).size !== values.length) p.push(`${at}: a keyword control offers 2–12 different values (CSS text, as strings)`);
  if (names !== undefined && (!Array.isArray(names) || !Array.isArray(values) || names.length !== values.length || !names.every(n => typeof n === 'string' && n.trim() !== '' && n.length <= 40))) p.push(`${at}: a keyword control's names are one for each value, 1–40 characters each`);
  const t = c.target as Partial<{ selector: string; property: string; variable: string }> | undefined;
  if (!Array.isArray(values) || !t || typeof t !== 'object') return p;
  const token = 'variable' in t || isToken(t.property), property = token ? '' : String(t.property);
  if (!token && !CONTROL_PROPERTIES.keyword.includes(property)) return p;
  const what = token ? `a font stack or a single keyword (a–z and -) for a custom property` : property === 'font-family' ? FONT_STACK_TEXT : `one of the ${property} keywords a control offers (${KEYWORD_VALUES[property].join(', ')})`;
  for (const v of values) if (typeof v === 'string' && !keywordAllowed(c.target, v)) p.push(`${at}: the value ${JSON.stringify(v)} is not ${what}`);
  return p;
}
/** The custom property a control sets, on :root or (W18d) in a rule; undefined for a declaration of a CSS property. */
const tokenSet = (t: Partial<{ selector: string; property: string; variable: string }> | undefined): string | undefined =>
  !t || typeof t !== 'object' ? undefined : 'variable' in t ? (typeof t.variable === 'string' ? t.variable : undefined) : isToken(t.property) ? t.property : undefined;
/**
 * W18d: a token reference: 2–12 different token names (--name: a letter, then letters, digits, _ and -), names (if any)
 * one per value, 1–40 characters each, and never the token the control itself sets (a token cannot point at itself).
 */
function tokenProblems(c: Extract<WebControl, { input: 'token' }>, at: string): string[] {
  const values: unknown = c.values, names: unknown = c.names, p: string[] = [];
  if (!Array.isArray(values) || values.length < 2 || values.length > 12 || !values.every(v => typeof v === 'string' && VARIABLE.test(v)) || new Set(values).size !== values.length) p.push(`${at}: a token control offers 2–12 different token names (--name: a letter, then letters, digits, _ and -)`);
  if (names !== undefined && (!Array.isArray(names) || !Array.isArray(values) || names.length !== values.length || !names.every(n => typeof n === 'string' && n.trim() !== '' && n.length <= 40))) p.push(`${at}: a token control's names are one for each value, 1–40 characters each`);
  const self = tokenSet(c.target as Partial<{ selector: string; property: string; variable: string }>);
  if (self && Array.isArray(values) && values.includes(self)) p.push(`${at} sets ${self} and lists it among its values: a token cannot point at itself`);
  return p;
}
function controlProblems(c: WebControl, at: string): string[] {
  const p: string[] = [];
  if (!c || typeof c !== 'object') return [`${at} is an object`];
  if (typeof c.label !== 'string' || !c.label.trim() || c.label.length > 40) p.push(`${at} needs a label (1–40 characters)`);
  const kinds = Object.keys(CONTROL_PROPERTIES);
  if (!kinds.includes(c.input)) return [...p, `${at} is a ${kinds.join(', ')} control`];
  const range = (unit: boolean) => {
    const r = c as { unit?: string; min: number; max: number; step: number };
    if ((unit && !UNITS.includes(r.unit ?? '')) || !isNumber(r.min) || !isNumber(r.max) || !isNumber(r.step) || r.min < 0 || r.min >= r.max || r.step <= 0
      || (r.max - r.min) / r.step > 1000 || !onStep(r.max, r.min, r.step)) p.push(`${at}: a ${c.input} has ${unit ? `a unit (${UNITS.join(', ')}), ` : ''}a min of 0 or more below its max, and a step above 0 that reaches the max from the min (at most 1000 steps)`);
  };
  if (c.input === 'length') range(true);
  if (c.input === 'number') range(false);
  if (c.input === 'scale') {
    if (![...UNITS, ''].includes(c.unit)) p.push(`${at}: a scale's unit is ${UNITS.join(', ')} or '' (none)`);
    if (!Array.isArray(c.values) || c.values.length < 2 || c.values.length > 20 || !c.values.every(v => isNumber(v) && v >= 0) || c.values.some((v, i) => i > 0 && v <= c.values[i - 1])) p.push(`${at}: a scale has 2–20 values of 0 or more, in increasing order`);
  }
  if (c.input === 'weight' && (!Array.isArray(c.values) || c.values.length < 2 || !c.values.every(v => WEIGHTS.includes(v)) || c.values.some((v, i) => i > 0 && v <= c.values[i - 1]))) p.push(`${at}: a weight control offers 2–9 font weights (100, 200 … 900), in increasing order`);
  if (c.input === 'keyword') p.push(...keywordProblems(c, at));
  if (c.input === 'token') p.push(...tokenProblems(c, at));
  const t = c.target as Partial<{ selector: string; property: string; variable: string }> | undefined;
  if (!t || typeof t !== 'object') p.push(`${at} needs a target: { selector, property } or { variable }`);
  else if ('variable' in t) {
    if (typeof t.variable !== 'string' || !VARIABLE.test(t.variable) || 'selector' in t || 'property' in t) p.push(`${at} sets a custom property (variable: '--name') and nothing else`);
  } else {
    if (!safeSelector(t.selector)) p.push(`${at} needs a selector without braces, semicolons, comments, angle brackets or escapes (quotes in pairs)`);
    const allowed = CONTROL_PROPERTIES[c.input];
    // W18d: a rule's declaration may set a custom property (a token scoped to the selector) with any kind of control.
    if (typeof t.property !== 'string' || (!allowed.includes(t.property) && !isToken(t.property))) p.push(`${at} sets ${String(t.property)}, which a ${c.input} control does not set (it sets ${allowed.join(', ')}; or a custom property)`);
    else if (c.input === 'scale' && c.unit === '' && t.property !== 'line-height' && !isToken(t.property)) p.push(`${at}: a scale without a unit sets line-height (or a custom property)`);
  }
  return p;
}
/** A state of a panel: a valid value for each control, no others. */
function stateProblems(design: WebDesignPanel, state: unknown, what: string): string[] {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return [`${what} is a value for each control by its id`];
  const s = state as WebDesignState, controls = Array.isArray(design.controls) ? design.controls.filter(c => c && typeof c === 'object') : [];
  const p: string[] = [];
  for (const c of controls) {
    if (!(c.id in s)) p.push(`${what} has no value for ${c.id}`);
    else if (CONTROL_PROPERTIES[c.input] && cssValue(c, s[c.id]) === undefined) p.push(`${what}: ${c.id} is ${JSON.stringify(s[c.id])}, outside its constraints (${constraintText(c)})`);
  }
  for (const k of Object.keys(s)) if (!controls.some(c => c.id === k)) p.push(`${what} has a value for ${k}, which is not one of its controls`);
  return p;
}
/** A panel: 1–24 controls with unique ids, labels and targets, each well formed, and a valid initial state. */
function panelProblems(design: WebDesignPanel, at: string): string[] {
  const p: string[] = [];
  if (!Array.isArray(design.controls) || design.controls.length < 1 || design.controls.length > 24) return [`${at} has 1–24 controls`];
  const ids = new Set<string>(), labels = new Set<string>(), targets = new Set<string>();
  design.controls.forEach((c, i) => {
    const id = typeof c?.id === 'string' && /^[a-z][a-z0-9-]*$/.test(c.id) ? c.id : undefined;
    if (!id) p.push(`${at}: control ${i + 1} needs an id of lower-case letters, digits and -, starting with a letter`);
    else if (ids.has(id)) p.push(`${at}: control id ${id} is used twice`);
    if (id) ids.add(id);
    p.push(...controlProblems(c, `${at}: control ${id ?? i + 1}`));
    if (typeof c?.label === 'string') { if (labels.has(c.label)) p.push(`${at}: the label ${c.label} is used twice`); labels.add(c.label); }
    const t = c?.target as Partial<{ selector: string; property: string; variable: string }> | undefined;
    const key = !t ? '' : 'variable' in t ? String(t.variable) : `${String(t.selector).trim().replace(/\s+/g, ' ')} { ${String(t.property)}`;
    if (key && targets.has(key)) p.push(`${at}: two controls set ${key.replace(' { ', ' ')}`);
    targets.add(key);
  });
  // W18d: no choice of the token controls makes a cycle (a token that, through references, points at itself).
  const edges = new Map<string, string[]>();
  for (const c of design.controls) {
    const from = tokenSet(c?.target as Partial<{ selector: string; property: string; variable: string }>);
    // (A token that lists itself is the control's own problem: tokenProblems.)
    if (from && c?.input === 'token' && Array.isArray(c.values)) edges.set(from, [...(edges.get(from) ?? []), ...c.values.filter(v => v !== from)]);
  }
  const reaches = (from: string, to: string, seen: Set<string>): boolean => (edges.get(from) ?? []).some(n => {
    if (n === to) return true;
    if (seen.has(n)) return false;
    seen.add(n);
    return reaches(n, to, seen);
  });
  for (const from of edges.keys()) if (reaches(from, from, new Set())) { p.push(`${at}: the token controls can make ${from} point at itself through other tokens (a cycle)`); break; }
  return [...p, ...stateProblems(design, design.initial, `${at}: the initial state`)];
}
const checkLabels = (steps: WebStep[]) => Array.isArray(steps) ? steps.flatMap(s => 'check' in s ? [s.label] : []) : [];
/** A part made of style.css alone. */
const cssOnly = (files: WebFilesPart | undefined): files is { css: string } => !!files && Object.keys(files).length === 1 && typeof files.css === 'string';
/** W18c: a part made of index.html alone. */
const htmlOnly = (files: WebFilesPart | undefined): files is { html: string } => !!files && Object.keys(files).length === 1 && typeof files.html === 'string';
/**
 * W18c: what the markup of an HTML fragment exercise may not hold, as the lesson writes it (starter, solution, mistakes):
 * the page's script and styles are its fixed files, so the fragment has no script, style sheet, link, inline style or
 * event handler attribute. The learner's own edits run in the same sandboxed frame as every web-code page.
 */
const NOT_MARKUP: readonly [RegExp, string][] = [[/<script\b/i, 'a script'], [/<style\b/i, 'a style element'], [/<link\b/i, 'a link element'],
  [/<[^>]*\sstyle\s*=/i, 'an inline style'], [/<[^>]*\son[a-z]+\s*=/i, 'an event handler attribute']];

/**
 * W18c (IXD-1b; D1): an advanced exercise on the page's markup. The learner edits the relevant HTML fragment (the
 * starter is index.html alone); the page's styles and script are fixed (style.css, script.js), never its HTML. The
 * solution and each mistake are that fragment too; a mistake names the check it fails and has no state (there is no
 * panel). Nothing in the fragments the lesson writes is a script, a style or an event handler.
 */
function htmlFragmentProblems(x: WebExercise, d: object, at: string): string[] {
  const p: string[] = [];
  const design = d as { mode?: unknown; edit?: unknown };
  if (design.mode !== 'advanced' || design.edit !== 'html') p.push(`${at}: an exercise on the page's markup is { mode: 'advanced', edit: 'html' }`);
  if (['controls', 'initial', 'solution'].some(k => k in d)) p.push(`${at} edits the page's HTML: it has no controls or states (no panel)`);
  const fixed = x.fixed ?? {};
  if (fixed.html !== undefined) p.push(`${at} (advanced, HTML): the page's HTML is the starter the learner edits, not a fixed file`);
  if (fixed.ts !== undefined || fixed.modules !== undefined || fixed.sw !== undefined) p.push(`${at} (advanced, HTML): the fixed files are the page's style.css and script.js only (no script.ts, modules or sw.js)`);
  if (!htmlOnly(x.starter)) p.push(`${at} (advanced, HTML): the starter is only the page's HTML (index.html), the fragment the learner edits; its styles and script are fixed`);
  if (!htmlOnly(x.solution)) p.push(`${at} (advanced, HTML): the solution is only the page's HTML (index.html)`);
  const parts: [string, WebFilesPart | undefined][] = [['the starter', x.starter], ['the solution', x.solution], ...(x.mistakes ?? []).map((m, i): [string, WebFilesPart | undefined] => [`mistake ${i + 1}`, m?.files])];
  for (const [what, files] of parts) {
    const html = files?.html;
    if (typeof html !== 'string') continue;
    for (const [re, name] of NOT_MARKUP) if (re.test(html)) p.push(`${at}: ${what}'s HTML has ${name}; the fragment is markup only (the page's script and styles are fixed)`);
  }
  if (typeof x.starter?.html === 'string' && x.starter.html === x.solution?.html) p.push(`${at}: the solution is the starter`);
  (x.mistakes ?? []).forEach((m, i) => {
    const one = `${at}: mistake ${i + 1}`;
    if (!m) return;
    if (m.state !== undefined) p.push(`${one} is a state of the controls only in an exercise with a design panel`);
    if (m.fails === undefined) p.push(`${one} names the check it fails (fails)`);
    if (!htmlOnly(m.files)) p.push(`${one}'s files are only the page's HTML (index.html)`);
    else if (m.files.html === x.solution?.html) p.push(`${one} is the solution`);
  });
  return p;
}

/**
 * W18's rules for a web-code lesson (lesson.ts webContentProblems): the modes the lesson states and each design's; a
 * panel's controls and states; a panel page's HTML; that a panel exercise's starter, solution and mistakes are the CSS
 * the controls make from its states (the learner edits no file by hand in the beginner and intermediate modes); that a
 * challenge has design checks; and that a mistake's `fails` names one of the exercise's checks. Whether each selector a
 * control names matches an element, and each mistake fails the check it names, is checked in a browser
 * (webBehaviourProblems).
 */
export function designContentProblems(content: WebLessonContent): string[] {
  const p: string[] = [];
  const designs = [...content.examples.map(e => ({ at: `example ${e.id}`, mode: e.design?.mode })), ...content.exercises.map(x => ({ at: `exercise ${x.id}`, mode: x.design?.mode }))]
    .filter((d): d is { at: string; mode: WebDesignMode } => d.mode !== undefined);
  const modes = content.modes;
  if (modes !== undefined) {
    if (!Array.isArray(modes) || !modes.length || modes.some(m => !DESIGN_MODES.includes(m)) || new Set(modes).size !== modes.length) p.push(`webCode.modes lists the lesson's design modes, each once: ${DESIGN_MODES.join(', ')}`);
    else for (const m of modes) if (!designs.some(d => d.mode === m)) p.push(`webCode.modes lists ${m}, which no example or exercise uses`);
    for (const x of content.exercises) if (!x.design) p.push(`exercise ${x.id} states its design mode (design) in a lesson with modes`);
  } else if (designs.length) p.push('webCode.modes lists the lesson\'s design modes when an example or exercise has a design');
  for (const d of designs) {
    if (!DESIGN_MODES.includes(d.mode)) p.push(`${d.at}: its design mode is ${DESIGN_MODES.join(', ')}`);
    else if (Array.isArray(modes) && !modes.includes(d.mode)) p.push(`${d.at}: its design mode ${d.mode} is not one of the lesson's (webCode.modes: ${modes.join(', ')})`);
  }
  for (const e of content.examples) {
    if (!e.design || !DESIGN_MODES.includes(e.design.mode)) continue;
    const at = `example ${e.id}`;
    if (!PANEL_MODES.includes(e.design.mode)) { p.push(`${at}: an example's design is a panel (beginner, intermediate or advanced)`); continue; }
    p.push(...panelProblems(e.design, at), ...panelPageProblems(e.files?.html ?? '', e.design, at));
    if (e.files?.ts !== undefined || e.files?.modules !== undefined || e.files?.sw !== undefined) p.push(`${at}: a page with a design panel is HTML (and script.js): no script.ts, modules or sw.js`);
    if (Array.isArray(e.design.controls) && e.files?.css !== designCss(e.design, e.design.initial)) p.push(`${at}: its style.css is not the CSS the controls make from the initial state (build the example with designExample)`);
  }
  for (const x of content.exercises) {
    const at = `exercise ${x.id}`, labels = checkLabels(x.steps), d = x.design;
    (x.mistakes ?? []).forEach((m, i) => { if (m?.fails !== undefined && !labels.includes(m.fails)) p.push(`${at}: mistake ${i + 1} fails "${m.fails}", which is not the label of one of its checks`); });
    if (!d || !DESIGN_MODES.includes(d.mode)) {
      if (x.mistakes?.some(m => m?.state !== undefined)) p.push(`${at}: a mistake is a state of the controls only in an exercise with a design panel`);
      continue;
    }
    if (isHtmlFragment(d)) { p.push(...htmlFragmentProblems(x, d, at)); continue; }
    if (!isPanel(d)) {
      if (['controls', 'initial', 'solution'].some(k => k in d)) p.push(`${at} is a challenge: it has no controls or states (the learner writes the CSS in the editors)`);
      if (!Array.isArray(x.steps) || !x.steps.some(s => 'check' in s && 'category' in s)) p.push(`${at} is a challenge against design requirements: it has a design check (one with a category)`);
      if (x.mistakes?.some(m => m?.state !== undefined)) p.push(`${at}: a mistake is a state of the controls only in an exercise with a design panel`);
      continue;
    }
    p.push(...panelProblems(d, at));
    const fixed = x.fixed ?? {};
    if (fixed.css !== undefined) p.push(`${at}: style.css is the controls' CSS: the fixed files have none (the page's own styles go in a <style> in its HTML)`);
    if (fixed.ts !== undefined || fixed.modules !== undefined || fixed.sw !== undefined) p.push(`${at}: a page with a design panel is HTML (and script.js): no script.ts, modules or sw.js`);
    if (typeof fixed.html === 'string') p.push(...panelPageProblems(fixed.html, d, at));
    if (!Array.isArray(d.controls)) continue;
    if (!cssOnly(x.starter)) p.push(d.mode === 'advanced' ? `${at} (advanced): the starter is only the CSS the controls make (style.css); the learner may then edit it by hand`
      : `${at} (${d.mode}): the learner edits no file by hand (no CSS, HTML or script): the starter is only the CSS the controls make (style.css)`);
    else if (x.starter.css !== designCss(d, d.initial)) p.push(`${at}: the starter is not the CSS the controls make from the initial state (build the exercise with designExercise)`);
    const solutionProblems = stateProblems(d, d.solution, `${at}: the solution state`);
    p.push(...solutionProblems);
    if (!solutionProblems.length && sameState(d.solution, d.initial)) p.push(`${at}: the solution state is the initial state`);
    if (!cssOnly(x.solution) || x.solution.css !== designCss(d, d.solution ?? {})) p.push(`${at}: the solution is not the CSS the controls make from the solution state`);
    (x.mistakes ?? []).forEach((m, i) => {
      const one = `${at}: mistake ${i + 1}`;
      if (!m || m.state === undefined || m.fails === undefined) { p.push(`${one} is a state of the controls (state) and names the check it fails (fails)`); return; }
      const problems = stateProblems(d, m.state, `${one}'s state`);
      p.push(...problems);
      if (!problems.length && !stateProblems(d, d.solution, '').length && sameState(m.state, d.solution)) p.push(`${one}'s state is the solution`);
      if (!cssOnly(m.files) || m.files.css !== designCss(d, m.state)) p.push(`${one}'s files are not the CSS the controls make from its state`);
    });
  }
  return p;
}
