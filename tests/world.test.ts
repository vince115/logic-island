import { describe, expect, it } from 'vitest';
import { lessons } from '../src/content/curriculum';
import { catalogLessons } from '../src/content/world/catalog';
import { islands as curriculumIslands } from '../src/content/curriculum/registry';
import { databaseIsland, islands as mapIslands, labIsland } from '../src/lib/islands/data';
import { getIsland, islandOfLesson, islandsInRegion, labIslandConfig, orderedRegions, regionStatus, subjectIslands, taxonomy, world } from '../src/content/world';
import { LESSON_PREFIXES, formatLessonId, isLessonId, parseLessonId } from '../src/content/world/lesson-id';
import planning from '../src/content/world/planning-data.json';
import { validateWorld, type WorldLesson } from '../src/content/world/validate';
import type { WorldConfig } from '../src/content/world/types';

// Phase F.0: regions, islands and lesson IDs of the whole plan (src/content/world), with the 60 lessons unchanged.
const ALL: WorldLesson[] = catalogLessons;
const DECLARED = subjectIslands.reduce((n, i) => n + i.lessonCount, 0);
const DB_OPEN = lessons.filter(l => l.islandId === 'databases').length;
const clone = (): WorldConfig => structuredClone(world);

describe('lesson IDs (F.0)', () => {
  it('reads an ID with its whole prefix, never its first letter', () => {
    expect(parseLessonId('DB01')).toEqual({ prefix: 'DB', number: 1 });
    expect(parseLessonId('DL01')).toEqual({ prefix: 'DL', number: 1 });
    expect(parseLessonId('AIF01')).toEqual({ prefix: 'AIF', number: 1 });
    expect(parseLessonId('AG01')).toEqual({ prefix: 'AG', number: 1 });
    expect(parseLessonId('D01')).toEqual({ prefix: 'D', number: 1 });
    expect(parseLessonId('A01')).toEqual({ prefix: 'A', number: 1 });
    expect(parseLessonId('ML25')).toEqual({ prefix: 'ML', number: 25 });
    expect(islandOfLesson('DB01')?.id).toBe('databases');
    expect(islandOfLesson('DL01')?.id).toBe('deep-learning');
    expect(islandOfLesson('AIF01')?.id).toBe('ai-foundations');
    expect(islandOfLesson('AG01')?.id).toBe('ai-agents');
    expect(islandOfLesson('D01')?.id).toBe('structures');
    expect(islandOfLesson('A01')?.id).toBe('algorithms');
    // Multi-archipelago v2: the new prefixes share first letters with old ones and still resolve by the whole prefix.
    expect(parseLessonId('FE01')).toEqual({ prefix: 'FE', number: 1 });
    expect(parseLessonId('DSY01')).toEqual({ prefix: 'DSY', number: 1 });
    expect(islandOfLesson('FE01')?.id).toBe('frontend');
    expect(islandOfLesson('F01')?.id).toBe('foundations');
    expect(islandOfLesson('DSY12')?.id).toBe('design-systems');
    expect(islandOfLesson('UI10')?.id).toBe('ui-design');
    expect(islandOfLesson('UX01')?.id).toBe('ux-research');
    expect(islandOfLesson('IXD14')?.id).toBe('interaction-design');
    expect(islandOfLesson('WEB01')?.id).toBe('web-foundations');
    expect(islandOfLesson('RWD12')?.id).toBe('responsive-design');
    expect(islandOfLesson('MOB13')?.id).toBe('mobile-apps');
    // P6: CICD is a four-letter prefix; KUB, LNX and DKR share no prefix with older islands, SRV and CLD neither.
    expect(parseLessonId('CICD15')).toEqual({ prefix: 'CICD', number: 15 });
    expect(islandOfLesson('LNX01')?.id).toBe('linux-systems');
    expect(islandOfLesson('DKR15')?.id).toBe('docker-containers');
    expect(islandOfLesson('SRV14')?.id).toBe('network-servers');
    expect(islandOfLesson('CLD01')?.id).toBe('cloud-infrastructure');
    expect(islandOfLesson('CICD01')?.id).toBe('devops-cicd');
    expect(islandOfLesson('KUB15')?.id).toBe('kubernetes-reliability');
    for (const id of ['CIC01', 'CICD1', 'K8S01', 'SYS01']) expect(parseLessonId(id), id).toBeUndefined();
    for (const id of ['FE1', 'F1E01', 'DSY', 'UIX01', 'WE01']) expect(parseLessonId(id), id).toBeUndefined();
  });

  it('rejects anything that is not exactly a prefix and two digits', () => {
    for (const id of ['', 'D1', 'DB001', 'X01', 'F00', 'db01', 'DBB01', 'D01 ', 'AIF', '01', 'DSA01', 'DS01', 'AL01'])
      expect(parseLessonId(id), id).toBeUndefined();
    expect(isLessonId('OPS20')).toBe(true);
    expect(formatLessonId('LLM', 7)).toBe('LLM07');
  });

  it('resolves every ID of the plan to its own island', () => {
    expect(ALL).toHaveLength(DECLARED);
    expect(new Set(ALL.map(l => l.lessonId)).size).toBe(DECLARED);
    for (const lesson of ALL) expect(islandOfLesson(lesson.lessonId)?.id, lesson.lessonId).toBe(lesson.islandId);
  });
});

