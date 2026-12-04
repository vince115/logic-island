import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { webContentProblems, type WebExample, type WebFiles } from '@/lib/webcode/lesson';
import { HARNESS_ANCHOR, HARNESS_MODULES, moduleFrame, moduleSupport } from '@/lib/webcode/modules-frame';
import { HARNESS_NEXT, nextPart } from '@/lib/webcode/next-frame';
import { CLIENT_ONLY_REACT, clientResult, matchRoute, modelErrorResult, nextPageProblems, nextPlan, pathOf, requiresOf, resolveImport, routeResult, routesOf, splitUrl, statusOf, usesClientDirective, type NextReport } from '@/lib/webcode/next-model';
import { HARNESS_STREAM } from '@/lib/webcode/stream-frame';
import { TS_NEXT_PACKAGES } from '@/lib/webcode/typescript-next-libs';
import { checkInNode, checkModulesInNode } from './support/webcode-typescript';

/*
 * W14 (FE-4): the Next.js model's pure parts (next-model.ts), its frame part's place in the document, the declarations
 * of the next/* subset, validation, and the lazy loading of everything a Next app page or a streamed answer needs. The
 * model's behaviour in a browser is tests/webcode-runner.test.ts「a Next.js App Router model (FE-4: W14)」.
 */
const root = 'export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <html lang="zh-Hant"><body>{children}</body></html>;\n}';

describe('routes from the file tree (FE-4: W14)', () => {
  const names = ['app/layout.tsx', 'app/page.tsx', 'app/about/page.tsx', 'app/books/layout.tsx', 'app/books/page.tsx', 'app/books/[id]/page.tsx', 'app/books/[id]/loading.tsx', 'app/books/[id]/not-found.tsx',
    'app/(shop)/cart/page.tsx', 'app/(shop)/layout.tsx', 'app/shop/[...slug]/page.tsx', 'app/_parts/page.tsx', 'app/not-found.tsx', 'components/Nav.tsx', 'lib/books.ts', 'app/books/Card.tsx'];
  it('every page file makes its folder a route; groups leave no segment; private folders and other files are not routes', () => {
    expect(routesOf(names).map(r => [r.pattern, r.page])).toEqual([
      ['/', 'app/page.tsx'], ['/about', 'app/about/page.tsx'], ['/books', 'app/books/page.tsx'], ['/books/[id]', 'app/books/[id]/page.tsx'], ['/cart', 'app/(shop)/cart/page.tsx'], ['/shop/[...slug]', 'app/shop/[...slug]/page.tsx']]);
  });
  it('each route carries its folder levels from app/ down, with their layout, loading and not-found', () => {
    const book = routesOf(names).find(r => r.pattern === '/books/[id]')!;
    expect(book.levels).toEqual([
      { dir: 'app', name: '', kind: 'root', layout: 'app/layout.tsx', notFound: 'app/not-found.tsx' },
      { dir: 'app/books', name: 'books', kind: 'static', layout: 'app/books/layout.tsx' },
      { dir: 'app/books/[id]', name: '[id]', kind: 'dynamic', param: 'id', loading: 'app/books/[id]/loading.tsx', notFound: 'app/books/[id]/not-found.tsx' }]);
    expect(routesOf(names).find(r => r.pattern === '/cart')!.levels.map(l => [l.dir, l.kind, l.layout])).toEqual([['app', 'root', 'app/layout.tsx'], ['app/(shop)', 'group', 'app/(shop)/layout.tsx'], ['app/(shop)/cart', 'static', undefined]]);
  });
  it('matches a URL to the most specific route: static before dynamic before catch-all; params are decoded; a catch-all needs a segment', () => {
    const routes = routesOf([...names, 'app/books/new/page.tsx', 'app/shop/sale/page.tsx']);
    const m = (url: string) => { const x = matchRoute(routes, url); return x && [x.route.pattern, x.params]; };
    expect(m('/')).toEqual(['/', {}]);
    expect(m('/books/new')).toEqual(['/books/new', {}]);
    expect(m('/books/12')).toEqual(['/books/[id]', { id: '12' }]);
    expect(m('/books/%E5%B0%8F%E7%8E%8B%E5%AD%90?x=1#top')).toEqual(['/books/[id]', { id: '小王子' }]);
    expect(m('/shop/sale')).toEqual(['/shop/sale', {}]);
    expect(m('/shop/a/b')).toEqual(['/shop/[...slug]', { slug: ['a', 'b'] }]);
    expect(m('/shop')).toBeNull();
    expect(m('/books/1/2')).toBeNull();
    expect(m('/_parts')).toBeNull();
    expect(m('/books/')).toEqual(['/books', {}]);
  });
  it('gives a route\'s path for generateStaticParams\' answers, and none when a segment has no value', () => {
    const routes = routesOf(names), book = routes.find(r => r.pattern === '/books/[id]')!, shop = routes.find(r => r.pattern === '/shop/[...slug]')!;
    expect(pathOf(book, { id: '1' })).toBe('/books/1');
    expect(pathOf(book, { id: '小 王' })).toBe('/books/%E5%B0%8F%20%E7%8E%8B');
    expect(pathOf(book, { slug: '1' })).toBeNull();
    expect(pathOf(book, { id: 1 })).toBeNull();
    expect(pathOf(shop, { slug: ['a', 'b'] })).toBe('/shop/a/b');
    expect(pathOf(shop, { slug: [] })).toBeNull();
    expect(splitUrl('/a/b?c=1#d')).toEqual({ pathname: '/a/b', segments: ['a', 'b'], search: '?c=1' });
  });
});

