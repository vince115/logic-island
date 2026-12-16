import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { engineNoise } from '../e2e/engine-noise';

/*
 * The console guard of the E2E tests lets by what WebKit says when leaving a page cuts off a request of the page's own.
 * The addresses are those of the static site (Cloudflare, and wrangler here): Next asks for a link's page itself with a
 * HEAD request, and scripts are in static/chunks. Every message below was copied from a run on main 14c2cc94.
 */
const HOST = '127.0.0.1:3437';
const noise = (kind: 'console' | 'pageerror', text: string, at: { from?: string; navigating?: boolean; engine?: string } = {}) =>
  engineNoise(at.engine ?? 'webkit', HOST, kind, text, { from: at.from ?? (kind === 'console' ? '' : undefined), navigating: at.navigating ?? true }) !== undefined;
/** As the guard sees an uncaught error: Playwright's WebKit splits its text at the address's colon. */
const fetchCut = (path: string, host = HOST) => `Fetch API cannot load http: /${host}${path} due to access control checks.`;
const loadCut = (path: string, host = HOST) => `Cannot load http://${host}${path} due to access control checks.`;

describe("WebKit's report of a request that leaving the page cut off, on the static site", () => {
  it.each(['/curriculum/variables-and-types', '/curriculum/json-and-http-apis', '/regions/cs', '/learn/bubble-sort', '/?island=labs', '/curriculum/variables-and-types?_rsc=1f2a3', '/', '/curriculum', '/learn'])('is let by for a link being fetched ahead: %s', path => {
    expect(noise('pageerror', fetchCut(path))).toBe(true);
  });
  it('is let by for a script of the page', () => {
    expect(noise('console', loadCut('/_next/static/chunks/turbopack-03lx636onyjqj.js'))).toBe(true);
    expect(noise('console', loadCut('/_next/static/immutable/chunks/0vsv869gissk4.js'))).toBe(true);
    expect(noise('pageerror', `Cannot load http: /${HOST}/_next/static/chunks/turbopack-worker-1xi4pic3rx1qq.js due to access control checks.`)).toBe(true);
  });

  it('fails when the page is not being left: then the request really failed', () => {
    for (const path of ['/curriculum/variables-and-types', '/', '/curriculum', '/learn']) expect(noise('pageerror', fetchCut(path), { navigating: false }), path).toBe(false);
    expect(noise('console', loadCut('/_next/static/chunks/turbopack-03lx636onyjqj.js'), { navigating: false })).toBe(false);
  });
  it.each(['example.com', `${HOST}.example.com`, '127.0.0.1:3438', '127x0x0x1:3437'])('fails for another site: %s', host => {
    expect(noise('pageerror', fetchCut('/curriculum/variables-and-types', host))).toBe(false);
    expect(noise('console', loadCut('/_next/static/chunks/turbopack-03lx636onyjqj.js', host))).toBe(false);
  });
  it.each(['/api/presence', '/version.json', '/curriculum/tour.zh.vtt', '/curriculum/a/b', '/regions/cs/extra', '/somewhere-else', '/?code=1', '/curriculum/x?next=https://example.com/', '//', '/curriculum/', '/learn/', '/regions', '/learn?x=1', '/curriculum?island=labs', '/curriculum#island-labs', '/trials', '/learning'])('fails for an address that is no link fetched ahead: %s', path => {
    expect(noise('pageerror', fetchCut(path))).toBe(false);
  });
  it.each(['/', '/curriculum', '/learn'])('fails when the server answers %s with an error, also while the page is left', path => {
    for (const from of [`http://${HOST}${path}`, '', undefined]) expect(noise('console', 'Failed to load resource: the server responded with a status of 500 (Internal Server Error)', { from })).toBe(false);
  });
  it('fails for a page that is missing, and for the errors of the site\'s own code', () => {
    expect(noise('console', 'Failed to load resource: the server responded with a status of 404 (Not Found)', { from: `http://${HOST}/curriculum/no-such-lesson` })).toBe(false);
    expect(noise('console', 'Failed to load resource: the server responded with a status of 404 (Not Found)')).toBe(false);
    expect(noise('pageerror', "TypeError: undefined is not an object (evaluating 'lesson.title')")).toBe(false);
    expect(noise('pageerror', 'Error: Minified React error #418')).toBe(false);
    expect(noise('pageerror', 'TypeError: Load failed')).toBe(false);
  });
  it('fails when anything stands before or after the message', () => {
    expect(noise('pageerror', `TypeError: ${fetchCut('/curriculum/variables-and-types')}`)).toBe(false);
    expect(noise('pageerror', `${fetchCut('/curriculum/variables-and-types')} TypeError: x is not a function`)).toBe(false);
  });
  it('fails for a script that says where it was logged from, and for each kind of message under the other', () => {
    expect(noise('console', loadCut('/_next/static/chunks/turbopack-03lx636onyjqj.js'), { from: `http://${HOST}/curriculum` })).toBe(false);
    expect(noise('console', fetchCut('/curriculum/variables-and-types'))).toBe(false);
  });
});

