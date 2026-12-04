import type { WebCheck, WebFiles, WebNextSupport, WebRawResult } from './lesson';
import type { TsModuleOutput } from './typescript';

/*
 * W14 (FE-4, docs/curriculum/FE0_FRONTEND_CAPABILITY.md §10): the pure part of Logic Island's model of the Next.js App
 * Router, which lets FE10, FE11 and FE15 teach Next.js in the lesson frame. Next.js itself needs a Node server and a
 * build, which a sandboxed frame cannot have; the frame runs this site's own small model of its rules instead
 * (next-frame.ts), and says so. Everything here follows the docs of the installed version (node_modules/next/dist/docs),
 * without Cache Components (this project's next.config.ts does not enable `cacheComponents`; with it, the symbols, the
 * segment configs and the streaming rules differ, and the model does not cover them).
 *
 *   - A Next app page: a module page whose modules live in folders, `app/` (the routes) and `components/` and `lib/`.
 *     It has no entry tag: the model renders the routes. Detection is the presence of an `app/` module; validation holds
 *     the rest (nextPageProblems).
 *   - Routes come from the file tree (routesOf): every page file makes its folder a route; `[id]` is a dynamic segment,
 *     `[...slug]` a catch-all one; `(group)` folders are left out of the URL; `_private` folders are not routed.
 *   - The module graph (nextPlan): a module whose first statement is 'use client' starts the client graph; everything it
 *     imports is in it. Every other module that a routing file reaches is a Server Component module. What the client
 *     graph holds is what is sent to the browser (the model's measure is the modules' source size).
 *   - Build errors found from the modules alone: a Server Component module that uses an API only Client Components have
 *     (useState, useEffect …, from the react-server build of React this site installs; useRouter, usePathname, useParams),
 *     a client module that imports next/headers, and a route segment config exported from a 'use client' routing file.
 *
 * This module is only reached by lazy imports (the Next support, webcode-next.tsx, and the validation in lesson.ts,
 * which runs on the server): no page without a Next app page loads it.
 */

/** A folder of a Next app page: a plain one, `[id]`, `[...slug]`, `(group)` or `_private`. */
const SEGMENT = /^(?:[A-Za-z0-9][\w-]*|_[\w-]+|\[[A-Za-z_]\w*\]|\[\.\.\.[A-Za-z_]\w*\]|\([\w-]+\))$/;
const FILE = /^[A-Za-z][\w-]*\.(?:ts|tsx|js|jsx)$/;
/** W14: a Next app page's module name: under app/, components/ or lib/, through folders, to a module file. */
export const NEXT_MODULE_NAME = /^(?:app|components|lib)\/(?:[^/]+\/)*[^/]+$/;
/** W14: how many modules a Next app page may have (a small app: layouts, pages, a loading and a not-found, components, lib). */
export const NEXT_MODULE_LIMIT = 16;
/** The routing files the model knows, by their name without the extension. */
export const NEXT_ROUTING_FILES = ['page', 'layout', 'loading', 'not-found'] as const;
/** File conventions of the App Router that the model does not run: a lesson may not have them. */
const NOT_MODELLED = ['error', 'global-error', 'global-not-found', 'template', 'default', 'route', 'forbidden', 'unauthorized', 'instrumentation', 'middleware', 'proxy', 'opengraph-image', 'twitter-image', 'icon', 'apple-icon', 'sitemap', 'robots', 'manifest'];
/** What a Next app page may import by name. `next` itself is for types (Metadata). */
export const NEXT_PACKAGES = ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', 'next', 'next/link', 'next/navigation', 'next/headers'] as const;

/** W14: the page is a Next app page (one of its modules is under app/). */
export const isNextApp = (modules: Record<string, string> | undefined): boolean => Object.keys(modules ?? {}).some(name => name.startsWith('app/'));

/** One folder level of a route, from app/ down to the page's folder. */
export interface NextLevel {
  /** The folder: `app`, `app/books`, `app/books/[id]`. */
  dir: string;
  /** The folder's name ('' for app/ itself). */
  name: string;
  /** What the folder is in the URL: nothing (app/, a group), a static segment, or a parameter. */
  kind: 'root' | 'group' | 'static' | 'dynamic' | 'catch-all';
  /** The parameter's name for a dynamic or catch-all folder. */
  param?: string;
  layout?: string; loading?: string; notFound?: string;
}
/** A route: its pattern (`/books/[id]`), its page module, and the folder levels down to it. */
export interface NextRoute { pattern: string; page: string; levels: NextLevel[] }

