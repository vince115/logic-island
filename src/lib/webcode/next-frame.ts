import { CLIENT_ONLY_NAVIGATION, CLIENT_ONLY_REACT, type NextPlan } from './next-model';

/*
 * W14 (FE-4, docs/curriculum/FE0_FRONTEND_CAPABILITY.md §10): the frame's model of the Next.js App Router. Next.js
 * itself cannot run in the lesson frame (it needs a Node server and a build); this is this site's own small model of the
 * rules its docs give, run on the page's modules, with the page's own React rendering the client part. It is loaded
 * only with the Next support (components/curriculum/webcode-next.tsx), the first time a page is a Next app page.
 *
 * The harness's Next part (below; same rules as harness.ts SOURCE: plain ES2017 kept as text, no backtick, dollar-brace or
 * closing script tag; whole-line comments; every statement ends with a semicolon) is inserted after the module part. It
 * reaches the harness and the module part through their names (factories, load, record, touch, requests, jar, the
 * clock's tick, framed and settled, act, check, post, start), some of which it wraps.
 *
 *   - Two module graphs. Every module of the page is loaded twice at most: once for the server graph and once for the
 *     client graph, as Next.js compiles a module for each graph that uses it. In the server graph, importing a
 *     'use client' module gives client references (rendering one renders the client graph's component on the client;
 *     calling one is React's error); `react` is the react-server build's API (the hooks only Client Components have throw
 *     the build error Next.js gives); a module's `fetch` is the server's (below) and its console marks its lines
 *     [伺服器]. In the client graph, everything is the browser's.
 *   - Rendering on the server: the model calls the Server Components itself, awaiting the async ones, and keeps Client
 *     Components as React elements whose props it has checked and copied as React serializes them (functions, class
 *     instances and other symbols than Symbol.for's are React's errors). Host elements' function props (onClick) are
 *     React's "Event handlers cannot be passed to Client Component props." error. Then React renders the client part
 *     into the frame's body: the root layout's <html> and <body> give their attributes to the frame's document, and
 *     <body>'s children (with <head>'s, which React 19 hoists) are what React renders.
 *   - Layouts get `children` as a placeholder (a segment slot, as Next.js passes its layout router) whose content the
 *     model's router store holds. A client-side navigation (Link, router.push, the navigate action) keeps the layouts the
 *     two routes share: they are not rendered again and their state stays; from the first segment that differs down,
 *     the new route's slots replace the old ones (a different dynamic value is a new key: that part is mounted anew).
 *   - Streaming: loading.tsx wraps its segment's content (under the segment's layout, over its not-found), and a
 *     <Suspense> in a Server Component wraps its children, in a region. The response is committed when everything outside
 *     a pending region is ready, at the end of the turn of the clock (so content that only waits for microtasks is
 *     already there): a region whose content is not ready shows its fallback, and the content replaces it as soon as it
 *     is (on the page's clock: in a check, when a wait lets the server's requests answer). The model swaps the content
 *     in itself; React's own Suspense (which holds a reveal back 300 ms) is for Client Components.
 *   - notFound() throws; the nearest not-found.tsx above where it was thrown (or the default 404 UI, inside the root
 *     layout) renders instead. Before anything streamed, the response is a 404; after a fallback showed, it stays 200.
 *   - The build (before the page loads, so it takes none of the page's time): each route's segment configs are read;
 *     a dynamic segment's page is asked for generateStaticParams; every static route and every listed param is rendered
 *     in full with the server's requests answered at once (the build's requests are listed in the report, not among the
 *     page's). Reading cookies(), headers() or searchParams, or a fetch with { cache: 'no-store' } (or next.revalidate 0),
 *     makes the route dynamic, as do dynamic = 'force-dynamic' and revalidate = 0; a dynamic segment without
 *     generateStaticParams is rendered at request time. A prerendered path is shown from the build at once.
 *   - The server's fetch: at request time a request of the pretend server (listed as the server's), memoized during one
 *     render (GET, same URL and options, no signal: one request, each caller a clone); a relative URL fails as in Node.
 *   - W14b: an async function rendered as a Client Component (crossing from a Server Component, or made by a client
 *     module's JSX) is React's error ("… is an async Client Component. …"), the model's rule async-client; it renders
 *     nothing. A click on a plain <a href> to a path of the app (no target, no modifier key, not prevented by the page) is
 *     what a browser does with it: a full page load of that URL (everything mounted anew, the scroll at the top); Link
 *     keeps navigating on the client. A build-time fetch of a route with responses takes the next one, as a call.
 *   - The report (build, errors, responses, address, what is shipped) goes with every message the harness posts (`next`);
 *     a route, client or model-error check's raw result carries a copy as it is at that step.
 */