it.each(['chromium', 'firefox', 'unknown'])('%s has no such rules: the same messages fail there', engine => {
  expect(noise('pageerror', fetchCut('/curriculum/variables-and-types'), { engine })).toBe(false);
  expect(noise('console', loadCut('/_next/static/chunks/turbopack-03lx636onyjqj.js'), { engine })).toBe(false);
});

describe("Firefox's report of WEB03's example video, whose caption file the preview's sandbox keeps out", () => {
  // Copied from the lesson sweep of 2026-12-16 (Playwright 1.64.1): in Firefox a sandboxed frame is a "null principal".
  const FRAME = 'moz-nullprincipal:{bad73379-10ab-4dac-8a4c-ee05ceec4776}?http://127.0.0.1:3437';
  const kept = (path: string, { who = FRAME, host = HOST } = {}) => `[JavaScript Error: "Security Error: Content at ${who} may not load data from http://${host}${path}."]`;
  const firefox = (text: string, at: { from?: string; engine?: string } = {}) => noise('console', text, { engine: 'firefox', navigating: false, ...at });

  it('is let by, on a settled page too', () => expect(firefox(kept('/curriculum/tour.zh.vtt'))).toBe(true));
  it('fails when the page itself may not load something', () => {
    expect(firefox(kept('/curriculum/tour.zh.vtt', { who: `http://${HOST}/curriculum/text-links-images-media` }))).toBe(false);
  });
  it.each(['/curriculum/data.json', '/_next/static/chunks/a1b2.js', '/version.json', '/curriculum/tour.en.vtt', '/curriculum/tour-zh.vtt', '/curriculum/a/tour.zh.vtt', '/regions/tour.zh.vtt', '/curriculum/tour.zh.vtt?next=1'])('fails for any other file: %s', path => {
    expect(firefox(kept(path))).toBe(false);
  });
  it('knows one lesson by that file: no other has it', () => {
    const dir = path.join(__dirname, '../src/content/curriculum/content');
    expect(readdirSync(dir).filter(f => f.endsWith('.ts') && readFileSync(path.join(dir, f), 'utf8').includes('tour.zh.vtt'))).toEqual(['WEB03.ts']);
  });
  it('fails for another message of the same frame', () => {
    expect(firefox(kept('/curriculum/tour.zh.vtt').replace('may not load data from', 'may not load or link to'))).toBe(false);
    expect(noise('pageerror', kept('/curriculum/tour.zh.vtt'), { engine: 'firefox' })).toBe(false);
  });
  it('fails for another site, in another engine, and with anything before or after it', () => {
    expect(firefox(kept('/curriculum/tour.zh.vtt', { host: 'example.com' }))).toBe(false);
    expect(firefox(kept('/curriculum/tour.zh.vtt'), { engine: 'webkit' })).toBe(false);
    expect(firefox(kept('/curriculum/tour.zh.vtt'), { engine: 'chromium' })).toBe(false);
    expect(firefox(`${kept('/curriculum/tour.zh.vtt')} TypeError: x is not a function`)).toBe(false);
    expect(firefox(`TypeError: ${kept('/curriculum/tour.zh.vtt')}`)).toBe(false);
  });
});

describe("Firefox's report of a worker that leaving the page cut off, from Playwright's own script in it", () => {
  const cut = (file = 'chrome://juggler/content/content/WorkerMain.js', what = 'NS_BINDING_ABORTED: ') => `[JavaScript Error: "${what}" {file: "${file}" line: 6}]`;
  const firefox = (text: string, at: { navigating?: boolean; engine?: string } = {}) => noise('console', text, { engine: 'firefox', navigating: true, ...at });

  it('is let by while the page is being left', () => {
    expect(firefox(cut())).toBe(true);
    expect(firefox(cut().replace('line: 6', 'line: 7'))).toBe(true);
  });
  it('fails on a page that is not being left', () => expect(firefox(cut(), { navigating: false })).toBe(false));
  it.each([`http://${HOST}/_next/static/chunks/turbopack-worker-1xi4pic3rx1qq.js`, `http://${HOST}/content/content/WorkerMain.js`, 'chrome://juggler/content/content/FrameTree.js', 'chrome://browser/content/WorkerMain.js', 'about:srcdoc'])('fails from another script: %s', file => {
    expect(firefox(cut(file))).toBe(false);
  });
  it('fails without the script it came from, for another error of that script, and with anything before or after it', () => {
    expect(firefox('[JavaScript Error: "NS_BINDING_ABORTED: "]')).toBe(false);
    expect(firefox(cut(undefined, 'TypeError: x is undefined'))).toBe(false);
    expect(firefox(cut(undefined, 'NS_ERROR_FAILURE: '))).toBe(false);
    expect(firefox(`${cut()} TypeError: x is undefined`)).toBe(false);
    expect(firefox(`TypeError: ${cut()}`)).toBe(false);
  });
  it('fails in another engine, and as an uncaught error', () => {
    expect(firefox(cut(), { engine: 'webkit' })).toBe(false);
    expect(firefox(cut(), { engine: 'chromium' })).toBe(false);
    expect(noise('pageerror', cut(), { engine: 'firefox' })).toBe(false);
  });
});
