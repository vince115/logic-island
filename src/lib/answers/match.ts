/*
 * SA-0a (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.3): how a typed answer is compared with a value an engine
 * computed, shared by the devops-explorer (src/lib/devops/check.ts, where it was written in CICD-0) and case-analysis
 * (src/lib/case). Moved without change: a number is read with full-width digits, thousands commas and a unit after it
 * and must equal the value exactly at the value's decimals; a word matches its value or an alias without regard to case
 * and spaces; a list is typed as words separated by commas, spaces or arrows. Each capability passes its own units.
 * `unordered` is case-analysis's (src/lib/case/check.ts matchesCaseValue compares such a list in any order before it
 * calls this), so the devops-explorer's pages carry exactly CICD-0's matching.
 */

export type AnswerValue =
  /**
   * `roundings` is case-analysis's (CA4: a contrast ratio or a relative luminance rounded down, as the colour lab shows
   * a ratio, or half up, as by hand); src/lib/case/check.ts matchesCaseValue accepts either before it calls this, so the
   * devops-explorer's pages carry exactly CICD-0's matching. `value` is then the rounded-down one; `ratio`: it may be
   * typed with its 「:1」.
   */
  | { type: 'number'; value: number; decimals: number; unit: string; roundings?: { down: number; halfUp: number; ratio?: boolean } }
  /** `list`: an ordered list (D4's services of a trace); typed as words separated by commas, spaces or arrows. */
  | { type: 'text'; value: string; shown: string; aliases: string[]; list?: string[]; unordered?: boolean };

/**
 * A number as the learner may type it: full-width digits, thousands commas, one of `unit`'s units after it. SA-1: the
 * minus sign may also be the Unicode minus `−` (U+2212, how case-analysis tables print a negative amount, so a value
 * copied from the page reads) or the full-width `－` (U+FF0D; NFKC already folds it to `-`).
 */
export function parseAnswerNumber(text: string, unit: RegExp): number | undefined {
  const t = text.normalize('NFKC').replace(/\s+/g, '').replace(/^[−－]/, '-').replace(/[,，]/g, '').replace(unit, '');
  return /^[+-]?\d+(?:\.\d+)?$/.test(t) ? Number(t) : undefined;
}
export const normWord = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
/** A typed list's words: separated by commas, spaces, 、 or arrows. */
export const listWords = (text: string) => normWord(text).replace(/->|→|>/g, ' ').split(/[\s,，、]+/).filter(Boolean);
/** Whether a typed answer is the value: a number exactly at the value's decimals, a word or one of its aliases. */
export function matchesAnswer(value: AnswerValue, text: string, unit: RegExp): boolean {
  if (value.type === 'text') {
    if ([value.value, ...value.aliases].some(a => normWord(a) === normWord(text))) return true;
    const typed = listWords(text);
    return !!value.list && typed.length === value.list.length && value.list.every((x, i) => normWord(x) === typed[i]);
  }
  const x = parseAnswerNumber(text, unit);
  if (x === undefined) return false;
  const scale = 10 ** value.decimals, scaled = x * scale;
  return Math.abs(scaled - Math.round(scaled)) < 1e-9 && Math.round(scaled) === Math.round(value.value * scale);
}
export const formatAnswer = (v: AnswerValue) => v.type === 'text' ? v.shown : `${v.value.toFixed(v.decimals)}${v.unit === '%' || v.unit === '‰' || !v.unit ? v.unit : ` ${v.unit}`}`;
