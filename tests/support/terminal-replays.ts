import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';

/*
 * SRV-5: replaying every terminal lesson takes about a second locally and several times that on CI, and every test file
 * that validates the whole curriculum runs in its own worker, so its first whole-curriculum check paid for all of it in
 * one test. Each such file calls this first: one test per terminal lesson validates it (the same check, lesson by lesson),
 * and schema.ts remembers each replay per content object, so the whole-curriculum checks after it reuse the results.
 * GEN-3: the machine-learning lessons too. Their exercises train models to check the answers, about as long in all as
 * the limit of one test on a busy machine, and schema.ts remembers their checks in the same way.
 */
export function validateTerminalLessonsFirst() {
  const slow = lessons.filter(l => curriculum.contents[l.lessonId]?.terminal || curriculum.contents[l.lessonId]?.ml);
  describe('each terminal and machine-learning lesson, validated on its own first', () => {
    it.each(slow.map(l => [l.lessonId, l] as const))('%s', (_, lesson) => {
      expect(validateContent(lesson, curriculum.contents[lesson.lessonId]!, curriculum.visualizations)).toEqual([]);
    });
  });
}
