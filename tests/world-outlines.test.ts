import { describe, expect, it, vi } from 'vitest';

/*
 * What holds while an island still has lessons to be written. Batch 168 published the last two of the plan, so the real catalog has no
 * outline any more; here the end of the AI agents island is not written yet. Only the list of written lessons is shorter: the outlines
 * come from the plan, as they did, and the catalog, navigation, records and paths are the real ones.
 */
const OUTLINES = ['AG23', 'AG24', 'AG25'];
vi.mock('../src/content/curriculum/lessons', async importOriginal => {
  const real = await importOriginal<typeof import('../src/content/curriculum/lessons')>();
  return { ...real, lessons: real.lessons.filter(l => !['AG23', 'AG24', 'AG25'].includes(l.lessonId)) };
});
const { catalogCounts, catalogLessons, getCatalogLesson, getCatalogLessonBySlug, isLearnable, lessonHref, unopenedCount, validateCatalog } = await import('../src/content/world/catalog');
const { getIsland, regionStatus, world } = await import('../src/content/world');
const { validateIslandLinks, validateWorld } = await import('../src/content/world/validate');
const { lessonNavigation } = await import('../src/content/world/navigation');
const { getIslandRecord, meetsCondition, worldPages } = await import('../src/content/world/records');
const { learningPaths } = await import('../src/content/world/paths');
const { regionOverview } = await import('../src/lib/world/region-overview');

describe('an island with lessons still to be written', () => {
  it('lists them as outlines: no page, no way to be learned', () => {
    expect(catalogLessons.filter(l => l.lessonStatus === 'planned').map(l => l.lessonId)).toEqual(OUTLINES);
    expect(catalogCounts().planned).toBe(3); expect(unopenedCount()).toBe(3); expect(unopenedCount('ai-agents')).toBe(3);
    for (const id of OUTLINES) {
      const lesson = getCatalogLesson(id)!;
      expect([lesson.href, lessonHref(id), isLearnable(id)], id).toEqual([undefined, undefined, false]);
      expect(lesson.learningObjectives.length, id).toBeGreaterThan(0);
      expect(getCatalogLessonBySlug(lesson.slug)).toMatchObject({ lessonId: id, lessonStatus: 'planned' });
    }
    expect(validateCatalog(catalogLessons)).toEqual([]);
    const linked = catalogLessons.map(l => l.lessonId === 'AG24' ? { ...l, href: '/curriculum/relational-model' as const } : l);
    expect(validateCatalog(linked).join('\n')).toMatch(/AG24: a planned lesson has no page/);
  });

  it('names a planned next lesson without a link (F.1b)', () => {
    // The last written lesson: the island ends here for now, and says which lesson comes next.
    const last = lessonNavigation('AG22');
    expect(last).toMatchObject({ next: undefined, islandEnd: true, islandComplete: false, plannedNext: { lessonId: 'AG23', lessonStatus: 'planned' } });
    expect(last.plannedNext?.href).toBeUndefined(); expect(last.previous?.lessonId).toBe('AG21');
    // An outline followed by another outline, and the very last one.
    const outline = lessonNavigation('AG23');
    expect(outline).toMatchObject({ next: undefined, islandEnd: true, islandComplete: false, plannedNext: { lessonId: 'AG24', lessonStatus: 'planned' } });
    expect(outline.plannedNext?.href).toBeUndefined();
    expect(lessonNavigation('AG25')).toMatchObject({ next: undefined, plannedNext: undefined, islandEnd: true, islandComplete: false });
  });

  it('is open, not complete, and so are its region and the paths through it', () => {
    expect(getIsland('ai-agents')!.status).toBe('available'); expect(regionStatus('ai')).toBe('available'); expect(regionStatus('cs')).toBe('complete');
    expect(getIslandRecord('ai-agents')!.counts).toEqual({ lessons: 25, complete: 22, planned: 3 });
    const status = structuredClone(world); status.islands.find(i => i.id === 'ai-agents')!.status = 'complete';
    expect(validateWorld(status, catalogLessons).join('\n')).toMatch(/ai-agents: status is complete but its lessons make it available/);
    const ai = regionOverview('ai');
    expect(ai).toMatchObject({ status: 'available', lessonCount: 160, published: 157 });
    expect(ai.groups.flatMap(g => g.islands).find(i => i.code === 'AG')).toMatchObject({ status: 'available', published: 22, href: '/curriculum#island-ai-agents' });
    const waiting = learningPaths.filter(p => p.lessons.some(id => OUTLINES.includes(id)));
    expect(waiting.length).toBeGreaterThan(0);
    for (const p of learningPaths) expect(p.completion.learnable, p.id).toBe(!waiting.includes(p));
  });

  it('cannot be completed, whatever the progress says, and no entry leads to an outline', () => {
    const all = { lessonCompleted: () => true } as unknown as Parameters<typeof meetsCondition>[1];
    expect(meetsCondition({ completedIslands: ['ai-agents'] }, all)).toBe(false);
    expect(meetsCondition({ completedIslands: ['ai-engineering'] }, all)).toBe(true);
    const page = structuredClone(world), target = `/curriculum/${getCatalogLesson('AG23')!.slug}` as const;
    page.islands.find(i => i.id === 'structures')!.entryPoints.push({ id: 'outline', label: 'outline', target });
    expect(validateIslandLinks(page, worldPages()).join('\n')).toContain(`${target}, which does not exist`);
  });
});
