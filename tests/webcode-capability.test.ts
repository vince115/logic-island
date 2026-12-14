import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { DSY_SHAPES, mobileFromBlueprint, responsiveFromBlueprint, webFromBlueprint } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { isDesignStep, type WebStep } from '@/lib/webcode/lesson';
import { getIsland } from '@/content/world';
import { lessonsOfIsland } from '@/content/world/catalog';
import { validateTerminalLessonsFirst } from './support/terminal-replays';
import { webContent } from './support/webcode-fixture';
import { designLessons } from './support/webcode-design-fixture';

/*
 * WEB-0: the web-code capability and the web-foundations island (prepared for authoring in WEB-0, a curriculum island
 * since WEB-1). A synthetic web lesson built from the blueprint validates with pages and exercises; web-code content
 * needs the web-code capability and the reverse; no other capability or island's lesson changes. Whether pages behave as stated is tests/webcode-runner.test.ts and tests/curriculum-webcode.test.ts.
 */
const outline = webFromBlueprint('WEB02', '寫出結構正確的 HTML 文件並用語意元素安排內容（測試用大綱）。', 45);
const meta: LessonMeta = {
  lessonId: 'WEB02', islandId: 'web-foundations', slug: outline.slug, title: outline.title, summary: outline.summary,
  learningObjectives: outline.objectives, difficulty: outline.difficulty, estimatedMinutes: outline.minutes, prerequisites: outline.prerequisites,
  concepts: outline.concepts, apcsRelevance: outline.apcs, supportedLanguages: [], visualizationType: outline.visualization,
  lessonStatus: 'complete', version: '1.0.0', capabilities: outline.capabilities, activity: outline.activity,
};
const section = (id: string, example?: string) => ({ id, title: id, blocks: [
  { type: 'p' as const, text: '一份 HTML 文件由文件結構（doctype、html、head、body）與內容組成；語意元素說明每一塊內容是什麼，標題層級排出大綱，地標區域讓人快速找到主要內容。' },
  ...example ? [{ type: 'example' as const, id: example }] : []] });
const question = (n: number) => ({ id: `q${n}`, prompt: `第 ${n} 題`, options: ['header', 'main', 'footer'], answer: n % 3,
  explanation: '`main` 放頁面獨有的主要內容，一頁只有一個；`header` 與 `footer` 分別是開頭與結尾的地標區域。',
  ...(n === 1 ? { code: { language: 'HTML' as const, text: '<main>\n  <h1>標題</h1>\n</main>' } } : {}) });
const content = (): LessonContent => ({
  lessonId: 'WEB02', motivation: '結構正確、語意清楚的 HTML，是樣式、互動與無障礙的共同基礎。',
  sections: [section('s1', 'structure'), section('s2', 'styled'), section('s3', 'counter')], examples: [], exercises: [],
  quiz: [1, 2, 3, 4].map(question), webCode: webContent(),
});
const swap = (id: string, patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, lessons: lessons.map(l => l.lessonId === id ? { ...l, ...patch } : l) }).join('\n');

// This file validates the whole curriculum several times: replay each terminal lesson once first (see the helper).
validateTerminalLessonsFirst();