const dirOf = (name: string) => name.slice(0, name.lastIndexOf('/'));
const baseOf = (name: string) => name.slice(name.lastIndexOf('/') + 1).replace(/\.(?:ts|tsx|js|jsx)$/, '');
const routing = (names: string[], dir: string, kind: string) => names.find(n => dirOf(n) === dir && baseOf(n) === kind);
function levelOf(names: string[], dir: string): NextLevel {
  const name = dir === 'app' ? '' : dir.slice(dir.lastIndexOf('/') + 1);
  const dynamic = /^\[(\.\.\.)?(\w+)\]$/.exec(name);
  const kind: NextLevel['kind'] = !name ? 'root' : /^\(.*\)$/.test(name) ? 'group' : dynamic ? (dynamic[1] ? 'catch-all' : 'dynamic') : 'static';
  const level: NextLevel = { dir, name, kind };
  if (dynamic) level.param = dynamic[2];
  const layout = routing(names, dir, 'layout'), loading = routing(names, dir, 'loading'), notFound = routing(names, dir, 'not-found');
  if (layout) level.layout = layout;
  if (loading) level.loading = loading;
  if (notFound) level.notFound = notFound;
  return level;
}
/** The pattern of a route from its levels: groups and app/ leave nothing; `[id]` and `[...slug]` stay as written. */
const patternOf = (levels: NextLevel[]) => '/' + levels.filter(l => l.kind !== 'root' && l.kind !== 'group').map(l => l.name).join('/');
/**
 * The routes of a file tree (Project structure, Layouts and pages, Dynamic segments, Route groups): every page file
 * outside a `_private` folder makes its folder's path a route; the folder levels from app/ to it carry the layouts,
 * loading and not-found files the route renders with.
 */
export function routesOf(names: string[]): NextRoute[] {
  const routes: NextRoute[] = [];
  for (const page of names) {
    if (!page.startsWith('app/') || baseOf(page) !== 'page') continue;
    const parts = dirOf(page).split('/');
    if (parts.some(p => p.startsWith('_'))) continue;
    const levels = parts.map((_, i) => levelOf(names, parts.slice(0, i + 1).join('/')));
    routes.push({ pattern: patternOf(levels), page, levels });
  }
  return routes.sort((a, b) => a.pattern.localeCompare(b.pattern));
}
/** The root level (app/): its layout, loading and not-found, also for a URL that matches no route. */
export const rootLevel = (names: string[]): NextLevel => levelOf(names, 'app');

/** A URL split into its path segments (decoded, no empty ones) and its query. */
export function splitUrl(url: string): { pathname: string; segments: string[]; search: string } {
  const hash = url.indexOf('#'), bare = hash < 0 ? url : url.slice(0, hash), q = bare.indexOf('?');
  const path = q < 0 ? bare : bare.slice(0, q), search = q < 0 ? '' : bare.slice(q);
  const segments = path.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  return { pathname: '/' + segments.join('/'), segments, search };
}
/**
 * The route a URL renders and its params (Dynamic Route Segments): a static segment matches only itself, `[id]` any one
 * segment, `[...slug]` one or more. When more than one route matches, the more specific one wins, segment by segment:
 * static before dynamic before catch-all.
 */
