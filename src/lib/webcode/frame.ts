import { DESIGN_UNAVAILABLE, WEB_LIMITS, WEB_SANDBOX, webDocument, withDesignChecks, withStateSteps, withTypeScript, type WebDesignLoader, type WebRun, type WebRunner } from './lesson';
import { pageAddress, whenKnown } from './frame-page';
import { frameScale, scaledDocument } from './frame-scale';
import { compileLazily, loadModulesLazily } from './typescript-lazy';

/*
 * WEB-0: runs a page's steps in a browser. The page is loaded into a fresh sandboxed frame of the check's viewport,
 * kept invisible (RWD-3: inside the window, not off-screen: a browser does not update the rendering of a frame that is
 * out of sight, and a picture's source or an image's sizes would then stay as they were when the page loaded); when its harness reports ready the steps are sent, and the frame is removed when the results come
 * back or the time runs out. A fresh frame per run means a check never sees what the learner did in the preview.
 */
/** The page is `srcdoc`, or `src` where that would hide its errors (frame-page.ts). */
export interface FrameJob { sandbox: string; srcdoc?: string; src?: string; nonce: string; steps: unknown[]; width: number; height: number; timeoutMs: number; signal?: AbortSignal }

/**
 * Self-contained on purpose (no reference to anything outside its body): the tests run this same function inside
 * Chromium from its source text, so the path a learner's check takes is the path the tests verify.
 */
export function runFrameJob(job: FrameJob): Promise<WebRun> {
  return new Promise(function (resolve, reject) {
    if (job.signal && job.signal.aborted) { reject(new Error('cancelled')); return; }
    const frame = document.createElement('iframe');
    const focused = document.activeElement as HTMLElement | null;
    let timer = 0;
    function done() {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      if (job.signal) job.signal.removeEventListener('abort', cancel);
      // FIX-FOCUS: a page keeps its focus in the frame (focus-frame.ts). Should it have taken the window's all the same,
      // that goes back to where the learner was; a learner who has moved on since the check began stays where they are.
      const taken = document.activeElement === frame;
      if (frame.parentNode) frame.parentNode.removeChild(frame);
      if (taken && focused && focused.isConnected && typeof focused.focus === 'function') focused.focus({ preventScroll: true });
    }
    function cancel() { done(); reject(new Error('cancelled')); }
    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (event.source !== frame.contentWindow || !data || data.li !== job.nonce) return;
      if (data.kind === 'ready') frame.contentWindow!.postMessage({ li: job.nonce, kind: 'run', steps: job.steps, size: [job.width, job.height] }, '*');
      // RWD-0: a resize step asks for another viewport; the frame goes on when it sees the new size itself.
      else if (data.kind === 'resize' && data.width >= 240 && data.width <= 1600) {
        frame.style.width = data.width + 'px';
        if (data.height >= 200 && data.height <= 1200) frame.style.height = data.height + 'px';
        void frame.offsetWidth;
      }
      else if (data.kind === 'result') {
        done();
        resolve({ results: data.results, console: data.console, tree: data.tree, height: data.height, navigations: data.navigations,
          submissions: data.submissions, title: data.title, standards: data.standards, requests: data.requests, storage: data.storage, worker: data.worker, caches: data.caches });
      }
    }
    frame.setAttribute('sandbox', job.sandbox);
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.title = 'check';
    // Not opacity 0: Chrome then draws the frame about twice a second only, and what waits for a drawing (an image's file
    // chosen for a new width) came after the check had looked. At 0.001 it shows as little, and is drawn like any other.
    // No transition or animation may apply to the frame itself: a rule of the site for every element (shortened transitions
    // for reduced motion) would otherwise delay each change of its size.
    frame.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;border:0;opacity:0.001;pointer-events:none;background:#fff;color-scheme:light;transition-property:none;animation-name:none;box-sizing:content-box;width:' + job.width + 'px;height:' + job.height + 'px';
    window.addEventListener('message', onMessage);
    if (job.signal) job.signal.addEventListener('abort', cancel);
    timer = window.setTimeout(function () { done(); reject(new Error('timeout')); }, job.timeoutMs);
    // PREVIEW-START (P1-58): the frame goes into the page empty, its sandbox already set; it is laid out; and only then it is
    // given its page. Chrome runs a sandboxed frame in a process of its own, and one that came with its page began at 0 x 0
    // there: a page that measures itself when it starts (MOB04's slider) got 0. UI-0b: nor does a page that is not rendering
    // (a hidden or background tab) lay the frame out by itself, and the first check after a load would find nothing drawn.
    document.body.appendChild(frame);
    void frame.offsetWidth;
    if (job.src) frame.src = job.src; else frame.srcdoc = job.srcdoc || '';
  });
}

/** A nonce for one frame: its harness only answers, and is only believed, with it. */
export function newNonce(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** The runner the lesson page uses: the learner's own browser. */
const frameRunner: WebRunner = async ({ files, steps, viewport, setup, build, design, signal }) => {
  const asAddress = await new Promise<boolean>(resolve => { whenKnown(resolve); });
  const nonce = newNonce(), page = webDocument(files, nonce, false, setup, build, design);
  // P1-57: where the lesson's page is zoomed, the check's page is not. (WebKit, whose pages go in by address, cannot do it.)
  const scale = asAddress ? undefined : frameScale();
  return runFrameJob({ sandbox: WEB_SANDBOX, ...(asAddress ? { src: pageAddress(page) } : { srcdoc: scale ? scaledDocument(page, viewport, scale) : page }), nonce, steps, width: viewport.width, height: viewport.height, timeoutMs: WEB_LIMITS.timeoutMs, signal });
};
/** UI-0 (W15, W16): the design support (design-frame.ts with design.ts), a chunk loaded the first time a page has design steps. */
const loadDesignLazily: WebDesignLoader = () => import('./design-frame').then(m => m.withDesign, () => { throw new Error(DESIGN_UNAVAILABLE); });
/** UI-0 (W17): the states support (states-frame.ts), a chunk loaded the first time a page has a `state` step. */
const loadStatesLazily: WebDesignLoader = () => import('./states-frame').then(m => m.withStates, () => { throw new Error(DESIGN_UNAVAILABLE); });
/**
 * W11: a page with a script.ts is checked and transpiled first, by the compiler in this browser's worker. W12: and a page's modules.
 * UI-0: a run with design steps measures in the frame and is judged here (design.ts). W17: a run with a `state` step
 * forces the states in the frame (inside the design wrapper, so that its part goes in after the design checks' part).
 */
export const runInFrame: WebRunner = withDesignChecks(withStateSteps(withTypeScript(frameRunner, compileLazily, loadModulesLazily), loadStatesLazily), loadDesignLazily);