const NEXT_SOURCE = String.raw`
(function () {
  var PLAN = __LI_NEXT_PLAN__;
  var React = null, h = null, BAIL = { liBail: true }, NOT_FOUND_DIGEST = 'NEXT_HTTP_ERROR_FALLBACK;404';
  var report = { url: PLAN.url, routes: [], errors: [], visits: [], shipped: PLAN.shipped, building: true };
  var graphs = { server: {}, client: {} }, refs = {}, fileOfFn = typeof WeakMap === 'function' ? new WeakMap() : null;
  var built = {}, builtRoutes = {}, rendering = null, currentCtx = null, ctxSeq = 0, regionSeq = 0, idSeq = 0, turns = [], turnTimer = 0;
  var history = [], at = -1, currentRoute = null, mounted = false;

  // ---- errors ---------------------------------------------------------------------------------------------------------
  function modelError(rule, file, message) { var e = new Error(message); e.liModel = { rule: rule, file: file, message: message }; return e; }
  function noted(x, file) {
    if (x === BAIL) return;
    var info = x && x.liModel ? x.liModel : { rule: 'render-error', file: file, message: x && x.message !== undefined ? String(x.message) : show(x) };
    var place = x && !x.liModel ? moduleWhere({ error: x, lineno: 0 }) : info.file ? '（' + info.file + '）' : '';
    for (var i = 0; i < report.errors.length; i++) { var e = report.errors[i]; if (e.rule === info.rule && e.file === info.file && e.message === info.message) return; }
    report.errors.push(info.file ? { rule: info.rule, file: info.file, message: info.message } : { rule: info.rule, message: info.message });
    record('error', 'Uncaught ' + (x && x.name && !x.liModel ? x.name : 'Error') + ': ' + info.message + place);
  }
  var HOOK = function (name) { return "You're importing a module that depends on " + String.fromCharCode(96) + name + String.fromCharCode(96) + ' into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the ' + String.fromCharCode(96) + '"use client"' + String.fromCharCode(96) + ' directive.'; };
  var EVENT = 'Event handlers cannot be passed to Client Component props.';
  // W14b: React's words (react-dom's client) for an async function rendered as a Client Component.
  var ASYNC = function (fn) { var q = String.fromCharCode(96); return (fn.displayName || fn.name || 'An unknown Component') + " is an async Client Component. Only Server Components can be async at the moment. This error is often caused by accidentally adding " + q + "'use client'" + q + ' to a module that was originally written for the server.'; };
  function isAsync(fn) { return typeof fn === 'function' && Object.prototype.toString.call(fn) === '[object AsyncFunction]'; }
  var FUNCTION = 'Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server". Or maybe you meant to call this function rather than return it.';
  var PLAIN = 'Only plain objects, and a few built-ins, can be passed to Client Components from Server Components. Classes or null prototypes are not supported.';
  var HEADERS = 'You\'re importing a module that depends on "next/headers" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.';

  // ---- the router store and the client components that read it ----------------------------------------------------------
  var store = { root: null, slots: {}, regions: {}, pathname: '/', params: {}, url: PLAN.url, version: 0 }, listeners = [];
  function subscribe(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }
  function snapshot() { return store; }
  function publish(change) {
    var next = {}, k;
    for (k in store) next[k] = store[k];
    for (k in change) next[k] = change[k];
    next.version = store.version + 1;
    store = next;
    listeners.slice().forEach(function (fn) { fn(); });
  }
  function useStore() { return React.useSyncExternalStore(subscribe, snapshot); }
  function Root() { return useStore().root; }
  function Slot(props) { var s = useStore().slots[props.level]; return s ? h(React.Fragment, { key: s.key }, s.node) : null; }
  function Region(props) { var r = useStore().regions[props.id]; return r === undefined ? null : r; }
  function external(href) { return /^[a-z][a-z0-9+.-]*:/i.test(href) && href.indexOf('https://library.example/') !== 0; }
  function Link(props) {
    var rest = {}, k;
    for (k in props) if (k !== 'replace' && k !== 'scroll' && k !== 'prefetch' && k !== 'children') rest[k] = props[k];
    rest.onClick = function (e) {
      // W14b: the click is Link's: the plain-anchor rule (a full page load) is not for it.
      if (e.nativeEvent) e.nativeEvent.liLink = true;
      if (typeof props.onClick === 'function') props.onClick(e);
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (props.target && props.target !== '_self')) return;
      var href = String(props.href);
      if (external(href) || href.charAt(0) === '#') return;
      navigate(href, props.replace ? 'replace' : 'push');
    };
    return h('a', rest, props.children);
  }
  Link.liClient = Link;
  var router = { push: function (u) { navigate(String(u), 'push'); }, replace: function (u) { navigate(String(u), 'replace'); },
    back: function () { if (at > 0) { at--; navigate(history[at], 'pop'); } }, forward: function () { if (at < history.length - 1) { at++; navigate(history[at], 'pop'); } },
    refresh: function () { navigate(store.url, 'refresh'); } };
  var navigationClient = { notFound: notFound, useRouter: function () { return router; },
    usePathname: function () { return React.useSyncExternalStore(subscribe, function () { return store.pathname; }); },
    useParams: function () { return React.useSyncExternalStore(subscribe, function () { return store.params; }); } };
  function notFound() { var e = new Error(NOT_FOUND_DIGEST); e.digest = NOT_FOUND_DIGEST; e.liNotFound = true; throw e; }
  function isNotFound(x) { return !!(x && x.liNotFound); }

  // ---- the two module graphs --------------------------------------------------------------------------------------------
  var serverReact = null;
  function reactForServer() {
    if (serverReact) return serverReact;
    var r = {}, k;
    for (k in React) r[k] = React[k];
    PLAN.clientOnly.react.forEach(function (name) { r[name] = function () { throw modelError('hook-in-server', currentFile, HOOK(name)); }; });
    r.useMemo = function (fn) { return fn(); };
    r.useCallback = function (fn) { return fn; };
    r.useId = function () { return ':S' + (++idSeq) + ':'; };
    r.useDebugValue = function () {};
    r.use = serverUse;
    r.cache = serverCache;
    serverReact = r;
    return r;
  }
  function serverUse(x) {
    if (!x || typeof x.then !== 'function') throw new Error('use() of a context is not available in Server Components (React context is not supported in Server Components).');
    if (x.status === 'fulfilled') return x.value;
    if (x.status === 'rejected') throw x.reason;
    if (!x.status) { x.status = 'pending'; x.then(function (v) { x.status = 'fulfilled'; x.value = v; }, function (e) { x.status = 'rejected'; x.reason = e; }); }
    throw { liSuspend: x };
  }
  function serverCache(fn) {
    return function () {
      var ctx = rendering, args = Array.prototype.slice.call(arguments);
      if (!ctx) return fn.apply(this, args);
      var list = ctx.memo.cached || (ctx.memo.cached = []);
      for (var i = 0; i < list.length; i++) if (list[i].fn === fn && list[i].args.length === args.length && list[i].args.every(function (a, j) { return a === args[j]; })) return list[i].value;
      var value = fn.apply(this, args);
      list.push({ fn: fn, args: args, value: value });
      return value;
    };
  }
  var currentFile = '';
  function serverConsole() {
    var c = {};
    ['log', 'info', 'warn', 'error', 'debug'].forEach(function (kind) {
      c[kind] = function () {
        var args = Array.prototype.slice.call(arguments);
        if (rendering && rendering.build) { if (rendering.route) rendering.route.logs.push(args.map(show).join(' ')); return; }
        console[kind].apply(console, ['[伺服器]'].concat(args));
      };
    });
    return c;
  }
  var serverLog = null;
  // W14b: what a client module's JSX (or createElement) makes, checked: an async function as a component is React's error.
  var clientMade = {};
  function guardFor(from) {
    return function (make) {
      return function (type) {
        if (isAsync(type)) { noted(modelError('async-client', (fileOfFn && fileOfFn.get(type)) || from, ASYNC(type)), from); return null; }
        return make.apply(this, arguments);
      };
    };
  }
  function clientPackage(name, from) {
    var key = name + ' ' + from;
    if (clientMade[key]) return clientMade[key];
    var real = load(name), guard = guardFor(from), out = {}, k;
    for (k in real) out[k] = real[k];
    if (name === 'react') out.createElement = guard(real.createElement);
    else { out.jsx = guard(real.jsx); out.jsxs = guard(real.jsxs); }
    clientMade[key] = out;
    return out;
  }
  function packageOf(side, name, from) {
    if (side === 'client' && (name === 'react' || name === 'react/jsx-runtime')) return clientPackage(name, from);
    if (name === 'react') return side === 'server' ? reactForServer() : React;
    if (name === 'next/link') return { __esModule: true, default: Link };
    if (name === 'next/navigation') {
      if (side === 'client') return navigationClient;
      var s = { notFound: notFound };
      PLAN.clientOnly.navigation.forEach(function (hook) { s[hook] = function () { throw modelError('hook-in-server', currentFile || from, HOOK(hook)); }; });
      return s;
    }
    if (name === 'next/headers') {
      if (side === 'client') throw modelError('server-only-in-client', from, HEADERS);
      return { cookies: cookiesApi, headers: headersApi };
    }
    if (name === 'next') return {};
    return load(name);
  }
  function requireFor(side, from) {
    return function (spec) {
      var to = PLAN.modules[from] ? PLAN.modules[from].imports[spec] : undefined;
      if (to === undefined || to === null) throw new Error("Cannot find module '" + spec + "' from '" + from + "'");
      if (to.indexOf('package:') === 0) return packageOf(side, to.slice(8), from);
      if (side === 'server' && PLAN.modules[to].client) return referencesOf(to);
      return moduleOf(side, to);
    };
  }
  function moduleOf(side, name) {
    var cache = graphs[side];
    if (own(cache, name)) return cache[name].exports;
    var module = { exports: {} };
    cache[name] = module;
    if (side === 'server' && !serverLog) serverLog = serverConsole();
    try {
      factories[name].call(undefined, requireFor(side, name), module, module.exports, PROCESS, side === 'server' ? serverFetch : function (a, b) { return window.fetch(a, b); }, side === 'server' ? serverLog : console);
    } catch (x) { delete cache[name]; throw x; }
    if (fileOfFn) for (var k in module.exports) { try { if (typeof module.exports[k] === 'function') fileOfFn.set(module.exports[k], name); } catch (x) { void x; } }
    return module.exports;
  }
  // What a Server Component module gets for a 'use client' module: references to its exports. Rendering one renders the
  // client graph's component on the client; calling one on the server is React's error.
  function referencesOf(name) {
    if (refs[name]) return refs[name];
    var real = moduleOf('client', name), out = {};
    Object.keys(real).forEach(function (k) {
      var v = real[k];
      if (typeof v !== 'function') { out[k] = v; return; }
      var message = k === 'default' ? 'Attempted to call the default export of ' + name + " from the server but it's on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component."
        : 'Attempted to call ' + k + '() from the server but ' + k + " is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.";
      var ref = function () { throw modelError('client-call-on-server', currentFile, message); };
      ref.liClient = v;
      out[k] = ref;
    });
    Object.defineProperty(out, '__esModule', { value: true });
    refs[name] = out;
    return out;
  }

  // ---- the request: cookies, headers, searchParams, and the server's fetch ------------------------------------------------
  // At build time a Request-time API makes the route dynamic (the build stops rendering it); with dynamic = 'force-static'
  // it gives empty values instead (route segment config, previous model).
  function dynamicUse(what) {
    var ctx = rendering;
    if (ctx && ctx.build && !ctx.forceStatic) { if (!ctx.dynamic) ctx.dynamic = what; throw BAIL; }
    return !!(ctx && ctx.build && ctx.forceStatic);
  }
  function cookiesApi() {
    var empty = dynamicUse('讀取了 cookies()');
    var list = empty ? [] : jarNames.map(function (n) { return { name: n, value: jar[n] }; });
    var c = { get: function (n) { for (var i = 0; i < list.length; i++) if (list[i].name === n) return list[i]; return undefined; },
      getAll: function (n) { return list.filter(function (x) { return n === undefined || x.name === n; }); },
      has: function (n) { return list.some(function (x) { return x.name === n; }); } };
    Object.defineProperty(c, 'size', { get: function () { return list.length; } });
    return Promise.resolve(c);
  }
  function headersApi() {
    if (dynamicUse('讀取了 headers()')) return Promise.resolve(new Headers());
    var h2 = new Headers({ host: 'library.example', 'user-agent': navigator.userAgent }), cookie = jarNames.map(function (n) { return n + '=' + jar[n]; }).join('; ');
    if (cookie) h2.set('cookie', cookie);
    return Promise.resolve(h2);
  }
  function parsedSearch(search) {
    var parsed = {};
    new URLSearchParams(search).forEach(function (v, k) { if (own(parsed, k)) parsed[k] = [].concat(parsed[k], v); else parsed[k] = v; });
    return parsed;
  }
  function lazySearch(search) {
    return { then: function (ok, no) { var empty; try { empty = dynamicUse('讀取了 searchParams'); } catch (x) { return Promise.reject(x).then(ok, no); } return Promise.resolve(empty ? {} : parsedSearch(search)).then(ok, no); } };
  }
  function settledPromise(v) { var p = Promise.resolve(v); p.status = 'fulfilled'; p.value = v; return p; }
  function routeOf(method, path, pathname) {
    var routes = SETUP.api || [];
    for (var i = 0; i < routes.length; i++) { var r = routes[i]; if (String(r.method || 'GET').toUpperCase() === method && (r.path === path || (r.path.indexOf('?') < 0 && r.path === pathname))) return r; }
    return null;
  }
  function serverFetch(input, init) {
    var ctx = rendering, options = init || {}, url = typeof input === 'string' ? input : input && input.url ? input.url : String(input);
    var method = String(options.method || 'GET').toUpperCase(), nx = options.next || {};
    // A Server Component runs in Node, where a fetch needs a whole URL.
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return Promise.reject(new TypeError('Failed to parse URL from ' + url));
    if (ctx && ctx.build) {
      if ((options.cache === 'no-store' || nx.revalidate === 0) && !ctx.forceStatic) { if (!ctx.dynamic) ctx.dynamic = 'fetch(' + JSON.stringify(url) + ', ' + (options.cache === 'no-store' ? "{ cache: 'no-store' }" : '{ next: { revalidate: 0 } }') + ')'; return Promise.reject(BAIL); }
      var parsed = new URL(url), route = routeOf(method, parsed.pathname + parsed.search, parsed.pathname);
      if (ctx.route) ctx.route.fetched.push(method + ' ' + parsed.pathname + parsed.search);
      // W14b: a route with responses answers the build's call with the next one, as any call.
      if (route && route.responses) { var calls = route.__liCalls || 0; route.__liCalls = calls + 1; var one = route.responses[Math.min(calls, route.responses.length - 1)]; route = { status: one.status, body: one.body, stream: one.stream, fail: one.fail, headers: route.headers }; }
      if (route && route.fail) return Promise.reject(new TypeError('fetch failed'));
      var body = route ? (route.stream ? route.stream.map(function (p) { return p.text !== undefined ? p.text : p.bytes ? new TextDecoder().decode(new Uint8Array(p.bytes)) : ''; }).join('') : route.body) : { error: 'Not Found' };
      var status = route ? route.status || 200 : 404, text = typeof body === 'string' ? body : body === undefined ? '' : JSON.stringify(body), heads = { 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json' };
      if (route && route.headers) for (var k in route.headers) heads[k] = route.headers[k];
      return Promise.resolve(answer(status, text, heads, parsed.href));
    }
    var key = method === 'GET' && !options.signal ? method + ' ' + url + ' ' + JSON.stringify([options.cache, nx, options.headers]) : '';
    if (key && ctx && ctx.memo[key]) return ctx.memo[key].then(function (r) { return r.clone(); });
    var before = requests.length, p = window.fetch(url, options);
    for (var i = before; i < requests.length; i++) requests[i].side = 'server';
    if (!key || !ctx) return p;
    ctx.memo[key] = p;
    return p.then(function (r) { return r.clone(); });
  }

  // ---- rendering on the server --------------------------------------------------------------------------------------------
  var MEMO = Symbol.for('react.memo'), FORWARD = Symbol.for('react.forward_ref');
  function isClientType(t) { return typeof t === 'function' && !!t.liClient; }
  function callServer(type, props, scope, tries) {
    var out, before = currentFile;
    rendering = scope.ctx;
    currentFile = (fileOfFn && fileOfFn.get(type)) || scope.file;
    try { out = type(props); }
    catch (x) {
      currentFile = before;
      if (x && x.liSuspend && (tries || 0) < 50) return Promise.resolve(x.liSuspend).then(null, function () {}).then(function () { return callServer(type, props, scope, (tries || 0) + 1); });
      return Promise.reject(x);
    }
    currentFile = before;
    return Promise.resolve(out);
  }
  function keyed(key, node) { return key === null || key === undefined ? node : h(React.Fragment, { key: key }, node); }
  // A prop crossing to a Client Component, as React serializes it: [value] (in an array, so a promise stays a value).
  function crossing(v, key, scope, file) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string' || typeof v === 'bigint') return Promise.resolve([v]);
    if (typeof v === 'symbol') return Symbol.for(v.description) === v ? Promise.resolve([v]) : Promise.reject(modelError('not-serializable', file, 'Only global symbols received from Symbol.for(...) can be passed to Client Components. The symbol Symbol.for(' + v.description + ') cannot be found among global symbols.'));
    if (typeof v === 'function') return isClientType(v) ? Promise.resolve([v.liClient]) : Promise.reject(modelError(/^on[A-Z]/.test(key) ? 'event-handler' : 'function-prop', file, /^on[A-Z]/.test(key) ? EVENT : FUNCTION));
    if (React.isValidElement(v)) return resolve(v, scope).then(function (n) { return [n]; });
    if (typeof v.then === 'function') {
      var copy = Promise.resolve(v).then(function (x) { return crossing(x, key, scope, file).then(function (b) { copy.status = 'fulfilled'; copy.value = b[0]; return b[0]; }); });
      copy.then(null, function () {});
      return Promise.resolve([copy]);
    }
    if (Array.isArray(v)) return Promise.all(v.map(function (x, i) { return crossing(x, String(i), scope, file); })).then(function (list) { return [list.map(function (b) { return b[0]; })]; });
    if (v instanceof Date) return Promise.resolve([new Date(v.getTime())]);
    if (v instanceof Map) return Promise.all(Array.from(v.entries()).map(function (e) { return Promise.all([crossing(e[0], '', scope, file), crossing(e[1], '', scope, file)]); })).then(function (es) { return [new Map(es.map(function (e) { return [e[0][0], e[1][0]]; }))]; });
    if (v instanceof Set) return Promise.all(Array.from(v.values()).map(function (x) { return crossing(x, '', scope, file); })).then(function (xs) { return [new Set(xs.map(function (b) { return b[0]; }))]; });
    if (v instanceof Error || v instanceof ArrayBuffer || ArrayBuffer.isView(v) || (typeof Blob === 'function' && v instanceof Blob) || (typeof FormData === 'function' && v instanceof FormData) || (typeof ReadableStream === 'function' && v instanceof ReadableStream)) return Promise.resolve([v]);
    var proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && (proto === null || Object.getPrototypeOf(proto) !== null)) {
      if (typeof v[Symbol.iterator] === 'function') return crossing(Array.from(v), key, scope, file);
      return Promise.reject(modelError('not-serializable', file, PLAIN));
    }
    var keys = Object.keys(v);
    return Promise.all(keys.map(function (k) { return crossing(v[k], k, scope, file); })).then(function (vals) { var o = {}; keys.forEach(function (k, i) { o[k] = vals[i][0]; }); return [o]; });
  }
  function clientElement(node, scope) {
    var props = node.props, keys = Object.keys(props), file = currentFile || scope.file, impl = node.type.liClient;
    if (isAsync(impl)) return Promise.reject(modelError('async-client', (fileOfFn && fileOfFn.get(impl)) || file, ASYNC(impl)));
    return Promise.all(keys.map(function (k) { return crossing(props[k], k, scope, file); })).then(function (vals) {
      var copy = {};
      keys.forEach(function (k, i) { copy[k] = vals[i][0]; });
      if (node.key !== null && node.key !== undefined) copy.key = node.key;
      return h(node.type.liClient, copy);
    });
  }
  function hostElement(node, scope) {
    var props = node.props, keys = Object.keys(props).filter(function (k) { return k !== 'children'; });
    for (var i = 0; i < keys.length; i++) if (typeof props[keys[i]] === 'function') return Promise.reject(modelError(/^on[A-Z]/.test(keys[i]) ? 'event-handler' : 'function-prop', currentFile || scope.file, /^on[A-Z]/.test(keys[i]) ? EVENT : FUNCTION));
    return resolve(props.children, scope).then(function (children) {
      var copy = {};
      keys.forEach(function (k) { copy[k] = props[k]; });
      if (node.key !== null && node.key !== undefined) copy.key = node.key;
      return children === undefined || children === null ? h(node.type, copy) : h(node.type, copy, children);
    });
  }
  function resolve(node, scope) {
    if (node === null || node === undefined || typeof node === 'boolean') return Promise.resolve(null);
    if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return Promise.resolve(node);
    if (typeof node === 'function') return Promise.reject(modelError('function-prop', currentFile || scope.file, FUNCTION));
    if (typeof node === 'symbol') return Promise.reject(modelError('not-serializable', currentFile || scope.file, 'Symbols are not valid as a React child.'));
    if (Array.isArray(node)) return Promise.all(node.map(function (c) { return resolve(c, scope); }));
    if (typeof node.then === 'function') return Promise.resolve(node).then(function (v) { return resolve(v, scope); });
    if (!React.isValidElement(node)) return typeof node[Symbol.iterator] === 'function' ? resolve(Array.from(node), scope) : Promise.resolve(node);
    var type = node.type, props = node.props;
    if (typeof type === 'string') return hostElement(node, scope);
    if (type === React.Fragment || type === React.StrictMode || type === React.Profiler) return resolve(props.children, scope).then(function (c) { return keyed(node.key, c); });
    if (type === React.Suspense) return region(props.fallback, function (inner) { return resolve(props.children, inner); }, scope, node.key, '<Suspense>');
    if (type === Slot || type === Region) return Promise.resolve(node);
    if (isClientType(type)) return clientElement(node, scope);
    if (type && type.$$typeof === MEMO) { var p = {}; for (var k in props) p[k] = props[k]; if (node.key !== null) p.key = node.key; return resolve(h(type.type, p), scope); }
    if (type && type.$$typeof === FORWARD) return callServer(function (pp) { return type.render(pp, null); }, props, scope).then(function (out) { return resolve(out, scope).then(function (r) { return keyed(node.key, r); }); });
    if (typeof type === 'function') {
      if (type.prototype && type.prototype.isReactComponent) return Promise.reject(modelError('hook-in-server', currentFile || scope.file, HOOK('Component')));
      return callServer(type, props, scope).then(function (out) { return resolve(out, scope).then(function (r) { return keyed(node.key, r); }); });
    }
    return Promise.reject(modelError('not-modelled', currentFile || scope.file, 'The model does not render this kind of element in a Server Component (' + String(type && type.$$typeof ? type.$$typeof.toString() : typeof type) + ').'));
  }

  // ---- regions: loading.tsx, <Suspense> and not-found ---------------------------------------------------------------------
  function region(fallbackNode, content, scope, key, label) {
    var ctx = scope.ctx, id = ++regionSeq, r = { id: id, ctx: ctx, state: 'pending', node: null, fallback: null, nf: scope.nf, label: label, shown: '' };
    ctx.regions.push(r);
    var inner = { ctx: ctx, file: scope.file, nf: scope.nf };
    var done = content(inner).then(function (n) { r.state = 'done'; r.node = n; settle(r); }, function (x) { r.state = 'failed'; r.error = x; settle(r); });
    ctx.waits.push(done);
    return resolve(fallbackNode, scope).then(function (fb) { r.fallback = fb; return h(Region, { id: id, key: key === null ? undefined : key }); });
  }
  // A not-found boundary: notFound() thrown in its content renders the not-found UI (the file's, or the default 404).
  function notFoundBoundary(file, content, scope, level) {
    var ctx = scope.ctx, id = ++regionSeq, r = { id: id, ctx: ctx, state: 'done', node: null, nf: scope.nf, nfFile: file, shown: 'content' };
    ctx.nfs[level] = r;
    var inner = { ctx: ctx, file: scope.file, nf: r };
    return content(inner).then(function (n) { r.node = n; ctx.regions.push(r); return h(Region, { id: id }); }, function (x) {
      if (!isNotFound(x)) throw x;
      if (!ctx.committed) ctx.status = 404;
      return notFoundUi(file, scope).then(function (n) { r.node = n; ctx.regions.push(r); return h(Region, { id: id }); });
    });
  }
  function notFoundUi(file, scope) {
    if (file && file !== 'default') { try { return resolve(h(serverDefault(file), {}), { ctx: scope.ctx, file: file, nf: scope.nf }); } catch (x) { return Promise.reject(x); } }
    return Promise.resolve([h('title', { key: 't' }, '404: This page could not be found.'), h('h1', { key: 'h' }, '404'), h('div', { key: 'd' }, h('h2', null, 'This page could not be found.'))]);
  }
  // A region's content is ready (or failed): a committed response shows it at once; one not committed yet takes it then.
  function settle(r) {
    var ctx = r.ctx;
    if (r.state === 'failed') {
      if (isNotFound(r.error)) {
        // After the fallback was sent the status stays 200; the nearest not-found boundary above shows the 404 UI.
        var nf = r.nf;
        if (!ctx.committed) ctx.status = 404;
        if (!nf) { noted(new Error('notFound() was called outside any not-found boundary'), ''); return; }
        notFoundUi(nf.nfFile, { ctx: ctx, file: nf.nfFile, nf: nf.nf }).then(function (n) {
          nf.node = n;
          nf.state = 'done';
          if (ctx.committed && ctx === currentCtx) { var regions = regionsOf(ctx); regions[nf.id] = n; publish({ regions: regions, slots: slotsWith(ctx) }); touch(); }
        }, function (x) { noted(x, nf.nfFile); });
        return;
      }
      if (!ctx.build) noted(r.error, ctx.file);
      if (!ctx.committed) ctx.status = 500;
      return;
    }
    if (ctx.committed && ctx === currentCtx) {
      publish({ regions: regionsOf(ctx), slots: slotsWith(ctx) });
      touch();
    }
  }
  // What each region of a response shows now: its content when ready (a not-found boundary always has one), else its fallback.
  function regionsOf(ctx) {
    var regions = copyOf(store.regions);
    ctx.regions.forEach(function (r) { regions[r.id] = r.state === 'done' ? r.node : r.fallback; if (r.state === 'pending') ctx.streamed = true; });
    return regions;
  }
  function copyOf(o) { var c = {}, k; for (k in o) c[k] = o[k]; return c; }
  function slotsWith(ctx) { var s = copyOf(store.slots), k; for (k in ctx.slots) s[k] = ctx.slots[k]; return s; }

  // ---- routes, segments and a render -------------------------------------------------------------------------------------
  function splitUrl(url) {
    var hash = url.indexOf('#'), bare = hash < 0 ? url : url.slice(0, hash), q = bare.indexOf('?'), path = q < 0 ? bare : bare.slice(0, q);
    var segments = path.split('/').filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (x) { return s; } });
    return { pathname: '/' + segments.join('/'), segments: segments, search: q < 0 ? '' : bare.slice(q) };
  }
  function matchRoute(url) {
    var segments = splitUrl(url).segments, best = null;
    PLAN.routes.forEach(function (route) {
      var parts = route.levels.filter(function (l) { return l.kind !== 'root' && l.kind !== 'group'; }), params = {}, rank = [], i = 0, ok = true;
      for (var j = 0; j < parts.length && ok; j++) {
        var part = parts[j];
        if (part.kind === 'catch-all') { if (i >= segments.length) ok = false; else { params[part.param] = segments.slice(i); i = segments.length; rank.push(2); } continue; }
        if (i >= segments.length) { ok = false; break; }
        if (part.kind === 'static') { if (segments[i] !== part.name) ok = false; rank.push(0); } else { params[part.param] = segments[i]; rank.push(1); }
        i++;
      }
      if (!ok || i !== segments.length) return;
      var better = !best;
      if (best) for (var k = 0; k < Math.min(rank.length, best.rank.length); k++) if (rank[k] !== best.rank[k]) { better = rank[k] < best.rank[k]; break; }
      if (better) best = { route: route, params: params, rank: rank };
    });
    return best;
  }
  function pathOf(route, params) {
    var parts = [];
    for (var i = 0; i < route.levels.length; i++) {
      var l = route.levels[i];
      if (l.kind === 'root' || l.kind === 'group') continue;
      if (l.kind === 'static') { parts.push(l.name); continue; }
      var v = params ? params[l.param] : undefined;
      if (l.kind === 'catch-all') { if (!Array.isArray(v) || !v.length) return null; parts.push.apply(parts, v.map(function (x) { return encodeURIComponent(String(x)); })); }
      else { if (typeof v !== 'string') return null; parts.push(encodeURIComponent(v)); }
    }
    return '/' + parts.join('/');
  }
  function paramsAt(route, params, level) {
    var out = {};
    for (var i = 0; i <= level && i < route.levels.length; i++) if (route.levels[i].param && own(params, route.levels[i].param)) out[route.levels[i].param] = params[route.levels[i].param];
    return out;
  }
  function serverDefault(file) {
    var m = PLAN.modules[file] && PLAN.modules[file].client ? referencesOf(file) : moduleOf('server', file), d = m && m.default;
    if (typeof d !== 'function') throw modelError('render-error', file, file + ' has no default export (a React component).');
    return d;
  }
  // What a layout at level gets as children: the slot its segment's content goes into.
  // Its key: the segments below the layout down to the next layout (with their params' values), as Next.js keys each
  // segment's content (template.md: a segment remounts when it or its params change; search params do not remount it).
  function slotKey(levels, from, params) {
    var key = [], i;
    for (i = from + 1; i < levels.length; i++) { key.push(levels[i].dir + (levels[i].param ? '=' + JSON.stringify(params[levels[i].param]) : '')); if (levels[i].layout) return key.join('|'); }
    return key.join('|') + '|page';
  }
  // The content of the slot of the layout at level k (or of the root for k = 0): level k's loading over its not-found
  // over the next layout (whose own slot is filled the same way) or, at the last level, the page.
  function compute(route, params, search, k, ctx, nf) {
    var levels = route.levels, n = levels.length - 1, level = levels[k], scope = { ctx: ctx, file: level.layout || route.page, nf: nf || null };
    function inner(sc) {
      if (k < n) {
        var next = levels[k + 1];
        if (!next.layout) return compute(route, params, search, k + 1, ctx, sc.nf);
        var layout = serverDefault(next.layout);
        var own2 = resolve(h(layout, { children: h(Slot, { level: k + 1 }), params: settledPromise(paramsAt(route, params, k + 1)) }), { ctx: ctx, file: next.layout, nf: sc.nf });
        var deeper = compute(route, params, search, k + 1, ctx, sc.nf).then(function (x) { ctx.slots[k + 1] = { key: slotKey(levels, k + 1, params), node: x }; });
        return Promise.all([own2, deeper]).then(function (a) { return a[0]; });
      }
      var page = serverDefault(route.page), props = { params: settledPromise(paramsAt(route, params, n)), searchParams: PLAN.modules[route.page].client ? settledPromise(parsedSearch(search)) : lazySearch(search) };
      return resolve(h(page, props), { ctx: ctx, file: route.page, nf: sc.nf });
    }
    function withNotFound(sc) { return level.notFound || k === 0 ? notFoundBoundary(level.notFound || (k === 0 ? 'default' : ''), inner, sc, k) : inner(sc); }
    try {
      if (level.loading) return region(h(serverDefault(level.loading), {}), withNotFound, scope, null, level.loading);
      return withNotFound(scope);
    } catch (x) { return Promise.reject(x); }
  }
  // A navigation that renders from the slot of the layout at level from keeps the not-found boundaries above it (they
  // are the shown response's): the nearest one is where a notFound() from below still goes.
  function nfAbove(from) {
    var nfs = currentRoute && currentRoute.nfs || {};
    for (var i = from - 1; i >= 0; i--) if (nfs[i]) return nfs[i];
    return null;
  }
  function titleOf(route) {
    var title = null;
    if (!route) return title;
    route.levels.map(function (l) { return l.layout; }).concat([route.page]).forEach(function (file) {
      if (!file || PLAN.modules[file].client) return;
      var m = moduleOf('server', file);
      if (m.metadata && typeof m.metadata.title === 'string') title = m.metadata.title;
    });
    return title;
  }
  function newCtx(url, build) { return { id: ++ctxSeq, url: url, build: !!build, memo: {}, slots: {}, regions: [], nfs: {}, waits: [], status: 200, committed: false, dynamic: '', file: '', route: null, override: null }; }
  // A render of a URL from slot from down (from = -1: the root layout too). Resolves when its shell is ready.
  function render(match, url, from, ctx) {
    var search = splitUrl(url).search, root = null;
    rendering = ctx;
    var shell;
    if (!match) {
      // No route (or a param dynamicParams does not allow): the root not-found inside the root layout, a 404.
      ctx.status = 404;
      shell = notFoundUi(PLAN.root.notFound || 'default', { ctx: ctx, file: PLAN.root.notFound || PLAN.root.layout, nf: null }).then(function (n) { ctx.slots[0] = { key: 'not-found', node: n }; });
    } else {
      ctx.file = match.route.page;
      var above = from > 0 ? nfAbove(from) : null;
      shell = compute(match.route, match.params, search, Math.max(0, from), ctx, above).then(function (x) { ctx.slots[Math.max(0, from)] = { key: slotKey(match.route.levels, Math.max(0, from), match.params), node: x }; }, function (x) {
        // notFound() from the new part with no not-found boundary in it: the nearest one above shows the 404 UI.
        if (!isNotFound(x) || !above) throw x;
        ctx.status = 404;
        return notFoundUi(above.nfFile, { ctx: ctx, file: above.nfFile, nf: above.nf }).then(function (n) { ctx.override = { id: above.id, node: n }; });
      });
    }
    if (from < 0) {
      var layout = serverDefault(PLAN.root.layout);
      root = resolve(h(layout, { children: h(Slot, { level: 0 }), params: settledPromise({}) }), { ctx: ctx, file: PLAN.root.layout, nf: null }).then(function (out) { ctx.root = out; });
    }
    return Promise.all([shell, root]).then(function () { return ctx; });
  }
  // At build time a render is finished: every region's content too (a static page is whole when it is served).
  function finished(ctx) {
    var seen = 0;
    return (function more() {
      if (seen >= ctx.waits.length) return Promise.resolve(ctx);
      var batch = ctx.waits.slice(seen);
      seen = ctx.waits.length;
      return Promise.all(batch).then(more);
    })();
  }
  // The root layout's <html> and <body>: their attributes go to the frame's document; body's children (and head's) are
  // what React renders into the body.
  function rootParts(out) {
    var html = Array.isArray(out) ? out.filter(Boolean)[0] : out;
    while (html && html.type === React.Fragment && !Array.isArray(html.props.children)) html = html.props.children;
    if (!html || html.type !== 'html') throw modelError('root-layout', PLAN.root.layout, 'The root layout is required and must contain html and body tags (it returned ' + (html && typeof html.type === 'string' ? '<' + html.type + '>' : 'something else') + ').');
    var kids = [].concat(html.props.children).filter(Boolean), body = null, head = [];
    kids.forEach(function (c) { if (c && c.type === 'body') body = c; else if (c && c.type === 'head') head = head.concat(c.props.children); });
    if (!body) throw modelError('root-layout', PLAN.root.layout, 'The root layout is required and must contain html and body tags (its <html> has no <body>).');
    return { html: html.props, body: body.props, nodes: head.concat([].concat(body.props.children)).filter(function (x) { return x !== undefined && x !== null; }) };
  }
  function applyAttributes(el, props) {
    for (var k in props) {
      if (k === 'style' && props[k] && typeof props[k] === 'object') { el.removeAttribute('style'); for (var p in props[k]) el.style[p] = props[k][p]; continue; }
      if (k === 'children' || k === 'suppressHydrationWarning' || typeof props[k] === 'object' || typeof props[k] === 'function') continue;
      var name = k === 'className' ? 'class' : k;
      if (props[k] === false || props[k] === null || props[k] === undefined) el.removeAttribute(name); else el.setAttribute(name, String(props[k]));
    }
  }

  // ---- the build ---------------------------------------------------------------------------------------------------------
  function exported(route) {
    var list = [];
    route.levels.forEach(function (l) { if (l.layout) list.push(l.layout); });
    list.push(route.page);
    return list.map(function (file) { return { file: file, m: PLAN.modules[file].client ? {} : moduleOf('server', file) }; });
  }
  function buildOne(route, rr, url, params, forceStatic) {
    var ctx = newCtx(url, true);
    ctx.route = rr;
    ctx.forceStatic = !!forceStatic;
    var match = { route: route, params: params || {} };
    var work = render(match, url, -1, ctx).then(finished);
    var limit = new Promise(function (r) { realSetTimeout(function () { r('late'); }, 1500); });
    return Promise.race([work, limit]).then(function (v) {
      if (v === 'late') throw new Error('The build of ' + url + ' did not finish: in the model a build does not move the clock (a Server Component that waits on a timer cannot be prerendered here).');
      return ctx;
    }, function (x) { if (ctx.dynamic) return ctx; throw x; });
  }
  function buildRoute(route) {
    var rr = { pattern: route.pattern, kind: 'static', reasons: [], paths: [], fetched: [], logs: [] };
    report.routes.push(rr);
    var configs;
    try { configs = exported(route); } catch (x) { rr.error = x && x.message ? x.message : show(x); noted(x, route.page); return Promise.resolve(); }
    var reasons = [], forced = null, staticForced = false, dynamicParams = true, gsp = null;
    configs.forEach(function (c) {
      if (c.m.dynamic === 'force-dynamic') forced = c.file + " 匯出 dynamic = 'force-dynamic'";
      if (c.m.dynamic === 'force-static') staticForced = true;
      if (c.m.revalidate === 0 && !forced) forced = c.file + ' 匯出 revalidate = 0';
      if (typeof c.m.dynamicParams === 'boolean') dynamicParams = c.m.dynamicParams;
      if (typeof c.m.generateStaticParams === 'function') { if (c.file === route.page) gsp = c.m.generateStaticParams; else noted(modelError('not-modelled', c.file, 'generateStaticParams in a layout is not in the model: write it in the page of the dynamic route.'), c.file); }
    });
    var dynamicLevels = route.levels.filter(function (l) { return l.param; });
    if (forced) { rr.kind = 'dynamic'; rr.reasons.push(forced); return Promise.resolve(); }
    function prerender(url, params) {
      return buildOne(route, rr, url, params, staticForced).then(function (ctx) {
        if (ctx.dynamic) { rr.kind = 'dynamic'; rr.reasons = [ctx.dynamic]; rr.paths = []; return false; }
        built[url] = ctx;
        rr.paths.push({ path: url, status: ctx.status });
        return true;
      }, function (x) { rr.error = x && x.message ? x.message : show(x); noted(x, route.page); return false; });
    }
    if (!dynamicLevels.length) return prerender(route.pattern, {}).then(function (ok) { if (ok) rr.reasons.push(staticForced ? "匯出 dynamic = 'force-static'：在建置時產生" : '沒有讀取 cookies()、headers()、searchParams，fetch 也沒有 { cache: \'no-store\' }：在建置時產生'); });
    var names = dynamicLevels.map(function (l) { return '[' + (l.kind === 'catch-all' ? '...' : '') + l.param + ']'; }).join('、');
    if (!gsp) {
      if (staticForced) { rr.kind = 'ssg'; rr.dynamicParams = dynamicParams; rr.reasons.push("動態區段 " + names + " 沒有 generateStaticParams，但匯出 dynamic = 'force-static'：每個路徑在第一次造訪時產生"); return Promise.resolve(); }
      rr.kind = 'dynamic';
      rr.reasons.push('動態區段 ' + names + ' 沒有 generateStaticParams：每次請求時才產生');
      return Promise.resolve();
    }
    rendering = newCtx(route.pattern, true);
    rendering.route = rr;
    rendering.forceStatic = staticForced;
    var listed;
    try { listed = Promise.resolve(gsp({ params: {} })); } catch (x) { listed = Promise.reject(x); }
    return listed.then(function (list) {
      if (!Array.isArray(list)) { rr.kind = 'dynamic'; rr.reasons.push('generateStaticParams 沒有回傳陣列：路由改為每次請求時產生'); return; }
      rr.kind = 'ssg';
      rr.dynamicParams = dynamicParams;
      rr.reasons.push('generateStaticParams 列出 ' + list.length + ' 組參數，在建置時產生' + (dynamicParams ? '；其他參數在請求時產生（dynamicParams = true）' : '；dynamicParams = false：其他參數是 404'));
      var chain = Promise.resolve(true);
      list.forEach(function (p) {
        chain = chain.then(function (going) {
          if (!going) return false;
          var url = pathOf(route, p);
          if (!url) { noted(modelError('render-error', route.page, 'generateStaticParams returned ' + show(p) + ', which does not give every dynamic segment of ' + route.pattern + ' a value.'), route.page); return true; }
          return prerender(url, p).then(function (ok) { return ok || rr.kind !== 'dynamic'; });
        });
      });
      return chain;
    }, function (x) { if (x === BAIL || rendering.dynamic) { rr.kind = 'dynamic'; rr.reasons.push(rendering.dynamic || 'generateStaticParams'); return; } rr.error = x && x.message ? x.message : show(x); noted(x, route.page); });
  }

  // ---- responses: the first load, navigations, reloads --------------------------------------------------------------------
  function routeReport(route) { for (var i = 0; i < report.routes.length; i++) if (report.routes[i].pattern === route.pattern) return report.routes[i]; return null; }
  function absolute(url) {
    if (url.charAt(0) === '/') return url;
    if (url.indexOf('https://library.example/') === 0) return url.slice('https://library.example'.length);
    if (url.charAt(0) === '?') return store.pathname + url;
    var base = store.pathname.split('/').slice(0, -1).join('/');
    return splitUrl(base + '/' + url).pathname;
  }
  // From which slot a navigation renders again: the deepest layout the two routes share (same folders, same values).
  function sharedFrom(match) {
    if (!currentRoute || !currentRoute.match || !match) return 0;
    var a = currentRoute.match.route.levels, b = match.route.levels, j = 0;
    for (var i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i].dir !== b[i].dir) break;
      if (a[i].param && JSON.stringify(currentRoute.match.params[a[i].param]) !== JSON.stringify(match.params[b[i].param])) break;
      if (b[i].layout) j = i;
    }
    return j;
  }
  function navigate(url, how) {
    url = absolute(url);
    var path = splitUrl(url).pathname, match = matchRoute(url), rr = match ? routeReport(match.route) : null;
    if (match && rr && rr.kind === 'ssg' && rr.dynamicParams === false && !built[path]) match = null;
    var from = how === 'load' || !mounted || !currentRoute ? -1 : match && currentRoute.match ? sharedFrom(match) : 0;
    if (how === 'refresh' && from >= 0 && match) from = sharedFrom(match);
    var ctx;
    if (match && built[path] && !splitUrl(url).search && how !== 'refresh-dynamic') {
      ctx = built[path];
      var copy = newCtx(url, false);
      copy.status = ctx.status; copy.root = ctx.root; copy.slots = ctx.slots; copy.regions = ctx.regions; copy.nfs = ctx.nfs; copy.prebuilt = true;
      ctx = copy;
      currentCtx = ctx;
      queueTurn(function () { commit(ctx, match, url, from, how); });
      return Promise.resolve();
    }
    ctx = newCtx(url, false);
    currentCtx = ctx;
    var work;
    try { work = render(match, url, from, ctx); } catch (x) { work = Promise.reject(x); }
    return work.then(function () { queueTurn(function () { commit(ctx, match, url, from, how); }); }, function (x) {
      if (ctx !== currentCtx) return;
      noted(x, ctx.file);
      ctx.status = isNotFound(x) ? 404 : 500;
      report.visits.push({ url: url, status: ctx.status });
      report.url = url;
      touch();
    });
  }
  function commit(ctx, match, url, from, how) {
    if (ctx !== currentCtx) return;
    ctx.committed = true;
    var change = { url: url, pathname: splitUrl(url).pathname, params: match ? match.params : {} };
    var slots = {}, k;
    for (k in store.slots) if (from >= 0 && Number(k) < from) slots[k] = store.slots[k];
    for (k in ctx.slots) if (from < 0 || Number(k) >= from) slots[k] = ctx.slots[k];
    change.slots = slots;
    change.regions = regionsOf(ctx);
    if (ctx.override) change.regions[ctx.override.id] = ctx.override.node;
    if (from < 0) {
      var parts;
      try { parts = rootParts(ctx.root); } catch (x) { noted(x, PLAN.root.layout); ctx.status = 500; report.visits.push({ url: url, status: 500 }); touch(); return; }
      applyAttributes(document.documentElement, parts.html);
      applyAttributes(document.body, parts.body);
      // A reload mounts everything anew (a browser's reload keeps no state).
      change.root = h(React.Fragment, { key: 'load' + ctx.id }, parts.nodes);
    }
    var nfs = {};
    if (from >= 0 && currentRoute && currentRoute.nfs) for (k in currentRoute.nfs) if (Number(k) < from) nfs[k] = currentRoute.nfs[k];
    for (k in ctx.nfs) nfs[k] = ctx.nfs[k];
    currentRoute = { match: match, url: url, nfs: nfs };
    if (how === 'push' || how === 'load') { history = history.slice(0, at + 1); history.push(url); at = history.length - 1; }
    else if (how === 'replace') history[at] = url;
    publish(change);
    // W14b: a full page load starts at the top of the page, as a browser's does.
    if (how === 'load') window.scrollTo(0, 0);
    var title = titleOf(match && match.route);
    if (title !== null) document.title = title;
    report.url = url;
    report.visits.push({ url: url, status: ctx.status });
    touch();
  }
  // The end of a turn of the clock: responses whose shell is ready are committed, then React renders them.
  function queueTurn(fn) {
    turns.push(fn);
    if (!turnTimer) turnTimer = realSetTimeout(runTurns, 0);
  }
  function runTurns() {
    turnTimer = 0;
    var list = turns;
    turns = [];
    list.forEach(function (fn) { try { fn(); } catch (x) { noted(x, ''); } });
    return list.length > 0;
  }
  var reactTick = tick, reactFramed = framed, reactSettled = settled;
  function flushed() { return runTurns() ? reactTick() : undefined; }
  tick = function () { return reactTick().then(flushed); };
  framed = function () { return reactFramed().then(flushed); };
  settled = function () { return reactSettled().then(flushed); };

  // ---- boot, actions, checks and reports --------------------------------------------------------------------------------
  function copyReport() { return JSON.parse(JSON.stringify(report)); }
  function boot() {
    React = load('react');
    h = React.createElement;
    if (PLAN.errors.length) {
      PLAN.errors.forEach(function (e) { noted(modelError(e.rule, e.file, e.message), e.file); });
      report.building = false;
      touch();
      return Promise.resolve();
    }
    var chain = Promise.resolve();
    PLAN.routes.forEach(function (route) { chain = chain.then(function () { return buildRoute(route); }); });
    return chain.then(function () {
      report.building = false;
      rendering = null;
      load('react-dom/client').createRoot(document.body).render(h(Root));
      mounted = true;
      navigate(PLAN.url, 'load');
    });
  }
  var plainStart = start, plainAct = act, plainCheck = check, plainPost = post;
  start = function () { boot().then(plainStart, function (x) { noted(x, ''); report.building = false; plainStart(); }); };
  act = function (s) {
    if (!s || s.do !== 'navigate') return plainAct(s);
    if (!mounted) return Promise.resolve({ ok: false, error: 'not-next' });
    navigate(String(s.path), 'push');
    return acted().then(function () { return { ok: true }; });
  };
  check = function (s) {
    if (s && (s.check === 'route' || s.check === 'client' || s.check === 'model-error')) return { ok: false, error: 'outside', next: copyReport() };
    if (s && s.check === 'next-report') return { ok: true, next: copyReport() };
    return plainCheck(s);
  };
  post = function (kind, extra) {
    var message = {}, k;
    for (k in extra || {}) message[k] = extra[k];
    message.next = report;
    message.requests = requests.map(function (r) {
      var o = { method: r.method, path: r.path, body: r.body, status: r.status };
      if (r.stream) o.stream = { chunks: r.stream.chunks, state: r.stream.state };
      if (r.side) o.side = r.side;
      return o;
    });
    plainPost(kind, message);
  };
  // W14b: a plain <a href> to a path of the app is a full page load of that URL, as in a browser. The harness takes every
  // link's default action away (it records the link); whether the page itself prevented it is told by counting the calls
  // of preventDefault after the harness's own (a listener on window runs before the harness's on document). Links with a
  // target, a download attribute or a modifier key, links to another site and #fragments stay recorded only.
  window.addEventListener('click', function (e) {
    var calls = 0, plain = e.preventDefault;
    e.preventDefault = function () { calls++; return plain.call(e); };
    e.liPreventions = function () { return calls; };
  }, true);
  document.addEventListener('click', function (e) {
    if (!mounted || e.liLink || typeof e.liPreventions !== 'function' || e.liPreventions() > 1) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download') || (a.getAttribute('target') && a.getAttribute('target') !== '_self')) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || external(href)) return;
    navigate(href, 'load');
  });
  // The address bar of the lesson page's preview: a reload at a URL, as typing it in a browser's address bar.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.li !== NONCE || e.source !== window.parent || d.kind !== 'next-load' || !mounted) return;
    navigate(String(d.url || '/'), 'load');
  });
})();
`;

/** The Next part as one line (comment lines dropped, the rest joined), like the harness: it adds no line to the document. */
export const HARNESS_NEXT = NEXT_SOURCE.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
export const NEXT_PLAN_AT = '__LI_NEXT_PLAN__';

/** The Next part of a page's frame: the part with the page's plan in it (as JSON that no value can close a script with). */
export function nextPart(plan: NextPlan): string {
  const data = { ...plan, clientOnly: { react: CLIENT_ONLY_REACT, navigation: CLIENT_ONLY_NAVIGATION } };
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
  return HARNESS_NEXT.replace(NEXT_PLAN_AT, () => json);
}
