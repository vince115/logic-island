import { getIsland, subjectIslands } from '@/content/world';
import { catalogLessons } from '@/content/world/catalog';
import { worldIslands } from '@/content/world/islands';
import type { IslandConfig } from '@/content/world/types';
import { islandRegistry } from '@/lib/world/island-registry';

/*
 * AG-1 opened the last island that was all outlines, so no test can point at a real one any more. The rules and the words
 * for such an island still hold for the next one the plan adds. They are tested on an island that exists only while `run`
 * runs: no published lesson is ever made to look unpublished.
 */
export const OUTLINE_LESSONS = 3;
export function withOutlineIsland<T>(run: (island: IslandConfig) => T): T {
  const model = getIsland('ai-agents')!;
  const island: IslandConfig = { ...model, id: 'outline-island', code: 'ZZ', order: 99, name: '大綱測試島', nameEn: 'Outline Island', description: '只在測試裡存在的島，課程全部是大綱。',
    lessonCount: OUTLINE_LESSONS, status: 'planned', mapState: 'planned', entryPoints: [], links: [] };
  const outlines = Array.from({ length: OUTLINE_LESSONS }, (_, i) => ({ ...catalogLessons[0], lessonId: `ZZ0${i + 1}` as string as 'AG01', slug: `outline-lesson-${i + 1}`, title: `大綱 ${i + 1}`,
    islandId: island.id, lessonStatus: 'planned' as const, href: undefined }));
  // The island registry reads every island's place on the maps once, at its first use; this island has none.
  islandRegistry();
  const lists: [unknown[], unknown[]][] = [[worldIslands, [island]], [subjectIslands, [island]], [catalogLessons, outlines]];
  for (const [list, added] of lists) list.push(...added);
  try { return run(island); } finally { for (const [list, added] of lists) list.splice(list.indexOf(added[0]), added.length); }
}
