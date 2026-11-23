/*
 * FE-0 (W11, docs/curriculum/FE0_FRONTEND_CAPABILITY.md): TypeScript for the web-code capability. A page's script.ts is
 * checked by the real TypeScript compiler and transpiled to the JavaScript the frame runs. The compiler is a parameter:
 * in the learner's browser it is the copy a worker loaded, in the tests and the publish gate the installed package, and
 * both run this same function.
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

/**
 * Checks a script.ts under `strict` and transpiles it. Each probe is a piece of code checked as if it were written after
 * the learner's file (it sees the file's top-level names; its own names stay inside it): a lesson uses probes to ask
 * "is this call accepted?" and "is this call rejected?".
 *
 * Self-contained on purpose (no reference to anything outside its body, no syntax that needs a helper): the worker in
 * the learner's browser runs it from its source text.
 */
export function checkTypeScript(ts: any, env: TsEnvironment, source: string, probes: string[]): TsOutcome { // eslint-disable-line @typescript-eslint/no-explicit-any
  const MAIN = 'script.ts', PAGE = 'li-page.d.ts', DEFAULT_LIB = 'lib.es2020.d.ts';
  const PAGE_TEXT = 'declare var console: { log(...data: unknown[]): void; info(...data: unknown[]): void; warn(...data: unknown[]): void; error(...data: unknown[]): void };\n';
  const files: Record<string, string> = {}, roots = [PAGE, MAIN];
  let i: number;
  files[PAGE] = PAGE_TEXT;
  files[MAIN] = source;
  // A probe is a block of its own in a file of its own: `const` and `let` inside it collide with nothing.
  for (i = 0; i < probes.length; i++) { files['probe-' + i + '.ts'] = '{\n' + probes[i] + '\n}\n'; roots.push('probe-' + i + '.ts'); }
  const cache = env.cache || (env.cache = {});
  const options = { strict: true, target: ts.ScriptTarget.ES2020, lib: [DEFAULT_LIB], types: [], noEmit: true, skipLibCheck: true };
  const host = {
    fileExists: function (name: string) { return name in files || name in env.libs; },
    readFile: function (name: string) { return name in files ? files[name] : env.libs[name]; },
    // The library files never change: parsed once, kept for every later check.
    getSourceFile: function (name: string, version: unknown) {
      if (name in files) return ts.createSourceFile(name, files[name], version, true);
      if (!(name in env.libs)) return undefined;
      return cache[name] || (cache[name] = ts.createSourceFile(name, env.libs[name], version, true));
    },
    getDefaultLibFileName: function () { return DEFAULT_LIB; },
    getDefaultLibLocation: function () { return ''; },
    writeFile: function () { /* nothing is written */ },
    getCurrentDirectory: function () { return ''; },
    getCanonicalFileName: function (name: string) { return name; },
    useCaseSensitiveFileNames: function () { return true; },
    getNewLine: function () { return '\n'; },
    directoryExists: function () { return true; },
    getDirectories: function () { return []; }
  };
  const program = ts.createProgram(roots, options, host);
  const mine: TsDiagnostic[] = [], theirs: TsDiagnostic[][] = [];
  for (i = 0; i < probes.length; i++) theirs.push([]);
  const all = ts.getPreEmitDiagnostics(program);
  for (i = 0; i < all.length; i++) {
    const d = all[i], name = d.file ? String(d.file.fileName) : '';
    const at = d.file && typeof d.start === 'number' ? d.file.getLineAndCharacterOfPosition(d.start) : { line: 0, character: 0 };
    const entry = { line: at.line + 1, column: at.character + 1, code: Number(d.code), message: String(ts.flattenDiagnosticMessageText(d.messageText, '\n')) };
    if (name === MAIN) mine.push(entry);
    else if (name.indexOf('probe-') === 0) {
      // A probe's first line is the opening brace: its own lines start at 1 again.
      entry.line -= 1;
      theirs[Number(name.slice(6, -3))].push(entry);
    }
    // Anything else (an option or a library problem) is the lesson's, not the learner's: reported with the file.
    else mine.push({ line: 0, column: 0, code: entry.code, message: (name ? name + ': ' : '') + entry.message });
  }
  const out = ts.transpileModule(source, { fileName: MAIN, reportDiagnostics: false, compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None, removeComments: false, newLine: ts.NewLineKind.LineFeed, isolatedModules: false } });
  return { diagnostics: mine, probes: theirs, js: String(out.outputText) };
}

/** `lib.es2020.d.ts` and every library file it refers to, from the names a package's lib folder has. */
export function libraryFileNames(all: string[]): string[] {
  return all.filter(name => /^lib\.(es5|es2015(\.[a-z.]+)?|es2016(\.[a-z.]+)?|es2017(\.[a-z.]+)?|es2018(\.[a-z.]+)?|es2019(\.[a-z.]+)?|es2020(\.[a-z.]+)?|decorators(\.legacy)?)\.d\.ts$/.test(name)).sort();
}

/** A diagnostic as one line of text: `第 3 行第 9 個字：TS2322 Type 'string' is not assignable to type 'number'.` */
export function diagnosticLine(d: TsDiagnostic): string {
  return `${d.line > 0 ? `第 ${d.line} 行第 ${d.column} 個字：` : ''}TS${d.code} ${d.message}`;
}

/** The address the lesson pages load the compiler's worker from (a static file made at build time: src/app/webcode-runtime). */
export const TS_WORKER_PATH = '/webcode-runtime/typescript-worker.js';

/**
 * The worker's whole script: the compiler (typescript.js as the package ships it, which defines `ts`), the library
 * files, and checkTypeScript from its source text. A message `{ id, source, probes }` is answered with `{ id, outcome }`
 * or `{ id, error }`. Nothing is fetched by the worker itself.
 */
export function typeScriptWorkerSource(compiler: string, libs: Record<string, string>): string {
  return `${compiler}
;(function () {
  var env = { libs: ${JSON.stringify(libs).replace(/\u2028|\u2029/g, '')} };
  var check = ${checkTypeScript.toString()};
  self.onmessage = function (event) {
    var data = event.data || {};
    try { self.postMessage({ id: data.id, outcome: check(ts, env, String(data.source), data.probes || []) }); }
    catch (x) { self.postMessage({ id: data.id, error: String(x && x.message || x) }); }
  };
})();
`;
}
