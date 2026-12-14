/**
 * The sentences of a lesson page that still show a backtick. Lesson text marks inline code with backticks and <Rich>
 * draws it as code; a component that prints the text as written shows the marks. Code itself may hold a backtick.
 */
export function literalBackticks(page: Element): string[] {
  const found: string[] = [], walk = page.ownerDocument.createTreeWalker(page, 4 /* text */);
  while (walk.nextNode()) if (walk.currentNode.nodeValue!.includes('`') && !walk.currentNode.parentElement!.closest('pre, code, textarea, script, style')) found.push(walk.currentNode.nodeValue!);
  return [...found, ...[...page.querySelectorAll('[aria-label*="`"]')].map(e => `aria-label ${e.getAttribute('aria-label')}`)];
}