describe('world registry (F.0)', () => {
  it('passes every rule', () => {
    expect(validateWorld(world, ALL)).toEqual([]);
  });

  /*
   * Multi-archipelago v2 (P1a): the taxonomy contract. The validator no longer knows any total; this is the one place
   * that pins them, together with docs/planning/ISLAND_TAXONOMY.md §1. Change both on purpose, with the approval that
   * changed the plan named in the commit.
   */
  it('pins the approved taxonomy: regions in order, their islands and planned lessons', () => {
    // 2026-11-12 (D2, D3): design and web join with 4 islands each; 23 subject islands, 431 planned lessons.
    // 2026-11-12 (P6, Five-Region Architecture Expansion): sys joins with 6 islands and 89 lessons; 29 islands, 520 lessons.
    expect(taxonomy()).toEqual([
      { region: 'cs', islands: 8, lessons: 160 },
      { region: 'ai', islands: 7, lessons: 160 },
      { region: 'design', islands: 4, lessons: 56 },
      { region: 'web', islands: 4, lessons: 55 },
      { region: 'sys', islands: 6, lessons: 89 },
    ]);
    expect(subjectIslands).toHaveLength(29);
    expect(DECLARED).toBe(520);
    expect(islandsInRegion('sys').map(i => [i.code, i.lessonCount])).toEqual([['LNX', 15], ['DKR', 15], ['SRV', 14], ['CLD', 15], ['CICD', 15], ['KUB', 15]]);
    expect(islandsInRegion('design').map(i => [i.code, i.lessonCount])).toEqual([['UI', 15], ['UX', 15], ['IXD', 14], ['DSY', 12]]);
    expect(islandsInRegion('web').map(i => [i.code, i.lessonCount])).toEqual([['WEB', 15], ['FE', 15], ['RWD', 12], ['MOB', 13]]);
  });

  it('names the regions as approved and groups the seven AI islands without splitting one (multi-archipelago v2)', () => {
    expect(orderedRegions.map(r => [r.id, r.name])).toEqual([
      ['cs', '程式與資訊群島'], ['ai', 'AI 人工智慧群島'], ['design', '數位設計群島'], ['web', '網頁與應用開發群島'],
      ['sys', '系統與雲端工程群島']]);
    const groups = orderedRegions.find(r => r.id === 'ai')!.groups!;
    expect(groups.map(g => g.label)).toEqual(['AI 原理與模型', '生成式 AI 與大型語言模型', 'AI 應用與系統工程']);
    expect(groups.flatMap(g => g.islandIds).sort()).toEqual(islandsInRegion('ai').map(i => i.id).sort());
    expect(islandsInRegion('ai').map(i => i.code)).toEqual(['AIF', 'ML', 'DL', 'LLM', 'GEN', 'AG', 'OPS']);
  });

  it('keeps the CS and AI islands, their codes and lesson counts, and 1 shared lab island', () => {
    expect(orderedRegions.map(r => r.id).slice(0, 2)).toEqual(['cs', 'ai']);
    expect(islandsInRegion('cs').map(i => i.code)).toEqual(['F', 'DS', 'AL', 'PL', 'DB', 'CN', 'SA', 'MIS']);
    expect(islandsInRegion('ai').map(i => i.code)).toEqual(['AIF', 'ML', 'DL', 'LLM', 'GEN', 'AG', 'OPS']);
    expect(islandsInRegion('ai').map(i => i.lessonCount)).toEqual([20, 25, 25, 25, 20, 25, 20]);
    expect(subjectIslands.map(i => i.lessonPrefix).sort()).toEqual([...LESSON_PREFIXES].sort());
    expect(labIslandConfig).toMatchObject({ kind: 'tool', lessonCount: 0, status: 'available', code: 'LAB' });
    expect(labIslandConfig.regionId).toBeUndefined();
    expect(labIslandConfig.order).toBeUndefined();
    expect(labIslandConfig.labs).toEqual(['array', 'stack', 'queue', 'binary-search', 'bubble-sort', 'bfs']);
  });

  it('marks the three existing islands, the database island (F.1d), PL (course production batches 1–5) CN (CN-1 to CN-5) AIF (AIF-1 to AIF-5) LNX (LNX-1 to LNX-5), SRV (SRV-1 to SRV-5) WEB (WEB-1 to WEB-5) RWD (RWD-1 to RWD-3) MOB (MOB-1 to MOB-3), DKR (DKR-1 to DKR-6), CICD (CICD-1 to CICD-7) KUB (KUB-1 to KUB-5), FE (FE-1 to FE-5), UI (UI-1 to UI-5), IXD (IXD-1a to IXD-4), DSY (DSY-1 to DSY-4), SA (SA-1 to SA-6) and MIS (MIS-1 to MIS-5) complete, GEN complete (GEN-9), LLM complete (LLM-4d), OPS complete (OPS-17), CLD complete (CLD-1 to CLD-6), ML complete (ML-7c), DL complete (DL-6d), UX (UX-1 to UX-4) complete, and AG, the last one, complete (AG-6)', () => {
    expect(subjectIslands.filter(i => i.status === 'complete').map(i => i.id)).toEqual(['foundations', 'structures', 'algorithms', 'programming-languages', 'databases', 'networks', 'systems-analysis', 'information-systems', 'ai-foundations', 'machine-learning', 'deep-learning', 'large-language-models', 'generative-ai', 'ai-agents', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps', 'linux-systems', 'docker-containers', 'network-servers', 'cloud-infrastructure', 'devops-cicd', 'kubernetes-reliability']);
    // Course production batch 5 published PL20, the last of 20: every PL lesson is written, but its map stays planned
    // (an island's 3D look is set by hand in IslandConfig.mapState, never by its lessons).
    // CN-5 published CN20, the last of 20: the computer-networks island is complete; its map stays planned too.
    // AIF-5 published AIF20, the last of 20: the AI foundations island is complete; its map stays planned too.
    // LNX-5 published LNX15, the last of 15: the Linux systems island is complete; its map stays planned too.
    // SRV-5 published SRV14, the last of 14: the network and servers island is complete; its map stays planned too.
    // LLM-1 published LLM01–LLM03 of 25 and GEN-1 GEN01–GEN02 of 20: both islands opened; their maps stay planned.
    // LLM-4d published LLM25, the last of 25: the large language models island is complete; its map stays planned too.
    // WEB-5 published WEB15, the last of 15: the web foundations island is complete; its map stays planned too.
    // CICD-1 published CICD01 of 15: the DevOps and CI/CD island is open (available) in the systems region; its map stays planned.
    // KUB-1 published KUB01–KUB04 of 15: the Kubernetes and reliability island is open (available) in the systems region; its map stays planned (KUB-2: KUB05–KUB07, 7 of 15; KUB-3: KUB08–KUB10, 10 of 15; KUB-4: KUB11–KUB14, 14 of 15).
    // SA-1 published SA01–SA05 of 20: the systems analysis and design island is open (available) in the cs region; its map stays planned.
    // SA-6 published SA20, the last of 20: the systems analysis and design island is complete; its map stays planned too.
    // MIS-1 published MIS01–MIS03 of 20: the information systems island is open (available) too, after SA; its map stays planned.
    // MIS-5 published MIS20, the last of 20: the information systems island is complete, and with it the cs region; its map stays planned too.
    // UI-1 published UI01–UI04 of 15: the UI design island is open (available), the design region's first; its map stays planned.
    // UI-5 published UI15, the last of 15: the UI design island is complete; its map stays planned too.
    // IXD-1a published IXD01–IXD03 of 14: the interaction design island is open (available), the design region's second; its map stays planned.
    // IXD-4 published IXD14, the last of 14: the interaction design island is complete, the design region's second; its map stays planned too.
    // OPS-1 published OPS01–OPS04 of 20 (OPS-2: and OPS05, OPS-3: OPS06, OPS-4: OPS07, OPS-5: OPS08, OPS-6: OPS09, OPS-7: OPS10, OPS-8: OPS11, OPS-9: OPS12, OPS-10: OPS13, OPS-11: OPS14, OPS-12: OPS15, OPS-13: OPS16, OPS-14: OPS17, OPS-15: OPS18, OPS-16: OPS19, OPS-17: OPS20): the AI engineering island is open (available) in the ai region; its map stays planned.
    // DSY-1 published DSY01–DSY03 of 12: the design systems island is open (available), the design region's third; its map stays planned.
    // DSY-4 published DSY11–DSY12, the last of 12: the design systems island is complete; its map stays planned too.
    expect(subjectIslands.filter(i => i.status === 'available').map(i => i.id)).toEqual([]); // GEN-9 and AG-6 (batch 168) wrote the last two lessons of the plan
    expect(getIsland('design-systems')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // UX-1 published UX01–UX04 of 15, UX-2 UX05–UX09 and UX-3 UX10–UX12: the UX research island is open (available), the design region's last; its map stays planned.
    // UX-4 published UX13–UX15, the last of 15: the UX research island is complete, and with it the design region; its map stays planned too.
    expect(getIsland('ux-research')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // ML-7c published ML25, the last of 25: the machine-learning island is complete in the ai region; its map stays planned.
    expect(getIsland('machine-learning')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // DL-6d published DL25, the last of 25: the deep-learning island is complete in the ai region; its map stays planned.
    expect(getIsland('deep-learning')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('ai-engineering')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // CLD-1 published CLD01–CLD02 of 15: the cloud infrastructure island is open (available) in the systems region; its map stays planned.
    // CLD-6 published CLD15, the last of 15: the cloud infrastructure island is complete, and with it the systems region; its map stays planned too.
    expect(getIsland('cloud-infrastructure')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('ui-design')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('interaction-design')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('systems-analysis')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('information-systems')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // KUB-5 published KUB15, the last of 15: the Kubernetes and reliability island is complete; its map stays planned too.
    expect(getIsland('kubernetes-reliability')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // CICD-7 published CICD15, the last of 15: the DevOps and CI/CD island is complete; its map stays planned too.
    expect(getIsland('devops-cicd')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // DKR-6 published DKR15, the last of 15: the Docker containers island is complete; its map stays planned too.
    expect(getIsland('docker-containers')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // FE-1 published FE01–FE03 of 15: the frontend island was open (available) in the web region; FE-5 published FE15, the last
    // of 15: it is complete, and with it every island of the web region; its map stays planned.
    expect(getIsland('frontend')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(regionStatus('web')).toBe('complete');
    expect(getIsland('large-language-models')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('generative-ai')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('ai-agents')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // MOB-3 published MOB13, the last of 13: the mobile apps island is complete; its map stays planned too.
    expect(getIsland('mobile-apps')).toMatchObject({ status: 'complete', mapState: 'planned' });
    // RWD-3 published RWD12, the last of 12: the responsive design island is complete; its map stays planned too.
    expect(getIsland('responsive-design')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('web-foundations')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('network-servers')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('linux-systems')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('ai-foundations')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('programming-languages')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getIsland('networks')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(subjectIslands.filter(i => i.status === 'planned')).toEqual([]); // AG-1: − ai-agents, the last one; DL-1: − deep-learning (ai-agents is left); UX-1: − ux-research; FE-1 opened the frontend island; SA-1: − systems-analysis; MIS-1: − information-systems; UI-1: − ui-design; IXD-1a: − interaction-design; OPS-1: − ai-engineering; DSY-1: − design-systems; CLD-1: − cloud-infrastructure; ML-1: − machine-learning
    // UI-1: the design region has its first open island; its other three stay planned. IXD-1a: the second, interaction-design; two stay planned.
    // DSY-1: the third, design-systems; only ux-research stays planned. UX-1: the fourth, ux-research; none is planned. UX-4: all four are complete.
    expect(regionStatus('design')).toBe('complete');
    expect(islandsInRegion('design').filter(i => i.status === 'planned').map(i => i.id)).toEqual([]);
    // LNX-1: the systems region has its first open island.
    expect(regionStatus('sys')).toBe('complete'); // CLD-6: every island of the region is complete
    // WEB-1: the web region has its first open island; FE-5 completes it (checked above).
    // AG-1 published AG01, AG02 of 25: the AI agents island is open (available) in the ai region; its map stays planned.
    expect(getIsland('ai-agents')).toMatchObject({ status: 'complete', mapState: 'planned' });
    for (const island of subjectIslands) expect(island.entryPoints[0]?.target, island.id).toBe(`/curriculum#island-${island.id}`);
    expect(getIsland('databases')?.entryPoints.map(e => e.target)).toEqual(['/curriculum#island-databases', '/curriculum/database-concepts']);
    expect(DB_OPEN).toBeGreaterThan(0);
  });

  it('takes the planned islands from the planning data and keeps the existing islands as the map shows them', () => {
    for (const [id, island] of Object.entries(planning.islands))
      expect(getIsland(id), id).toMatchObject({ code: island.code, regionId: island.regionId, name: island.name, nameEn: island.nameEn, description: island.description });
    for (const island of [...mapIslands, labIsland, databaseIsland]) {
      expect(getIsland(island.id)?.name, island.id).toBe(island.name);
      expect(getIsland(island.id)?.theme, island.id).toEqual({ accent: island.accent, landmark: island.landmark });
    }
  });

  it('gives the curriculum the same three islands as before, then the database island (F.1a), PL (batch 1), CN (CN-1) and the later islands in region order (GEN-1 after LLM, DKR-1 between LNX and SRV, CICD-1 after SRV, KUB-1 after CICD, FE-1 after WEB, SA-1 after CN, MIS-1 after SA, UI-1 after GEN: the design region between ai and web, IXD-1a after UI, OPS-1 after GEN: the ai region\'s last open island, DSY-1 after IXD, CLD-1 between SRV and CICD, ML-1 between AIF and LLM, UX-1 between UI and IXD, DL-1 after ML)', () => {
    expect(curriculumIslands.map(i => i.id)).toEqual(['foundations', 'structures', 'algorithms', 'programming-languages', 'databases', 'networks', 'systems-analysis', 'information-systems', 'ai-foundations', 'machine-learning', 'deep-learning', 'large-language-models', 'generative-ai', 'ai-agents', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps', 'linux-systems', 'docker-containers', 'network-servers', 'cloud-infrastructure', 'devops-cicd', 'kubernetes-reliability']);
    expect(curriculumIslands.find(i => i.id === 'databases')).toMatchObject({ name: '資料庫應用島', englishName: 'Database Applications', summary: planning.islands.databases.description });
    expect(curriculumIslands.find(i => i.id === 'programming-languages')).toMatchObject({ name: planning.islands['programming-languages'].name, summary: planning.islands['programming-languages'].description });
    expect(curriculumIslands.slice(0, 3)).toEqual([
      { id: 'foundations', name: '基礎程式島', englishName: 'Programming Fundamentals', summary: '從第一支程式到遞迴與複雜度：變數、輸入輸出、條件、迴圈、陣列、字串與函式。' },
      { id: 'structures', name: '資料結構島', englishName: 'Data Structures', summary: '資料怎麼放，決定程式能多快：陣列、鏈結串列、堆疊、佇列、雜湊、樹、堆積與圖。' },
      { id: 'algorithms', name: '演算法島', englishName: 'Algorithms', summary: '從分析到設計：搜尋、排序、雙指標、遞迴、貪心、圖論與動態規劃，最後對應 APCS 實作題型。' },
    ]);
  });

  it('catches a lesson filed under the island of a shorter prefix', () => {
    const moved = ALL.map(l => l.lessonId === 'DB01' ? { ...l, islandId: 'structures' } : l);
    expect(validateWorld(world, moved).join('\n')).toMatch(/DB01: prefix DB belongs to databases, not structures/);
    const dl = ALL.map(l => l.lessonId === 'DL01' ? { ...l, lessonId: 'D21' } : l);
    expect(validateWorld(world, dl).join('\n')).toMatch(/deep-learning: lessons must be DL01..DL25/);
  });

  it('catches wrong counts, duplicate codes, a numbered lab island and a status its lessons contradict', () => {
    const fewer = clone(); fewer.islands = fewer.islands.filter(i => i.id !== 'ai-agents');
    expect(validateWorld(fewer, ALL).join('\n')).toMatch(/subject islands must use each lesson prefix once/);
    expect(validateWorld(fewer, ALL).join('\n')).toMatch(/AG01: prefix AG belongs to undefined, not ai-agents/);
    const dup = clone(); dup.islands.find(i => i.id === 'databases')!.code = 'DS';
    expect(validateWorld(dup, ALL).join('\n')).toMatch(/island code: duplicate DS/);
    const numbered = clone(); numbered.islands.find(i => i.kind === 'tool')!.order = 9;
    expect(validateWorld(numbered, ALL).join('\n')).toMatch(/labs: a tool island has no region, order, prefix or lessons/);
    // One lesson of it still an outline (AG-6 wrote the last one).
    const unfinished = ALL.map(l => l.lessonId === 'AG25' ? { ...l, lessonStatus: 'planned' as const } : l);
    expect(validateWorld(world, unfinished).join('\n')).toMatch(/ai-agents: status is complete but its lessons make it available/);
    // An island with no written lesson is planned, whatever its record says (AG-1 opened the last real one).
    const outlines = ALL.map(l => l.islandId === 'ai-agents' ? { ...l, lessonStatus: 'planned' as const } : l);
    expect(validateWorld(world, outlines).join('\n')).toMatch(/ai-agents: status is complete but its lessons make it planned/);
    const db = clone(); db.islands.find(i => i.id === 'databases')!.status = 'available';
    expect(validateWorld(db, ALL).join('\n')).toMatch(/databases: status is available but its lessons make it complete/);
    const count = clone(); count.islands.find(i => i.id === 'machine-learning')!.lessonCount = 20;
    expect(validateWorld(count, ALL).join('\n')).toMatch(/machine-learning: lessons must be ML01..ML20 in order/);
    expect(validateWorld(count, ALL).join('\n')).toMatch(new RegExp(`the islands declare ${DECLARED - 5} lessons, the catalog holds ${DECLARED}`));
  });

  it('orders regions by their declared order, never by their ID (multi-archipelago v2)', () => {
    expect(orderedRegions.map(r => r.order)).toEqual([...orderedRegions.map(r => r.order)].sort((a, b) => a - b));
    expect(catalogLessons[0].lessonId).toBe('F01');
    const swapped = clone(); swapped.regions.find(r => r.id === 'ai')!.order = 1;
    expect(validateWorld(swapped, ALL).join('\n')).toMatch(/region order: duplicate 1/);
    const zero = clone(); zero.regions[0].order = 0;
    expect(validateWorld(zero, ALL).join('\n')).toMatch(/cs: order must be a positive integer/);
    const missing = clone(); missing.regions = missing.regions.filter(r => r.id !== 'ai');
    expect(validateWorld(missing, ALL).join('\n')).toMatch(/expected one entry per region/);
  });

  it('derives a region\'s status from its islands', () => {
    // MIS-5 (2026-12-12): MIS20 was the cs region's last planned lesson, so it is complete, the second after the web region.
    expect(regionStatus('cs')).toBe('complete');
    // AIF-1 (2026-11-22): the AI foundations island opened, so the AI region is available; the design region was all
    // outlines (planned) until UI-1 opened its UI design island: available, with three islands still planned.
    // GEN20 and AG25 (batch 168) were its last planned lessons: it is complete, and so is every region.
    expect(regionStatus('ai')).toBe('complete');
    // UX-4 (2026-12-14): UX13–UX15 were the design region's last planned lessons, so it is complete too.
    expect(regionStatus('design')).toBe('complete');
    // UI-5: UI 設計島 is complete; the region stays available, its three other islands planned. IXD-1a: 互動設計島 opens
    // (available), the other two stay planned. IXD-4: 互動設計島 is complete too; the region stays available (UX and DSY planned).
    // DSY-1: 設計系統島 opens (available); UX stays planned. DSY-4: 設計系統島 is complete too; UX alone keeps the region available.
    // UX-1: UX 研究島 opens (4 of 15; UX-2: 9; UX-3: 12; UX-4: 15): the region is complete.
    expect(islandsInRegion('design').map(i => i.status)).toEqual(['complete', 'complete', 'complete', 'complete']);
    // No region is all outlines now; the rule still says planned for one whose islands are all planned.
    for (const r of orderedRegions) expect(regionStatus(r.id), r.id).toBe(islandsInRegion(r.id).every(i => i.status === 'planned') ? 'planned' : islandsInRegion(r.id).every(i => i.status === 'complete') ? 'complete' : 'available');
  });

  it('checks navigation groups: whole islands of their own region, each in one group at most', () => {
    const ok = clone(); ok.regions.find(r => r.id === 'ai')!.groups = [{ id: 'core', label: '原理', islandIds: ['ai-foundations', 'machine-learning'] }];
    expect(validateWorld(ok, ALL)).toEqual([]);
    const cross = clone(); cross.regions.find(r => r.id === 'ai')!.groups = [{ id: 'core', label: '原理', islandIds: ['foundations'] }];
    expect(validateWorld(cross, ALL).join('\n')).toMatch(/ai\/core: foundations belongs to cs, not ai/);
    const twice = clone(); twice.regions.find(r => r.id === 'ai')!.groups = [
      { id: 'a', label: 'A', islandIds: ['ai-agents'] }, { id: 'b', label: 'B', islandIds: ['ai-agents'] }];
    expect(validateWorld(twice, ALL).join('\n')).toMatch(/ai\/b: ai-agents is in more than one group/);
    const unknown = clone(); unknown.regions.find(r => r.id === 'ai')!.groups = [{ id: 'Bad Id', label: '', islandIds: ['nowhere'] }];
    const problems = validateWorld(unknown, ALL).join('\n');
    expect(problems).toMatch(/group id is not kebab-case/);
    expect(problems).toMatch(/empty label/);
    expect(problems).toMatch(/unknown subject island nowhere/);
  });
});
