import type { Language } from '@/content/courses';

/*
 * TERMINAL-LAZY: the values of the schema that a lesson page uses in the browser. They are here, and not in schema.ts,
 * because schema.ts checks every kind of lesson content and imports every engine to do so: one of these taken from
 * there put the simulated shell and the other engines in every lesson's page. Nothing in this file imports an engine,
 * and schema.ts passes these on, so the rest of the code still takes them from there.
 */

// 2026-11-02: tabs and lists show the languages in this order (was C++, Python, Java). Every lesson has all three.
export const LANGUAGES = ['C++', 'Java', 'Python'] as const satisfies readonly Language[];
/**
 * 2026-11-02 (JavaScript pilot, F05): a lesson may also offer JavaScript, run with Node.js. Only lessons that list it in
 * `supportedLanguages` show its tab, and then every example and reference solution must have it.
 */
export type LessonLanguage = Language | 'JavaScript';
export const OPTIONAL_LANGUAGES = ['JavaScript'] as const satisfies readonly LessonLanguage[];
/** Tab order on a lesson page. */
export const LESSON_LANGUAGES: readonly LessonLanguage[] = [...LANGUAGES, ...OPTIONAL_LANGUAGES];

/** Compares the value, or the value modulo `mod` (no eval). */
export type Comparison = { op: '<' | '<=' | '>' | '>=' | '==' | '!='; value: number; mod?: number };
/** Whether a comparison holds (the conditional-branch visualization, no eval). */
export function compare(raw: number, { op, value: other, mod }: Comparison): boolean {
  // Mathematical modulo, so a negative value behaves like Python's % (the lessons say which language they mean).
  const value = mod ? ((raw % mod) + mod) % mod : raw;
  switch (op) {
    case '<': return value < other;
    case '<=': return value <= other;
    case '>': return value > other;
    case '>=': return value >= other;
    case '==': return value === other;
    case '!=': return value !== other;
  }
}

/** The learner's own input: at most this many elements (playgrounds) and integers (try-it). */
export const PLAYGROUND_LIMIT = 10;
export const TRY_IT_LIMIT = 10;
