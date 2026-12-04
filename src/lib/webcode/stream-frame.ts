/*
 * W14 (FE-4, docs/curriculum/WEB0_WEB_CODE_CAPABILITY.md §3 `api`): streamed answers from the pretend server, for FE14
 * 「串流 UI 與 AI 介面」. A route of a page's setup may give `stream: [{ text | bytes | error, delay? }, …]` instead of a
 * body: the response arrives with the first piece, and `response.body` is a real ReadableStream of the frame (so
 * `getReader()`, `for await … of`, `pipeThrough(new TextDecoderStream())` and `tee()` are the browser's own) into which
 * each piece is enqueued as UTF-8 bytes at its time on the page's clock (the virtual clock in a check: no real waiting).
 *
 * The frame part (below) is inserted into the harness of a module page whose setup streams (modules-frame.ts), after the
 * module part, and only there: every other page's document is as it was. It wraps the harness's network function
 * (`netFetch`, which the page's fetch and sw.js reach), and `post`, so that each request in the reports says how its
 * stream went (`stream: { chunks, state }`).
 *
 *   - `{ error: true }` (the last piece) is a dropped connection: the pending and every later read() rejects with
 *     TypeError('network error') (Chromium's words for a body that broke off). As the first piece, fetch itself rejects
 *     (TypeError('Failed to fetch')), as when the connection drops before the response.
 *   - An AbortSignal: before the response, fetch rejects with the signal's reason (as W13 made it); after it, the pending
 *     and every later read() reject with the reason, and no further piece is sent; `reader.cancel()` likewise stops it.
 *   - `response.text()` and `json()` read the whole stream (rejecting when it breaks off); they and getReader() take the
 *     body once, as a browser does (a second reader is a TypeError: the stream is locked).
 *   - React waits for nothing here: a stream that is still open schedules no work, so the harness's settle step (which
 *     waits for React's tasks) does not wait on it; a check after a wait sees exactly the pieces delivered by then.
 */
