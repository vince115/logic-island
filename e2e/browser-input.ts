import { test, expect, type ConsoleMessage, type Locator, type Page } from '@playwright/test';

/*
 * Cross-browser input for the E2E specs (docs/planning/CROSS_BROWSER_ACCEPTANCE.md §6). playwright.config.ts runs every
 * spec on Chromium; the acceptance matrix (§3) runs the course specs on WebKit and Firefox in an isolated copy. Each
 * helper keeps one meaning in every engine. When an engine has no way to do what a test means (a key event for a Chinese
 * character, a DevTools-protocol call), the helper says so instead of quietly doing something weaker: the caller either
 * records the gap as an annotation (`keyboard-not-covered`, `engine-noise`), which the report lists for each test, or
 * skips the test with the reason (`chromiumOnly`). On Chromium nothing changes: the same key events as before, no filter.
 */

/** The engine a page runs in: 'chromium', 'webkit' or 'firefox'. */
export const engineOf = (page: Page) => page.context().browser()?.browserType().name() ?? 'unknown';

/**
 * Returns once the page is as it is drawn: after two frames, and as long as a transition is on its way up to four more.
 * Under reduced motion (as these tests run) globals.css gives every element a 0.01 ms transition of every property, so a
 * style that has just changed, or a stylesheet that has just arrived, shows its old values for a frame or more: text
 * enlarged a moment ago still has its old size, and the first page of a fresh WebKit has the browser's own 3 px border
 * around <html>. Nobody sees that; a test that reads at once does. Two frames were not always enough: on a lesson loaded a
 * moment ago the new size came with the third in 27 of 60 loads (Chromium, 2026-12-16). Not "until every transition has
 * ended": Firefox starts some again in each frame, for ever, though the sizes are right after two.
 */
export const drawn = (page: Page) => page.evaluate(async () => {
  for (let frame = 0; frame < 2 || (frame < 6 && document.getAnimations().some(a => a instanceof CSSTransition)); frame++) await new Promise(next => requestAnimationFrame(next));
});

/**
 * Adds a style sheet to the page and returns once the page is drawn with it. Not page.addStyleTag: while that waits, it
 * takes every console error that names the Content Security Policy for its own and throws, so on a lesson whose example
 * logs a blocked picture on purpose (MOB13) it gave up at random. Here the page says whether it took the sheet: one that
 * its policy blocks has none.
 */
export async function addStyle(page: Page, css: string) {
  const taken = await page.evaluate(css => { const style = document.createElement('style'); style.textContent = css; document.head.append(style); return style.sheet !== null; }, css);
  expect(taken, 'the page took the style sheet').toBe(true);
  await drawn(page);
}

/** Printable characters of the US layout: Playwright's own keyboard sends these as real key events in every engine. */
const US_PRINTABLE = /^[\x20-\x7e]$/;

/**
 * Types text as key presses into the focused element. A focused select picks the option whose name starts with what is
 * typed (type-ahead) without opening its menu. Chromium: every character as a key event through the DevTools protocol, so
 * Chinese option names work too. WebKit and Firefox: Playwright's keyboard, which sends key events (keydown, keypress,
 * input) only for the US layout and inserts any other character as text without a key event, which a select ignores.
 * So for text with such a character it sends nothing and returns false: the caller decides what that step becomes and
 * records that it was not keyboard input (`notKeyboard`). Returns true when every character went in as a key event.
 */
export async function typeKeys(page: Page, text: string): Promise<boolean> {
  if (engineOf(page) === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    for (const ch of text) {
      const space = ch === ' ' ? { code: 'Space', windowsVirtualKeyCode: 32 } : {};
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch, ...space });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, ...space });
    }
    await cdp.detach();
    return true;
  }
  if (![...text].every(ch => US_PRINTABLE.test(ch))) return false;
  for (const ch of text) await page.keyboard.press(ch === ' ' ? 'Space' : ch);
  return true;
}

/** Records, on the running test, a step that was not done with the keyboard in this engine, and why. */
export function notKeyboard(page: Page, step: string) {
  test.info().annotations.push({ type: 'keyboard-not-covered', description: `${engineOf(page)}: ${step}` });
}

/** Records, on the running test, a check that was not made in this engine because the tool for it is missing, and why. */
export function notCovered(page: Page, check: string) {
  test.info().annotations.push({ type: 'not-covered', description: `${engineOf(page)}: ${check}` });
}

