'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { Check, CircleDashed, Play, RotateCcw, X } from 'lucide-react';
import { Highlighted } from '@/components/highlighted';
import type { HlLines } from '@/lib/highlight/kinds';
import { runInFrame } from '@/lib/webcode/frame';
import { pageAddress, whenKnown } from '@/lib/webcode/frame-page';
import { describeAction, fileKinds, isWebCheck, mergeFiles, treeLines, webDocument, tsFailureMessage, TS_UNAVAILABLE_MESSAGE, WEB_FILE_LABELS, WEB_FILE_NAMES, WEB_LIMITS, WEB_SANDBOX, WEB_VIEWPORT,
  type TsCompiler, type WebBuild, type WebCheck, type WebExample, type WebExercise, type WebFileKind, type WebFiles, type WebFilesPart, type WebModulesLoader, type WebNextSupport, type WebReport, type WebRunner, type WebSetup, type WebStateTarget, type WebStored, type WebTestSupport, type WebVerdict, type WebViewport } from '@/lib/webcode/lesson';
import { askTurn, outsideChecks, useCheckInTurn } from '@/lib/webcode/turns';
import type { TsDiagnostic } from '@/lib/webcode/typescript';
import { compileLazily, loadModulesLazily } from '@/lib/webcode/typescript-lazy';
import { HydrationGate, LoadingGate } from './hydration-gate';
import { shownText } from './pre-text';
import { Rich } from './rich';
import { alone, PartFailed } from './part-boundary';
import type { StateSwitcherProps } from './webcode-states';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './webcode-lesson.module.css';

/*
 * WEB-0 web-code capability (src/lib/webcode/lesson.ts). An example is a page: its files as code, and the page itself
 * running in a sandboxed frame in this browser (scripts and forms allowed; no access to this site, no network), with
 * the DOM the browser built shown as an outline, the console's output, and where a link or a form would have gone.
 * The learner can edit an example's files and run it again. An exercise adds the files to complete and Check, which
 * loads the edited page into a fresh off-screen frame of a fixed size and runs the listed steps there, so a result does
 * not depend on the size of this screen or on what was clicked in the preview. Nothing is sent anywhere. Nothing here
 * animates, so there is nothing to reduce for prefers-reduced-motion (a page's own CSS sees the reader's setting).
 */

/** W12: `modules` are the highlighted module files, by name. */
export type WebTokens = Partial<Record<WebFileKind, HlLines>> & { modules?: Record<string, HlLines> };

/** A file as code (highlighted on the server), named the way the lesson refers to it. */
function FileCode({ name, text, tokens, note }: { name: string; text: string; tokens?: HlLines; note?: string }) {
  const lines = text.split('\n');
  return <figure className={styles.file}>
    <figcaption>{name}{note ? `（${note}）` : ''}</figcaption>
    <pre className={styles.code}><code>{lines.map((line, i) => <span key={i}>{i > 0 && '\n'}<Highlighted text={line} pieces={tokens?.[i]}/></span>)}</code></pre>
  </figure>;
}

const noSubscription = () => () => {};
/** False while the server renders and during hydration, true in the browser afterwards. */
const useInBrowser = () => useSyncExternalStore(noSubscription, () => true, () => false);

/**
 * The page running in its frame, and what the frame reports about it. `files` changes only when the learner runs the
 * page (never per keystroke), and each run gets a new frame with its own nonce. The frame is made in the browser only:
 * its document carries the harness, which there is no reason to send with the lesson's HTML.
 */
/** W14: how a streamed answer went. */
const STREAM = { open: '傳送中', done: '已完成', error: '中斷', cancelled: '已取消' };
/** The two ends are about as long: one follows the other while a page loads, and a line more or less moves what is below. */
const workerText = (w: WebReport['worker']) => !w.active && !w.waiting && !w.installing ? '尚未註冊'
  : `${w.active === 'activated' ? '已啟用' : w.active === 'activating' ? '啟用中' : w.installing ? '安裝中' : '已安裝'}${w.active && w.waiting ? '；有新版本已安裝、等待中' : w.active && w.installing ? '；新版本安裝中' : ''}${w.controlling ? '；已控制這個頁面' : '；尚未控制這個頁面'}`;
/*
 * FE-5: a page with test files runs them in its frame, and its tests click and type there. Which frames may run beside
 * each other is in lib/webcode/turns.ts; when the turn of a preview with tests ends, the focus goes back to the control
 * the learner last used, should its tests have taken it (a check's frame gives it back itself, see lib/webcode/frame.ts).
 */
