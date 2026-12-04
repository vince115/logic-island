import { HARNESS_SOURCE } from './harness';
import { isWebCheck, TS_UNAVAILABLE, type TsModuleCompiler, type WebBuild, type WebCheck, type WebModuleFrame, type WebModuleSupport, type WebRawResult, type WebRuntimeLoader, type WebSetup, type WebStep, type WebTestReport, type WebTestSupport } from './lesson';
import type { NextPlan, NextReport, NextTools } from './next-model';
import { guardLoops } from './loop-guard';
import { MODULE_TAG, moduleEntries } from './module-entries';
import { diagnosticLine, type TsDiagnostic, type TsModuleOutput } from './typescript';

/*
 * W12 (FE-2): everything a page with module files needs beyond what every web-code page has, in one module that only a
 * lazy import reaches (typescript-lazy.ts), the first time a page has `modules`. Pages without modules never load it:
 * their document, their checks and their initial JavaScript are as they were before W12.
 *
 *   - prepare: the page's modules are checked together and each transpiled (the TsModuleCompiler: the compiler's worker
 *     on a lesson page, the installed compiler in the tests); when they use React, React's files are loaded too
 *     (react-runtime.ts, another lazy chunk). The result is the page's build: the frame part that webDocument asks for.
 *   - the frame part: the HTML's entry tag becomes the boot, the registry's scripts go at the end of the body, and the
 *     harness gets its module part (below).
 *   - run: a module page through a WebRunner, its types checks answered from what the compiler said.
 */

/*
 * The harness's module part, inserted before the harness's own error listener (same rules as harness.ts SOURCE: plain
 * ES2017, no backtick, dollar-brace or closing script tag; whole-line comments; every statement ends with a semicolon).
 *   - A registry runs the modules: the document carries each one, transpiled to CommonJS, as a function handed to
 *     __liModule (the page's policy allows no eval); __liBoot, which takes the place of the page's
 *     <script type="module" src="main.tsx">, runs the entry, and each module runs once, the first time it is required
 *     (circular imports behave as CommonJS). A learner's module may require another module of the page (./cart,
 *     ./cart.ts …) or React; React's own files may require each other. Anything else is an error naming it.
 *   - Like a browser with a module graph, nothing runs when a module did not even parse (its SyntaxError is reported).
 *   - An uncaught error is reported at the learner's module and line: from the error's stack (the first frame in a
 *     module of the page), or the line the browser gives, through each module's line map (the compiled JavaScript's
 *     lines differ from the module's). Where a module starts in the document, its own script says (__liModuleAt).
 *   - React schedules its rendering and effects as tasks of its scheduler (in a browser, through MessageChannel, which
 *     is real time, not the check's clock). The registry counts the tasks scheduled and not yet done, and every pause of
 *     the harness (after an action, between two timers of the virtual clock, before the page is ready and before each
 *     result) also waits until React has none left (at most a second): a check then sees what React has rendered, and
 *     an effect that a timer's update causes runs at that timer's time.
 */
