/*
 * PREVIEW-START (KNOWN_ISSUES P1-58): what the site does with the frame of a learner's page, in order. The frame goes into
 * the lesson's page empty, and is given its page once it has a size. So from its first moment it has to be as closed as
 * later: its sandbox is set before it is in the page, and the blank page it begins with is not the site's own. Used by
 * webcode-isolation.ts (a check's frame, every browser), webcode-lesson-dom.test.tsx and e2e/preview-isolation.spec.ts.
 */
export interface FrameRecord {
  title: string;
  /** As the frame came into the page. */
  sandbox: string | null;
  /** It came with a page already. */
  filled: boolean;
  /** What the lesson's page could reach in it at that moment, before it was given a page: nothing. */
  reached: string[];
  /** The sandbox when it was given its page, and after that every change of the sandbox. */
  given: (string | null)[];
}

/** Self-contained: it runs in the lesson's page, from its source text, before anything of the site's. Read with `framesOf`. */
export function recordFrames(): void {
  if (window.top !== window) return;
  const all: FrameRecord[] = [], known = new WeakMap<Element, FrameRecord>();
  (window as unknown as { __frames: FrameRecord[] }).__frames = all;
  const came = (node: unknown) => {
    if (!(node instanceof Element) || !node.isConnected) return;
    for (const frame of node instanceof HTMLIFrameElement ? [node] : node.querySelectorAll('iframe')) {
      if (known.has(frame)) continue;
      const reached: string[] = [], tries: Record<string, () => unknown> = {
        contentDocument: () => frame.contentDocument, document: () => frame.contentWindow!.document, 'a script': () => (frame.contentWindow as unknown as typeof globalThis).eval('1'),
      };
      for (const name of Object.keys(tries)) try { if (tries[name]()) reached.push(name); } catch { /* refused */ }
      const record: FrameRecord = { title: frame.title, sandbox: frame.getAttribute('sandbox'), filled: frame.hasAttribute('srcdoc') || frame.hasAttribute('src'), reached, given: [] };
      known.set(frame, record);
      all.push(record);
    }
  };
  const said = (frame: Element, name: string) => { if (/^(?:srcdoc|src|sandbox)$/i.test(name)) known.get(frame)?.given.push(frame.getAttribute('sandbox')); };
  // Every way a frame can come into a page, or be given one.
  const wrap = (of: object, name: string, after: (self: unknown, args: unknown[]) => void) => {
    const own = (of as Record<string, (...args: unknown[]) => unknown>)[name];
    (of as Record<string, unknown>)[name] = function (this: unknown, ...args: unknown[]) { const result = own.apply(this, args); after(this, args); return result; };
  };
  for (const name of ['appendChild', 'insertBefore', 'replaceChild']) wrap(Node.prototype, name, (_, args) => came(args[0]));
  for (const name of ['append', 'prepend', 'before', 'after', 'replaceWith', 'replaceChildren']) wrap(Element.prototype, name, (_, args) => args.forEach(came));
  for (const name of ['setAttribute', 'removeAttribute']) wrap(Element.prototype, name, (self, args) => said(self as Element, String(args[0])));
  for (const name of ['srcdoc', 'src']) {
    const own = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, name)!;
    Object.defineProperty(HTMLIFrameElement.prototype, name, { ...own, set(this: HTMLIFrameElement, value: string) { own.set!.call(this, value); said(this, name); } });
  }
}
export const framesOf = () => (window as unknown as { __frames: FrameRecord[] }).__frames;
/** The one right record: closed, empty and out of reach when it comes, and given one page while it is as closed as before. */
export const rightFrame = (title: string, sandbox: string): FrameRecord => ({ title, sandbox, filled: false, reached: [], given: [sandbox] });