describe('the web-code capability', () => {
  it('validates a web lesson built from the blueprint with pages and exercises, and it passes the publish gate', () => {
    expect(meta).toMatchObject({ activity: 'dom-explorer', capabilities: ['web-code'], visualizationType: 'none' });
    expect(LESSON_CAPABILITIES).toContain('web-code');
    expect(LESSON_ACTIVITIES).toContain('dom-explorer');
    expect(validateContent(meta, content(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content())).toEqual([]);
  });
  it('counts pages as examples and web exercises as exercises, and reports their problems with the lesson id', () => {
    const few = content(); few.webCode!.examples.pop(); few.sections[2] = section('s3');
    expect(validateContent(meta, few, curriculum.visualizations)).toContain('WEB02: needs at least 3 examples');
    const none = content(); none.webCode!.exercises = [];
    expect(validateContent(meta, none, curriculum.visualizations)).toContain('WEB02: needs at least one exercise');
    const bad = content();
    bad.webCode!.examples[0].observe = [{ do: 'click', selector: 'h1' }];
    bad.webCode!.exercises[0].hints = [];
    bad.webCode!.exercises[1].solution = bad.webCode!.exercises[1].starter;
    bad.sections = bad.sections.slice(1).concat(section('s4'));
    const problems = validateContent(meta, bad, curriculum.visualizations).join('\n');
    expect(problems).toMatch(/WEB02: example structure needs at least one check/);
    expect(problems).toMatch(/WEB02: exercise heading needs a statement and hints/);
    expect(problems).toMatch(/WEB02: exercise badge: the solution is the starter/);
    expect(problems).toMatch(/WEB02: example structure is never shown/);
  });
  it('lets a web lesson\'s quiz show HTML, CSS, JavaScript and (FE-0) TypeScript snippets, and nothing else', () => {
    for (const language of ['HTML', 'CSS', 'JavaScript', 'TypeScript'] as const) {
      const c = content(); c.quiz[0].code = { language, text: 'x' };
      expect(validateContent(meta, c, curriculum.visualizations), language).toEqual([]);
    }
    for (const language of ['SQL', 'Python'] as const) {
      const c = content(); c.quiz[0].code = { language, text: 'x' };
      expect(validateContent(meta, c, curriculum.visualizations), language).toContain('WEB02: quiz q1: a web-code lesson shows HTML, CSS, JavaScript, TypeScript snippets only');
    }
    // Other lessons without program code keep showing SQL only.
    const db01 = lessons.find(l => l.lessonId === 'DB01')!, c = structuredClone(curriculum.contents.DB01!);
    c.quiz[0].code = { language: 'HTML', text: '<p>x</p>' };
    expect(validateContent(db01, c, curriculum.visualizations)).toContain(`DB01: quiz ${c.quiz[0].id}: a database lesson shows SQL snippets only`);
  });
  it('maps the blueprint activities: dom-explorer stays, the other activities use pages, the capstone adds its stages', () => {
    expect(webFromBlueprint('WEB05', 's', 50)).toMatchObject({ activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none', blueprintId: 'WEB05' });
    // WEB-4: WEB11 (fetch) is taught on pages with a pretend server, like the others.
    for (const id of ['WEB01', 'WEB10', 'WEB11', 'WEB12', 'WEB13', 'WEB14']) expect(webFromBlueprint(id, 's', 40), id).toMatchObject({ activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none' });
    expect(webFromBlueprint('WEB15', 's', 120)).toMatchObject({ activity: 'challenge-stages', capabilities: ['web-code', 'visualization'], visualization: 'challenge-stages' });
    expect(() => webFromBlueprint('CN01', 's', 40)).toThrow(/not a web foundations lesson/);
    // The outline is the blueprint's: title, objectives and prerequisites cannot drift.
    expect(webFromBlueprint('WEB08', 's', 50)).toMatchObject({ title: 'JavaScript 與 DOM：選取與修改', prerequisites: ['WEB02', 'F13'] });
  });
});

describe('a page links style.css only when it has one (2026-12-11)', () => {
  // webDocument() puts a page's style.css in place of its `<link href="style.css">`; a page without a style.css keeps the
  // link, and the frame fetches /curriculum/style.css, which its policy blocks: a console error on every visit (DSY06's
  // two fixed pages did this on Production). The same pattern as webDocument's LINK.
  const LINK = /<link\b[^>]*\bhref\s*=\s*(["'])(?:\.\/)?style\.css\1[^>]*>/i;
  it('every published page, exercise starter, solution, mistake and variant that links style.css has a style.css', () => {
    const linkedWithout: string[] = [];
    let pages = 0;
    const page = (at: string, files: { html?: string; css?: string }) => {
      pages++;
      if (files.html !== undefined && LINK.test(files.html) && files.css === undefined) linkedWithout.push(at);
    };
    for (const l of lessons) {
      const w = curriculum.contents[l.lessonId]?.webCode;
      if (!w) continue;
      for (const e of w.examples) page(`${l.lessonId} ${e.id}`, e.files);
      for (const x of w.exercises) {
        const start = { ...x.fixed, ...x.starter }, answer = { ...start, ...x.solution };
        page(`${l.lessonId} ${x.id} starter`, start);
        page(`${l.lessonId} ${x.id} solution`, answer);
        x.mistakes.forEach((m, i) => page(`${l.lessonId} ${x.id} mistake ${i + 1}`, { ...start, ...m.files }));
        for (const v of x.variants ?? []) page(`${l.lessonId} ${x.id} variant ${v.title}`, { ...answer, ...v.fixed });
      }
    }
    expect(pages).toBeGreaterThan(1000);
    expect(linkedWithout).toEqual([]);
  });
});

describe('pages with modules, TSX and React (FE-2: W12)', () => {
  const html = '<div id="root"></div>\n<script type="module" src="main.tsx"></script>';
  const main = "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);";
  const withModules = (): LessonContent => {
    const c = content();
    const counter = c.webCode!.examples[2];
    c.webCode!.examples[2] = { ...counter, files: { html, modules: { 'App.tsx': "import { useState } from 'react';\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}", 'main.tsx': main } },
      observe: [{ check: 'text', selector: 'button', text: '0', label: '一開始是 0' }, { check: 'types', clean: true, label: '沒有型別錯誤' }] };
    c.webCode!.exercises.push({ id: 'react-counter', title: '計數器元件', statement: '讓按鈕記住按了幾次。', hints: ['用 useState。'], explanation: '狀態改變時 React 重新呼叫元件。',
      fixed: { html, modules: { 'main.tsx': main } }, starter: { modules: { 'App.tsx': 'export default function App() {\n  return <button>0</button>;\n}' } },
      solution: { modules: { 'App.tsx': "import { useState } from 'react';\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}" } },
      steps: [{ do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '1', label: '按一次之後是 1' }, { check: 'types', clean: true, label: '沒有型別錯誤' }],
      mistakes: [{ files: { modules: { 'App.tsx': 'export default function App() {\n  let n = 0;\n  return <button onClick={() => { n++; }}>{n}</button>;\n}' } }, why: '一般變數不是狀態。' }] });
    return c;
  };
  it('a web lesson whose pages have modules validates and passes the publish gate', () => {
    expect(validateContent(meta, withModules(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, withModules())).toEqual([]);
  });
  it('reports a module page\'s problems with the lesson id', () => {
    const bad = withModules();
    bad.webCode!.examples[2].files = { html: '<div></div>', js: 'x', modules: { 'App.tsx': '', 'main file.tsx': '' } };
    bad.webCode!.exercises.at(-1)!.starter = { modules: { 'App.tsx': 'x', 'main.tsx': 'y' } };
    const problems = validateContent(meta, bad, curriculum.visualizations);
    expect(problems).toEqual(expect.arrayContaining([
      'WEB02: example counter has a module named main file.tsx (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'WEB02: example counter has modules and a script (script.js or script.ts): a page has one or the other',
      'WEB02: example counter: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)',
      'WEB02: exercise react-counter: a module is either fixed or edited, not both (main.tsx)',
    ]));
  });
  it('leaves every lesson written before W12 as it was: no page of theirs has modules, and the TypeScript lessons keep their script.ts', () => {
    // FE-2: the frontend island's lessons from FE04 on are taught on module pages; every lesson before them has none.
    const onModules = (id: string) => /^FE\d+$/.test(id) && Number(id.slice(2)) >= 4;
    for (const l of lessons) {
      const web = curriculum.contents[l.lessonId]?.webCode;
      if (!web) continue;
      const parts = [...web.examples.map(e => e.files), ...web.exercises.flatMap(x => [x.fixed ?? {}, x.starter, x.solution, ...x.mistakes.map(m => m.files), ...(x.variants ?? []).map(v => v.fixed ?? {})])];
      if (onModules(l.lessonId)) expect(web.examples.every(e => e.files.modules !== undefined), l.lessonId).toBe(true);
      else expect(parts.filter(p => p.modules !== undefined), l.lessonId).toEqual([]);
    }
    for (const id of ['FE02', 'FE03'] as const) expect(curriculum.contents[id]!.webCode!.examples.some(e => e.files.ts !== undefined), id).toBe(true);
  });
});

describe('pages with test files (FE-3: W13)', () => {
  const sum = 'export function sum(a: number, b: number): number {\n  return a + b;\n}';
  const tests = "import { expect, it } from 'vitest';\nimport { sum } from './sum';\n\nit('adds', () => {\n  expect(sum(2, 3)).toBe(5);\n});";
  const withTests = (): LessonContent => {
    const c = content();
    c.webCode!.examples[2] = { ...c.webCode!.examples[2], files: { html: '', modules: { 'sum.ts': sum, 'sum.test.ts': tests } }, observe: [{ check: 'tests', pass: true, label: '測試都通過' }] };
    c.webCode!.exercises.push({ id: 'sum-tests', title: '替 sum 寫測試', statement: '寫出抓得到錯誤的測試。', hints: ['用 expect(…).toBe(…)。'], explanation: '測試在對的程式上通過，在錯的程式上失敗。',
      fixed: { html: '', modules: { 'sum.ts': sum } }, starter: { modules: { 'sum.test.ts': "import { it } from 'vitest';\n\nit('adds', () => {});" } }, solution: { modules: { 'sum.test.ts': tests } },
      steps: [{ check: 'tests', pass: true, label: '測試都通過' }], mistakes: [{ files: { modules: { 'sum.test.ts': "import { expect, it } from 'vitest';\nimport { sum } from './sum';\n\nit('adds', () => {\n  expect(sum(0, 0)).toBe(0);\n});" } }, why: '只測 0，減法也會通過。' }],
      variants: [{ title: 'sum 用了減法', fixed: { modules: { 'sum.ts': sum.replace('a + b', 'a - b') } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到這個錯誤' }] }] });
    return c;
  };
  it('a web lesson whose pages have test files validates and passes the publish gate', () => {
    expect(validateContent(meta, withTests(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, withTests())).toEqual([]);
  });
  it('reports a test page\'s problems with the lesson id', () => {
    const bad = withTests();
    bad.webCode!.examples[2].files = { html: '', modules: { 'sum.ts': sum, 'sum.spec.ts': '' } };
    bad.webCode!.exercises.at(-1)!.steps = [{ check: 'tests', pass: false, min: 2, label: 'x' }];
    expect(validateContent(meta, bad, curriculum.visualizations)).toEqual(expect.arrayContaining([
      'WEB02: example counter has a module named sum.spec.ts (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'WEB02: example counter checks tests on a page without test files (modules named like sum.test.ts)',
      'WEB02: exercise sum-tests: step 1 asks for at least min tests (a positive integer) only with pass: true',
    ]));
  });
  it('keeps test pages to the lessons taught on them: only FE12 (frontend testing) and the capstone FE15 have tests checks, and both do', () => {
    // FE-4: FE12 is the first lesson on W13's test pages; the island's capstone may use them too.
    const onTests = new Set(['FE12', 'FE15']);
    for (const l of lessons) {
      const web = curriculum.contents[l.lessonId]?.webCode;
      if (!web) continue;
      const steps = [...web.examples.flatMap(e => e.observe), ...web.exercises.flatMap(x => [...x.steps, ...(x.variants ?? []).flatMap(v => v.steps)])];
      const tests = steps.filter(s => 'check' in s && s.check === 'tests');
      if (onTests.has(l.lessonId)) expect(tests.length, l.lessonId).toBeGreaterThan(0); // FE-5: the capstone's tests stage uses them too
      else expect(tests, l.lessonId).toEqual([]);
    }
  });
});
describe('Next app pages and streamed answers (FE-4: W14)', () => {
  const app = {
    'app/layout.tsx': "export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <html lang=\"zh-Hant\"><body>{children}</body></html>;\n}",
    'app/page.tsx': "import Like from '@/components/Like';\n\nexport default function Home() {\n  return <main><h1>島嶼書店</h1><Like /></main>;\n}",
    'components/Like.tsx': "'use client';\nimport { useState } from 'react';\n\nexport default function Like() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}",
  };
  const withNext = (): LessonContent => {
    const c = content();
    c.webCode!.examples[2] = { ...c.webCode!.examples[2], files: { html: '', modules: app }, setup: { url: '/', api: [{ path: '/api/chat', stream: [{ text: '你' }, { bytes: [0xe5, 0xa5, 0xbd] }] }] },
      observe: [{ check: 'route', path: '/', kind: 'static', label: '首頁在建置時產生' }, { check: 'client', module: 'components/Like.tsx', shipped: true, label: '按鈕送到瀏覽器' }, { do: 'navigate', path: '/' }, { check: 'model-error', match: 'absent', label: '沒有錯誤' }] };
    return c;
  };
  it('a web lesson with a Next app page and a streamed answer validates and passes the publish gate', () => {
    expect(validateContent(meta, withNext(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, withNext())).toEqual([]);
  });
  it('reports a Next app page\'s problems with the lesson id', () => {
    const bad = withNext();
    bad.webCode!.examples[2].files = { html: '<p>x</p>', modules: { ...app, 'app/error.tsx': '' } };
    expect(validateContent(meta, bad, curriculum.visualizations)).toEqual(expect.arrayContaining([
      'WEB02: example counter: app/error.tsx is a file convention the model does not run (it runs page, layout, loading and not-found)',
      'WEB02: example counter is a Next app page: its HTML is empty (the root layout makes the document)',
    ]));
  });
  it('keeps Next app pages and streamed answers to the lessons taught on them: FE10, FE11 (and the capstone FE15) are Next app pages, FE14 streams; every other lesson has none of it', () => {
    // FE-4: FE10 and FE11 are taught on the App Router model; FE-5: FE14 on streamed answers, FE15 may combine them.
    const onNext = new Set(['FE10', 'FE11', 'FE15']), onStreams = new Set(['FE14', 'FE15']);
    // W14b: a route streams through its own stream or through one of its per-call responses.
    const streams = (r: { stream?: unknown; responses?: { stream?: unknown }[] }) => r.stream !== undefined || (r.responses ?? []).some(a => a.stream !== undefined);
    for (const l of lessons) {
      const web = curriculum.contents[l.lessonId]?.webCode;
      if (!web) continue;
      if (l.lessonId === 'FE10' || l.lessonId === 'FE11') expect(web.examples.every(e => Object.keys(e.files.modules ?? {}).some(n => n.startsWith('app/'))), l.lessonId).toBe(true);
      // FE-5: FE14 is taught on streamed answers, so it has them; the capstone FE15 builds a Next app.
      if (l.lessonId === 'FE14') expect([...web.examples.map(e => e.setup), ...web.exercises.map(x => x.setup)].flatMap(s => s?.api ?? []).some(streams), l.lessonId).toBe(true);
      if (l.lessonId === 'FE15') expect(web.exercises.some(x => Object.keys(x.solution.modules ?? {}).some(n => n.startsWith('app/'))), l.lessonId).toBe(true);
      if (onNext.has(l.lessonId) && onStreams.has(l.lessonId)) continue;
      if (onNext.has(l.lessonId)) {
        const setups = [...web.examples.map(e => e.setup), ...web.exercises.flatMap(x => [x.setup, ...(x.variants ?? []).map(v => v.setup)])];
        expect(setups.flatMap(s => s?.api ?? []).filter(streams), l.lessonId).toEqual([]);
        continue;
      }
      if (onStreams.has(l.lessonId)) continue;
      const pages = [...web.examples.map(e => e.files), ...web.exercises.flatMap(x => [x.fixed ?? {}, x.starter, x.solution, ...x.mistakes.map(m => m.files), ...(x.variants ?? []).map(v => v.fixed ?? {})])];
      expect(pages.flatMap(f => Object.keys(f.modules ?? {})).filter(n => n.includes('/')), l.lessonId).toEqual([]);
      const steps = [...web.examples.flatMap(e => e.observe), ...web.exercises.flatMap(x => [...x.steps, ...(x.variants ?? []).flatMap(v => v.steps)])];
      expect(steps.filter(s => 'check' in s ? ['route', 'client', 'model-error'].includes(s.check) : s.do === 'navigate'), l.lessonId).toEqual([]);
      const setups = [...web.examples.map(e => e.setup), ...web.exercises.flatMap(x => [x.setup, ...(x.variants ?? []).map(v => v.setup)])];
      expect(setups.flatMap(s => s?.api ?? []).filter(streams), l.lessonId).toEqual([]);
      expect(setups.filter(s => s?.url !== undefined), l.lessonId).toEqual([]);
    }
  });
});


describe('design checks (UI-0: W15, W16)', () => {
  const withDesign = (): LessonContent => {
    const c = content();
    c.webCode!.exercises.push({ id: 'contrast-fix', title: '提示文字的對比', statement: '把提示文字調到 AA。', hints: ['顏色再深一點。'], explanation: '一般文字需要 4.5:1。',
      fixed: { html: '<p class="hint">請輸入電子郵件</p>' }, starter: { css: '.hint { color: #9e9e9e; }' }, solution: { css: '.hint { color: #595959; }' },
      steps: [{ check: 'contrast', category: 'A', selector: '.hint', label: '提示文字達到 AA' }, { check: 'scale', category: 'B', selector: '.hint', properties: ['margin-bottom'], values: [8, 16], label: '間距在尺度上' }],
      mistakes: [{ files: { css: '.hint { color: #777777; }' }, why: '4.48:1 還不到 4.5:1。' }] });
    return c;
  };
  it('a web lesson with design checks validates and passes the publish gate', () => {
    expect(validateContent(meta, withDesign(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, withDesign())).toEqual([]);
  });
  it('reports a design check\'s problems with the lesson id', () => {
    const bad = withDesign();
    bad.webCode!.exercises.at(-1)!.steps = [{ check: 'contrast', category: 'C', selector: '.hint', label: '對比' } as unknown as WebStep, { check: 'grouping', category: 'C', selector: 'p', groups: [2], factor: 0, label: '分組' }];
    expect(validateContent(meta, bad, curriculum.visualizations)).toEqual(expect.arrayContaining([
      'WEB02: exercise contrast-fix: step 1 states its category: A (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)',
      'WEB02: exercise contrast-fix: step 2 needs two groups or more, of 1 element or more, one of them with two or more',
      'WEB02: exercise contrast-fix: step 2 needs a factor of 1 or more (the course\'s rule: the gap between groups is at least factor × the gap within one)',
    ]));
  });
  it('leaves every lesson written before W15 as it was: none of their steps is a design step (UI-1: the UI design lessons are the first with them; IXD-1a: then the interaction design lessons; DSY-1: then the design systems lessons; UX-4: and UX13)', () => {
    const stepsOf = (id: string) => { const w = curriculum.contents[id as keyof typeof curriculum.contents]?.webCode; return w ? [...w.examples.flatMap(e => e.observe), ...w.exercises.flatMap(x => [...x.steps, ...(x.variants ?? []).flatMap(v => v.steps)])] : []; };
    const steps = lessons.filter(l => l.islandId !== 'ui-design' && l.islandId !== 'interaction-design' && l.islandId !== 'design-systems' && l.lessonId !== 'UX13').flatMap(l => stepsOf(l.lessonId));
    expect(steps.length).toBeGreaterThan(1000);
    expect(steps.filter(isDesignStep)).toEqual([]);
    // UI-1: every lesson with a design step is a UI design lesson, and each of UI01–UI04 has some. UI-2a: + UI05–UI06.
    // UI-2b: + UI07–UI09. UI-3: + UI10 (its † page) and UI11. UI-4: + UI12–UI14. UI-5: + UI15 (the capstone's five stages).
    // IXD-1a: + IXD01 and IXD02 (their panel pages and exercises); IXD03's fixed pages have none. IXD-1b: + IXD04 and IXD05.
    // IXD-2: + IXD06–IXD10 (IXD08, case-analysis first, through its beginner panel exercise). IXD-3: + IXD11 (its page's
    // distinct, B); IXD12's fixed pages and IXD13's page and HTML fragment (W5 and text checks only) have none. IXD-4: + IXD14
    // (the capstone: its panel, its HTML fragment's forced focus and its challenge each have categorized design checks).
    // DSY-1: + DSY01 (its two fixed pages compare the three buttons, W16 same and distinct), DSY02 and DSY03 (their panels).
    // DSY-2: + DSY04 and DSY05 (their panels) and DSY06 (its slot dialog's fixed page reads each action button, W15 every).
    // DSY-3: + DSY07 (its panels, its Chip page and its HTML fragment read every chip, W15); DSY08's pages and DSY10's pages
    // and fragments (text, style and the harness's other plain checks) have none, and DSY09 has no page. DSY-4: + DSY12 (its
    // panel and its challenge, in both themes; its markup fragment has none); DSY11 has no page.
    // UX-4: + UX13 (its one panel exercise, and the fixed page whose boldest block must stay grey).
    expect(lessons.filter(l => stepsOf(l.lessonId).some(isDesignStep)).map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15', 'UX13', 'IXD01', 'IXD02', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD14', 'DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY12']);
  });
});

describe('a design control panel (UI-0: W18)', () => {
  // A design lesson states its modes; its pages may have a panel, its exercises each a mode (a panel or a challenge).
  const withPanel = (): LessonContent => {
    const c = content(), { beginner } = designLessons();
    c.webCode = { modes: ['beginner'], examples: [...c.webCode!.examples, ...beginner.examples], exercises: beginner.exercises };
    c.sections = [...c.sections, section('s4', 'card-sizes')];
    return c;
  };
  it('a web lesson with a panel page and a panel exercise validates and passes the publish gate', () => {
    expect(validateContent(meta, withPanel(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, withPanel())).toEqual([]);
  });
  it('reports the panel\'s problems with the lesson id', () => {
    const bad = withPanel();
    const x = bad.webCode!.exercises[0];
    bad.webCode!.exercises[0] = { ...x, starter: { ...x.starter, html: '<p>x</p>' }, mistakes: [{ ...x.mistakes[0], fails: '不存在的檢查' }] };
    bad.webCode!.modes = ['beginner', 'challenge'];
    expect(validateContent(meta, bad, curriculum.visualizations)).toEqual(expect.arrayContaining([
      'WEB02: webCode.modes lists challenge, which no example or exercise uses',
      'WEB02: exercise card-hierarchy (beginner): the learner edits no file by hand (no CSS, HTML or script): the starter is only the CSS the controls make (style.css)',
      'WEB02: exercise card-hierarchy: mistake 1 fails "不存在的檢查", which is not the label of one of its checks',
    ]));
  });
  it('leaves every lesson written before W18 as it was: none states modes or a design, and no mistake names a check or a state (UI-1: the UI design lessons are the first that do; IXD-1a: then the interaction design lessons; DSY-1: then the design systems lessons; UX-4: and UX13)', () => {
    const usesW18 = (id: string) => { const w = curriculum.contents[id as keyof typeof curriculum.contents]?.webCode;
      return !!w && (w.modes !== undefined || w.examples.some(e => e.design) || w.exercises.some(x => x.design || x.mistakes.some(m => m.fails !== undefined || m.state !== undefined))); };
    const before = lessons.filter(l => l.islandId !== 'ui-design' && l.islandId !== 'interaction-design' && l.islandId !== 'design-systems' && l.lessonId !== 'UX13' && curriculum.contents[l.lessonId]?.webCode);
    expect(before.length).toBeGreaterThan(50);
    expect(before.filter(l => usesW18(l.lessonId)).map(l => l.lessonId)).toEqual([]);
    // UI-2a: + UI05–UI06. UI-2b: + UI07–UI09. UI-3: + UI10 (its † page) and UI11. UI-4: + UI12–UI14. UI-5: + UI15.
    // IXD-1a: + IXD01 and IXD02 (beginner panels); IXD03 (case-analysis first, fixed pages only) states no modes or design.
    // IXD-1b: + IXD04 and IXD05 (beginner and intermediate panels, and an advanced HTML fragment, W18c).
    // IXD-2: + IXD06–IXD10 (IXD08 a beginner panel and an HTML fragment, IXD10 two panels and no fragment).
    // IXD-3: + IXD11 (beginner and intermediate panels) and IXD13 (an HTML fragment only); IXD12 (case-analysis first,
    // fixed pages only) states no modes or design, as IXD03. IXD-4: + IXD14 (an intermediate panel, an HTML fragment and the
    // island's first challenge exercise). DSY-1: + DSY02 (a beginner panel) and DSY03 (beginner and intermediate panels,
    // W18d token references); DSY01 (case-analysis first, fixed pages only) states no modes or design, as IXD03. DSY-2:
    // + DSY04 and DSY05 (beginner and intermediate panels each); DSY06 (case-analysis first, fixed pages only), as DSY01.
    // DSY-3: + DSY07 (two panels and an HTML fragment) and DSY10 (HTML fragments only, no panel); DSY08 as DSY01.
    // DSY-4: + DSY12 (the capstone: a panel, an HTML fragment and a challenge). UX-4: + UX13 (a beginner panel).
    expect(lessons.filter(l => usesW18(l.lessonId)).map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15', 'UX13', 'IXD01', 'IXD02', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD13', 'IXD14', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY07', 'DSY10', 'DSY12']);
  });
});

describe('isolation from the other capabilities', () => {
  it('ties web-code content to the web-code capability, both ways', () => {
    const db16 = lessons.find(l => l.lessonId === 'DB16')!;
    expect(validateContent(db16, { ...curriculum.contents.DB16!, webCode: webContent() }, curriculum.visualizations))
      .toContain('DB16: has web-code content without the web-code capability');
    const { webCode: _, ...without } = content();
    void _;
    expect(validateContent(meta, without, curriculum.visualizations)).toContain('WEB02: the web-code capability needs its content');
    expect(validateContent({ ...meta, capabilities: ['network-protocol'], activity: 'packet-journey' }, content(), curriculum.visualizations))
      .toContain('WEB02: has web-code content without the web-code capability');
  });
  it('ties dom-explorer to the web-code capability', () => {
    expect(swap('DB16', { activity: 'dom-explorer' })).toMatch(/DB16: activity dom-explorer needs the web-code capability/);
    expect(swap('LNX03', { activity: 'dom-explorer' })).toMatch(/LNX03: activity dom-explorer needs the web-code capability/);
  });
  it('keeps every other lesson as it was and the curriculum valid', () => {
    expect(validateCurriculum(curriculum)).toEqual([]);
    // WEB-1: only the web foundations island's lessons use the web-code capability; RWD-1: and the responsive design island's.
    // UI-1: and the UI design island's (UI02 and UI03 name visual-hierarchy, web-code's other activity). IXD-1a: and the
    // interaction design island's (IXD03 is case-analysis first: its activity is case-analysis, its pages fixed examples).
    // IXD-2: IXD08 too (case-analysis first, with a panel exercise and an HTML fragment beside its case exercises). IXD-3:
    // and IXD12 (fixed pages only, as IXD03) and IXD13 (a fixed page and an HTML fragment). IXD-4: the capstone IXD14 is
    // challenge-stages, as UI15. DSY-1: and the design systems island's where its row (DSY_SHAPES) names web-code: DSY01 is
    // case-analysis first with two fixed pages, as IXD03; DSY09's row has no pages. DSY-2: DSY06 too (two fixed pages). DSY-3: DSY08 too. DSY-4:
    // the capstone DSY12 is challenge-stages, as IXD14; DSY11's row has no pages. UX-4: and the UX research island's one lesson
    // whose row (UX_SHAPES) names web-code, UX13, case-analysis first as IXD08.
    for (const l of lessons) {
      const web = l.islandId === 'web-foundations' || l.islandId === 'responsive-design' || l.islandId === 'mobile-apps' || l.islandId === 'frontend' || l.islandId === 'ui-design' || l.islandId === 'interaction-design'
        || (l.islandId === 'design-systems' && DSY_SHAPES[l.lessonId as keyof typeof DSY_SHAPES].capabilities.includes('web-code')) || l.lessonId === 'UX13';
      expect(l.capabilities.includes('web-code'), l.lessonId).toBe(web);
      // The capstones (WEB15, RWD12, MOB13, FE15; UI-5: UI15; IXD-4: IXD14; DSY-4: DSY12): their activity is challenge-stages. UI-3: UI10 is case-analysis
      // first (its activity is case-analysis; web-code is its † page).
      expect(l.activity === 'dom-explorer', l.lessonId).toBe(web && !['WEB15', 'RWD12', 'MOB13', 'FE15', 'UI15', 'UI02', 'UI03', 'UI10', 'UX13', 'IXD03', 'IXD08', 'IXD12', 'IXD13', 'IXD14', 'DSY01', 'DSY06', 'DSY08', 'DSY12'].includes(l.lessonId));
      expect(l.activity === 'challenge-stages' && web, l.lessonId).toBe(['WEB15', 'RWD12', 'MOB13', 'FE15', 'UI15', 'IXD14', 'DSY12'].includes(l.lessonId));
      expect(l.activity === 'visual-hierarchy', l.lessonId).toBe(['UI02', 'UI03'].includes(l.lessonId));
      expect(!!curriculum.contents[l.lessonId]?.webCode, l.lessonId).toBe(web);
    }
  });
});

describe('the web-foundations island: prepared in WEB-0, written in batches from WEB-1', () => {
  it('is a curriculum island with its first lessons written in id order; the rest stay planned outlines without a page', () => {
    expect(PREPARED_ISLAND_IDS).not.toContain('web-foundations');
    expect(ISLAND_PREFIX['web-foundations']).toBe('WEB');
    expect(ISLAND_IDS).toContain('web-foundations');
    const written = lessons.filter(l => l.islandId === 'web-foundations');
    expect(written.map(l => l.lessonId)).toEqual(written.map((_, i) => `WEB${String(i + 1).padStart(2, '0')}`));
    expect(written.length).toBeGreaterThanOrEqual(4);
    expect(UNITS['web-foundations'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    expect(lessonsOfIsland('web-foundations')).toHaveLength(15);
    expect(lessonsOfIsland('web-foundations').slice(written.length).every(l => l.lessonStatus === 'planned' && !l.href)).toBe(true);
    expect(getIsland('web-foundations')).toMatchObject({ status: written.length < 15 ? 'available' : 'complete', mapState: 'planned' });
  });
  it('accepts the synthetic web lesson only in its own place', () => {
    // WEB02 is written: a second lesson with the same id is refused.
    expect(validateCurriculum({ ...curriculum, lessons: [...lessons, meta], contents: { ...curriculum.contents, WEB02: content() } }).join('\n')).not.toBe('');
  });
});

describe('the responsive-design island: written in batches from RWD-1 on the web-code capability', () => {
  it('is a curriculum island with its first lessons written in id order; the rest stay planned outlines without a page', () => {
    expect(PREPARED_ISLAND_IDS).not.toContain('responsive-design');
    expect(ISLAND_PREFIX['responsive-design']).toBe('RWD');
    expect(ISLAND_IDS).toContain('responsive-design');
    const written = lessons.filter(l => l.islandId === 'responsive-design');
    expect(written.map(l => l.lessonId)).toEqual(written.map((_, i) => `RWD${String(i + 1).padStart(2, '0')}`));
    expect(written.length).toBeGreaterThanOrEqual(4);
    expect(UNITS['responsive-design'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    expect(lessonsOfIsland('responsive-design')).toHaveLength(12);
    expect(lessonsOfIsland('responsive-design').slice(written.length).every(l => l.lessonStatus === 'planned' && !l.href)).toBe(true);
    expect(getIsland('responsive-design')).toMatchObject({ status: written.length < 12 ? 'available' : 'complete', mapState: 'planned' });
  });
  it('reads every outline of the island from the blueprint: pages in a lesson, the capstone in stages', () => {
    const shapes = Array.from({ length: 12 }, (_, i) => responsiveFromBlueprint(`RWD${String(i + 1).padStart(2, '0')}`, '測試用大綱。', 45));
    expect(shapes.slice(0, 11).every(o => o.activity === 'dom-explorer' && o.capabilities.join() === 'web-code' && o.visualization === 'none')).toBe(true);
    expect([shapes[11].activity, shapes[11].capabilities, shapes[11].visualization]).toEqual(['challenge-stages', ['web-code', 'visualization'], 'challenge-stages']);
    expect(shapes[0].prerequisites).toEqual(['WEB06']);
    // An island's builder takes only its own lessons.
    expect(() => responsiveFromBlueprint('WEB06', 'x', 45)).toThrow(/WEB06 is not a responsive design lesson/);
    expect(() => webFromBlueprint('RWD01', 'x', 45)).toThrow(/RWD01 is not a web foundations lesson/);
  });
  it('uses the width features in every lesson: a preview with widths and an exercise checked after a resize', () => {
    for (const l of lessons.filter(l => l.islandId === 'responsive-design')) {
      const web = curriculum.contents[l.lessonId]!.webCode!;
      expect([...web.examples, ...web.exercises].some(x => x.widths?.length), `${l.lessonId} widths`).toBe(true);
      expect(web.exercises.some(x => x.steps.some(s => 'do' in s && s.do === 'resize')), `${l.lessonId} resize`).toBe(true);
    }
  });
});

describe('the mobile-apps island: written in batches from MOB-1 on the web-code capability', () => {
  it('is a curriculum island with its first lessons written in id order; the rest stay planned outlines without a page', () => {
    expect(ISLAND_PREFIX['mobile-apps']).toBe('MOB');
    expect(ISLAND_IDS).toContain('mobile-apps');
    const written = lessons.filter(l => l.islandId === 'mobile-apps');
    expect(written.map(l => l.lessonId)).toEqual(written.map((_, i) => `MOB${String(i + 1).padStart(2, '0')}`));
    expect(written.length).toBeGreaterThanOrEqual(4);
    expect(UNITS['mobile-apps'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    expect(lessonsOfIsland('mobile-apps')).toHaveLength(13);
    expect(lessonsOfIsland('mobile-apps').slice(written.length).every(l => l.lessonStatus === 'planned' && !l.href)).toBe(true);
    expect(getIsland('mobile-apps')).toMatchObject({ status: written.length < 13 ? 'available' : 'complete', mapState: 'planned' });
  });
  it('reads every outline of the island from the blueprint: analysis lessons are taught on pages too, the capstone in stages', () => {
    const shapes = Array.from({ length: 13 }, (_, i) => mobileFromBlueprint(`MOB${String(i + 1).padStart(2, '0')}`, '測試用大綱。', 45));
    expect(shapes.slice(0, 12).every(o => o.activity === 'dom-explorer' && o.capabilities.join() === 'web-code' && o.visualization === 'none')).toBe(true);
    expect([shapes[12].activity, shapes[12].capabilities]).toEqual(['challenge-stages', ['web-code', 'visualization']]);
    expect(() => mobileFromBlueprint('RWD01', 'x', 45)).toThrow(/RWD01 is not a mobile apps lesson/);
    expect(() => responsiveFromBlueprint('MOB01', 'x', 45)).toThrow(/MOB01 is not a responsive design lesson/);
  });
  it('lays its pages out for a phone: every lesson has an exercise checked in a 360 by 640 viewport', () => {
    for (const l of lessons.filter(l => l.islandId === 'mobile-apps')) {
      const web = curriculum.contents[l.lessonId]!.webCode!;
      expect(web.exercises.some(x => x.viewport?.width === 360 && x.viewport.height === 640), l.lessonId).toBe(true);
    }
  });
});
