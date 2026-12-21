/**
 * Where a page of the site, and everything it makes, may connect to: this site. (KNOWN_ISSUES P1-44, issue 340.)
 *
 * It is there for the web lessons. Their frames run what the learner types, and a `<link rel="preconnect">` or
 * `<link rel="prerender">` in it leads out past the page's policy and the sandbox: in Chrome 159 the second one sends a whole request.
 * A frame's document has no headers of its own and takes over this rule of the page around it. On every page, not on the lessons only:
 * a visitor who comes from the home page keeps that document, and its rule, while going from lesson to lesson.
 *
 * Chromium knows the header (on by default; read in services/network/public/cpp/connection_allowlist_parser.cc, 2026-12-21). WebKit 27.2
 * and Firefox 157 do not: there `preconnect` still leads out. It is a draft (github.com/w3c/connection-allowlists), so
 * e2e/link-hints.spec.ts looks at what arrives, not at the header.
 *
 * A link to another site would stop working in Chromium too, a click as well. The site has none; inspectSite() refuses a
 * page with one. `redirects=allow`: this site's own redirects (redirects.ts) lead nowhere else.
 */
export const CONNECTIONS = { name: 'Connection-Allowlist', value: '(response-origin); redirects=allow' } as const;
