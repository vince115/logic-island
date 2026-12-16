import { describe, expect, it } from 'vitest';
import { CONTROL_PROPERTIES, cssValue, designContentProblems, designCss, designExample, designExercise, fontStack, formatValue, isHtmlFragment, isPanel, KEYWORD_VALUES, keywordAllowed, rangeText, safeSelector, sameState } from '@/lib/webcode/controls';
import { HARNESS_LIVE_CSS, LIVE_ANCHOR, withLiveCss } from '@/lib/webcode/live-css';
import { HARNESS_SOURCE } from '@/lib/webcode/harness';
import { webContentProblems, type WebControl, type WebDesignPanel, type WebDesignValue, type WebExercise, type WebLessonContent } from '@/lib/webcode/lesson';
import { plainDocument as webDocument } from './support/webcode-plain';
import { actionToken, aliasExample, aliasExercise, aliasLesson, breakExercise, buyToken, challengeExercise, darkSurface, darkText, designLessons, fontExercise, hierarchyExample, hierarchyExercise, htmlFragmentExercise, htmlFragmentLesson, keywordLesson, spacingExercise, tokenExercise } from './support/webcode-design-fixture';

/*
 * UI-0 (W18): the design control panel's pure part (src/lib/webcode/controls.ts): the CSS a panel's state makes
 * (deterministic, ordered, grouped, only values the controls allow), the controls' constraints and words, the builders
 * of a panel exercise and example, the validator's rules (webContentProblems) and the preview's live style sheet part.
 * The panel on the lesson page is tests/webcode-controls-dom.test.tsx; the pages in Chromium tests/webcode-runner.test.ts.
 */
