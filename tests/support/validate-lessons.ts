import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { validateCurriculum, type Curriculum, type IslandId, type LessonMeta } from '@/content/curriculum/schema';

/*
 * UNIT-ONCE: who validates what (docs/handoff/TESTING_STATUS.md, UNIT-ONCE). Checking a lesson's content is what costs: a
 * terminal lesson is replayed, a machine-learning one trains its models. Every test file runs in a worker of its own, so each
 * file that validated the whole curriculum paid for all of it again (17 of them, about 48 s each on CI).
 *   - tests/curriculum.test.ts validates every lesson, one test each, and then the whole curriculum, once.
 *   - An island's own file validates that island's lessons, with validateOwnLessons.
 *   - An example of a wrong registration is checked with problemsWith or changed: all the lessons are there, so every rule
 *     between lessons (order, prerequisites, duplicates) still applies, but only the contents given are checked.
 */

/** What is wrong with the curriculum, of whose contents only these are there. Only that the others are missing is left out. */
export function problemsWith({ lessons: all = lessons, contents }: { lessons?: readonly LessonMeta[]; contents: Curriculum['contents'] }): string[] {
  return validateCurriculum({ ...curriculum, lessons: [...all], contents }).filter(p => { const [id, what] = p.split(': '); return what !== 'complete lesson has no content' || id in contents; });
}
const contentsOf = (of: readonly LessonMeta[]): Curriculum['contents'] => Object.fromEntries(of.map(l => [l.lessonId, curriculum.contents[l.lessonId]]));

/** The same with one published lesson registered differently. */
export const changed = (id: string, patch: Partial<LessonMeta>) => problemsWith({ lessons: lessons.map(l => l.lessonId === id ? { ...l, ...patch } : l), contents: contentsOf(lessons.filter(l => l.lessonId === id)) });

/** One test a lesson, so that each has its own time; schema.ts remembers each result, and the checks after it are quick. */
export function validateEach(of: readonly LessonMeta[]) {
  describe('each lesson, validated on its own', () => {
    it('there are some, all of them published', () => { expect(of.length).toBeGreaterThan(0); for (const l of of) expect(lessons, l.lessonId).toContain(l); });
    it.each(of.map(l => [l.lessonId, l] as const))('%s', (id, l) => { expect(problemsWith({ contents: contentsOf([l]) }).filter(p => p.startsWith(`${id}:`))).toEqual([]); });
  });
}
export const onIslands = (...ids: IslandId[]) => lessons.filter(l => ids.includes(l.islandId));
/** In the file of an island or a capability: its own lessons one by one, then together in their place in the curriculum. */
export function validateOwnLessons(own: readonly LessonMeta[]) {
  validateEach(own);
  it('its own lessons are valid in their place in the curriculum', () => { expect(problemsWith({ contents: contentsOf(own) })).toEqual([]); });
}
