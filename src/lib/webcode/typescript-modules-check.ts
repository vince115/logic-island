import type { TsDiagnostic, TsModuleEnvironment, TsModuleOutput, TsModulesOutcome } from './typescript';

/*
 * W12 (FE-2): the checker for a page's modules, a module of its own beside typescript-check.ts (whose checkTypeScript a
 * script.ts page uses): the compiler's worker imports it, with the declarations it needs, only the first time it is
 * asked about a module page, so a script.ts page's worker does not carry it. The tests import it directly.
 */
/**
 * W12 (FE-2): checks a page's module files together and transpiles each. The modules are one program in a folder of
 * their own (`/src/`), beside a `node_modules` that holds React's declarations, so `import { useState } from 'react'`
 * type-checks and an import of anything else, or of a file the page does not have, is TS2307. The options are a Vite
 * project's: strict, ES2020 with the DOM, ES modules resolved as a bundler does (an import may name the file with or
 * without its extension), JSX for React, JavaScript modules taking part without being checked, every file a module.
 *
 * A probe is a module of its own beside the page's (`import { total } from './cart';` works in it), so it asks whether
 * using the page's exports is accepted or rejected; its diagnostics are its own, at its own lines.
 *
 * Each module is transpiled to CommonJS (`require`, `exports`; JSX becomes `require("react/jsx-runtime")`), which the
 * frame's registry runs; with it comes, for every line of the JavaScript, the line of the module it came from, read from
 * the compiler's source map.
 *
 * W13 (FE-3): a page with test files (`*.test.ts`, `*.test.tsx`) is also given the test API's declarations (`env.tests`:
 * vitest, @testing-library/react, @testing-library/user-event, the teaching subset); any other page is not, so there
 * those imports are TS2307, as in the frame.
 *
 * W14 (FE-4): a Next app page (modules under app/, components/ and lib/, in folders) is also given the `next` package's
 * declarations (`env.next`: next, next/link, next/navigation, next/headers, the model's subset), the `@/` alias for the
 * page's root (as `"paths": { "@/*": ["./*"] }` in a Next project's tsconfig), and the route props helpers Next.js
 * generates for its routes (`PageProps<'/books/[id]'>`, `LayoutProps<'/books'>`, globals as in a Next project).
 *
 * Self-contained on purpose (no reference to anything outside its body), like checkTypeScript.
 */
