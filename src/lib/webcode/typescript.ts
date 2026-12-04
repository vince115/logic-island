/*
 * FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): TypeScript for the web-code capability. A page's script.ts is
 * checked by the real TypeScript compiler and transpiled to the JavaScript the frame runs. This module is what the pages
 * share (the shapes of an answer, how a diagnostic reads); the checker itself is typescript-check.ts, which only the
 * compiler's worker and the tests import, so no page carries it.
 *
 * W12 (FE-2): a page may instead have module files (App.tsx, cart.ts …) that import each other and React. They are
 * checked together as one program and each is transpiled to a CommonJS-style module the frame's registry runs.
 */

/**
 * One diagnostic of the compiler: where (1-based), its TS code and the compiler's own message. W12: `file` names the
 * module it is in (module pages only; a script.ts page has one file and its diagnostics carry none).
 */
export interface TsDiagnostic { line: number; column: number; code: number; message: string; file?: string }
/** What checking a script.ts gives: its own diagnostics, those of each probe (in order), and the JavaScript to run. */
export interface TsOutcome { diagnostics: TsDiagnostic[]; probes: TsDiagnostic[][]; js: string }
/** The declaration files the checker reads, by name (lib.es5.d.ts …), and what is kept between two checks. */
export interface TsEnvironment { libs: Record<string, string>; cache?: Record<string, unknown> }

/**
 * W12: a module as the frame runs it: its JavaScript (CommonJS: `require`, `module`, `exports`) and, for each line of
 * that JavaScript, the line of the learner's file it came from (0 where none: the lines the compiler adds), so an error
 * is reported at the learner's line.
 */
export interface TsModuleOutput { js: string; lines: number[] }
/** W12: what checking a page's modules gives: the diagnostics of every module (each with its file), each probe's, and every module transpiled. */
export interface TsModulesOutcome { diagnostics: TsDiagnostic[]; probes: TsDiagnostic[][]; modules: Record<string, TsModuleOutput> }
/**
 * W12: what a module page is checked against besides the ES2020 libraries: the DOM libraries by name (lib.dom.d.ts …)
 * and the declaration packages (React's) by their path in the checker's own node_modules (`/node_modules/@types/react/index.d.ts`).
 * Parsed files are kept in `moduleCache`, apart from a script.ts page's, which other options parse.
 */
export interface TsModuleEnvironment extends TsEnvironment {
  dom: Record<string, string>; packages: Record<string, string>; moduleCache?: Record<string, unknown>;
  /** W13: the test API's declarations (typescript-tests-libs.ts), given only to a page with test files. */
  tests?: Record<string, string>;
  /** W14: the `next` package's declarations (typescript-next-libs.ts), given only to a Next app page (app/ modules). */
  next?: Record<string, string>;
}

/** The name the learner's file has in a lesson and in the checker. */
export const TS_FILE_NAME = 'script.ts';
/** The library a lesson's TypeScript is checked against: ES2020, no DOM. */
export const TS_DEFAULT_LIB = 'lib.es2020.d.ts';
/**
 * What a page's script may use besides the language itself. The whole DOM library is several megabytes of declarations;
 * a lesson's TypeScript is logic that prints its results, so the console is declared here and nothing else.
 */
export const TS_PAGE_DECLARATIONS = 'declare var console: { log(...data: unknown[]): void; info(...data: unknown[]): void; warn(...data: unknown[]): void; error(...data: unknown[]): void };\n';
/** W12: the libraries a module page is checked against: ES2020 with the DOM (a module page's code works with the page). W14b: and the DOM's async iterables. */
export const TS_MODULE_LIBS = ['lib.es2020.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts', 'lib.dom.asynciterable.d.ts'] as const;
/** W12: the packages a module may import by name; anything else is not found (TS2307), in the checker and in the frame. */
export const TS_MODULE_PACKAGES = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'] as const;

/**
 * A diagnostic as one line of text: `第 3 行第 9 個字：TS2322 Type 'string' is not assignable to type 'number'.`;
 * W12: with its file first on a module page (`App.tsx 第 3 行第 9 個字：TS2741 …`).
 */
export function diagnosticLine(d: TsDiagnostic): string {
  return `${d.file ? `${d.file} ` : ''}${d.line > 0 ? `第 ${d.line} 行第 ${d.column} 個字：` : ''}TS${d.code} ${d.message}`;
}
