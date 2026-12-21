import { expect, it, vi } from 'vitest';

// F.1b: an outline lesson is named as the next one, without a link. Since batches 167 and 168 no island has two outline lessons in a
// row, so the end of the AI agents island is put back to outlines here: the rule is held on the real navigation with that catalog.
const OUTLINES = ['AG23', 'AG24', 'AG25'];
vi.mock('../src/content/world/catalog', async importOriginal => {
  const real = await importOriginal<typeof import('../src/content/world/catalog')>();
  const catalogLessons = real.catalogLessons.map(l => OUTLINES.includes(l.lessonId) ? { ...l, lessonStatus: 'planned' as const, href: undefined } : l);
  return { ...real, catalogLessons, getCatalogLesson: (id: string) => catalogLessons.find(l => l.lessonId === id), lessonsOfIsland: (id: string) => catalogLessons.filter(l => l.islandId === id) };
});
const { lessonNavigation } = await import('../src/content/world/navigation');

it('names a planned next lesson without a link (F.1b)', () => {
  // The last written lesson: the island ends here for now, and says which lesson comes next.
  const last = lessonNavigation('AG22');
  expect(last).toMatchObject({ next: undefined, islandEnd: true, islandComplete: false, plannedNext: { lessonId: 'AG23', lessonStatus: 'planned' } });
  expect(last.plannedNext?.href).toBeUndefined();
  expect(last.previous?.lessonId).toBe('AG21');
  // An outline followed by another outline.
  const outline = lessonNavigation('AG23');
  expect(outline).toMatchObject({ next: undefined, islandEnd: true, islandComplete: false, plannedNext: { lessonId: 'AG24', lessonStatus: 'planned' } });
  expect(outline.plannedNext?.href).toBeUndefined();
  // The very last one has nothing after it, and the island is still not complete.
  expect(lessonNavigation('AG25')).toMatchObject({ next: undefined, plannedNext: undefined, islandEnd: true, islandComplete: false });
});