export function checkModules(ts: any, env: TsModuleEnvironment, modules: Record<string, string>, probes: string[]): TsModulesOutcome { // eslint-disable-line @typescript-eslint/no-explicit-any
  const DIR = '/src/', PROBE = '/src/__probe-';
  const files: Record<string, string> = {}, roots: string[] = [], names = Object.keys(modules);
  let i: number;
  for (i = 0; i < names.length; i++) { files[DIR + names[i]] = modules[names[i]]; roots.push(DIR + names[i]); }
  // A probe's name starts with an underscore, which no module's name does.
  for (i = 0; i < probes.length; i++) { files[PROBE + i + '.tsx'] = probes[i]; roots.push(PROBE + i + '.tsx'); }
  const cache = env.moduleCache || (env.moduleCache = {});
  const testing = env.tests && names.some(function (name) { return /\.test\.tsx?$/.test(name); });
  const nextApp = !!env.next && names.some(function (name) { return name.indexOf('app/') === 0; });
  const packages: Record<string, string> = Object.assign({}, env.packages, testing ? env.tests : {}, nextApp ? env.next : {});
  // W14: the route props helpers of a Next app page, from its page and layout files (route groups leave no segment).
  if (nextApp) {
    const pages: string[] = [], layouts: string[] = [];
    for (i = 0; i < names.length; i++) {
      const m = /^app\/(?:(.*)\/)?(page|layout)\.(?:tsx|ts|jsx|js)$/.exec(names[i]);
      if (!m || (m[1] || '').split('/').some(function (p) { return p.charAt(0) === '_'; })) continue;
      const parts = (m[1] || '').split('/').filter(function (p) { return p && !/^\(.*\)$/.test(p); });
      const fields = parts.map(function (p) { const d = /^\[(\.\.\.)?(\w+)\]$/.exec(p); return d ? d[2] + ': ' + (d[1] ? 'string[]' : 'string') : ''; }).filter(Boolean);
      (m[2] === 'page' ? pages : layouts).push(JSON.stringify('/' + parts.join('/')) + ': { ' + fields.join('; ') + ' }');
    }
    files['/src/__next-routes.d.ts'] = "import type { ReactNode } from 'react';\n"
      + 'type PageParams = { ' + pages.join('; ') + ' };\ntype LayoutParams = { ' + layouts.join('; ') + ' };\n'
      + 'declare global {\n  type PageProps<Route extends keyof PageParams> = { params: Promise<PageParams[Route]>; searchParams: Promise<Record<string, string | string[] | undefined>> };\n'
      + '  type LayoutProps<Route extends keyof LayoutParams> = { params: Promise<LayoutParams[Route]>; children: ReactNode };\n}\nexport {};\n';
    roots.push('/src/__next-routes.d.ts');
  }
  const options = {
    strict: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    allowJs: true, checkJs: false, isolatedModules: true, esModuleInterop: true, moduleDetection: ts.ModuleDetectionKind.Force, allowImportingTsExtensions: true,
    noUncheckedSideEffectImports: true, noEmit: true, skipLibCheck: true, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts', 'lib.dom.asynciterable.d.ts'], types: [],
    paths: nextApp ? { '@/*': ['/src/*'] } : undefined,
  };
  const textOf = function (name: string): string | undefined {
    return name in files ? files[name] : name in packages ? packages[name] : name in env.dom ? env.dom[name] : env.libs[name];
  };
  const host = {
    fileExists: function (name: string) { return textOf(name) !== undefined; },
    readFile: textOf,
    // Libraries and packages never change: parsed once, kept for every later check.
    getSourceFile: function (name: string, version: unknown) {
      if (name in files) return ts.createSourceFile(name, files[name], version, true);
      const text = textOf(name);
      if (text === undefined) return undefined;
      return cache[name] || (cache[name] = ts.createSourceFile(name, text, version, true));
    },
    getDefaultLibFileName: function () { return 'lib.es2020.d.ts'; },
    getDefaultLibLocation: function () { return ''; },
    writeFile: function () { /* nothing is written */ },
    getCurrentDirectory: function () { return DIR; },
    getCanonicalFileName: function (name: string) { return name; },
    useCaseSensitiveFileNames: function () { return true; },
    getNewLine: function () { return '\n'; },
    // The folders are those of the page's files and of the packages; the root holds both.
    directoryExists: function (dir: string) {
      const d = dir.charAt(dir.length - 1) === '/' ? dir : dir + '/';
      if (d === '/') return true;
      for (const name in files) if (name.indexOf(d) === 0) return true;
      for (const name in packages) if (name.indexOf(d) === 0) return true;
      return false;
    },
    getDirectories: function () { return []; },
    realpath: function (name: string) { return name; }
  };
  const program = ts.createProgram(roots, options, host);
  const mine: TsDiagnostic[] = [], theirs: TsDiagnostic[][] = [];
  for (i = 0; i < probes.length; i++) theirs.push([]);
  const all = ts.getPreEmitDiagnostics(program);
  for (i = 0; i < all.length; i++) {
    const d = all[i], name = d.file ? String(d.file.fileName) : '';
    const at = d.file && typeof d.start === 'number' ? d.file.getLineAndCharacterOfPosition(d.start) : { line: -1, character: -1 };
    const entry: TsDiagnostic = { line: at.line + 1, column: at.character + 1, code: Number(d.code), message: String(ts.flattenDiagnosticMessageText(d.messageText, '\n')) };
    if (name.indexOf(PROBE) === 0) theirs[Number(name.slice(PROBE.length, -4))].push(entry);
    else if (name.indexOf(DIR) === 0 && name.slice(DIR.length) in modules) { entry.file = name.slice(DIR.length); mine.push(entry); }
    // Anything else (an option, a library or a package) is the lesson's, not the learner's: reported with the file.
    else mine.push({ line: 0, column: 0, code: entry.code, message: (name ? name + ': ' : '') + entry.message });
  }
  // The JavaScript of each module, and the module line each of its lines came from (the source map's first segment on
  // that line; base64 VLQ, the fields relative to the segment before).
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out: Record<string, TsModuleOutput> = {};
  for (i = 0; i < names.length; i++) {
    const done = ts.transpileModule(modules[names[i]], { fileName: names[i], reportDiagnostics: false, compilerOptions: {
      target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, moduleDetection: ts.ModuleDetectionKind.Force,
      sourceMap: true, removeComments: false, newLine: ts.NewLineKind.LineFeed } });
    // The source map's address is the last line: the frame has no use for it.
    const js = String(done.outputText).replace(/\n\/\/# sourceMappingURL=[^\n]*\n?$/, '\n');
    const groups = String(JSON.parse(String(done.sourceMapText || '{}')).mappings || '').split(';'), lines: number[] = [];
    let source = 0;
    for (let g = 0; g < groups.length; g++) {
      const segments = groups[g] ? groups[g].split(',') : [];
      let first = 0;
      for (let s = 0; s < segments.length; s++) {
        const values: number[] = [];
        let value = 0, shift = 0;
        for (let c = 0; c < segments[s].length; c++) {
          const digit = B64.indexOf(segments[s].charAt(c));
          value += (digit & 31) << shift;
          if (digit & 32) shift += 5;
          else { values.push(value & 1 ? -(value >> 1) : value >> 1); value = 0; shift = 0; }
        }
        if (values.length >= 4) { source += values[2]; if (!first) first = source + 1; }
      }
      lines.push(first);
    }
    const count = js.split('\n').length;
    while (lines.length < count) lines.push(0);
    out[names[i]] = { js, lines: lines.slice(0, count) };
  }
  return { diagnostics: mine, probes: theirs, modules: out };
}