const length = (patch: Partial<Extract<WebControl, { input: 'length' }>> = {}): WebControl => ({ id: 'size', label: '字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 40, step: 2, ...patch });
const panel = (mode: WebDesignPanel['mode'], controls: WebControl[]) => ({ mode, controls });

describe('the CSS a panel state makes', () => {
  const controls: WebControl[] = [
    { id: 'title-size', label: '標題的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 40, step: 2 },
    { id: 'gap', label: '間距 token', target: { variable: '--gap' }, input: 'scale', unit: 'px', values: [4, 8, 16] },
    { id: 'desc-color', label: '說明的顏色', target: { selector: '.desc', property: 'color' }, input: 'color' },
    { id: 'title-weight', label: '標題的字重', target: { selector: '  .title ', property: 'font-weight' }, input: 'weight', values: [400, 700] },
    { id: 'line', label: '行高', target: { selector: '.desc', property: 'line-height' }, input: 'number', min: 1, max: 2.4, step: 0.1 },
    { id: 'brand', label: '品牌色', target: { variable: '--brand' }, input: 'color' },
  ];
  const state = { 'title-size': 28, gap: 8, 'desc-color': '#4A5568', 'title-weight': 700, line: 1.6, brand: '#1e5bb8' };
  it('writes custom properties first on :root, then one rule per selector in the order the controls first name it, declarations in the controls\' order', () => {
    expect(designCss(panel('beginner', controls), state)).toBe(':root {\n  --gap: 8px;\n  --brand: #1e5bb8;\n}\n\n.title {\n  font-size: 28px;\n  font-weight: 700;\n}\n\n.desc {\n  color: #4a5568;\n  line-height: 1.6;\n}');
  });
  it('annotates each declaration with its control\'s label from the intermediate mode on, the same in the advanced mode', () => {
    const css = designCss(panel('intermediate', controls), state);
    expect(css).toBe(':root {\n  /* 間距 token */\n  --gap: 8px;\n  /* 品牌色 */\n  --brand: #1e5bb8;\n}\n\n.title {\n  /* 標題的字級 */\n  font-size: 28px;\n  /* 標題的字重 */\n  font-weight: 700;\n}\n\n.desc {\n  /* 說明的顏色 */\n  color: #4a5568;\n  /* 行高 */\n  line-height: 1.6;\n}');
    expect(designCss(panel('advanced', controls), state)).toBe(css);
  });
  it('is deterministic: the same state (in any key order) always makes the same text', () => {
    const shuffled = Object.fromEntries(Object.entries(state).reverse());
    expect(designCss(panel('beginner', controls), shuffled)).toBe(designCss(panel('beginner', controls), state));
    expect(designCss(panel('beginner', controls), { ...state })).toBe(designCss(panel('beginner', controls), state));
  });
  it('writes only values a control allows, so no text from a value reaches the CSS', () => {
    const hostile = { ...state, 'desc-color': 'red; } body { display: none', 'title-size': 29, line: Number.NaN, gap: 5, 'title-weight': 650, brand: '#12345' };
    expect(designCss(panel('beginner', controls), hostile)).toBe('');
    expect(designCss(panel('beginner', controls), { ...hostile, 'title-size': 30 })).toBe('.title {\n  font-size: 30px;\n}');
  });
  it('never closes a comment early, and skips targets that could break out of their rule (the validator reports them)', () => {
    const c = [length({ label: '危險 */ body { display: none } /*' }), length({ id: 'bad', target: { selector: '.a { } .b', property: 'font-size' } }),
      length({ id: 'prop', target: { selector: '.title', property: 'display' } }), length({ id: 'var', target: { variable: '--a;b' as `--${string}` } })];
    const css = designCss(panel('intermediate', c), { size: 20, bad: 20, prop: 20, var: 20 });
    expect(css).toBe('.title {\n  /* 危險 * / body { display: none } /* */\n  font-size: 20px;\n}');
    expect(css.match(/\*\//g)).toHaveLength(1);
  });
  it('formats numbers without float noise and says each value as the learner reads it', () => {
    const lh: WebControl = { id: 'l', label: '行高', target: { selector: 'p', property: 'line-height' }, input: 'number', min: 1, max: 2, step: 0.1 };
    expect(cssValue(lh, 0.1 + 0.2 + 1)).toBe('1.3');
    expect(cssValue(lh, 1.25)).toBeUndefined();
    expect(cssValue(lh, 2.0000000001)).toBe('2');
    expect(cssValue(length(), '20' as unknown as number)).toBeUndefined();
    expect(formatValue(controls[3], 700)).toBe('700（粗）');
    expect(formatValue(controls[2], '#4A5568')).toBe('#4a5568');
    expect(rangeText(length())).toBe('12–40px，每次 2px');
    expect(rangeText(lh)).toBe('1–2，每次 0.1');
    expect(rangeText(controls[1])).toBe('尺度上的值：4px、8px、16px');
    expect(rangeText(controls[3])).toBe('字重：400、700');
    expect(sameState({ a: 1, b: '#000000' }, { b: '#000000', a: 1 })).toBe(true);
    expect(sameState({ a: 1 }, { a: 2 })).toBe(false);
  });
  it('builds only the controls the first UI lessons need: color and background, font size and weight, line height, spacing; W17: the focus outline\'s width and color', () => {
    // W18d (DSY-0) adds token references.
    expect(Object.keys(CONTROL_PROPERTIES)).toEqual(['color', 'length', 'number', 'scale', 'weight', 'keyword', 'token']);
    expect(CONTROL_PROPERTIES.color).toEqual(['color', 'background-color', 'outline-color']);
    expect([CONTROL_PROPERTIES.length, CONTROL_PROPERTIES.scale].map(l => l.filter(p => p.startsWith('outline')))).toEqual([['outline-width'], ['outline-width']]);
    expect(CONTROL_PROPERTIES.weight).toEqual(['font-weight']);
    expect(CONTROL_PROPERTIES.number).toEqual(['line-height']);
    expect(CONTROL_PROPERTIES.length).toEqual(expect.arrayContaining(['font-size', 'line-height', 'margin-bottom', 'padding', 'padding-inline', 'gap', 'row-gap']));
    // Grid and alignment, flexbox, component sizes and states come later, as further kinds and properties.
    expect([...CONTROL_PROPERTIES.length, ...CONTROL_PROPERTIES.scale].filter(p => /radius|grid|flex|^width|^height|min-|max-|justify|align|display/.test(p))).toEqual([]);
    expect(safeSelector('.card > .title:not(.x), [data-kind="a b"]')).toBe(true);
    for (const bad of ['', ' ', '.a{', '.a;', '.a /* x */', 'a<b', '.a\\:b', '[x="y]']) expect(safeSelector(bad), bad).toBe(false);
  });
});

describe('a panel exercise and example built from their states', () => {
  it('makes the starter, the solution and each mistake the CSS of the initial, the solution\'s and the mistake\'s state (each over the initial one)', () => {
    const x = hierarchyExercise();
    const d = x.design as Extract<WebExercise['design'], { solution: unknown }>;
    expect(d.solution).toEqual({ 'title-size': 28, 'title-weight': 700, 'desc-color': '#4a5568', 'buy-bg': '#1e5bb8' });
    expect(x.starter).toEqual({ css: '.title {\n  font-size: 16px;\n  font-weight: 400;\n}\n\n.desc {\n  color: #9e9e9e;\n}\n\n.buy {\n  background-color: #9ec5ff;\n}' });
    expect(x.solution.css).toBe(designCss(d, d.solution));
    expect(x.mistakes[0]).toEqual({ files: { css: designCss(d, { ...d.initial, 'title-size': 28, 'title-weight': 700, 'buy-bg': '#1e5bb8' }) }, why: x.mistakes[0].why, fails: '說明文字達到 AA', state: { ...d.initial, 'title-size': 28, 'title-weight': 700, 'buy-bg': '#1e5bb8' } });
    // Reset goes back to the initial state: the starter.
    expect(x.starter.css).toBe(designCss(d, d.initial));
    const e = hierarchyExample();
    expect(e.files.css).toBe(designCss(e.design!, e.design!.initial));
    const built = designExample({ id: 'x', title: 't', description: 'd', observe: [], design: { mode: 'intermediate', controls: [length({ target: { selector: '.a', property: 'font-size' } })], initial: { size: 20 } },
      files: { html: '<p class="a">a</p>', js: 'console.log(1);' } });
    expect(built.files).toEqual({ html: '<p class="a">a</p>', js: 'console.log(1);', css: '.a {\n  /* 字級 */\n  font-size: 20px;\n}' });
    expect(e.files.html).toContain('<link rel="stylesheet" href="style.css">');
  });
});

describe('validation of design modes, panels and states (webContentProblems)', () => {
  it('accepts the four fixture lessons, one per mode', () => {
    for (const [mode, content] of Object.entries(designLessons())) expect(webContentProblems(content), mode).toEqual([]);
  });
  it('holds a lesson to the modes it states, and every exercise of a design lesson to stating its own', () => {
    const { beginner } = designLessons();
    expect(webContentProblems({ ...beginner, modes: undefined })).toEqual(['webCode.modes lists the lesson\'s design modes when an example or exercise has a design']);
    expect(webContentProblems({ ...beginner, modes: ['beginner', 'advanced'] })).toEqual(['webCode.modes lists advanced, which no example or exercise uses']);
    expect(webContentProblems({ ...beginner, modes: ['beginner', 'beginner'] })).toEqual(['webCode.modes lists the lesson\'s design modes, each once: beginner, intermediate, advanced, challenge']);
    expect(webContentProblems({ ...beginner, modes: ['intermediate'] })).toEqual(expect.arrayContaining(['example card-sizes: its design mode beginner is not one of the lesson\'s (webCode.modes: intermediate)',
      'webCode.modes lists intermediate, which no example or exercise uses']));
    const plain = { ...hierarchyExercise(), id: 'plain', design: undefined, mistakes: [{ files: { css: 'x' }, why: 'w' }] };
    expect(designContentProblems({ ...beginner, exercises: [...beginner.exercises, plain] })).toEqual(['exercise plain states its design mode (design) in a lesson with modes']);
    expect(designContentProblems({ examples: [], exercises: [{ ...hierarchyExercise(), design: { mode: 'expert' } as unknown as WebExercise['design'] }] })).toEqual(expect.arrayContaining(['exercise card-hierarchy: its design mode is beginner, intermediate, advanced, challenge']));
  });
  it('lets the learner edit no file by hand in the beginner and intermediate modes: the starter is only the CSS the controls make', () => {
    const x = hierarchyExercise();
    const edited = { ...x, starter: { ...x.starter, html: '<p>x</p>' } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [edited] })).toEqual(expect.arrayContaining(['exercise card-hierarchy (beginner): the learner edits no file by hand (no CSS, HTML or script): the starter is only the CSS the controls make (style.css)']));
    const spacing = { ...spacingExercise(), starter: { css: '.title { margin-bottom: 4px; }' } };
    expect(designContentProblems({ modes: ['intermediate'], examples: [], exercises: [spacing] })).toEqual(['exercise card-spacing: the starter is not the CSS the controls make from the initial state (build the exercise with designExercise)']);
    const token = { ...tokenExercise(), starter: { css: tokenExercise().starter.css!, js: '' } };
    expect(designContentProblems({ modes: ['advanced'], examples: [], exercises: [token] })).toEqual(['exercise card-token (advanced): the starter is only the CSS the controls make (style.css); the learner may then edit it by hand']);
    const fixedCss = { ...hierarchyExercise(), fixed: { ...hierarchyExercise().fixed, css: 'p {}' } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [fixedCss] })).toEqual(['exercise card-hierarchy: style.css is the controls\' CSS: the fixed files have none (the page\'s own styles go in a <style> in its HTML)']);
  });
  it('checks each control: id, label, kind, its range or values, the property it may set, and unique targets', () => {
    const bad: WebControl[] = [
      length({ id: 'Size' }), length({ id: 'a', label: '' }), length({ id: 'b', label: '字級', unit: 'pt' as 'px' }), length({ id: 'c', label: 'c', min: 20, max: 10 }), length({ id: 'd', label: 'd', step: 3 }),
      { id: 'e', label: 'e', target: { selector: '.title', property: 'line-height' }, input: 'number', min: 1, max: 2, step: 0 },
      { id: 'f', label: 'f', target: { selector: '.title', property: 'margin-top' }, input: 'scale', unit: 'px', values: [8, 4] },
      { id: 'g', label: 'g', target: { selector: '.title', property: 'margin-left' }, input: 'scale', unit: '', values: [1, 2] },
      { id: 'h', label: 'h', target: { selector: '.title', property: 'font-weight' }, input: 'weight', values: [400, 750] },
      { id: 'i', label: 'i', target: { selector: '.title', property: 'border-radius' }, input: 'length', unit: 'px', min: 0, max: 8, step: 1 },
      { id: 'j', label: 'j', target: { selector: '.title', property: 'color' }, input: 'color' },
      { id: 'k', label: 'k', target: { selector: '.title', property: 'color' }, input: 'color' },
      { id: 'l', label: 'l', target: { selector: '.title { }', property: 'color' }, input: 'color' },
      { id: 'm', label: 'm', target: { variable: 'accent' as `--${string}` }, input: 'color' },
      { id: 'n', label: 'n', target: { selector: '.title', property: 'font-size' }, input: 'slider' } as unknown as WebControl,
      length({ id: 'j', label: 'o', target: { selector: '.title', property: 'margin-top' } }),
    ];
    const x = { ...hierarchyExercise(), design: { mode: 'beginner' as const, controls: bad, initial: {}, solution: {} } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [x] })).toEqual(expect.arrayContaining([
      'exercise card-hierarchy: control 1 needs an id of lower-case letters, digits and -, starting with a letter',
      'exercise card-hierarchy: control a needs a label (1–40 characters)',
      'exercise card-hierarchy: control b: a length has a unit (px, rem, em, %), a min of 0 or more below its max, and a step above 0 that reaches the max from the min (at most 1000 steps)',
      'exercise card-hierarchy: control c: a length has a unit (px, rem, em, %), a min of 0 or more below its max, and a step above 0 that reaches the max from the min (at most 1000 steps)',
      'exercise card-hierarchy: control d: a length has a unit (px, rem, em, %), a min of 0 or more below its max, and a step above 0 that reaches the max from the min (at most 1000 steps)',
      'exercise card-hierarchy: control e: a number has a min of 0 or more below its max, and a step above 0 that reaches the max from the min (at most 1000 steps)',
      'exercise card-hierarchy: control f: a scale has 2–20 values of 0 or more, in increasing order',
      'exercise card-hierarchy: control g: a scale without a unit sets line-height (or a custom property)',
      'exercise card-hierarchy: control h: a weight control offers 2–9 font weights (100, 200 … 900), in increasing order',
      'exercise card-hierarchy: control i sets border-radius, which a length control does not set (it sets font-size, line-height, margin, margin-top, margin-right, margin-bottom, margin-left, margin-block, margin-inline, padding, padding-top, padding-right, padding-bottom, padding-left, padding-block, padding-inline, gap, row-gap, column-gap, outline-width; or a custom property)',
      'exercise card-hierarchy: two controls set .title color',
      'exercise card-hierarchy: control l needs a selector without braces, semicolons, comments, angle brackets or escapes (quotes in pairs)',
      'exercise card-hierarchy: control m sets a custom property (variable: \'--name\') and nothing else',
      'exercise card-hierarchy: control n is a color, length, number, scale, weight, keyword, token control',
      'exercise card-hierarchy: control id j is used twice',
      'exercise card-hierarchy: the initial state has no value for a',
    ]));
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [{ ...x, design: { ...x.design, controls: [] } }] })).toEqual(expect.arrayContaining(['exercise card-hierarchy has 1–24 controls']));
  });
  it('holds the initial, solution and mistake states to the controls\' constraints, and the solution and mistakes to their CSS', () => {
    const x = hierarchyExercise(), d = x.design as Extract<WebExercise['design'], { solution: unknown }>;
    const out = { ...x, design: { ...d, initial: { ...d.initial, 'title-size': 41, extra: 1 } } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [out] })).toEqual(expect.arrayContaining([
      'exercise card-hierarchy: the initial state: title-size is 41, outside its constraints (14–40px in steps of 2)',
      'exercise card-hierarchy: the initial state has a value for extra, which is not one of its controls',
    ]));
    const same = { ...x, design: { ...d, solution: d.initial } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [same] })).toEqual(['exercise card-hierarchy: the solution state is the initial state', 'exercise card-hierarchy: the solution is not the CSS the controls make from the solution state']);
    const hand = { ...x, solution: { css: x.solution.css + '\n.price { color: red; }' } };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [hand] })).toEqual(['exercise card-hierarchy: the solution is not the CSS the controls make from the solution state']);
    const mistakes = { ...x, mistakes: [{ files: x.mistakes[0].files, why: 'a' }, { ...x.mistakes[1], fails: '沒有這一項' }, { ...x.mistakes[2], state: d.solution, files: x.solution }, { ...x.mistakes[0], files: { css: 'p {}' } }, { ...x.mistakes[0], state: { ...x.mistakes[0].state, 'buy-bg': 'navy' } }] };
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [mistakes] })).toEqual([
      'exercise card-hierarchy: mistake 2 fails "沒有這一項", which is not the label of one of its checks',
      'exercise card-hierarchy: mistake 1 is a state of the controls (state) and names the check it fails (fails)',
      'exercise card-hierarchy: mistake 3\'s state is the solution',
      'exercise card-hierarchy: mistake 4\'s files are not the CSS the controls make from its state',
      'exercise card-hierarchy: mistake 5\'s state: buy-bg is "navy", outside its constraints (#rrggbb)',
      'exercise card-hierarchy: mistake 5\'s files are not the CSS the controls make from its state',
    ]);
  });
  it('checks the page: style.css linked after its own styles, the classes and ids the controls target in its HTML, the tokens they set used', () => {
    const x = hierarchyExercise(), html = x.fixed!.html!;
    const at = (h: string, c = x) => designContentProblems({ modes: [c.design!.mode], examples: [], exercises: [{ ...c, fixed: { html: h } }] });
    expect(at(html.replace('<link rel="stylesheet" href="style.css">', ''))).toEqual(['exercise card-hierarchy: the page\'s HTML links style.css (<link rel="stylesheet" href="style.css">) after its own styles, so the controls\' CSS applies last']);
    expect(at(html.replace('<link rel="stylesheet" href="style.css">', '').replace('<style>', '<link rel="stylesheet" href="style.css"><style>'))).toEqual(['exercise card-hierarchy: the page\'s HTML links style.css after its own <style>, so the controls\' CSS applies last']);
    expect(at(html.replace('class="desc"', 'class="description"'))).toEqual(['exercise card-hierarchy: control desc-color targets .desc, and the page\'s HTML has no class desc']);
    const t = tokenExercise();
    expect(at(t.fixed!.html!.replace('var(--accent)', '#9ec5ff'), t)).toEqual(['exercise card-token: control accent sets --accent, which the page never uses (no var(--accent) in its HTML)']);
    const withId = designExercise({ ...hierarchyExercise(), design: { mode: 'beginner', controls: [{ id: 'c', label: 'c', target: { selector: '#hero .title, [data-x=".nope"]', property: 'color' }, input: 'color' }], initial: { c: '#000000' } },
      solution: { c: '#111111' }, mistakes: [{ state: {}, why: 'w', fails: '說明文字達到 AA' }] } as Parameters<typeof designExercise>[0]);
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [withId] })).toEqual(['exercise card-hierarchy: control c targets #hero .title, [data-x=".nope"], and the page\'s HTML has no id hero']);
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [{ ...withId, fixed: { html: withId.fixed!.html!.replace('<article class="card">', '<article id=hero class=card>') } }] })).toEqual([]);
  });
  it('holds a challenge to the editors and to design checks, an example\'s design to a panel, and a mistake\'s fails to a check of the exercise', () => {
    const c = challengeExercise();
    expect(designContentProblems({ modes: ['challenge'], examples: [], exercises: [{ ...c, design: { mode: 'challenge', controls: [] } as unknown as WebExercise['design'] }] })).toEqual(['exercise hint-contrast is a challenge: it has no controls or states (the learner writes the CSS in the editors)']);
    expect(designContentProblems({ modes: ['challenge'], examples: [], exercises: [{ ...c, steps: [{ check: 'count', selector: 'p', count: 1, label: '一段' }], mistakes: [{ files: c.mistakes[0].files, why: 'w' }] }] })).toEqual(['exercise hint-contrast is a challenge against design requirements: it has a design check (one with a category)']);
    expect(designContentProblems({ modes: ['challenge'], examples: [], exercises: [{ ...c, mistakes: [{ ...c.mistakes[0], state: {} }] }] })).toEqual(['exercise hint-contrast: a mistake is a state of the controls only in an exercise with a design panel']);
    const e = hierarchyExample();
    expect(designContentProblems({ modes: ['challenge'], examples: [{ ...e, design: { mode: 'challenge' } as unknown as WebDesignPanel }], exercises: [c] })).toEqual(['example card-sizes: an example\'s design is a panel (beginner, intermediate or advanced)']);
    expect(designContentProblems({ modes: ['beginner'], examples: [{ ...e, files: { ...e.files, css: '.title { font-size: 30px; }' } }], exercises: [hierarchyExercise()] })).toEqual(['example card-sizes: its style.css is not the CSS the controls make from the initial state (build the example with designExample)']);
    expect(designContentProblems({ modes: ['beginner'], examples: [{ ...e, files: { ...e.files, ts: 'let a = 1;' } }], exercises: [hierarchyExercise()] })).toEqual(['example card-sizes: a page with a design panel is HTML (and script.js): no script.ts, modules or sw.js']);
    // Any exercise may name the check a mistake fails; it must be one of its checks.
    const plain: WebLessonContent = { examples: [], exercises: [{ ...c, design: undefined, mistakes: [{ ...c.mistakes[0], fails: '不存在' }] }] };
    expect(designContentProblems(plain)).toEqual(['exercise hint-contrast: mistake 1 fails "不存在", which is not the label of one of its checks']);
  });
});

