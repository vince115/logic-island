import type { Json } from './schema-check';

/**
 * A value as JSON, easy to read: what fits on one line stays on one line, everything else has one entry per line. JSON.stringify gives every
 * word of an `enum` a line of its own, so that a schema of five fields is longer than a phone's screen. JSON.parse gives the value back.
 * `width` counts a Chinese character as two; on a phone the lines wrap.
 */
const wide = (s: string) => [...s].reduce((n, c) => n + (c.codePointAt(0)! > 0x2e7f ? 2 : 1), 0);
export function jsonText(value: Json, width = 96, indent = '', name = ''): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const list = Array.isArray(value), all: [string, Json][] = list ? value.map(v => ['', v]) : Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [`${JSON.stringify(k)}: `, v]);
  const [open, close] = list ? '[]' : '{}';
  if (!all.length) return open + close;
  const one = `${open}${all.map(([k, v]) => k + jsonText(v, Infinity)).join(', ')}${close}`;
  if (wide(indent + name + one) <= width) return one;
  const inner = `${indent}  `;
  return `${open}\n${all.map(([k, v]) => inner + k + jsonText(v, width, inner, k)).join(',\n')}\n${indent}${close}`;
}
