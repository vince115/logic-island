/*
 * FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): TypeScript for the web-code capability. A page's script.ts is
 * checked by the real TypeScript compiler and transpiled to the JavaScript the frame runs. This module is what the pages
 * share (the shapes of an answer, how a diagnostic reads); the checker itself is typescript-check.ts, which only the
 * compiler's worker and the tests import, so no page carries it.
 */

/** One diagnostic of the compiler: where (1-based), its TS code and the compiler's own message. */
export interface TsDiagnostic { line: number; column: number; code: number; message: string }
/** What checking a script.ts gives: its own diagnostics, those of each probe (in order), and the JavaScript to run. */
export interface TsOutcome { diagnostics: TsDiagnostic[]; probes: TsDiagnostic[][]; js: string }
/** The declaration files the checker reads, by name (lib.es5.d.ts …), and what is kept between two checks. */
export interface TsEnvironment { libs: Record<string, string>; cache?: Record<string, unknown> }

/** The name the learner's file has in a lesson and in the checker. */
export const TS_FILE_NAME = 'script.ts';
/** The library a lesson's TypeScript is checked against: ES2020, no DOM. */
export const TS_DEFAULT_LIB = 'lib.es2020.d.ts';
/**
 * What a page's script may use besides the language itself. The whole DOM library is several megabytes of declarations;
 * a lesson's TypeScript is logic that prints its results, so the console is declared here and nothing else.
 */
export const TS_PAGE_DECLARATIONS = 'declare var console: { log(...data: unknown[]): void; info(...data: unknown[]): void; warn(...data: unknown[]): void; error(...data: unknown[]): void };\n';

/** A diagnostic as one line of text: `第 3 行第 9 個字：TS2322 Type 'string' is not assignable to type 'number'.` */
export function diagnosticLine(d: TsDiagnostic): string {
  return `${d.line > 0 ? `第 ${d.line} 行第 ${d.column} 個字：` : ''}TS${d.code} ${d.message}`;
}
