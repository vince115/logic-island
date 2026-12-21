import type { ComponentType } from 'react';
import { HARNESS_LIVE, HARNESS_NONCE, HARNESS_SCRIPT_AT, HARNESS_SCRIPT_LINES, HARNESS_SETUP, HARNESS_SOURCE } from './harness';
import { designContentProblems } from './controls';
import { guardInlineScripts, guardLoops } from './loop-guard';
import { moduleEntries } from './module-entries';
import { isNextApp, nextNameProblems, nextPageProblems, NEXT_MODEL_RULES, NEXT_MODULE_NAME, type NextModelRule, type NextReport } from './next-model';
import { guardScripts, handlerScripts, handlerTexts } from './script-policy';
import { diagnosticLine, type TsDiagnostic, type TsModuleOutput, type TsModulesOutcome, type TsOutcome } from './typescript';

/*
 * WEB-0 (2026-11-22): the web-code lesson capability (docs/curriculum/WEB0_WEB_CODE_CAPABILITY.md). A lesson's examples
 * and exercises are small web pages: HTML, with optional CSS and JavaScript, shown in a sandboxed frame in the learner's
 * own browser. A page is checked by steps: actions (click, type, submit…) and checks that read the page the browser
 * built (DOM queries, computed styles, box sizes, console output, recorded form submissions and link targets). The same
 * steps run in the frame for the learner and in a real Chromium for the tests (tests/curriculum-webcode.test.ts), so a
 * reference solution is known to pass and a typical mistake to fail. Nothing here touches the DOM: this module builds
 * the frame's document and judges the raw results the frame's harness (./harness.ts) posts back.
 */