const MODULES_SOURCE = String.raw`
  var factories = {}, made = {}, learners = [], places = {}, reactTasks = 0, PROCESS = { env: { NODE_ENV: 'production' } };
  var LIBRARY = ['scheduler', 'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'], PACKAGES = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'];
  // The document line of the first stack frame that has one (Chromium: at … :line:column; others: …@…:line:column).
  function stackLine(error) {
    var stack = error && typeof error.stack === 'string' ? error.stack.split('\n') : [];
    for (var i = 0; i < stack.length; i++) { var m = /(?:^\s*at |@).*:(\d+):\d+\)?\s*$/.exec(stack[i]); if (m) return Number(m[1]); }
    return 0;
  }
  // A module of the page announces itself in a script of its own, which always parses: its name, the module line each
  // line of its JavaScript came from, and an Error made on that line, after which its code starts (in the next script).
  window.__liModuleAt = function (name, lines, here) {
    learners.push(name);
    places[name] = { at: stackLine(here) + 1, lines: lines };
    var tag = document.currentScript;
    if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
  };
  window.__liModule = function (name, fn) {
    factories[name] = fn;
    var tag = document.currentScript;
    if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
  };
  function learner(name) { return learners.indexOf(name) >= 0; }
  function found(spec, from) {
    var s = String(spec), i;
    if (!learner(from)) return LIBRARY.indexOf(s) >= 0 && factories[s] ? s : null;
    if (PACKAGES.indexOf(s) >= 0) return factories[s] ? s : null;
    if (s.indexOf('./') === 0) s = s.slice(2); else if (s.charAt(0) === '/') s = s.slice(1); else return null;
    var tries = [s, s + '.ts', s + '.tsx', s + '.js', s + '.jsx'];
    // As TypeScript's bundler resolution and Vite do: ./cart.js names cart.ts when there is no cart.js (and .jsx, .tsx).
    if (/\.js$/.test(s)) tries.push(s.slice(0, -3) + '.ts', s.slice(0, -3) + '.tsx');
    if (/\.jsx$/.test(s)) tries.push(s.slice(0, -4) + '.tsx');
    for (i = 0; i < tries.length; i++) if (learner(tries[i])) return tries[i];
    return null;
  }
  // React's scheduler, counted: every task it is given until the task is done (its callback returned no continuation,
  // threw, or was cancelled). react-dom takes these two functions from the scheduler's exports when it loads, after this.
  function counted(scheduler) {
    var schedule = scheduler.unstable_scheduleCallback, cancel = scheduler.unstable_cancelCallback;
    scheduler.unstable_scheduleCallback = function (priority, callback, options) {
      var open = true;
      function finish() { if (open) { open = false; reactTasks--; } }
      function wrap(fn) {
        return function (didTimeout) {
          var next;
          try { next = fn(didTimeout); } catch (x) { finish(); throw x; }
          if (typeof next === 'function') return wrap(next);
          finish();
          return next;
        };
      }
      reactTasks++;
      var task = schedule(priority, wrap(callback), options);
      if (task && typeof task === 'object') task.__liFinish = finish;
      return task;
    };
    scheduler.unstable_cancelCallback = function (task) { if (task && typeof task.__liFinish === 'function') task.__liFinish(); return cancel(task); };
  }
  function load(name) {
    if (own(made, name)) return made[name].exports;
    var module = { exports: {} }, mine = learner(name);
    made[name] = module;
    try {
      factories[name].call(mine ? undefined : module.exports, function (spec) {
        var to = found(spec, name);
        if (to === null) throw new Error("Cannot find module '" + spec + "' from '" + name + "'");
        return load(to);
      }, module, module.exports, PROCESS);
    } catch (x) { delete made[name]; throw x; }
    if (name === 'scheduler') counted(module.exports);
    return module.exports;
  }
  window.__liBoot = function (name) {
    for (var i = 0; i < learners.length; i++) if (typeof factories[learners[i]] !== 'function') return;
    if (!learner(name)) throw new Error("Cannot find module '" + name + "' from 'index.html'");
    load(name);
  };
  function reactDone() {
    if (!reactTasks) return Promise.resolve();
    return new Promise(function (r) {
      var since = Date.now();
      (function look() {
        if (reactTasks <= 0 || Date.now() - since > 1000) { r(); return; }
        realSetTimeout(look, 0);
      })();
    });
  }
  var plainTick = tick, plainFramed = framed, plainSettled = settled;
  tick = function () { return plainTick().then(reactDone); };
  framed = function () { return plainFramed().then(reactDone); };
  settled = function () { return plainSettled().then(reactDone); };
  function placeOf(line) {
    for (var i = 0; i < learners.length; i++) {
      var n = learners[i], at = places[n].at, map = places[n].lines || [];
      if (at > 1 && line >= at && line < at + map.length) { var from = map[line - at]; return '（' + n + (from ? ' 第 ' + from + ' 行' : '') + '）'; }
    }
    return '';
  }
  function moduleWhere(e) {
    var err = e.error, stack = err && typeof err.stack === 'string' ? err.stack.split('\n') : [];
    for (var i = 0; i < stack.length; i++) {
      var m = /(?:^\s*at |@).*:(\d+):\d+\)?\s*$/.exec(stack[i]), place = m ? placeOf(Number(m[1])) : '';
      if (place) return place;
    }
    return placeOf(e.lineno || 0);
  }
  // Registered before the harness's own listener, which it stands in for on this page.
  window.addEventListener('error', function (e) {
    if (e.target && e.target !== window) return;
    var err = e.error;
    record('error', 'Uncaught ' + (err && err.name ? err.name + ': ' + err.message : String(e.message || '').replace(/^Uncaught\s+/, '')) + moduleWhere(e));
    e.preventDefault();
    e.stopImmediatePropagation();
  });
`;
/** The module part as one line (comment lines dropped, the rest joined), like HARNESS_SOURCE: it adds no line to the document. */
export const HARNESS_MODULES = MODULES_SOURCE.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
/** Where the module part goes in the harness: just before the harness's own error listener (which the part's stands in for). */
export const HARNESS_ANCHOR = "window.addEventListener('error', function (e) {";
/**
 * A harness (HARNESS_SOURCE, with its nonce and mode filled in) with the module part in it. W13: and a page's test part
 * after it. W14: and its stream part and Next part (in that order), when it has them.
 */
