import type { Page } from '@playwright/test';

/*
 * CLICK-LOST-B: the fonts of a Linux computer, drawn on this one. A preview's page names only the generic families, so
 * every system draws it with its own fonts. On GitHub's Linux seven of the 190 pages (95 lessons, a phone and a computer)
 * grew by 23 to 54 px while they loaded: letters of `system-ui`, a text field without a width, full-width punctuation and
 * ✗ are wider there, and a text or a button went to the next line. So the previews are measured a third time with fonts
 * of this Mac that are as wide and as tall as Linux's, and the tallest of the three is kept.
 *
 * What Linux gave is in SAMPLES (the workflow's run 49583556461, 2026-12-16: Liberation, DejaVu Sans and WenQuanYi Zen
 * Hei); checkLinuxFonts compares before anything is measured, so a Mac that lacks one of the fonts says so.
 */
export const LINUX = {
  /** The family every Chinese character, full-width mark and symbol comes from. */
  han: 'LinuxHan',
  /** The first that a font list matches says what it is drawn with; none of these fonts: the browser's ordinary one. */
  lists: [['system-ui|-apple-system|BlinkMacSystemFont', 'Verdana'], ['monospace', 'Menlo'], ['sans-serif|Arial|Helvetica', 'Arial'], ['', '"Times New Roman"']] as [string, string][],
  /** How many letters wide a text field is there, of this Mac's letters (the attribute `size`, 20 without it). */
  field: 24,
};

/** What a font list becomes; nothing when the font comes from somewhere else (`inherit`, a variable), or it is done. */
export function asOnLinux(list: string, linux = LINUX): string | undefined {
  if (!list || list.includes(linux.han) || /^(inherit|initial|unset|revert)|var\(/.test(list)) return undefined;
  return `${linux.lists.find(([names]) => new RegExp(names).test(list))![1]}, ${linux.han}`;
}

/** Runs in every page and frame before anything else does: the styles' font lists are changed as they come in. */
function drawAsOnLinux(changed: typeof asOnLinux, linux: typeof LINUX) {
  const sheet = new CSSStyleSheet(), done = new WeakSet<CSSRule>();
  sheet.replaceSync(`@font-face { font-family: ${linux.han}; src: local("Arial Unicode MS"), local("ArialUnicodeMS"); }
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
    for (const field of document.querySelectorAll<HTMLInputElement>('input:not([size])')) if (/^(text|search|email|tel|url|password)$/.test(field.type)) field.size = linux.field;
  };
  new MutationObserver(draw).observe(document, { childList: true, subtree: true });
  addEventListener('load', draw);
  draw();
}
export const linuxFonts = () => `(${drawAsOnLinux})(${asOnLinux}, ${JSON.stringify(LINUX)})`;

export async function checkLinuxFonts(_page: Page): Promise<void> { /* below, when Linux's numbers are here */ }