let lastFocus: HTMLElement | null = null, trackingFocus = false;
function trackFocus() {
  if (trackingFocus || typeof document === 'undefined') return;
  trackingFocus = true;
  document.addEventListener('focusin', event => { const t = event.target; if (t instanceof HTMLElement && t.tagName !== 'IFRAME') lastFocus = t; }, true);
}
/** The focus is in `frame` (its tests took it): back to the control the learner last used. */
function giveFocusBack(frame: HTMLIFrameElement | null) {
  if (frame && document.activeElement === frame && lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
}
/** W17: the preview's state switcher (webcode-states.tsx), a chunk of its own that only a page listing `states` loads. */
const StateSwitcher = dynamic(() => import('./webcode-states').then(m => m.StateSwitcher, () => StatesFailed));
/** PART-FAILURE: the preview waits for the switcher's part of the harness. Without the switcher it goes on with none. */
function StatesFailed({ onPart }: StateSwitcherProps) {
  useEffect(() => onPart({ part: harness => harness }), [onPart]);
  return <PartFailed/>;
}
/*
 * STEADY-REQUESTS: the requests a page made. One that asks its server again and again adds a line at every poll, for as
 * long as it is open: its list has one height from the first line and scrolls inside, so nothing below it moves. The
 * newest line is in view unless the learner has scrolled up. The browser takes some 0.2 s to scroll after a key or the wheel,
 * and a line can come meanwhile:
 * - What counts is the way the learner goes, not where the list is at that moment. The first step up is 1 px or less, so a list on
 *   the way up can still be at its end by its place. (It also moves up by itself, from past its end: when it got shorter, and when
 *   Safari lets it past its end and it comes back. That is not the learner's way.)
 * - To set the place while the browser is scrolling moves the place it is going to as well: Home then stopped a line or more from the
 *   top. So the list waits until the browser is done (`scrollend`; a browser without it, Safari before 26.2, does not wait).
 */
const asksAgain = (files: WebFiles, setup?: WebSetup) => !!setup?.api?.length && [files.js, files.ts, ...Object.values(files.modules ?? {})].some(code => /\bsetInterval\s*\(/.test(code ?? ''));
const tellsItsEnd = () => 'onscrollend' in window;
function keepAtEnd(list: HTMLElement, now: { follow: boolean; top: number; moving: boolean }) {
  if (!now.follow || now.moving) return;
  list.scrollTop = list.scrollHeight; now.top = list.scrollTop;
}
function Requests({ title, requests, steady }: { title: string; requests: WebReport['requests']; steady: boolean }) {
  const box = useRef<HTMLDivElement>(null), at = useRef({ follow: true, top: 0, moving: false });
  useLayoutEffect(() => { if (box.current) keepAtEnd(box.current, at.current); }, [requests.length]);
  const list = <ol className={styles.requests} aria-label={`${title}：網路請求`}>
    {requests.map((r, i) => <li key={i} data-status={r.status}>{r.side && '伺服器 '}<code>{r.method} {r.path}</code> → {r.status === 0 ? '等待回應…' : r.status === -2 ? '已取消' : r.status < 0 ? '連線失敗' : r.status}{r.stream && `（串流 ${r.stream.chunks} 段，${STREAM[r.stream.state]}）`}</li>)}
  </ol>;
  return steady ? <div ref={box} className={styles.steady} tabIndex={0} role="region" aria-label={`${title}：請求紀錄，可以捲動`}
    onKeyDown={e => {
      const list = e.currentTarget, top = list.scrollTop, now = at.current;
      if (e.key === 'End') {
        now.follow = true;
        if (!tellsItsEnd() || list.scrollHeight - list.clientHeight - top <= 1) return;
        now.moving = true;
        setTimeout(() => { if (list.scrollTop === top) { now.moving = false; keepAtEnd(list, now); } }, 300); // The browser did not scroll.
      }
      else if (['Home', 'PageUp', 'ArrowUp'].includes(e.key) && top > 0) now.follow = false;
    }}
    onScroll={e => {
      const { scrollTop: top, scrollHeight, clientHeight } = e.currentTarget, end = scrollHeight - clientHeight, now = at.current, shorter = now.top > end;
      if (end - top <= 1 && (top > now.top || shorter)) now.follow = true; else if (top < now.top) now.follow = false;
      if (top !== now.top && !shorter) now.moving = tellsItsEnd();
      now.top = top;
    }}
    onScrollEnd={e => { at.current.moving = false; keepAtEnd(e.currentTarget, at.current); }}>{list}</div> : list;
}
/** In the place of a run's nonce: a check has the page, and the preview is made when it has ended. */
const HELD = 'held';
/**
 * W18: `live`: a page shown with a design panel. Its harness gets the live style sheet part (`part`), and each time the
 * panel's CSS changes it is posted to the frame, which puts it in place of style.css: no reload (and once the frame has
 * loaded, the CSS of that moment, should it have changed while the frame loaded).
 * W17: `states`: the preview has a state switcher; its chunk hands over the frame's states part (after the live one), and
 * the frame is made once it has.
 */
function LivePage({ files, title, height, run, setup, widths, compile, modules: load, live, states }: { files: WebFiles; title: string; height?: number; run: number; setup?: WebSetup; widths?: number[]; compile: TsCompiler; modules: WebModulesLoader; live?: { part: (harness: string) => string; css: string }; states?: WebStateTarget[] }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const inBrowser = useInBrowser();
  // W11: a script.ts is checked and transpiled first (by the compiler in a worker, loaded the first time one is needed);
  // the frame gets the resulting JavaScript. The page runs even when the compiler found mistakes: they are listed, and
  // transpiling does not wait for them. Each run asks again, so an edited file is checked as edited.
  // W12: a page's modules likewise, by the module support (loaded the first time a page has modules), which builds them.
  // W13: a page with test files also gets the test support from it (the frame runs the tests; its panel shows them).
  // W14: and a Next app page the Next support (its panel); the setup tells whether the page's server streams.
  const source = files.ts, modules = files.modules;
  const [built, setBuilt] = useState<{ source?: string; modules?: Record<string, string>; run: number; outcome?: { diagnostics: TsDiagnostic[]; js?: string; build?: WebBuild; tests?: WebTestSupport; next?: WebNextSupport }; failed?: string }>();
  useEffect(() => {
    if (source === undefined && modules === undefined) return;
    let current = true, drop: (() => void) | undefined;
    // Showing the answer builds the page's document: not beside a check (turns.ts).
    const take = (answer: Pick<NonNullable<typeof built>, 'outcome' | 'failed'>) => { if (current) drop = outsideChecks(() => setBuilt({ source, modules, run, ...answer })); };
    (modules !== undefined ? load().then(m => m.prepare(modules, [], setup)) : compile(source!, [])).then(outcome => take({ outcome }), (x: unknown) => take({ failed: tsFailureMessage(x) ?? TS_UNAVAILABLE_MESSAGE }));
    return () => { current = false; drop?.(); };
  }, [source, modules, run, compile, load, setup]);
  const answered = (source !== undefined || modules !== undefined) && !!built && built.source === source && built.modules === modules && built.run === run;
  const outcome = answered ? built!.outcome : undefined;
  const pageFiles = useMemo(() => {
    if (source === undefined) return modules === undefined || outcome ? files : null;
    if (!outcome) return null;
    const rest: WebFiles = { ...files, js: outcome.js };
    delete rest.ts;
    return rest;
  }, [files, source, modules, outcome]);
  // A frame is believed by being the frame (event.source); the nonce only tells this run's document from the last one's.
  const [reported, setReported] = useState<{ nonce: string; report: WebReport; sw?: string }>();
  // W4: what the page stored is still there when it is run again, as it would be after a reload; the lesson's setup is
  // the first visit's state. `cleared` counts the times the learner emptied it (each is a fresh frame too).
  // W10: so are its caches and its service worker: a second run is a second visit, with the worker of the first in
  // control; when sw.js was edited in between, that worker is the older version and the edited file a new one. A
  // version that was still waiting when the page was run again is still not the active one: the older worker is.
  const [carried, setCarried] = useState<{ run: number; cleared: number; stored?: WebStored; kept?: Record<string, Record<string, string>>; worker?: string }>({ run, cleared: 0 });
  const lastWorker = useRef<string | undefined>(undefined);
  if (carried.run !== run) setCarried({ run, cleared: carried.cleared, stored: reported?.report.storage ?? carried.stored, kept: reported?.report.kept ?? carried.kept,
    worker: reported ? (reported.report.worker.active !== 'activated' ? undefined : reported.report.worker.version !== 'previous' ? reported.sw
      : carried.worker ?? (setup?.worker && typeof setup.worker === 'object' ? setup.worker.previous : undefined)) : carried.worker });
  const nonce = `${useId().replace(/[^a-zA-Z0-9]/g, '')}r${run}c${carried.cleared}`;
  const [forcing, setForcing] = useState<{ part: (harness: string) => string }>();
  const livePart = live?.part, waiting = !!states && !forcing;
  const part = useMemo(() => forcing && states ? (harness: string) => forcing.part(livePart ? livePart(harness) : harness) : livePart, [forcing, states, livePart]);
  const html = useMemo(() => !pageFiles || waiting ? '' : webDocument(pageFiles, nonce, true, { ...setup, ...(carried.stored ? { storage: carried.stored.local, cookies: carried.stored.cookies } : {}),
    ...(carried.kept ? { caches: carried.kept } : {}), ...(carried.worker !== undefined && files.sw !== undefined ? { worker: carried.worker === files.sw ? true as const : { previous: carried.worker } } : {}) }, outcome?.build, part),
    [pageFiles, waiting, outcome?.build, files.sw, nonce, setup, carried.stored, carried.kept, carried.worker, part]);
  useLayoutEffect(() => { lastWorker.current = files.sw; }, [files.sw, nonce]);
  // The frame is made when its turn begins (turns.ts): at once, unless a check runs or, for a page with tests, another
  // page's tests do. A check takes away a frame that is still loading (HELD); it is made anew afterwards. A layout effect, so
  // that a frame with nothing to wait for is there at the first paint, as before.
  // WEBKIT-PREVIEW: where `srcdoc` hides a page's errors the frame is filled another way; known at once anywhere else.
  const [asAddress, setAsAddress] = useState<boolean>();
  useLayoutEffect(() => whenKnown(setAsAddress), []);
  const page = useMemo((): [string, string] => asAddress ? ['src', pageAddress(html)] : ['srcdoc', html], [asAddress, html]);
  const ready = !!pageFiles && !waiting && asAddress !== undefined, testing = !!outcome?.tests;
  const [turn, setTurn] = useState<string>();
  const endTurn = useRef<(() => void) | null>(null);
  useEffect(trackFocus, []);
  useLayoutEffect(() => {
    if (!ready) return;
    let shown = true;
    const end = askTurn(testing ? 'tests' : 'page', () => setTurn(nonce), { over: () => { if (shown && testing) giveFocusBack(frame.current); }, held: () => setTurn(HELD) });
    endTurn.current = end;
    return () => { shown = false; endTurn.current = null; end(); };
  }, [ready, testing, nonce]);
  // A layout effect: the listener is in place before the browser starts loading the frame.
  useLayoutEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as (WebReport & { li?: string }) | null;
      if (event.source !== frame.current?.contentWindow || !data || data.li !== nonce) return;
      setReported({ nonce, sw: lastWorker.current, report: { console: data.console, tree: data.tree, height: data.height, navigations: data.navigations, submissions: data.submissions, title: data.title, standards: data.standards,
        requests: data.requests ?? [], storage: data.storage ?? { local: {}, session: {}, cookies: {} },
        worker: data.worker ?? { active: '', waiting: false, installing: false, next: '', controlling: false, offline: false, version: '' }, caches: data.caches ?? {}, kept: data.kept, tests: data.tests, next: data.next } });
      // The page has loaded and, where it has tests, run them (before its first report): its turn is over.
      if (data.tests || !testing) endTurn.current?.();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [nonce, testing]);
  // PREVIEW-START (P1-58): the frame comes into the page empty and closed (its sandbox is in the element below), is laid out, and
  // only then is given its page, so that the page finds it at its size from its first script on. Chrome runs a sandboxed
  // frame in a process of its own; with its page from the start it began at 0 x 0 there, and MOB04's slider never moved.
  const framed = inBrowser && ready && turn === nonce;
  useLayoutEffect(() => {
    if (!framed || !frame.current) return;
    void frame.current.offsetWidth;
    frame.current.setAttribute(...page);
  }, [framed, nonce, page]);
  const report = reported?.nonce === nonce ? reported.report : undefined;
  // W18: the panel's CSS, posted once per change (and once when this frame first reports).
  const css = live?.css, loaded = !!report;
  useEffect(() => { if (loaded && css !== undefined) frame.current?.contentWindow?.postMessage({ li: nonce, kind: 'css', css }, '*'); }, [loaded, css, nonce]);
  const Tests = outcome?.tests?.Panel, Next = outcome?.next?.Panel;
  // RWD-0: a preview at a chosen viewport width. The frame is that wide and drawn smaller when its column is narrower,
  // so the page inside really is laid out at the chosen width (its media queries see it).
  const [width, setWidth] = useState<number | undefined>(widths?.[0]);
  const room = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  useLayoutEffect(() => {
    const el = room.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(entries => setAvailable(entries[0].contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // The chosen width is the page's viewport: the frame's border is drawn outside it (content-box, two more pixels).
  const scale = width && available ? Math.min(1, available / (width + 2)) : 1;
  const shownHeight = height ?? Math.min(WEB_LIMITS.maxHeight, Math.max(WEB_LIMITS.minHeight, (report?.height ?? 120) + 2));
  const link = report?.navigations.at(-1), sent = report?.submissions.at(-1);
  const stored: [string, string, string][] = report ? [...Object.entries(report.storage.local).map(([k, v]): [string, string, string] => ['localStorage', k, v]),
    ...Object.entries(report.storage.session).map(([k, v]): [string, string, string] => ['sessionStorage', k, v]), ...Object.entries(report.storage.cookies).map(([k, v]): [string, string, string] => ['Cookie', k, v])] : [];
  return <div className={styles.place} data-web-preview><div className={styles.live}>
    <figure className={styles.preview}>
      <figcaption>瀏覽器裡的結果{report?.title ? <span className={styles.pageTitle}>分頁標題：{report.title}</span> : null}</figcaption>
      {widths && <div className={styles.widths} role="group" aria-label={`${title}：預覽寬度`}>
        {widths.map(w => <button key={w} type="button" aria-pressed={width === w} onClick={() => setWidth(w)}>{w}px</button>)}
        <button type="button" aria-pressed={width === undefined} onClick={() => setWidth(undefined)}>填滿欄位</button>
        {width !== undefined && <span className={styles.note}>頁面寬 {width}px{scale < 1 ? `，縮小成 ${Math.round(scale * 100)}% 顯示` : ''}</span>}
      </div>}
      {states && <LoadingGate><StateSwitcher targets={states} title={title} frame={frame} nonce={nonce} loaded={loaded} onPart={setForcing}/></LoadingGate>}
      {/* The room's height from its own width, in the styles: right before the scripts have run too (CLICK-LOST-B). */}
      <div ref={room} className={styles.room} style={width ? { aspectRatio: `${width + 2} / ${shownHeight}`, maxHeight: shownHeight } : undefined}>
        {framed ? <iframe key={nonce} ref={frame} className={styles.frame} title={`${title}：頁面預覽`} sandbox={WEB_SANDBOX}
          style={width ? { boxSizing: 'content-box', height: shownHeight - 2, width, transform: `scale(${scale})`, transformOrigin: '0 0', transitionProperty: 'none' } : { height: shownHeight }}/>
          : <div className={styles.frame} style={{ height: shownHeight }}>{ready && turn === HELD && <p className={styles.held}>正在檢查答案，這個預覽先暫停，檢查完會自動載入。</p>}</div>}
      </div>
    </figure>
    {(source !== undefined || modules !== undefined) && <figure className={styles.file}>
      {/* W12: on a module page each diagnostic names its module (file, line, column, code and the compiler's message). */}
      <figcaption>TypeScript 編譯器的檢查（{modules ? '頁面的模組' : <code>script.ts</code>}；頁面執行的是轉譯出來的 JavaScript）</figcaption>
      <div className={styles.diagnostics} role="status" aria-label={`${title}：型別檢查`}>
        {answered && !outcome ? <p>{(built?.failed ?? TS_UNAVAILABLE_MESSAGE).replace('這次沒有檢查', '頁面沒有執行').replace('再試一次', '再按「執行」')}</p>
          /* As long as 「沒有型別錯誤。」, so that the answer takes as many lines and the page below stays where it is. */
          : !outcome ? <p>正在檢查型別…</p>
          : outcome.diagnostics.length === 0 ? <p>沒有型別錯誤。</p>
          : <ol>{outcome.diagnostics.map((d, i) => <li key={i}>{d.file && <><code>{d.file}</code> </>}{d.line > 0 ? `第 ${d.line} 行第 ${d.column} 個字：` : ''}<code>TS{d.code}</code> {d.message}</li>)}</ol>}
      </div>
    </figure>}
    {Tests && <Tests title={title} report={report}/>}
    {Next && <Next title={title} report={report} send={m => frame.current?.contentWindow?.postMessage({ ...m, li: nonce }, '*')}/>}
    <div aria-live="polite">
      {link && <p className={styles.note}>連結「{link.text || link.href}」會前往 <code>{link.href}</code>{link.target ? `（target="${link.target}"）` : ''}；預覽不會離開這一頁。</p>}
      {sent && <p className={styles.note}>表單送出了（{sent.method.toUpperCase()}{sent.action ? ` ${sent.action}` : ''}）：{sent.data.length ? sent.data.map(([k, v]) => `${k}=${v}`).join('、') : '沒有任何欄位資料'}；預覽不會真的送出。</p>}
    </div>
    {report && report.requests.length > 0 && <figure className={styles.file}>
      <figcaption>網路請求（由課程模擬的伺服器回應，沒有真的連線）</figcaption>
      <Requests title={title} requests={report.requests} steady={asksAgain(files, setup)}/>
    </figure>}
    {stored.length > 0 && <figure className={styles.file}>
      <figcaption>儲存的資料（只在這個預覽裡，重新執行後仍然保留）</figcaption>
      <ul className={styles.requests} aria-label={`${title}：儲存的資料`}>
        {stored.map(([area, key, value]) => <li key={`${area} ${key}`}><code>{area}</code> <code>{key}</code> = <code>{shownText(value)}</code></li>)}
      </ul>
      <div className={base.vizControls}>
        <button type="button" onClick={() => setCarried(c => ({ ...c, cleared: c.cleared + 1, stored: { local: {}, session: {}, cookies: {} } }))}>清除儲存的資料並重新載入</button>
      </div>
    </figure>}
    {report && (files.sw !== undefined || Object.keys(report.caches).length > 0) && <figure className={styles.file}>
      <figcaption>Service Worker 與快取（由課程模擬，只在這個預覽裡；重新執行等於再造訪一次）</figcaption>
      <ul className={styles.requests} aria-label={`${title}：Service Worker 與快取`} aria-live="polite">
        <li>Service Worker：{workerText(report.worker)}</li>
        <li>網路：{report.worker.offline ? '離線（每個請求都會失敗）' : '連線中'}</li>
        {Object.entries(report.caches).map(([name, paths]) => <li key={name}>快取 <code>{name}</code>：{paths.length ? paths.map(path => <code key={path}>{path}</code>).reduce<React.ReactNode[]>((all, c, i) => i ? [...all, '、', c] : [c], []) : '空的'}</li>)}
        {Object.keys(report.caches).length === 0 && <li>快取：還沒有任何快取</li>}
      </ul>
      <div className={base.vizControls}>
        <button type="button" aria-pressed={report.worker.offline} onClick={() => frame.current?.contentWindow?.postMessage({ li: nonce, kind: 'network', online: report.worker.offline }, '*')}>{report.worker.offline ? '恢復網路連線' : '切斷網路連線'}</button>
        {/* Back to the page's own first state: nothing at all, or what the lesson says an earlier visit left. */}
        <button type="button" onClick={() => setCarried(c => ({ run: c.run, cleared: c.cleared + 1, stored: c.stored }))}>{setup?.worker || setup?.caches ? '回到一開始的狀態並重新載入' : '移除 Service Worker 與快取並重新載入'}</button>
      </div>
    </figure>}
    {report && report.console.length > 0 && <figure className={styles.file}>
      <figcaption>主控台（console）</figcaption>
      <div className={styles.console} role="log" aria-label={`${title}：主控台輸出`}>
        {report.console.map((l, i) => <div key={i} data-kind={l.kind}>{l.kind === 'error' ? '✕ ' : l.kind === 'warn' ? '⚠ ' : ''}{shownText(l.text) || ' '}</div>)}
      </div>
    </figure>}
    <details className={styles.dom}>
      <summary>瀏覽器建立的 DOM 樹</summary>
      {report ? <pre className={styles.tree}>{shownText(treeLines(report.tree).join('\n'))}</pre> : <p className={styles.note}>頁面載入後會顯示。</p>}
      {/* A srcdoc frame is always in standards mode, so the note is about the file opened on its own. */}
      {report && !report.standards && <p className={styles.note}>這份文件沒有 <code>&lt;!DOCTYPE html&gt;</code>：直接用瀏覽器開啟這樣的檔案時，會以相容模式（quirks mode）顯示；這裡的預覽一律是標準模式。</p>}
    </details>
  </div><div className={styles.ruler} data-kept><div className={styles.kept}/></div></div>;
}

/**
 * A labelled editor for one file. The Tab key keeps moving focus (no keyboard trap); indentation is typed with spaces.
 * W12: a module's editor is named by its file (App.tsx), what it is (TSX) beside it.
 */
function Editor({ id, name, kind, label, value, onChange }: { id: string; name: string; kind: string; label: string; value: string; onChange: (text: string) => void }) {
  return <div className={styles.editor}>
    <label htmlFor={id}>{name}<span className={styles.kind}>{kind}</span></label>
    <textarea id={id} value={value} onChange={e => onChange(e.target.value)} rows={Math.min(22, Math.max(6, value.split('\n').length + 1))} maxLength={WEB_LIMITS.file}
      spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" aria-label={label}/>
  </div>;
}

/** W12: what a module is, by its extension (beside its editor's name). */
const MODULE_KINDS: Record<string, string> = { ts: 'TypeScript', tsx: 'TSX', js: 'JavaScript', jsx: 'JSX' };
/** W12: a part's modules as code, by name, in the order the lesson gives them (after the page's other files). */
const moduleCode = (files: WebFilesPart, tokens?: WebTokens, note?: string) => Object.entries(files.modules ?? {}).map(([name, text]) =>
  <FileCode key={name} name={name} text={text} tokens={tokens?.modules?.[name]} note={note}/>);
/** W12: an editor per module, named by its file (`計數器：App.tsx`). */
function ModuleEditors({ id, title, files, onChange }: { id: string; title: string; files: WebFilesPart; onChange: (name: string, text: string) => void }) {
  return Object.entries(files.modules ?? {}).map(([name, text]) =>
    <Editor key={name} id={`${id}-module-${name.replace(/[^\w-]/g, '_')}`} name={name} kind={MODULE_KINDS[name.slice(name.lastIndexOf('.') + 1)]} label={`${title}：${name}`} value={text} onChange={t => onChange(name, t)}/>);
}

/**
 * UI-0 (W18): a page or exercise with a design (a panel, or a challenge) is shown by the design view, a chunk of its own
 * (webcode-controls.tsx) that only the lessons with one load; every other page and exercise is shown as before. The view
 * is handed what it shares with this module (the shell: the preview, the editors, the list of checks…) instead of
 * importing it: a lazy chunk that imports a module of the lesson page makes the bundler move that module out of the
 * page's chunks into one more, shared chunk.
 */
const WebDesignView = alone(dynamic(() => import('./webcode-controls').then(m => m.WebDesignView)));

export function WebExampleView(props: { example: WebExample; tokens?: WebTokens; compile?: TsCompiler; modules?: WebModulesLoader }) {
  return props.example.design ? <WebDesignView {...props} shell={WEB_DESIGN_SHELL}/> : <WebFilesExampleView {...props}/>;
}
function WebFilesExampleView({ example, tokens, compile = compileLazily, modules = loadModulesLazily }: { example: WebExample; tokens?: WebTokens; compile?: TsCompiler; modules?: WebModulesLoader }) {
  const id = useId();
  const kinds = fileKinds(example.files);
  const [edited, setEdited] = useState<WebFilesPart>(example.files);
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState<WebFiles>(example.files);
  const changed = kinds.some(k => edited[k] !== example.files[k]) || edited.modules !== example.files.modules;
  const facts = example.observe.filter(isWebCheck);
  return <div className={base.example} data-web-example={example.id}>
    <h3>{example.title}</h3>
    <p className={base.muted}><Rich text={example.description}/></p>
    <div className={styles.split}>
      <div className={styles.files}>{kinds.map(k => <FileCode key={k} name={WEB_FILE_NAMES[k]} text={example.files[k]!} tokens={tokens?.[k]}/>)}{moduleCode(example.files, tokens)}</div>
      <LivePage files={shown} title={example.title} height={example.height} run={run} setup={example.setup} widths={example.widths} compile={compile} modules={modules} states={example.states}/>
    </div>
    <details className={styles.facts}>
      <summary>這個頁面在瀏覽器裡的事實（{facts.length}）</summary>
      <ul>{facts.map((f, i) => <li key={i}><Rich text={f.label}/></li>)}</ul>
      <p className={styles.note}>以上每一項都由自動測試在真實的瀏覽器（Chromium）裡對原本的範例驗證過。</p>
    </details>
    <details className={styles.tryIt}>
      <summary>動手改這個範例</summary>
      <LoadingGate>
      {kinds.map(k => <Editor key={k} id={`${id}-${k}`} name={WEB_FILE_NAMES[k]} kind={WEB_FILE_LABELS[k]} label={`${example.title}：${WEB_FILE_LABELS[k]}`} value={edited[k] ?? ''} onChange={text => setEdited(f => ({ ...f, [k]: text }))}/>)}
      <ModuleEditors id={id} title={example.title} files={edited} onChange={(name, text) => setEdited(f => ({ ...f, modules: { ...f.modules, [name]: text } }))}/>
      <div className={base.vizControls}>
        <button type="button" className={base.primaryButton} onClick={() => { setShown(mergeFiles(undefined, edited)); setRun(n => n + 1); }}><Play size={14} aria-hidden/>執行</button>
        <button type="button" disabled={!changed && shown === example.files} onClick={() => { setEdited(example.files); setShown(example.files); setRun(n => n + 1); }}><RotateCcw size={14} aria-hidden/>還原</button>
      </div>
      </LoadingGate>
      <p className={styles.note}>修改只存在這個頁面；按「執行」後，上方的預覽、主控台與 DOM 樹會換成你改過的版本。</p>
    </details>
  </div>;
}

type ExerciseProps = { exercise: WebExercise; tokens?: WebTokens; run?: WebRunner; compile?: TsCompiler; modules?: WebModulesLoader };
export function WebExerciseBox(props: ExerciseProps) {
  return props.exercise.design ? <WebDesignView {...props} shell={WEB_DESIGN_SHELL}/> : <WebFilesExerciseBox {...props}/>;
}
/** An exercise answered in its files' editors. W18: `tag` marks each check (the design view's challenge: its category). */
function WebFilesExerciseBox({ exercise, tokens, run = runInFrame, compile = compileLazily, modules = loadModulesLazily, tag }: ExerciseProps & { tag?: (step: WebCheck) => ReactNode }) {
  const id = useId();
  const editable = fileKinds(exercise.starter), fixed = fileKinds(exercise.fixed ?? {});
  const [edited, setEdited] = useState<WebFilesPart>(exercise.starter);
  const [shown, setShown] = useState<WebFiles>(() => mergeFiles(exercise.fixed, exercise.starter));
  const [runs, setRuns] = useState(0);
  const [verdict, setVerdict] = useState<WebVerdict>();
  const [announce, setAnnounce] = useState('');
  const latest = useRef(edited), shows = useRef(0), turn = useCheckInTurn(), busy = turn.busy;
  const viewport = exercise.viewport ?? WEB_VIEWPORT;

  function change(edit: WebFilesPart) {
    // The answer being checked is not the learner's any more.
    turn.cancel();
    latest.current = { ...latest.current, ...edit };
    setEdited(latest.current);
    setVerdict(undefined);
    setAnnounce('');
  }
  /** W12: one module edited (the others as they are). */
  function changeModule(name: string, text: string) {
    change({ modules: { ...latest.current.modules, [name]: text } });
  }
  function show(files: WebFilesPart) {
    shows.current++;
    setShown(mergeFiles(exercise.fixed, files));
    setRuns(n => n + 1);
  }
  async function check() {
    if (busy) return;
    setAnnounce(''); setVerdict(undefined);
    const answer = latest.current, before = shows.current, result = await turn.check(exercise, answer, run);
    // Stopped by an edit or 「重設」, or the press came while a check ran.
    if (!result) return;
    setVerdict(result);
    // The preview would have to wait for the check, so it keeps showing its page until then, and shows the checked one
    // now, unless the learner has run or reset the page since.
    if (shows.current === before) show(answer);
  }
  function reset() {
    turn.cancel();
    latest.current = exercise.starter;
    setEdited(exercise.starter); setVerdict(undefined);
    show(exercise.starter);
    setAnnounce('已重設：檔案回到練習開始時的內容。');
  }

  return <div className={activities.builder} data-web-exercise={exercise.id}>
    <HydrationGate>
    {(fixed.length > 0 || exercise.fixed?.modules) && <div className={styles.files}>{fixed.map(k => <FileCode key={k} name={WEB_FILE_NAMES[k]} text={exercise.fixed![k]!} tokens={tokens?.[k]} note="固定，不能修改"/>)}{moduleCode(exercise.fixed ?? {}, tokens, '固定，不能修改')}</div>}
    {editable.map(k => <Editor key={k} id={`${id}-${k}`} name={WEB_FILE_NAMES[k]} kind={WEB_FILE_LABELS[k]} label={`${exercise.title}：${WEB_FILE_LABELS[k]}`} value={edited[k] ?? ''} onChange={text => change({ [k]: text })}/>)}
    <ModuleEditors id={id} title={exercise.title} files={edited} onChange={changeModule}/>
    <div className={base.vizControls}>
      <button type="button" onClick={() => show(latest.current)}><Play size={14} aria-hidden/>執行</button>
      {/* aria-disabled, not disabled: a disabled button would drop the keyboard focus to the page while the check runs. */}
      <button type="button" className={base.primaryButton} onClick={check} aria-disabled={busy || undefined}><Check size={14} aria-hidden/>{busy ? '檢查中…' : '檢查'}</button>
      <button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>重設</button>
    </div>
    <LivePage files={shown} title={exercise.title} height={exercise.height} run={runs} setup={exercise.setup} widths={exercise.widths} compile={compile} modules={modules} states={exercise.states}/>
    <ExerciseSteps id={id} exercise={exercise} verdict={verdict} viewport={viewport} what="你目前的檔案" tag={tag}/>
    </HydrationGate>
    <ExerciseVerdict announce={announce} verdict={verdict}/>
  </div>;
}

/** One result: passed, failed, or not finished (its page ran out of time, or could not be run), which is neither. */
type Outcome = { ok: boolean; unfinished?: true };
const resultWord = (r: Outcome) => r.unfinished ? '沒有檢查完' : r.ok ? '通過' : '未通過';
const okOf = (r: Outcome | undefined) => r && !r.unfinished ? r.ok : undefined;
const resultIcon = (r: Outcome | undefined) => !r ? null : r.unfinished ? <CircleDashed size={14} aria-hidden/> : r.ok ? <Check size={14} aria-hidden/> : <X size={14} aria-hidden/>;

/**
 * The steps Check runs, listed before it is pressed, and each check's result beside it once it has run (the variants:
 * pass or fail only). W18: `what` is what Check loads (the files, or the panel's CSS); `tag` marks each check.
 */
function ExerciseSteps({ id, exercise, verdict, viewport, what, tag, children }: { id: string; exercise: WebExercise; verdict?: WebVerdict; viewport: WebViewport; what: string; tag?: (step: WebCheck) => ReactNode; children?: ReactNode }) {
  let checkIndex = -1;
  return <div className={styles.steps}>
    <h4 id={`${id}-steps`}>檢查的步驟</h4>
    <p className={styles.note}>「檢查」會把{what}載入一份全新的頁面（寬 {viewport.width}px、高 {viewport.height}px），依序做下面的事，只看結果，不看寫法。</p>
    {children}
    <ol aria-labelledby={`${id}-steps`}>{exercise.steps.map((step, i) => {
      if (!isWebCheck(step)) return <li key={i} data-step="action"><span>操作：<Rich text={describeAction(step)}/></span></li>;
      const result = verdict?.results[++checkIndex];
      return <li key={i} data-step="check" data-ok={okOf(result)}>
        {resultIcon(result)}
        <span>{result ? `${resultWord(result)}：` : '檢查：'}{tag?.(step)}<Rich text={step.label}/>{result && !result.ok && result.message ? <span className={styles.found}>　<Rich text={result.message}/></span> : null}</span>
      </li>;
    })}</ol>
    {(exercise.variants?.length ?? 0) > 0 && <ul className={styles.hidden}>{exercise.variants!.map((v, i) => {
      const result = verdict?.hidden[i];
      return <li key={v.title} data-ok={okOf(result)}>
        {resultIcon(result)}
        <span>{result ? `${resultWord(result)}：` : ''}隱藏的檢查：換一份頁面資料（{v.title}）再做一次，只顯示通過與否。{result?.message ? <span className={styles.found}>　{result.message}</span> : null}</span>
      </li>;
    })}</ul>}
  </div>;
}
/** What Check and Reset said: a polite live region (the verdict, a reset, an error the check page logged). */
function ExerciseVerdict({ announce, verdict }: { announce: string; verdict?: WebVerdict }) {
  const all: Outcome[] = verdict ? [...verdict.results, ...verdict.hidden] : [];
  const unfinished = all.filter(r => r.unfinished).length, failed = all.filter(r => !r.ok && !r.unfinished).length;
  return <div aria-live="polite">
    {announce && <p className={styles.note}>{announce}</p>}
    {verdict && <p className={activities.verdict} data-ok={verdict.ok || failed > 0 ? verdict.ok : undefined}>{verdict.ok ? <><Check size={16} aria-hidden/>全部通過。</>
      : failed > 0 ? <><X size={16} aria-hidden/>{`還沒通過：${failed} 項未通過${unfinished ? `，${unfinished} 項沒有檢查完` : ''}。`}</>
      : <><CircleDashed size={16} aria-hidden/>{`沒有檢查完：${unfinished} 項還沒有結果，不算通過。`}</>}</p>}
    {verdict && verdict.console.some(l => l.kind === 'error') && <p className={styles.note}>檢查用的頁面在主控台有錯誤：<code>{verdict.console.find(l => l.kind === 'error')!.text}</code></p>}
  </div>;
}

/** A reference solution's files, as code. */
export function WebSolution({ exercise, tokens }: { exercise: WebExercise; tokens?: WebTokens }) {
  return <div className={styles.files}>{fileKinds(exercise.solution).map(k => <FileCode key={k} name={WEB_FILE_NAMES[k]} text={exercise.solution[k]!} tokens={tokens?.[k]}/>)}{moduleCode(exercise.solution, tokens)}</div>;
}

/** W18: what the design view shares with this module (see WebDesignView above), with the runners' defaults. */
export const WEB_DESIGN_SHELL = { LivePage, Editor, FileCode, ExerciseSteps, ExerciseVerdict, WebFilesExerciseBox, styles, run: runInFrame, compile: compileLazily, modules: loadModulesLazily };
export type WebDesignShell = typeof WEB_DESIGN_SHELL;
