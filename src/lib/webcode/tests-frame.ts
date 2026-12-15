import { LATE_MESSAGE, type WebCheck, type WebRawResult, type WebTestReport } from './lesson';

/*
 * W13 (FE-3): a test runner in the frame, for a page whose modules include test files (`*.test.ts`, `*.test.tsx`). This
 * module is loaded with the lesson page's test results panel (components/curriculum/webcode-tests.tsx), the first time
 * a page has test files: a page without them, a page with modules but no tests, and every other page never load it.
 *
 * What a learner writes is what a real project writes (`import { describe, it, expect, vi } from 'vitest'`, `render`,
 * `screen` and `waitFor` from '@testing-library/react', `userEvent` from '@testing-library/user-event'), but what runs is
 * this site's own small implementation of a teaching subset (docs/curriculum/FE0_FRONTEND_CAPABILITY.md §9): nothing of
 * Vitest or Testing Library is used or copied. Its declarations (typescript-tests-libs.ts) list exactly what is here.
 */

/*
 * The harness's test part, inserted after the module part (same rules as harness.ts SOURCE: plain ES2017 kept as text,
 * no backtick, dollar-brace or closing script tag; whole-line comments; every statement ends with a semicolon). It runs in
 * an IIFE of its own inside the harness, so its names are its own; it reaches the harness and the module part through
 * their functions, some of which it wraps (counted, load, record, one, check, post, start).
 *
 *   - Running: after the page has loaded (and before it reports ready), every test file is loaded and its tests run, file
 *     by file in the lesson's order, tests in declaration order. Meanwhile the page's own content is set aside, so a test
 *     sees an empty body as in a fresh test environment; each file gets fresh instances of the page's modules (React's
 *     are shared); after each test, rendered components are unmounted and removed; after each file, spies are restored
 *     and anything left in the body is removed. Then the page is put back.
 *   - Time: the tests run on the page's virtual clock (a live preview gets one for the duration of the tests). Whenever
 *     a test waits and nothing else is going on (no user action in progress, React idle), the clock moves to the next
 *     timer or the next waitFor retry, so a timer, a server delay or findBy needs no real time. A test fails when it
 *     needs more than 5000 ms of virtual time, or is found waiting 50 times in a row, 10 ms apart, with nothing left on
 *     the clock (a promise that never settles). A test may run for 2000 ms of real time, and all of them for 4000 ms: one
 *     stopped by that, or not started by then, is reported as failed and `late`, and a check that hangs on it is
 *     unfinished, neither passed nor wrong (the check's frame itself stops at 6 seconds).
 *   - React: render, rerender, unmount and cleanup do React's work at once, as Testing Library's act does: the
 *     scheduler's tasks and React's microtasks scheduled meanwhile are run before render returns (effects included, and
 *     the updates they cause). An error React reports while rendering is thrown by render.
 *   - A test fails on an error it throws or rejects with, on an uncaught error or unhandled rejection while it runs, or
 *     on a timeout; its message is the error's, with the test file and line it came from. A file that cannot be loaded
 *     (a syntax error, a missing module, an error in a describe callback) fails as a whole with that error; so does a
 *     file without tests.
 *   - The report (files, tests: pass, fail or skip, and the messages) goes to the parent with every message the harness
 *     posts (`tests`), and a tests check step's raw result carries it (the module support answers the check from it).
 */
