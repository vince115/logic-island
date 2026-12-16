/*
 * What an engine reports about itself rather than about the site. No Playwright here, so tests/engine-noise.test.ts can
 * check which messages are let by and which still fail; browser-input.ts applies these rules to a page.
 */
export type Noise = { why: string; kind: 'console' | 'pageerror'; text: (host: string) => RegExp; from?: string; navigating?: true };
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
      // The static site (since 2026-12-14): Next first asks for the link's page itself, with HEAD, so there is no _rsc.
      // Only the addresses of the links that are fetched ahead: a lesson, a region, a lab, an island on the home map, and
      // the three pages the header links to (2026-12-16). Measured there: leaving cuts off the link's data, Next asks for
      // the link again within 2 ms, and WebKit refuses that second request, which is never sent.
      why: "a navigation cuts off a link fetched ahead on a static export; its page is asked for again with HEAD and refused; same report as the RSC prefetch",
      kind: 'pageerror',
      text: host => new RegExp(`^Fetch API cannot load https?:\\s?/{1,2}${escape(host)}/(?:(?:curriculum|regions|learn)/[a-z0-9-]+|curriculum|learn|\\?island=[a-z-]+)? due to access control checks\\.$`),
      navigating: true,
    },
    {
      why: "a navigation cuts off the old page's script chunk while it loads; WebKit reports the cancelled load as an access-control failure",
      kind: 'console',
      text: host => new RegExp(`^Cannot load https?://${escape(host)}/_next/static/(?:immutable/)?chunks/[\\w.-]+\\.js due to access control checks\\.$`),
      from: '',
      navigating: true,
    },
    {
      why: "a navigation cuts off the old page's worker script while it loads (uncaught, from new Worker); same report as a chunk",
      kind: 'pageerror',
      text: host => new RegExp(`^Cannot load https?:\\s?/{1,2}${escape(host)}/_next/static/(?:immutable/)?chunks/turbopack-worker-[\\w.-]+\\.js due to access control checks\\.$`),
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
  // Measured on 2026-12-16, the lesson sweep of curriculum.spec.ts.
  firefox: [
    {
      // That sweep waits for a page's requests (requestsDone); a lesson's type checker can still start 1-21 ms into the next.
      why: "a navigation cuts off a worker that is just starting; Playwright's own script in it reports that, not the site",
      kind: 'console',
      text: () => /^\[JavaScript Error: "NS_BINDING_ABORTED: " \{file: "chrome:\/\/juggler\/content\/content\/WorkerMain\.js" line: \d+\}\]$/,
      navigating: true,
    },
    {
      why: "WEB03's example video names a caption file that does not exist, and the sandbox of its preview keeps every file out (Chromium: about:srcdoc)",
      kind: 'console',
      text: host => new RegExp(`^\\[JavaScript Error: "Security Error: Content at moz-nullprincipal:\\{[0-9a-f-]+\\}\\?http://${escape(host)} may not load data from http://${escape(host)}/curriculum/tour\\.zh\\.vtt\\."\\]$`),
    },
  ],
};

/** The rule that knows this message in this engine, or undefined: then it is the site's error. `from` as in Noise. */
export function engineNoise(engine: string, host: string, kind: Noise['kind'], text: string, at: { from?: string; navigating: boolean }) {
  return ENGINE_NOISE[engine]?.find(r => r.kind === kind && r.text(host).test(text) && (r.from === undefined || r.from === at.from) && (!r.navigating || at.navigating));
}
