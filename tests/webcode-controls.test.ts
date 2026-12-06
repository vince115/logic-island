import { describe, expect, it } from 'vitest';
import { CONTROL_PROPERTIES, cssValue, designContentProblems, designCss, designExample, designExercise, formatValue, rangeText, safeSelector, sameState } from '@/lib/webcode/controls';
import { HARNESS_LIVE_CSS, LIVE_ANCHOR, withLiveCss } from '@/lib/webcode/live-css';
import { HARNESS_SOURCE } from '@/lib/webcode/harness';
import { webContentProblems, webDocument, type WebControl, type WebDesignPanel, type WebExercise, type WebLessonContent } from '@/lib/webcode/lesson';
import { challengeExercise, designLessons, hierarchyExample, hierarchyExercise, spacingExercise, tokenExercise } from './support/webcode-design-fixture';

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
  it('builds only the controls the first UI lessons need: color and background, font size and weight, line height, spacing', () => {
    expect(Object.keys(CONTROL_PROPERTIES)).toEqual(['color', 'length', 'number', 'scale', 'weight']);
    expect(CONTROL_PROPERTIES.color).toEqual(['color', 'background-color']);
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
      'exercise card-hierarchy: control i sets border-radius, which a length control does not set (it sets font-size, line-height, margin, margin-top, margin-right, margin-bottom, margin-left, margin-block, margin-inline, padding, padding-top, padding-right, padding-bottom, padding-left, padding-block, padding-inline, gap, row-gap, column-gap; or a custom property)',
      'exercise card-hierarchy: two controls set .title color',
      'exercise card-hierarchy: control l needs a selector without braces, semicolons, comments, angle brackets or escapes (quotes in pairs)',
      'exercise card-hierarchy: control m sets a custom property (variable: \'--name\') and nothing else',
      'exercise card-hierarchy: control n is a color, length, number, scale, weight control',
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