const TESTS_SOURCE = String.raw`
(function () {
  var TEST_FILE = /\.test\.tsx?$/, VIRTUAL_MS = 5000, REAL_MS = 2000, IDLE_LOOKS = 50, RUN_MS = 4000, WAIT_TIMEOUT = 1000, WAIT_INTERVAL = 50, VIRTUAL_ID = 1000000000;
  var testReport = null, runStarted = 0, collecting = null, current = null, testing = null, waiters = [], busy = 0, spies = [], mounted = [];

  // ---- act: React's work done at once ----------------------------------------------------------------------------------
  // React schedules rendering and effects as tasks of its scheduler and processes its root schedule in microtasks. While
  // acting, both are queued here and run before act returns. A microtask queued outside act is kept in a list too (and
  // still runs as a microtask), so act can run one that is pending (React's) first.
  var acting = false, draining = false, actQueue = [], actErrors = [], micro = [], handBack = null, realMicrotask = window.queueMicrotask.bind(window);
  function runEntry(entry) {
    var at = micro.indexOf(entry);
    if (at >= 0) micro.splice(at, 1);
    if (entry.done) return;
    entry.done = true;
    entry.fn();
  }
  window.queueMicrotask = function (fn) {
    if (typeof fn !== 'function') return realMicrotask(fn);
    var entry = { fn: fn, done: false };
    micro.push(entry);
    if (acting) actQueue.push(entry);
    realMicrotask(function () { runEntry(entry); });
  };
  var plainCounted = counted;
  counted = function (scheduler) {
    plainCounted(scheduler);
    var schedule = scheduler.unstable_scheduleCallback, cancel = scheduler.unstable_cancelCallback, shouldYield = scheduler.unstable_shouldYield;
    scheduler.unstable_scheduleCallback = function (priority, callback, options) {
      if (!acting) return schedule(priority, callback, options);
      var task = { callback: callback, priority: priority, cancelled: false, actTask: true };
      actQueue.push(task);
      return task;
    };
    scheduler.unstable_cancelCallback = function (task) { if (task && task.actTask) { task.cancelled = true; return; } return cancel(task); };
    scheduler.unstable_shouldYield = function () { return draining ? false : shouldYield(); };
    handBack = function (task) { schedule(task.priority, function (late) { return task.cancelled ? null : task.callback(late); }); };
  };
  function actSync(fn) {
    if (acting) return fn();
    acting = true;
    actErrors = [];
    var failed = null, result, i;
    for (i = 0; i < micro.length; i++) actQueue.push(micro[i]);
    try { result = fn(); } catch (x) { failed = { error: x }; }
    draining = true;
    for (var n = 0; actQueue.length && n < 10000; n++) {
      var item = actQueue.shift();
      try {
        if (!item.actTask) runEntry(item);
        else if (!item.cancelled) {
          item.cancelled = true;
          var next = item.callback(false);
          while (typeof next === 'function' && n++ < 10000) next = next(false);
        }
      } catch (x) { actErrors.push(x); }
    }
    draining = false;
    acting = false;
    var rest = actQueue;
    actQueue = [];
    rest.forEach(function (task) { if (task.actTask && !task.cancelled && handBack) handBack(task); });
    if (failed) throw failed.error;
    if (actErrors.length) throw actErrors[0];
    return result;
  }
  // An error React reports while acting (a component that throws: React hands it to reportError, which it took when it
  // loaded) is thrown by act instead of reaching the console.
  var realReport = typeof window.reportError === 'function' ? window.reportError.bind(window) : null;
  if (realReport) window.reportError = function (error) { if (acting) actErrors.push(error); else realReport(error); };

  // ---- loading modules -------------------------------------------------------------------------------------------------
  // A module whose script did not parse has no factory: requiring it is its SyntaxError (as the console reported it).
  var plainLoad = load;
  load = function (name) {
    if (typeof factories[name] === 'function') return plainLoad(name);
    for (var i = lines.length - 1; i >= 0; i--) if (lines[i].kind === 'error' && lines[i].text.indexOf('（' + name) >= 0) throw new SyntaxError(lines[i].text.replace(/^Uncaught (SyntaxError: )?/, ''));
    throw new SyntaxError(name + ' could not be loaded');
  };
  // Where an error came from: the first frame of its stack in a module of the page, as the module part reports errors.
  function placeIn(x) {
    var stack = x && typeof x.stack === 'string' ? x.stack.split('\n') : [];
    for (var i = 0; i < stack.length; i++) {
      var m = /(?:^\s*at |@).*:(\d+):\d+\)?\s*$/.exec(stack[i]), place = m ? placeOf(Number(m[1])) : '';
      if (place) return place;
    }
    return '';
  }
  function failureOf(x) {
    var text = show(x), place = placeIn(x) || (x && x.__liSite ? placeIn(x.__liSite) : ''), nl = text.indexOf('\n');
    return nl < 0 ? text + place : text.slice(0, nl) + place + text.slice(nl);
  }

  // ---- values in messages ----------------------------------------------------------------------------------------------
  function quoteText(s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"; }
  // An element as its HTML when that is short, else its tag with its attributes and an ellipsis for what is inside.
  function element(el) {
    var html = el.outerHTML || '', tag = el.tagName.toLowerCase(), open = /^<[^>]*>/.exec(html);
    if (html && html.length <= 100) return html;
    var start = open ? open[0] : '<' + tag + '>';
    return (start.length > 100 ? start.slice(0, 99) + '…>' : start) + '…</' + tag + '>';
  }
  function fmt(v, depth) {
    depth = depth || 0;
    if (typeof v === 'string') return quoteText(v.length > 80 ? v.slice(0, 80) + '…' : v);
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
    if (typeof v === 'bigint') return String(v) + 'n';
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'symbol') return String(v);
    if (typeof v === 'function') return '[Function ' + (v.__liMockName || v.name || 'anonymous') + ']';
    if (v instanceof Error) return '[' + v.name + ': ' + v.message + ']';
    if (v.nodeType === 1) return element(v);
    if (v.nodeType === 3) return '#text ' + quoteText(v.nodeValue);
    if (v.nodeType === 9) return '#document';
    if (v instanceof Date) return isNaN(v.getTime()) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (typeof v.then === 'function') return 'Promise{…}';
    if (depth > 2) return Array.isArray(v) ? '[Array]' : '[Object]';
    var list = function (items, more) { return items.length ? '{ ' + items.join(', ') + (more > 0 ? ', …(' + more + ')' : '') + ' }' : '{}'; };
    if (v instanceof Map) return 'Map' + list(Array.from(v.entries()).slice(0, 8).map(function (e) { return fmt(e[0], depth + 1) + ' => ' + fmt(e[1], depth + 1); }), v.size - 8);
    if (v instanceof Set) return 'Set' + list(Array.from(v.values()).slice(0, 8).map(function (x) { return fmt(x, depth + 1); }), v.size - 8);
    if (Array.isArray(v)) return v.length ? '[ ' + v.slice(0, 10).map(function (x) { return fmt(x, depth + 1); }).join(', ') + (v.length > 10 ? ', …(' + (v.length - 10) + ')' : '') + ' ]' : '[]';
    var keys = Object.keys(v), proto = Object.getPrototypeOf(v), kind = proto && proto !== Object.prototype && proto.constructor && proto.constructor.name ? proto.constructor.name + ' ' : '';
    return kind + list(keys.slice(0, 10).map(function (k) { return (/^[A-Za-z_$][\w$]*$/.test(k) ? k : quoteText(k)) + ': ' + fmt(v[k], depth + 1); }), keys.length - 10);
  }
  // The DOM under an element, indented, for a query that found nothing (at most 30 lines).
  function dom(root) {
    var out = [];
    (function walk(node, depth) {
      if (out.length > 30) return;
      var pad = '  '.repeat(depth);
      if (node.nodeType === 3) { var t = norm(node.nodeValue); if (t) out.push(pad + (t.length > 60 ? t.slice(0, 60) + '…' : t)); return; }
      if (node.nodeType !== 1) return;
      var tag = node.tagName.toLowerCase(), attrs = '';
      if (tag === 'script' || tag === 'style') return;
      for (var i = 0; i < node.attributes.length; i++) attrs += ' ' + node.attributes[i].name + '="' + node.attributes[i].value.slice(0, 40) + '"';
      if (!node.firstChild) { out.push(pad + '<' + tag + attrs + ' />'); return; }
      out.push(pad + '<' + tag + attrs + '>');
      for (var c = node.firstChild; c; c = c.nextSibling) walk(c, depth + 1);
      out.push(pad + '</' + tag + '>');
    })(root, 0);
    return out.length > 30 ? out.slice(0, 30).join('\n') + '\n…' : out.join('\n');
  }

  // ---- deep equality (toEqual, toStrictEqual, toHaveBeenCalledWith) ---------------------------------------------------
  function equals(a, b, strict, seen) {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Object.prototype.toString.call(a) !== Object.prototype.toString.call(b)) return false;
    if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (a instanceof Date) return Object.is(a.getTime(), b.getTime());
    if (a instanceof RegExp) return String(a) === String(b);
    if (a instanceof Error && (a.name !== b.name || a.message !== b.message)) return false;
    if (a.nodeType && b.nodeType) return a.isEqualNode(b);
    seen = seen || [];
    for (var s = 0; s < seen.length; s++) if (seen[s][0] === a && seen[s][1] === b) return true;
    seen.push([a, b]);
    if (a instanceof Map) return a.size === b.size && Array.from(a.entries()).every(function (e) { return b.has(e[0]) && equals(e[1], b.get(e[0]), strict, seen); });
    if (a instanceof Set) return a.size === b.size && Array.from(a.values()).every(function (x) { return b.has(x) || Array.from(b.values()).some(function (y) { return equals(x, y, strict, seen); }); });
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if ((strict && (i in a) !== (i in b)) || !equals(a[i], b[i], strict, seen)) return false;
      return true;
    }
    var keep = function (o) { return Object.keys(o).filter(function (k) { return strict || o[k] !== undefined; }); }, ka = keep(a), kb = keep(b);
    return ka.length === kb.length && ka.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && equals(a[k], b[k], strict, seen); });
  }

  // ---- expect ----------------------------------------------------------------------------------------------------------
  function assertion(text) { var e = new Error(text); e.name = 'AssertionError'; return e; }
  function needElement(v, matcher) {
    if (!v || v.nodeType !== 1) throw assertion('expect(received).' + matcher + '()\n\nreceived value must be an HTMLElement or an SVGElement.\nReceived has value: ' + fmt(v));
  }
  function needMock(v) { if (typeof v !== 'function' || !v.__liMock) throw new TypeError(fmt(v) + ' is not a spy or a call to a spy (make one with vi.fn() or vi.spyOn())'); return '"' + v.__liMockName + '"'; }
  function needNumber(v, matcher) { if (typeof v !== 'number' && typeof v !== 'bigint') throw new TypeError(matcher + '() needs a number, but got ' + fmt(v)); }
  function visible(el) {
    if (!el.isConnected) return false;
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var cs = getComputedStyle(n);
      if (n.hidden || cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || cs.opacity === '0') return false;
      var up = n.parentElement;
      if (up && up.tagName === 'DETAILS' && !up.open && n.tagName !== 'SUMMARY') return false;
    }
    return true;
  }
  function valueOf(el) {
    var type = (el.getAttribute('type') || '').toLowerCase();
    if (el.tagName === 'INPUT' && (type === 'checkbox' || type === 'radio')) throw new TypeError('toHaveValue() does not work on checkboxes and radio buttons: use toBeChecked()');
    if (el.tagName === 'SELECT' && el.multiple) return Array.prototype.filter.call(el.options, function (o) { return o.selected; }).map(function (o) { return o.value; });
    if (el.tagName === 'INPUT' && type === 'number') return el.value === '' ? null : Number(el.value);
    if (el.tagName !== 'INPUT' && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA') throw new TypeError('toHaveValue() works on input, select and textarea elements, not ' + fmt(el));
    return el.value;
  }
  // Each matcher: [whether it holds, the message when it should hold, the message when it should not].
  var MATCHERS = {
    toBe: function (a, args) {
      var x = args[0], deep = !Object.is(a, x) && equals(a, x, true) ? '\n\nIf it should pass with deep equality, replace "toBe" with "toEqual"' : '';
      return [Object.is(a, x), 'expected ' + fmt(a) + ' to be ' + fmt(x) + ' // Object.is equality' + deep, 'expected ' + fmt(a) + ' not to be ' + fmt(x) + ' // Object.is equality'];
    },
    toEqual: function (a, args) { return [equals(a, args[0], false), 'expected ' + fmt(a) + ' to deeply equal ' + fmt(args[0]), 'expected ' + fmt(a) + ' to not deeply equal ' + fmt(args[0])]; },
    toStrictEqual: function (a, args) { return [equals(a, args[0], true), 'expected ' + fmt(a) + ' to strictly equal ' + fmt(args[0]), 'expected ' + fmt(a) + ' to not strictly equal ' + fmt(args[0])]; },
    toBeTruthy: function (a) { return [!!a, 'expected ' + fmt(a) + ' to be truthy', 'expected ' + fmt(a) + ' to not be truthy']; },
    toBeFalsy: function (a) { return [!a, 'expected ' + fmt(a) + ' to be falsy', 'expected ' + fmt(a) + ' to not be falsy']; },
    toBeNull: function (a) { return [a === null, 'expected ' + fmt(a) + ' to be null', 'expected null not to be null']; },
    toBeUndefined: function (a) { return [a === undefined, 'expected ' + fmt(a) + ' to be undefined', 'expected undefined not to be undefined']; },
    toBeDefined: function (a) { return [a !== undefined, 'expected undefined to be defined', 'expected ' + fmt(a) + ' to be undefined']; },
    toContain: function (a, args) {
      var x = args[0], holds;
      if (typeof a === 'string') holds = typeof x === 'string' && a.indexOf(x) >= 0;
      else if (a && typeof a[Symbol.iterator] === 'function') holds = Array.from(a).indexOf(x) >= 0;
      else throw new TypeError('toContain() needs an array or a string, but got ' + fmt(a));
      return [holds, 'expected ' + fmt(a) + ' to include ' + fmt(x), 'expected ' + fmt(a) + ' to not include ' + fmt(x)];
    },
    toHaveLength: function (a, args) {
      if (a === null || a === undefined || typeof a.length !== 'number') throw new TypeError('toHaveLength() needs a value with a length, but got ' + fmt(a));
      return [a.length === args[0], 'expected ' + fmt(a) + ' to have a length of ' + fmt(args[0]) + ' but got ' + a.length, 'expected ' + fmt(a) + ' to not have a length of ' + fmt(args[0])];
    },
    toBeGreaterThan: function (a, args) { needNumber(a, 'toBeGreaterThan'); needNumber(args[0], 'toBeGreaterThan'); return [a > args[0], 'expected ' + fmt(a) + ' to be greater than ' + fmt(args[0]), 'expected ' + fmt(a) + ' to be not greater than ' + fmt(args[0])]; },
    toBeLessThan: function (a, args) { needNumber(a, 'toBeLessThan'); needNumber(args[0], 'toBeLessThan'); return [a < args[0], 'expected ' + fmt(a) + ' to be less than ' + fmt(args[0]), 'expected ' + fmt(a) + ' to be not less than ' + fmt(args[0])]; },
    toMatch: function (a, args) {
      var x = args[0];
      if (typeof a !== 'string') throw new TypeError('toMatch() needs a string, but got ' + fmt(a));
      var holds = x instanceof RegExp ? (x.lastIndex = 0, x.test(a)) : a.indexOf(String(x)) >= 0, what = x instanceof RegExp ? String(x) : fmt(x);
      return [holds, 'expected ' + fmt(a) + ' to match ' + what, 'expected ' + fmt(a) + ' not to match ' + what];
    },
    toThrow: function (a, args, rejected) {
      var x = args[0], threw = false, error, hint = '';
      if (rejected) { threw = true; error = a; }
      else {
        if (typeof a !== 'function') throw new TypeError('toThrow() needs a function to call, but got ' + fmt(a) + ' (write expect(() => …).toThrow())');
        try { var r = a(); if (r && typeof r.then === 'function') { r.then(null, function () {}); hint = ' (the function returned a promise: use await expect(promise).rejects.toThrow())'; } } catch (e) { threw = true; error = e; }
      }
      var subject = rejected ? 'promise' : fmt(a), message = error && typeof error.message === 'string' ? error.message : String(error);
      if (x === undefined) return [threw, 'expected ' + subject + ' to throw an error' + hint, 'expected ' + subject + ' to not throw an error but ' + fmt(error) + ' was thrown'];
      var re = x instanceof RegExp, holds = threw && (re ? (x.lastIndex = 0, x.test(message)) : message.indexOf(String(x)) >= 0), what = re ? 'matching ' + String(x) : 'including ' + fmt(String(x));
      return [holds, threw ? 'expected ' + subject + ' to throw error ' + what + ' but got ' + fmt(message) : 'expected ' + subject + ' to throw an error' + hint, 'expected ' + subject + ' to throw error not ' + what];
    },
    toHaveBeenCalled: function (a) { var name = needMock(a), n = a.mock.calls.length; return [n > 0, 'expected ' + name + ' to be called at least once', 'expected ' + name + ' to not be called at all, but actually been called ' + n + ' times']; },
    toHaveBeenCalledTimes: function (a, args) { var name = needMock(a), n = a.mock.calls.length; return [n === args[0], 'expected ' + name + ' to be called ' + fmt(args[0]) + ' times, but got ' + n + ' times', 'expected ' + name + ' to not be called ' + fmt(args[0]) + ' times']; },
    toHaveBeenCalledWith: function (a, args) {
      var name = needMock(a), calls = a.mock.calls, holds = calls.some(function (c) { return equals(c, args, false); });
      var got = calls.length ? '\n\nReceived calls:\n' + calls.slice(0, 5).map(function (c, i) { return '  ' + (i + 1) + ': ' + fmt(c); }).join('\n') + (calls.length > 5 ? '\n  …' : '') : '\n\nNumber of calls: 0';
      return [holds, 'expected ' + name + ' to be called with arguments: ' + fmt(args) + got, 'expected ' + name + ' to not be called with arguments: ' + fmt(args)];
    },
    toBeInTheDocument: function (a) {
      if (a !== null && a !== undefined) needElement(a, 'toBeInTheDocument');
      var there = !!a && a.ownerDocument === document && document.contains(a);
      return [there, a ? 'expected ' + fmt(a) + ' to be in the document' : 'expected an element to be in the document, but got ' + fmt(a), 'expected ' + fmt(a) + ' not to be in the document'];
    },
    toHaveTextContent: function (a, args) {
      needElement(a, 'toHaveTextContent');
      var x = args[0], text = norm(a.textContent || ''), re = x instanceof RegExp, holds = re ? (x.lastIndex = 0, x.test(text)) : text.indexOf(String(x)) >= 0, what = re ? String(x) : fmt(String(x));
      return [holds, 'expected ' + fmt(a) + ' to have text content ' + what + '\nReceived: ' + fmt(text), 'expected ' + fmt(a) + ' not to have text content ' + what + '\nReceived: ' + fmt(text)];
    },
    toBeDisabled: function (a) { needElement(a, 'toBeDisabled'); return [a.matches(':disabled'), 'expected ' + fmt(a) + ' to be disabled', 'expected ' + fmt(a) + ' not to be disabled']; },
    toBeEnabled: function (a) { needElement(a, 'toBeEnabled'); return [!a.matches(':disabled'), 'expected ' + fmt(a) + ' to be enabled', 'expected ' + fmt(a) + ' not to be enabled']; },
    toHaveAttribute: function (a, args) {
      needElement(a, 'toHaveAttribute');
      var name = String(args[0]), has = a.hasAttribute(name), value = a.getAttribute(name), want = args.length > 1 && args[1] !== undefined;
      var holds = has && (!want || value === String(args[1])), what = name + (want ? '=' + JSON.stringify(String(args[1])) : '');
      return [holds, 'expected ' + fmt(a) + ' to have attribute ' + what + (has ? '\nReceived: ' + name + '=' + JSON.stringify(value) : '\nReceived: no ' + name + ' attribute'), 'expected ' + fmt(a) + ' not to have attribute ' + what];
    },
    toHaveValue: function (a, args) {
      needElement(a, 'toHaveValue');
      var got = valueOf(a), any = args.length === 0 || args[0] === undefined;
      var holds = any ? got !== null && got !== '' && !(Array.isArray(got) && !got.length) : equals(got, args[0], false);
      return [holds, 'expected ' + fmt(a) + ' to have ' + (any ? 'a value' : 'value ' + fmt(args[0])) + '\nReceived: ' + fmt(got), 'expected ' + fmt(a) + ' not to have ' + (any ? 'a value' : 'value ' + fmt(args[0])) + '\nReceived: ' + fmt(got)];
    },
    toBeChecked: function (a) {
      needElement(a, 'toBeChecked');
      var type = (a.getAttribute('type') || '').toLowerCase(), role = a.getAttribute('role'), checked;
      if (a.tagName === 'INPUT' && (type === 'checkbox' || type === 'radio')) checked = a.checked;
      else if (role === 'checkbox' || role === 'radio' || role === 'switch') checked = a.getAttribute('aria-checked') === 'true';
      else throw new TypeError('toBeChecked() works on inputs with type="checkbox" or type="radio" and on elements with role checkbox, radio or switch, not ' + fmt(a));
      return [checked, 'expected ' + fmt(a) + ' to be checked', 'expected ' + fmt(a) + ' not to be checked'];
    },
    toHaveFocus: function (a) {
      needElement(a, 'toHaveFocus');
      return [document.activeElement === a, 'expected ' + fmt(a) + ' to have focus\nReceived focus on: ' + fmt(document.activeElement), 'expected ' + fmt(a) + ' not to have focus'];
    },
    toBeVisible: function (a) { needElement(a, 'toBeVisible'); return [visible(a), 'expected ' + fmt(a) + ' to be visible', 'expected ' + fmt(a) + ' not to be visible']; }
  };
  function verdict(name, received, args, not, rejected) {
    var r = MATCHERS[name](received, args, rejected);
    if (r[0] === not) throw assertion(not ? r[2] : r[1]);
  }
  function expect(actual) {
    function matchers(not, mode) {
      var api = {};
      Object.keys(MATCHERS).forEach(function (name) {
        api[name] = function () {
          var args = Array.prototype.slice.call(arguments);
          if (!mode) return verdict(name, actual, args, not, false);
          if (!actual || typeof actual.then !== 'function') throw new TypeError('expect(…).' + mode + ' needs a promise, but got ' + fmt(actual));
          return Promise.resolve(actual).then(function (value) {
            if (mode === 'rejects') throw assertion('promise resolved ' + fmt(value) + ' instead of rejecting');
            verdict(name, value, args, not, false);
          }, function (reason) {
            if (mode === 'resolves') throw assertion('promise rejected ' + fmt(reason) + ' instead of resolving');
            verdict(name, reason, args, not, true);
          });
        };
      });
      return api;
    }
    var api = matchers(false, '');
    api.not = matchers(true, '');
    api.resolves = matchers(false, 'resolves');
    api.resolves.not = matchers(true, 'resolves');
    api.rejects = matchers(false, 'rejects');
    api.rejects.not = matchers(true, 'rejects');
    return api;
  }

  // ---- vi: test doubles ------------------------------------------------------------------------------------------------
  function mockFn(implementation, name, restore) {
    var calls = [], mode = '', value, current = implementation;
    var mock = function () {
      var args = Array.prototype.slice.call(arguments);
      calls.push(args);
      if (mode === 'value') return value;
      if (mode === 'resolved') return Promise.resolve(value);
      return typeof current === 'function' ? current.apply(this, args) : undefined;
    };
    Object.defineProperty(mock, '__liMock', { value: true });
    Object.defineProperty(mock, '__liMockName', { value: name });
    mock.mock = { calls: calls };
    mock.mockReturnValue = function (v) { mode = 'value'; value = v; return mock; };
    mock.mockResolvedValue = function (v) { mode = 'resolved'; value = v; return mock; };
    mock.mockImplementation = function (fn) { mode = ''; current = fn; return mock; };
    mock.mockRestore = function () { calls.length = 0; mode = ''; current = implementation; if (restore) restore(); };
    return mock;
  }
  var vi = {
    fn: function (implementation) {
      if (implementation !== undefined && typeof implementation !== 'function') throw new TypeError('vi.fn() takes a function, but got ' + fmt(implementation));
      return mockFn(implementation, 'spy', null);
    },
    spyOn: function (object, method) {
      if (!object || (typeof object !== 'object' && typeof object !== 'function')) throw new TypeError('vi.spyOn() needs an object, but got ' + fmt(object));
      var original = object[method], ownProperty = Object.prototype.hasOwnProperty.call(object, method), restored = false, entry;
      if (typeof original !== 'function') throw new TypeError('vi.spyOn(): ' + String(method) + ' is not a method (it is ' + fmt(original) + ')');
      function restore() {
        if (restored) return;
        restored = true;
        if (ownProperty) object[method] = original; else delete object[method];
        var at = spies.indexOf(entry);
        if (at >= 0) spies.splice(at, 1);
      }
      entry = { restore: restore };
      var mock = mockFn(original, String(method), restore);
      object[method] = mock;
      spies.push(entry);
      return mock;
    }
  };

  // ---- describe, it and the hooks --------------------------------------------------------------------------------------
  function suiteOf(name, mode) { return { name: name, mode: mode, items: [], before: [], after: [] }; }
  function needCollecting(what) {
    if (!collecting) throw new Error(testing ? what + ' cannot be called inside a test' : what + ' can only be called while a test file loads');
  }
  function addTest(mode) {
    return function (name, fn) {
      needCollecting('it()');
      if (typeof name !== 'string' || typeof fn !== 'function') throw new TypeError('it() needs a name and a function');
      current.items.push({ name: name, fn: fn, mode: mode });
    };
  }
  function addSuite(mode) {
    return function (name, fn) {
      needCollecting('describe()');
      if (typeof name !== 'string' || typeof fn !== 'function') throw new TypeError('describe() needs a name and a function');
      var suite = suiteOf(name, mode), outer = current;
      current.items.push(suite);
      current = suite;
      try {
        var r = fn();
        if (r && typeof r.then === 'function') throw new Error('describe() runs its callback at once while the file loads: it cannot be async (await inside the tests instead)');
      } finally { current = outer; }
    };
  }
  function hook(which, what) {
    return function (fn) {
      needCollecting(what);
      if (typeof fn !== 'function') throw new TypeError(what + ' needs a function');
      current[which].push(fn);
    };
  }
  var it = addTest(''), test = addTest(''), describe = addSuite('');
  it.skip = test.skip = addTest('skip');
  it.only = test.only = addTest('only');
  describe.skip = addSuite('skip');
  describe.only = addSuite('only');
  function flatten(top) {
    var out = [];
    (function walk(suite, path, suites, skip, only) {
      suite.items.forEach(function (item) {
        if (item.items) walk(item, path.concat(item.name), suites.concat(item), skip || item.mode === 'skip', only || item.mode === 'only');
        else out.push({ name: path.concat(item.name).join(' > '), fn: item.fn, suites: suites, skip: skip || item.mode === 'skip', only: only || item.mode === 'only' });
      });
    })(top, [], [top], false, false);
    if (out.some(function (t) { return t.only; })) out.forEach(function (t) { if (!t.only) t.skip = true; });
    return out;
  }

  // ---- time: the virtual clock moves while a test waits ---------------------------------------------------------------
  function wake(at) { return new Promise(function (resolve) { waiters.push({ at: at, wake: resolve }); }); }
  function nextWake() {
    var next = Infinity, i;
    for (i = 0; i < timers.length; i++) if (timers[i].at < next) next = timers[i].at;
    for (i = 0; i < waiters.length; i++) if (waiters[i].at < next) next = waiters[i].at;
    return next;
  }
  function wakeDue() {
    var due = waiters.filter(function (w) { return w.at <= clock; });
    waiters = waiters.filter(function (w) { return w.at > clock; });
    due.forEach(function (w) { w.wake(); });
  }
  // One function of a test (a hook, or the test itself) run to its end: { error } or { timeout } or {}. late: it used up
  // its real time, which says as much about the device as about the test. That a test waits for something that never
  // happens is counted in looks (10 ms apart) at which nothing has moved, not in time: a page whose thread was busy in
  // between may still answer. A message sent to a port since the last look is a move: code that cuts its work into small
  // tasks sends them, and they are not on the clock.
  var sent = 0, realSend = MessagePort.prototype.postMessage;
  MessagePort.prototype.postMessage = function () { sent += 1; return realSend.apply(this, arguments); };
  function drive(fn) {
    return new Promise(function (resolve) {
      var over = false, failed = false, error, idle = 0, seen = sent;
      try { Promise.resolve(fn()).then(function () { over = true; }, function (x) { over = true; failed = true; error = x; }); }
      catch (x) { resolve({ error: x }); return; }
      (function step() {
        tick().then(function () {
          if (over) { resolve(failed ? { error: error } : {}); return; }
          if (Date.now() - testing.began > REAL_MS) { resolve({ timeout: 'Error: Test timed out: still running after ' + REAL_MS + ' ms of real time', late: true }); return; }
          if (busy > 0) { idle = 0; step(); return; }
          var next = nextWake();
          if (next === Infinity) {
            idle = seen === sent ? idle + 1 : 0;
            seen = sent;
            if (idle > IDLE_LOOKS) { resolve({ timeout: 'Error: Test timed out: it waits for something that never happens (nothing is left on the clock: no timer, no waitFor)' }); return; }
            rest(Date.now() + 10).then(step);
            return;
          }
          idle = 0;
          if (next - testing.clock > VIRTUAL_MS) { resolve({ timeout: 'Error: Test timed out in ' + VIRTUAL_MS + 'ms (on the virtual clock)' }); return; }
          advance(Math.max(0, next - clock)).then(wakeDue).then(step);
        });
      })();
    });
  }
  function waitFor(callback, options) {
    if (typeof callback !== 'function') return Promise.reject(new TypeError('waitFor() needs a callback function'));
    if (!testing) return Promise.reject(new Error('waitFor() and findBy* work inside a test'));
    var timeout = options && typeof options.timeout === 'number' ? options.timeout : WAIT_TIMEOUT, interval = options && options.interval > 0 ? options.interval : WAIT_INTERVAL, start = clock;
    // The last error is made on a later turn of the clock: where the test called waitFor (or findBy) is kept with it.
    var site = new Error('waitFor');
    return new Promise(function (resolve, reject) {
      (function attempt() {
        var again = function (x) {
          if (clock - start < timeout) { wake(Math.min(clock + interval, start + timeout)).then(attempt); return; }
          if (x && typeof x === 'object') try { Object.defineProperty(x, '__liSite', { value: site }); } catch (e) { void e; }
          reject(x);
        };
        var r;
        try { r = callback(); } catch (x) { again(x); return; }
        if (r && typeof r.then === 'function') r.then(resolve, again); else resolve(r);
      })();
    });
  }

  // ---- Testing Library: render and the queries ------------------------------------------------------------------------
  function react(name) {
    if (typeof factories[name] !== 'function') throw new Error('render() needs React on the page: the page\'s modules import nothing from react');
    return load(name);
  }
  function render(ui) {
    var client = react('react-dom/client'), dom = react('react-dom');
    var container = document.body.appendChild(document.createElement('div')), root = client.createRoot(container), entry = { root: root, container: container, on: true };
    mounted.push(entry);
    actSync(function () { dom.flushSync(function () { root.render(ui); }); });
    return {
      container: container,
      rerender: function (next) { if (entry.on) actSync(function () { dom.flushSync(function () { root.render(next); }); }); },
      unmount: function () { if (entry.on) { entry.on = false; actSync(function () { root.unmount(); }); } }
    };
  }
  function cleanup() {
    var list = mounted, first = null;
    mounted = [];
    list.forEach(function (m) {
      if (m.on) { m.on = false; try { actSync(function () { m.root.unmount(); }); } catch (x) { if (!first) first = x; } }
      if (m.container.parentNode) m.container.parentNode.removeChild(m.container);
    });
    if (first) throw first;
  }
  function all(root) { return Array.prototype.slice.call(root.querySelectorAll('*')); }
  function ownText(el) { var t = ''; for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) t += c.nodeValue; return norm(t); }
  function textMatch(text, m) { if (m instanceof RegExp) { m.lastIndex = 0; return m.test(text); } return text === String(m); }
  function said(m) { return m instanceof RegExp ? String(m) : String(m); }
  // Testing Library leaves out what assistive technology does not see: hidden, aria-hidden, display: none, visibility.
  function inaccessible(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) if (n.hidden || n.getAttribute('aria-hidden') === 'true' || getComputedStyle(n).display === 'none') return true;
    var v = getComputedStyle(el).visibility;
    return v === 'hidden' || v === 'collapse';
  }
  function roles(root) {
    var groups = {}, order = [];
    all(root).forEach(function (el) {
      if (inaccessible(el)) return;
      var r = roleOf(el);
      if (r === 'generic' || r === 'none' || r === 'presentation') return;
      if (!groups[r]) { groups[r] = []; order.push(r); }
      if (groups[r].length < 8) groups[r].push('"' + accessibleName(el) + '"');
    });
    return order.length ? 'Here are the accessible roles:\n\n' + order.map(function (r) { return '  ' + r + ': ' + groups[r].join(', '); }).join('\n') : 'There are no accessible roles.\n\n' + dom(root);
  }
  function labelled(root, m) {
    var out = [];
    function add(el) { if (el && out.indexOf(el) < 0) out.push(el); }
    all(root).forEach(function (el) {
      if (el.tagName === 'LABEL' && textMatch(norm(el.textContent || ''), m)) add(el.control);
      var by = el.getAttribute('aria-labelledby');
      if (by && textMatch(norm(by.split(/\s+/).map(function (id) { var t = document.getElementById(id); return t ? t.textContent : ''; }).join(' ')), m)) add(el);
      if (el.hasAttribute('aria-label') && textMatch(norm(el.getAttribute('aria-label')), m)) add(el);
    });
    return out;
  }
  function byAttribute(name) { return function (root, m) { return all(root).filter(function (el) { return el.hasAttribute(name) && textMatch(norm(el.getAttribute(name)), m); }); }; }
  var KINDS = {
    Role: {
      find: function (root, role, options) {
        var name = options ? options.name : undefined;
        return all(root).filter(function (el) { return !inaccessible(el) && roleOf(el) === role && (name === undefined || textMatch(accessibleName(el), name)); });
      },
      what: function (role, options) { var name = options ? options.name : undefined; return 'the role "' + role + '"' + (name === undefined ? '' : ' and name ' + (name instanceof RegExp ? String(name) : '"' + name + '"')); },
      missing: function (root, role, options) { return 'Unable to find an accessible element with ' + KINDS.Role.what(role, options) + '\n\n' + roles(root); }
    },
    Text: {
      find: function (root, m) { return all(root).filter(function (el) { return el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && textMatch(ownText(el), m); }); },
      what: function (m) { return 'the text: ' + said(m); },
      missing: function (root, m) { return 'Unable to find an element with the text: ' + said(m) + '. The text may be split across several elements (a query reads each element\'s own text).\n\n' + dom(root); }
    },
    LabelText: {
      find: labelled,
      what: function (m) { return 'the label text of: ' + said(m); },
      missing: function (root, m) {
        var label = all(root).some(function (el) { return el.tagName === 'LABEL' && textMatch(norm(el.textContent || ''), m); });
        return label ? 'Found a label with the text of: ' + said(m) + ', however no form control was found associated to that label. Make sure you are using the "for" attribute or "aria-labelledby" attribute correctly.' : 'Unable to find a label with the text of: ' + said(m) + '\n\n' + dom(root);
      }
    },
    PlaceholderText: { find: byAttribute('placeholder'), what: function (m) { return 'the placeholder text of: ' + said(m); }, missing: function (root, m) { return 'Unable to find an element with the placeholder text of: ' + said(m) + '\n\n' + dom(root); } },
    TestId: { find: byAttribute('data-testid'), what: function (m) { return 'by: [data-testid="' + said(m) + '"]'; }, missing: function (root, m) { return 'Unable to find an element by: [data-testid="' + said(m) + '"]\n\n' + dom(root); } }
  };
  function queryError(text) { var e = new Error(text); e.name = 'TestingLibraryElementError'; return e; }
  function queriesFor(rootOf) {
    var api = {};
    Object.keys(KINDS).forEach(function (kind) {
      var k = KINDS[kind];
      function queryAll(a, b) { return k.find(rootOf(), a, b); }
      function many(a, b) { return queryError('Found multiple elements with ' + k.what(a, b) + '\n\n(If this is intentional, use getAllBy' + kind + ' or queryAllBy' + kind + '.)'); }
      function getAll(a, b) { var found = queryAll(a, b); if (!found.length) throw queryError(k.missing(rootOf(), a, b)); return found; }
      function get(a, b) { var found = getAll(a, b); if (found.length > 1) throw many(a, b); return found[0]; }
      api['getBy' + kind] = get;
      api['getAllBy' + kind] = getAll;
      api['queryBy' + kind] = function (a, b) { var found = queryAll(a, b); if (found.length > 1) throw many(a, b); return found[0] || null; };
      api['queryAllBy' + kind] = queryAll;
      api['findBy' + kind] = function (a, b) { return waitFor(function () { return get(a, b); }); };
      api['findAllBy' + kind] = function (a, b) { return waitFor(function () { return getAll(a, b); }); };
    });
    return api;
  }
  var screen = queriesFor(function () { return document.body; });
  function within(el) { if (!el || el.nodeType !== 1) throw new TypeError('within() needs an element, but got ' + fmt(el)); return queriesFor(function () { return el; }); }

  // ---- user-event ------------------------------------------------------------------------------------------------------
  // The harness's own actions do what they can (W5 tab, key presses with their default actions, setting a field's or a
  // select's value through the native setter): pointed at the element through the harness's element lookup.
  var TARGET = '\u0000li-user', target = null, plainOne = one;
  one = function (selector) { return selector === TARGET ? target : plainOne(selector); };
  function actOn(el, step) { target = el; step.selector = TARGET; try { return act(step); } finally { target = null; } }
  // FE12 (W13 fix): as the real user-event, an action is asynchronous: none of it happens before the test's own
  // synchronous code has finished (it starts in a microtask), so an assertion right after a call without await sees the
  // page as it was, and the test fails as it would with the library. Awaited, it is as before. The clock waits for it
  // from the call on (busy); an error it throws later is reported at the line where the test called it.
  function userAction(fn) {
    busy++;
    var site = new Error('user-event');
    return Promise.resolve().then(fn).then(function () { return tick().then(function () { busy = Math.max(0, busy - 1); }); }, function (x) {
      busy = Math.max(0, busy - 1);
      if (x && typeof x === 'object' && !x.__liSite) try { Object.defineProperty(x, '__liSite', { value: site }); } catch (e) { void e; }
      throw x;
    });
  }
  function needTarget(el, what) { if (!el || el.nodeType !== 1) throw new TypeError(what + ' needs an element, but got ' + fmt(el)); return el; }
  function editable(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.tagName === 'TEXTAREA') return true;
    return el.tagName === 'INPUT' && /^(text|search|url|tel|email|password|number)$/.test((el.getAttribute('type') || 'text').toLowerCase());
  }
  var FOCUSABLE = 'a[href], area[href], button, input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';
  function pointer(el, type, buttons) {
    var init = { bubbles: true, cancelable: true, composed: true, button: 0, buttons: buttons, view: window };
    if (type.indexOf('pointer') === 0 && typeof PointerEvent === 'function') { init.pointerId = 1; init.pointerType = 'mouse'; init.isPrimary = true; return el.dispatchEvent(new PointerEvent(type, init)); }
    return el.dispatchEvent(new MouseEvent(type, init));
  }
  // A click as a mouse makes it: pressed (focus moves), released, clicked. A disabled control gets none of it.
  function clickOn(el) {
    if (el.disabled) return acted();
    pointer(el, 'pointerdown', 1);
    if (pointer(el, 'mousedown', 1)) {
      var f = el.closest(FOCUSABLE);
      if (f && !f.disabled && f.focus) f.focus();
      else if (el.tagName === 'LABEL' && el.control && el.control.focus) el.control.focus();
      else if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    }
    pointer(el, 'pointerup', 0);
    pointer(el, 'mouseup', 0);
    el.click();
    return acted();
  }
  function caret(el) {
    try { if (typeof el.selectionStart === 'number') return [el.selectionStart, el.selectionEnd]; } catch (x) { void x; }
    var end = String(el.value).length;
    return [end, end];
  }
  // A number field keeps the text typed so far, as a browser does: its value reads empty while the text is not a number
  // yet (a lone - or 1e) and the number once it is, so -5 and 1.5 typed key by key end as -5 and 1.5 (Chromium reads 1.
  // as 1 meanwhile). The kept text is dropped once the page sets another value.
  var numberText = new WeakMap();
  function editNumber(el, key) {
    var kept = numberText.get(el), text = kept && kept.shown === el.value ? kept.text : String(el.value);
    var next = key === 'Backspace' ? text.slice(0, -1) : key === 'Delete' ? text : text + key;
    if (next === text) return;
    setValue(el, next);
    if (el.value === '' && /\d\.$/.test(next)) setValue(el, next.slice(0, -1));
    numberText.set(el, { text: next, shown: el.value });
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: key.length === 1 ? 'insertText' : 'deleteContentBackward', data: key.length === 1 ? key : null }));
  }
  // A key that edits a field: the text goes in through the native value setter, then an input event (React's onChange).
  function edit(el, key) {
    if ((el.getAttribute('type') || '').toLowerCase() === 'number') { editNumber(el, key); return; }
    var value = String(el.value), range = caret(el), from = range[0], to = range[1], data = key === 'Backspace' || key === 'Delete' ? '' : key;
    if (from === to && key === 'Backspace') from = Math.max(0, from - 1);
    if (from === to && key === 'Delete') to = Math.min(value.length, to + 1);
    if (from === to && !data) return;
    var next = value.slice(0, from) + data + value.slice(to);
    if (data && el.maxLength >= 0 && next.length > el.maxLength) return;
    setValue(el, next);
    try { if (typeof el.selectionStart === 'number') el.setSelectionRange(from + data.length, from + data.length); } catch (x) { void x; }
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: data === '\n' ? 'insertLineBreak' : data ? 'insertText' : key === 'Backspace' ? 'deleteContentBackward' : 'deleteContentForward', data: data || null }));
  }
  function keyEvent(el, type, key) { return el.dispatchEvent(new KeyboardEvent(type, { key: key, code: codeOf(key), bubbles: true, cancelable: true })); }
  function press(key) {
    var el = document.activeElement && document.activeElement !== document.documentElement ? document.activeElement : document.body;
    if (key === 'Tab') return actOn(null, { do: 'tab' });
    if (editable(el) && (key.length === 1 || key === 'Backspace' || key === 'Delete' || (key === 'Enter' && el.tagName === 'TEXTAREA'))) {
      if (keyEvent(el, 'keydown', key) && (key.length > 1 || keyEvent(el, 'keypress', key))) edit(el, key === 'Enter' ? '\n' : key);
      keyEvent(el, 'keyup', key);
      return acted();
    }
    return actOn(el, { do: 'key', key: key });
  }
  // What user.keyboard and user.type read: characters, {Enter}-style key names, {{ and [[ for the braces themselves.
  function keyList(text) {
    var out = [], i = 0;
    while (i < text.length) {
      var c = text.charAt(i);
      if ((c === '{' || c === '[') && text.charAt(i + 1) === c) { out.push(c); i += 2; continue; }
      if (c === '[') throw new Error('user.keyboard(): key codes such as [KeyA] are not part of this teaching subset (write the character, or a key name such as {Enter})');
      if (c === '{') {
        var end = text.indexOf('}', i), name = end < 0 ? '' : text.slice(i + 1, end);
        if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name)) throw new Error('user.keyboard(): ' + quoteText(text.slice(i, end < 0 ? text.length : end + 1)) + ' is not part of this teaching subset (a key name such as {Enter}, {Backspace} or {ArrowDown})');
        out.push(name);
        i = end + 1;
        continue;
      }
      out.push(c);
      i++;
    }
    return out;
  }
  function pressAll(text) {
    var chain = Promise.resolve();
    keyList(String(text)).forEach(function (key) { chain = chain.then(function () { return press(key); }); });
    return chain;
  }
  var user = {
    click: function (el) { return userAction(function () { return clickOn(needTarget(el, 'user.click()')); }); },
    type: function (el, text) {
      return userAction(function () {
        needTarget(el, 'user.type()');
        keyList(String(text));
        return clickOn(el).then(function () {
          if (document.activeElement === el && editable(el)) { var end = String(el.value).length; try { if (typeof el.selectionStart === 'number') el.setSelectionRange(end, end); } catch (x) { void x; } }
          return pressAll(text);
        });
      });
    },
    clear: function (el) {
      return userAction(function () {
        needTarget(el, 'user.clear()');
        if (!editable(el)) throw new TypeError('user.clear() needs a field that can be edited, but got ' + fmt(el));
        return actOn(el, { do: 'input', value: '' });
      });
    },
    keyboard: function (text) { return userAction(function () { return pressAll(text); }); },
    selectOptions: function (el, values) {
      return userAction(function () {
        needTarget(el, 'user.selectOptions()');
        if (el.tagName !== 'SELECT') throw new TypeError('user.selectOptions() needs a select element, but got ' + fmt(el));
        if (el.disabled) throw new Error('user.selectOptions(): the select is disabled');
        var wanted = Array.isArray(values) ? values : [values], options = Array.prototype.slice.call(el.options), chosen = wanted.map(function (v) {
          var o = options.filter(function (x) { return x.value === String(v) || norm(x.textContent || '') === String(v); })[0];
          if (!o) throw new Error('Value "' + String(v) + '" not found in options');
          if (o.disabled) throw new Error('user.selectOptions(): the option "' + String(v) + '" is disabled');
          return o;
        });
        if (!el.multiple) {
          if (chosen.length !== 1) throw new Error('user.selectOptions(): a single select takes one value');
          return actOn(el, { do: 'select', value: chosen[0].value });
        }
        el.focus();
        chosen.forEach(function (o) { o.selected = true; });
        fire(el, 'input');
        fire(el, 'change');
        return acted();
      });
    },
    tab: function (options) { return userAction(function () { return actOn(null, { do: 'tab', shift: !!(options && options.shift) }); }); }
  };

  // ---- the modules a test file imports ---------------------------------------------------------------------------------
  var API = {
    'vitest': { __esModule: true, describe: describe, it: it, test: test, beforeEach: hook('before', 'beforeEach()'), afterEach: hook('after', 'afterEach()'), expect: expect, vi: vi },
    '@testing-library/react': { __esModule: true, render: render, screen: screen, within: within, cleanup: cleanup, waitFor: waitFor },
    '@testing-library/user-event': { __esModule: true, default: { setup: function () { return user; } } }
  };
  Object.keys(API).forEach(function (name) {
    factories[name] = function (require, module) { module.exports = API[name]; };
    PACKAGES.push(name);
  });

  // ---- running ---------------------------------------------------------------------------------------------------------
  // WEBKIT-PREVIEW: while a test runs, a step waits for a message, not for a timer, and so does the time between two looks.
  // A test takes dozens of steps, and in a frame that is out of view WebKit makes every nested timer after the tenth wait
  // for a second (30 ms in view). These messages are not the page's: they go past the count of what it sends.
  var timedTick = tick, turns = [], channel = new MessageChannel();
  channel.port1.onmessage = function () { turns.shift()(); };
  function turn() { return new Promise(function (r) { turns.push(r); realSend.call(channel.port2, 0); }); }
  function rest(until) { return turn().then(function () { if (Date.now() < until) return rest(until); }); }
  function reactTurn(since) { return turn().then(function () { if (reactTasks > 0 && Date.now() - since < 1000) return reactTurn(since); }); }
  tick = function () { return testing ? reactTurn(Date.now()) : timedTick(); };
  // A test that throws, rejects, times out, or has an uncaught error while it runs fails with that message.
  var plainRecord = record;
  record = function (kind, text) {
    if (testing && !testing.uncaught && kind === 'error' && String(text).indexOf('Uncaught') === 0) testing.uncaught = 'Unhandled error during the test: ' + String(text).replace(/^Uncaught /, '');
    return plainRecord(kind, text);
  };
  function runTest(t, file) {
    var entry = { name: t.name, state: 'skip' };
    file.tests.push(entry);
    if (t.skip) return Promise.resolve();
    if (Date.now() - runStarted > RUN_MS) { entry.state = 'fail'; entry.late = true; entry.message = 'Not run: the tests used up their ' + RUN_MS + ' ms of real time'; return Promise.resolve(); }
    testing = { began: Date.now(), clock: clock, uncaught: '' };
    var failure = '', late = false, chain = Promise.resolve(), befores = [], afters = [];
    t.suites.forEach(function (s) { befores = befores.concat(s.before); });
    t.suites.slice().reverse().forEach(function (s) { afters = afters.concat(s.after.slice().reverse()); });
    function stepOf(fn, always) {
      return function () {
        if (failure && !always) return;
        return drive(fn).then(function (r) { if (!failure) { failure = r.timeout || ('error' in r ? failureOf(r.error) : ''); late = !!r.late; } });
      };
    }
    befores.forEach(function (fn) { chain = chain.then(stepOf(fn, false)); });
    chain = chain.then(stepOf(t.fn, false));
    afters.forEach(function (fn) { chain = chain.then(stepOf(fn, true)); });
    return chain.then(function () {
      try { cleanup(); } catch (x) { if (!failure) failure = failureOf(x); }
      if (!failure && testing.uncaught) failure = testing.uncaught;
      entry.state = failure ? 'fail' : 'pass';
      if (failure) entry.message = failure;
      if (late) entry.late = true;
      testing = null;
      waiters = [];
      busy = 0;
    });
  }
  function endFile() {
    try { cleanup(); } catch (x) { void x; }
    spies.slice().forEach(function (s) { s.restore(); });
    while (document.body.firstChild) document.body.removeChild(document.body.firstChild);
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
  }
  function runFile(name) {
    var file = { file: name, tests: [] }, top = suiteOf('', ''), k;
    testReport.files.push(file);
    for (k in made) if (learner(k)) delete made[k];
    collecting = top;
    current = top;
    try { load(name); } catch (x) { file.error = failureOf(x); }
    collecting = null;
    current = null;
    var tests = file.error ? [] : flatten(top), chain = Promise.resolve();
    if (!file.error && !tests.length) file.error = 'Error: No test found in ' + name;
    tests.forEach(function (t) { chain = chain.then(function () { return runTest(t, file); }); });
    return chain.then(endFile);
  }
  function runTests() {
    var files = learners.filter(function (n) { return TEST_FILE.test(n); });
    if (!files.length) return Promise.resolve();
    testReport = { files: [] };
    runStarted = Date.now();
    var body = document.body, kept = document.createDocumentFragment(), pageMade = {}, real = null, k;
    for (k in made) if (learner(k)) pageMade[k] = made[k];
    while (body.firstChild) kept.appendChild(body.firstChild);
    // A live preview's timers are real; while the tests run they are virtual, as in a check.
    if (LIVE) {
      real = [window.setTimeout, window.setInterval, window.clearTimeout, window.clearInterval];
      var later = function (fn, delay, args, every) {
        var seq = ++timerSeq, ms = Math.max(0, Number(delay) || 0);
        timers.push({ id: VIRTUAL_ID + seq, seq: seq, at: clock + (every ? Math.max(1, ms) : ms), fn: fn, args: args, every: every ? Math.max(1, ms) : 0 });
        return VIRTUAL_ID + seq;
      };
      window.setTimeout = function (fn, delay) { return later(fn, delay, Array.prototype.slice.call(arguments, 2), false); };
      window.setInterval = function (fn, delay) { return later(fn, delay, Array.prototype.slice.call(arguments, 2), true); };
      window.clearTimeout = window.clearInterval = function (id) { if (id >= VIRTUAL_ID) timers = timers.filter(function (t) { return t.id !== id; }); else real[2].call(window, id); };
    }
    var chain = Promise.resolve();
    files.forEach(function (name) { chain = chain.then(function () { return runFile(name); }); });
    return chain.catch(function (x) { testReport.crashed = show(x); }).then(function () {
      testing = null;
      collecting = null;
      current = null;
      try { endFile(); } catch (x) { void x; }
      body.appendChild(kept);
      for (k in made) if (learner(k)) delete made[k];
      for (k in pageMade) made[k] = pageMade[k];
      if (real) { window.setTimeout = real[0]; window.setInterval = real[1]; window.clearTimeout = real[2]; window.clearInterval = real[3]; timers = []; }
    });
  }
  // The report travels with every message, and a tests check's result carries it; the tests run before ready.
  var plainCheck = check, plainPost = post, plainStart = start;
  check = function (s) { return s && s.check === 'tests' ? { ok: false, error: 'outside', report: testReport } : plainCheck(s); };
  post = function (kind, extra) { var message = {}, k; for (k in extra || {}) message[k] = extra[k]; message.tests = testReport; plainPost(kind, message); };
  start = function () { (LIVE ? tick() : settled()).then(runTests).then(plainStart, plainStart); };
})();
`;
/** The test part as one line (comment lines dropped, the rest joined), like the harness: it adds no line to the document. */
export const HARNESS_TESTS = TESTS_SOURCE.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');