/**
 * WebKit and Firefox keep what was typed into a select for 1 s after its last key, also after the select has lost focus,
 * so keys typed into the same select within that second join the earlier ones and find no option (CROSS_BROWSER_ACCEPTANCE
 * §7.5: SA08 picked 「1」 right after 「1」 in WebKit; SA14 「else」 right after another guard, in WebKit and Firefox).
 * Chromium starts afresh when the select loses focus. So outside Chromium a pick waits until a second has passed since
 * keys were last typed into that select element (one select can change its name, such as a multiplicity menu named
 * after the class chosen); nothing else waits. No page state shows when that second ends, so this is a timed wait. The
 * times are kept in the page, in a WeakMap of its own on window, by the page's clock; the site's DOM is not touched.
 */
const TYPE_AHEAD_MS = 1_100;
const keysTypedAgo = (select: Locator) => select.evaluate(el => {
  const at = (window as unknown as { e2eTypeAhead?: WeakMap<Element, number> }).e2eTypeAhead?.get(el);
  return at === undefined ? null : performance.now() - at;
});
const keysTyped = (select: Locator) => select.evaluate(el => {
  const w = window as unknown as { e2eTypeAhead?: WeakMap<Element, number> };
  (w.e2eTypeAhead ??= new WeakMap()).set(el, performance.now());
});

/**
 * Focuses a control once it can be used. An exercise and a quiz are disabled until the page has hydrated (HydrationGate,
 * #204); click and fill wait for that, focus does not: the control does not take the focus, and the keys that follow go
 * to the top of the page (WEB02 on GitHub, 2026-12-12).
 */
export async function focusReady(control: Locator) {
  await expect(control).toBeEnabled({ timeout: 30_000 });
  await control.focus();
}

/**
 * WebKit does not count a space as part of a type-ahead: on macOS the key opens the system's menu, outside the page, where
 * Playwright's keys do not reach; a person goes on with the arrow keys and Return (done on CLD08 in the system's WebKit,
 * 2026-12-14, TESTING_STATUS). So typing picks an option only with what comes before the first space. This follows WebKit's
 * search for those letters: the first one looks from the option after the chosen one, round the end, and each further one
 * from where it is. True when that ends on another option than `value`: 「Cloud Run functions」 from an empty choice
 * stays on 「Cloud DNS」. Chromium and Firefox count the space.
 */
const behindASpace = (select: Locator, typed: string, value: string) => select.evaluate((el, { word, value }) => {
  const { options, selectedIndex } = el as HTMLSelectElement; let at = selectedIndex;
  for (let n = 1; n <= word.length; n++) for (let k = n === 1 ? 1 : 0; k < options.length + 1; k++) {
    const i = (at + k) % options.length;
    if (!options[i].disabled && options[i].text.toLowerCase().startsWith(word.slice(0, n))) { at = i; break; }
  }
  return options[at]?.value !== value;
}, { word: typed.split(' ')[0].toLowerCase(), value });

/**
 * Picks `value` in a focused select by typing `typed` (type-ahead). Where the engine has no key events for those
 * characters (see typeKeys), or typing cannot tell the option from an earlier one (behindASpace), it sets the value with
 * selectOption instead and records `keyboard-not-covered`, so the rest of the test still runs and the report shows that
 * this pick was not keyboard input.
 */
export async function pickByTyping(page: Page, select: Locator, typed: string, value: string) {
  await focusReady(select);
  if (engineOf(page) === 'webkit' && typed.includes(' ') && [...typed].every(ch => US_PRINTABLE.test(ch)) && await behindASpace(select, typed, value)) {
    notKeyboard(page, `type-ahead 「${typed}」 in a select (the letters before the space pick another option, and the space opens the system's menu), set with selectOption`);
    await select.selectOption(value);
    return;
  }
  const timed = engineOf(page) !== 'chromium', ago = timed ? await keysTypedAgo(select) : null;
  if (ago !== null && ago < TYPE_AHEAD_MS) await page.waitForTimeout(TYPE_AHEAD_MS - ago);
  if (await typeKeys(page, typed)) {
    if (timed) await keysTyped(select);
    return;
  }
  notKeyboard(page, `type-ahead 「${typed}」 in a select (no key events for these characters), set with selectOption`);
  await select.selectOption(value);
}

/** Skips the test outside Chromium when what it checks needs a Chromium-only tool, and says which tool. */
export function chromiumOnly(page: Page, tool: string) {
  test.skip(engineOf(page) !== 'chromium', `測試工具只支援 Chromium：${tool}`);
}

type Noise = { why: string; kind: 'console' | 'pageerror'; text: (host: string) => RegExp; from?: string; navigating?: true };
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * Errors an engine reports about itself rather than about the site, per engine: the exact messages measured on Production
 * with Playwright 1.64.1's WebKit (CROSS_BROWSER_ACCEPTANCE §6.2). Each rule names the kind (console message or uncaught
 * error), the text and, for console messages, the URL it is logged from ('' = no URL: WebKit logs what a sandboxed preview
 * frame does without one, where Chromium says about:srcdoc). A rule marked `navigating` holds only while the page is
 * leaving for another document (trackNavigation): the same text on a settled page, such as a chunk that really failed to
 * load, still fails. Chromium has none. Anything else stays an error the guard fails on; what a rule drops is recorded as
 * `engine-noise` on the test, so the report shows every message that was let by.
 */