export const withModulePart = (harness: string, ...parts: (string | undefined)[]): string => harness.replace(HARNESS_ANCHOR, () => `${HARNESS_MODULES} ${parts.filter(Boolean).map(p => `${p} `).join('')}${HARNESS_ANCHOR}`);
if (HARNESS_SOURCE.split(HARNESS_ANCHOR).length !== 2) throw new Error('the harness has no single place for the module part');

/** React's files in the order the document registers them (as files the others require). */
const RUNTIME_ORDER = ['scheduler', 'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'];
const escapeAttr = (s: string) => s.replace(/[&"<>]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]!);
const jsString = (s: string) => JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
/**
 * W14: a Next app page's modules are run by the Next part's two graphs, which give each module the server's or the
 * browser's fetch and console (next-frame.ts).
 */
const NEXT_PARAMS = 'require, module, exports, process, fetch, console';
/** A module of the document's registry: its code as the body of a function (no eval), on lines of its own. */
const registered = (name: string, params: string, code: string) =>
  `<script data-li-harness data-module="${escapeAttr(name)}">__liModule(${jsString(name)}, function (${params}) {\n${code.replace(/<\/script/gi, '<\\/script')}\n});</script>`;

/**
 * The frame part of a module page (WebModuleFrame): the entry tag becomes an inline module script that boots it (like the
 * real one it runs once the document has been parsed, and it stays in the tree); at the end of the body (so the page's
 * own lines keep their numbers) React's files when the page has them, then each module, announced by its own script
 * and with its loops guarded; and the harness with its module part. A module without output runs as written.
 */
export function moduleFrame(modules: Record<string, string>, outputs: Record<string, TsModuleOutput>, runtime?: Record<string, string>, tests?: string, w14?: { stream?: string; next?: string }): WebModuleFrame {
  return (html, harness) => {
    const booted = html.replace(MODULE_TAG, tag => {
      const entry = moduleEntries(tag)[0];
      return entry ? `<script type="module" data-file="${escapeAttr(entry.name)}">__liBoot(${jsString(entry.name)});</script>` : tag;
    });
    const libraries = runtime ? RUNTIME_ORDER.filter(name => runtime[name] !== undefined).map(name => registered(name, 'require, module, exports, process', runtime[name])) : [];
    const own = Object.keys(modules).map(name => {
      const out = outputs[name] ?? { js: modules[name], lines: modules[name].split('\n').map((_, n) => n + 1) };
      return `<script data-li-harness>__liModuleAt(${jsString(name)}, ${JSON.stringify(out.lines)}, new Error());</script>${registered(name, w14?.next ? NEXT_PARAMS : 'require, module, exports', guardLoops(out.js))}`;
    });
    return [booted, [...libraries, ...own].join(''), withModulePart(harness, tests, w14?.stream, w14?.next)];
  };
}

/**
 * The compiled modules use React: they import react or react-dom, or have JSX (which requires react/jsx-runtime). W13: or
 * Testing Library's render, which needs react-dom.
 */
export const usesReact = (modules: Record<string, TsModuleOutput>) => Object.values(modules).some(m => /\brequire\((["'])(?:react(?:-dom)?(?:\/[\w-]+)?|@testing-library\/react)\1\)/.test(m.js));

const firstFew = (list: TsDiagnostic[]) => list.slice(0, 3).map(diagnosticLine).join('；') + (list.length > 3 ? `；還有 ${list.length - 3} 個` : '');
/**
 * The raw result of a types check on a module page, from what the compiler said (`probe`: the diagnostics of the check's
 * own module). An error check may name its module; a failed check carries its words (about the page's modules, or the
 * named file) in `detail`.
 */
export function moduleTypesResult(step: Extract<WebCheck, { check: 'types' }>, diagnostics: TsDiagnostic[], probe: TsDiagnostic[] | undefined): WebRawResult {
  const result = (ok: boolean, list: TsDiagnostic[], why: string): WebRawResult => ok ? { ok, actual: firstFew(list) } : { ok, actual: firstFew(list), detail: why };
  if (step.clean) return result(diagnostics.length === 0, diagnostics, `編譯器在頁面的模組裡找到型別錯誤：${firstFew(diagnostics)}`);
  if (step.error !== undefined) {
    const mine = step.file === undefined ? diagnostics : diagnostics.filter(d => d.file === step.file), where = step.file !== undefined ? `${step.file} ` : '頁面的模組';
    return result(mine.some(d => d.code === step.error && (step.line === undefined || d.line === step.line)), mine, mine.length ? `${where}目前的診斷：${firstFew(mine)}` : `${where}目前沒有任何型別錯誤。`);
  }
  const found = probe ?? [];
  if (step.accepts !== undefined) return result(found.length === 0, found, `編譯器不接受這個用法：${firstFew(found)}`);
  return result(step.code === undefined ? found.length > 0 : found.some(d => d.code === step.code), found, found.length ? `編譯器回報的是另一種錯誤：${firstFew(found)}` : '編譯器接受了這個用法：沒有回報任何型別錯誤。');
}

/**
 * W13: the support of a page with test files (`*.test.ts`, `*.test.tsx`), loaded the first time a page has them: the
 * frame's test part and the answer to a tests check (tests-frame.ts), with the lesson page's results panel.
 */
const lazyTests = (): Promise<WebTestSupport> => import('../../components/curriculum/webcode-tests').then(m => m.TEST_SUPPORT, () => { throw new Error(TS_UNAVAILABLE); });
/** W13: the step a module page with test files is run with last: its raw result carries the test report (tests-frame.ts). */
const REPORT_STEP = { check: 'tests', pass: true, label: '' } as WebStep;

const lazyNext = (): Promise<NextTools> => import('../../components/curriculum/webcode-next').then(m => m.NEXT_SUPPORT, () => { throw new Error(TS_UNAVAILABLE); });
/** W14: the stream part, for a module page whose server streams (stream-frame.ts), loaded the first time one does. */
const lazyStream = (): Promise<string> => import('./stream-frame').then(m => m.HARNESS_STREAM, () => { throw new Error(TS_UNAVAILABLE); });
/** W14: a Next app page: one of its modules is under app/ (the validation holds the rest: next-model.ts nextPageProblems). */
const isNextModules = (modules: Record<string, string>) => Object.keys(modules).some(name => name.startsWith('app/'));
/** W14: the last step of a Next app page's run: its raw result carries the model's report. */
const NEXT_REPORT_STEP = { check: 'next-report', label: '' } as unknown as WebStep;
const NEXT_CHECKS = ['route', 'client', 'model-error'];

/** What preparing a module page gives the module support itself (the Next tools and plan stay inside it). */
type Prepared = Awaited<ReturnType<WebModuleSupport['prepare']>> & { tools?: NextTools; plan?: NextPlan };

/**
 * The module pages' support, from a module compiler and React's files: `prepare` checks a page's modules and builds
 * its frame part (loading React only when the modules use it); `run` runs a module page through a WebRunner and
 * answers its types checks. Rejects (never answers) when the page cannot be built.
 * W13: a page with test files also gets the test part in its frame (`tests`, loaded the first time a page has test
 * files); `prepare` gives the test support (the lesson page shows its panel), and `run` answers the tests checks from
 * the report the frame's runner made, which it also returns (`tests`).
 */
export function moduleSupport(tools: { compile: TsModuleCompiler; runtime: WebRuntimeLoader; tests?: () => Promise<WebTestSupport>; next?: () => Promise<NextTools>; stream?: () => Promise<string> }): WebModuleSupport & { prepared(modules: Record<string, string>, probes: string[], setup?: WebSetup): Promise<Prepared> } {
  const prepared = async (modules: Record<string, string>, probes: string[], setup?: WebSetup): Promise<Prepared> => {
    const outcome = await tools.compile(modules, probes);
    const tests = Object.keys(modules).some(name => /\.test\.tsx?$/.test(name)) ? await (tools.tests ?? lazyTests)() : undefined;
    // W14: a Next app page always has React (the model renders with it); its plan and Next part come with the Next support.
    const nextApp = isNextModules(modules), next = nextApp ? await (tools.next ?? lazyNext)() : undefined;
    // W14b: a route that answers each call differently (responses) is the stream part's too.
    const stream = setup?.api?.some(r => r.stream !== undefined || r.responses !== undefined) ? await (tools.stream ?? lazyStream)() : undefined;
    const runtime = nextApp || usesReact(outcome.modules) ? await tools.runtime() : undefined;
    const plan = next ? next.plan(modules, outcome.modules, setup?.url ?? '/') : undefined;
    const w14 = stream || plan ? { ...(stream ? { stream } : {}), ...(plan && next ? { next: next.part(plan) } : {}) } : undefined;
    const build: WebBuild = { modules: outcome.modules, ...(runtime ? { runtime } : {}), frame: moduleFrame(modules, outcome.modules, runtime, tests?.part, w14) };
    return { diagnostics: outcome.diagnostics, probes: outcome.probes, build, ...(tests ? { tests } : {}), ...(next && plan ? { next: { Panel: next.Panel }, tools: next, plan } : {}) };
  };
  const prepare: WebModuleSupport['prepare'] = async (modules, probes, setup) => {
    const { tools: _tools, plan: _plan, ...shown } = await prepared(modules, probes, setup);
    void _tools; void _plan;
    return shown;
  };
  return {
    prepare,
    prepared,
    run: async (page, run) => {
      const asked = page.steps.map((s, i) => isWebCheck(s) && s.check === 'types' ? i : -1).filter(i => i >= 0);
      const step = (i: number) => page.steps[i] as Extract<WebCheck, { check: 'types' }>;
      const withCode = asked.filter(i => step(i).accepts !== undefined || step(i).rejects !== undefined);
      const built = await prepared(page.files.modules ?? {}, withCode.map(i => (step(i).accepts ?? step(i).rejects)!), page.setup);
      const tests = built.tests, steps = tests ? [...page.steps, REPORT_STEP] : built.plan ? [...page.steps, NEXT_REPORT_STEP] : page.steps;
      const r = await run({ ...page, steps, build: built.build });
      const results = r.results.slice(0, page.steps.length);
      for (const i of asked) results[i] = moduleTypesResult(step(i), built.diagnostics, built.probes[withCode.indexOf(i)]);
      // W14: each Next check is answered from the report as the frame had it at that step; the run carries the last one.
      if (built.tools && built.plan) {
        const { tools: next, plan } = built;
        page.steps.forEach((s, i) => { if (isWebCheck(s) && NEXT_CHECKS.includes(s.check)) results[i] = next.result(s, (r.results[i] as { next?: NextReport } | undefined)?.next ?? null, plan); });
        const report = (r.results[page.steps.length] as { next?: NextReport } | undefined)?.next ?? null;
        return { ...r, results, diagnostics: built.diagnostics, next: report };
      }
      if (!tests) return { ...r, results, diagnostics: built.diagnostics };
      // W13: no report (a frame that did not run the tests) fails every tests check.
      const report = (r.results[page.steps.length] as { report?: WebTestReport | null } | undefined)?.report ?? null;
      page.steps.forEach((s, i) => { if (isWebCheck(s) && s.check === 'tests') results[i] = tests.result(s, report); });
      return { ...r, results, diagnostics: built.diagnostics, tests: report };
    },
  };
}

/**
 * The lesson pages' module support: the module checker in the compiler's worker (typescript-client.ts) and React's
 * files (react-runtime.ts), each a chunk of its own loaded the first time it is needed. A chunk that cannot be loaded
 * (no connection the first time) is TS_UNAVAILABLE: the page is not built and no check is answered.
 */
export const lazyModules: WebModuleSupport = moduleSupport({
  compile: (modules, probes) => import('./typescript-client').then(m => m.compileModulesInWorker(modules, probes), () => { throw new Error(TS_UNAVAILABLE); }),
  runtime: () => import('./react-runtime').then(m => m.reactRuntime(), () => { throw new Error(TS_UNAVAILABLE); }),
});