describe('an advanced exercise on the page\'s markup (W18c, IXD-1b; D1)', () => {
  const x = htmlFragmentExercise();
  const only = (ex: WebExercise) => designContentProblems({ modes: ['advanced'], examples: [], exercises: [ex] });
  it('is neither a panel nor a challenge: the learner edits the HTML fragment in the editor, beside panel exercises of other modes', () => {
    expect(isHtmlFragment(x.design)).toBe(true);
    expect(isPanel(x.design)).toBe(false);
    expect(isPanel(hierarchyExercise().design)).toBe(true);
    expect(isHtmlFragment(hierarchyExercise().design)).toBe(false);
    expect(isHtmlFragment(challengeExercise().design)).toBe(false);
    expect(webContentProblems(htmlFragmentLesson())).toEqual([]);
    expect(only(x)).toEqual([]);
    // The lesson states the mode, like any other design mode.
    expect(webContentProblems({ ...htmlFragmentLesson(), modes: ['beginner'] })).toEqual(expect.arrayContaining(['exercise signup-markup: its design mode advanced is not one of the lesson\'s (webCode.modes: beginner)']));
  });
  it('is { mode: advanced, edit: html } with no controls or states', () => {
    expect(designContentProblems({ modes: ['beginner'], examples: [], exercises: [{ ...x, design: { mode: 'beginner', edit: 'html' } as unknown as WebExercise['design'] }] }))
      .toEqual(['exercise signup-markup: an exercise on the page\'s markup is { mode: \'advanced\', edit: \'html\' }']);
    expect(only({ ...x, design: { mode: 'advanced', edit: 'css' } as unknown as WebExercise['design'] })).toEqual(['exercise signup-markup: an exercise on the page\'s markup is { mode: \'advanced\', edit: \'html\' }']);
    expect(only({ ...x, design: { mode: 'advanced', edit: 'html', controls: [] } as unknown as WebExercise['design'] })).toEqual(['exercise signup-markup edits the page\'s HTML: it has no controls or states (no panel)']);
  });
  it('lets the learner edit the page\'s HTML only: its styles and script are fixed, never its HTML', () => {
    expect(only({ ...x, starter: { html: x.starter.html, css: '' } })).toEqual(['exercise signup-markup (advanced, HTML): the starter is only the page\'s HTML (index.html), the fragment the learner edits; its styles and script are fixed']);
    expect(only({ ...x, solution: { html: x.solution.html, js: '' } })).toEqual(['exercise signup-markup (advanced, HTML): the solution is only the page\'s HTML (index.html)']);
    expect(only({ ...x, fixed: { ...x.fixed, html: '<p></p>' } })).toEqual(['exercise signup-markup (advanced, HTML): the page\'s HTML is the starter the learner edits, not a fixed file']);
    expect(only({ ...x, fixed: { ...x.fixed, ts: 'let a = 1;' } })).toEqual(['exercise signup-markup (advanced, HTML): the fixed files are the page\'s style.css and script.js only (no script.ts, modules or sw.js)']);
    expect(only({ ...x, solution: { ...x.starter } })).toEqual(['exercise signup-markup: the solution is the starter']);
  });
  it('keeps the fragments the lesson writes to markup: no script, style, link, inline style or event handler', () => {
    const withIn = (extra: string) => ({ ...x, solution: { html: x.solution.html!.replace('</form>', `${extra}\n</form>`) } });
    expect(only(withIn('<script>alert(1)</script>'))).toEqual(['exercise signup-markup: the solution\'s HTML has a script; the fragment is markup only (the page\'s script and styles are fixed)']);
    expect(only(withIn('<style>p { color: red; }</style>'))).toEqual(['exercise signup-markup: the solution\'s HTML has a style element; the fragment is markup only (the page\'s script and styles are fixed)']);
    expect(only(withIn('<link rel="stylesheet" href="x.css">'))).toEqual(['exercise signup-markup: the solution\'s HTML has a link element; the fragment is markup only (the page\'s script and styles are fixed)']);
    expect(only(withIn('<p style="color: red">提示</p>'))).toEqual(['exercise signup-markup: the solution\'s HTML has an inline style; the fragment is markup only (the page\'s script and styles are fixed)']);
    expect(only(withIn('<button type="button" onclick="go()">再試一次</button>'))).toEqual(['exercise signup-markup: the solution\'s HTML has an event handler attribute; the fragment is markup only (the page\'s script and styles are fixed)']);
    expect(only({ ...x, starter: { html: `${x.starter.html}<script>1</script>` } })).toEqual(['exercise signup-markup: the starter\'s HTML has a script; the fragment is markup only (the page\'s script and styles are fixed)']);
    // Words that only look like attributes are text, not markup.
    expect(only(withIn('<p>按下 onclick= 或 style= 都不是屬性</p>'))).toEqual([]);
  });
  it('holds each mistake to a fragment of HTML that names the check it fails, with no state, and is not the solution', () => {
    const m = x.mistakes[0];
    expect(only({ ...x, mistakes: [{ ...m, fails: undefined }, x.mistakes[1]] })).toEqual(['exercise signup-markup: mistake 1 names the check it fails (fails)']);
    expect(only({ ...x, mistakes: [{ ...m, state: {} }, x.mistakes[1]] })).toEqual(['exercise signup-markup: mistake 1 is a state of the controls only in an exercise with a design panel']);
    expect(only({ ...x, mistakes: [{ ...m, files: { html: m.files.html, css: '' } }, x.mistakes[1]] })).toEqual(['exercise signup-markup: mistake 1\'s files are only the page\'s HTML (index.html)']);
    expect(only({ ...x, mistakes: [{ ...m, files: { ...x.solution } }, x.mistakes[1]] })).toEqual(['exercise signup-markup: mistake 1 is the solution']);
    expect(only({ ...x, mistakes: [{ ...m, fails: '不存在的檢查' }, x.mistakes[1]] })).toEqual(['exercise signup-markup: mistake 1 fails "不存在的檢查", which is not the label of one of its checks']);
  });
});

