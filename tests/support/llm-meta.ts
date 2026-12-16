import type { llmFromBlueprint } from '@/content/curriculum/lessons';
import type { LessonMeta } from '@/content/curriculum/schema';

/** The metadata a lesson would have, for one that is not registered yet (or a fixture). */
export const metaOf = (lessonId: string, island: LessonMeta['islandId'], outline: ReturnType<typeof llmFromBlueprint>): LessonMeta => ({
  lessonId: lessonId as LessonMeta['lessonId'], islandId: island, slug: outline.slug, title: outline.title, summary: outline.summary,
  learningObjectives: outline.objectives, difficulty: outline.difficulty, estimatedMinutes: outline.minutes, prerequisites: outline.prerequisites,
  concepts: outline.concepts, apcsRelevance: outline.apcs, supportedLanguages: outline.capabilities.includes('python-code') ? ['Python'] : [],
  visualizationType: outline.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: outline.capabilities, activity: outline.activity,
});