describe('the module graph: Server Components, the client graph and what is sent to the browser (FE-4: W14)', () => {
  it('reads the \'use client\' directive as the first statement only (after comments and blank lines)', () => {
    expect(usesClientDirective("'use client';\nimport x from 'y';")).toBe(true);
    expect(usesClientDirective('// a counter\n/* it counts */\n\n"use client"\nexport {}')).toBe(true);
    expect(usesClientDirective("import x from 'y';\n'use client';")).toBe(false);
    expect(usesClientDirective("const a = 'use client';")).toBe(false);
    expect(usesClientDirective("'use clients';")).toBe(false);
  });
  it('reads a compiled module\'s value imports, and resolves them: relative (../), the @/ alias, a folder\'s index, .js to .ts; packages the model offers', () => {
    expect(requiresOf('const a = require("./a");\nconst b = __importDefault(require(\'@/lib/b\'));\nrequire("./a");')).toEqual(['./a', '@/lib/b']);
    const names = ['app/books/[id]/page.tsx', 'lib/books.ts', 'components/ui/index.tsx', 'components/Card.tsx'];
    expect(resolveImport('app/books/[id]/page.tsx', '../../../lib/books', names)).toBe('lib/books.ts');
    expect(resolveImport('app/books/[id]/page.tsx', '@/lib/books.js', names)).toBe('lib/books.ts');
    expect(resolveImport('app/books/[id]/page.tsx', '@/components/ui', names)).toBe('components/ui/index.tsx');
    expect(resolveImport('components/ui/index.tsx', '../Card', names)).toBe('components/Card.tsx');
    expect(resolveImport('app/books/[id]/page.tsx', '../../../../x', names)).toBeNull();
    expect(resolveImport('lib/books.ts', 'next/link', names)).toBe('package:next/link');
    expect(resolveImport('lib/books.ts', 'next/router', names)).toBeNull();
    expect(resolveImport('lib/books.ts', 'lodash', names)).toBeNull();
  });
  it('splits the graphs: what the routing files reach is the server\'s; a \'use client\' module and all it imports is the client\'s, and shipped with its size', async () => {
    const modules = {
      'app/layout.tsx': root, 'app/page.tsx': "import List from '@/components/List';\nimport Like from '@/components/Like';\nexport default function P() { return <><List /><Like /></>; }",
      'components/List.tsx': "import { format } from '@/lib/format';\nexport default function List() { return <p>{format('x')}</p>; }",
      'components/Like.tsx': "'use client';\nimport { useState } from 'react';\nimport { format } from '@/lib/format';\nexport default function Like() { const [n] = useState(0); return <b>{format(String(n))}</b>; }",
      'lib/format.ts': "export const format = (s: string) => '《' + s + '》';",
      'lib/unused.ts': 'export const x = 1;',
      'components/Lonely.tsx': "'use client';\nexport default function Lonely() { return null; }",
    };
    const out = await checkModulesInNode(modules);
    expect(out.diagnostics).toEqual([]);
    const plan = nextPlan(modules, out.modules);
    expect(plan.server).toEqual(['app/layout.tsx', 'app/page.tsx', 'components/List.tsx', 'lib/format.ts']);
    expect(plan.client).toEqual(['components/Like.tsx', 'lib/format.ts']);
    // Bytes of UTF-8: 《 and 》 are three each.
    expect(plan.shipped).toEqual([{ name: 'components/Like.tsx', bytes: new TextEncoder().encode(modules['components/Like.tsx']).length }, { name: 'lib/format.ts', bytes: modules['lib/format.ts'].length + 4 }]);
    expect(plan.modules['app/page.tsx'].imports).toEqual({ 'react/jsx-runtime': 'package:react/jsx-runtime', '@/components/List': 'components/List.tsx', '@/components/Like': 'components/Like.tsx' });
    expect(plan.errors).toEqual([]);
    expect(plan.url).toBe('/');
  });
  it('finds the build errors from the modules alone: a client-only API in the server graph, next/headers in the client graph, a segment config in a \'use client\' routing file', async () => {
    const modules = {
      'app/layout.tsx': root,
      'app/page.tsx': "import * as React from 'react';\nimport { useEffect } from 'react';\nimport Helper from '@/lib/helper';\nexport default function P() { useEffect(() => {}); const r = React.useRef(null); void r; return <Helper />; }",
      'lib/helper.tsx': "import { useRouter } from 'next/navigation';\nimport { cache } from 'react';\nexport const load = cache(async () => 1);\nexport default function Helper() { void useRouter; return null; }",
      'app/client/page.tsx': "'use client';\nimport Theme from '@/components/Theme';\nexport const dynamic = 'force-dynamic';\nexport const metadata = { title: 'x' };\nexport function generateStaticParams() { return []; }\nexport default function C() { return <Theme />; }",
      'components/Theme.tsx': "import { cookies } from 'next/headers';\nexport default function Theme() { void cookies; return null; }",
    };
    const out = await checkModulesInNode(modules);
    const hook = (name: string) => `You're importing a module that depends on \`${name}\` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the \`"use client"\` directive.`;
    const config = (name: string) => `"${name}" is a route segment config and can only be used when the segment is a Server Component module. Remove the "use client" directive to use this API.`;
    expect(nextPlan(modules, out.modules).errors).toEqual([
      { rule: 'hook-in-server', file: 'app/page.tsx', message: hook('useRef') },
      { rule: 'hook-in-server', file: 'app/page.tsx', message: hook('useEffect') },
      { rule: 'hook-in-server', file: 'lib/helper.tsx', message: hook('useRouter') },
      { rule: 'server-only-in-client', file: 'components/Theme.tsx', message: 'You\'re importing a module that depends on "next/headers" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.' },
      { rule: 'segment-config-in-client', file: 'app/client/page.tsx', message: 'You are attempting to export "metadata" from a component marked with "use client", which is disallowed.' },
      { rule: 'segment-config-in-client', file: 'app/client/page.tsx', message: config('dynamic') },
      { rule: 'segment-config-in-client', file: 'app/client/page.tsx', message: config('generateStaticParams') },
    ]);
  });
  it('knows the client-only React APIs from the installed React: what react\'s react-server build does not export', () => {
    const require = createRequire(import.meta.url), dir = join(dirname(require.resolve('react/package.json')), 'cjs');
    const client = require(join(dir, 'react.production.js')), server = require(join(dir, 'react.react-server.production.js'));
    const missing = Object.keys(client).filter(k => !(k in server) && !/^__/.test(k)).sort();
    expect([...CLIENT_ONLY_REACT].sort()).toEqual(missing);
    expect(Object.keys(server)).toEqual(expect.arrayContaining(['use', 'cache', 'Suspense', 'useId', 'useMemo', 'useCallback']));
  });
});

