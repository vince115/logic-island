/**
 * Markup the site does not set (2026-12-12): lesson text goes through <Rich> (src/components/curriculum/rich.tsx), which knows
 * `inline code` between backticks and nothing else, so `**bold**` reaches the reader with its asterisks. Found here for
 * every text of a lesson; what is code, a file, a command or output is left alone, and so are powers (`x**2 + y**2`),
 * keyword arguments (`f(**a, **b)`), globs and names such as __init__ in a sentence. Nothing is computed at module load.
 */
const isCode = (key: string) => ['code', 'output', 'stdin', 'input', 'solution', 'starter', 'sql', 'files', 'commands', 'html', 'css', 'js'].includes(key);

function marksIn(text: string): string[] {
  const line = text.replace(/`[^`]*`/g, '`…`'); // inline code stays a mark of its own, so bold around it is still seen
  return [
    // Bold: not after a name, a number, code or a bracket (a power), unless Chinese follows; never closed after "(" or ",".
    ...line.match(/(?:(?<![\w)\]`])\*\*(?=[^\s*/])|\*\*(?=[　-鿿＀-￯]))(?:[^*\n]*[^\s*(,/])\*\*/g) ?? [],
    ...line.match(/__(?=[\w一-鿿])[^\s_]*[一-鿿][^_\n]*__/g) ?? [],
    ...line.match(/\[[^\]\n]+\]\(https?:[^)\s]+\)/g) ?? [],
  ];
}

/** The unsupported markup in a lesson's texts, in order; empty when there is none. */
export function unsetMarkup(value: unknown): string[] {
  if (typeof value === 'string') return marksIn(value);
  if (Array.isArray(value)) return value.flatMap(unsetMarkup);
  return value && typeof value === 'object' ? Object.entries(value).flatMap(([key, v]) => isCode(key) ? [] : unsetMarkup(v)) : [];
}
