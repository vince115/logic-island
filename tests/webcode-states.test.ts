import { describe, expect, it, vi } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { HARNESS_SOURCE } from '@/lib/webcode/harness';
import { describeAction, isStateStep, judge, webContentProblems, webDocument, withStateSteps, type WebExercise, type WebRun, type WebRunner, type WebStep } from '@/lib/webcode/lesson';
import { withDesignPart } from '@/lib/webcode/design-frame';
import { HARNESS_STATE_REWRITE, HARNESS_STATES, STATES_ANCHOR, withStates, withStatesPart } from '@/lib/webcode/states-frame';
import { webContent } from './support/webcode-fixture';
import { buttonStatesExercise, focusPanelExercise, stateExample, stateLesson } from './support/webcode-design-fixture';

/*
 * UI-0 (W17): forced element states, in Node. The rewrite is the frame's own text (HARNESS_STATE_REWRITE), run here as
 * the frame runs it: a selector's :hover, :focus-visible, :focus and :active are widened in place, and a rule list is
 * walked into its grouping and nested rules. The runner loads the states support only for a run with a `state` step,
 * and hands any other run on as it was. The validator's rules. In Chromium: tests/webcode-runner.test.ts (forced element
 * states); the switcher: tests/webcode-states-dom.test.tsx.
 */
const rewrite = new Function(`${HARNESS_STATE_REWRITE} return { stateSelector: stateSelector, stateWalk: stateWalk };`)() as {
  stateSelector: (text: string) => string | null; stateWalk: (rules: unknown[]) => number;
};
const { stateSelector, stateWalk } = rewrite;
type WebPage = Parameters<WebRunner>[0];
const is = (name: string) => `:is(:${name}, [data-li-state~="${name}"])`;

describe('the selector rewrite (pure, the frame\'s own text)', () => {
  it('widens each state pseudo-class in place, keeping the rest of the selector as written', () => {
    expect(stateSelector('.btn:hover')).toBe(`.btn${is('hover')}`);
    expect(stateSelector('a:active')).toBe(`a${is('active')}`);
    expect(stateSelector('.btn:focus-visible')).toBe(`.btn${is('focus-visible')}`);
    expect(stateSelector('input:focus')).toBe(`input${is('focus')}`);
    expect(stateSelector('.card:hover .title')).toBe(`.card${is('hover')} .title`);
    // Case aside (a style sheet may write it so; the CSSOM writes it in lower case).
    expect(stateSelector('A:HOVER')).toBe(`A${is('hover')}`);
  });
  it('a nested rule\'s relative selector (&), as the CSSOM gives it', () => {
    expect(stateSelector('&:hover')).toBe(`&${is('hover')}`);
    expect(stateSelector('& .c:focus-visible')).toBe(`& .c${is('focus-visible')}`);
  });
  it(':is(:hover, :focus-visible) and :not(:hover): each argument widened, so a negation stays right', () => {
    expect(stateSelector('.b:is(:hover, :focus-visible)')).toBe(`.b:is(${is('hover')}, ${is('focus-visible')})`);
    expect(stateSelector('.n:not(:hover)')).toBe(`.n:not(${is('hover')})`);
    expect(stateSelector('.card:has(.btn:active)')).toBe(`.card:has(.btn${is('active')})`);
  });
  it('a selector list where only one part has the pseudo-class: the other parts as they were', () => {
    expect(stateSelector('.x, .b:hover, .y > p')).toBe(`.x, .b${is('hover')}, .y > p`);
  });
  it('a pseudo-element after the state is kept after it; a state after a pseudo-element is left alone (to the next combinator)', () => {
    expect(stateSelector('.q:hover::before')).toBe(`.q${is('hover')}::before`);
    expect(stateSelector('::-webkit-scrollbar-thumb:hover')).toBeNull();
    expect(stateSelector('.a::before:hover, .b:hover')).toBe(`.a::before:hover, .b${is('hover')}`);
  });
  it('leaves what is not one of the four: other pseudo-classes, escaped colons, names that only start like one', () => {
    for (const s of ['.w:focus-within', '.a:first-child', '.a\\:hover', '.b:hovered', 'p::first-line', 'a:visited', '.x:active-thing']) expect(stateSelector(s), s).toBeNull();
  });
  it('a known limit: a state inside an attribute value is rewritten too, which the browser then rejects (the rule keeps its selector)', () => {
    expect(stateSelector('[title=":hover"]')).toBe(`[title="${is('hover')}"]`);
  });
  it('walks a rule list into grouping rules (@media, @supports, @layer, @container) and nested rules; counts the selectors it widened', () => {
    type Rule = { selectorText?: string; cssRules?: Rule[]; keyText?: string };
    const rule = (selectorText?: string, cssRules?: Rule[]): Rule => ({ selectorText, cssRules });
    const media = rule(undefined, [rule('.m:active'), rule(undefined, [rule('.q:hover::before'), rule('.plain')])]);
    const nested = rule('.p', [rule('&:hover'), rule('& .c:focus-visible', [rule('&:active')])]);
    const rules: Rule[] = [rule('.a:hover'), media, nested, rule('.n'), { keyText: '50%' }];
    expect(stateWalk(rules)).toBe(6);
    const all: (string | undefined)[] = [];
    (function walk(list: Rule[]) { for (const r of list) { all.push(r.selectorText); if (r.cssRules) walk(r.cssRules); } })(rules);
    expect(all).toEqual([`.a${is('hover')}`, undefined, `.m${is('active')}`, undefined, `.q${is('hover')}::before`, '.plain', '.p', `&${is('hover')}`, `& .c${is('focus-visible')}`, `&${is('active')}`, '.n', undefined]);
    // A rule whose new selector does not parse keeps its own (the browser ignores the assignment): not counted.
    const stubborn = { get selectorText() { return '.s:hover'; }, set selectorText(_: string) { /* rejected */ } };
    expect(stateWalk([stubborn])).toBe(0);
  });
});

