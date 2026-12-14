import type { LessonContent } from '@/content/curriculum/schema';

/** A section's tables, by place. */
export function tableAt(c: LessonContent, section: string, at: number): string[][] {
  const found = c.sections.find(s => s.id === section)!.blocks.filter(b => b.type === 'table')[at];
  if (!found || found.type !== 'table') throw new Error(`no table ${at} in ${section}`);
  return found.rows as string[][];
}
/** The prose of the sections. */
export const textOf = (c: LessonContent) => c.sections.flatMap(s => s.blocks.map(b => b.type === 'p' || b.type === 'callout' ? b.text : b.type === 'list' ? b.items.join('\n') : '')).join('\n');
