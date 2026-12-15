// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';

/*
 * WIDE-CHOICES: the site's own rule for inputs is for what one types into. A radio or a checkbox keeps the browser's width
 * unless its component gives it one (28 lessons had them stretched over the whole line; e2e/choice-width.spec.ts).
 */
const css = readFileSync('src/app/globals.css', 'utf8');
/** What the rules of globals.css for inputs give one of this type. */
function styleOf(type: string): CSSStyleDeclaration {
  const style = document.createElement('style'), input = document.createElement('input');
  style.textContent = (css.match(/input[^{},]*(?:,[^{}]*)?\{[^}]*\}/g) ?? []).join('\n'); input.type = type;
  document.head.append(style); document.body.append(input);
  return getComputedStyle(input);
}
const widthOf = (type: string) => styleOf(type).width;
afterEach(() => { document.head.replaceChildren(); document.body.replaceChildren(); });

describe('the width of an input', () => {
  it.each(['radio', 'checkbox', 'range'])('globals.css does not stretch a %s', type => expect(widthOf(type)).toBe(type === 'range' ? 'auto' : '18px'));
  it.each(['radio', 'checkbox'])('a %s beside long words is not pressed narrower', type => expect(styleOf(type).flex).toBe('0 0 auto'));
  it.each(['text', 'number', 'search'])('a %s field fills its place', type => expect(widthOf(type)).toBe('100%'));
});