describe('the states part in the frame\'s document', () => {
  it('follows the harness\'s text rules: one line, no backtick, dollar-brace or closing script tag; it goes in once, before the harness\'s error listener', () => {
    for (const text of [HARNESS_STATES, HARNESS_STATE_REWRITE]) {
      expect(text).not.toMatch(/`|\$\{|<\/script/i);
      expect(text.split('\n')).toHaveLength(1);
    }
    expect(HARNESS_SOURCE.split(STATES_ANCHOR)).toHaveLength(2);
    const doc = withStatesPart(HARNESS_SOURCE);
    expect(doc.split(HARNESS_STATES)).toHaveLength(2);
    expect(doc.indexOf(HARNESS_STATES)).toBeLessThan(doc.indexOf(STATES_ANCHOR));
    // The harness's own text has none of it.
    expect(HARNESS_SOURCE).not.toContain('data-li-state');
  });
  it('a run with a state step loads the support once and adds the part after the design checks\' part; a run without one is handed on as it was (no loading, no part)', async () => {
    const pages: WebPage[] = [];
    const inner: WebRunner = async page => { pages.push(page); return { results: [], console: [], tree: [], standards: true } as unknown as WebRun; };
    const load = vi.fn(async () => withStates);
    const run = withStateSteps(inner, load);
    const plain: WebPage = { files: { html: '<p>x</p>' }, steps: [{ check: 'count', selector: 'p', count: 1, label: 'p' }], viewport: { width: 400, height: 300 } };
    await run(plain);
    expect(load).not.toHaveBeenCalled();
    expect(pages[0]).toBe(plain);
    expect(webDocument(plain.files, 'n', false, {}, undefined, pages[0].design)).toBe(webDocument(plain.files, 'n', false));
    const forced: WebPage = { ...plain, steps: [{ do: 'state', selector: 'p', state: 'hover' }, ...plain.steps] };
    await run(forced);
    expect(load).toHaveBeenCalledTimes(1);
    const doc = webDocument(forced.files, 'n', false, {}, undefined, pages[1].design);
    expect(doc.split(HARNESS_STATES)).toHaveLength(2);
    // With the design part (design-frame.ts withDesign sets it first): both parts, the states part after it.
    await run({ ...forced, design: withDesignPart });
    const both = webDocument(forced.files, 'n', false, {}, undefined, pages[2].design);
    expect(both.indexOf('designPlainCheck')).toBeGreaterThan(0);
    expect(both.indexOf('designPlainCheck')).toBeLessThan(both.indexOf('statePlainAct'));
    expect([isStateStep({ do: 'state', selector: 'p', state: 'active' }), isStateStep({ do: 'click', selector: 'p' }), isStateStep({ check: 'focus', selector: 'p', label: 'f' })]).toEqual([true, false, false]);
  });
  it('says the step in words, on and off, and a step whose element is missing in the checks after it', () => {
    expect(describeAction({ do: 'state', selector: '.btn', state: 'hover' })).toBe('強制 `.btn` 進入滑過（:hover）狀態');
    expect(describeAction({ do: 'state', selector: '#f', state: 'focus-visible' })).toBe('強制 `#f` 進入鍵盤焦點（:focus-visible）狀態');
    expect(describeAction({ do: 'state', selector: 'a', state: 'active', on: false })).toBe('取消 `a` 強制的按下（:active）狀態');
    const steps: WebStep[] = [{ do: 'state', selector: '#x', state: 'hover' }, { check: 'style', selector: 'p', property: 'color', value: 'red', label: 'c' }];
    expect(judge(steps, [{ ok: false, missing: true }, { ok: false, actual: 'rgb(0, 0, 0)' }])).toEqual([{ label: 'c', ok: false, message: '無法強制 `#x` 進入滑過（:hover）狀態：頁面上找不到這個元素。' }]);
  });
});

describe('validation (webContentProblems, validateContent)', () => {
  const observe = (steps: WebStep[]) => { const c = webContent(); c.exercises = []; c.examples = [{ ...c.examples[0], observe: steps }]; return webContentProblems(c).map(p => p.replace('example structure: ', '')); };
  it('accepts the fixture lesson: the state steps, the states lists, a panel control for a :focus-visible rule', () => {
    expect(webContentProblems(stateLesson())).toEqual([]);
  });
  it('a step may not select by :hover or :active (a check cannot make them happen): it forces the state first', () => {
    expect(observe([
      { check: 'style', selector: '.btn:hover', property: 'color', value: 'red', label: 'a' },
      { do: 'click', selector: 'nav a:active' },
      { check: 'distinct', category: 'B', selectors: ['.btn', '.btn:hover'], label: 'b' },
      { check: 'contrast', category: 'A', selector: '.btn', part: 'outline', against: '.bar:active', label: 'c' },
      { do: 'state', selector: '.btn:hover', state: 'hover' },
      { check: 'count', selector: '.hovered, .activeness', count: 0, label: 'd' },
    ])).toEqual([
      'step 1 selects with :hover, which a check cannot make happen: force it with { do: \'state\', selector, state: \'hover\' } first, and select the element itself',
      'step 2 selects with :active, which a check cannot make happen: force it with { do: \'state\', selector, state: \'active\' } first, and select the element itself',
      'step 3 selects with :hover, which a check cannot make happen: force it with { do: \'state\', selector, state: \'hover\' } first, and select the element itself',
      'step 4 selects with :active, which a check cannot make happen: force it with { do: \'state\', selector, state: \'active\' } first, and select the element itself',
      'step 5 selects with :hover, which a check cannot make happen: force it with { do: \'state\', selector, state: \'hover\' } first, and select the element itself',
    ]);
  });
  it('a state step forces one of the three states, on a selector (a non-empty string), on: true or false', () => {
    expect(observe([
      { do: 'state', selector: '.btn', state: 'hover' }, { do: 'state', selector: '#f', state: 'focus-visible', on: false }, { do: 'state', selector: 'a', state: 'active', on: true },
      { check: 'count', selector: 'p', count: 1, label: 'ok' },
    ])).toEqual([]);
    expect(observe([
      { do: 'state', selector: ' ', state: 'hover' },
      { do: 'state', selector: '.btn', state: 'focus' },
      { do: 'state', selector: 3, state: 'visited', on: 'yes' },
      { do: 'state', selector: 'input:focus', state: 'focus-visible' },
      { check: 'count', selector: 'p', count: 1, label: 'ok' },
    ] as unknown as WebStep[])).toEqual([
      'step 1 needs a selector',
      'step 2 forces hover, focus-visible or active',
      'step 3 needs a selector', 'step 3 forces hover, focus-visible or active', 'step 3: on is true or false (true when not given)',
      'step 4 selects with :focus, which never matches in a check (its frame does not have the window\'s focus): use { check: \'focus\', selector } for where the focus is',
    ]);
  });
  it('states: 1–4 elements, each once, a selector without a state and a label of 1–20 characters, on a page the preview draws', () => {
    const lesson = stateLesson(), [x] = lesson.exercises;
    const listed = (states: unknown, patch: Partial<WebExercise> = {}) => webContentProblems({ ...lesson, examples: [], exercises: [{ ...x, ...patch, states } as WebExercise, lesson.exercises[1]] });
    expect(listed([{ selector: '#rest', label: '一二三四五六七八九十一二三四五六七八九十' }])).toEqual([]);
    expect(listed([])).toEqual(['exercise button-states lists 1–4 elements for the preview\'s states']);
    expect(listed(['#a', '#b', '#c', '#d', '#e'].map(selector => ({ selector, label: 'x' })))).toEqual(['exercise button-states lists 1–4 elements for the preview\'s states']);
    expect(listed({ selector: '#rest', label: 'x' })).toEqual(['exercise button-states lists 1–4 elements for the preview\'s states']);
    expect(listed([{ selector: '', label: '按鈕' }, { selector: '.btn:hover', label: '按鈕' }, { selector: '#ro', label: '' }, { selector: '#ro', label: '一二三四五六七八九十一二三四五六七八九十一' }])).toEqual([
      'exercise button-states: states 1 needs a selector',
      'exercise button-states: states 2 selects with a state: name the element itself (the switcher forces its states)',
      'exercise button-states: states 3 needs a label of 1–20 characters',
      'exercise button-states: states 4 needs a label of 1–20 characters',
      'exercise button-states lists an element twice in the preview\'s states',
    ]);
    // A page the preview does not draw: test files and no HTML (W13).
    const sum = 'export const sum = (a: number, b: number) => a + b;', test = "import { expect, it } from 'vitest';\nimport { sum } from './sum';\nit('adds', () => { expect(sum(1, 2)).toBe(3); });";
    const tests = webContentProblems({ examples: [{ id: 'sums', title: 't', description: 'd', files: { html: '', modules: { 'sum.ts': sum, 'sum.test.ts': test } }, observe: [{ check: 'tests', pass: true, label: 'pass' }], states: [{ selector: 'p', label: '段落' }] }], exercises: [] });
    expect(tests).toContain('example sums lists states for a page the preview does not draw (it has no HTML)');
  });
  it('carries the lesson id (validateContent)', () => {
    const ui01 = lessons.find(l => l.lessonId === 'UI01')!, c = structuredClone(curriculum.contents.UI01!);
    const x = c.webCode!.exercises[0];
    x.steps = [{ do: 'state', selector: '', state: 'press' } as unknown as WebStep, { check: 'style', selector: 'a:hover', property: 'color', value: 'red', label: 'a' }, ...x.steps];
    x.states = [{ selector: '.x', label: '' }];
    const problems = validateContent(ui01, c, curriculum.visualizations);
    expect(problems).toEqual(expect.arrayContaining([
      `UI01: exercise ${x.id}: step 1 needs a selector`, `UI01: exercise ${x.id}: step 1 forces hover, focus-visible or active`,
      `UI01: exercise ${x.id}: step 2 selects with :hover, which a check cannot make happen: force it with { do: 'state', selector, state: 'hover' } first, and select the element itself`,
      `UI01: exercise ${x.id}: states 1 needs a label of 1–20 characters`,
    ]));
  });
  it('a panel control may set the keyboard focus\'s outline (width and color), in a rule for the state; the fixture\'s claims are about the forced state', () => {
    const panel = focusPanelExercise();
    expect(panel.starter.css).toBe('.btn:focus-visible {\n  outline-width: 1px;\n  outline-color: #9ec5ff;\n}');
    expect(buttonStatesExercise().steps.filter(isStateStep)).toHaveLength(3);
    expect(stateExample().states!.map(t => t.label)).toEqual(['送出按鈕', '唯讀欄位']);
  });
  it('UI12, UI15, IXD01, IXD04, IXD09, IXD11, IXD14, DSY05, DSY07 and DSY12 are the only published lessons that force a state or list states (UI-4: UI12, the first; UI-5: UI15, the capstone; IXD-1a: IXD01; IXD-1b: IXD04; IXD-2: IXD09; IXD-3: IXD11; IXD-4: IXD14, the capstone; DSY-2: DSY05; DSY-3: DSY07; DSY-4: DSY12, the capstone; every other lesson is as it was)', () => {
    const parts = lessons.flatMap(l => { const w = curriculum.contents[l.lessonId as keyof typeof curriculum.contents]?.webCode; return w ? [...w.examples, ...w.exercises].map(p => ({ lessonId: l.lessonId, p })) : []; });
    expect(parts.length).toBeGreaterThan(100);
    // UI-4 (2026-12-07): UI12 (component states) lists states on two pages and two exercises, and forces them in their checks.
    // UI-5 (2026-12-07): UI15 (the capstone) lists them on one page (結帳頁) and in stages 1 and 5, and forces them there too.
    // IXD-1a (2026-12-07): IXD01 (signifiers and feedback) lists the second book's button in its feedback exercise and forces
    // it pressed in one check. IXD-1b (2026-12-08): IXD04 (error prevention) lists the cart's 「復原」 in its undo exercise
    // and forces its keyboard focus in one check. IXD-2 (2026-12-08): IXD09 (keyboard and screen reader use) lists the first
    // book's 加入書單 in its focus exercise and 「跳至主要內容」 in its skip-link exercise, and forces each one's keyboard focus
    // in one check; IXD06, IXD07, IXD08 and IXD10 list or force no state. IXD-3 (2026-12-08): IXD11 (motion) lists the first
    // book card on its page 新書到貨 and forces the second card's hover there once, to show that a reduced hover still
    // differs by its outline; IXD12 and IXD13 list or force no state. IXD-4 (2026-12-08): IXD14 (the capstone) lists the first
    // time slot in its keyboard exercise (W18c) and 「確認預約」 in its challenge, and forces each one's keyboard focus on and
    // off around its outline checks (two state steps each); its panel exercise and its pages list or force no state.
    // DSY-2 (2026-12-09): DSY05 (component anatomy) lists the button on its anatomy page and forces it once; its sizes page
    // lists the four variant × size buttons for the preview's state switcher and forces none; its two panel exercises list
    // four buttons each and force each one (hover and press, then keyboard focus). DSY01–DSY04 and DSY06 list or force none.
    // DSY-3 (2026-12-11): DSY07 (accessibility in the component) forces a chip's keyboard focus once on its Chip page, and its
    // intermediate panel lists four chips, one on each surface, and forces each one's keyboard focus; its other page and
    // exercises, and DSY08–DSY10, list or force none. DSY-4: DSY12 (the capstone) lists the notice's close button in its
    // challenge and forces its keyboard focus in each theme, turning it off again (four state steps); DSY11 has no page.
    expect(parts.filter(({ p }) => p.states !== undefined).map(({ lessonId, p }) => [lessonId, p.id, p.states!.map(t => t.label)])).toEqual([
      ['UI12', 'ui12-button-states', ['加入購物車', '已售完']], ['UI12', 'ui12-focus-compare', ['左邊的按鈕', '右邊的按鈕']],
      ['UI12', 'ui12-x-press', ['滑過列的加入購物車', '按下列的加入購物車', '滑過列的加入收藏', '按下列的加入收藏']], ['UI12', 'ui12-x-focus', ['優惠碼欄位', '前往付款', '訂閱電子報']],
      ['UI15', 'ui15-cart-states', ['前往付款']], ['UI15', 'ui15-x-audit', ['紙本書的加入購物車']],
      ['UI15', 'ui15-x-states', ['紙本書的加入購物車', '電子書的加入購物車', '有聲書的加入購物車', '加入收藏']],
      ['IXD01', 'ixd01-x-saved', ['第二本書的按鈕']], ['IXD04', 'ixd04-x-undo', ['「復原」按鈕']],
      ['IXD09', 'ixd09-x-focus', ['第一本書的加入書單']], ['IXD09', 'ixd09-x-skip', ['跳至主要內容']], ['IXD11', 'ixd11-shelf', ['第一張書卡']],
      ['IXD14', 'ixd14-x-keyboard', ['第一個時段']], ['IXD14', 'ixd14-x-confirm', ['確認預約']],
      ['DSY05', 'dsy05-anatomy', ['加入購物車']], ['DSY05', 'dsy05-sizes', ['主要・標準', '安靜・標準', '主要・小', '安靜・小']],
      ['DSY05', 'dsy05-x-variants', ['滑過列的主要按鈕', '滑過列的安靜按鈕', '按下列的主要按鈕', '按下列的安靜按鈕']],
      ['DSY05', 'dsy05-x-focus', ['主要・標準', '安靜・標準', '主要・小', '安靜・小']],
      ['DSY07', 'dsy07-x-surface', ['白色底', '品牌藍橫幅', '深藍頁尾', '青綠橫幅']],
      ['DSY12', 'dsy12-x-notice', ['關閉鈕']]]);
    const steps = ({ p }: (typeof parts)[number]) => 'observe' in p ? p.observe : [...p.steps, ...(p.variants ?? []).flatMap(v => v.steps)];
    expect(parts.map(part => [part.lessonId, part.p.id, steps(part).filter(isStateStep).length]).filter(([, , n]) => n)).toEqual([
      ['UI12', 'ui12-button-states', 5], ['UI12', 'ui12-focus-compare', 2], ['UI12', 'ui12-x-press', 4], ['UI12', 'ui12-x-focus', 3],
      ['UI15', 'ui15-cart-states', 3], ['UI15', 'ui15-x-audit', 1], ['UI15', 'ui15-x-states', 3], ['IXD01', 'ixd01-x-saved', 1], ['IXD04', 'ixd04-x-undo', 1],
      ['IXD09', 'ixd09-x-focus', 1], ['IXD09', 'ixd09-x-skip', 1], ['IXD11', 'ixd11-shelf', 1], ['IXD14', 'ixd14-x-keyboard', 2], ['IXD14', 'ixd14-x-confirm', 2],
      ['DSY05', 'dsy05-anatomy', 1], ['DSY05', 'dsy05-x-variants', 4], ['DSY05', 'dsy05-x-focus', 4],
      ['DSY07', 'dsy07-contract', 1], ['DSY07', 'dsy07-x-surface', 4], ['DSY12', 'dsy12-x-notice', 4]]);
  });
});