export function matchRoute(routes: NextRoute[], url: string): { route: NextRoute; params: Record<string, string | string[]> } | null {
  const { segments } = splitUrl(url);
  let best: { route: NextRoute; params: Record<string, string | string[]>; rank: number[] } | null = null;
  for (const route of routes) {
    const parts = route.levels.filter(l => l.kind !== 'root' && l.kind !== 'group'), params: Record<string, string | string[]> = {}, rank: number[] = [];
    let i = 0, ok = true;
    for (const part of parts) {
      if (part.kind === 'catch-all') { if (i >= segments.length) { ok = false; break; } params[part.param!] = segments.slice(i); i = segments.length; rank.push(2); continue; }
      if (i >= segments.length) { ok = false; break; }
      if (part.kind === 'static') { if (segments[i] !== part.name) { ok = false; break; } rank.push(0); }
      else { params[part.param!] = segments[i]; rank.push(1); }
      i++;
    }
    if (!ok || i !== segments.length) continue;
    if (!best || moreSpecific(rank, best.rank)) best = { route, params, rank };
  }
  return best && { route: best.route, params: best.params };
}
/** Segment by segment, the first difference decides: static (0) before dynamic (1) before catch-all (2). */
function moreSpecific(a: number[], b: number[]): boolean {
  for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] < b[k];
  return a.length > b.length;
}
/** The URL a route has for some params (generateStaticParams' answers): `/books/[id]` with { id: '2' } is /books/2. */
export function pathOf(route: NextRoute, params: Record<string, unknown>): string | null {
  const parts: string[] = [];
  for (const l of route.levels) {
    if (l.kind === 'root' || l.kind === 'group') continue;
    if (l.kind === 'static') { parts.push(l.name); continue; }
    const v = params[l.param!];
    if (l.kind === 'catch-all') { if (!Array.isArray(v) || !v.length || !v.every(x => typeof x === 'string')) return null; parts.push(...v.map(x => encodeURIComponent(x))); }
    else { if (typeof v !== 'string') return null; parts.push(encodeURIComponent(v)); }
  }
  return '/' + parts.join('/');
}