const STREAM_SOURCE = String.raw`
(function () {
  var plainNet = netFetch, plainPost = post, STATES = { open: 1, done: 1, error: 1, cancelled: 1 };
  function routeOf(method, path, pathname) {
    var routes = SETUP.api || [];
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      if (String(r.method || 'GET').toUpperCase() === method && (r.path === path || (r.path.indexOf('?') < 0 && r.path === pathname))) return r;
    }
    return null;
  }
  function bytesOf(piece) { return piece.bytes ? new Uint8Array(piece.bytes) : new TextEncoder().encode(String(piece.text)); }
  function joined(parts) {
    var size = 0, at = 0, all, i;
    for (i = 0; i < parts.length; i++) size += parts[i].length;
    all = new Uint8Array(size);
    for (i = 0; i < parts.length; i++) { all.set(parts[i], at); at += parts[i].length; }
    return all;
  }
  // A response whose body is the stream: what a real one has, with text() and json() reading the stream to its end.
  function streamed(status, headers, url, body) {
    var res = { status: status, ok: status >= 200 && status <= 299, statusText: '', url: url, redirected: false, type: 'basic', headers: new Headers(headers) };
    var taken = false;
    function readAll() {
      if (taken || body.locked) return Promise.reject(new TypeError('body stream already read'));
      taken = true;
      var reader = body.getReader(), parts = [];
      return (function more() { return reader.read().then(function (r) { if (r.done) return joined(parts); parts.push(r.value); return more(); }); })();
    }
    Object.defineProperty(res, 'body', { get: function () { return body; } });
    Object.defineProperty(res, 'bodyUsed', { get: function () { return taken || body.locked; } });
    res.text = function () { return readAll().then(function (b) { return new TextDecoder().decode(b); }); };
    res.json = function () { return res.text().then(function (t) { return JSON.parse(t); }); };
    res.arrayBuffer = function () { return readAll().then(function (b) { return b.buffer; }); };
    res.clone = function () {
      if (taken || body.locked) throw new TypeError('Response body is already used');
      var pair = body.tee();
      body = pair[0];
      return streamed(status, headers, url, pair[1]);
    };
    return res;
  }
  function stopped(signal) { return signal.reason !== undefined ? signal.reason : new DOMException('signal is aborted without reason', 'AbortError'); }
  netFetch = function (input, init) {
    var url = typeof input === 'string' ? input : input && input.url ? input.url : String(input), parsed;
    var method = String((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase();
    var signal = (init && init.signal) || (input && typeof input === 'object' && input.signal) || null;
    try { parsed = new URL(url, 'https://library.example/'); } catch (x) { return plainNet(input, init); }
    var route = routeOf(method, parsed.pathname + parsed.search, parsed.pathname);
    // Everything that is not a streamed answer (an unknown address, no network, a signal already aborted, a GET with a
    // body) is the harness's, as before.
    if (!route || !route.stream || offline || (signal && signal.aborted) || ((method === 'GET' || method === 'HEAD') && init && init.body !== undefined && init.body !== null)) return plainNet(input, init);
    var entry = { method: method, path: parsed.pathname + parsed.search, body: init && init.body !== undefined && init.body !== null ? String(init.body) : '', status: 0 };
    var info = { chunks: 0, state: 'open' }, pieces = route.stream, status = route.status || 200;
    Object.defineProperty(entry, 'stream', { value: info, enumerable: false });
    requests.push(entry);
    touch();
    var headers = { 'Content-Type': 'text/plain; charset=utf-8' }, k;
    if (route.headers) for (k in route.headers) headers[k] = route.headers[k];
    return new Promise(function (resolve, reject) {
      var controller = null, timer = 0, at = 0, answered = false, over = false;
      var body = new ReadableStream({ start: function (c) { controller = c; }, cancel: function () { if (!over) end('cancelled'); } });
      var response = streamed(status, headers, parsed.href, body);
      function end(state) {
        over = true;
        info.state = STATES[state] ? state : 'error';
        window.clearTimeout(timer);
        if (signal && signal.removeEventListener) signal.removeEventListener('abort', onAbort);
        touch();
      }
      function onAbort() {
        if (over) return;
        if (!answered) { end('cancelled'); entry.status = -2; touch(); reject(stopped(signal)); return; }
        end('cancelled');
        try { controller.error(stopped(signal)); } catch (x) { void x; }
      }
      if (signal && signal.addEventListener) signal.addEventListener('abort', onAbort);
      function next() {
        if (at >= pieces.length) { end('done'); controller.close(); return; }
        var piece = pieces[at++];
        timer = window.setTimeout(function () {
          if (over) return;
          if (piece.error && !answered) { end('error'); entry.status = -1; touch(); reject(new TypeError('Failed to fetch')); return; }
          if (!answered) { answered = true; entry.status = status; resolve(response); }
          if (piece.error) { end('error'); controller.error(new TypeError('network error')); return; }
          controller.enqueue(bytesOf(piece));
          info.chunks++;
          touch();
          next();
        }, typeof piece.delay === 'number' ? piece.delay : 100);
      }
      next();
    });
  };
  // The requests in each report say how a stream went; W14's Next part adds the side, which this keeps.
  post = function (kind, extra) {
    var message = {}, k;
    for (k in extra || {}) message[k] = extra[k];
    message.requests = requests.map(function (r) {
      var o = { method: r.method, path: r.path, body: r.body, status: r.status };
      if (r.stream) o.stream = { chunks: r.stream.chunks, state: r.stream.state };
      if (r.side) o.side = r.side;
      return o;
    });
    plainPost(kind, message);
  };
})();
`;
/** The stream part as one line (comment lines dropped, the rest joined), like the harness: it adds no line to the document. */
export const HARNESS_STREAM = STREAM_SOURCE.split('\n').filter(line => !/^\s*\/\//.test(line)).map(line => line.trim()).filter(Boolean).join(' ');
