import type { Page } from '@playwright/test';

/*
 * CLICK-LOST-B: the fonts of a Linux computer, drawn on this one. A preview's page names only the generic families, so
 * every system draws it with its own fonts. On GitHub's Linux seven of the 190 pages (95 lessons, a phone and a computer)
 * grew by 23 to 54 px while they loaded: letters of `system-ui`, a text field without a width, full-width punctuation and
 * ✗ are wider there, and a text or a button went to the next line. So the previews are measured a third time with fonts
 * of this Mac that are as wide and as tall as Linux's, and the tallest of the three is kept.
 *
 * What Linux gave is in SAMPLES (the workflow's run 49577855083, 2026-12-16: Liberation, DejaVu Sans and WenQuanYi Zen
 * Hei); checkLinuxFonts compares before anything is measured, so a computer that lacks one of the fonts says so.
 */
export const LINUX = {
  /** The family every Chinese character, full-width mark and symbol comes from. */
  han: 'LinuxHan',
  /** The first that a font list matches says what it is drawn with; none of these fonts: the browser's ordinary one. */
  lists: [['system-ui|-apple-system|BlinkMacSystemFont', 'Verdana'], ['monospace', 'Menlo'], ['sans-serif|Arial|Helvetica', 'Arial'], ['', '"Times New Roman"']] as [string, string][],
  /** A text field is as wide as its `size` (20 without one) in letters: 177 px there and 145 here (13.3 px Arial). So many of this Mac's letters make one of Linux's. */
  letter: 1.25,
};

/** What a font list becomes; nothing when the font comes from somewhere else (`inherit`, a variable), or it is done. */
export function asOnLinux(list: string, linux = LINUX): string | undefined {
  if (!list || list.includes(linux.han) || /^(inherit|initial|unset|revert)|var\(/.test(list)) return undefined;
  return `${linux.lists.find(([names]) => new RegExp(names).test(list))![1]}, ${linux.han}`;
}

/** Runs in every page and frame before anything else does: the styles' font lists are changed as they come in. */
function drawAsOnLinux(changed: typeof asOnLinux, linux: typeof LINUX) {
  const sheet = new CSSStyleSheet(), done = new WeakSet<CSSRule>(), fields = new WeakSet<HTMLInputElement>();
  sheet.replaceSync(`@font-face { font-family: ${linux.han}; src: local("Arial Unicode MS"), local("ArialUnicodeMS"); }
@font-face { font-family: ${linux.han}; src: local("Zapf Dingbats"), local("ZapfDingbatsITC"); unicode-range: U+2717; size-adjust: 142%; ascent-override: 75%; descent-override: 19%; }
:where(:root) { font-family: "Times New Roman", ${linux.han}; } :where(input, select, textarea, button) { font-family: Arial, ${linux.han}; }`);
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      const { style, cssRules } = rule as CSSStyleRule;
      if (style && !done.has(rule)) {
        done.add(rule);
        // A font list may come from a variable.
        for (const name of ['font-family', ...[...style].filter(n => n.startsWith('--') && /serif|system-ui|monospace/.test(style.getPropertyValue(n)))]) {
          const font = changed(style.getPropertyValue(name), linux);
          if (font) style.setProperty(name, font, style.getPropertyPriority(name));
        }
      }
      if (cssRules) visit(cssRules);
    }
  };
  const draw = () => {
    if (!document.adoptedStyleSheets.includes(sheet)) document.adoptedStyleSheets = [sheet, ...document.adoptedStyleSheets];
    for (const s of document.styleSheets) visit(s.cssRules);
    for (const field of document.querySelectorAll<HTMLInputElement>('input')) if (!fields.has(field) && /^(text|search|email|tel|url|password)$/.test(field.type)) { fields.add(field); field.size = Math.round(field.size * linux.letter); }
  };
  new MutationObserver(draw).observe(document, { childList: true, subtree: true });
  addEventListener('load', draw);
  draw();
}
export const linuxFonts = () => `(${drawAsOnLinux})(${asOnLinux}, ${JSON.stringify(LINUX)})`;

const LATIN = 'The quick brown fox 0123456789', HAN = '永和書店借閱須知海風燈塔', MARKS = '「永」，（和）。「書」：「店」、';
/** What e2e/preview-heights.spec.ts (the record of the machine's fonts) gave on GitHub's Linux: how wide a text is at 16 px. */
export const SAMPLES: readonly [list: string, text: string, width: number][] = [
  ['serif', LATIN, 218.6], ['sans-serif', LATIN, 236.6], ['system-ui', LATIN, 268.5], ['monospace', LATIN, 289], ['sans-serif', '✗', 13],
  ...['serif', 'sans-serif', 'system-ui', 'monospace'].flatMap(list => [[list, HAN, 192], [list, MARKS, 256]] as [string, string, number][]),
];
/** Further from Linux than this share, and it is another font. */
const NEAR = 0.02;
/** On a page that linuxFonts() runs in: throws unless the texts are as wide as on Linux. */
export async function checkLinuxFonts(page: Page): Promise<void> {
  const widths = await page.evaluate(async samples => {
    const all = samples.map(([font, text]) => { const e = document.createElement('span'); e.style.cssText = `position:absolute;white-space:nowrap;font-size:16px;font-family:${font}`; e.textContent = text; document.body.append(e); return e; });
    await document.fonts.ready;
    return all.map(e => { const { width } = e.getBoundingClientRect(); e.remove(); return width; });
  }, SAMPLES.map(([list, text]) => [asOnLinux(list)!, text]));
  const off = SAMPLES.flatMap(([list, text, width], i) => Math.abs(widths[i] - width) > width * NEAR ? [`${list}「${text.slice(0, 6)}」：Linux ${width} px，這裡 ${Math.round(widths[i] * 10) / 10} px`] : []);
  if (off.length) throw new Error(`這台電腦的字型代替不了 Linux 的（需要 macOS 內建的 Arial、Times New Roman、Verdana、Menlo、Zapf Dingbats 與 Arial Unicode MS），沒有量測：\n${off.join('\n')}`);
}