describe('keyword controls (W18b, for UI07)', () => {
  const STACK = '"Noto Sans TC", "PingFang TC", sans-serif';
  const controls: WebControl[] = [
    { id: 'font', label: '說明的字體', target: { selector: '.desc', property: 'font-family' }, input: 'keyword', values: [STACK, 'serif'], names: ['中文黑體，最後是無襯線字族', '襯線字族'] },
    { id: 'space', label: '價格的換行', target: { selector: '.price', property: 'white-space' }, input: 'keyword', values: ['normal', 'nowrap'] },
    { id: 'wrap', label: '網址的斷行', target: { selector: '.url', property: 'overflow-wrap' }, input: 'keyword', values: ['normal', 'anywhere'], names: ['只在允許斷行的地方', '任何位置都可以斷行'] },
    { id: 'break', label: '英數字的斷行', target: { selector: '.url', property: 'word-break' }, input: 'keyword', values: ['normal', 'break-all', 'keep-all'] },
    { id: 'line', label: '標點的斷行規則', target: { selector: '.desc', property: 'line-break' }, input: 'keyword', values: ['auto', 'strict', 'anywhere'] },
    { id: 'stack', label: '內文字體（--body-font）', target: { variable: '--body-font' }, input: 'keyword', values: [STACK, 'system-ui'] },
  ];
  const state = { font: STACK, space: 'nowrap', wrap: 'anywhere', break: 'keep-all', line: 'strict', stack: 'system-ui' };
  const keyword = (patch: Partial<Extract<WebControl, { input: 'keyword' }>> = {}, target: WebControl['target'] = { selector: '.desc', property: 'font-family' }): WebControl =>
    ({ id: 'k', label: '字體', target, input: 'keyword', values: [STACK, 'serif'], ...patch });
  /** The validator's problems with one control (in the hierarchy exercise, its initial state the control's first value). */
  const problemsOf = (c: WebControl, initial: WebDesignValue = Array.isArray((c as { values?: unknown }).values) ? (c as { values: WebDesignValue[] }).values[0] : '') => {
    const x = hierarchyExercise();
    return designContentProblems({ modes: ['beginner'], examples: [], exercises: [{ ...x, design: { mode: 'beginner', controls: [c], initial: { [c.id]: initial }, solution: { [c.id]: initial } } }] })
      // The control's own problems and its initial state's (not the page's, the starter's or the solution's: the exercise is a stand-in).
      .filter(m => (m.startsWith('exercise card-hierarchy: control ') && !/the page's HTML|the page never uses/.test(m)) || m.startsWith('exercise card-hierarchy: the initial state'));
  };
  const at = 'exercise card-hierarchy: control k';

  it('sets exactly the font stack and the four line-breaking properties (or a token)', () => {
    expect(CONTROL_PROPERTIES.keyword).toEqual(['font-family', 'white-space', 'overflow-wrap', 'word-break', 'line-break']);
    expect(KEYWORD_VALUES).toEqual({
      'white-space': ['normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces'],
      'overflow-wrap': ['normal', 'break-word', 'anywhere'],
      'word-break': ['normal', 'break-all', 'keep-all'],
      'line-break': ['auto', 'loose', 'normal', 'strict', 'anywhere'],
    });
    // No other kind sets them, and a keyword control sets nothing else.
    // (W18d: a token reference may point font-family at a token, not at a keyword.)
    for (const kind of ['color', 'length', 'number', 'scale', 'weight'] as const) expect(CONTROL_PROPERTIES[kind].filter(p => CONTROL_PROPERTIES.keyword.includes(p)), kind).toEqual([]);
    expect(problemsOf(keyword({ values: ['block', 'none'] }, { selector: '.desc', property: 'display' }), 'block')).toEqual([
      `${at} sets display, which a keyword control does not set (it sets font-family, white-space, overflow-wrap, word-break, line-break; or a custom property)`]);
    expect(problemsOf({ id: 'k', label: '字體', target: { selector: '.desc', property: 'font-family' }, input: 'scale', unit: 'px', values: [12, 16] }, 12)).toEqual([
      expect.stringMatching(/^exercise card-hierarchy: control k sets font-family, which a scale control does not set/)]);
  });
  it('writes each value as listed: a font stack with its quotes, each line-breaking keyword, a token on :root; the intermediate mode names the control', () => {
    expect(designCss(panel('beginner', controls), state)).toBe(':root {\n  --body-font: system-ui;\n}\n\n.desc {\n  font-family: "Noto Sans TC", "PingFang TC", sans-serif;\n  line-break: strict;\n}\n\n'
      + '.price {\n  white-space: nowrap;\n}\n\n.url {\n  overflow-wrap: anywhere;\n  word-break: keep-all;\n}');
    expect(designCss(panel('intermediate', controls), { ...state, stack: STACK })).toBe(':root {\n  /* 內文字體（--body-font） */\n  --body-font: "Noto Sans TC", "PingFang TC", sans-serif;\n}\n\n'
      + '.desc {\n  /* 說明的字體 */\n  font-family: "Noto Sans TC", "PingFang TC", sans-serif;\n  /* 標點的斷行規則 */\n  line-break: strict;\n}\n\n.price {\n  /* 價格的換行 */\n  white-space: nowrap;\n}\n\n'
      + '.url {\n  /* 網址的斷行 */\n  overflow-wrap: anywhere;\n  /* 英數字的斷行 */\n  word-break: keep-all;\n}');
    // Every keyword of each line-breaking property, one at a time.
    for (const [property, values] of Object.entries(KEYWORD_VALUES)) {
      const c = keyword({ values }, { selector: '.x', property });
      for (const v of values) expect(designCss(panel('beginner', [c]), { k: v })).toBe(`.x {\n  ${property}: ${v};\n}`);
      expect(problemsOf(c), property).toEqual([]);
    }
  });
  it('writes only a listed value, exactly as listed, and never one that could end the declaration, even if a lesson lists it', () => {
    const hostile = { ...state, font: '"Noto Sans TC",  "PingFang TC", sans-serif', space: 'pre', wrap: 'ANYWHERE', break: 'keep-all ', line: 1, stack: 'red; } body { display: none' };
    expect(designCss(panel('beginner', controls), hostile)).toBe('');
    expect(designCss(panel('beginner', controls), { ...hostile, space: 'normal' })).toBe('.price {\n  white-space: normal;\n}');
    expect(cssValue(controls[0], 'serif')).toBe('serif');
    expect(cssValue(controls[0], 'monospace')).toBeUndefined();
    expect(cssValue(controls[1], 700 as unknown as string)).toBeUndefined();
    // A list the validator rejects (below) still writes none of its unsafe values.
    const listed = keyword({ values: ['x; } body { display: none', '"a" } body {', 'a /* b */', '"Sans</style><script>"', 'serif\n', 'serif'] });
    for (const v of listed.input === 'keyword' ? listed.values.slice(0, 5) : []) {
      expect(cssValue(listed, v), v).toBeUndefined();
      expect(designCss(panel('beginner', [listed]), { k: v }), v).toBe('');
    }
    expect(designCss(panel('beginner', [listed]), { k: 'serif' })).toBe('.desc {\n  font-family: serif;\n}');
  });
  it('says each value with its name, if it has one, and lists the choices', () => {
    expect(formatValue(controls[2], 'anywhere')).toBe('anywhere（任何位置都可以斷行）');
    expect(formatValue(controls[0], STACK)).toBe('"Noto Sans TC", "PingFang TC", sans-serif（中文黑體，最後是無襯線字族）');
    expect(formatValue(controls[1], 'nowrap')).toBe('nowrap');
    expect(formatValue(controls[1], 'pre')).toBe('pre');
    expect(rangeText(controls[1])).toBe('可以選的值：normal、nowrap');
    expect(rangeText(controls[0])).toBe('可以選的值："Noto Sans TC", "PingFang TC", sans-serif、serif');
    expect(problemsOf(controls[0], 'monospace')).toEqual(['exercise card-hierarchy: the initial state: font is "monospace", outside its constraints (one of "Noto Sans TC", "PingFang TC", sans-serif | serif)']);
    expect(problemsOf(controls[1], 1)).toEqual(['exercise card-hierarchy: the initial state: space is 1, outside its constraints (one of normal | nowrap)']);
  });
  it('rejects a value its property cannot take: one that would break out of the declaration, a quote inside a name, a comment, a keyword outside the property\'s list, an angle bracket', () => {
    const stack = (v: string) => `${at}: the value ${JSON.stringify(v)} is not a font stack: families separated by commas, each a "quoted name" (no quotes, backslashes or control characters inside) or a name of letters, digits, hyphens and spaces, its words not starting with a digit (a generic family such as sans-serif is one), none of them inherit, initial, unset, revert, revert-layer or default; no ; { } < > or comments; at most 200 characters`;
    const unsafe = ['red; } body {', '"a\\"b"', '/* x */', '"Noto <Sans>", sans-serif', '"Noto Sans TC"; color: red', "'Noto Sans TC', sans-serif", '"Noto\nSans"', '2px Arial', 'inherit, sans-serif', '"Noto Sans TC",', 'a'.repeat(201)];
    expect(problemsOf(keyword({ values: ['serif', ...unsafe] }), 'serif')).toEqual(unsafe.map(stack));
    expect(problemsOf(keyword({ values: ['normal', 'wrap', 'break-word', 'Normal', 'normal !important'] }, { selector: '.x', property: 'white-space' }), 'normal')).toEqual(['wrap', 'break-word', 'Normal', 'normal !important'].map(v =>
      `${at}: the value ${JSON.stringify(v)} is not one of the white-space keywords a control offers (normal, nowrap, pre, pre-wrap, pre-line, break-spaces)`));
    // word-break's deprecated break-word is not offered: overflow-wrap: anywhere is the way.
    expect(problemsOf(keyword({ values: ['normal', 'break-word'] }, { selector: '.x', property: 'word-break' }), 'normal')).toEqual([`${at}: the value "break-word" is not one of the word-break keywords a control offers (normal, break-all, keep-all)`]);
    expect(problemsOf(keyword({ values: ['normal', 'break-all'] }, { selector: '.x', property: 'overflow-wrap' }), 'normal')).toEqual([`${at}: the value "break-all" is not one of the overflow-wrap keywords a control offers (normal, break-word, anywhere)`]);
    expect(problemsOf(keyword({ values: ['auto', 'loose', 'normal', 'strict', 'anywhere', 'keep-all'] }, { selector: '.x', property: 'line-break' }), 'auto')).toEqual([`${at}: the value "keep-all" is not one of the line-break keywords a control offers (auto, loose, normal, strict, anywhere)`]);
    // A token holds a font stack or one keyword (a–z and -), nothing else.
    expect(problemsOf(keyword({ values: [STACK, 'system-ui', 'inherit', 'red; }', '1px', 'Serif!'] }, { variable: '--font' }), 'system-ui')).toEqual(['red; }', '1px', 'Serif!'].map(v =>
      `${at}: the value ${JSON.stringify(v)} is not a font stack or a single keyword (a–z and -) for a custom property`));
    // What a font stack may be: quoted names (CJK too), unquoted names of several words, generic families.
    for (const ok of [STACK, '微軟正黑體, sans-serif', '"Microsoft JhengHei", Noto Sans TC, system-ui', 'ui-sans-serif', '"Source Han Sans 2", serif', '-apple-system, BlinkMacSystemFont, sans-serif']) {
      expect(fontStack(ok), ok).toBe(true);
      expect(keywordAllowed({ selector: '.x', property: 'font-family' }, ok), ok).toBe(true);
    }
    for (const bad of unsafe) expect(fontStack(bad), bad).toBe(false);
    expect(keywordAllowed({ selector: '.x', property: 'constructor' }, 'normal')).toBe(false);
  });
  it('holds values to 2–12 different strings and names to one per value, 1–40 characters each', () => {
    const values = ['normal', 'nowrap'], ws = { selector: '.x', property: 'white-space' };
    const shape = `${at}: a keyword control offers 2–12 different values (CSS text, as strings)`, named = `${at}: a keyword control's names are one for each value, 1–40 characters each`;
    expect(problemsOf(keyword({ values: ['normal'] }, ws))).toEqual([shape]);
    expect(problemsOf(keyword({ values: ['normal', 'normal'] }, ws))).toEqual([shape]);
    expect(problemsOf(keyword({ values: [...Array(13).keys()].map(i => `a${String.fromCharCode(97 + i)}`) }, { variable: '--x' }))).toEqual([shape]);
    expect(problemsOf(keyword({ values: [...Array(12).keys()].map(i => `a${String.fromCharCode(97 + i)}`) }, { variable: '--x' }))).toEqual([]);
    expect(problemsOf(keyword({ values: ['normal', 1] as unknown as string[] }, ws))).toEqual([shape]);
    expect(problemsOf(keyword({ values, names: ['不換行'] }, ws))).toEqual([named]);
    expect(problemsOf(keyword({ values, names: ['一般', ' '] }, ws))).toEqual([named]);
    expect(problemsOf(keyword({ values, names: ['一般', '長'.repeat(41)] }, ws))).toEqual([named]);
    expect(problemsOf(keyword({ values, names: '一般' as unknown as string[] }, ws))).toEqual([named]);
    expect(problemsOf(keyword({ values, names: ['一般', '長'.repeat(40)] }, ws))).toEqual([]);
    expect(problemsOf(keyword({ values }, ws))).toEqual([]);
  });
  it('builds the fixture lesson\'s exercises from their states, and the lesson validates', () => {
    expect(webContentProblems(keywordLesson())).toEqual([]);
    expect(fontExercise().starter).toEqual({ css: '.desc {\n  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei";\n}' });
    expect(fontExercise().solution).toEqual({ css: '.desc {\n  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;\n}' });
    expect(breakExercise().starter).toEqual({ css: '.price {\n  /* 價格的換行 */\n  white-space: normal;\n}\n\n.url {\n  /* 長網址的斷行 */\n  overflow-wrap: normal;\n}' });
    expect(breakExercise().mistakes.map(m => m.files.css)).toEqual([
      '.price {\n  /* 價格的換行 */\n  white-space: nowrap;\n}\n\n.url {\n  /* 長網址的斷行 */\n  overflow-wrap: normal;\n}',
      '.price {\n  /* 價格的換行 */\n  white-space: normal;\n}\n\n.url {\n  /* 長網址的斷行 */\n  overflow-wrap: anywhere;\n}']);
  });
});

describe('token references and tokens scoped to a selector (W18d, DSY-0)', () => {
  const ALIAS = { action: '--blue-700', 'buy-bg': '--color-action', 'dark-surface': '--gray-800', 'dark-text': '--gray-50' };
  const controls = [actionToken, buyToken, darkSurface, darkText];
  const token = (patch: Partial<Extract<WebControl, { input: 'token' }>> = {}, target: WebControl['target'] = { selector: '.buy', property: 'background-color' }): WebControl =>
    ({ id: 't', label: '動作色', target, input: 'token', values: ['--blue-300', '--blue-700'], ...patch });
  /** The validator's problems with a panel of these controls on the alias page (the exercise's own, its page's and its states'). */
  const problemsOf = (cs: WebControl[], initial: Record<string, string>) => {
    const x = aliasExercise();
    return designContentProblems({ modes: ['intermediate'], examples: [], exercises: [{ ...x, design: { mode: 'intermediate', controls: cs, initial, solution: initial } }] })
      .filter(m => !/the starter|the solution|mistake/.test(m));
  };
  const at = 'exercise buy-alias: control t';

  it('writes a reference as var(--name): on :root, for a component\'s property, and in a theme\'s rule after :root', () => {
    expect(designCss(panel('beginner', controls), ALIAS)).toBe(':root {\n  --color-action: var(--blue-700);\n}\n\n.buy {\n  background-color: var(--color-action);\n}\n\n'
      + '[data-theme="dark"] {\n  --color-surface: var(--gray-800);\n  --color-text: var(--gray-50);\n}');
    expect(aliasExercise().solution.css).toBe(':root {\n  /* 主要動作色（--color-action） */\n  --color-action: var(--blue-700);\n}\n\n.buy {\n  /* 購物車按鈕的背景 */\n  background-color: var(--color-action);\n}\n\n'
      + '[data-theme="dark"] {\n  /* 深色主題的表面（--color-surface） */\n  --color-surface: var(--gray-800);\n  /* 深色主題的文字（--color-text） */\n  --color-text: var(--gray-50);\n}');
    // A scoped token of any other kind is written the same way.
    const scopedColor: WebControl = { id: 'c', label: '深色表面色', target: { selector: '[data-theme="dark"]', property: '--surface' }, input: 'color' };
    expect(designCss(panel('beginner', [scopedColor]), { c: '#2B3442' })).toBe('[data-theme="dark"] {\n  --surface: #2b3442;\n}');
  });
  it('writes only a listed token name, never other text, even if a lesson lists it', () => {
    expect(cssValue(actionToken, '--blue-700')).toBe('var(--blue-700)');
    for (const v of ['--blue-500', 'var(--blue-700)', '--blue-700 ', 'blue-700', '#1e5bb8', 7]) expect(cssValue(actionToken, v as string), String(v)).toBeUndefined();
    const listed = token({ values: ['--a); } body { display: none; --b: (', '--a', '--b'] as `--${string}`[] });
    expect(cssValue(listed, '--a); } body { display: none; --b: (')).toBeUndefined();
    expect(designCss(panel('beginner', [listed]), { t: '--a); } body { display: none; --b: (' })).toBe('');
    expect(designCss(panel('beginner', [listed]), { t: '--b' })).toBe('.buy {\n  background-color: var(--b);\n}');
  });
  it('says each choice with its name and lists them', () => {
    expect(formatValue(actionToken, '--blue-700')).toBe('var(--blue-700)（品牌藍）');
    expect(formatValue(darkSurface, '--gray-800')).toBe('var(--gray-800)');
    expect(rangeText(actionToken)).toBe('可以選的 token：--blue-300、--blue-700、--red-700');
    expect(CONTROL_PROPERTIES.token).toEqual(expect.arrayContaining(['color', 'background-color', 'outline-color', 'font-size', 'padding', 'gap', 'font-weight', 'font-family']));
    expect(CONTROL_PROPERTIES.token.filter(p => /display|white-space|radius|grid|flex/.test(p))).toEqual([]);
  });
  it('validates the list, the target and the page: names, no self reference, no cycle, every token declared and used', () => {
    expect(problemsOf(controls, ALIAS)).toEqual([]);
    expect(problemsOf([token({ values: ['--blue-300'] })], { t: '--blue-300' })).toEqual([`${at}: a token control offers 2–12 different token names (--name: a letter, then letters, digits, _ and -)`]);
    expect(problemsOf([token({ values: ['--blue-300', 'blue-700' as `--${string}`] })], { t: '--blue-300' })).toEqual(expect.arrayContaining([`${at}: a token control offers 2–12 different token names (--name: a letter, then letters, digits, _ and -)`]));
    expect(problemsOf([token({ names: ['淺藍'] })], { t: '--blue-300' })).toEqual([`${at}: a token control's names are one for each value, 1–40 characters each`]);
    expect(problemsOf([token({ values: ['--blue-300', '--color-action'] }, { variable: '--color-action' })], { t: '--blue-300' })).toEqual([`${at} sets --color-action and lists it among its values: a token cannot point at itself`]);
    expect(problemsOf([token({}, { selector: '.buy', property: 'display' })], { t: '--blue-300' })).toEqual([
      expect.stringMatching(/^exercise buy-alias: control t sets display, which a token control does not set \(it sets color, background-color, outline-color, /)]);
    // Two token controls that point at each other could make a cycle, whatever the states.
    const a = token({ id: 'a', label: 'a', values: ['--blue-300', '--color-text'] }, { variable: '--color-action' }), b = token({ id: 'b', label: 'b', values: ['--gray-900', '--color-action'] }, { variable: '--color-text' });
    expect(problemsOf([a, b], { a: '--blue-300', b: '--gray-900' })).toEqual(['exercise buy-alias: the token controls can make --color-action point at itself through other tokens (a cycle)']);
    // Every token a reference may name is declared by the page or set by a control.
    expect(problemsOf([token({ values: ['--blue-300', '--blue-900'] })], { t: '--blue-300' })).toEqual([`${at} may point at --blue-900, which neither the page (no --blue-900: in its HTML) nor a control sets`]);
    // A token is used if the page references it or a token control may point at it (the message is W18's); a scoped token like any other.
    expect(problemsOf([token({}, { variable: '--unused' })], { t: '--blue-300' })).toEqual([`${at} sets --unused, which the page never uses (no var(--unused) in its HTML)`]);
    expect(problemsOf([token({ id: 'u', label: 'u' }, { variable: '--color-action' })], { u: '--blue-300' })).toEqual(['exercise buy-alias: control u sets --color-action, which the page never uses (no var(--color-action) in its HTML)']);
    expect(problemsOf([{ ...darkSurface, target: { selector: '[data-theme="dark"]', property: '--color-unused' } }], { 'dark-surface': '--gray-50' }))
      .toEqual(['exercise buy-alias: control dark-surface sets --color-unused, which the page never uses (no var(--color-unused) in its HTML)']);
    // A scoped keyword token takes a token's keywords (W18b's rule for a custom property).
    const scopedKeyword: WebControl = { id: 'k', label: 'k', target: { selector: '[data-theme="dark"]', property: '--color-surface' }, input: 'keyword', values: ['canvas', 'field'] };
    expect(problemsOf([scopedKeyword], { k: 'canvas' })).toEqual([]);
  });
  it('the fixture lesson is valid, and the states the panel makes are its starter, solution and mistakes', () => {
    expect(webContentProblems(aliasLesson())).toEqual([]);
    expect(aliasExample().files.css).toBe(':root {\n  /* 主要動作色（--color-action） */\n  --color-action: var(--blue-700);\n}\n\n.buy {\n  /* 購物車按鈕的背景 */\n  background-color: var(--color-action);\n}');
    expect(aliasExercise().mistakes.map(m => m.fails)).toEqual(['按鈕文字達到 AA', '換品牌藍之後，按鈕跟著變', '深色主題的表面是 --gray-800']);
  });
  it('leaves every other kind\'s CSS as it was: the fixture lessons of W18 and W18b write what they wrote before', () => {
    expect(tokenExercise().solution.css).toBe(':root {\n  /* 主色（--accent） */\n  --accent: #1e5bb8;\n}\n\n.note {\n  /* 附註的字級 */\n  font-size: 14px;\n}');
    for (const lesson of [...Object.values(designLessons), keywordLesson(), htmlFragmentLesson()]) expect(webContentProblems(lesson)).toEqual([]);
  });
});

describe('the preview\'s live style sheet part', () => {
  it('is one line in the harness\'s own style, put once just before the harness\'s error listener', () => {
    expect(HARNESS_LIVE_CSS).not.toContain('\n');
    expect(HARNESS_LIVE_CSS).not.toMatch(/`|\$\{|<\/script/i);
    expect(HARNESS_SOURCE.split(LIVE_ANCHOR)).toHaveLength(2);
    const harness = withLiveCss(HARNESS_SOURCE);
    expect(harness.split(HARNESS_LIVE_CSS)).toHaveLength(2);
    expect(harness.indexOf(HARNESS_LIVE_CSS)).toBe(HARNESS_SOURCE.indexOf(LIVE_ANCHOR));
    expect(harness.replace(`${HARNESS_LIVE_CSS} `, '')).toBe(HARNESS_SOURCE);
    // It parses as part of the harness.
    expect(() => new Function(harness)).not.toThrow();
  });
  it('goes only into a preview with a panel: every other document is as it was', () => {
    const files = hierarchyExample().files;
    const plain = webDocument(files, 'n1', true), live = webDocument(files, 'n1', true, {}, undefined, withLiveCss);
    expect(webDocument(files, 'n1', true, {}, undefined, undefined)).toBe(plain);
    expect(plain).not.toContain(HARNESS_LIVE_CSS);
    expect(live).toContain(HARNESS_LIVE_CSS);
    expect(live.replace(`${HARNESS_LIVE_CSS} `, '')).toBe(plain);
    expect(live.split('\n')).toHaveLength(plain.split('\n').length);
  });
});
