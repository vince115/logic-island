/*
 * MD3: the multiplicities of a class diagram's associations (§5.2): `1`, `0..1`, `*` (the same as `0..*`), `1..*`, `n`,
 * `n..m` and `n..*`. Read and compared as ranges, so `*` equals `0..*` and full-width digits or spaces do not matter.
 */

/** A multiplicity as a range; `upper` is Infinity for `*`. A lower bound above the upper one is a range too (class.multiplicity reports it). */
export interface MultiplicityRange { lower: number; upper: number }

export function parseMultiplicity(text: string): MultiplicityRange | undefined {
  const m = /^(?:(\d{1,4})\.\.)?(\d{1,4}|\*)$/.exec(text.normalize('NFKC').replace(/\s+/g, ''));
  if (!m) return undefined;
  const upper = m[2] === '*' ? Infinity : Number(m[2]);
  return { lower: m[1] !== undefined ? Number(m[1]) : m[2] === '*' ? 0 : upper, upper };
}

/** Whether two multiplicities say the same (`*` and `0..*`); one the subset does not have equals only the same text. */
export function sameMultiplicity(a: string | undefined, b: string | undefined): boolean {
  const x = parseMultiplicity(a ?? ''), y = parseMultiplicity(b ?? '');
  return x && y ? x.lower === y.lower && x.upper === y.upper : (a ?? '').trim() === (b ?? '').trim();
}

/** A multiplicity in words: 「0 到多個」, 「1 個」, 「10 到 50 個」. */
export function multiplicityWords(text: string): string {
  const r = parseMultiplicity(text);
  if (!r) return `「${text}」個`;
  if (r.lower === r.upper) return `${r.lower} 個`;
  if (r.upper === Infinity) return r.lower > 1 ? `至少 ${r.lower} 個` : `${r.lower} 到多個`;
  return r.lower === 0 && r.upper === 1 ? '0 或 1 個' : `${r.lower} 到 ${r.upper} 個`;
}

/** The multiplicities the editor offers when an exercise lists none. */
export const DEFAULT_MULTIPLICITIES: readonly string[] = ['1', '0..1', '0..*', '1..*'];
