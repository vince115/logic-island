import { describe, expect, it } from 'vitest';
import { islandsHomeWorld } from '../src/lib/islands/islands-world';
import { world } from '../src/content/world';
import { catalogLessons } from '../src/content/world/catalog';
import { getIslandRecord, isUnlocked, islandRecords, meetsCondition, worldPages, type ProgressView } from '../src/content/world/records';
import { validateIslandLinks } from '../src/content/world/validate';
import type { WorldConfig } from '../src/content/world/types';

// Phase F.0: the data-driven island configuration (entry points, links, unlock rules) and its read helpers.
const clone = (): WorldConfig => structuredClone(world);
const island = (w: WorldConfig, id: string) => w.islands.find(i => i.id === id)!;
const progress = (ids: string[]): ProgressView => ({ lessonCompleted: id => ids.includes(id) });
const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`);

describe('island configuration (F.0)', () => {
  it('passes every entry point, link and unlock rule', () => {
    expect(validateIslandLinks(world, worldPages())).toEqual([]);
  });

  it('opens the existing islands where the site already goes, and gives planned islands no way in', () => {
    expect(island(world, 'foundations').entryPoints.map(e => e.target)).toEqual(['/curriculum#island-foundations', '/curriculum/programs-and-algorithms']);
    expect(island(world, 'labs').entryPoints.map(e => e.target)).toEqual(['/learn']);
    for (const i of world.islands.filter(i => i.status === 'planned')) {
      expect(i.entryPoints, i.id).toEqual([]);
      expect(i.links, i.id).toEqual([]);
    }
  });

  it('declares the same bridges the home map draws, and no others', () => {
    const declared = world.islands.flatMap(i => i.links.filter(l => l.kind === 'bridge').map(l => `${i.id}-${l.to}`)).sort();
    expect(declared).toEqual(islandsHomeWorld.world.bridges.map(b => `${b.from.islandId}-${b.to.islandId}`).sort());
  });

  it('derives each island’s lessons, required islands and activities from the curriculum', () => {
    expect(getIslandRecord('foundations')?.counts).toEqual({ lessons: 20, complete: 20, planned: 0 });
    expect(getIslandRecord('foundations')?.prerequisites).toEqual([]);
    expect(getIslandRecord('algorithms')?.prerequisites).toEqual(['foundations', 'structures']);
    // LLM-1 published LLM01–LLM03 (LLM-2a: LLM04, LLM05; LLM-2b: LLM06, LLM07; LLM-2c: LLM08, LLM09; LLM-3a: LLM10, LLM11; LLM-3b: LLM12, LLM13; LLM-3c: LLM14, LLM15; LLM-3d: LLM16, LLM17; LLM-3e: LLM18, LLM19; LLM-3f: LLM20; LLM-4a: LLM21; LLM-4b: LLM22, LLM23; LLM-4c: LLM24; LLM-4d: LLM25) of the large-language-models island's 25 outlined lessons.
    expect(getIslandRecord('large-language-models')?.counts).toEqual({ lessons: 25, complete: 25, planned: 0 });
    expect(getIslandRecord('large-language-models')?.activities).toEqual(expect.arrayContaining(['sampling-explorer', 'token-explorer', 'embedding-space']));
    const db = getIslandRecord('databases')!;
    // F.1d: all 20 database lessons are written, so the island is complete (derived, not declared).
    expect(db.status).toBe('complete');
    expect(db.counts).toEqual({ lessons: 20, complete: 20, planned: 0 });
    expect(getIslandRecord('databases')?.activities).toContain('sql-playground');
    // The agent island leans on LLM and engineering islands, not on Machine Learning or Deep Learning.
    expect(getIslandRecord('ai-agents')?.prerequisites).not.toContain('machine-learning');
    expect(getIslandRecord('ai-agents')?.prerequisites).not.toContain('deep-learning');
    expect(getIslandRecord('labs')).toMatchObject({ counts: { lessons: 0, complete: 0, planned: 0 }, prerequisites: [] });
    expect(islandRecords.reduce((n, r) => n + r.counts.lessons, 0)).toBe(catalogLessons.length);
  });

  it('evaluates unlock rules against progress it is given, and never locks a subject island', () => {
    const f = ids('F', 20);
    expect(meetsCondition({ completedLessons: ['F01', 'F02'] }, progress(['F01']))).toBe(false);
    expect(meetsCondition({ completedLessons: ['F01', 'F02'] }, progress(['F01', 'F02']))).toBe(true);
    expect(meetsCondition({ completedIslands: ['foundations'] }, progress(f))).toBe(true);
    expect(meetsCondition({ completedIslands: ['foundations'] }, progress(f.slice(1)))).toBe(false);
    // An island with lessons still to be written cannot be completed, whatever the progress says (systems-analysis, the first
    // example, can since SA-6, and deep-learning, the next one, since DL-6d); the database island can since F.1d.
    expect(meetsCondition({ completedIslands: ['ai-agents'] }, progress(ids('AG', 25)))).toBe(false);
    expect(meetsCondition({ completedIslands: ['ai-engineering'] }, progress(ids('OPS', 20)))).toBe(true);
    expect(meetsCondition({ completedIslands: ['deep-learning'] }, progress(ids('DL', 25)))).toBe(true);
    expect(meetsCondition({ completedIslands: ['deep-learning'] }, progress(ids('DL', 24)))).toBe(false);
    expect(meetsCondition({ completedIslands: ['systems-analysis'] }, progress(ids('SA', 20)))).toBe(true);
    expect(meetsCondition({ completedIslands: ['systems-analysis'] }, progress(ids('SA', 19)))).toBe(false);
    expect(meetsCondition({ completedIslands: ['databases'] }, progress(ids('DB', 20)))).toBe(true);
    expect(meetsCondition({ completedIslands: ['databases'] }, progress(ids('DB', 19)))).toBe(false);
    expect(meetsCondition({ any: [{ completedLessons: ['A20'] }, { all: [{ completedLessons: ['F01'] }, { completedIslands: ['foundations'] }] }] }, progress(f))).toBe(true);
    for (const i of world.islands) expect(isUnlocked(i, progress([])), i.id).toBe(true);
  });

  it('catches a way into a planned island, a bridge to one, a missing page and a locked subject island', () => {
    // A planned island is an outline (CN, the first example, opened in CN-1; systems-analysis, the next one, in SA-1;
    // information-systems, the next one, in MIS-1, which left the cs region without a planned island; ui-design, the next
    // one, in UI-1, the design region's first open island; ux-research, the next one, in UX-1; deep-learning, the next one, in DL-1; AG-1 opened ai-agents, the last one), so the example is ai-agents as it was before.
    const entry = clone(); island(entry, 'ai-agents').status = 'planned'; island(entry, 'ai-agents').entryPoints = [{ id: 'syllabus', label: '課綱', target: '/curriculum#island-not-written-yet' }];
    expect(validateIslandLinks(entry, worldPages()).join('\n')).toMatch(/ai-agents: a planned island has no entry point/);
    expect(validateIslandLinks(entry, worldPages()).join('\n')).toMatch(/leads to \/curriculum#island-not-written-yet, which does not exist/);
    const bridge = clone(); island(bridge, 'algorithms').links.push({ to: 'programming-languages', kind: 'bridge' });
    expect(validateIslandLinks(bridge, worldPages()).join('\n')).toMatch(/bridge to programming-languages: planned islands are not on the map/);
    // A planned lesson has no page (whichever lesson is still an outline, not one fixed future lesson).
    const outline = catalogLessons.find(l => l.lessonStatus === 'planned')!;
    const page = clone(); island(page, 'structures').entryPoints.push({ id: 'outline', label: 'outline', target: `/curriculum/${outline.slug}` });
    expect(validateIslandLinks(page, worldPages()).join('\n')).toContain(`/curriculum/${outline.slug}, which does not exist`);
    const locked = clone(); island(locked, 'structures').unlock = { completedIslands: ['foundations'] };
    expect(validateIslandLinks(locked, worldPages()).join('\n')).toMatch(/structures: subject islands are never locked/);
    const unknown = clone(); island(unknown, 'labs').unlock = { completedLessons: ['F99' as 'F01'] };
    expect(validateIslandLinks(unknown, worldPages()).join('\n')).toMatch(/labs: unlock names unknown lesson F99/);
  });
});
