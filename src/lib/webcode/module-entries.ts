/*
 * W12 (FE-2): how a page's HTML names its entry module, as a Vite project's index.html does:
 * `<script type="module" src="main.tsx"></script>` (the src may start with ./ or /). Shared by the content checks
 * (lesson.ts, on the server) and the module part of the frame (modules-frame.ts, loaded only for a page with modules).
 */
export const MODULE_TAG = /<script\b([^>]*)>\s*<\/script\s*>/gi;
/** The module scripts an HTML file loads, with the name each gives. */
export function moduleEntries(html: string): { tag: string; name: string }[] {
  const out: { tag: string; name: string }[] = [];
  for (const m of html.matchAll(MODULE_TAG)) {
    if (!/\btype\s*=\s*(["']?)module\1/i.test(m[1])) continue;
    const src = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(m[1]);
    if (src) out.push({ tag: m[0], name: (src[1] ?? src[2] ?? src[3]).replace(/^\.?\//, '') });
  }
  return out;
}