export const WEB_FILE_KINDS = ['html', 'css', 'js', 'ts', 'sw'] as const;
export type WebFileKind = typeof WEB_FILE_KINDS[number];
export const WEB_FILE_LABELS: Record<WebFileKind, string> = { html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', sw: 'Service Worker' };
/** The name each file goes by in a lesson (`<link href="style.css">`, `<script src="script.js">`). */
export const WEB_FILE_NAMES: Record<WebFileKind, string> = { html: 'index.html', css: 'style.css', js: 'script.js', ts: 'script.ts', sw: 'sw.js' };
/** A page: its HTML (a whole document or a body fragment), and optionally one style sheet and one script. */
/**
 * W10 (MOB-3): `sw` is the page's service worker file, sw.js. It is not part of the document: the page registers it
 * (`navigator.serviceWorker.register('sw.js')`) and the harness runs it as a pretend service worker.
 */
/**
 * W11 (FE-0): `ts` is the page's script written in TypeScript, script.ts, instead of script.js. It is checked by the
 * TypeScript compiler and transpiled before the page is built (withTypeScript below): the frame only ever sees JavaScript.
 */
/**
 * W12 (FE-2): `modules` are the page's module files by name (flat, no folders: main.tsx, App.tsx, cart.ts …), instead
 * of a script.js or script.ts. The HTML names its entry as a Vite project's index.html does,
 * `<script type="module" src="main.tsx"></script>`; the modules import each other (`./cart`, `./cart.ts`) and React,
 * and are checked and transpiled together before the page is built: by the module support (WebModuleSupport,
 * modules-frame.ts), which a page without modules never loads.
 */
export interface WebFiles { html: string; css?: string; js?: string; ts?: string; sw?: string; modules?: Record<string, string> }
export type WebFilesPart = Partial<WebFiles>;
/** W12: a module's name: a letter, then letters, digits, `_` or `-`, and the extension .ts, .tsx, .js or .jsx. */
export const WEB_MODULE_NAME = /^[A-Za-z][\w-]*\.(ts|tsx|js|jsx)$/;
/**
 * W13 (FE-3): a test file's name: a module's name before `.test.ts` or `.test.tsx` (sum.test.ts, Counter.test.tsx). A
 * page's test files are modules the page's entry does not import: the frame's test runner loads them (tests-frame.ts).
 */
export const WEB_TEST_NAME = /^[A-Za-z][\w-]*\.test\.tsx?$/;


/**
 * W3: one fixed answer of the page's pretend server. The frame has no network; `fetch` in the page is answered from the
 * routes after `delay` ms on the page's clock (100 by default). A path without a query matches any query; an address
 * with no route answers 404; `fail` is a network error (fetch rejects). A string body is text, anything else JSON.
 */
export interface WebRoute {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string; status?: number; body?: unknown; delay?: number; fail?: boolean; headers?: Record<string, string>;
  /**
   * W14 (FE-4): the answer streams, piece by piece, instead of a `body` (stream-frame.ts): the response arrives with the
   * first piece; `response.body.getReader()` reads each piece as a Uint8Array (UTF-8) at its time on the page's clock.
   */
  stream?: WebStreamPiece[];
  /**
   * W14b: the route answers each call with the next of these (the first call the first, the n-th the n-th, the last one
   * repeats), each a body or a stream of its own: how a lesson shows a first attempt that breaks and a retry that works
   * at the same address. The route itself then gives no status, body, stream, delay or fail (headers apply to every one).
   */
  responses?: WebResponse[];
}
/** W14b: one answer of a route that answers each call differently (`responses`). */
export interface WebResponse { status?: number; body?: unknown; stream?: WebStreamPiece[]; delay?: number; fail?: boolean }
/**
 * W14: one piece of a streamed answer, `delay` ms (100 by default) after the piece before it (the first: after the
 * request): text (sent as its UTF-8 bytes), raw bytes (0–255: how a lesson splits a character's bytes across two
 * pieces, as a real connection may), or a dropped connection (`error: true`, the last piece: the reader rejects).
 */
export type WebStreamPiece = { text: string; delay?: number } | { bytes: number[]; delay?: number } | { error: true; delay?: number };
/** What exists around a page before it loads: its server's routes (W3), and what an earlier visit left in localStorage and the cookies (W4). */
export interface WebSetup {
  api?: WebRoute[]; storage?: Record<string, string>; cookies?: Record<string, string>;
  /** W10: the network is down from the start (every request fails), as on a visit without a connection. */
  offline?: boolean;
  /** W10: what the Cache API holds from an earlier visit: cache name → path → body (text, or a value sent as JSON). */
  caches?: Record<string, Record<string, unknown>>;
  /**
   * W10: an earlier visit left a service worker in control of the page. `true`: this page's sw.js. `{ previous }`: an
   * older version (that text) is the active one, so registering sw.js finds a new version.
   */
  worker?: true | { previous: string };
  /** W14: the address a Next app page is opened at (`/` by default), as typed into the address bar. */
  url?: string;
}

/** What happens to the page before the next check. A script-made event: see the harness for what it does and does not emulate. */
export type WebAction =
  | { do: 'click'; selector: string }
  /** Sets a field's value and fires input and change. */
  | { do: 'input'; selector: string; value: string }
  | { do: 'select'; selector: string; value: string }
  /** Sets a checkbox or radio button by clicking it when it differs. */
  | { do: 'check'; selector: string; checked: boolean }
  /** keydown and keyup on the element; Enter and Space activate a button, Enter in a field submits its form. */
  | { do: 'key'; selector: string; key: string }
  /** Submits a form the way its submit button does (validation first, then the submit event). */
  | { do: 'submit'; selector: string }
  /** Scrolls the page (`selector: ':page'`) or a scrolling element to a vertical offset in pixels. */
  | { do: 'scroll'; selector: string; top: number }
  /** W10: takes the page's network away, or gives it back (every request fails while it is away). */
  | { do: 'network'; online: boolean }
  /** Changes the check page's viewport (RWD-0): the same page is then laid out at another width (and height), so one answer is checked at several sizes. */
  | { do: 'resize'; width: number; height?: number }
  /** Presses Tab (W5): focus moves to the next element in tab order (Shift+Tab: the previous one), unless the page cancels the key. */
  | { do: 'tab'; shift?: boolean }
  /** Fires an event of this type on the element (mouseover, dblclick, a custom event…); it bubbles unless the type never does. */
  | { do: 'dispatch'; selector: string; event: string }
  /**
   * One pointer pressed, moved, lifted or cancelled on an element (W9, MOB-0): a real PointerEvent at the element's
   * centre, or at an offset (px) from its top-left corner, as a mouse or as a finger. Pointer capture is modelled.
   */
  | { do: 'pointer'; selector: string; type: 'down' | 'move' | 'up' | 'cancel'; x?: number; y?: number; pointerType?: 'mouse' | 'touch' | 'pen' }
  /** Lets the page's timers run for this long. In a check the clock is virtual: no real waiting, and timers fire in order. */
  | { do: 'wait'; ms: number }
  /** W14: on a Next app page, a client-side navigation to this path, as `router.push(path)` (and a `<Link>`) does. */
  | { do: 'navigate'; path: string }
  /**
   * W17: forces a state on the first match, as the devtools' "force element state" does (states-frame.ts): the page's
   * rules for :hover, :focus-visible (with :focus) or :active then hold for it (hover and active for its ancestors too),
   * and the checks after it see them. The focus does not move. `on: false` takes the state away (on is true by default).
   */
  | { do: 'state'; selector: string; state: WebForcedState; on?: boolean };
/** W17: the element states a `state` step (and the preview's state switcher) can force. */
export type WebForcedState = 'hover' | 'focus-visible' | 'active';
/** W17: an element the preview's state switcher forces states on (its first match), named for the learner (1–20 characters). */
export interface WebStateTarget { selector: string; label: string }

/**
 * UI-0 (W15): `every: true` on text, attr, style, box, name and role (and the contrast and color checks) asks it of every
 * match that is drawn (at least one), not only the first; a failure says which one (design.ts).
 */
type Every = { every?: true };
/**
 * UI-0 (W15, W16): what kind of requirement a design check is, stated in the lesson and shown in its words (design.ts):
 * A an objective standard or measurable requirement (WCAG), B this lesson's design constraint (a scale, grid, palette,
 * consistency, required states), C heuristic design guidance (hierarchy, grouping). Each check allows only some.
 */
export type DesignCategory = 'A' | 'B' | 'C';
/** One thing checked on the page; `label` says it in the learner's words and is always shown. */
export type WebCheck = { label: string } & (
  /** How many elements match (op: eq by default, min = at least, max = at most). */
  | { check: 'count'; selector: string; count: number; op?: 'eq' | 'min' | 'max' }
  /** The first match's text, whitespace collapsed. */
  | ({ check: 'text'; selector: string; text: string; match?: 'equals' | 'includes' } & Every)
  /** The first match's attribute: present (no value), equal, containing, or absent. */
  | ({ check: 'attr'; selector: string; name: string; value?: string; match?: 'equals' | 'includes' | 'absent' } & Every)
  /**
   * The first match's computed style; the value may be written any way the browser resolves to the same thing (red, #f00).
   * W15: `match: 'includes'`: the computed value contains the text (case aside), as a font stack contains sans-serif.
   */
  | ({ check: 'style'; selector: string; property: string; value: string | string[]; pseudo?: '::before' | '::after'; match?: 'equals' | 'includes' } & Every)
  /** A box measurement in CSS pixels at the exercise's viewport, from the page's top-left corner, from the viewport's (`from: ':viewport'`, after a scroll) or from another element's. */
  | ({ check: 'box'; selector: string; measure: 'width' | 'height' | 'left' | 'top' | 'right' | 'bottom'; value: number; tolerance?: number; from?: string; op?: 'eq' | 'min' | 'max' } & Every)
  /**
   * W15: the WCAG contrast of the first drawn match (src/lib/contrast.ts): its text (`part`, by default), its own
   * background, its top border or its outline, against the solid colors behind it in the DOM, composited (or against
   * another element's background, `against`, for a part that is not text). The threshold is `min`, or `level` (AA by
   * default) for the text's size, or 3:1 for a part that is not text. What cannot be computed (a background image, an
   * opacity below 1, a color space other than sRGB…) fails and says why.
   */
  | ({ check: 'contrast'; category: 'A' | 'B'; selector: string; part?: 'text' | 'background' | 'border' | 'outline'; pseudo?: '::before' | '::after' | '::placeholder'; level?: 'AA' | 'AAA'; min?: number; against?: string } & Every)
  /** W15: a computed color (`property`, color by default) in HSL ranges: hue in degrees (a range may cross 0: [350, 10]), saturation and lightness in percent. */
  | ({ check: 'color'; category: 'B'; selector: string; property?: string; pseudo?: '::before' | '::after'; hue?: [number, number]; saturation?: [number, number]; lightness?: [number, number] } & Every)
  /**
   * W16: every drawn match's properties (longhands, or the border box's `:width`, `:height`) are lengths on a scale: one of
   * `values`, a multiple of `step`, within `min`–`max`; `per: 'em'` divides by the element's own font size first.
   */
  | { check: 'scale'; category: 'A' | 'B'; selector: string; properties: string[]; values?: number[]; step?: number; min?: number; max?: number; per?: 'px' | 'em' }
  /** W16: 2–6 groups, main first: each drawn element of a group beats each of the next group's (bigger, or for top and left smaller), or equals it with `ties`. */
  | { check: 'rank'; category: 'B' | 'C'; selectors: string[]; by: 'font-size' | 'font-weight' | 'area' | 'contrast' | 'luminance' | 'top' | 'left'; part?: 'text' | 'background'; ties?: true }
  /** W16: the drawn matches, in document order, form groups of these sizes: the smallest gap between groups is at least `factor` times the largest gap within one. */
  | { check: 'grouping'; category: 'C'; selector: string; groups: number[]; factor: number; axis?: 'y' | 'x' }
  /** W16: the drawn matches' edge lines up with the first one's, or (`grid`) falls on a column line of the container's content box. */
  | { check: 'align'; category: 'B'; selector: string; edge: 'left' | 'right' | 'center' | 'top' | 'bottom' | 'both'; grid?: { container: string; columns: number; gutter: number; margin?: number }; tolerance?: number }
  /** W16: every drawn match has the same computed value of each property. */
  | { check: 'same'; category: 'B'; selector: string; properties: string[] }
  /** W16: the first drawn match of each selector differs from the others in some property (`nonColor`: in one that is not a color). */
  | { check: 'distinct'; category: DesignCategory; selectors: string[]; properties?: string[]; nonColor?: true }
  /** What is drawn on top at the centre of `selector`: the element `top` (or something inside it). For stacking order and overlap. */
  | { check: 'hit'; selector: string; top: string }
  /** A form control's value, or whether it is checked. */
  | { check: 'value'; selector: string; value: string | boolean }
  /** A form control's label as assistive technology reads it: aria-labelledby, then aria-label, then its `<label>` (for=, or wrapped around it). */
  | { check: 'label'; selector: string; text: string; match?: 'equals' | 'includes' }
  /** The element's accessible name (W5, a simplified reading of the rules): aria-labelledby, aria-label, then what the element provides itself (alt, label, legend, caption, its text), then title. */
  | ({ check: 'name'; selector: string; text: string; match?: 'equals' | 'includes' } & Every)
  /** The element's role (W5): its `role` attribute, or the one its tag implies (button, link, heading, navigation, textbox, checkbox…; `generic` for none). */
  | ({ check: 'role'; selector: string; role: string } & Every)
  /** The page's headings form an outline: one h1, first, and no heading more than one level deeper than the one before it. */
  | { check: 'headings' }
  /** The element that has focus matches. */
  | { check: 'focus'; selector: string }
  /** Everything logged so far (equals), or these lines in this order among it (includes). */
  | { check: 'console'; lines: string[]; match?: 'equals' | 'includes' }
  /** Form submissions so far: how many, and/or the data of the last one. Without either: at least one. */
  | { check: 'submitted'; count?: number; data?: Record<string, string> }
  /** Requests the page made with fetch (W3): at least one to this method (GET by default) and path, or exactly `count`; `body` is the JSON the last one sent. */
  | { check: 'request'; path: string; method?: WebRoute['method']; count?: number; body?: unknown;
    /** W14b: the last such request was answered with a stream that is still open, done, broke off, or was cancelled. */
    state?: 'open' | 'done' | 'error' | 'cancelled' }
  /** W10: the page's pretend service worker: none, installing, waiting (a new version beside the active one) or active; and whether one controls the page. */
  | { check: 'worker'; state: 'none' | 'installing' | 'waiting' | 'active'; controlling?: boolean }
  /** W10: a response for this path is in the Cache API (in the named cache, or in any), or in none. */
  | { check: 'cache'; path: string; name?: string; match?: 'absent' }
  /**
   * W13: what the page's test files said when the frame ran them (tests-frame.ts). `pass: true`: every test ran and
   * passed, at least `min` of them (1 by default). `pass: false`: at least one failed (or a test file could not run):
   * how an exercise checks that the learner's tests catch a bug, on a variant with a broken module. `name`: only the
   * tests whose name (`describe > it`) includes it.
   */
  | { check: 'tests'; pass: boolean; min?: number; name?: string }
  /**
   * W11: what the TypeScript compiler says, answered outside the frame. `clean`: script.ts has no diagnostic. `error`:
   * it has one with this code (on this line). `accepts`: this code, written after the file, has no diagnostic.
   * `rejects`: it has one (with this code). Exactly one of the four.
   * W12: on a module page, `clean` is about every module, `error` may name the module it is in (`file: 'App.tsx'`), and
   * the code of `accepts`/`rejects` is a module of its own beside the page's, so it may import from them.
   */
  | { check: 'types'; clean?: true; error?: number; line?: number; file?: string; accepts?: string; rejects?: string; code?: number }
  /** A localStorage (or sessionStorage) item (W4): present, equal to `value`, or absent. */
  | { check: 'storage'; key: string; value?: string; area?: 'local' | 'session'; match?: 'absent' }
  /** A cookie the page can read (W4): present, equal to `value`, or absent. */
  | { check: 'cookie'; name: string; value?: string; match?: 'absent' }
  /** The last link followed (recorded, never navigated to). */
  | { check: 'navigated'; href: string }
  /** The page has <!DOCTYPE html>. (A srcdoc frame renders in standards mode with or without it, so the doctype itself is what is checked.) */
  | { check: 'doctype' }
  /**
   * W14 (FE-4): a Next app page's route, as the model built it (next-model.ts): its kind (○ static, ● SSG, ƒ dynamic),
   * the paths prerendered for it (SSG), or a URL's response status. `path` is a route pattern (`/books/[id]`) or a URL.
   */
  | { check: 'route'; path: string; kind?: 'static' | 'ssg' | 'dynamic'; status?: 200 | 404 | 500; params?: string[] }
  /** W14: a module of a Next app page is (or is not) sent to the browser: it is in the 'use client' module graph. */
  | { check: 'client'; module: string; shipped: boolean }
  /** W14: the model found a rule broken (of this kind, in this module), or with `match: 'absent'` found none. */
  | { check: 'model-error'; rule?: NextModelRule; file?: string; match?: 'absent' }
);
export type WebStep = WebAction | WebCheck;
export const isWebCheck = (step: WebStep): step is WebCheck => 'check' in step;

export interface WebViewport { width: number; height: number }
/** The size a page is checked at, whatever the size of the preview on the learner's screen. */
export const WEB_VIEWPORT: WebViewport = { width: 600, height: 400 };

/*
 * UI-0 (W18): the design control panel (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, W18 實作紀錄). A design lesson
 * states the modes it teaches in (WebLessonContent.modes), and each of its examples and exercises its own (`design`):
 *   beginner      labelled controls only; the CSS they make is shown read-only (and can be collapsed);
 *   intermediate  the same, and that CSS is annotated: each declaration names the control it comes from;
 *   advanced      the same controls, and the CSS may be edited by hand: from then on the controls are read-only (the
 *                 CSS is never parsed back into them) until the learner returns to them;
 *   challenge     no panel: the page's CSS is written in the editors, as in any web-code exercise, against design checks.
 * The panel's state (control id → value) is the one source of truth: the page's style.css is made from it by a pure
 * function (controls.ts designCss), and a panel exercise's starter, solution and mistakes are that CSS made from the
 * initial, the solution's and each mistake's state (controls.ts designExercise). Checking is checking any web-code
 * exercise: the CSS goes into a fresh check frame and the steps (W15, W16 included) run there.
 */
export type WebDesignMode = 'beginner' | 'intermediate' | 'advanced' | 'challenge';
/** W18: a control's value: a color as #rrggbb, a length or number as a number, a weight or a scale's step as its number, a keyword as its CSS text (W18b). */
export type WebDesignValue = string | number;
/** W18: the panel's state, each control's value by its id. */
export type WebDesignState = Record<string, WebDesignValue>;
/**
 * W18: what a control sets: one declaration in a rule for `selector`, or a custom property (a design token) on :root.
 * W18d (DSY-0, 2026-12-09): the declaration in a rule may also set a custom property (`property: '--name'`): a token
 * scoped to the selector, such as a theme's or a brand's override (`[data-theme="dark"]`).
 */
export type WebControlTarget = { selector: string; property: string } | { variable: `--${string}` };
/** W18: the units a length may have (a scale's steps may also have none: a line height as a multiple of the font size). */
export type WebControlUnit = 'px' | 'rem' | 'em' | '%';
/**
 * W18: one labelled control of a panel and the CSS value it makes. The kinds built in W18 serve the first UI lessons:
 * a color (color, background-color), a length with its unit and range (font size, line height, margins, paddings, gaps),
 * a number with its range (a line height without a unit), a step of a scale (a spacing or type scale) and a font weight
 * from a list. W18b (for UI07): a CSS keyword from a list (a font stack, or how text breaks into lines: white-space,
 * overflow-wrap, word-break, line-break), each value with an optional name in the learner's words. Further kinds (grid,
 * alignment, flexbox, sizes, states) are added as kinds of this union.
 */
export type WebControl = { id: string; label: string; target: WebControlTarget } & (
  | { input: 'color' }
  | { input: 'length'; unit: WebControlUnit; min: number; max: number; step: number }
  | { input: 'number'; min: number; max: number; step: number }
  | { input: 'scale'; unit: WebControlUnit | ''; values: number[] }
  | { input: 'weight'; values: number[] }
  | { input: 'keyword'; values: readonly string[]; names?: readonly string[] }
  /**
   * W18d (DSY-0): a reference to a token from a list: the value is the token's name and the CSS is `var(--name)`, so a
   * semantic token can point at a base token (an alias) and a component's property at a semantic token. Each value may
   * have a name in the learner's words. What a reference is checked by is the page following a change to the token it
   * names (the page's own script changes the base token; a check reads the result), not the text of the CSS.
   */
  | { input: 'token'; values: readonly `--${string}`[]; names?: readonly string[] }
);
/** W18: a page shown with a design panel: its mode, its controls and their values when the page opens (and on reset). */
export interface WebDesignPanel { mode: Exclude<WebDesignMode, 'challenge'>; controls: WebControl[]; initial: WebDesignState }
/**
 * W18c (IXD-1b, 2026-12-08; the product owner's decision D1): an advanced exercise on a page's markup. The learner edits
 * the relevant HTML fragment of a small page (the starter: index.html only) in the exercise's editor; the page's styles
 * and its own script are fixed (style.css, script.js), so the exercise is about labels, names, states, order and wording,
 * not about writing a document, CSS or a script. It runs in the same sandboxed frame as every other web-code page (no new
 * permission). Its mistakes are files, like any web-code exercise's; there is no panel and no state.
 */
export type WebHtmlFragmentDesign = { mode: 'advanced'; edit: 'html' };
/** W18: an exercise's design: a panel with the reference solution's state, or a challenge (the editors, no panel). W18c: or an advanced HTML fragment. */
export type WebExerciseDesign = { mode: 'challenge' } | WebHtmlFragmentDesign | (WebDesignPanel & { solution: WebDesignState });

/** A page shown in a section. `observe` states what is true of it in a browser; the tests hold the example to it. */
export interface WebExample {
  id: string; title: string; description: string;
  files: WebFiles;
  /** Checks (and the actions leading to them) that all pass on this page: the example's claims, verified in Chromium. */
  observe: WebStep[];
  /** The preview's height in CSS pixels; by default it follows the page (within limits). */
  height?: number;
  /** The page logs errors on purpose (an example about an error). Otherwise an uncaught error fails the example. */
  expectErrors?: boolean;
  viewport?: WebViewport;
  setup?: WebSetup;
  /** RWD-0: widths (CSS px) the learner can switch the preview to; the first is shown at the start. Without it the preview fills its column. */
  widths?: number[];
  /** W18: the page is shown with a design panel; its style.css is the CSS the controls make from the initial state. */
  design?: WebDesignPanel;
  /** W17: the preview has a state switcher for these elements (1–4): default, hover, keyboard focus, pressed. */
  states?: WebStateTarget[];
}

/**
 * A page the learner completes. `starter` holds the files they edit (as first shown) and `fixed` the files they cannot
 * change; `solution` and each mistake replace the starter's files. The steps run on a fresh copy of the page.
 */
export interface WebExercise {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  fixed?: WebFilesPart;
  starter: WebFilesPart;
  solution: WebFilesPart;
  steps: WebStep[];
  /**
   * Typical wrong answers; each must fail a check (tested), and `why` explains it. W18: `fails` names the check (by its
   * label) the mistake fails (tested too); a panel exercise's mistake is a state of its controls (`state`, required with
   * `fails`) and its files are the CSS made from it.
   */
  mistakes: { files: WebFilesPart; why: string; fails?: string; state?: WebDesignState }[];
  /** The answer is also run with other fixed files (different data in the page), so it cannot be typed in by hand. Only pass or fail is shown. */
  variants?: { title: string; fixed?: WebFilesPart; steps: WebStep[]; setup?: WebSetup }[];
  viewport?: WebViewport;
  /** The page's server routes and stored data; a variant may bring its own (other data from the server, a returning visitor). */
  setup?: WebSetup;
  /** RWD-0: widths (CSS px) the learner can switch the preview to; the first is shown at the start. */
  widths?: number[];
  /** MOB-2: the preview's height, for a page that is as tall as its viewport (it would report almost no height of its own). */
  height?: number;
  /** W18: the exercise's design mode: a panel (built with controls.ts designExercise), or a challenge in the editors. */
  design?: WebExerciseDesign;
  /** W17: the preview has a state switcher for these elements (1–4): default, hover, keyboard focus, pressed. */
  states?: WebStateTarget[];
}

/** W18: `modes`: the design modes a design lesson teaches in (each example's or exercise's `design` states its own). */
export interface WebLessonContent { examples: WebExample[]; exercises: WebExercise[]; modes?: WebDesignMode[] }

export const WEB_LIMITS = { file: 20_000, steps: 60, waitStep: 10_000, waitTotal: 60_000, timeoutMs: 6000, minHeight: 80, maxHeight: 640, modules: 8 } as const;

// ---- the frame's document ---------------------------------------------------------------------------------------
/** What the sandboxed frame may do: run scripts and submit forms (to be recorded); no same-origin access, no popups, no top navigation. */
export const WEB_SANDBOX = 'allow-scripts allow-forms';
/**
 * No network from the page: only inline styles, data: images, media and fonts, and the scripts of the document built here,
 * by their hashes (script-policy.ts: no policy reaches WebRTC, so those take it away).
 */
const CSP = (scripts: string[]) => `default-src 'none'; style-src 'unsafe-inline'; script-src ${scripts.join(' ')}; img-src data:; media-src data:; font-src data:; form-action 'none'; base-uri 'none'`;
/** Where the list goes once the document is whole; a page that has the same text in it would only lose its own copy. */
const SCRIPTS = '__LI_SCRIPTS__';
/**
 * The rule of the lesson's own page (lesson-page.tsx): where its frames may go. Neither the sandbox nor the page's policy
 * keeps a frame from going somewhere else itself (`location = …`, a refresh, a link), so the page around it says so. A
 * `srcdoc` page is always allowed, `data:` is how a page gets into WebKit's frame (frame-page.ts); a page that the learner
 * makes out of their own keeps the policy of the page that made it. (tests/support/webcode-isolation.ts tries it all.)
 */
export const WEB_FRAMES = 'frame-src data:';

const isDocument = (html: string) => /<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(html);
const LINK = /<link\b[^>]*\bhref\s*=\s*(["'])(?:\.\/)?style\.css\1[^>]*>/i;
const SCRIPT = /<script\b[^>]*\bsrc\s*=\s*(["'])(?:\.\/)?script\.js\1[^>]*>\s*<\/script\s*>/i;

/** What a browser takes for white space between tags; a no-break space or a byte order mark is text, and ends the head. */
const GAP = '[\\t\\n\\f\\r ]', TAG = String.raw`(?:${GAP}+[\w:.-]+(?:${GAP}*=${GAP}*(?:"[^"<>]*"|'[^'<>]*'|[\w:.,;/#%+-]+))?)*${GAP}*>`;
const BEFORE = new RegExp(String.raw`^(?:${GAP}+|<!--(?!-?>)(?:(?!--!?>|<!--)[^])*-->|<!doctype(?:${GAP}+[\w"'/.:\t\n\f\r -]*)?>)`, 'i');
const ROOT = new RegExp(`^<html${TAG}`, 'i'), HEAD = new RegExp(`^<head${TAG}`, 'i');
/**
 * Where the policy and the harness go into a whole document: before the first thing in it that could run or load
 * anything, as a policy holds for what comes after it only. Passed over are white space, a plain doctype, plain comments,
 * one plain <html> tag and one plain <head> tag (`head`: they go right behind it). Whatever is not plainly one of these
 * stays behind them: a browser opens the head for them by itself, and takes the page's own tags as they come.
 */
export function pageFront(html: string): { at: number; head: boolean } {
  let at = 0;
  for (let root = false; ;) {
    const rest = html.slice(at), before = BEFORE.exec(rest) ?? (root ? null : ROOT.exec(rest));
    if (!before) { const head = HEAD.exec(rest); return { at: at + (head?.[0].length ?? 0), head: !!head }; }
    root ||= /^<html/i.test(before[0]);
    at += before[0].length;
  }
}

/**
 * The document a page becomes in the frame. The policy and the harness go first (pageFront: for a page as one writes it,
 * at the start of the head); the harness removes itself, so the tree is the page's own. The style sheet takes the place
 * of `<link rel="stylesheet" href="style.css">` and the script of `<script src="script.js"></script>` where the HTML has them; otherwise the style
 * sheet is added at the start of the head and the script at the end of the body. An HTML fragment (no doctype, html,
 * head or body tag) is wrapped in a document with a doctype; a whole document is kept as written, doctype or not (the
 * frame cannot show quirks mode: the HTML standard puts every srcdoc document in standards mode).
 * The frame starts each line of the script file one line down (the opening tag's line), which only shifts line numbers.
 *
 * W12 (FE-2): a page with modules comes with its build (WebModuleSupport.prepare): its frame part boots the entry where
 * the HTML loads it, gives the registry's scripts for the end of the body and puts the module part into the harness.
 * UI-0 (W15, W16): a check with design steps puts the design part into the harness (`design`, design-frame.ts). W18: a
 * preview with a design panel puts the live style sheet part there instead (live-css.ts withLiveCss).
 */
export function webDocument(files: WebFiles, nonce: string, live = false, setup: WebSetup = {}, build?: WebBuild, design?: (harness: string) => string): string {
  let harness = HARNESS_SOURCE.replace(HARNESS_NONCE, nonce.replace(/[^\w-]/g, '')).replace(HARNESS_LIVE, live ? 'true' : 'false');
  if (design) harness = design(harness);
  const style = files.css === undefined ? '' : `<style data-file="style.css">\n${files.css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
  // Loops are guarded (./loop-guard.ts) in the script file and in the page's inline scripts, so an endless one stops with an error.
  const guarded = files.js === undefined ? '' : guardLoops(files.js).replace(/<\/script/gi, '<\\/script');
  const scriptTag = (asModule: boolean) => files.js === undefined ? '' : `<script${asModule ? ' type="module"' : ''} data-file="script.js">\n${guarded}\n</script>`;
  let html = guardInlineScripts(files.html), styled = false, scripted = false;
  // A replacement function, so `$&` and the like in the learner's code are not read as patterns.
  if (style && LINK.test(html)) { html = html.replace(LINK, () => style); styled = true; }
  let last = scriptTag(false);
  const linked = files.js === undefined ? null : SCRIPT.exec(html);
  if (linked) {
    // W1: where the page loads script.js decides when it runs. A plain <script src> runs where it stands (the elements
    // after it do not exist yet); type="module" is deferred by the browser itself; `defer` is emulated by running the
    // script at the end of the body, after the whole document has been parsed.
    const attrs = /<script\b([^>]*)>/i.exec(linked[0])![1];
    const asModule = /\btype\s*=\s*(["']?)module\1/i.test(attrs), deferred = !asModule && /\bdefer\b/i.test(attrs);
    html = html.replace(SCRIPT, () => deferred ? '' : scriptTag(asModule));
    scripted = !deferred;
  }
  if (scripted) last = '';
  if (build) [html, last, harness] = build.frame(html, harness);
  // W10: sw.js is not part of the document. The policy allows no eval, so its text travels as the body of a function
  // that the harness runs as the pretend service worker (and the older version a setup names, likewise); each in a script
  // of its own, so a mistake in one file is that file's error. They add no line: the page's own lines keep their numbers.
  const workerTag = (which: string, source: string) => `<script data-li-harness data-file="sw.js">__liWorker('${which}', function (self, caches, fetch, clients, skipWaiting, addEventListener, Response, location, globalThis, window, document, localStorage, sessionStorage, parent, top, alert) { "use strict"; ${guardLoops(source).replace(/<\/script/gi, '<\\/script')}\n});</script>`;
  const workers = (files.sw === undefined ? '' : workerTag('current', files.sw)) + (setup.worker && typeof setup.worker === 'object' && setup.worker.previous !== files.sw ? workerTag('previous', setup.worker.previous) : '')
    + (files.sw === undefined ? '' : '<script data-li-harness>__liWorkersGiven(); document.currentScript.remove();</script>');
  const first = `<meta data-li-harness http-equiv="Content-Security-Policy" content="${SCRIPTS}"><script data-li-harness>${harness}</script>${handlerScripts(handlerTexts(files))}${workers}${styled ? '' : style}`;
  let doc: string;
  if (!isDocument(html)) doc = `<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>${first}</head>\n<body>\n${html}\n${last}</body>\n</html>`;
  else {
    const { at, head } = pageFront(html);
    html = `${html.slice(0, at)}${head ? first : `<head>${first}</head>`}${html.slice(at)}`;
    const end = html.toLowerCase().lastIndexOf('</body');
    doc = !last ? html : end < 0 ? `${html}\n${last}` : `${html.slice(0, end)}${last}\n${html.slice(end)}`;
  }
  // The harness reports an uncaught error with its line in script.js: where the file's first line is in the document.
  const at = doc.search(/<script(?: type="module")? data-file="script\.js">\n/);
  const scriptAt = at < 0 ? 0 : doc.slice(0, at).split('\n').length + 1;
  // The setup travels as JSON inside the harness script: `<` is escaped so no value can close the script element.
  // W10: sw.js is not in the document; its text goes to the harness with the setup (loops guarded like the page's script).
  const withWorker = { ...setup, ...(files.sw === undefined ? {} : { sw: true }), ...(setup.worker && typeof setup.worker === 'object' ? { worker: setup.worker.previous === files.sw ? true : 'previous' } : {}) };
  const json = JSON.stringify(withWorker).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
  const { html: whole, hashes } = guardScripts(doc.replace(HARNESS_SCRIPT_AT, String(scriptAt)).replace(HARNESS_SCRIPT_LINES, String(guarded.split('\n').length)).replace(HARNESS_SETUP, () => json));
  return whole.replace(`content="${SCRIPTS}"`, () => `content="${CSP(hashes)}"`);
}

/** The page an exercise shows: its fixed files with the edited ones on top. W12: modules merge one by one. */
export function mergeFiles(fixed: WebFilesPart | undefined, edited: WebFilesPart): WebFiles {
  const merged = { ...fixed, ...edited };
  return { html: merged.html ?? '', ...(merged.css !== undefined ? { css: merged.css } : {}), ...(merged.js !== undefined ? { js: merged.js } : {}), ...(merged.ts !== undefined ? { ts: merged.ts } : {}), ...(merged.sw !== undefined ? { sw: merged.sw } : {}),
    ...(merged.modules && { modules: { ...fixed?.modules, ...edited.modules } }) };
}
/** The files of a page that exist, in display order. */
export const fileKinds = (files: WebFilesPart): WebFileKind[] => WEB_FILE_KINDS.filter(k => files[k] !== undefined);
/** W12: the module files of a page (or of an exercise's part), in the order the lesson gives them. */
export const moduleNames = (files: WebFilesPart): string[] => Object.keys(files.modules ?? {});
/**
 * W12: every file a part has, by name: its kinds (html, css …) in display order, then its modules. What an exercise's
 * starter, solution and mistakes must agree on, and what an editor is shown for.
 */
export const editableFiles = (files: WebFilesPart): string[] => [...fileKinds(files), ...moduleNames(files)];

// ---- what the frame reports ------------------------------------------------------------------------------------
/**
 * UI-0 (W15, W16): `measured` is what the frame's design part measured for a design step; design.ts judges it (ok,
 * detail) and gives the step's `category` (A, B or C).
 */
export interface WebRawResult { ok: boolean; actual?: string; missing?: boolean; absent?: boolean; from?: boolean; sent?: boolean; error?: string; detail?: string; late?: true; measured?: unknown; category?: DesignCategory }
export interface WebConsoleLine { kind: 'log' | 'warn' | 'error'; text: string }
/** One element of the page's outline: depth, tag, id, classes, other attributes and its own text. */
export interface WebTreeRow { d: number; t: string; i: string; c: string[]; a: [string, string][]; x: string }
export interface WebNavigation { href: string; target: string; text: string }
export interface WebSubmission { form: string; handled: boolean; method: string; action: string; data: [string, string][] }
export interface WebRequest {
  method: string; path: string; body: string; status: number;
  /** W14: a streamed answer: the pieces delivered so far, and whether it is still open, done, failed or cancelled. */
  stream?: { chunks: number; state: 'open' | 'done' | 'error' | 'cancelled' };
  /** W14: a request the Next.js model's server made (a Server Component's fetch), not the browser. */
  side?: 'server';
}
export interface WebStored { local: Record<string, string>; session: Record<string, string>; cookies: Record<string, string> }
export interface WebReport {
  console: WebConsoleLine[]; tree: WebTreeRow[]; height: number; navigations: WebNavigation[]; submissions: WebSubmission[]; title: string; standards: boolean;
  /** W3: the requests the page made, with the status each was answered with (0 while waiting, -1 for a network error, -2 canceled by an AbortSignal). W4: what the page has stored. */
  requests: WebRequest[]; storage: WebStored;
  /** W10: the pretend service worker (state of the active one, whether a newer one waits or installs, whether one controls the page, whether the network is away) and what each cache holds. */
  worker: WebWorkerState; caches: Record<string, string[]>;
  /** W10, previews only: the caches with their bodies, handed to the page's next run. */
  kept?: Record<string, Record<string, string>>;
  /** W11: what the compiler found in the page's script.ts (a page without one has none). */
  diagnostics?: TsDiagnostic[];
  /** W13: what the page's test files said (a page without test files has none). */
  tests?: WebTestReport | null;
  /** W14: what the Next.js model built and did (a page that is not a Next app page has none). */
  next?: NextReport | null;
}
/**
 * W13: one test of a page: its name (its describes and its own, joined by ` > `), whether it passed, and why not.
 * FIX-CHECK-TURNS: `late`, it did not pass because its real time ran out, so it says nothing about the code it tests.
 */
export interface WebTestCase { name: string; state: 'pass' | 'fail' | 'skip'; late?: true; message?: string }
/** W13: one test file: its tests in order, or the error that kept it from running (then it has none). */
export interface WebTestFile { file: string; error?: string; tests: WebTestCase[] }
/** W13: what the frame's test runner reports: every test file in the lesson's order; `crashed` when the runner itself failed. */
export interface WebTestReport { files: WebTestFile[]; crashed?: string }
/** `version`: which file the active worker runs, this page's sw.js (`current`) or the older one an earlier visit left (`previous`). */
export interface WebWorkerState { active: string; waiting: boolean; installing: boolean; next: string; controlling: boolean; offline: boolean; version: string }
/** A page loaded and its steps run: one raw result per step (actions included), and the page's final report. */
export interface WebRun extends WebReport { results: WebRawResult[] }
/**
 * Loads a page at a viewport, runs the steps and resolves with what the frame reports (rejects on a timeout).
 * UI-0: `design` adds the design part to the frame's harness (webDocument), for a run with design steps (withDesignChecks).
 * FIX-CHECK-TURNS: `signal`, once aborted, takes the page away; the run then rejects (turns.ts).
 */
export type WebRunner = (page: { files: WebFiles; steps: WebStep[]; viewport: WebViewport; setup?: WebSetup; build?: WebBuild; design?: (harness: string) => string; signal?: AbortSignal }) => Promise<WebRun>;

/** The page's outline as indented text: `tag#id.class [attr="value"]  "text"`. */
export function treeLines(tree: WebTreeRow[]): string[] {
  return tree.map(r => {
    const name = `${r.t}${r.i ? `#${r.i}` : ''}${r.c.map(c => `.${c}`).join('')}`;
    const attrs = r.a.map(([k, v]) => v === '' ? k : `${k}="${v}"`).join(' ');
    return `${'  '.repeat(r.d)}${name}${attrs ? ` [${attrs}]` : ''}${r.x ? `  "${r.x}"` : ''}`;
  });
}

// ---- judging ----------------------------------------------------------------------------------------------------
/** `unfinished`: the page ran out of time or could not be run, so the check says nothing about the answer. Never `ok`. */
export interface WebCheckResult { label: string; ok: boolean; unfinished?: true; message: string }
export interface WebVerdict {
  ok: boolean;
  /** The shown checks, in order. */
  results: WebCheckResult[];
  /** Each variant: only whether every check passed. FIX-HYDRATION: `message` says why one is `unfinished`. */
  hidden: { title: string; ok: boolean; unfinished?: true; message?: string }[];
  /** Console lines of the shown run (errors help the learner). */
  console: WebConsoleLine[];
}

const quote = (s: string) => `「${s}」`;
const WORKER_TEXT: Record<string, string> = { none: '沒有註冊', installing: '安裝中', waiting: '新版本已安裝、等待中', active: '已啟用' };
const POINTER_TEXT = { down: '按下', move: '移動', up: '放開', cancel: '被系統取消（pointercancel）' } as const;
const STATE_TEXT = { hover: '滑過（:hover）', 'focus-visible': '鍵盤焦點（:focus-visible）', active: '按下（:active）' } as const;
const actionText = (a: WebAction) => a.do === 'click' ? `點擊 \`${a.selector}\`` : a.do === 'input' ? `在 \`${a.selector}\` 輸入${quote(a.value)}`
  : a.do === 'select' ? `在 \`${a.selector}\` 選擇${quote(a.value)}` : a.do === 'check' ? `${a.checked ? '勾選' : '取消勾選'} \`${a.selector}\``
  : a.do === 'scroll' ? `把${a.selector === ':page' ? '頁面' : ` \`${a.selector}\` `}往下捲到 ${a.top}px`
  : a.do === 'network' ? (a.online ? '恢復網路連線' : '切斷網路連線（離線）')
  : a.do === 'resize' ? `把頁面的寬度改成 ${a.width}px${a.height ? `、高度 ${a.height}px` : ''}`
  : a.do === 'tab' ? `按下 ${a.shift ? 'Shift+Tab' : 'Tab'}`
  : a.do === 'pointer' ? `${a.pointerType === 'touch' ? '用手指' : a.pointerType === 'pen' ? '用觸控筆' : '用滑鼠'}在 \`${a.selector}\` ${POINTER_TEXT[a.type]}${a.x !== undefined || a.y !== undefined ? `（距離它的左上角 ${a.x ?? 0}、${a.y ?? 0}px）` : ''}`
  : a.do === 'dispatch' ? `在 \`${a.selector}\` 觸發 ${a.event} 事件`
  : a.do === 'navigate' ? `前往 \`${a.path}\`（用戶端導覽，像 Link）`
  : a.do === 'state' ? (a.on === false ? `取消 \`${a.selector}\` 強制的${STATE_TEXT[a.state]}狀態` : `強制 \`${a.selector}\` 進入${STATE_TEXT[a.state]}狀態`)
  : a.do === 'key' ? `在 \`${a.selector}\` 按下 ${a.key === ' ' ? 'Space' : a.key}` : a.do === 'submit' ? `送出 \`${a.selector}\`` : `等待 ${a.ms} 毫秒`;
/** What a list of steps does before its checks, for the exercise's "how it is checked" note. */
export const describeAction = actionText;

/** Why a check failed, from the raw result, in words (never the expected answer itself beyond what the label says). */
function failure(step: WebCheck, raw: WebRawResult): string {
  if (raw.error === 'selector') return `選擇器 \`${'selector' in step ? step.selector : ''}\` 無法使用。`;
  if (raw.error) return '這個檢查無法執行。';
  if (raw.missing) return `頁面上找不到 \`${raw.from && step.check === 'box' ? step.from : raw.from && step.check === 'hit' ? step.top : 'selector' in step ? step.selector : ''}\`。`;
  // W11–W13: a result answered outside the frame (types, tests) carries its own words.
  if (raw.detail) return raw.detail;
  switch (step.check) {
    case 'count': return `目前有 ${raw.actual} 個 \`${step.selector}\`。`;
    case 'text': return `\`${step.selector}\` 目前的文字是${quote(raw.actual ?? '')}。`;
    case 'attr': return step.match === 'absent' ? `\`${step.selector}\` 仍然有 ${step.name} 屬性。` : raw.absent ? `\`${step.selector}\` 沒有 ${step.name} 屬性。` : `\`${step.selector}\` 的 ${step.name} 目前是${quote(raw.actual ?? '')}。`;
    case 'style': return `\`${step.selector}\`${step.pseudo ?? ''} 的 ${step.property} 計算後是 ${raw.actual || '（空白）'}。`;
    case 'hit': return raw.actual ? `\`${step.selector}\` 的中心點上，畫在最上面的是 ${raw.actual}。` : `\`${step.selector}\` 的中心點不在畫面內。`;
    case 'box': return `\`${step.selector}\` 的${BOX[step.measure]}目前是 ${raw.actual}px${step.op === 'min' ? `，至少要 ${step.value}px` : step.op === 'max' ? `，最多只能 ${step.value}px` : ''}。`;
    case 'value': return typeof step.value === 'boolean' ? `\`${step.selector}\` 目前${raw.actual === 'true' ? '已勾選' : '沒有勾選'}。` : `\`${step.selector}\` 目前的值是${quote(raw.actual ?? '')}。`;
    case 'name': return raw.actual ? `\`${step.selector}\` 目前的無障礙名稱是${quote(raw.actual)}。` : `\`${step.selector}\` 沒有無障礙名稱（螢幕閱讀器唸不出它是什麼）。`;
    case 'role': return `\`${step.selector}\` 目前的角色是 ${raw.actual}。`;
    case 'label': return raw.actual ? `\`${step.selector}\` 目前的標籤文字是${quote(raw.actual)}。` : `\`${step.selector}\` 沒有標籤（沒有對應的 label，也沒有 aria-label）。`;
    case 'headings': return raw.actual ? `頁面的標題依序是 ${raw.actual.split(' ').join('、')}。` : '頁面沒有任何標題。';
    case 'focus': return raw.actual ? `目前的焦點在 ${raw.actual}。` : '目前沒有元素取得焦點。';
    case 'console': return raw.actual ? `主控台目前的輸出：${raw.actual.split('\n').map(quote).join('、')}。` : '主控台目前沒有任何輸出。';
    case 'submitted': return step.data && raw.actual !== '0' && raw.actual?.startsWith('{') ? `最後一次送出的資料是 ${raw.actual}。` : `表單目前送出了 ${raw.actual ?? 0} 次。`;
    case 'request': return raw.sent ? `最後一次 ${step.method ?? 'GET'} ${step.path} 送出的內容是 ${raw.actual || '（空白）'}。` : raw.actual ? `頁面目前送出的請求：${raw.actual}。` : '頁面還沒有送出任何請求。';
    case 'worker': return `Service Worker 目前的狀態：${WORKER_TEXT[(raw.actual ?? 'none').split('+')[0]] ?? raw.actual}${(raw.actual ?? '').includes('+controlling') ? '，頁面由它控制' : '，頁面沒有被任何 Service Worker 控制'}。`;
    case 'cache': return step.match === 'absent' ? `快取裡仍然有 ${step.path}（${raw.actual}）。` : raw.actual ? `快取目前的內容：${raw.actual}。` : '快取目前是空的（沒有任何快取）。';
    case 'types': return typesFailure(step, raw);
    case 'storage': return step.match === 'absent' ? `${step.area === 'session' ? 'sessionStorage' : 'localStorage'} 仍然有 ${step.key}，值是${quote(raw.actual ?? '')}。` : raw.absent ? `${step.area === 'session' ? 'sessionStorage' : 'localStorage'} 裡沒有 ${step.key}。` : `${step.area === 'session' ? 'sessionStorage' : 'localStorage'} 的 ${step.key} 目前是${quote(raw.actual ?? '')}。`;
    case 'cookie': return step.match === 'absent' ? `Cookie ${step.name} 還在，值是${quote(raw.actual ?? '')}。` : raw.absent ? `沒有名為 ${step.name} 的 Cookie。` : `Cookie ${step.name} 目前是${quote(raw.actual ?? '')}。`;
    case 'navigated': return raw.actual ? `最後點擊的連結前往${quote(raw.actual)}。` : '還沒有點擊任何連結。';
    case 'doctype': return raw.actual ? '頁面沒有以標準模式顯示。' : '頁面沒有 <!DOCTYPE html>。';
    // tests, route, client, model-error, and (UI-0) the design checks: answered outside the frame, with their own words.
    default: return '';
  }
}
/**
 * W11: why a types check failed. The compiler's own messages are shown as they are (the lesson teaches reading them).
 * W12: a module page's result carries its own words (modules-frame.ts).
 */
function typesFailure(step: Extract<WebCheck, { check: 'types' }>, raw: WebRawResult): string {
  if (step.clean) return `編譯器在 script.ts 找到型別錯誤：${raw.actual}`;
  if (step.error !== undefined) return raw.actual ? `script.ts 目前的診斷：${raw.actual}` : 'script.ts 目前沒有任何型別錯誤。';
  if (step.accepts !== undefined) return `編譯器不接受這個用法：${raw.actual}`;
  return raw.actual ? `編譯器回報的是另一種錯誤：${raw.actual}` : '編譯器接受了這個用法：沒有回報任何型別錯誤。';
}
const BOX: Record<Extract<WebCheck, { check: 'box' }>['measure'], string> = { width: '寬度', height: '高度', left: '左邊位置', top: '上邊位置', right: '右邊位置', bottom: '下邊位置' };

/** The shown results of a run: one per check; an action that found no element fails the checks after it with a note. */
export function judge(steps: WebStep[], raw: WebRawResult[]): WebCheckResult[] {
  const results: WebCheckResult[] = [];
  let blocked = '', unsized = '';
  steps.forEach((step, i) => {
    const r = raw[i] ?? { ok: false, error: 'missing' };
    if (!isWebCheck(step)) {
      // RWD-0: a check after a resize that did not happen would measure the page at another width, so it is not believed
      // (until a later resize succeeds).
      if (step.do === 'resize') unsized = r.ok ? '' : `無法${actionText(step)}：這個操作無法執行。`;
      else if (!r.ok && !blocked) blocked = `無法${actionText(step)}：${r.missing ? '頁面上找不到這個元素' : '這個操作無法執行'}。`;
      return;
    }
    const ok = r.ok && !unsized;
    if (r.late && !unsized && !blocked) { results.push({ label: step.label, ok: false, unfinished: true, message: r.detail ?? '' }); return; }
    results.push({ label: step.label, ok, message: ok ? '' : unsized || blocked || failure(step, r) });
  });
  return results;
}

/**
 * Checks an exercise's page as edited: the steps on the page itself, then on each variant. A run that times out (an
 * endless loop, a page that never loads, a device too busy) leaves every check unfinished with that reason: not passed,
 * and not said to be wrong either.
 */
export async function checkWebExercise(exercise: WebExercise, edited: WebFilesPart, run: WebRunner): Promise<WebVerdict> {
  const viewport = exercise.viewport ?? WEB_VIEWPORT;
  let results: WebCheckResult[], lines: WebConsoleLine[] = [];
  try {
    const shown = await run({ files: mergeFiles(exercise.fixed, edited), steps: exercise.steps, viewport, setup: exercise.setup });
    results = judge(exercise.steps, shown.results);
    lines = shown.console;
  } catch (x) {
    const message = tsFailureMessage(x) ?? TIMEOUT_MESSAGE;
    results = exercise.steps.filter(isWebCheck).map(s => ({ label: s.label, ok: false, unfinished: true, message }));
  }
  const hidden: WebVerdict['hidden'] = [];
  for (const variant of exercise.variants ?? []) {
    try {
      const r = await run({ files: mergeFiles(mergeFiles(exercise.fixed, variant.fixed ?? {}), edited), steps: variant.steps, viewport, setup: variant.setup ?? exercise.setup });
      const checks = judge(variant.steps, r.results), ok = checks.every(c => c.ok);
      hidden.push({ title: variant.title, ok, ...(!ok && checks.every(c => c.ok || c.unfinished) ? { unfinished: true, message: `換了頁面資料之後，有測試${LATE_MESSAGE}` } : {}) });
    } catch (x) { hidden.push({ title: variant.title, ok: false, unfinished: true, message: tsFailureMessage(x) ?? HIDDEN_TIMEOUT_MESSAGE }); }
  }
  return { ok: results.every(r => r.ok) && hidden.every(h => h.ok), results, hidden, console: lines };
}
/**
 * FIX-HYDRATION: a run not answered within WEB_LIMITS.timeoutMs (a timeout never passes; the limit is unchanged). Either
 * cause is possible, so the message names both: a program that does not stop, or a device too busy at the time.
 */
export const TIMEOUT_MESSAGE = `頁面沒有在 ${WEB_LIMITS.timeoutMs / 1000} 秒內完成載入與檢查。可能是程式停不下來（例如不會結束的迴圈），也可能是這台裝置當時太忙；確認程式會結束之後，再按一次「檢查」。`;
/** FIX-CHECK-TURNS: what follows the name of a test that ran out of real time (tests-frame.ts). */
export const LATE_MESSAGE = '沒有在時間內跑完，所以這項沒有檢查完：可能是程式停不下來（例如不會結束的迴圈），也可能是這台裝置當時太忙；確認程式會結束之後，再按一次「檢查」。';
/** The same for a hidden variant, which otherwise shows pass or fail only. */
export const HIDDEN_TIMEOUT_MESSAGE = `換了頁面資料之後，頁面沒有在 ${WEB_LIMITS.timeoutMs / 1000} 秒內完成載入與檢查，所以這項沒有檢查完：可能是程式在這份資料下停不下來，也可能是這台裝置當時太忙。`;
/** W11: the compiler could not be loaded (no connection the first time it is needed). The error a TsCompiler rejects with carries this name. */
export const TS_UNAVAILABLE = 'typescript-unavailable';
export const TS_UNAVAILABLE_MESSAGE = '無法載入 TypeScript 編譯器（第一次使用需要網路連線）：這次沒有檢查。請確認連線後再試一次。';
/** W11: the compiler stopped (a check not answered in time, or its worker ended); it is started again for the next question. */
export const TS_STOPPED = 'typescript-stopped';
export const TS_STOPPED_MESSAGE = 'TypeScript 編譯器沒有在時間內完成檢查，已經重新啟動：這次沒有檢查。請再試一次。';
/** UI-0: the design support could not be loaded (no connection the first time a page has design checks). */
export const DESIGN_UNAVAILABLE = 'design-unavailable';
export const DESIGN_UNAVAILABLE_MESSAGE = '無法載入設計檢查的程式（第一次使用需要網路連線）：這次沒有檢查。請確認連線後再試一次。';
/** The message for a TsCompiler's rejection (UI-0: or the design support's), or undefined when the error is not theirs. */
export function tsFailureMessage(x: unknown): string | undefined {
  if (!(x instanceof Error)) return undefined;
  return x.message === TS_UNAVAILABLE ? TS_UNAVAILABLE_MESSAGE : x.message === TS_STOPPED ? TS_STOPPED_MESSAGE : x.message === DESIGN_UNAVAILABLE ? DESIGN_UNAVAILABLE_MESSAGE : undefined;
}

/**
 * UI-0 (W15, W16): a design step: a check the frame measures and the parent page judges (design.ts), loaded the first
 * time a page has one: contrast, color, scale, rank, grouping, align, same, distinct, an `every` on another check, and a
 * style check that matches by `includes`. Every other step is answered as before, by the harness alone.
 */
export const isDesignStep = (s: WebStep) => isWebCheck(s) && (['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(s.check) || ('every' in s && s.every === true) || (s.check === 'style' && s.match === 'includes'));
/** UI-0: wraps a runner so that it judges design steps (design-frame.ts withDesign); loaded the first time a page has them. */
export type WebDesignLoader = () => Promise<(run: WebRunner) => WebRunner>;
/** UI-0: a run with a design step goes through the design support; any other run is the runner's own, as before. */
export const withDesignChecks = (run: WebRunner, design: WebDesignLoader): WebRunner => page => page.steps.some(isDesignStep) ? design().then(wrap => wrap(run)(page)) : run(page);
/** W17: a step that forces an element state, answered by the states part of the frame (states-frame.ts withStates). */
export const isStateStep = (s: WebStep) => !isWebCheck(s) && s.do === 'state';
/**
 * W17: a run with a `state` step goes through the states support, loaded the first time a page has one (it rejects with
 * DESIGN_UNAVAILABLE when it cannot be loaded); any other run is the runner's own, as before: no part, no rewriting.
 */
export const withStateSteps = (run: WebRunner, states: WebDesignLoader): WebRunner => page => page.steps.some(isStateStep) ? states().then(wrap => wrap(run)(page)) : run(page);

/** W11: checks a script.ts and gives its JavaScript; each probe is checked as code written after the file. */
export type TsCompiler = (source: string, probes: string[]) => Promise<TsOutcome>;
/** W12: checks a page's modules together and gives each one's JavaScript; each probe is a module of its own beside them. */
export type TsModuleCompiler = (modules: Record<string, string>, probes: string[]) => Promise<TsModulesOutcome>;
/** W12: React's files for the frame, by module name; rejects with TS_UNAVAILABLE when they cannot be loaded. */
export type WebRuntimeLoader = () => Promise<Record<string, string>>;
/**
 * W12: a module page's part of its document: from the page's HTML (loops guarded, style sheet in place) and the frame's
 * harness, the HTML with its entry booted, the registry's scripts for the end of the body, and the harness with its
 * module part (modules-frame.ts).
 */
export type WebModuleFrame = (html: string, harness: string) => [html: string, registry: string, harness: string];
/**
 * W12: what a module page needs in the frame besides its files: each module as the JavaScript the compiler made, with
 * its line map, React's files when the modules use React, and the frame part that puts them in the document.
 */
export interface WebBuild { modules: Record<string, TsModuleOutput>; runtime?: Record<string, string>; frame: WebModuleFrame }
/**
 * W12: everything a page with modules needs beyond every other page, loaded the first time a page has modules
 * (modules-frame.ts): `prepare` checks the modules and builds the page's frame part (the lesson page's preview), `run`
 * runs a module page through a runner and answers its types checks (Check, the tests, the publish gate's browser).
 */
export interface WebModuleSupport {
  /** W14: `setup` tells whether the page's server streams (the stream part goes into the frame) and a Next app page's address. */
  prepare(modules: Record<string, string>, probes: string[], setup?: WebSetup): Promise<{ diagnostics: TsDiagnostic[]; probes: TsDiagnostic[][]; build: WebBuild; tests?: WebTestSupport; next?: WebNextSupport }>;
  run(page: Parameters<WebRunner>[0], run: WebRunner): Promise<WebRun>;
}
/**
 * W13 (FE-3): what a page with test files needs beyond a module page, loaded the first time a page has them
 * (components/curriculum/webcode-tests.tsx with lib/webcode/tests-frame.ts): the frame's test part, the answer to a
 * tests check from the run's report, and the lesson page's test results panel (`report` undefined: not run yet).
 */
export interface WebTestSupport {
  part: string;
  result(step: Extract<WebCheck, { check: 'tests' }>, report: WebTestReport | null | undefined): WebRawResult;
  /** `report`: the preview frame's last report (undefined until it reports); its `tests` are what the panel shows. */
  Panel: ComponentType<{ title: string; report?: Pick<WebReport, 'tests'> }>;
}
/**
 * W14 (FE-4): what a Next app page needs beyond a module page, loaded the first time a page is one
 * (components/curriculum/webcode-next.tsx with lib/webcode/next-frame.ts and next-model.ts): the lesson page's panel
 * (the address bar, the build report, what is sent to the browser and the model's errors). `send` posts a message to
 * the preview's frame (the address bar's reload).
 */
export interface WebNextSupport {
  Panel: ComponentType<{ title: string; report?: Pick<WebReport, 'next'>; send?: (message: { kind: string; url?: string }) => void }>;
}
/** W12: the module support, loaded when first needed; rejects with TS_UNAVAILABLE when it cannot be. */
export type WebModulesLoader = () => Promise<WebModuleSupport>;
const firstFew = (list: TsDiagnostic[]) => list.slice(0, 3).map(diagnosticLine).join('；') + (list.length > 3 ? `；還有 ${list.length - 3} 個` : '');
/** The raw result of a types check, from what the compiler said (`probe`: the diagnostics of this check's own code). */
function typesResult(step: Extract<WebCheck, { check: 'types' }>, outcome: TsOutcome, probe: TsDiagnostic[] | undefined): WebRawResult {
  if (step.clean) return { ok: outcome.diagnostics.length === 0, actual: firstFew(outcome.diagnostics) };
  if (step.error !== undefined) return { ok: outcome.diagnostics.some(d => d.code === step.error && (step.line === undefined || d.line === step.line)), actual: firstFew(outcome.diagnostics) };
  const found = probe ?? [];
  if (step.accepts !== undefined) return { ok: found.length === 0, actual: firstFew(found) };
  return { ok: step.code === undefined ? found.length > 0 : found.some(d => d.code === step.code), actual: firstFew(found) };
}
/**
 * W11: a runner for pages that may have a script.ts. The file is checked and transpiled first; the frame runs the page
 * with the resulting JavaScript, and every types check is answered from what the compiler said. A page without
 * script.ts goes to the frame as it is. W12: a page with modules goes to the module support (`modules`).
 */
export function withTypeScript(run: WebRunner, compile: TsCompiler, modules?: WebModulesLoader): WebRunner {
  return async page => {
    if (page.files.modules !== undefined) { if (!modules) throw new Error(TS_UNAVAILABLE); return (await modules()).run(page, run); }
    const { ts, ...rest } = page.files;
    if (ts === undefined) return run(page);
    const asked = page.steps.map((s, i) => isWebCheck(s) && s.check === 'types' ? i : -1).filter(i => i >= 0);
    const withCode = asked.filter(i => { const s = page.steps[i] as Extract<WebCheck, { check: 'types' }>; return s.accepts !== undefined || s.rejects !== undefined; });
    const outcome = await compile(ts, withCode.map(i => { const s = page.steps[i] as Extract<WebCheck, { check: 'types' }>; return (s.accepts ?? s.rejects)!; }));
    const r = await run({ ...page, files: { ...rest, js: outcome.js } });
    const results = r.results.slice();
    for (const i of asked) results[i] = typesResult(page.steps[i] as Extract<WebCheck, { check: 'types' }>, outcome, outcome.probes[withCode.indexOf(i)]);
    return { ...r, results, diagnostics: outcome.diagnostics };
  };
}

// ---- validation -------------------------------------------------------------------------------------------------
const ACTIONS = ['click', 'input', 'select', 'check', 'key', 'submit', 'scroll', 'dispatch', 'pointer', 'tab', 'resize', 'network', 'wait', 'navigate', 'state'];
/** W17: the states a `state` step forces. */
const FORCED_STATES: readonly string[] = ['hover', 'focus-visible', 'active'];
/**
 * W17: a selector that asks for :hover or :active: a script cannot make the real states happen in a check, so such a
 * step would never match; the `state` step forces them on the element, and the step selects the element itself.
 */
function forcedStateProblem(selector: unknown, at: string): string[] {
  const used = typeof selector === 'string' ? /:(hover|active)\b/.exec(selector) : null;
  return used ? [`${at} selects with :${used[1]}, which a check cannot make happen: force it with { do: 'state', selector, state: '${used[1]}' } first, and select the element itself`] : [];
}
const CHECKS = ['route', 'client', 'model-error', 'tests', 'types', 'worker', 'cache', 'name', 'role', 'request', 'storage', 'cookie', 'count', 'text', 'attr', 'style', 'box', 'hit', 'value', 'label', 'headings', 'focus', 'console', 'submitted', 'navigated', 'doctype',
  'contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'];

/** UI-0 (W15): the checks that may ask `every` match to pass. */
const EVERY_CHECKS = ['text', 'attr', 'style', 'box', 'name', 'role', 'contrast', 'color'];
/** W16: shorthands compute to several values (gap: 12px 8px), so a scale or same step names their longhands (row-gap, column-gap). */
const SHORTHANDS = ['margin', 'padding', 'gap', 'grid-gap', 'inset', 'inset-block', 'inset-inline', 'margin-block', 'margin-inline', 'padding-block', 'padding-inline', 'border', 'border-width', 'border-style', 'border-color',
  'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'outline', 'font', 'background', 'flex', 'grid', 'grid-template', 'columns', 'text-decoration', 'transition', 'animation', 'place-items', 'place-content', 'place-self', 'overflow', 'list-style'];
/** W16: a computed property (a longhand, lower case) or one of the measures a step may name. */
const propertyName = (p: unknown, measures: string[]) => typeof p === 'string' && (/^[a-z][a-z-]*$/.test(p) || measures.includes(p));
const isRange = (r: unknown, low: number, high: number, ordered: boolean) => Array.isArray(r) && r.length === 2 && r.every(v => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high) && (!ordered || r[0] <= r[1]);
const positive = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0;
const atLeastZero = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
/**
 * UI-0 (W15, W16): the categories a design check may state. Contrast is WCAG's (A), or the lesson's own threshold with a
 * min (B); a scale is the lesson's (B), or a minimum size of the box (`:width`, `:height`, only a min) as a measurable
 * requirement (A); distinct asking for a difference that is not color is WCAG 1.4.1's (A) or the lesson's (B), otherwise
 * the lesson's required states (B) or guidance on emphasis (C); rank is guidance on hierarchy (C) or the lesson's order of a
 * type scale (B); grouping is guidance (C); color, align and same are the lesson's (B).
 */
function designCategories(s: WebCheck): DesignCategory[] | undefined {
  switch (s.check) {
    case 'contrast': return [s.min === undefined ? 'A' : 'B'];
    case 'scale': return Array.isArray(s.properties) && s.properties.length > 0 && s.properties.every(x => x === ':width' || x === ':height') && s.min !== undefined && s.values === undefined && s.step === undefined && s.max === undefined ? ['B', 'A'] : ['B'];
    case 'distinct': return s.nonColor ? ['A', 'B'] : ['B', 'C'];
    case 'rank': return ['C', 'B'];
    case 'grouping': return ['C'];
    case 'color': case 'align': case 'same': return ['B'];
    default: return undefined;
  }
}
/** UI-0 (W15, W16): the shape of the design checks (UI0_DESIGN_LAB_CAPABILITY §3.8). */
function designProblems(s: WebCheck, at: string): string[] {
  const p: string[] = [];
  const allowed = designCategories(s);
  if (allowed && !allowed.includes((s as { category?: DesignCategory }).category as DesignCategory)) p.push(`${at} states its category: ${allowed.join(' or ')} (A: an objective standard; B: this lesson's design constraint; C: design guidance)`);
  if ('every' in s && s.every !== undefined && (s.every !== true || !EVERY_CHECKS.includes(s.check))) p.push(`${at}: every is true, on a text, attr, style, box, name, role, contrast or color check`);
  // FE13: :focus never holds in a check frame (FIX-FOCUS), in these selectors neither.
  const more = s.check === 'rank' || s.check === 'distinct' ? s.selectors : s.check === 'contrast' ? [s.against] : s.check === 'align' ? [s.grid?.container] : [];
  if (Array.isArray(more) && more.some(x => typeof x === 'string' && /:focus\b/.test(x))) p.push(`${at} selects with :focus, which never matches in a check (its frame does not have the window's focus): use { check: 'focus', selector } for where the focus is`);
  // W17: nor :hover and :active, which no check can make happen.
  if (Array.isArray(more)) p.push(...more.flatMap(x => forcedStateProblem(x, at)).slice(0, 1));
  if (s.check === 'style' && s.match !== undefined && s.match !== 'equals' && s.match !== 'includes') p.push(`${at}: match is equals or includes`);
  if (s.check === 'contrast') {
    const part = s.part ?? 'text';
    if (!['text', 'background', 'border', 'outline'].includes(part)) p.push(`${at} measures the text, background, border or outline`);
    if (s.pseudo !== undefined && !['::before', '::after', '::placeholder'].includes(s.pseudo)) p.push(`${at} reads ::before, ::after or ::placeholder`);
    if (s.level !== undefined && s.level !== 'AA' && s.level !== 'AAA') p.push(`${at} asks for AA or AAA`);
    if (s.min !== undefined && !(typeof s.min === 'number' && s.min >= 1 && s.min <= 21)) p.push(`${at} gives a minimum ratio of 1–21`);
    if (s.min !== undefined && s.level !== undefined) p.push(`${at} gives a level or a min, not both`);
    if (s.level !== undefined && part !== 'text') p.push(`${at} asks for a level of text only (a part that is not text needs 3:1, or a min)`);
    if (s.against !== undefined && (part === 'text' || typeof s.against !== 'string' || !s.against.trim())) p.push(`${at} compares with another element's background (against) only for a part that is not text`);
  }
  if (s.check === 'color') {
    if (s.hue === undefined && s.saturation === undefined && s.lightness === undefined) p.push(`${at} asks for a range of hue, saturation or lightness`);
    if (s.hue !== undefined && !isRange(s.hue, 0, 360, false)) p.push(`${at} gives the hue as [from, to] in degrees, 0–360 (from above to crosses 0)`);
    for (const k of ['saturation', 'lightness'] as const) if (s[k] !== undefined && !isRange(s[k], 0, 100, true)) p.push(`${at} gives the ${k} as [from, to] in percent, 0–100, from ≤ to`);
    if (s.property !== undefined && !propertyName(s.property, [])) p.push(`${at} names a color property (like background-color)`);
    if (s.pseudo !== undefined && !['::before', '::after'].includes(s.pseudo)) p.push(`${at} reads ::before or ::after`);
  }
  if (s.check === 'scale') {
    if (!Array.isArray(s.properties) || !s.properties.length || !s.properties.every(x => propertyName(x, [':width', ':height']))) p.push(`${at} needs properties: longhand CSS properties, :width or :height`);
    else for (const x of s.properties) if (SHORTHANDS.includes(x)) p.push(`${at}: ${x} is a shorthand (its computed value may be several lengths); name its longhands`);
    if (s.values === undefined && s.step === undefined && s.min === undefined && s.max === undefined) p.push(`${at} asks for values, a step, a min or a max`);
    if (s.values !== undefined && !(Array.isArray(s.values) && s.values.length > 0 && s.values.every(atLeastZero))) p.push(`${at} gives the scale's values as numbers of 0 or more`);
    if (s.step !== undefined && !positive(s.step)) p.push(`${at} gives a step above 0`);
    if ([s.min, s.max].some(v => v !== undefined && !(typeof v === 'number' && Number.isFinite(v))) || (s.min !== undefined && s.max !== undefined && s.min > s.max)) p.push(`${at} gives a min and a max as numbers, min ≤ max`);
    if (s.per !== undefined && s.per !== 'px' && s.per !== 'em') p.push(`${at} measures per px or em`);
  }
  if (s.check === 'rank' || s.check === 'distinct') {
    if (!Array.isArray(s.selectors) || s.selectors.length < 2 || s.selectors.length > 6 || !s.selectors.every(x => typeof x === 'string' && x.trim())) p.push(`${at} needs 2–6 selectors`);
    else if (new Set(s.selectors).size !== s.selectors.length) p.push(`${at} names each selector once`);
  }
  if (s.check === 'rank') {
    if (!['font-size', 'font-weight', 'area', 'contrast', 'luminance', 'top', 'left'].includes(s.by)) p.push(`${at} ranks by font-size, font-weight, area, contrast, luminance, top or left`);
    if (s.part !== undefined && (!['text', 'background'].includes(s.part) || (s.by !== 'contrast' && s.by !== 'luminance'))) p.push(`${at} measures the text or the background, when it ranks by contrast or luminance`);
    if (s.ties !== undefined && s.ties !== true) p.push(`${at}: ties is true or not given`);
  }
  if (s.check === 'grouping') {
    if (!Array.isArray(s.groups) || s.groups.length < 2 || !s.groups.every(n => Number.isInteger(n) && n >= 1) || !s.groups.some(n => n >= 2)) p.push(`${at} needs two groups or more, of 1 element or more, one of them with two or more`);
    if (!(typeof s.factor === 'number' && Number.isFinite(s.factor) && s.factor >= 1)) p.push(`${at} needs a factor of 1 or more (the course's rule: the gap between groups is at least factor × the gap within one)`);
    if (s.axis !== undefined && s.axis !== 'x' && s.axis !== 'y') p.push(`${at} measures along y or x`);
  }
  if (s.check === 'align') {
    if (!['left', 'right', 'center', 'top', 'bottom', 'both'].includes(s.edge)) p.push(`${at} aligns the left, right, center, top or bottom edge, or both on a grid`);
    if (s.grid === undefined && s.edge === 'both') p.push(`${at} aligns both edges only on a grid's column lines`);
    if (s.grid !== undefined) {
      const g = s.grid;
      if (!g || typeof g.container !== 'string' || !g.container.trim() || !(Number.isInteger(g.columns) && g.columns >= 1 && g.columns <= 24) || !atLeastZero(g.gutter) || (g.margin !== undefined && !atLeastZero(g.margin))) p.push(`${at} lays a grid in a container: 1–24 columns, a gutter and a margin of 0 or more`);
      if (!['left', 'right', 'both'].includes(s.edge)) p.push(`${at} puts the left, the right or both edges on a grid's column lines`);
    }
    if (s.tolerance !== undefined && !(atLeastZero(s.tolerance) && s.tolerance <= 16)) p.push(`${at} gives a tolerance of 0–16 px`);
  }
  if (s.check === 'same' && (!Array.isArray(s.properties) || !s.properties.length || !s.properties.every(x => propertyName(x, [':width', ':height', ':text', ':before', ':after', ':icons'])))) p.push(`${at} needs properties to compare: CSS properties, or :width, :height, :text, :before, :after, :icons`);
  if (s.check === 'distinct') {
    if (s.properties !== undefined && (!Array.isArray(s.properties) || !s.properties.length || !s.properties.every(x => propertyName(x, [':width', ':height', ':text', ':before', ':after', ':icons'])))) p.push(`${at}: properties, when given, are CSS properties, or :width, :height, :text, :before, :after, :icons`);
    if (s.nonColor !== undefined && s.nonColor !== true) p.push(`${at}: nonColor is true or not given`);
  }
  return p;
}

function stepProblems(steps: WebStep[], where: string): string[] {
  const problems: string[] = [];
  if (!Array.isArray(steps) || !steps.some(isWebCheck)) problems.push(`${where} needs at least one check`);
  if (steps.length > WEB_LIMITS.steps) problems.push(`${where} has more than ${WEB_LIMITS.steps} steps`);
  let waited = 0;
  steps.forEach((s, i) => {
    const at = `${where}: step ${i + 1}`;
    // FE13: :focus (and :focus-visible, :focus-within) do not match in a check frame: the focus the page moves is kept in
    // it and the window's stays with the learner (FIX-FOCUS, focus-frame.ts). Where the focus is, is the focus check's
    // (document.activeElement); how an element with the focus looks, is a `state` step's (W17).
    if ('selector' in s && typeof s.selector === 'string' && /:focus\b/.test(s.selector)) problems.push(`${at} selects with :focus, which never matches in a check (its frame does not have the window's focus): use { check: 'focus', selector } for where the focus is`);
    if ('selector' in s) problems.push(...forcedStateProblem(s.selector, at));
    if (isWebCheck(s)) {
      if (!CHECKS.includes(s.check)) problems.push(`${at} is an unknown check ${s.check}`);
      if (!s.label?.trim()) problems.push(`${at} needs a label`);
      if ('selector' in s && !s.selector.trim()) problems.push(`${at} needs a selector`);
      if (s.check === 'count' && (!Number.isInteger(s.count) || s.count < 0)) problems.push(`${at} needs a count of 0 or more`);
      if (s.check === 'box' && !Number.isFinite(s.value)) problems.push(`${at} needs a number`);
      if (s.check === 'types') {
        const asked = [s.clean !== undefined, s.error !== undefined, s.accepts !== undefined, s.rejects !== undefined].filter(Boolean).length;
        if (asked !== 1 || (s.clean !== undefined && s.clean !== true)) problems.push(`${at} asks one thing of the compiler: clean, error, accepts or rejects`);
        if ((s.accepts !== undefined && !s.accepts.trim()) || (s.rejects !== undefined && !s.rejects.trim())) problems.push(`${at} needs the code to try`);
        if ([s.error, s.code].some(c => c !== undefined && !(Number.isInteger(c) && c >= 1000 && c <= 99999))) problems.push(`${at} names a TS code (a number like 2322)`);
        if (s.line !== undefined && !(s.error !== undefined && Number.isInteger(s.line) && s.line >= 1)) problems.push(`${at} gives a line only with an error, from 1`);
        if (s.code !== undefined && s.rejects === undefined) problems.push(`${at} gives a code only with rejects`);
        // W12: which module the error is in (the page must have it: see webContentProblems).
        // W14: or a Next app page's module (app/page.tsx).
        if (s.file !== undefined && !(s.error !== undefined && typeof s.file === 'string' && (WEB_MODULE_NAME.test(s.file) || NEXT_MODULE_NAME.test(s.file)))) problems.push(`${at} names a module (like App.tsx) only with an error`);
      }
      // W14: what the Next.js model answers.
      if (s.check === 'route') {
        if (typeof s.path !== 'string' || !s.path.startsWith('/')) problems.push(`${at} needs a route pattern or URL starting with /`);
        if (s.kind === undefined && s.status === undefined && s.params === undefined) problems.push(`${at} asks for a kind, a status or the prerendered params`);
        if (s.kind !== undefined && !['static', 'ssg', 'dynamic'].includes(s.kind)) problems.push(`${at} has a kind: static, ssg or dynamic`);
        if (s.status !== undefined && ![200, 404, 500].includes(s.status)) problems.push(`${at} has a status: 200, 404 or 500`);
        if (s.params !== undefined && !(Array.isArray(s.params) && s.params.every(p => typeof p === 'string' && p.startsWith('/')))) problems.push(`${at} lists the prerendered paths (each starting with /)`);
      }
      if (s.check === 'client' && (typeof s.module !== 'string' || !NEXT_MODULE_NAME.test(s.module) || typeof s.shipped !== 'boolean')) problems.push(`${at} names a module of the app (like components/AddToCart.tsx) and whether it is shipped`);
      if (s.check === 'model-error') {
        if (s.rule !== undefined && !NEXT_MODEL_RULES.includes(s.rule)) problems.push(`${at} names a rule of the model (${NEXT_MODEL_RULES.join(', ')})`);
        if (s.file !== undefined && !(typeof s.file === 'string' && NEXT_MODULE_NAME.test(s.file))) problems.push(`${at} names a module of the app`);
        if (s.match !== undefined && s.match !== 'absent') problems.push(`${at}: match is 'absent' or not given`);
      }
      if (s.check === 'tests') {
        if (typeof s.pass !== 'boolean') problems.push(`${at} says whether the tests pass (pass: true) or fail (pass: false)`);
        if (s.min !== undefined && !(s.pass === true && Number.isInteger(s.min) && s.min >= 1)) problems.push(`${at} asks for at least min tests (a positive integer) only with pass: true`);
        if (s.name !== undefined && !(typeof s.name === 'string' && s.name.trim())) problems.push(`${at} names a test by a part of its name`);
      }
      if (s.check === 'hit' && !s.top?.trim()) problems.push(`${at} needs the element expected on top`);
      if (s.check === 'style' && (!s.property.trim() || ![s.value].flat().every(v => v.trim()))) problems.push(`${at} needs a property and a value`);
      if (s.check === 'console' && !Array.isArray(s.lines)) problems.push(`${at} needs its lines`);
      if (s.check === 'attr' && !s.name.trim()) problems.push(`${at} needs an attribute name`);
      if (s.check === 'role' && !s.role?.trim()) problems.push(`${at} needs a role`);
      if (s.check === 'request' && !s.path?.startsWith('/')) problems.push(`${at} needs a path starting with /`);
      if (s.check === 'request' && s.state !== undefined && !['open', 'done', 'error', 'cancelled'].includes(s.state)) problems.push(`${at} asks for a stream's state: open, done, error or cancelled`);
      if (s.check === 'storage' && !s.key?.trim()) problems.push(`${at} needs a key`);
      if (s.check === 'cookie' && !s.name?.trim()) problems.push(`${at} needs a cookie name`);
      problems.push(...designProblems(s, at));
    } else {
      if (!ACTIONS.includes(s.do)) problems.push(`${at} is an unknown action ${(s as { do: string }).do}`);
      if (s.do === 'wait') { waited += s.ms; if (!(s.ms > 0 && s.ms <= WEB_LIMITS.waitStep)) problems.push(`${at} waits 1–${WEB_LIMITS.waitStep} ms`); }
      else if (s.do === 'dispatch' && !/^[a-zA-Z][\w:-]*$/.test(s.event ?? '')) problems.push(`${at} needs an event type`);
      else if (s.do === 'scroll' && !(Number.isFinite(s.top) && s.top >= 0)) problems.push(`${at} scrolls to an offset of 0 or more`);
      else if (s.do === 'pointer' && (!['down', 'move', 'up', 'cancel'].includes(s.type) || [s.x, s.y].some(v => v !== undefined && !Number.isFinite(v)))) problems.push(`${at} presses, moves, lifts or cancels a pointer, at numbers`);
      else if (s.do === 'resize') { if (!(Number.isInteger(s.width) && s.width >= 240 && s.width <= 1600) || (s.height !== undefined && !(Number.isInteger(s.height) && s.height >= 200 && s.height <= 1200))) problems.push(`${at} resizes to a width of 240–1600 (and a height of 200–1200)`); }
      else if (s.do === 'network') { if (typeof s.online !== 'boolean') problems.push(`${at} says whether the network is there`); }
      else if (s.do === 'navigate') { if (typeof s.path !== 'string' || !s.path.startsWith('/')) problems.push(`${at} navigates to a path starting with /`); }
      else if (s.do === 'state') {
        if (typeof s.selector !== 'string' || !s.selector.trim()) problems.push(`${at} needs a selector`);
        if (!FORCED_STATES.includes(s.state)) problems.push(`${at} forces hover, focus-visible or active`);
        if (s.on !== undefined && typeof s.on !== 'boolean') problems.push(`${at}: on is true or false (true when not given)`);
      }
      else if (s.do !== 'tab' && !s.selector?.trim()) problems.push(`${at} needs a selector`);
    }
  });
  if (waited > WEB_LIMITS.waitTotal) problems.push(`${where} waits more than ${WEB_LIMITS.waitTotal} ms in all`);
  return problems;
}
/** W13: how many test files a page may have, besides its WEB_LIMITS.modules modules. */
const TEST_FILE_LIMIT = 4;
/** W13: the page (or part) has test files. */
const hasTestFiles = (files: WebFilesPart | undefined) => moduleNames(files ?? {}).some(n => WEB_TEST_NAME.test(n));
/**
 * W12: a part's module files: names a module may have, text within the limits, not too many. W13: test files count apart.
 * W14: a Next app page's modules are named by their folders (app/page.tsx); their names, and how many there may be, are
 * the Next app page's rules (nextPageProblems, on the whole page).
 */
function moduleProblems(modules: unknown, where: string, next = false): string[] {
  if (!modules || typeof modules !== 'object' || Array.isArray(modules)) return [`${where}: modules are a map from a module's name to its text`];
  const problems: string[] = [], entries = Object.entries(modules), tests = entries.filter(([name]) => WEB_TEST_NAME.test(name)).length;
  if (!next && entries.length - tests > WEB_LIMITS.modules) problems.push(`${where} has more than ${WEB_LIMITS.modules} modules`);
  if (tests > TEST_FILE_LIMIT) problems.push(`${where} has more than ${TEST_FILE_LIMIT} test files`);
  for (const [name, text] of entries) {
    if (!next && !WEB_MODULE_NAME.test(name) && !WEB_TEST_NAME.test(name)) problems.push(`${where} has a module named ${name} (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)`);
    if (typeof text !== 'string') problems.push(`${where}: module ${name} is not text`);
    else if (text.length > WEB_LIMITS.file) problems.push(`${where}: module ${name} is longer than ${WEB_LIMITS.file} characters`);
  }
  return problems;
}
/**
 * W12: what a whole page with modules needs: no script besides them, and (`entry`) HTML that loads exactly one of them
 * as its entry, `<script type="module" src="main.tsx"></script>`. Checked on the pages that must run: an example, an
 * exercise's solved page and each variant's (a starter or a mistake may lack the entry on purpose).
 * W13: a page with test files may have no entry (the test runner loads the test files); an entry is never a test file.
 */
function pageProblems(files: WebFiles, where: string, entry: boolean): string[] {
  if (files.modules === undefined) return [];
  // W14: a Next app page has no entry: the model renders its routes (next-model.ts has its rules).
  if (isNextApp(files.modules)) return entry ? nextPageProblems(files, where) : [...nextNameProblems(Object.keys(files.modules), where), ...(files.js !== undefined || files.ts !== undefined ? [`${where} has modules and a script (script.js or script.ts): a page has one or the other`] : [])];
  const problems: string[] = [];
  if (files.js !== undefined || files.ts !== undefined) problems.push(`${where} has modules and a script (script.js or script.ts): a page has one or the other`);
  if (!entry) return problems;
  const entries = moduleEntries(files.html);
  if (!entries.length) { if (!hasTestFiles(files)) problems.push(`${where}: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)`); }
  else if (entries.length > 1) problems.push(`${where}: the HTML loads ${entries.length} module entries; a page has one`);
  else if (files.modules[entries[0].name] === undefined) problems.push(`${where}: the HTML loads ${entries[0].name}, which is not one of its modules (${Object.keys(files.modules).join(', ')})`);
  else if (WEB_TEST_NAME.test(entries[0].name)) problems.push(`${where}: the HTML loads the test file ${entries[0].name} as its entry (the test runner loads test files; the entry is the page's own code)`);
  return problems;
}
/** W13: a tests check is answered by a page's test files: only a page that has some may ask one. */
const asksTests = (steps: WebStep[]) => Array.isArray(steps) && steps.some(s => isWebCheck(s) && s.check === 'tests');
/** W12: an error check that names a module names one the page has, and one the compiler checks (TypeScript, not JavaScript). */
function typesFileProblems(steps: WebStep[], files: WebFiles, where: string): string[] {
  if (!Array.isArray(steps)) return [];
  return steps.flatMap((s, i) => isWebCheck(s) && s.check === 'types' && typeof s.file === 'string' && WEB_MODULE_NAME.test(s.file)
    && (files.modules?.[s.file] === undefined || !/\.tsx?$/.test(s.file)) ? [`${where}: step ${i + 1} names ${s.file}, which is not a TypeScript module of the page`] : []);
}
function fileProblems(files: WebFilesPart, where: string, next = false): string[] {
  const problems: string[] = [];
  for (const [kind, text] of Object.entries(files)) {
    if (kind === 'modules') problems.push(...moduleProblems(text, where, next));
    else if (!(WEB_FILE_KINDS as readonly string[]).includes(kind)) problems.push(`${where} has an unknown file ${kind}`);
    else if (typeof text !== 'string') problems.push(`${where}: ${kind} is not text`);
    else if (text.length > WEB_LIMITS.file) problems.push(`${where}: ${kind} is longer than ${WEB_LIMITS.file} characters`);
  }
  // W11: a page's script is script.js or script.ts, one of them.
  if (files.js !== undefined && files.ts !== undefined) problems.push(`${where} has both script.js and script.ts`);
  return problems;
}
const viewportProblems = (v: WebViewport | undefined, where: string) =>
  v && !(Number.isInteger(v.width) && Number.isInteger(v.height) && v.width >= 240 && v.width <= 1600 && v.height >= 200 && v.height <= 1200) ? [`${where} has a viewport outside 240–1600 × 200–1200`] : [];
function setupProblems(setup: WebSetup | undefined, where: string): string[] {
  const problems: string[] = [];
  for (const [i, r] of (setup?.api ?? []).entries()) {
    if (!r.path?.startsWith('/')) problems.push(`${where}: route ${i + 1} needs a path starting with /`);
    if (r.status !== undefined && !(Number.isInteger(r.status) && r.status >= 200 && r.status <= 599)) problems.push(`${where}: route ${r.path} has a status outside 200–599`);
    if (r.delay !== undefined && !(r.delay >= 0 && r.delay <= WEB_LIMITS.waitStep)) problems.push(`${where}: route ${r.path} has a delay outside 0–${WEB_LIMITS.waitStep} ms`);
  }
  for (const [k, v] of [...Object.entries(setup?.storage ?? {}), ...Object.entries(setup?.cookies ?? {})]) if (typeof v !== 'string') problems.push(`${where}: stored ${k} is not text`);
  // W10: caches are name → path → body, and an older worker is its text.
  for (const [name, entries] of Object.entries(setup?.caches ?? {})) {
    if (!name.trim() || !entries || typeof entries !== 'object') problems.push(`${where}: cache ${name} needs its entries`);
    else for (const path of Object.keys(entries)) if (!path.startsWith('/')) problems.push(`${where}: cached ${path} starts with /`);
  }
  if (setup?.worker !== undefined && setup.worker !== true && typeof setup.worker?.previous !== 'string') problems.push(`${where}: an earlier worker is true (this page's sw.js) or its previous text`);
  if (setup?.worker && typeof setup.worker === 'object' && setup.worker.previous.length > WEB_LIMITS.file) problems.push(`${where}: the previous sw.js is longer than ${WEB_LIMITS.file} characters`);
  // W14: a streamed answer: pieces of text or bytes with their delays, a dropped connection only last; no body beside it.
  // W14b: a route answering each call differently, and each of its answers likewise.
  for (const r of setup?.api ?? []) {
    if (r.responses !== undefined) {
      const at = `${where}: route ${r.path}`;
      if (!Array.isArray(r.responses) || !r.responses.length || r.responses.length > 20) { problems.push(`${at} answers with 1–20 responses`); continue; }
      if (r.status !== undefined || r.body !== undefined || r.stream !== undefined || r.delay !== undefined || r.fail !== undefined) problems.push(`${at} answers with responses: it gives no status, body, stream, delay or fail of its own (each response does)`);
      r.responses.forEach((x, i) => {
        const one = `${at}: response ${i + 1}`;
        if (!x || typeof x !== 'object' || Array.isArray(x)) { problems.push(`${one} is an object`); return; }
        const unknown = Object.keys(x).filter(k => !['status', 'body', 'stream', 'delay', 'fail'].includes(k));
        if (unknown.length) problems.push(`${one} has ${unknown.join(', ')} (a response gives status, body, stream, delay or fail)`);
        if (x.status !== undefined && !(Number.isInteger(x.status) && x.status >= 200 && x.status <= 599)) problems.push(`${one} has a status outside 200–599`);
        if (x.delay !== undefined && !(Number.isFinite(x.delay) && x.delay >= 0 && x.delay <= WEB_LIMITS.waitStep)) problems.push(`${one} has a delay outside 0–${WEB_LIMITS.waitStep} ms`);
        if (x.fail !== undefined && typeof x.fail !== 'boolean') problems.push(`${one}: fail is true or false`);
        if (x.stream !== undefined) {
          if (x.body !== undefined || x.delay !== undefined || x.fail !== undefined) problems.push(`${one} streams: it has no body, delay or fail (each piece has its own delay; a dropped connection is a piece { error: true })`);
          problems.push(...pieceProblems(x.stream, one));
        }
      });
      continue;
    }
    if (r.stream === undefined) continue;
    const at = `${where}: route ${r.path}`;
    if (r.body !== undefined || r.delay !== undefined || r.fail !== undefined) problems.push(`${at} streams: it has no body, delay or fail (each piece has its own delay; a dropped connection is a piece { error: true })`);
    problems.push(...pieceProblems(r.stream, at));
  }
  if (setup?.url !== undefined && !(typeof setup.url === 'string' && setup.url.startsWith('/'))) problems.push(`${where}: the address a Next app page opens at starts with /`);
  return problems;
}
/** W14: the pieces of a streamed answer: text, bytes or a dropped connection (only last), each with a bounded delay. */
function pieceProblems(pieces: WebStreamPiece[], at: string): string[] {
  const problems: string[] = [];
  if (!Array.isArray(pieces) || !pieces.length || pieces.length > 50) return [`${at} streams 1–50 pieces`];
  pieces.forEach((piece, i) => {
    const kinds = ['text', 'bytes', 'error'].filter(k => k in piece);
    if (kinds.length !== 1) problems.push(`${at}: piece ${i + 1} is text, bytes or error`);
    if ('text' in piece && typeof piece.text !== 'string') problems.push(`${at}: piece ${i + 1}'s text is a string`);
    if ('bytes' in piece && !(Array.isArray(piece.bytes) && piece.bytes.length > 0 && piece.bytes.length <= 4096 && piece.bytes.every(b => Number.isInteger(b) && b >= 0 && b <= 255))) problems.push(`${at}: piece ${i + 1}'s bytes are 1–4096 integers of 0–255`);
    if ('error' in piece && (piece.error !== true || i !== pieces.length - 1)) problems.push(`${at}: a dropped connection ({ error: true }) is the last piece`);
    if (piece.delay !== undefined && !(Number.isFinite(piece.delay) && piece.delay >= 0 && piece.delay <= WEB_LIMITS.waitStep)) problems.push(`${at}: piece ${i + 1} has a delay outside 0–${WEB_LIMITS.waitStep} ms`);
  });
  return problems;
}
/** W14: the page's server streams some answers. W14b: or answers a route's calls differently (both need the stream part). */
const streams = (setup: WebSetup | undefined) => !!setup?.api?.some(r => r.stream !== undefined || r.responses !== undefined);
/** W14b: some answer of the page's server is a stream (a request check may then ask how it went). */
const streamed = (setup: WebSetup | undefined) => !!setup?.api?.some(r => r.stream !== undefined || (Array.isArray(r.responses) && r.responses.some(x => x?.stream !== undefined)));
/** W14: steps that only a Next app page can answer. */
const asksNext = (steps: WebStep[]) => Array.isArray(steps) && steps.some(s => isWebCheck(s) ? ['route', 'client', 'model-error'].includes(s.check) : s.do === 'navigate');
/** W14: what a page must be for its steps and setup: a Next app page for the Next checks, a module page for streams, and the modules a check names. */
function w14Problems(steps: WebStep[], files: WebFiles, setups: (WebSetup | undefined)[], where: string): string[] {
  const problems: string[] = [], next = isNextApp(files.modules);
  if (asksNext(steps) && !next) problems.push(`${where} asks the Next.js model about a page that is not a Next app page (it has no app/ modules)`);
  if (setups.some(s => s?.url !== undefined) && !next) problems.push(`${where} opens an address (setup.url) on a page that is not a Next app page`);
  if (setups.some(streams) && files.modules === undefined) problems.push(`${where} streams an answer, or answers a route's calls differently, on a page without modules (only module pages have them: React's or a Next app's)`);
  // W14b: a request check asks how a stream went only where the server streams.
  if (Array.isArray(steps) && steps.some(s => isWebCheck(s) && s.check === 'request' && s.state !== undefined) && !setups.some(streamed)) problems.push(`${where} asks how a request's stream went on a page whose server streams nothing`);
  if (next && Array.isArray(steps)) steps.forEach((s, i) => {
    const named = isWebCheck(s) && s.check === 'client' ? s.module : isWebCheck(s) && s.check === 'model-error' ? s.file : undefined;
    if (named !== undefined && files.modules?.[named] === undefined) problems.push(`${where}: step ${i + 1} names ${named}, which is not a module of the app`);
  });
  return problems;
}
const widthProblems = (widths: number[] | undefined, where: string) =>
  widths && (!widths.length || widths.length > 5 || widths.some(w => !(Number.isInteger(w) && w >= 240 && w <= 1600))) ? [`${where} offers 1–5 preview widths of 240–1600`] : [];
/**
 * W17: the preview's state switcher lists 1–4 elements, each once, by a selector without a state in it (the switcher
 * forces the state) and a label of 1–20 characters, on a page the preview draws (with HTML, or a Next app's).
 */
function stateTargetProblems(states: WebStateTarget[] | undefined, files: WebFilesPart, at: string): string[] {
  if (states === undefined) return [];
  if (!Array.isArray(states) || !states.length || states.length > 4) return [`${at} lists 1–4 elements for the preview's states`];
  const problems: string[] = [];
  if (!files.html?.trim() && !isNextApp(files.modules)) problems.push(`${at} lists states for a page the preview does not draw (it has no HTML)`);
  states.forEach((t, i) => {
    const where = `${at}: states ${i + 1}`;
    if (typeof t?.selector !== 'string' || !t.selector.trim()) problems.push(`${where} needs a selector`);
    else if (/:(hover|active|focus)\b/.test(t.selector)) problems.push(`${where} selects with a state: name the element itself (the switcher forces its states)`);
    if (typeof t?.label !== 'string' || !t.label.trim() || [...t.label].length > 20) problems.push(`${where} needs a label of 1–20 characters`);
  });
  if (new Set(states.map(t => t?.selector)).size !== states.length) problems.push(`${at} lists an element twice in the preview's states`);
  return problems;
}
const asksCompiler = (steps: WebStep[]) => Array.isArray(steps) && steps.some(s => isWebCheck(s) && s.check === 'types');
/** The same files (W12: and the same modules, in any order). */
const sameKeys = (a: WebFilesPart, b: WebFilesPart) => fileKinds(a).join() === fileKinds(b).join() && moduleNames(a).sort().join() === moduleNames(b).sort().join();
/** W12: the compiler answers a page that has a script.ts or modules. */
const compiled = (files: WebFilesPart) => files.ts !== undefined || files.modules !== undefined;
const isModulePart = (files: WebFilesPart | undefined) => files?.modules !== undefined;

/**
 * What can be told about web-code content without a browser: every example is a page with at least one stated check;
 * every exercise has files to edit, a solution and mistakes for exactly those files (each different from the starter),
 * fixed files that do not overlap them, an HTML file in all, and well-formed steps. Whether the pages behave as stated
 * is tests/curriculum-webcode.test.ts (Chromium).
 */
export function webContentProblems(content: WebLessonContent): string[] {
  const problems: string[] = [];
  for (const e of content.examples) {
    const at = `example ${e.id}`;
    if (!e.description?.trim()) problems.push(`${at} needs a description`);
    // W13: a page with test files may have no HTML of its own (the modules are the code under test and its tests).
    if (!e.files?.html?.trim() && !hasTestFiles(e.files) && !isNextApp(e.files?.modules)) problems.push(`${at} needs HTML`);
    problems.push(...fileProblems(e.files ?? {}, at, isNextApp(e.files?.modules)), ...stepProblems(e.observe, at), ...viewportProblems(e.viewport, at), ...setupProblems(e.setup, at), ...widthProblems(e.widths, at));
    if (e.height !== undefined && !(e.height >= WEB_LIMITS.minHeight && e.height <= WEB_LIMITS.maxHeight)) problems.push(`${at} has a height outside ${WEB_LIMITS.minHeight}–${WEB_LIMITS.maxHeight}`);
    if (asksCompiler(e.observe) && !compiled(e.files ?? {})) problems.push(`${at} asks the compiler about a page without script.ts`);
    if (asksTests(e.observe) && !hasTestFiles(e.files)) problems.push(`${at} checks tests on a page without test files (modules named like sum.test.ts)`);
    // W12: a page with modules loads one of them as its entry, and an error check names one of its modules.
    if (e.files?.html !== undefined && isModulePart(e.files)) problems.push(...pageProblems(e.files, at, true), ...typesFileProblems(e.observe, e.files, at));
    if (e.files) problems.push(...w14Problems(e.observe, e.files, [e.setup], at));
    problems.push(...stateTargetProblems(e.states, e.files ?? {}, at));
  }
  for (const x of content.exercises) {
    const at = `exercise ${x.id}`, kinds = fileKinds(x.starter ?? {}), editable = editableFiles(x.starter ?? {}), modules = moduleNames(x.starter ?? {});
    // W14: a Next app page's modules are named by their folders.
    const next = isNextApp(mergeFiles(x.fixed, x.starter ?? {}).modules) || isNextApp(mergeFiles(x.fixed, x.solution ?? {}).modules);
    if (!x.explanation?.trim()) problems.push(`${at} needs an explanation`);
    if (!editable.length) problems.push(`${at} needs a file to edit`);
    if (kinds.some(k => x.fixed?.[k] !== undefined)) problems.push(`${at}: a file is either fixed or edited, not both`);
    // W12: likewise a module, by name.
    if (modules.some(n => x.fixed?.modules?.[n] !== undefined)) problems.push(`${at}: a module is either fixed or edited, not both (${modules.filter(n => x.fixed?.modules?.[n] !== undefined).join(', ')})`);
    if (mergeFiles(x.fixed, x.starter ?? {}).html.trim() === '' && !editable.includes('html') && !hasTestFiles(mergeFiles(x.fixed, x.starter ?? {})) && !next) problems.push(`${at} needs HTML`);
    if (!sameKeys(x.starter ?? {}, x.solution ?? {})) problems.push(`${at}: the solution has the files the learner edits (${editable.join(', ')}), no others`);
    else if (kinds.every(k => x.starter[k] === x.solution[k]) && modules.every(n => x.starter.modules?.[n] === x.solution.modules?.[n])) problems.push(`${at}: the solution is the starter`);
    if (!mergeFiles(x.fixed, x.solution ?? {}).html.trim() && !hasTestFiles(mergeFiles(x.fixed, x.solution ?? {})) && !next) problems.push(`${at}: the solved page has no HTML`);
    problems.push(...fileProblems(x.fixed ?? {}, at, next), ...fileProblems(x.starter ?? {}, at, next), ...fileProblems(x.solution ?? {}, at, next), ...stepProblems(x.steps, at), ...viewportProblems(x.viewport, at), ...setupProblems(x.setup, at), ...widthProblems(x.widths, at));
    if (x.height !== undefined && !(x.height >= WEB_LIMITS.minHeight && x.height <= WEB_LIMITS.maxHeight)) problems.push(`${at} has a height outside ${WEB_LIMITS.minHeight}–${WEB_LIMITS.maxHeight}`);
    problems.push(...fileProblems(mergeFiles(x.fixed, x.starter ?? {}), at, next).filter(p => p.endsWith('both script.js and script.ts')));
    if ([x.steps, ...(x.variants ?? []).map(v => v.steps)].some(asksCompiler) && !compiled(mergeFiles(x.fixed, x.starter ?? {}))) problems.push(`${at} asks the compiler about a page without script.ts`);
    if ([x.steps, ...(x.variants ?? []).map(v => v.steps)].some(asksTests) && !hasTestFiles(mergeFiles(x.fixed, x.starter ?? {}))) problems.push(`${at} checks tests on a page without test files (modules named like sum.test.ts)`);
    // W12: the solved page (and each variant's) loads one of its modules as the entry; an error check names one of its modules.
    if (isModulePart(x.fixed) || isModulePart(x.starter) || isModulePart(x.solution)) {
      const solved = mergeFiles(x.fixed, x.solution ?? {});
      problems.push(...pageProblems(mergeFiles(x.fixed, x.starter ?? {}), at, false), ...pageProblems(solved, `${at}: the solved page`, true), ...typesFileProblems(x.steps, solved, at));
      if (!next && moduleNames(solved).filter(n => !WEB_TEST_NAME.test(n)).length > WEB_LIMITS.modules) problems.push(`${at}: the solved page has more than ${WEB_LIMITS.modules} modules`);
      if (moduleNames(solved).filter(n => WEB_TEST_NAME.test(n)).length > TEST_FILE_LIMIT) problems.push(`${at}: the solved page has more than ${TEST_FILE_LIMIT} test files`);
      for (const v of x.variants ?? []) {
        const page = mergeFiles(mergeFiles(x.fixed, v.fixed ?? {}), x.solution ?? {});
        problems.push(...pageProblems(page, `${at}: variant ${v.title}`, true).filter(p => !p.endsWith('one or the other')), ...typesFileProblems(v.steps, page, `${at}: variant ${v.title}`));
      }
    }
    if (!x.mistakes?.length) problems.push(`${at} needs at least one typical mistake`);
    for (const [i, m] of (x.mistakes ?? []).entries()) {
      if (!m.why?.trim()) problems.push(`${at}: mistake ${i + 1} needs its explanation`);
      if (!sameKeys(x.starter ?? {}, m.files ?? {})) problems.push(`${at}: mistake ${i + 1} has the files the learner edits (${editable.join(', ')}), no others`);
      problems.push(...fileProblems(m.files ?? {}, `${at}: mistake ${i + 1}`, next), ...(next ? nextNameProblems(moduleNames(m.files ?? {}), `${at}: mistake ${i + 1}`) : []));
    }
    for (const v of x.variants ?? []) {
      if (!v.title?.trim()) problems.push(`${at}: a variant needs a title`);
      if ((!editableFiles(v.fixed ?? {}).length && !v.setup) || editableFiles(v.fixed ?? {}).some(k => editable.includes(k))) problems.push(`${at}: variant ${v.title} replaces fixed files (or the setup) only`);
      // W12: a variant replaces modules the exercise fixes (its page has the same modules), not new ones.
      const added = moduleNames(v.fixed ?? {}).filter(n => x.fixed?.modules?.[n] === undefined && !editable.includes(n));
      if (added.length) problems.push(`${at}: variant ${v.title} replaces only modules the exercise fixes (${added.join(', ')} is not one)`);
      problems.push(...setupProblems(v.setup, `${at}: variant ${v.title}`));
      problems.push(...fileProblems(v.fixed ?? {}, `${at}: variant ${v.title}`, next), ...stepProblems(v.steps, `${at}: variant ${v.title}`));
      problems.push(...w14Problems(v.steps, mergeFiles(mergeFiles(x.fixed, v.fixed ?? {}), x.solution ?? {}), [v.setup ?? x.setup], `${at}: variant ${v.title}`));
    }
    problems.push(...w14Problems(x.steps, mergeFiles(x.fixed, x.solution ?? {}), [x.setup], at));
    problems.push(...stateTargetProblems(x.states, mergeFiles(x.fixed, x.starter ?? {}), at));
  }
  // W18: the design modes, panels and their states (controls.ts).
  problems.push(...designContentProblems(content));
  return problems;
}

/**
 * What a browser must confirm about web-code content, given a runner: every example's observed steps pass, and without
 * an uncaught error unless the example says so; every exercise's solution passes all checks and variants; its starter
 * and each typical mistake fail. Used by the tests with Chromium.
 */
export async function webBehaviourProblems(content: WebLessonContent, run: WebRunner): Promise<string[]> {
  const problems: string[] = [];
  for (const e of content.examples) {
    try {
      const r = await run({ files: e.files, steps: e.observe, viewport: e.viewport ?? WEB_VIEWPORT, setup: e.setup });
      for (const c of judge(e.observe, r.results)) if (!c.ok) problems.push(`example ${e.id}: "${c.label}" does not hold: ${c.message}`);
      const errors = r.console.filter(l => l.kind === 'error');
      if (errors.length && !e.expectErrors) problems.push(`example ${e.id} logs an error: ${errors[0].text}`);
      // W11: a type error in an example is there on purpose, and then a check names it.
      const unclaimed = (r.diagnostics ?? []).filter(d => !e.observe.some(s => isWebCheck(s) && s.check === 'types' && s.error === d.code && (s.line === undefined || s.line === d.line) && (s.file === undefined || s.file === d.file)));
      if (unclaimed.length) problems.push(`example ${e.id} has a type error no check names: ${diagnosticLine(unclaimed[0])}`);
    } catch (x) { problems.push(`example ${e.id} did not run: ${(x as Error).message}`); }
  }
  for (const x of content.exercises) {
    const solved = await checkWebExercise(x, x.solution, run);
    for (const c of solved.results) if (!c.ok) problems.push(`exercise ${x.id}: the solution fails "${c.label}": ${c.message}`);
    for (const h of solved.hidden) if (!h.ok) problems.push(`exercise ${x.id}: the solution fails the variant ${h.title}`);
    if (solved.console.some(l => l.kind === 'error')) problems.push(`exercise ${x.id}: the solution logs an error: ${solved.console.find(l => l.kind === 'error')!.text}`);
    if ((await checkWebExercise(x, x.starter, run)).ok) problems.push(`exercise ${x.id}: the starter already passes`);
    for (const m of x.mistakes) {
      const r = await checkWebExercise(x, m.files, run);
      if (r.ok) problems.push(`exercise ${x.id}: the typical mistake "${m.why}" passes the check`);
      // W18: a mistake that names the check it fails, fails that one.
      else if (m.fails !== undefined && !r.results.some(c => c.label === m.fails && !c.ok)) problems.push(`exercise ${x.id}: the typical mistake "${m.why}" does not fail "${m.fails}" (it fails ${r.results.filter(c => !c.ok).map(c => `"${c.label}"`).join(', ') || 'only a hidden check'})`);
    }
    if (x.design && x.design.mode !== 'challenge' && !('edit' in x.design)) problems.push(...await controlTargetProblems(x.design, mergeFiles(x.fixed, x.solution), `exercise ${x.id}`, x.viewport, x.setup, run));
    if (x.states) problems.push(...await matchProblems(x.states.map(t => t.selector), mergeFiles(x.fixed, x.solution), `exercise ${x.id}`, x.viewport, x.setup, run, 'the preview forces states on', 'the elements of its states'));
  }
  for (const e of content.examples) {
    if (e.design) problems.push(...await controlTargetProblems(e.design, e.files, `example ${e.id}`, e.viewport, e.setup, run));
    if (e.states) problems.push(...await matchProblems(e.states.map(t => t.selector), e.files, `example ${e.id}`, e.viewport, e.setup, run, 'the preview forces states on', 'the elements of its states'));
  }
  return problems;
}
/** W18d: an attribute selector with a value ([data-theme="dark"]), and the attribute's name. */
const ATTRIBUTE_VALUE = /\[\s*([\w-]+)\s*[~|^$*]?=\s*(?:"[^"]*"|'[^']*'|[^\]\s]+)\s*(?:[is]\s*)?\]/g;
/**
 * W18: each selector a panel's controls write a rule for matches an element of the page (the example's, an exercise's
 * solved page). W17: a rule for a state (.btn:focus-visible) is for the element that has it (.btn). W18d: a rule that
 * sets a token for a theme or a brand ([data-theme="dark"] { --color-surface: … }) is for the element that has the
 * attribute ([data-theme]): the page switches its value, so the rule may match nothing until it does.
 */
async function controlTargetProblems(design: WebDesignPanel, files: WebFiles, at: string, viewport: WebViewport | undefined, setup: WebSetup | undefined, run: WebRunner): Promise<string[]> {
  const selectors = [...new Set(design.controls.flatMap(c => 'selector' in c.target ? [c.target.selector] : []))];
  const scoped = new Set(design.controls.flatMap(c => 'selector' in c.target && c.target.property.startsWith('--') ? [c.target.selector] : []));
  return matchProblems(selectors, files, at, viewport, setup, run, 'the controls write a rule for', 'the controls\' targets', selector => {
    const element = selector.replace(/:(hover|focus-visible|focus|active)\b/g, '');
    return (scoped.has(selector) ? element.replace(ATTRIBUTE_VALUE, '[$1]') : element) || '*';
  });
}
/** Each selector matches an element of the page (W17: the switcher's elements too); `element` is the selector to count. */
async function matchProblems(selectors: string[], files: WebFiles, at: string, viewport: WebViewport | undefined, setup: WebSetup | undefined, run: WebRunner, what: string, targets: string, element = (selector: string) => selector): Promise<string[]> {
  if (!selectors.length) return [];
  try {
    const r = await run({ files, steps: selectors.map(selector => ({ check: 'count', selector: element(selector), count: 1, op: 'min', label: selector })), viewport: viewport ?? WEB_VIEWPORT, setup });
    return selectors.flatMap((selector, i) => r.results[i]?.ok ? [] : [`${at}: ${what} ${selector}, which matches nothing on the page`]);
  } catch (x) { return [`${at}: the page did not run to find ${targets}: ${(x as Error).message}`]; }
}