type TestsCheck = Extract<WebCheck, { check: 'tests' }>;
/** 「3 個測試：2 個通過、1 個失敗」 (and those that ran out of time, the skipped ones, and the files that could not run). */
export function testsSummary(report: WebTestReport): string {
  const all = report.files.flatMap(f => f.tests), count = (state: string) => all.filter(t => t.state === state && !t.late).length;
  const broken = report.files.filter(f => f.error).length, skipped = count('skip'), late = all.filter(t => t.late).length;
  return (all.length ? `${all.length} 個測試：${count('pass')} 個通過、${count('fail')} 個失敗${late ? `、${late} 個沒有跑完` : ''}${skipped ? `、${skipped} 個略過` : ''}` : '沒有任何測試')
    + (broken ? `；${broken} 個測試檔無法執行` : '');
}
const firstLine = (text = '') => text.split('\n')[0];

/**
 * A tests check's raw result, from the run's report. `pass: true`: every test (or every test whose name includes `name`)
 * ran and passed, at least `min` of them (1 by default), and no test file failed to load. `pass: false`: at least one of
 * them failed, or (without `name`) a test file failed to load: the run fails, which is how a check sees that the
 * learner's tests catch a bug. A test that ran out of real time neither passed nor caught anything: when the answer hangs
 * on it, the check is unfinished (FIX-CHECK-TURNS). No report (the tests did not run) or a runner that crashed fails either way.
 */