describe('answering the Next checks from the model\'s report (FE-4: W14)', () => {
  const plan = { routes: routesOf(['app/layout.tsx', 'app/page.tsx', 'app/books/[id]/page.tsx', 'app/account/page.tsx']) };
  const report: NextReport = { url: '/', shipped: [{ name: 'components/Like.tsx', bytes: 120 }], visits: [{ url: '/', status: 200 }, { url: '/account', status: 500 }],
    errors: [{ rule: 'event-handler', file: 'app/account/page.tsx', message: 'Event handlers cannot be passed to Client Component props.' }],
    routes: [{ pattern: '/', kind: 'static', reasons: ['沒有讀取…'], paths: [{ path: '/', status: 200 }], fetched: [] },
      { pattern: '/account', kind: 'dynamic', reasons: ['讀取了 cookies()'], paths: [], fetched: [] },
      { pattern: '/books/[id]', kind: 'ssg', reasons: ['generateStaticParams 列出 2 組參數'], paths: [{ path: '/books/1', status: 200 }, { path: '/books/2', status: 404 }], fetched: [], dynamicParams: false }] };
  it('route: the kind, the prerendered paths (in any order) and a URL\'s status; a URL not visited and not built is unknown', () => {
    const r = (step: object) => routeResult({ check: 'route', label: 'x', path: '/', ...step }, report, plan);
    expect(r({ kind: 'static' })).toEqual({ ok: true, actual: '○ Static /' });
    expect(r({ path: '/books/7', kind: 'ssg' }).ok).toBe(true);
    expect(r({ path: '/account', kind: 'static' })).toEqual({ ok: false, detail: '模型把 /account 判斷為 ƒ Dynamic（讀取了 cookies()）。' });
    expect(r({ path: '/books/[id]', params: ['/books/2', '/books/1'] }).ok).toBe(true);
    expect(r({ path: '/books/[id]', params: ['/books/1'] })).toEqual({ ok: false, detail: '建置時預先產生的是 /books/1、/books/2。' });
    expect(r({ path: '/', params: ['/'] })).toEqual({ ok: false, detail: '/ 不是 ● SSG：沒有讀取…。' });
    expect(r({ path: '/books/2', status: 404 }).ok).toBe(true);
    expect(r({ path: '/books/3', status: 404 }).ok).toBe(true);
    expect(r({ path: '/nowhere', status: 404 }).ok).toBe(true);
    expect(r({ path: '/account', status: 500 }).ok).toBe(true);
    expect(r({ path: '/account?x=1', status: 200 })).toEqual({ ok: false, detail: '模型還沒有回應過 /account?x=1（它不是建置時產生的：先以 navigate 或連結前往那裡，再檢查）。' });
    expect(r({ path: '/nowhere', kind: 'static' })).toEqual({ ok: false, detail: '沒有任何路由符合 /nowhere。' });
    expect(routeResult({ check: 'route', label: 'x', path: '/', kind: 'static' }, { ...report, building: true }, plan).ok).toBe(false);
    expect(routeResult({ check: 'route', label: 'x', path: '/', kind: 'static' }, null, plan).detail).toMatch(/沒有完成建置/);
    expect(statusOf(report, plan, '/books/1')).toBe(200);
  });
  it('client: shipped or not, with the list of what is; model-error: of a rule, in a module, or none', () => {
    expect(clientResult({ check: 'client', label: 'x', module: 'components/Like.tsx', shipped: true }, report)).toEqual({ ok: true, actual: 'components/Like.tsx' });
    expect(clientResult({ check: 'client', label: 'x', module: 'app/page.tsx', shipped: true }, report).detail).toBe('app/page.tsx 沒有送到瀏覽器（它是 Server Component 的模組，或沒有被任何路由用到）；送到瀏覽器的模組：components/Like.tsx。');
    const e = (step: object) => modelErrorResult({ check: 'model-error', label: 'x', ...step }, report);
    expect(e({}).ok).toBe(true);
    expect(e({ rule: 'event-handler', file: 'app/account/page.tsx' }).ok).toBe(true);
    expect(e({ rule: 'function-prop' })).toEqual({ ok: false, detail: '模型沒有回報function-prop 錯誤；它回報的是：「event-handler app/account/page.tsx」。' });
    expect(e({ match: 'absent' })).toEqual({ ok: false, detail: '模型回報了錯誤：app/account/page.tsx：Event handlers cannot be passed to Client Component props.' });
    expect(e({ rule: 'function-prop', match: 'absent' }).ok).toBe(true);
    expect(modelErrorResult({ check: 'model-error', label: 'x', match: 'absent' }, { ...report, errors: [] }).ok).toBe(true);
  });
});

