/** A number as the learner may type it: full-width digits, a percent sign, spaces around. */
export function parseNumber(text: string): number | undefined {
  const t = text.normalize('NFKC').replace(/\s+/g, '').replace(/，/g, ',');
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%?)$/i.exec(t);
  if (!m) return undefined;
  return Number(m[1]) / (m[2] ? 100 : 1);
}