const ENGINE_NOISE: Partial<Record<string, readonly Noise[]>> = {
  webkit: [
    {
      why: 'a navigation cuts off a same-origin RSC prefetch still in flight; WebKit rejects the fetch as an access-control failure',
      kind: 'pageerror',
      text: host => new RegExp(`^Fetch API cannot load https?:\\s?/{1,2}${escape(host)}/\\S*[?&]_rsc=\\S+ due to access control checks\\.$`),
      navigating: true,
    },
    {
      why: "a navigation cuts off the old page's script chunk while it loads; WebKit reports the cancelled load as an access-control failure",
      kind: 'console',
      text: host => new RegExp(`^Cannot load https?://${escape(host)}/_next/static/immutable/chunks/[\\w.-]+\\.js due to access control checks\\.$`),
      from: '',
      navigating: true,
    },
    {
      why: "a navigation cuts off the old page's worker script while it loads (uncaught, from new Worker); same report as a chunk",
      kind: 'pageerror',
      text: host => new RegExp(`^Cannot load https?:\\s?/{1,2}${escape(host)}/_next/static/immutable/chunks/turbopack-worker-[\\w.-]+\\.js due to access control checks\\.$`),
      navigating: true,
    },
    {
      why: "a sandboxed web-code preview's own Content Security Policy blocks its example image or media (Chromium: about:srcdoc)",
      kind: 'console',
      text: host => new RegExp(`^Refused to load https?://${escape(host)}/\\S+ because it does not appear in the (img|media)-src directive of the Content Security Policy\\.$`),
      from: '',
    },
    {
      why: "WebKit's own media-control icon in a sandboxed preview (an opaque origin, blob:null)",
      kind: 'console',
      text: () => /^Button failed to load, iconName = [a-z-]+-placard, layoutTraits = \[[^\]]*\], src = blob:null\/[0-9a-f-]+$/,
      from: '',
    },
  ],
};

const navigating = new WeakMap<Page, boolean>();

/**
 * Follows the page's own navigations for the ENGINE_NOISE rules that hold only during one: from a main-frame navigation
 * request until the new document's load event (Production, 2 × 318 lessons in WebKit: every such message came 1–692 ms
 * after the next page.goto started and before it returned). Call it where the console guard is set up, before the test
 * navigates; on a page it was not called for, those rules never apply, so their messages fail the guard.
 */
export function trackNavigation(page: Page) {
  if (navigating.has(page)) return;
  navigating.set(page, false);
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigating.set(page, true);
  });
  page.on('load', () => navigating.set(page, false));
}

/**
 * True when an error is a known engine message in this page's engine (see ENGINE_NOISE); records it on the test.
 * `from` is the URL a console message was logged from (ConsoleMessage.location().url); leave it out for uncaught errors.
 */
export function isEngineNoise(page: Page, kind: Noise['kind'], text: string, from?: string) {
  const engine = engineOf(page), host = new URL(page.url()).host;
  const rule = ENGINE_NOISE[engine]?.find(r => r.kind === kind && r.text(host).test(text) && (r.from === undefined || r.from === from)
    && (!r.navigating || navigating.get(page) === true));
  if (rule) test.info().annotations.push({ type: 'engine-noise', description: `${engine} (${rule.why}): ${text.slice(0, 200)}` });
  return Boolean(rule);
}

/**
 * The console guard's test for one uncaught error: not engine noise. Matched as `name: message`, because Playwright's
 * WebKit splits a message that has no error name at its first ': ' (a URL's 'https://'), so the name holds the start.
 */
export function isSitePageError(page: Page, error: Error) {
  return !isEngineNoise(page, 'pageerror', `${error.name}: ${error.message}`);
}

/** The console guard's test for one console message: an error, not from a sandboxed preview frame, not engine noise. */
export function isSiteConsoleError(page: Page, message: ConsoleMessage) {
  if (message.type() !== 'error') return false;
  const from = message.location().url;
  // WEB-1: a web-code lesson's pages run the learner's code in sandboxed frames; what such a page logs (its own
  // console.error, a blocked network resource) is the page's, not the site's. Such a page's address is about:srcdoc, or
  // in WebKit the page itself (WEBKIT-PREVIEW, src/lib/webcode/frame-page.ts); the site has no other data: document.
  return !/^(?:about:srcdoc$|data:text\/html[;,])/.test(from) && !isEngineNoise(page, 'console', message.text(), from);
}