/** A module's first statement is the 'use client' directive (comments and blank lines may come before it). */
export function usesClientDirective(source: string): boolean {
  const s = source.replace(/^(?:\s+|\/\/[^\n]*\n?|\/\*[\s\S]*?\*\/)*/, '');
  return /^(['"])use client\1\s*(?:;|$|\n|\r)/.test(s);
}
/** What a compiled module requires (its value imports: TypeScript leaves out the imports only used as types). */
export function requiresOf(js: string): string[] {
  const out: string[] = [];
  for (const m of js.matchAll(/\brequire\((["'])([^"'\n]+)\1\)/g)) if (!out.includes(m[2])) out.push(m[2]);
  return out;
}
/**
 * Where an import leads: a module of the page, by a relative path (`./`, `../`) or the `@/` alias (the page's root, as
 * `"paths": { "@/*": ["./*"] }` in a Next project's tsconfig), with or without its extension, or a folder's index; or a
 * package the model offers (`package:next/link`); or nothing (null).
 */
export function resolveImport(from: string, spec: string, names: string[]): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('./') || spec.startsWith('../')) {
    const parts = dirOf(from).split('/');
    for (const p of spec.split('/')) { if (p === '.' || p === '') continue; if (p === '..') { if (!parts.length) return null; parts.pop(); } else parts.push(p); }
    base = parts.join('/');
  } else return (NEXT_PACKAGES as readonly string[]).includes(spec) ? `package:${spec}` : null;
  const tries = [base, ...['.ts', '.tsx', '.js', '.jsx'].map(e => base + e), ...['.ts', '.tsx', '.js', '.jsx'].map(e => `${base}/index${e}`)];
  // As TypeScript's bundler resolution does: ./x.js names x.ts or x.tsx when there is no x.js (W12 does the same).
  if (/\.js$/.test(base)) tries.push(base.slice(0, -3) + '.ts', base.slice(0, -3) + '.tsx');
  if (/\.jsx$/.test(base)) tries.push(base.slice(0, -4) + '.tsx');
  return tries.find(t => names.includes(t)) ?? null;
}

/** The rules the model can find broken. */
export type NextModelRule = 'hook-in-server' | 'server-only-in-client' | 'event-handler' | 'function-prop' | 'not-serializable' | 'client-call-on-server' | 'segment-config-in-client' | 'root-layout' | 'async-client' | 'not-modelled' | 'render-error';
export const NEXT_MODEL_RULES: readonly NextModelRule[] = ['hook-in-server', 'server-only-in-client', 'event-handler', 'function-prop', 'not-serializable', 'client-call-on-server', 'segment-config-in-client', 'root-layout', 'async-client', 'not-modelled', 'render-error'];
/** A rule the model found broken: where (the module), and what Next.js or React say, with the model's words around it. */
export interface NextModelError { rule: NextModelRule; file?: string; message: string }

/**
 * What the react-server build of React (`react` under the "react-server" condition, which Server Components get) does
 * not export, from the installed React: a Server Component module that uses one of them does not build
 * (tests/webcode-next.test.ts holds this list to the installed react.react-server.production.js).
 */
export const CLIENT_ONLY_REACT = ['Component', 'PureComponent', 'addTransitionType', 'createContext', 'startTransition', 'unstable_useCacheRefresh', 'useActionState', 'useContext', 'useDeferredValue', 'useEffect',
  'useEffectEvent', 'useImperativeHandle', 'useInsertionEffect', 'useLayoutEffect', 'useOptimistic', 'useReducer', 'useRef', 'useState', 'useSyncExternalStore', 'useTransition'] as const;
/** next/navigation's hooks, which only Client Components have (the model offers these three). */
export const CLIENT_ONLY_NAVIGATION = ['useRouter', 'usePathname', 'useParams'] as const;
/** The route segment configs (and metadata) a 'use client' routing file may not export. */
const SEGMENT_CONFIGS = ['dynamic', 'dynamicParams', 'revalidate', 'fetchCache', 'generateStaticParams', 'metadata'];

/** The names a compiled module reads from a package it requires (`react_1.useState`, `React.useEffect`, `react_1.default.useRef`). */
function usedFrom(js: string, pkg: string): string[] {
  const used: string[] = [];
  const quoted = pkg.replace(/[/]/g, '\\/');
  for (const m of js.matchAll(new RegExp(`\\b(?:const|var|let)\\s+(\\w+)\\s*=\\s*(?:__importStar\\(|__importDefault\\()?require\\((["'])${quoted}\\2\\)`, 'g'))) {
    for (const u of js.matchAll(new RegExp(`\\b${m[1]}\\.(?:default\\.)?(\\w+)\\b`, 'g'))) if (!used.includes(u[1])) used.push(u[1]);
  }
  return used;
}

/** One module as the model sees it. */
export interface NextModule {
  /** Its first statement is 'use client'. */
  client: boolean;
  /** Each value import: the module of the page it names, `package:<name>`, or null (not found). */
  imports: Record<string, string | null>;
  /** Its source's size in bytes (UTF-8): the model's measure of what it weighs. */
  bytes: number;
}
/** Everything the frame's model needs about a Next app page, and what can be told without running it. */
export interface NextPlan {
  routes: NextRoute[];
  root: NextLevel;
  modules: Record<string, NextModule>;
  /** Server Component modules: reached from the routing files without crossing a 'use client' module. */
  server: string[];
  /** The client graph: every 'use client' module the server graph reaches (or a 'use client' routing file), and all they import. */
  client: string[];
  /** What is sent to the browser: the client graph's modules, with their sizes. */
  shipped: { name: string; bytes: number }[];
  /** Build errors found from the modules alone. */
  errors: NextModelError[];
  /** The address the page is opened at. */
  url: string;
}

const utf8Length = (s: string) => new TextEncoder().encode(s).length;
const hookMessage = (name: string) => `You're importing a module that depends on \`${name}\` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the \`"use client"\` directive.`;
const headersMessage = 'You\'re importing a module that depends on "next/headers" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.';

/**
 * The model's plan of a Next app page, from its modules and what the compiler made of them (each module's JavaScript,
 * whose `require` calls are its value imports). Pure: Node tests call it as the lesson page does.
 */
export function nextPlan(modules: Record<string, string>, outputs: Record<string, TsModuleOutput>, url = '/'): NextPlan {
  const names = Object.keys(modules), routes = routesOf(names), info: Record<string, NextModule> = {};
  for (const name of names) {
    const js = outputs[name]?.js ?? '';
    info[name] = { client: usesClientDirective(modules[name]), imports: Object.fromEntries(requiresOf(js).map(spec => [spec, resolveImport(name, spec, names)])), bytes: utf8Length(modules[name]) };
  }
  const roots = names.filter(n => n.startsWith('app/') && (NEXT_ROUTING_FILES as readonly string[]).includes(baseOf(n)) && !dirOf(n).split('/').some(p => p.startsWith('_')));
  const server: string[] = [], entries: string[] = [], client: string[] = [];
  const visit = (name: string) => {
    if (info[name].client) { if (!entries.includes(name)) entries.push(name); return; }
    if (server.includes(name)) return;
    server.push(name);
    for (const to of Object.values(info[name].imports)) if (to && !to.startsWith('package:')) visit(to);
  };
  roots.forEach(visit);
  const reach = (name: string) => {
    if (client.includes(name)) return;
    client.push(name);
    for (const to of Object.values(info[name].imports)) if (to && !to.startsWith('package:')) reach(to);
  };
  entries.forEach(reach);
  const errors: NextModelError[] = [];
  for (const name of server) {
    const js = outputs[name]?.js ?? '';
    for (const used of usedFrom(js, 'react')) if ((CLIENT_ONLY_REACT as readonly string[]).includes(used)) errors.push({ rule: 'hook-in-server', file: name, message: hookMessage(used) });
    for (const used of usedFrom(js, 'next/navigation')) if ((CLIENT_ONLY_NAVIGATION as readonly string[]).includes(used)) errors.push({ rule: 'hook-in-server', file: name, message: hookMessage(used) });
  }
  for (const name of client) if (Object.keys(info[name].imports).includes('next/headers')) errors.push({ rule: 'server-only-in-client', file: name, message: headersMessage });
  for (const name of roots) {
    if (!info[name].client) continue;
    const seen = new Set<string>();
    for (const m of (outputs[name]?.js ?? '').matchAll(/\bexports\.(\w+)\s*=/g)) {
      if (!SEGMENT_CONFIGS.includes(m[1]) || seen.has(m[1])) continue;
      seen.add(m[1]);
      errors.push({ rule: 'segment-config-in-client', file: name, message: m[1] === 'metadata'
        ? 'You are attempting to export "metadata" from a component marked with "use client", which is disallowed.'
        : `"${m[1]}" is a route segment config and can only be used when the segment is a Server Component module. Remove the "use client" directive to use this API.` });
    }
  }
  const order = (list: string[]) => names.filter(n => list.includes(n));
  return { routes, root: rootLevel(names), modules: info, server: order(server), client: order(client), shipped: order(client).map(n => ({ name: n, bytes: info[n].bytes })), errors, url };
}

/**
 * Validation of a Next app page (webContentProblems): its modules live in app/, components/ or lib/ through folders the
 * model knows; app/layout.tsx (the root layout) and at least one page are there; no file convention the model does not
 * run; no entry tag, no script.js or script.ts beside it, no test files; at most NEXT_MODULE_LIMIT modules.
 */
export function nextPageProblems(files: WebFiles, where: string): string[] {
  const names = Object.keys(files.modules ?? {}), problems: string[] = [];
  if (names.length > NEXT_MODULE_LIMIT) problems.push(`${where} has more than ${NEXT_MODULE_LIMIT} modules (a Next app page)`);
  problems.push(...nextNameProblems(names, where));
  if (!names.some(n => /^app\/layout\.(?:ts|tsx|js|jsx)$/.test(n))) problems.push(`${where}: a Next app page needs its root layout, app/layout.tsx`);
  const routes = routesOf(names);
  if (!routes.length) problems.push(`${where}: a Next app page needs at least one page (app/page.tsx …)`);
  const patterns = routes.map(r => r.pattern);
  for (const p of patterns.filter((p, i) => patterns.indexOf(p) !== i)) problems.push(`${where}: two pages are both the route ${p}`);
  if (files.js !== undefined || files.ts !== undefined) problems.push(`${where} is a Next app page: it has no script.js or script.ts`);
  if (/<script\b[^>]*\btype\s*=\s*["']?module/i.test(files.html)) problems.push(`${where} is a Next app page: its HTML names no entry (the model renders the routes)`);
  if (files.html.trim()) problems.push(`${where} is a Next app page: its HTML is empty (the root layout makes the document)`);
  return problems;
}
/** W14: the names of a Next app page's modules (or of a part of one): folders and files the model knows. */
export function nextNameProblems(names: string[], where: string): string[] {
  const problems: string[] = [];
  for (const name of names) {
    if (!NEXT_MODULE_NAME.test(name)) { problems.push(`${where}: ${name} is not under app/, components/ or lib/ (every module of a Next app page is)`); continue; }
    const parts = name.split('/'), file = parts.pop()!;
    if (/\.test\.tsx?$/.test(name)) { problems.push(`${where}: ${name}: a Next app page has no test files`); continue; }
    if (!FILE.test(file)) problems.push(`${where}: ${name} is not a module file name (a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)`);
    for (const p of parts.slice(1)) if (!SEGMENT.test(p)) problems.push(`${where}: ${name} has a folder ${p} the model does not know (a name, [id], [...slug], (group) or _private)`);
    if (parts[0] === 'app' && NOT_MODELLED.includes(baseOf(name))) problems.push(`${where}: ${name} is a file convention the model does not run (it runs page, layout, loading and not-found)`);
  }
  return problems;
}

// ---- what the frame's model reports, and the checks it answers -------------------------------------------------------
/** A route in the build report: ○ static, ● SSG (generateStaticParams), ƒ dynamic, and why the model decided so. */
export interface NextRouteReport {
  pattern: string;
  kind: 'static' | 'ssg' | 'dynamic';
  reasons: string[];
  /** The paths prerendered at build time, with the status each got (SSG: one per param set; static: the route itself). */
  paths: { path: string; status: number }[];
  /** SSG: dynamicParams (false: a param not listed is a 404). */
  dynamicParams?: boolean;
  /** The requests the build made (they are not the page's: they ran before the visit). */
  fetched: string[];
  /** The build of this route failed: why. */
  error?: string;
  /** What its Server Components logged during the build (a build's output, not the page's console). */
  logs?: string[];
}
/** What the frame's model says about a Next app page: the build report, the errors, the responses so far and the address. */
export interface NextReport {
  url: string;
  routes: NextRouteReport[];
  errors: NextModelError[];
  /** Every response the model gave (the first load, each navigation, each reload): its URL and status. */
  visits: { url: string; status: number }[];
  shipped: { name: string; bytes: number }[];
  /** The model is still building (the report is not final). */
  building?: boolean;
}

const KIND_TEXT = { static: '○ Static', ssg: '● SSG', dynamic: 'ƒ Dynamic' } as const;
const quote = (s: string) => `「${s}」`;
/** The route a check names: a pattern in the table, or a URL matched against it. */
function routeFor(report: NextReport, plan: Pick<NextPlan, 'routes'>, path: string): NextRouteReport | undefined {
  const exact = report.routes.find(r => r.pattern === path);
  if (exact) return exact;
  const m = matchRoute(plan.routes, path);
  return m ? report.routes.find(r => r.pattern === m.route.pattern) : undefined;
}
/**
 * The status the model gives a URL: the last response to it, else what the build knows (a prerendered path), else what
 * the routing rules say (no route, or a param dynamicParams = false does not allow, is 404); else unknown (not visited).
 */
export function statusOf(report: NextReport, plan: Pick<NextPlan, 'routes'>, url: string): number | undefined {
  const path = splitUrl(url).pathname, search = splitUrl(url).search;
  const visited = [...report.visits].reverse().find(v => splitUrl(v.url).pathname === path && splitUrl(v.url).search === search);
  if (visited) return visited.status;
  const m = matchRoute(plan.routes, url);
  if (!m) return 404;
  const r = report.routes.find(x => x.pattern === m.route.pattern);
  const built = r?.paths.find(p => p.path === path);
  if (built && !search) return built.status;
  if (r?.kind === 'ssg' && r.dynamicParams === false && !r.paths.some(p => p.path === path)) return 404;
  return undefined;
}
/** A route check's raw result: the route's kind, its prerendered paths (`params`), or a URL's status. */
export function routeResult(step: Extract<WebCheck, { check: 'route' }>, report: NextReport | null | undefined, plan: Pick<NextPlan, 'routes'>): WebRawResult {
  if (!report || report.building) return { ok: false, detail: 'Next.js 模型沒有完成建置（頁面沒有在時間內載入，或不是 Next app 頁面）。' };
  const route = routeFor(report, plan, step.path);
  const problems: string[] = [];
  if (step.kind !== undefined) {
    if (!route) problems.push(`沒有任何路由符合 ${step.path}`);
    else if (route.kind !== step.kind) problems.push(`模型把 ${route.pattern} 判斷為 ${KIND_TEXT[route.kind]}（${route.reasons.join('；')}）`);
  }
  // The prerendered params are an SSG route's (generateStaticParams'): asking for them asks for ● SSG too.
  if (step.params !== undefined) {
    const got = route ? route.paths.map(p => p.path) : [];
    const same = got.length === step.params.length && step.params.every(p => got.includes(p));
    if (!route) problems.push(`沒有任何路由符合 ${step.path}`);
    else if (route.kind !== 'ssg') problems.push(`${route.pattern} 不是 ● SSG：${route.reasons.join('；')}`);
    else if (!same) problems.push(`建置時預先產生的是 ${got.join('、') || '（沒有）'}`);
  }
  if (step.status !== undefined) {
    const status = statusOf(report, plan, step.path);
    if (status === undefined) problems.push(`模型還沒有回應過 ${step.path}（它不是建置時產生的：先以 navigate 或連結前往那裡，再檢查）`);
    else if (status !== step.status) problems.push(`${step.path} 的回應狀態是 ${status}`);
  }
  return problems.length ? { ok: false, detail: `${problems.join('；')}。` } : { ok: true, actual: route ? `${KIND_TEXT[route.kind]} ${route.pattern}` : step.path };
}
/** A client check's raw result: whether the module is sent to the browser (it is in the client graph). */
export function clientResult(step: Extract<WebCheck, { check: 'client' }>, report: NextReport | null | undefined): WebRawResult {
  if (!report) return { ok: false, detail: 'Next.js 模型沒有回報（頁面沒有在時間內載入，或不是 Next app 頁面）。' };
  const shipped = report.shipped.some(s => s.name === step.module), list = report.shipped.map(s => s.name).join('、') || '（沒有）';
  if (shipped === step.shipped) return { ok: true, actual: list };
  return { ok: false, detail: step.shipped ? `${step.module} 沒有送到瀏覽器（它是 Server Component 的模組，或沒有被任何路由用到）；送到瀏覽器的模組：${list}。` : `${step.module} 會送到瀏覽器（它在 'use client' 的模組圖裡）；送到瀏覽器的模組：${list}。` };
}
/** A model-error check's raw result: the model reported (or, with `match: 'absent'`, did not report) such an error. */
export function modelErrorResult(step: Extract<WebCheck, { check: 'model-error' }>, report: NextReport | null | undefined): WebRawResult {
  if (!report) return { ok: false, detail: 'Next.js 模型沒有回報（頁面沒有在時間內載入，或不是 Next app 頁面）。' };
  const found = report.errors.filter(e => (step.rule === undefined || e.rule === step.rule) && (step.file === undefined || e.file === step.file));
  const what = `${step.rule ? `${step.rule} ` : ''}${step.file ? `（${step.file}）` : ''}`;
  if (step.match === 'absent') return found.length ? { ok: false, detail: `模型回報了錯誤：${found[0].file ? `${found[0].file}：` : ''}${found[0].message}` } : { ok: true, actual: '' };
  if (found.length) return { ok: true, actual: found[0].message };
  return { ok: false, detail: report.errors.length ? `模型沒有回報${what || '這種'}錯誤；它回報的是：${report.errors.map(e => quote(`${e.rule}${e.file ? ` ${e.file}` : ''}`)).join('、')}。` : '模型沒有回報任何錯誤。' };
}
/**
 * W14: what the module support needs for a Next app page (components/curriculum/webcode-next.tsx, which brings this
 * module and next-frame.ts), loaded the first time a page is one: the plan of the app, the frame's Next part for it, the
 * answers to the Next checks from the frame's report, and the lesson page's panel.
 */
export interface NextTools extends WebNextSupport {
  plan(modules: Record<string, string>, outputs: Record<string, TsModuleOutput>, url?: string): NextPlan;
  part(plan: NextPlan): string;
  result(step: WebCheck, report: NextReport | null | undefined, plan: NextPlan): WebRawResult;
}
/** The Next checks' raw results, from the snapshot of the report the frame took at that step. */
export function nextResult(step: WebCheck, report: NextReport | null | undefined, plan: Pick<NextPlan, 'routes'>): WebRawResult {
  if (step.check === 'route') return routeResult(step, report, plan);
  if (step.check === 'client') return clientResult(step, report);
  if (step.check === 'model-error') return modelErrorResult(step, report);
  return { ok: false, error: 'unknown-check' };
}