export function testsResult(step: TestsCheck, report: WebTestReport | null | undefined): WebRawResult {
  if (!report) return { ok: false, detail: '測試沒有執行（頁面沒有測試檔，或測試沒有在時間內執行完）。' };
  if (report.crashed) return { ok: false, detail: `測試執行器出錯，這次沒有結果：${report.crashed}` };
  const all = report.files.flatMap(f => f.tests), broken = report.files.filter(f => f.error), summary = testsSummary(report);
  const chosen = step.name === undefined ? all : all.filter(t => t.name.includes(step.name!));
  if (step.name !== undefined && !chosen.length) {
    const names = all.slice(0, 5).map(t => `「${t.name}」`).join('、') + (all.length > 5 ? '…' : '');
    return { ok: false, detail: `找不到名稱包含「${step.name}」的測試${all.length ? `（目前的測試：${names}）` : ''}${broken.length ? `；${broken[0].file} 無法執行：${firstLine(broken[0].error)}` : ''}。` };
  }
  const failed = chosen.find(t => t.state === 'fail' && !t.late), late = chosen.find(t => t.late);
  const unfinished = late && { ok: false, late: true as const, detail: `「${late.name}」${LATE_MESSAGE}` };
  if (step.pass) {
    if (failed) return { ok: false, detail: `${summary}。「${failed.name}」失敗：${firstLine(failed.message)}` };
    if (step.name === undefined && broken.length) return { ok: false, detail: `${summary}。${broken[0].file} 無法執行：${firstLine(broken[0].error)}` };
    const skipped = chosen.find(t => t.state === 'skip');
    if (skipped) return { ok: false, detail: `${summary}：「${skipped.name}」被略過（.skip 或 .only），檢查要每個測試都執行並通過。` };
    const need = step.min ?? 1;
    if (chosen.length < need) return { ok: false, detail: chosen.length ? `只有 ${chosen.length} 個測試，至少要 ${need} 個。` : '沒有任何測試。' };
    if (unfinished) return unfinished;
    return { ok: true, actual: summary };
  }
  if (failed || (step.name === undefined && broken.length)) return { ok: true, actual: summary };
  if (unfinished) return unfinished;
  return { ok: false, detail: step.name === undefined ? `${summary}：沒有任何測試失敗，這些測試沒有抓到這個錯誤。` : `「${chosen[0].name}」沒有失敗：它沒有抓到這個錯誤。` };
}