describe('Next app pages and streamed answers in the document and in validation (FE-4: W14)', () => {
  const outputs = (mods: Record<string, string>) => Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: t, lines: [1] }]));
  it('a Next app page\'s frame: no entry, its modules run by the Next part (with the server\'s fetch and console), the part after the module part; one line of plain script', () => {
    const mods = { 'app/layout.tsx': 'L', 'app/page.tsx': 'P' };
    const plan = nextPlan(mods, outputs(mods));
    const [html, registry, harness] = moduleFrame(mods, outputs(mods), { react: '/* @license React */' }, undefined, { next: nextPart(plan) })('', 'A ' + HARNESS_ANCHOR);
    expect(html).toBe('');
    expect(registry).toContain('__liModule("app/page.tsx", function (require, module, exports, process, fetch, console) {\nP\n});');
    expect(harness.startsWith(`A ${HARNESS_MODULES} `)).toBe(true);
    expect(harness.endsWith(` ${HARNESS_ANCHOR}`)).toBe(true);
    expect(harness).toContain('"app/page.tsx"');
    expect(HARNESS_NEXT).not.toMatch(/\n|`|\$\{|<\/script/);
    expect(HARNESS_STREAM).not.toMatch(/\n|`|\$\{|<\/script/);
    // The plan's text can close no script: every < is escaped.
    expect(nextPart(nextPlan({ 'app/layout.tsx': '</script>', 'app/page.tsx': 'x' }, outputs({ 'app/layout.tsx': '</script>', 'app/page.tsx': 'x' })))).not.toContain('</script');
  });
  it('the module support brings the Next support and React for a Next app page (and the stream part for a page that streams); other module pages get neither', async () => {
    const loaded: string[] = [];
    const support = moduleSupport({ compile: async mods => ({ diagnostics: [], probes: [], modules: outputs(mods) }), runtime: async () => { loaded.push('react'); return { react: 'R' }; },
      next: async () => { loaded.push('next'); return { plan: nextPlan, part: () => '/* next */', result: () => ({ ok: true }), Panel: () => null }; }, stream: async () => { loaded.push('stream'); return '/* stream */'; } });
    const plain = await support.prepare({ 'main.ts': 'x' }, []);
    expect([plain.next, loaded]).toEqual([undefined, []]);
    const next = await support.prepare({ 'app/layout.tsx': 'L', 'app/page.tsx': 'P' }, [], { url: '/books' });
    expect(loaded).toEqual(['next', 'react']);
    expect(next.next?.Panel).toBeTypeOf('function');
    expect(next.build.frame('', 'A ' + HARNESS_ANCHOR)[2]).toBe(`A ${HARNESS_MODULES} /* next */ ${HARNESS_ANCHOR}`);
    const both = await support.prepare({ 'app/layout.tsx': 'L', 'app/page.tsx': 'P' }, [], { api: [{ path: '/x', stream: [{ text: 'a' }] }] });
    expect(both.build.frame('', 'A ' + HARNESS_ANCHOR)[2]).toBe(`A ${HARNESS_MODULES} /* stream */ /* next */ ${HARNESS_ANCHOR}`);
  });
  const nextPage = (extra: Record<string, string> = {}): WebFiles => ({ html: '', modules: { 'app/layout.tsx': root, 'app/page.tsx': 'export default function P() { return null; }', ...extra } });
  const example = (files: WebFiles, more: Partial<WebExample> = {}): WebExample => ({ id: 'e', title: 't', description: 'd', files, observe: [{ check: 'route', path: '/', kind: 'static', label: 'l' }], ...more });
  it('validates a Next app page: folders the model knows, the root layout, a page, no file convention it does not run, no entry, no HTML, no script, no test files, at most 16 modules', () => {
    expect(webContentProblems({ examples: [example(nextPage({ 'app/(shop)/cart/page.tsx': 'x', 'app/books/[id]/page.tsx': 'x', 'app/shop/[...slug]/page.tsx': 'x', 'app/_lib/a.ts': 'x', 'components/ui/Card.tsx': 'x', 'lib/books.ts': 'x', 'app/books/[id]/loading.tsx': 'x', 'app/not-found.tsx': 'x' }))], exercises: [] })).toEqual([]);
    expect(nextPageProblems({ html: '<script type="module" src="main.tsx"></script>', js: 'x', modules: { 'app/page.tsx': 'x', 'app/a/error.tsx': 'x', 'app/b/route.ts': 'x', 'app/[[...x]]/page.tsx': 'x', 'src/x.ts': 'x', 'lib/1x.ts': 'x', 'app/t.test.tsx': 'x' } }, 'e')).toEqual([
      'e: app/a/error.tsx is a file convention the model does not run (it runs page, layout, loading and not-found)',
      'e: app/b/route.ts is a file convention the model does not run (it runs page, layout, loading and not-found)',
      'e: app/[[...x]]/page.tsx has a folder [[...x]] the model does not know (a name, [id], [...slug], (group) or _private)',
      'e: src/x.ts is not under app/, components/ or lib/ (every module of a Next app page is)',
      'e: lib/1x.ts is not a module file name (a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'e: app/t.test.tsx: a Next app page has no test files',
      'e: a Next app page needs its root layout, app/layout.tsx',
      'e is a Next app page: it has no script.js or script.ts',
      'e is a Next app page: its HTML names no entry (the model renders the routes)',
      'e is a Next app page: its HTML is empty (the root layout makes the document)',
    ]);
    expect(nextPageProblems({ html: '', modules: { 'app/layout.tsx': 'x', 'app/(a)/x/page.tsx': 'x', 'app/(b)/x/page.tsx': 'x' } }, 'e')).toEqual(['e: two pages are both the route /x']);
    expect(nextPageProblems({ html: '', modules: { 'app/layout.tsx': 'x' } }, 'e')).toEqual(['e: a Next app page needs at least one page (app/page.tsx …)']);
    const many = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`lib/m${i}.ts`, 'x']));
    expect(nextPageProblems(nextPage(many), 'e')).toEqual(['e has more than 16 modules (a Next app page)']);
    // Folder names are a Next app page's only; flat names are not one's.
    expect(webContentProblems({ examples: [example({ html: '<script type="module" src="main.ts"></script>', modules: { 'main.ts': 'x', 'lib/books.ts': 'x' } }, { observe: [{ check: 'count', selector: 'p', count: 0, label: 'l' }] })], exercises: [] }))
      .toEqual(['example e has a module named lib/books.ts (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)']);
    expect(webContentProblems({ examples: [example(nextPage({ 'Card.tsx': 'x' }))], exercises: [] })).toEqual(['example e: Card.tsx is not under app/, components/ or lib/ (every module of a Next app page is)']);
  });
  it('validates the Next checks, the navigate action and the address a page opens at: only on a Next app page, well formed, naming the app\'s modules', () => {
    const steps = [
      { check: 'route', path: 'books', label: 'a' }, { check: 'route', path: '/', kind: 'nope', status: 301, params: ['x'], label: 'b' },
      { check: 'client', module: 'App.tsx', shipped: 'yes', label: 'c' }, { check: 'client', module: 'components/Gone.tsx', shipped: true, label: 'd' },
      { check: 'model-error', rule: 'oops', file: 'x', match: 'present', label: 'e' }, { do: 'navigate', path: 'books' },
    ] as unknown as WebExample['observe'];
    expect(webContentProblems({ examples: [example(nextPage(), { observe: steps, setup: { url: 'books' } })], exercises: [] })).toEqual([
      'example e: step 1 needs a route pattern or URL starting with /',
      'example e: step 1 asks for a kind, a status or the prerendered params',
      'example e: step 2 has a kind: static, ssg or dynamic',
      'example e: step 2 has a status: 200, 404 or 500',
      'example e: step 2 lists the prerendered paths (each starting with /)',
      'example e: step 3 names a module of the app (like components/AddToCart.tsx) and whether it is shipped',
      'example e: step 5 names a rule of the model (hook-in-server, server-only-in-client, event-handler, function-prop, not-serializable, client-call-on-server, segment-config-in-client, root-layout, async-client, not-modelled, render-error)',
      'example e: step 5 names a module of the app',
      "example e: step 5: match is 'absent' or not given",
      'example e: step 6 navigates to a path starting with /',
      'example e: the address a Next app page opens at starts with /',
      'example e: step 3 names App.tsx, which is not a module of the app',
      'example e: step 4 names components/Gone.tsx, which is not a module of the app',
      'example e: step 5 names x, which is not a module of the app',
    ]);
    const plain: WebFiles = { html: '<p>x</p>' };
    expect(webContentProblems({ examples: [example(plain, { observe: [{ check: 'route', path: '/', kind: 'static', label: 'a' }, { do: 'navigate', path: '/x' }], setup: { url: '/x' } })], exercises: [] })).toEqual([
      'example e asks the Next.js model about a page that is not a Next app page (it has no app/ modules)',
      'example e opens an address (setup.url) on a page that is not a Next app page',
    ]);
  });
  it('validates streamed answers: pieces of text or bytes with delays, a dropped connection last, no body beside them, and only on a page with modules', () => {
    const page: WebFiles = { html: '<script type="module" src="main.ts"></script>', modules: { 'main.ts': 'x' } };
    const ok = example(page, { observe: [{ check: 'count', selector: 'p', count: 0, label: 'l' }], setup: { api: [{ path: '/a', stream: [{ text: '你' }, { bytes: [0xe4, 0xbd], delay: 0 }, { error: true, delay: 50 }] }] } });
    expect(webContentProblems({ examples: [ok], exercises: [] })).toEqual([]);
    const bad = example(page, { observe: ok.observe, setup: { api: [
      { path: '/a', stream: [] }, { path: '/b', body: 'x', delay: 5, stream: [{ text: 'a' }] },
      { path: '/c', stream: [{ text: 'a', bytes: [1] } as never, { bytes: [256, 1.5] }, { error: true }, { text: 'after', delay: 20_000 }] }] } });
    expect(webContentProblems({ examples: [bad], exercises: [] })).toEqual([
      'example e: route /a streams 1–50 pieces',
      'example e: route /b streams: it has no body, delay or fail (each piece has its own delay; a dropped connection is a piece { error: true })',
      'example e: route /c: piece 1 is text, bytes or error',
      "example e: route /c: piece 2's bytes are 1–4096 integers of 0–255",
      'example e: route /c: a dropped connection ({ error: true }) is the last piece',
      'example e: route /c: piece 4 has a delay outside 0–10000 ms',
    ]);
    expect(webContentProblems({ examples: [example({ html: '<p>x</p>' }, { observe: ok.observe, setup: ok.setup })], exercises: [] })).toEqual([
      'example e streams an answer, or answers a route\'s calls differently, on a page without modules (only module pages have them: React\'s or a Next app\'s)']);
  });
});

