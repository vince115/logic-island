import { describe, expect, it } from 'vitest';
import { OUTLINE_LESSONS, withOutlineIsland } from './support/outline-island';
import { REGION_IDS } from '@/content/world/types';
import { catalogLessons, getCatalogLesson } from '@/content/world/catalog';
import { getIsland, islandOfLesson } from '@/content/world';
import { getLearningPath } from '@/content/world/paths';
import { isRegionId, pathRegion, regionEntries, regionHref, regionOverview } from '@/lib/world/region-overview';

/* R6 (2026-11-12): the region overviews (/regions/<id>) are read from the registry; nothing planned reads as learnable. */

/*
 * How many lessons are open, counted straight from the catalog (2026-12-09, CURRICULUM_COUNT_AUDIT): which lessons are
 * published is pinned by the route snapshot and each island's own lesson-id tests, so the overview's counts are checked
 * against the catalog rather than against a number every batch had to edit. Statuses, totals and memberships stay literal.
 */
const openIn = (keep: (lesson: (typeof catalogLessons)[number]) => boolean) => catalogLessons.filter(l => l.lessonStatus === 'complete' && keep(l)).length;
const openOnIsland = (islandId: string) => openIn(l => l.islandId === islandId);
const openInRegion = (regionId: string) => openIn(l => getIsland(l.islandId)?.regionId === regionId);
const openOnPath = (pathId: string) => getLearningPath(pathId)!.lessons.filter(id => getCatalogLesson(id)?.lessonStatus === 'complete').length;
describe('region overview', () => {
  it('AI 人工智慧群島: seven islands under its three groups, 160 outlined lessons; AIF complete since AIF-5, LLM complete since LLM-4d, GEN open since GEN-1, OPS complete since OPS-17, ML complete since ML-7c, DL complete since DL-6d, AG open since AG-1', () => {
    const ai = regionOverview('ai');
    // AIF01–AIF20, since LLM-1 LLM01–LLM03 (LLM-2a: LLM04, LLM05; LLM-2b: LLM06, LLM07; LLM-2c: LLM08, LLM09; LLM-3a: LLM10, LLM11; LLM-3b: LLM12, LLM13; LLM-3c: LLM14, LLM15; LLM-3d: LLM16, LLM17; LLM-3e: LLM18, LLM19; LLM-3f: LLM20; LLM-4a: LLM21; LLM-4b: LLM22, LLM23; LLM-4c: LLM24; LLM-4d: LLM25, complete), since GEN-1 GEN01–GEN02 since OPS-1 OPS01–OPS04 (OPS-2: and OPS05, OPS-3: OPS06, OPS-4: OPS07, OPS-5: OPS08, OPS-6: OPS09, OPS-7: OPS10, OPS-8: OPS11, OPS-9: OPS12, OPS-10: OPS13, OPS-11: OPS14, OPS-12: OPS15, OPS-13: OPS16, OPS-14: OPS17, OPS-15: OPS18, OPS-16: OPS19, OPS-17: OPS20) and since ML-1 ML01–ML04; since DL-1 DL01–DL03 (DL-6d: all 25).
    expect(ai).toMatchObject({ name: 'AI 人工智慧群島', status: 'available', islandCount: 7, lessonCount: 160, published: openInRegion('ai'), ungrouped: [] });
    expect(ai.groups.map(g => [g.label, g.islands.map(i => i.code)])).toEqual([
      ['AI 原理與模型', ['AIF', 'ML', 'DL']], ['生成式 AI 與大型語言模型', ['LLM', 'GEN']], ['AI 應用與系統工程', ['AG', 'OPS']]]);
    for (const island of ai.groups.flatMap(g => g.islands)) {
      if (island.code === 'AIF') { expect(island.status).toBe('complete'); expect(island.href).toBe('/curriculum#island-ai-foundations'); }
      else if (island.code === 'ML') { expect(island).toMatchObject({ status: 'complete', published: openOnIsland('machine-learning'), href: '/curriculum#island-machine-learning' }); }
      else if (island.code === 'DL') { expect(island).toMatchObject({ status: 'complete', published: openOnIsland('deep-learning'), href: '/curriculum#island-deep-learning' }); }
      else if (island.code === 'LLM') { expect(island).toMatchObject({ status: 'complete', published: openOnIsland('large-language-models'), href: '/curriculum#island-large-language-models' }); }
      else if (island.code === 'GEN') { expect(island).toMatchObject({ status: 'available', published: openOnIsland('generative-ai'), href: '/curriculum#island-generative-ai' }); }
      else if (island.code === 'OPS') { expect(island).toMatchObject({ status: 'complete', published: openOnIsland('ai-engineering'), href: '/curriculum#island-ai-engineering' }); }
      else { expect(island).toMatchObject({ code: 'AG', status: 'available', published: openOnIsland('ai-agents'), href: '/curriculum#island-ai-agents' }); }
    }
    // The design region was all outlines (planned, no links) until UI-1 opened UI 設計島 with UI01–UI04: the region is
    // available, UI links to its syllabus, and its three planned islands still read as planned, with no links.
    // UI-2a: + UI05–UI06 (4 → 6 of 56). UI-2b: + UI07–UI09 (6 → 9 of 56). UI-3: + UI10–UI11 (9 → 11 of 56).
    // UI-4: + UI12–UI14 (11 → 14 of 56). UI-5: + UI15 (14 → 15 of 56): UI 設計島 is complete, the region stays available
    // (its three other islands are planned). IXD-1a: 互動設計島 opens with IXD01–IXD03 (15 → 18 of 56) and links to its
    // syllabus; UX and DSY stay planned, with no links. IXD-1b: + IXD04–IXD05 (18 → 20 of 56; 互動設計島 3 → 5 of 14).
    // IXD-2: + IXD06–IXD10 (20 → 25 of 56; 互動設計島 5 → 10 of 14, still available). IXD-3: + IXD11–IXD13 (25 → 28 of 56;
    // 互動設計島 10 → 13 of 14, still available). IXD-4: + IXD14 (28 → 29 of 56): 互動設計島 is complete (14 of 14), as UI 設計島
    // since UI-5; the region stays available (UX and DSY are planned). DSY-1: + DSY01–DSY03: 設計系統島 opens (available) and
    // links to its syllabus; UX stays planned, with no link. DSY-4: + DSY11–DSY12: 設計系統島 is complete (12 of 12); the
    // region stays available, UX its one planned island. UX-1: + UX01–UX04: UX 研究島 opens (available) and links to its
    // syllabus: every island of the region does. UX-2: + UX05–UX09; UX-3: + UX10–UX12 (12 of 15).
    // UX-4: + UX13–UX15, the region's last planned lessons: 數位設計群島 is complete (56 of 56).
    const design = regionOverview('design');
    expect(design).toMatchObject({ status: 'complete', islandCount: 4, lessonCount: 56, published: 56 });
    expect(openInRegion('design')).toBe(56);
    const designIslands = [...design.groups.flatMap(g => g.islands), ...design.ungrouped];
    expect(designIslands.map(i => [i.code, i.status, i.published])).toEqual([['UI', 'complete', 15], ['UX', 'complete', 15], ['IXD', 'complete', 14], ['DSY', 'complete', 12]]);
    expect(designIslands[0].href).toBe('/curriculum#island-ui-design');
    expect(designIslands[2].href).toBe('/curriculum#island-interaction-design');
    expect(designIslands[3].href).toBe('/curriculum#island-design-systems');
    expect(designIslands[1].href).toBe('/curriculum#island-ux-research');
  });

  it('links an island only when it has published lessons, and only to its syllabus', () => {
    for (const id of REGION_IDS) for (const island of [...regionOverview(id).groups.flatMap(g => g.islands), ...regionOverview(id).ungrouped]) {
      if (island.published) expect(island.href).toBe(`/curriculum#island-${island.id}`);
      else expect(island.href).toBeUndefined();
    }
    // Every island has published lessons since AG-1, so the other half of the rule is tested on an island of the test's own.
    withOutlineIsland(() => {
      const [outline] = regionOverview('ai').ungrouped;
      expect(outline).toMatchObject({ id: 'outline-island', status: 'planned', published: 0, lessonCount: OUTLINE_LESSONS }); expect(outline).not.toHaveProperty('href');
    });
    expect(REGION_IDS.flatMap(id => [...regionOverview(id).groups.flatMap(g => g.islands), ...regionOverview(id).ungrouped]).every(i => i.href)).toBe(true);
    const cs = regionOverview('cs');
    // 80 lessons, then PL01–PL20 (course production batches 1–5) and CN01–CN20 (CN-1 to CN-5): PL and CN link to their syllabus like the other open islands.
    // SA-1: + SA01–SA05 (120 → 125), and SA links to its syllabus too. MIS-1: + MIS01–MIS03 (125 → 128), and MIS links
    // to its syllabus too: every island of the region does. MIS-2: + MIS04–MIS05 (128 → 130). SA-2a: + SA06 (130 → 131). MIS-3: + MIS06–MIS09 (131 → 135). MIS-4b: + MIS10–MIS14 (135 → 140). SA-2b: + SA07 (140 → 141). SA-2c: + SA08–SA09 (141 → 143). SA-3: + SA10–SA11 (143 → 145). SA-4: + SA12–SA16 (145 → 150). SA-5 and SA-6: + SA17–SA20 (150 → 154).
    // MIS-5: + MIS20, the region's last planned lesson: 程式與資訊群島 is complete (160 of 160).
    expect(cs).toMatchObject({ status: 'complete', islandCount: 8, lessonCount: 160, published: 160 });
    expect(openInRegion('cs')).toBe(160);
    expect(cs.ungrouped.filter(i => i.href).map(i => i.code)).toEqual(['F', 'DS', 'AL', 'PL', 'DB', 'CN', 'SA', 'MIS']);
    // MIS-1: path D (企業資訊系統) is the one path through MIS01–MIS03, so they count as open there (49 → 52 of 84).
    // MIS-2: + MIS04–MIS05, on path D alone too (52 → 54 of 84). SA-2a: + SA06, on paths B and D (D: 54 → 55 of 84).
    // MIS-3: + MIS06–MIS09, on path D alone (55 → 59 of 84). MIS-4b: + MIS10–MIS14, on path D alone (59 → 64 of 84). SA-2b: + SA07, on paths B and D (D: 64 → 65 of 84). SA-2c: + SA08–SA09, on the same two paths (D: 65 → 67 of 84). SA-3: + SA10–SA11, on the same two paths (D: 67 → 69 of 84). SA-4: + SA12–SA16, on the same two paths (D: 69 → 74 of 84). SA-5 and SA-6: + SA17–SA20, on the same two paths (D: 74 → 78 of 84).
    expect(cs.paths.find(p => p.id === 'D-enterprise-information-systems')).toMatchObject({ lessonCount: 84, publishedLessons: openOnPath('D-enterprise-information-systems'), learnable: true }); // MIS-5: 84 of 84
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS01', 'MIS02', 'MIS03'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS04', 'MIS05'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS06', 'MIS07', 'MIS08', 'MIS09'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    // MIS-4a of 2026-12-12: + MIS15–MIS16, on path D alone.
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS15', 'MIS16'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    // MIS-4b of 2026-12-12: + MIS17–MIS19, on path D alone.
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.some(l => ['MIS17', 'MIS18', 'MIS19'].includes(l))).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    // MIS-5: + MIS20, on path D alone: all of it is published.
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.includes('MIS20')).map(p => p.id)).toEqual(['D-enterprise-information-systems']);
    // SA-2a: SA06 is on paths B (軟體工程, 71 → 72 of 86) and D, both in this region.
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.includes('SA06')).map(p => p.id)).toEqual(['B-software-engineering', 'D-enterprise-information-systems']);
    // SA-2b: SA07 is on the same two paths (B: 72 → 73 of 86).
    expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.includes('SA07')).map(p => p.id)).toEqual(['B-software-engineering', 'D-enterprise-information-systems']);
    // SA-2c: so are SA08 and SA09 (B: 73 → 75 of 86). SA-3: and SA10 and SA11 (B: 75 → 77 of 86). SA-4: and SA12–SA16 (B: 77 → 82 of 86). SA-5 and SA-6: and SA17–SA20 (B: 82 → 86 of 86, all of it).
    for (const id of ['SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20'] as const) expect(cs.paths.filter(p => getLearningPath(p.id)!.lessons.includes(id)).map(p => p.id), id).toEqual(['B-software-engineering', 'D-enterprise-information-systems']);
    expect(cs.paths.find(p => p.id === 'B-software-engineering')).toMatchObject({ lessonCount: 86, publishedLessons: 86, learnable: true });
  });

  it('counts agree with the catalog for every region (520 lessons, 80 open; P6 adds sys)', () => {
    const all = REGION_IDS.map(regionOverview);
    expect(all.reduce((n, o) => n + o.lessonCount, 0)).toBe(catalogLessons.length);
    expect(all.reduce((n, o) => n + o.published, 0)).toBe(catalogLessons.filter(l => l.lessonStatus === 'complete').length);
    expect(all.map(o => [o.id, o.islandCount, o.lessonCount])).toEqual([['cs', 8, 160], ['ai', 7, 160], ['design', 4, 56], ['web', 4, 55], ['sys', 6, 89]]);
  });

  it('places each learning path in the region of most of its targets: E, F and J lead through the AI islands', () => {
    expect(regionOverview('ai').paths.map(p => p.id)).toEqual(['E-ai-research', 'F-ai-application-engineering', 'J-ai-architecture']);
    const j = regionOverview('ai').paths.find(p => p.id === 'J-ai-architecture')!;
    // Its open lessons are its CS prerequisites (CN-1 to CN-4 opened CN01, CN05, CN09, CN12, CN13, CN14, CN18) and, since
    // AIF-1, AIF01 and AIF03, and since LLM-1, LLM01–LLM03; most of its AI lessons are still planned, so it is not learnable.
    // SA-1: it leads through SA01, SA04 and SA05 too (23 → 26). OPS-1: and through OPS01–OPS04 (26 → 30). OPS05 is on no path.
    expect(j).toMatchObject({ title: 'AI 架構', lessonCount: 66, publishedLessons: openOnPath('J-ai-architecture'), learnable: false });
    // Path E is the one that leads through GEN01 and GEN02: GEN-1 adds both to its open lessons (60 → 62 of 142).
    expect(regionOverview('ai').paths.find(p => p.id === 'E-ai-research')).toMatchObject({ lessonCount: 142, publishedLessons: openOnPath('E-ai-research'), learnable: false });
    expect(getLearningPath('J-ai-architecture')!.lessons.filter(l => getCatalogLesson(l)?.lessonStatus === 'complete').every(l => ['cs', 'ai'].includes(islandOfLesson(l)?.regionId ?? ''))).toBe(true);
    expect(pathRegion(['F01', 'DS01', 'LLM01'])).toBe('cs');
    // R7: the design and web regions each have their own path.
    expect(regionOverview('design').paths.map(p => p.id)).toEqual(['H-product-design']);
    // UI-1: path H (產品設計) is the one path through UI01–UI04 (0 → 4 of 56). UI-2a: + UI05–UI06, on path H alone too (4 → 6 of 56).
    // UI-2b: + UI07–UI09, on path H alone too (6 → 9 of 56). UI-3: + UI10–UI11, on path H alone too (9 → 11 of 56).
    // UI-4: + UI12–UI14, on path H alone too (11 → 14 of 56). UI-5: + UI15, on path H alone too (14 → 15 of 56).
    // IXD-1a: + IXD01–IXD03, on path H alone too (15 → 18 of 56). IXD-1b: + IXD04–IXD05, on path H alone too (18 → 20 of 56).
    // IXD-2: + IXD06–IXD10, on path H alone too (20 → 25 of 56). IXD-3: + IXD11–IXD13, on path H alone too (25 → 28 of 56).
    // IXD-4: + IXD14, on path H alone too (28 → 29 of 56). UX-4: + UX13–UX15: all 56 are published, so the path is learnable.
    expect(regionOverview('design').paths.map(p => [p.id, p.lessonCount, p.publishedLessons, p.learnable])).toEqual([['H-product-design', 56, 56, true]]);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['UI01', 'UI02', 'UI03', 'UI04'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['UI05', 'UI06'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['UI07', 'UI08', 'UI09'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['UI10', 'UI11'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['UI12', 'UI13', 'UI14'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.includes('UI15')).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['IXD01', 'IXD02', 'IXD03'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['IXD04', 'IXD05'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.some(l => ['IXD11', 'IXD12', 'IXD13'].includes(l))).map(p => p.id)).toEqual(['H-product-design']);
    expect(REGION_IDS.flatMap(r => regionOverview(r).paths).filter(p => getLearningPath(p.id)!.lessons.includes('IXD14')).map(p => p.id)).toEqual(['H-product-design']);
    expect(regionOverview('web').paths.map(p => [p.id, p.lessonCount, p.publishedLessons])).toEqual([['G-frontend-engineering', 62, 62]]); // WEB-1 to WEB-5: + WEB01–WEB15; RWD-1: + RWD01–RWD04; RWD-2: + RWD05–RWD08; RWD-3: + RWD09–RWD12; MOB-1: + MOB01–MOB04; MOB-2: + MOB05–MOB08; MOB-3: + MOB09–MOB13; FE-1: + FE01–FE03; FE-2: + FE04–FE07; FE-3: + FE08–FE09; FE-4: + FE10–FE13; FE-5: + FE14–FE15
    expect(pathRegion([])).toBeUndefined();
  });

  it('entries for the home page and /curriculum: every region in order, each to its own overview', () => {
    expect(regionEntries().map(r => [r.id, r.href, r.status])).toEqual([['cs', '/regions/cs', 'complete'], ['ai', '/regions/ai', 'available'], ['design', '/regions/design', 'complete'], ['web', '/regions/web', 'complete'], ['sys', '/regions/sys', 'complete']]); // UI-1: design planned → available; MIS-5: cs complete; UX-4: design complete
    expect(regionHref('ai')).toBe('/regions/ai');
    expect(isRegionId('ai')).toBe(true);
    expect(isRegionId('labs')).toBe(false);
  });
});
