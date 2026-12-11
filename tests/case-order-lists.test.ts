import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { checkCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import type { CaseExercise } from '@/lib/case/types';

/*
 * FIX-ORDER: an ordering exercise must not give its answer away. Its scenario lists the same cards on the lesson page, above
 * the exercise; copying that list, or leaving the items as they start, must not pass.
 */
type Order = CaseExercise & { kind: 'order' };
const orders = lessons.flatMap(l => {
  const c = curriculum.contents[l.lessonId]?.cases;
  return (c?.exercises ?? []).filter((e): e is Order => e.kind === 'order')
    .map(e => ({ id: `${l.lessonId} ${e.id}`, e, s: resolveScenario(c!.scenarios.find(s => s.id === e.scenario)!) }));
});

describe('ordering exercises keep their answers', () => {
  it('covers every published ordering exercise', () => expect(orders.length).toBeGreaterThanOrEqual(18));

  it.each(orders)('$id: neither the list on the page nor the start is an answer', ({ e, s }) => {
    const listed = (s.cards ?? []).map(c => c.id).filter(id => e.items.includes(id));
    expect([...listed].sort(), 'the list on the page has every item').toEqual([...e.items].sort());
    expect(checkCaseAnswer(e, s, { order: listed.join(',') }).ok, 'the list on the page').toBe(false);
    expect(checkCaseAnswer(e, s, { order: e.items.join(',') }).ok, 'the start').toBe(false);
  });
});