describe('the next/* subset\'s declarations (FE-4: W14)', () => {
  const app = (page: string, extra: Record<string, string> = {}) => ({ 'app/layout.tsx': root, 'app/page.tsx': page, ...extra });
  it('everything the subset offers type-checks: Link, notFound, useRouter, usePathname, useParams, cookies, headers, Metadata, the @/ alias and the route props helpers', async () => {
    const out = await checkModulesInNode(app("import type { Metadata } from 'next';\nimport { notFound } from 'next/navigation';\nimport { cookies, headers } from 'next/headers';\nimport Nav from '@/components/Nav';\nexport const metadata: Metadata = { title: '首頁', description: null };\nexport default async function P({ params, searchParams }: PageProps<'/'>) {\n  const p: {} = await params;\n  const q = (await searchParams).q;\n  const theme = (await cookies()).get('theme')?.value;\n  const host: string | null = (await headers()).get('host');\n  if (!theme) notFound();\n  return <><Nav />{String(p)}{String(q)}{host}</>;\n}", {
      'app/books/[id]/layout.tsx': "export default async function L({ children, params }: LayoutProps<'/books/[id]'>) {\n  const { id } = await params;\n  return <section data-id={id}>{children}</section>;\n}",
      'app/books/[id]/page.tsx': "export default async function B({ params }: PageProps<'/books/[id]'>) { return <h1>{(await params).id}</h1>; }",
      'components/Nav.tsx': "'use client';\nimport Link from 'next/link';\nimport { useParams, usePathname, useRouter } from 'next/navigation';\nexport default function Nav() {\n  const router = useRouter(), path: string = usePathname(), { id } = useParams<{ id: string }>();\n  return <nav><Link href=\"/\" replace scroll={false} prefetch={false} className=\"a\" onClick={() => router.push('/x')}>{path}{id}</Link><button onClick={() => { router.replace('/'); router.back(); router.forward(); router.refresh(); }}>x</button></nav>;\n}" }));
    expect(out.diagnostics).toEqual([]);
  });
  it('anything outside the subset is a type error, not a call that silently does nothing', async () => {
    const out = await checkModulesInNode(app('export default function P() { return null; }'), [
      "import Link from 'next/link';\nconst a = <Link href={{ pathname: '/' }}>a</Link>;",
      "import Link from 'next/link';\nconst a = <Link href=\"/\" onNavigate={() => {}}>a</Link>;",
      "import { useRouter } from 'next/navigation';\nuseRouter().prefetch('/');",
      "import { redirect } from 'next/navigation';",
      "import { useSearchParams } from 'next/navigation';",
      "import { cookies } from 'next/headers';\nasync function f() { (await cookies()).set('a', 'b'); }",
      "import { cookies } from 'next/headers';\nconst c = cookies().get('a');",
      "import Image from 'next/image';",
      "import { useRouter } from 'next/router';",
      "import type { NextConfig } from 'next';",
    ]);
    expect(out.probes.map(p => p.map(d => d.code))).toEqual([[2322], [2322], [2339], [2305], [2305], [2339], [2339], [2307], [2307], [2305]]);
  });
  it('only a Next app page gets them, and the @/ alias: anywhere else next/* is not found (TS2307), as in the frame', async () => {
    const out = await checkModulesInNode({ 'main.tsx': "import Link from 'next/link';\nimport { x } from '@/x';\nvoid Link; void x;", 'x.ts': 'export const x = 1;' });
    expect(out.diagnostics.map(d => [d.code, d.line])).toEqual([[2307, 1], [2307, 2]]);
    expect(Object.keys(TS_NEXT_PACKAGES)).toEqual(['/node_modules/next/package.json', '/node_modules/next/index.d.ts', '/node_modules/next/link.d.ts', '/node_modules/next/navigation.d.ts', '/node_modules/next/headers.d.ts']);
    expect(JSON.parse(TS_NEXT_PACKAGES['/node_modules/next/package.json']).exports).toEqual({ '.': { types: './index.d.ts' }, './link': { types: './link.d.ts' }, './navigation': { types: './navigation.d.ts' }, './headers': { types: './headers.d.ts' } });
  });
  it('declares what the frame implements: navigation\'s and headers\' exports, the router\'s methods and Link\'s own props', () => {
    const exportsOf = (text: string) => [...text.matchAll(/export declare function (\w+)/g)].map(m => m[1]);
    expect(exportsOf(TS_NEXT_PACKAGES['/node_modules/next/navigation.d.ts'])).toEqual(['notFound', 'useRouter', 'usePathname', 'useParams']);
    expect(exportsOf(TS_NEXT_PACKAGES['/node_modules/next/headers.d.ts'])).toEqual(['cookies', 'headers']);
    const router = /interface AppRouterInstance \{([\s\S]*?)\n\}/.exec(TS_NEXT_PACKAGES['/node_modules/next/navigation.d.ts'])![1];
    expect([...router.matchAll(/^ {2}(\w+)\(/gm)].map(m => m[1])).toEqual(['push', 'replace', 'back', 'forward', 'refresh']);
    for (const name of ['push', 'replace', 'back', 'forward', 'refresh', 'notFound', 'useRouter', 'usePathname', 'useParams', 'cookies', 'headers']) expect(HARNESS_NEXT).toMatch(new RegExp(`\\b${name}\\b`));
    const link = /interface LinkProps[^{]*\{([\s\S]*?)\n\}/.exec(TS_NEXT_PACKAGES['/node_modules/next/link.d.ts'])![1];
    expect([...link.matchAll(/^ {2}(\w+)\??:/gm)].map(m => m[1])).toEqual(['href', 'replace', 'scroll', 'prefetch', 'children']);
  });
});

describe('what loads W14, and when (FE-4: W14)', () => {
  const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
  const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
  const importers = (what: RegExp) => sources(join(process.cwd(), 'src')).filter(f => what.test(readFileSync(f, 'utf8'))).map(f => f.slice(f.indexOf('/src/') + 1)).sort();
  it('the Next support and the stream part are lazy chunks of the module support; the next declarations are the worker\'s, for a Next app page only', () => {
    expect(importers(/from '[^']*webcode-next'|from '[^']*stream-frame'|from '[^']*typescript-next-libs'/)).toEqual([]);
    expect(importers(/from '[^']*next-frame'/)).toEqual(['src/components/curriculum/webcode-next.tsx']);
    expect(importers(/import\('\.\.\/\.\.\/components\/curriculum\/webcode-next'\)/)).toEqual(['src/lib/webcode/modules-frame.ts']);
    expect(importers(/import\('\.\/stream-frame'\)/)).toEqual(['src/lib/webcode/modules-frame.ts']);
    expect(importers(/import\('\.\/typescript-next-libs'\)/)).toEqual(['src/lib/webcode/typescript.worker.ts']);
    expect(read('src/lib/webcode/typescript.worker.ts')).toMatch(/const nextApp = Object\.keys\(modules\)\.some\(name => name\.startsWith\('app\/'\)\);/);
    // next-model.ts: the Next support's, and lesson.ts's validation (which runs on the server; the lesson page's bundle has none of it).
    expect(importers(/^import (?!type )[^\n]*from '[^']*next-model'/m)).toEqual(['src/components/curriculum/webcode-next.tsx', 'src/lib/webcode/lesson.ts', 'src/lib/webcode/next-frame.ts']);
    for (const name of ['next-model.ts', 'next-frame.ts', 'stream-frame.ts', 'typescript-next-libs.ts']) expect(read(`src/lib/webcode/${name}`)).not.toMatch(/https?:\/\/(?!library\.example)|importScripts\(|\beval\(|new Function|blob:/);
    expect(read('src/components/curriculum/webcode-next.tsx')).not.toMatch(/https?:\/\/|\beval\(|new Function/);
  });
});

describe('W14b: answers that change per call, a request\'s stream state, async iterables on module pages (FE-4)', () => {
  const page: WebFiles = { html: '<script type="module" src="main.ts"></script>', modules: { 'main.ts': 'x' } };
  const example = (setup: object, observe: unknown[] = [{ check: 'count', selector: 'p', count: 0, label: 'l' }]): WebExample => ({ id: 'e', title: 't', description: 'd', files: page, observe: observe as WebExample['observe'], setup });
  it('validates responses: 1–20, each a status, body, stream, delay or fail; the route gives none of those itself; a stream as one validates as one', () => {
    expect(webContentProblems({ examples: [example({ api: [{ path: '/a', headers: { 'X-A': '1' }, responses: [{ status: 503, body: 'busy', delay: 10 }, { fail: true }, { stream: [{ text: '答' }, { error: true }] }, {}] }] })], exercises: [] })).toEqual([]);
    const bad = example({ api: [
      { path: '/a', responses: [] }, { path: '/b', body: 'x', status: 200, responses: [{ body: 'y' }] },
      { path: '/c', responses: [{ status: 99, delay: -1, fail: 'yes', extra: 1 }, 'x', { stream: [{ error: true }, { text: 'after' }], body: 'b' }] },
    ] });
    expect(webContentProblems({ examples: [bad], exercises: [] })).toEqual([
      'example e: route /a answers with 1–20 responses',
      'example e: route /b answers with responses: it gives no status, body, stream, delay or fail of its own (each response does)',
      'example e: route /c: response 1 has extra (a response gives status, body, stream, delay or fail)',
      'example e: route /c: response 1 has a status outside 200–599',
      'example e: route /c: response 1 has a delay outside 0–10000 ms',
      'example e: route /c: response 1: fail is true or false',
      'example e: route /c: response 2 is an object',
      'example e: route /c: response 3 streams: it has no body, delay or fail (each piece has its own delay; a dropped connection is a piece { error: true })',
      'example e: route /c: response 3: a dropped connection ({ error: true }) is the last piece',
    ]);
    expect(webContentProblems({ examples: [{ ...example({ api: [{ path: '/a', responses: [{ body: 'x' }] }] }), files: { html: '<p>x</p>' } }], exercises: [] })).toEqual([
      'example e streams an answer, or answers a route\'s calls differently, on a page without modules (only module pages have them: React\'s or a Next app\'s)']);
  });
  it('validates a request check\'s state: one of open, done, error, cancelled, and only where the server streams', () => {
    const steps = [{ check: 'request', path: '/a', state: 'finished', label: 'a' }];
    expect(webContentProblems({ examples: [example({ api: [{ path: '/a', stream: [{ text: 'x' }] }] }, steps)], exercises: [] })).toEqual(['example e: step 1 asks for a stream\'s state: open, done, error or cancelled']);
    const ok = [{ check: 'request', path: '/a', state: 'cancelled', label: 'a' }];
    expect(webContentProblems({ examples: [example({ api: [{ path: '/a', responses: [{ body: 'x' }, { stream: [{ text: 'x' }] }] }] }, ok)], exercises: [] })).toEqual([]);
    expect(webContentProblems({ examples: [example({ api: [{ path: '/a', responses: [{ body: 'x' }] }] }, ok)], exercises: [] })).toEqual(['example e asks how a request\'s stream went on a page whose server streams nothing']);
  });
  it('a module page has the DOM\'s async iterables (for await over response.body, no TS2504); a script.ts page has no DOM at all, as before', async () => {
    const forAwait = "export async function read(url: string): Promise<string> {\n  const res = await fetch(url);\n  const decoder = new TextDecoder();\n  let text = '';\n  for await (const chunk of res.body!) text += decoder.decode(chunk, { stream: true });\n  for await (const v of new ReadableStream<number>().values()) void v;\n  return text;\n}";
    expect((await checkModulesInNode({ 'read.ts': forAwait })).diagnostics).toEqual([]);
    expect(checkInNode('const s: ReadableStream = null as never;').diagnostics.map(d => d.code)).toEqual([2304]);
    const { TS_DOM_LIBS } = await import('@/lib/webcode/typescript-modules-libs');
    expect(Object.keys(TS_DOM_LIBS)).toEqual(['lib.dom.d.ts', 'lib.dom.iterable.d.ts', 'lib.dom.asynciterable.d.ts']);
    expect(TS_DOM_LIBS['lib.dom.asynciterable.d.ts']).toContain('interface ReadableStreamAsyncIterator<T>');
  });
  it('the async-client rule is the model\'s, with React\'s words in the frame part', () => {
    expect(HARNESS_NEXT).toContain(" is an async Client Component. Only Server Components can be async at the moment. This error is often caused by accidentally adding ");
    expect(HARNESS_NEXT).toContain("modelError('async-client'");
    expect(HARNESS_STREAM).toContain('route.__liCalls');
  });
});
