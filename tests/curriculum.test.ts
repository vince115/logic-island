import planning from '../src/content/world/planning-data.json';
import { afterAll, describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { curriculum, lessons } from '../src/content/curriculum';
import { UNITS } from '../src/content/curriculum/units';
import { AG_SHAPES, CICD_SHAPES, DL_PROGRAMS_ONLY, DL_SHAPES, DSY_SHAPES, GEN_ELSEWHERE, GEN_SHAPES, LLM_ON_ML, LLM_RENAMED, IXD_SHAPES, KUB_SHAPES, MIS_SHAPES, ML_SHAPES, SA_SHAPES, UI_SHAPES, UX_SHAPES } from '../src/content/curriculum/lessons';
import { DATABASE_VISUALIZATIONS, branchTaken, hasCapability, validateContent, validateCurriculum, type Curriculum, type LessonId, type LessonMeta, type VisualizationConfig } from '../src/content/curriculum/schema';
import { validateEach } from './support/validate-lessons';

// Phase E.1: the 60-lesson curriculum and the rules every lesson keeps (src/content/curriculum/schema.ts).
// A copy for tests that change some lessons: only the lessons named are new objects, the rest are the originals, whose checks
// are remembered (schema.ts checkedContents). A copy of everything made each of these tests check the whole catalogue again,
// up to three times over, and that reached the 5 s limit in CI at 398 lessons (2026-12-12).
const clone = (...changed: LessonId[]): Curriculum => {
  const contents = { ...curriculum.contents };
  for (const id of changed) if (contents[id]) contents[id] = structuredClone(contents[id]);
  return { ...curriculum, contents, lessons: curriculum.lessons.map(l => changed.includes(l.lessonId) ? structuredClone(l) : l) };
};
// No test may change an original through a copy that shares it.
const before = JSON.stringify(curriculum);
afterAll(() => { expect(JSON.stringify(curriculum) === before, 'a test changed the published curriculum').toBe(true); });
/** Complete so far: E.1 wrote F01..F05, E.2 the rest of the foundations island, E.3 the structures island, E.4 the algorithms island. */
const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`);
const ALGORITHMS_DONE = 20;
/** Phase F.1a: the database island's written lessons (the rest of its 20 are planned in src/content/world). */
const DATABASES_DONE = lessons.filter(l => l.islandId === 'databases').length;
/** 2026-11-20 (course production): the programming-languages island's written lessons, PL01 onwards, before databases. */
const PL_DONE = lessons.filter(l => l.islandId === 'programming-languages').length;
// CN-1 (2026-11-22): the computer-networks island is written in batches with the network-protocol capability.
const NETWORKS_DONE = lessons.filter(l => l.islandId === 'networks').length;
// CN-3 to CN-5: the networks island's lessons whose outcome is code (sockets, a REST client, WebSocket, the capstone service) are program lessons.
const NETWORK_PROGRAMS = ['CN11', 'CN14', 'CN16', 'CN20'].filter(id => lessons.some(l => l.lessonId === id));
// AIF-1 (2026-11-22): the AI foundations island is written in batches with the python-code capability.
const AIF_DONE = lessons.filter(l => l.islandId === 'ai-foundations').length;
// LNX-1 (2026-11-22): the Linux systems island is written in batches with the terminal capability.
const LNX_DONE = lessons.filter(l => l.islandId === 'linux-systems').length;
// SRV-1 (2026-11-22): the network and servers island is written in batches on the terminal capability.
const SRV_DONE = lessons.filter(l => l.islandId === 'network-servers').length;
// DKR-1 (2026-11-23): the docker-containers island is written in batches on the terminal capability, between the Linux and server islands.
const DKR_DONE = lessons.filter(l => l.islandId === 'docker-containers').length;
// LLM-1 (2026-11-22): the large-language-models island is written in batches with the llm-explorer capability.
const LLM_DONE = lessons.filter(l => l.islandId === 'large-language-models').length;
// GEN-1 (2026-11-23): the generative-ai island is written in batches with the llm-explorer capability, after large-language-models.
const GEN_DONE = lessons.filter(l => l.islandId === 'generative-ai').length;
const AG_DONE = lessons.filter(l => l.islandId === 'ai-agents').length;
// UI-1 (2026-12-06): the ui-design island (UI 設計島, the design region's first) is written in batches on web-code's design
// panel (W15, W16 checks, the W18 panel), after generative-ai in the world's order.
// OPS-1 (2026-12-09): the ai-engineering island opens with OPS01–OPS04; OPS-2 (2026-12-15): OPS05, after DL08; OPS-3 (2026-12-16): OPS06; OPS-4 (2026-12-16): OPS07; OPS-5 (2026-12-16): OPS08; OPS-6 (2026-12-16): OPS09; OPS-7 (2026-12-16): OPS10; OPS-8 (2026-12-16): OPS11; OPS-9 (2026-12-16): OPS12; OPS-10 (2026-12-16): OPS13; OPS-11 (2026-12-16): OPS14.
/** ML-1 (2026-12-11): the machine-learning island joins with ML01–ML04. */
const ML_DONE = lessons.filter(l => l.islandId === 'machine-learning').length;
/** DL-1 (2026-12-14): the deep-learning island joins with DL01–DL03. */
const DL_DONE = lessons.filter(l => l.islandId === 'deep-learning').length;
const OPS_DONE = lessons.filter(l => l.islandId === 'ai-engineering').length;
// CLD-1 (2026-12-09): the cloud-infrastructure island opens with CLD01–CLD02 (case-analysis), between network-servers and devops-cicd.
// CLD-2: CLD03 (terminal on E41), CLD04 (network-protocol) and CLD05 (case-analysis).
const CLD_DONE = lessons.filter(l => l.islandId === 'cloud-infrastructure').length;
const UI_DONE = lessons.filter(l => l.islandId === 'ui-design').length;
// IXD-1a (2026-12-07): the interaction-design island (互動設計島) is written in batches on the same panel with case-analysis
// beside it, after ui-design in the world's order (the design region: UI, UX, IXD, DSY; UX opened in UX-1).
const IXD_DONE = lessons.filter(l => l.islandId === 'interaction-design').length;
// UX-1 (2026-12-11): the ux-research island (UX 研究島) opens with UX01–UX04 on case-analysis, between ui-design and interaction-design.
// UX-2 (2026-12-11): + UX05–UX09, case-analysis alone.
// UX-3 (2026-12-14): + UX10–UX12; UX10 (site maps, MD7) and UX12 (BPMN) also model-diagram.
// UX-4 (2026-12-14): + UX13 (with web-code pages), UX14 and UX15 (the capstone: challenge-stages, with diagrams).
const UX_DONE = lessons.filter(l => l.islandId === 'ux-research').length;
const DSY_DONE = lessons.filter(l => l.islandId === 'design-systems').length;
// WEB-1 (2026-11-23): the web foundations island is written in batches with the web-code capability; in the world's order it comes before the systems islands.
const WEB_DONE = lessons.filter(l => l.islandId === 'web-foundations').length;
// FE-1: the frontend island's written lessons (FE01–FE03 so far), taught on web-code pages.
const FE_DONE = lessons.filter(l => l.islandId === 'frontend').length;
// RWD-1 (2026-11-23): the responsive design island, the second one written with the web-code capability.
const RWD_DONE = lessons.filter(l => l.islandId === 'responsive-design').length;
// MOB-1 (2026-11-23): the mobile apps island, the third one written with the web-code capability.
const MOB_DONE = lessons.filter(l => l.islandId === 'mobile-apps').length;
// CICD-1 (2026-11-23): the devops-cicd island is written in batches with the devops-explorer capability (and the terminal), after the server island.
const CICD_DONE = lessons.filter(l => l.islandId === 'devops-cicd').length;
// KUB-1 (2026-11-24): the kubernetes-reliability island is written in batches on the terminal with a simulated cluster (kubectl), after the DevOps island.
const KUB_DONE = lessons.filter(l => l.islandId === 'kubernetes-reliability').length;
// SA-1 (2026-12-04): the systems-analysis island is written in batches with the case-analysis capability, after networks.
const SA_DONE = lessons.filter(l => l.islandId === 'systems-analysis').length;
// MIS-1 (2026-12-04): the information-systems island is written in batches on the same case-analysis capability, after systems-analysis.
const MIS_DONE = lessons.filter(l => l.islandId === 'information-systems').length;
const COMPLETE = [...ids('F', 20), ...ids('D', 20), ...ids('A', ALGORITHMS_DONE), ...ids('PL', PL_DONE), ...ids('DB', DATABASES_DONE), ...ids('CN', NETWORKS_DONE), ...ids('SA', SA_DONE), ...ids('MIS', MIS_DONE), ...ids('AIF', AIF_DONE), ...ids('ML', ML_DONE), ...ids('DL', DL_DONE), ...ids('LLM', LLM_DONE), ...ids('GEN', GEN_DONE), ...ids('AG', AG_DONE), ...ids('OPS', OPS_DONE), ...ids('UI', UI_DONE), ...ids('UX', UX_DONE), ...ids('IXD', IXD_DONE), ...ids('DSY', DSY_DONE), ...ids('WEB', WEB_DONE), ...ids('FE', FE_DONE), ...ids('RWD', RWD_DONE), ...ids('MOB', MOB_DONE), ...ids('LNX', LNX_DONE), ...ids('DKR', DKR_DONE), ...ids('SRV', SRV_DONE), ...ids('CLD', CLD_DONE), ...ids('CICD', CICD_DONE), ...ids('KUB', KUB_DONE)];
// F.1b: lessons are told apart by the capabilities they declare, never by a missing field.
// SA-2c (2026-12-11): SA08 adds program-code to its class diagrams (the product owner's decision, SA0 §14.1a, 1): the one program lesson of its island.
// SA-3: SA10 (the state machine as a program) and SA11 (the refactoring exercise) pair the two capabilities the same way.
// SA-4: so does SA13 (the patterns in code); SA16 (testing) pairs program-code with case-analysis. SA-5: so does SA19 (maintenance).
const SA_PROGRAMS = ['SA08', 'SA10', 'SA11', 'SA13', 'SA16', 'SA19'].filter(id => lessons.some(l => l.lessonId === id));
const programLessons = lessons.filter(l => hasCapability(l, 'program-code'));
type TraceConfig = Extract<VisualizationConfig, { steps: unknown }>;
const lesson = (c: Curriculum, id: string) => {
  const found = c.lessons.find(l => l.lessonId === id) as LessonMeta;
  if (lessons.includes(found)) throw new Error(`clone() was not asked for ${id}`);
  return found;
};


// UNIT-ONCE: the one place where the whole curriculum is validated: every lesson on its own, and then all of them together.
validateEach(lessons);
/** What each call of validateCurriculum in a source is given, up to the bracket that closes it. */
const givenTo = (source: string) => source.split(/\bvalidateCurriculum\(/).slice(1).map(rest => { let open = 1, end = 0; while (end < rest.length && open) { if (rest[end] === '(') open++; if (rest[end] === ')') open--; end++; } return rest.slice(0, end - 1); });
/** The published curriculum with all its contents: as it is, with other lessons only, or with its contents spread. A call that names the contents it needs, in whatever way, is fine. */
const isWhole = (given: string) => given.trim() === 'curriculum' || given.includes('...curriculum.contents') || (/\.\.\.curriculum\b(?!\.)/.test(given) && !/\bcontents\b/.test(given.replaceAll('curriculum.contents', '')));
describe('the whole curriculum is validated here only', () => {
  it.each([
    ['validateCurriculum(curriculum)', true], ['validateCurriculum({ ...curriculum, lessons: [...lessons, meta] })', true], ['validateCurriculum({ ...curriculum, lessons: lessons.map(l => ({ ...l })) }).filter(p => contents[p])', true],
    ['validateCurriculum({ ...curriculum, contents: { ...curriculum.contents, F01: content } })', true],
    ['validateCurriculum({ ...curriculum, contents: {} })', false], ['validateCurriculum({ ...curriculum, lessons: [...all], contents })', false], ['validateCurriculum({ ...curriculum, lessons: [f01], contents: { F01: curriculum.contents.F01 } })', false],
    ['validateCurriculum({ ...curriculum, lessons: own, contents: contentsOf(own) })', false], ['validateCurriculum(small)', false],
  ])('%s: %s', (source, whole) => { expect(givenTo(source).map(isWhole)).toEqual([whole]); });
  it('no other test file does so (support/validate-lessons.ts says what to use)', () => {
    const calls = readdirSync('tests').filter(f => /\.test\.tsx?$/.test(f) && f !== 'curriculum.test.ts').flatMap(f => givenTo(readFileSync(`tests/${f}`, 'utf8')).map(given => ({ f, given })));
    expect(calls.length).toBeGreaterThan(0); // the pattern still finds the calls there are
    expect(calls.filter(c => isWhole(c.given)).map(c => c.f)).toEqual([]);
  });
});

describe('curriculum (E.1)', () => {
  it('passes every rule', () => {
    expect(validateCurriculum(curriculum)).toEqual([]);
  });

  it('has the 60 lessons of F, D and A (20 each) and the written database lessons, with unique IDs and slugs', () => {
    for (const island of ['foundations', 'structures', 'algorithms']) expect(lessons.filter(l => l.islandId === island), island).toHaveLength(20);
    expect(programLessons).toHaveLength(60 + PL_DONE + NETWORK_PROGRAMS.length + SA_PROGRAMS.length);
    expect(PL_DONE).toBeGreaterThanOrEqual(5);
    expect(lessons.filter(l => l.islandId === 'programming-languages').map(l => l.lessonId)).toEqual(ids('PL', PL_DONE));
    expect(DATABASES_DONE).toBeGreaterThan(0);
    expect(lessons.filter(l => l.islandId === 'databases').map(l => l.lessonId)).toEqual(ids('DB', DATABASES_DONE));
    expect(NETWORKS_DONE).toBeGreaterThanOrEqual(5);
    expect(lessons.filter(l => l.islandId === 'networks').map(l => l.lessonId)).toEqual(ids('CN', NETWORKS_DONE));
    expect(SA_DONE).toBe(20); // SA-1: SA01–SA05; SA-2a: + SA06; SA-2b: + SA07; SA-2c: + SA08–SA09; SA-3: + SA10–SA11; SA-4: + SA12–SA16; SA-5: + SA17–SA19; SA-6: + SA20 (complete)
    expect(lessons.filter(l => l.islandId === 'systems-analysis').map(l => l.lessonId)).toEqual(ids('SA', SA_DONE));
    expect(MIS_DONE).toBeGreaterThanOrEqual(5); // MIS-1: MIS01–MIS03; MIS-2: + MIS04–MIS05
    expect(lessons.filter(l => l.islandId === 'information-systems').map(l => l.lessonId)).toEqual(ids('MIS', MIS_DONE));
    expect(AIF_DONE).toBeGreaterThanOrEqual(5);
    expect(lessons.filter(l => l.islandId === 'ai-foundations').map(l => l.lessonId)).toEqual(ids('AIF', AIF_DONE));
    expect(LNX_DONE).toBeGreaterThanOrEqual(4);
    expect(lessons.filter(l => l.islandId === 'linux-systems').map(l => l.lessonId)).toEqual(ids('LNX', LNX_DONE));
    expect(SRV_DONE).toBeGreaterThanOrEqual(3);
    expect(lessons.filter(l => l.islandId === 'network-servers').map(l => l.lessonId)).toEqual(ids('SRV', SRV_DONE));
    expect(DKR_DONE).toBeGreaterThanOrEqual(4);
    expect(lessons.filter(l => l.islandId === 'docker-containers').map(l => l.lessonId)).toEqual(ids('DKR', DKR_DONE));
    expect(LLM_DONE).toBe(25); // LLM-1: LLM01–LLM03; LLM-2a: LLM04, LLM05; LLM-2b: LLM06, LLM07; LLM-2c: LLM08, LLM09; LLM-3a: LLM10, LLM11; LLM-3b: LLM12, LLM13; LLM-3c: LLM14, LLM15; LLM-3d: LLM16, LLM17; LLM-3e: LLM18, LLM19; LLM-3f: LLM20; LLM-4a: LLM21; LLM-4b: LLM22, LLM23; LLM-4c: LLM24; LLM-4d: the capstone LLM25, the island's last
    expect(lessons.filter(l => l.islandId === 'large-language-models').map(l => l.lessonId)).toEqual(ids('LLM', LLM_DONE));
    expect(GEN_DONE).toBeGreaterThanOrEqual(20); // GEN-1: GEN01–GEN02; GEN-2: GEN03–GEN05; GEN-3: GEN06–GEN08; GEN-4: GEN09–GEN12; GEN-7: GEN16; GEN-8: GEN17–GEN19; GEN-9: GEN20
    expect(lessons.filter(l => l.islandId === 'generative-ai').map(l => l.lessonId)).toEqual(ids('GEN', GEN_DONE));
    expect(AG_DONE).toBeGreaterThanOrEqual(25); // AG-1: AG01, AG02; AG-2: AG03–AG09; AG-3: AG10–AG14; AG-4: AG15–AG18; AG-5: AG19–AG24; AG-6: AG25
    expect(lessons.filter(l => l.islandId === 'ai-agents').map(l => l.lessonId)).toEqual(ids('AG', AG_DONE));
    expect(UI_DONE).toBe(15); // UI-1: UI01–UI04; UI-2a: + UI05–UI06; UI-2b: + UI07–UI09; UI-3: + UI10–UI11; UI-4: + UI12–UI14; UI-5: + UI15 (the island is complete)
    expect(lessons.filter(l => l.islandId === 'ui-design').map(l => l.lessonId)).toEqual(ids('UI', UI_DONE));
    expect(UX_DONE).toBe(15); // UX-1: UX01–UX04; UX-2: + UX05–UX09; UX-3: + UX10–UX12; UX-4: + UX13–UX15 (the island is complete)
    expect(lessons.filter(l => l.islandId === 'ux-research').map(l => l.lessonId)).toEqual(ids('UX', UX_DONE));
    expect(IXD_DONE).toBe(14); // IXD-1a: IXD01–IXD03; IXD-1b: + IXD04–IXD05; IXD-2: + IXD06–IXD10; IXD-3: + IXD11–IXD13; IXD-4: + IXD14 (the island is complete)
    expect(lessons.filter(l => l.islandId === 'interaction-design').map(l => l.lessonId)).toEqual(ids('IXD', IXD_DONE));
    expect(DSY_DONE).toBe(12); // DSY-1: DSY01–DSY03; DSY-2: + DSY04–DSY06; DSY-3: + DSY07–DSY10; DSY-4: + DSY11–DSY12 (the island is complete)
    expect(lessons.filter(l => l.islandId === 'design-systems').map(l => l.lessonId)).toEqual(ids('DSY', DSY_DONE));
    expect(WEB_DONE).toBeGreaterThanOrEqual(4);
    expect(lessons.filter(l => l.islandId === 'web-foundations').map(l => l.lessonId)).toEqual(ids('WEB', WEB_DONE));
    expect(RWD_DONE).toBeGreaterThanOrEqual(4);
    expect(lessons.filter(l => l.islandId === 'responsive-design').map(l => l.lessonId)).toEqual(ids('RWD', RWD_DONE));
    expect(MOB_DONE).toBeGreaterThanOrEqual(4);
    expect(FE_DONE).toBeGreaterThanOrEqual(3);
    expect(lessons.filter(l => l.islandId === 'frontend').map(l => l.lessonId)).toEqual(ids('FE', FE_DONE));
    expect(lessons.filter(l => l.islandId === 'mobile-apps').map(l => l.lessonId)).toEqual(ids('MOB', MOB_DONE));
    expect(CICD_DONE).toBeGreaterThanOrEqual(1);
    expect(lessons.filter(l => l.islandId === 'devops-cicd').map(l => l.lessonId)).toEqual(ids('CICD', CICD_DONE));
    expect(ML_DONE).toBe(25); // ML-1: ML01–ML04; ML-2: ML05–ML07; ML-3: ML08–ML10; ML-4: ML11–ML13; ML-4b: ML14; ML-4c: ML15; ML-5a: ML16; ML-5b: ML17; ML-5c: ML18; ML-6a: ML19; ML-6b: ML20; ML-6c: ML21; ML-6d: ML22; ML-7a: ML23; ML-7b: ML24; ML-7c: ML25, the whole island
    expect(lessons.filter(l => l.islandId === 'machine-learning').map(l => l.lessonId)).toEqual(ids('ML', ML_DONE));
    expect(DL_DONE).toBe(25); // DL-1: DL01–DL03; DL-2: DL04–DL07; DL-3: DL08; DL-4a: DL09, DL10; DL-4b: DL11, DL12; DL-5a: DL13, DL14; DL-5b: DL15, DL16; DL-5c: DL17, DL18; DL-6a: DL19, DL20; DL-6b: DL21, DL22; DL-6c: DL23, DL24; DL-6d: DL25, the whole island
    expect(lessons.filter(l => l.islandId === 'deep-learning').map(l => l.lessonId)).toEqual(ids('DL', DL_DONE));
    expect(OPS_DONE).toBe(20); // OPS-1: OPS01–OPS04; OPS-2: OPS05; OPS-3: OPS06; OPS-4: OPS07; OPS-5: OPS08; OPS-6: OPS09; OPS-7: OPS10; OPS-8: OPS11; OPS-9: OPS12; OPS-10: OPS13; OPS-11: OPS14; OPS-12: OPS15; OPS-13: OPS16; OPS-14: OPS17; OPS-15: OPS18; OPS-16: OPS19; OPS-17: OPS20
    expect(lessons.filter(l => l.islandId === 'ai-engineering').map(l => l.lessonId)).toEqual(ids('OPS', OPS_DONE));
    expect(CLD_DONE).toBe(15); // CLD-1: CLD01–CLD02; CLD-2: CLD03 (terminal, E41), CLD04 (packet journey), CLD05; CLD-3a: CLD06, CLD07 (architecture-diagram); CLD-3b: CLD08; CLD-4: CLD09, CLD10 (terminal, E42); CLD-5: CLD11 (terminal, E43), CLD12, CLD13 (kpi-dashboard); CLD-6: CLD14 (architecture-diagram), CLD15 (the capstone: terminal, E44): the island is complete
    expect(lessons.filter(l => l.islandId === 'cloud-infrastructure').map(l => l.lessonId)).toEqual(ids('CLD', CLD_DONE));
    expect(KUB_DONE).toBe(15); // KUB-5: the capstone KUB15, the island complete
    expect(lessons.filter(l => l.islandId === 'kubernetes-reliability').map(l => l.lessonId)).toEqual(ids('KUB', KUB_DONE));
    expect(lessons).toHaveLength(60 + PL_DONE + DATABASES_DONE + NETWORKS_DONE + SA_DONE + MIS_DONE + AIF_DONE + ML_DONE + DL_DONE + LNX_DONE + DKR_DONE + SRV_DONE + CLD_DONE + CICD_DONE + KUB_DONE + LLM_DONE + GEN_DONE + AG_DONE + OPS_DONE + UI_DONE + UX_DONE + IXD_DONE + DSY_DONE + WEB_DONE + FE_DONE + RWD_DONE + MOB_DONE);
    expect(new Set(lessons.map(l => l.lessonId)).size).toBe(lessons.length);
    expect(new Set(lessons.map(l => l.slug)).size).toBe(lessons.length);
  });

  it('marks exactly the written lessons complete, the rest planned outlines with real objectives', () => {
    expect(lessons.filter(l => l.lessonStatus === 'complete').map(l => l.lessonId)).toEqual(COMPLETE);
    for (const l of lessons.filter(l => l.lessonStatus === 'planned')) {
      expect(l.version, l.lessonId).toBe('0.1.0');
      expect(l.learningObjectives.length, l.lessonId).toBeGreaterThanOrEqual(3);
      expect(l.summary.length, l.lessonId).toBeGreaterThan(15);
    }
  });

  it('every program lesson supports C++, Java and Python, and may add JavaScript after them (2026-11-02)', () => {
    for (const l of programLessons) expect([['C++', 'Java', 'Python'], ['C++', 'Java', 'Python', 'JavaScript']], l.lessonId).toContainEqual(l.supportedLanguages);
  });

  it('capabilities (F.1b): F, D and A are program-code; database lessons declare what they use; the blueprint\'s activity fits', () => {
    const blueprint = new Map(planning.plannedLessons.map(l => [l.lessonId, l.activity]));
    expect(programLessons.map(l => l.lessonId)).toEqual(lessons.filter(l => l.islandId !== 'databases' && l.islandId !== 'ai-foundations' && l.islandId !== 'machine-learning' && l.islandId !== 'deep-learning' && l.islandId !== 'linux-systems' && l.islandId !== 'network-servers' && l.islandId !== 'docker-containers' && l.islandId !== 'large-language-models' && l.islandId !== 'generative-ai' && l.islandId !== 'ai-agents' && l.islandId !== 'ai-engineering' && l.islandId !== 'cloud-infrastructure' && l.islandId !== 'web-foundations' && l.islandId !== 'responsive-design' && l.islandId !== 'mobile-apps' && l.islandId !== 'frontend' && l.islandId !== 'devops-cicd' && l.islandId !== 'kubernetes-reliability' && (l.islandId !== 'systems-analysis' || SA_PROGRAMS.includes(l.lessonId)) && l.islandId !== 'information-systems' && l.islandId !== 'ui-design' && l.islandId !== 'ux-research' && l.islandId !== 'interaction-design' && l.islandId !== 'design-systems' && (l.islandId !== 'networks' || NETWORK_PROGRAMS.includes(l.lessonId))).map(l => l.lessonId));
    // AIF-1: the AI foundations lessons are Python-only program lessons (python-code), never four-language ones.
    for (const l of lessons.filter(l => l.islandId === 'ai-foundations')) expect([l.capabilities, l.supportedLanguages, l.activity], l.lessonId).toEqual([['python-code'], ['Python'], undefined]);
    // WEB-1: the web lessons are pages in a sandboxed frame (web-code); the blueprint's unbuilt activities use them too (dom-explorer).
    // RWD-1: so are the responsive design lessons (the blueprint's simulators and playgrounds are the standalone labs).
    // FE-1: and the frontend lessons (pages whose script may be TypeScript).
    for (const l of lessons.filter(l => l.islandId === 'web-foundations' || l.islandId === 'responsive-design' || l.islandId === 'mobile-apps' || l.islandId === 'frontend')) {
      const kind = blueprint.get(l.lessonId);
      const expected = kind === 'challenge-stages' ? [['web-code', 'visualization'], 'challenge-stages', true] : [['web-code'], 'dom-explorer', true];
      expect([l.capabilities, l.activity, !!curriculum.contents[l.lessonId]?.webCode], l.lessonId).toEqual(expected);
    }
    // LNX-1: the Linux lessons are taught in the terminal capability's console (terminal-sim), with no program code.
    // LNX-4: LNX12 (SSH) is the blueprint's protocol-sequence, taught with a network-protocol scene of the SSH connection
    // beside its terminal machines (network-sequence, as the CN lessons).
    // SRV-1: the server lessons follow the same blueprint mapping (request-path and architecture-diagram pair terminal
    // machines with a network scene).
    // DKR-1: the Docker lessons follow dockerFromBlueprint's mapping (architecture-diagram and pipeline-diagram pair
    // terminal machines with a network scene; container-playground and case-study-board are terminal-sim).
    for (const l of lessons.filter(l => l.islandId === 'linux-systems' || l.islandId === 'network-servers' || l.islandId === 'docker-containers')) {
      // LNX-5: the capstone LNX15 is the blueprint's challenge-stages (terminal exercises inside a staged challenge).
      const kind = blueprint.get(l.lessonId);
      const expected = kind === 'protocol-sequence' || kind === 'request-path' || kind === 'architecture-diagram' || kind === 'pipeline-diagram' ? [['terminal', 'network-protocol'], 'network-sequence', true, true]
        : kind === 'challenge-stages' ? [['terminal', 'visualization'], 'challenge-stages', true, false]
        : [['terminal'], 'terminal-sim', true, false];
      expect([l.capabilities, l.activity, !!curriculum.contents[l.lessonId]?.terminal, !!curriculum.contents[l.lessonId]?.network], l.lessonId).toEqual(expected);
    }
    // CICD-1: the DevOps lessons follow cicdFromBlueprint's per-lesson table (CICD_SHAPES); CICD01 shows deployment
    // histories with the devops-explorer capability (deployment-simulator), with no terminal.
    for (const l of lessons.filter(l => l.islandId === 'devops-cicd')) {
      const shape = CICD_SHAPES[l.lessonId];
      expect([l.capabilities, l.activity, !!curriculum.contents[l.lessonId]?.devops], l.lessonId).toEqual([shape.capabilities, shape.activity, shape.capabilities.includes('devops-explorer')]);
    }
    // KUB-4: the devops-explorer is also on kubernetes-reliability's monitoring-dashboard lessons KUB12–KUB14; KUB-5: and on
    // the capstone KUB15 (D3, D5, D6); no other island declares it.
    // OPS-3: and the ai-engineering island's deployment patterns, OPS06 alone (deployment-simulator, like CICD10).
    expect(lessons.filter(l => hasCapability(l, 'devops-explorer') && l.islandId !== 'devops-cicd' && l.islandId !== 'kubernetes-reliability').map(l => l.lessonId)).toEqual(['GEN18', 'GEN20', 'OPS06', 'OPS08', 'OPS09', 'OPS11', 'OPS12', 'OPS13', 'OPS14', 'OPS18', 'OPS19', 'OPS20']);
    expect(lessons.filter(l => hasCapability(l, 'devops-explorer') && l.islandId === 'kubernetes-reliability').map(l => l.lessonId)).toEqual(['KUB12', 'KUB13', 'KUB14', 'KUB15']);
    // KUB-1: the Kubernetes lessons follow kubeFromBlueprint's per-lesson table (KUB_SHAPES); KUB01, KUB03 and KUB04 are
    // the terminal with a simulated cluster (terminal-sim), KUB02 pairs it with a network-protocol scene (network-sequence).
    // KUB-2: KUB05 and KUB06 are terminal-sim too, KUB07 is network-sequence like KUB02. KUB-3: KUB08–KUB10 are terminal-sim.
    // KUB-4: KUB11 is terminal-sim; KUB12 is monitoring-dashboard with the devops-explorer and the terminal (like CICD12),
    // KUB13 and KUB14 are monitoring-dashboard with the devops-explorer alone (like CICD11). KUB-5: the capstone KUB15 is
    // challenge-stages with the terminal, the devops-explorer and its six-stage visualization (like CICD15).
    expect([curriculum.contents.KUB15?.visualization?.kind, curriculum.contents.KUB15?.visualization?.kind === 'challenge-stages' && curriculum.contents.KUB15.visualization.stages.length]).toEqual(['challenge-stages', 6]);
    for (const l of lessons.filter(l => l.islandId === 'kubernetes-reliability')) {
      const shape = KUB_SHAPES[l.lessonId];
      expect([l.capabilities, l.activity, !!curriculum.contents[l.lessonId]?.terminal, !!curriculum.contents[l.lessonId]?.network, !!curriculum.contents[l.lessonId]?.devops], l.lessonId)
        .toEqual([shape.capabilities, shape.activity, shape.capabilities.includes('terminal'), shape.capabilities.includes('network-protocol'), shape.capabilities.includes('devops-explorer')]);
    }
    // SA-1: the systems-analysis lessons follow saFromBlueprint's per-lesson table (SA_SHAPES): case-analysis scenarios and
    // exercises, with no program code; SA01–SA03 are the case-analysis activity, SA04 and SA05 requirements-board. No other
    // island declares case-analysis. SA-2a: SA06 is uml-designer, with model-diagram's diagrams and exercises beside its
    // cases; it is the only lesson that declares model-diagram. SA-2b: SA07 is process-model, model-diagram alone (BPMN and
    // DFD, no case-analysis part); SA06 and SA07 are the lessons that declare model-diagram. SA-2c: so are SA08 and SA09
    // (uml-designer, class and sequence diagrams); SA08 also takes its row's optional program-code, in four languages.
    // SA-3: so does SA10 (activity and state diagrams); SA11, a program lesson, has both capabilities in its row.
    // SA-4: SA13 likewise; SA12 and SA15 (architecture and C4 diagrams) pair model-diagram with case-analysis as SA06 does;
    // SA14 is case-analysis first, with an activity diagram; SA16 is case-analysis with program-code, no diagrams.
    for (const l of lessons.filter(l => l.islandId === 'systems-analysis')) {
      const row = SA_SHAPES[l.lessonId], program = SA_PROGRAMS.includes(l.lessonId);
      const shape = { ...row, capabilities: program ? [...row.capabilities, ...row.optional ?? []] : row.capabilities };
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!curriculum.contents[l.lessonId]?.cases, !!curriculum.contents[l.lessonId]?.models], l.lessonId)
        .toEqual([shape.capabilities, shape.activity, program ? ['C++', 'Java', 'Python', 'JavaScript'] : [], shape.visualization, shape.capabilities.includes('case-analysis'), shape.capabilities.includes('model-diagram')]);
    }
    expect(SA_PROGRAMS).toEqual(['SA08', 'SA10', 'SA11', 'SA13', 'SA16', 'SA19']);
    expect(lessons.filter(l => l.islandId === 'systems-analysis' && !hasCapability(l, 'case-analysis')).map(l => l.lessonId)).toEqual(['SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA13']);
    // MIS-BPMN (1.1.0): MIS04 and MIS08 add BPMN diagrams beside their case exercises.
    // DSY-4: DSY11 (the contribution process in BPMN, process-model, with case exercises). UX-1: UX02 (the design process in BPMN), as MIS04.
    expect(lessons.filter(l => hasCapability(l, 'model-diagram')).map(l => l.lessonId)).toEqual(['SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA20', 'MIS04', 'MIS08', 'UX02', 'UX10', 'UX12', 'UX15', 'DSY11']);
    // MIS-1: the information-systems lessons follow misFromBlueprint's per-lesson table (MIS_SHAPES) the same way, all the
    // case-analysis activity; SA and MIS are the only islands that declare case-analysis.
    for (const l of lessons.filter(l => l.islandId === 'information-systems')) {
      const shape = MIS_SHAPES[l.lessonId];
      // MIS-4b: MIS11 is the one row on the database island's sql and er-diagram (sql-playground, MIS0 §9.1a item 2): it has
      // SQL and ER content and no cases; every other row is case-analysis with cases.
      const content = curriculum.contents[l.lessonId];
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!content?.cases, !!content?.sql, !!content?.er], l.lessonId)
        .toEqual([shape.capabilities, shape.activity, [], shape.visualization, shape.capabilities.includes('case-analysis'), shape.capabilities.includes('sql'), shape.capabilities.includes('er-diagram')]);
      // MIS-3: MIS07 and MIS09 are the kpi-dashboard activity on the same capability (their dashboards, CA8). MIS-4b: and MIS12.
      expect(shape.activity, l.lessonId).toBe(['MIS07', 'MIS09', 'MIS12'].includes(l.lessonId) ? 'kpi-dashboard' : l.lessonId === 'MIS11' ? 'sql-playground' : l.lessonId === 'MIS20' ? 'challenge-stages' : 'case-analysis'); // MIS-5: the capstone
    }
    // UI-1: the UI design lessons follow uiFromBlueprint's per-lesson table (UI_SHAPES): web-code design pages, with no program
    // code; UI01–UI03 add their † case-analysis exercises (the owner-approved pairing), so case-analysis is SA's, MIS's and
    // those three. UI-3: + UI11's † case exercises; UI10 is the other way round, a case-analysis lesson (CA4's contrast
    // query) with a † web-code page, so it is paired too. UI-4: + UI14's † case exercises (UI12 and UI13 have none). UI-5: + UI15's (the capstone: challenge-stages, web-code with visualization, then its † case-analysis). A lesson declares its row's capabilities, then its † ones when it has
    // them; it has web-code content exactly when it declares web-code, and case content exactly when it declares case-analysis.
    for (const l of lessons.filter(l => l.islandId === 'ui-design')) {
      const shape = UI_SHAPES[l.lessonId], paired = l.capabilities.length > shape.capabilities.length;
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!curriculum.contents[l.lessonId]?.webCode, !!curriculum.contents[l.lessonId]?.cases], l.lessonId)
        .toEqual([paired ? [...shape.capabilities, ...shape.optional!] : shape.capabilities, shape.activity, [], shape.visualization, hasCapability(l, 'web-code'), hasCapability(l, 'case-analysis')]);
    }
    // The paired UI lessons, and the one that is case-analysis first.
    expect(lessons.filter(l => l.islandId === 'ui-design' && l.capabilities.length > UI_SHAPES[l.lessonId].capabilities.length).map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15']);
    expect(lessons.filter(l => l.islandId === 'ui-design' && l.capabilities[0] !== 'web-code').map(l => [l.lessonId, l.capabilities[0], l.activity])).toEqual([['UI10', 'case-analysis', 'case-analysis']]);
    // UX-1: the UX research lessons follow uxFromBlueprint's per-lesson table (UX_SHAPES): case-analysis, with no page and no
    // program code; UX02 and UX12 (BPMN) and UX10 (site maps) add model-diagram and keep the case-analysis activity, as MIS04 does.
    // UX-4: UX13 adds web-code pages (case-analysis first, as IXD08); UX15, the capstone, is challenge-stages with diagrams, as SA20.
    for (const l of lessons.filter(l => l.islandId === 'ux-research')) {
      const shape = UX_SHAPES[l.lessonId], content = curriculum.contents[l.lessonId];
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!content?.cases, !!content?.models, !!content?.webCode], l.lessonId)
        .toEqual([shape.capabilities, l.lessonId === 'UX15' ? 'challenge-stages' : 'case-analysis', [], l.lessonId === 'UX15' ? 'challenge-stages' : 'none', true, ['UX02', 'UX10', 'UX12', 'UX15'].includes(l.lessonId), l.lessonId === 'UX13']);
    }
    // IXD-1a: the interaction design lessons follow ixdFromBlueprint's per-lesson table (IXD_SHAPES): both capabilities are
    // each lesson's own (no †), so a lesson declares its row's capabilities and has the content of both; IXD03 is
    // case-analysis first, the others web-code first. IXD-2: IXD08 (POUR and WCAG) is case-analysis first too, as its row says.
    // IXD-3: so are IXD12 (prototype testing and iteration) and IXD13 (UX writing and microcopy); IXD11 is web-code first.
    // IXD-4: the capstone IXD14 declares its row's three capabilities, each its own (web-code first, case-analysis, visualization).
    for (const l of lessons.filter(l => l.islandId === 'interaction-design')) {
      const shape = IXD_SHAPES[l.lessonId];
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!curriculum.contents[l.lessonId]?.webCode, !!curriculum.contents[l.lessonId]?.cases], l.lessonId)
        .toEqual([shape.capabilities, shape.activity, [], shape.visualization, true, true]);
    }
    expect(lessons.filter(l => l.islandId === 'interaction-design' && l.capabilities[0] !== 'web-code').map(l => [l.lessonId, l.capabilities[0], l.activity])).toEqual([['IXD03', 'case-analysis', 'case-analysis'], ['IXD08', 'case-analysis', 'case-analysis'],
      ['IXD12', 'case-analysis', 'case-analysis'], ['IXD13', 'case-analysis', 'case-analysis']]);
    // DSY-1: the design systems lessons follow dsyFromBlueprint's per-lesson table (DSY_SHAPES), each capability its own as
    // IXD's: DSY01 is case-analysis first with two fixed pages beside it, DSY02 and DSY03 web-code first with case exercises.
    // DSY-2: DSY04 and DSY05 web-code first, DSY06 case-analysis first with a fixed page (W5). DSY-3: DSY08 as DSY06; DSY09 is case-analysis alone.
    // DSY-4: DSY11 is model-diagram with case exercises (no page); DSY12, the capstone, declares its row's three capabilities.
    for (const l of lessons.filter(l => l.islandId === 'design-systems')) {
      const shape = DSY_SHAPES[l.lessonId as keyof typeof DSY_SHAPES];
      expect([l.capabilities, l.activity, l.supportedLanguages, l.visualizationType, !!curriculum.contents[l.lessonId]?.webCode, !!curriculum.contents[l.lessonId]?.cases], l.lessonId)
        .toEqual([shape.capabilities, shape.activity, [], shape.visualization, shape.capabilities.includes('web-code'), true]);
    }
    expect(lessons.filter(l => l.islandId === 'design-systems' && l.capabilities[0] !== 'web-code').map(l => [l.lessonId, l.capabilities[0], l.activity])).toEqual([['DSY01', 'case-analysis', 'case-analysis'], ['DSY06', 'case-analysis', 'case-analysis'], ['DSY08', 'case-analysis', 'case-analysis'], ['DSY09', 'case-analysis', 'case-analysis'], ['DSY11', 'model-diagram', 'process-model']]);
    // SA-2b: SA07 (model-diagram alone) is written without case-analysis; SA-2c: so are SA08 (with program-code) and SA09. SA-3: SA10 and SA11 (both with program-code). SA-4: SA13 (with program-code).
    // MIS-4b: MIS11 is the information-systems island's one SQL lesson (sql and er-diagram, MIS0 §9.1a item 2), not case-analysis.
    expect(lessons.filter(l => hasCapability(l, 'case-analysis')).map(l => l.lessonId)).toEqual([...ids('SA', SA_DONE).filter(id => !['SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA13'].includes(id)), ...ids('MIS', MIS_DONE).filter(id => id !== 'MIS11'), 'GEN19', 'UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15', ...ids('UX', UX_DONE), ...ids('IXD', IXD_DONE), ...ids('DSY', DSY_DONE), 'CLD01', 'CLD02', 'CLD05', 'CLD06', 'CLD08', 'CLD12', 'CLD13']); // CLD-1: CLD01–CLD02; CLD-2: CLD05 (CLD03 is terminal, CLD04 network-protocol); CLD-3a: CLD06 (CLD07 is architecture-diagram)
    // LLM-1: the language-model lessons are taught with the llm-explorer capability (its explorer is the blueprint's
    // activity), with Python beside it only where the blueprint's exercise is code-python; no other lesson declares it.
    // GEN-1: the generative-ai lessons follow the same mapping (GEN02's exercise is code-python).
    const exerciseType = new Map(planning.plannedLessons.map(l => [l.lessonId, l.exerciseType]));
    // GEN-2: the lessons of GEN_SHAPES are taught with the ml-explorer capability instead (the generative engines).
    for (const l of lessons.filter(l => GEN_SHAPES[l.lessonId])) {
      // GEN-7: GEN16 alone has programs beside its explorers, as its blueprint's exercise says.
      const python = GEN_SHAPES[l.lessonId].python;
      expect([l.capabilities, l.activity, l.supportedLanguages, !!curriculum.contents[l.lessonId]?.ml], l.lessonId).toEqual([[...python ? ['python-code'] : [], 'ml-explorer'], blueprint.get(l.lessonId), python ? ['Python'] : [], true]);
    }
    expect(Object.keys(GEN_SHAPES).filter(id => GEN_SHAPES[id].python)).toEqual(['GEN16']); expect(exerciseType.get('GEN16')).toBe('code-python');
    // AG-1: the agent lessons follow AG_SHAPES the same way: the agent explorer in every one that has no `on`, with the blueprint's own activity.
    expect(Object.keys(AG_SHAPES)).toEqual(ids('AG', AG_DONE));
    for (const l of lessons.filter(l => l.islandId === 'ai-agents' && !AG_SHAPES[l.lessonId].on)) {
      const python = AG_SHAPES[l.lessonId].python; expect(!!python, l.lessonId).toBe(exerciseType.get(l.lessonId) === 'code-python');
      expect([l.capabilities, l.activity, l.supportedLanguages, !!curriculum.contents[l.lessonId]?.agents], l.lessonId).toEqual([[...python ? ['python-code'] : [], 'agent-explorer', ...l.activity === 'challenge-stages' ? ['visualization'] : []], blueprint.get(l.lessonId), python ? ['Python'] : [], true]);
    }
    expect(lessons.filter(l => hasCapability(l, 'agent-explorer')).map(l => l.lessonId)).toEqual(ids('AG', AG_DONE).filter(id => !AG_SHAPES[id].on));
    for (const l of lessons.filter(l => (l.islandId === 'large-language-models' || l.islandId === 'generative-ai') && !GEN_SHAPES[l.lessonId] && !GEN_ELSEWHERE[l.lessonId] && !LLM_ON_ML[l.lessonId])) {
      // LLM-2a: LLM05 has Python beside its calculations (cleaning a corpus is a program). LLM-3e: LLM19's activity is the course's own (LLM_RENAMED).
      const python = exerciseType.get(l.lessonId) === 'code-python' || l.lessonId === 'LLM05';
      expect([l.capabilities, l.activity, l.supportedLanguages, !!curriculum.contents[l.lessonId]?.llm], l.lessonId)
        .toEqual([[...python ? ['python-code'] : [], 'llm-explorer', ...l.lessonId === 'LLM25' ? ['visualization'] : []], LLM_RENAMED[l.lessonId]?.activity ?? blueprint.get(l.lessonId), python ? ['Python'] : [], true]);
    }
    expect(lessons.filter(l => hasCapability(l, 'llm-explorer')).map(l => l.lessonId)).toEqual([...ids('LLM', LLM_DONE).filter(id => !LLM_ON_ML[id]), ...ids('GEN', GEN_DONE).filter(id => !GEN_SHAPES[id] && !GEN_ELSEWHERE[id])]);
    // GEN-8: GEN18 is on the pipelines of the devops-explorer (D7), GEN19 on cases (the blueprint's case-study-board).
    expect(lessons.filter(l => GEN_ELSEWHERE[l.lessonId]).map(l => [l.lessonId, l.capabilities, l.activity, blueprint.get(l.lessonId)])).toEqual([['GEN18', ['devops-explorer'], 'pipeline-diagram', 'pipeline-diagram'], ['GEN19', ['case-analysis'], 'case-analysis', 'case-study-board'], ['GEN20', ['devops-explorer', 'visualization'], 'challenge-stages', 'challenge-stages']]);
    // LLM-2a: LLM04 stands on the ml-explorer capability: the attention and block explorers of DL16–DL18, with NumPy programs beside them.
    // LLM-2b: LLM06 on the same capability's scaling explorer, without programs; its blueprint says cost-calculator, a name other islands use for another sum.
    expect(lessons.filter(l => LLM_ON_ML[l.lessonId]).map(l => [l.lessonId, l.capabilities, l.activity, l.pythonEnvironment, !!curriculum.contents[l.lessonId]?.ml, blueprint.get(l.lessonId)])).toEqual([
      ['LLM04', ['python-code', 'ml-explorer'], 'attention-explorer', 'science', true, 'attention-explorer'], ['LLM06', ['ml-explorer'], 'scaling-budget', undefined, true, 'cost-calculator']]);
    expect(Object.entries(LLM_RENAMED).map(([id, r]) => [id, r.activity, r.blueprint, blueprint.get(id)])).toEqual([['LLM19', 'preference-lab', 'pipeline-diagram', 'pipeline-diagram'], ['LLM21', 'adapter-lab', 'training-curves', 'training-curves'], ['LLM22', 'inference-lab', 'attention-explorer', 'attention-explorer'], ['LLM23', 'quantization-lab', 'cost-calculator', 'cost-calculator']]);
    expect(Object.keys(LLM_ON_ML)).toEqual(['LLM04', 'LLM06']);
    expect(lessons.filter(l => l.islandId === 'generative-ai' && hasCapability(l, 'python-code')).map(l => l.lessonId)).toEqual(['GEN02', 'GEN08', 'GEN16']);
    // ML-1: the machine-learning lessons follow mlFromBlueprint's per-lesson table (ML_SHAPES): the data explorer in every
    // one, with Python in the science environment beside it where the row says so; no other lesson declares it yet.
    for (const l of lessons.filter(l => l.islandId === 'machine-learning')) {
      const shape = ML_SHAPES[l.lessonId];
      expect([l.capabilities, l.activity, l.supportedLanguages, l.pythonEnvironment, !!curriculum.contents[l.lessonId]?.ml], l.lessonId)
        .toEqual([[...shape.python ? ['python-code'] : [], 'ml-explorer', ...shape.activity === 'challenge-stages' ? ['visualization'] : []], shape.activity, shape.python ? ['Python'] : [], shape.python ? 'science' : undefined, true]);
      expect(shape.python, l.lessonId).toBe(exerciseType.get(l.lessonId) === 'code-python');
    }
    // DL-1: the deep-learning lessons follow DL_SHAPES the same way, with the blueprint's own activity. A row without Python
    // where the blueprint's exercise is code would be a lesson that skips its outcome.
    // DL-5a, DL-5c: DL14 and DL18 state another name in the blueprint: architecture-diagram is already DB19's simulation.
    expect(Object.entries(DL_SHAPES).filter(([, s]) => s.blueprint).map(([id, s]) => [id, s.activity, s.blueprint])).toEqual([['DL14', 'conv-visualizer', 'architecture-diagram'], ['DL18', 'attention-explorer', 'architecture-diagram'], ['DL21', 'training-curves', 'pipeline-diagram'], ['DL24', 'inference-queue', 'deployment-simulator']]);
    // DL-4a: DL10 alone has no explorer (DL_PROGRAMS_ONLY): programs, no activity, and no ml content it would not show.
    expect(Object.keys(DL_PROGRAMS_ONLY)).toEqual(['DL10']);
    expect(Object.keys(DL_PROGRAMS_ONLY).filter(id => id in DL_SHAPES)).toEqual([]);
    expect(lessons.filter(l => l.islandId === 'deep-learning' && !hasCapability(l, 'ml-explorer')).map(l => l.lessonId)).toEqual(['DL10']);
    const programsOnly = lessons.find(l => l.lessonId === 'DL10')!;
    expect([programsOnly.capabilities, programsOnly.activity, blueprint.get('DL10'), exerciseType.get('DL10'), programsOnly.supportedLanguages, programsOnly.pythonEnvironment, curriculum.contents.DL10?.ml])
      .toEqual([['python-code'], undefined, DL_PROGRAMS_ONLY.DL10.blueprint, 'code-python', ['Python'], 'deep', undefined]);
    for (const l of lessons.filter(l => l.islandId === 'deep-learning' && !(l.lessonId in DL_PROGRAMS_ONLY))) {
      const shape = DL_SHAPES[l.lessonId];
      expect([l.capabilities, l.activity, blueprint.get(l.lessonId), l.supportedLanguages, l.pythonEnvironment, !!curriculum.contents[l.lessonId]?.ml], l.lessonId)
        .toEqual([[...shape.python ? ['python-code'] : [], 'ml-explorer', ...l.lessonId === 'DL25' ? ['visualization'] : []], shape.activity, shape.blueprint ?? shape.activity, shape.python ? ['Python'] : [], shape.python || undefined, true]);
      // DL22's and DL23's blueprints say analysis; their objectives (the one-batch test, hooks, comparing runs; gradients by the input, Grad-CAM) are programs too, so they have both (DL6B §1, DL6C §1).
      if (['DL22', 'DL23'].includes(l.lessonId)) expect([shape.python, exerciseType.get(l.lessonId)]).toEqual(['deep', 'analysis']);
      else expect(!!shape.python, l.lessonId).toBe(exerciseType.get(l.lessonId) === 'code-python');
    }
    expect(lessons.filter(l => hasCapability(l, 'ml-explorer')).map(l => l.lessonId)).toEqual([...ids('ML', ML_DONE), ...ids('DL', DL_DONE).filter(id => !(id in DL_PROGRAMS_ONLY)), ...Object.keys(LLM_ON_ML), ...Object.keys(GEN_SHAPES)]);
    // ML-7c, DL-6d, LLM-4d: each island's capstone alone has stages, six of them (LLM25: five), each naming lessons of the island.
    for (const [islandId, id, count] of [['machine-learning', 'ML25', 6], ['deep-learning', 'DL25', 6], ['large-language-models', 'LLM25', 5]] as const) {
      const staged = lessons.filter(l => l.islandId === islandId && hasCapability(l, 'visualization')), stages = curriculum.contents[id]?.visualization;
      expect(staged.map(l => [l.lessonId, l.visualizationType])).toEqual([[id, 'challenge-stages']]);
      expect(stages?.kind === 'challenge-stages' && stages.stages.map(s => s.concepts.every(c => new RegExp(`^${id.slice(0, -2)}\\d\\d$`).test(c) && c !== id))).toEqual(Array(count).fill(true));
    }
    // CN-1: network lessons are taught with network-protocol scenes; the blueprint's protocol-sequence is the
    // network-sequence activity there (protocol-sequence keeps meaning the database lessons' SQL round trips). CN-3: the
    // lessons whose outcome is code (CN11 sockets, CN14 a REST client) are program lessons instead (checked below).
    for (const l of lessons.filter(l => l.islandId === 'networks' && !NETWORK_PROGRAMS.includes(l.lessonId))) {
      expect(l, l.lessonId).toMatchObject({ supportedLanguages: [], capabilities: ['network-protocol'] });
      expect(l.activity, l.lessonId).toBe(blueprint.get(l.lessonId) === 'protocol-sequence' ? 'network-sequence' : 'packet-journey');
    }
    expect(programLessons).toHaveLength(60 + PL_DONE + NETWORK_PROGRAMS.length + SA_PROGRAMS.length);
    for (const l of programLessons) expect([l.capabilities, l.activity, l.queryLanguage], l.lessonId)
      .toEqual(SA_PROGRAMS.includes(l.lessonId) ? [l.lessonId === 'SA16' || l.lessonId === 'SA19' ? ['case-analysis', 'program-code'] : ['model-diagram', 'program-code'], l.lessonId === 'SA16' || l.lessonId === 'SA19' ? 'case-analysis' : 'uml-designer', undefined] : [['program-code'], undefined, undefined]);
    for (const l of lessons.filter(l => l.islandId === 'databases')) {
      expect(l, l.lessonId).toMatchObject({ supportedLanguages: [] });
      // F.1d: a blueprint activity that is a shared visualization (ds-comparison, challenge-stages) is the lesson's visualization.
      expect(l.visualizationType, l.lessonId).toBe((DATABASE_VISUALIZATIONS as readonly string[]).includes(l.activity!) ? l.activity : 'none');
      expect(l.capabilities, l.lessonId).not.toContain('program-code');
      expect(l.activity, l.lessonId).toBe(blueprint.get(l.lessonId));
      expect(l.queryLanguage === 'SQL', l.lessonId).toBe(hasCapability(l, 'sql'));
    }
    expect(Object.fromEntries(lessons.filter(l => l.islandId === 'databases' && l.lessonId >= 'DB08').map(l => [l.lessonId, l.capabilities])))
      .toEqual({ DB08: ['er-diagram'], DB09: ['sql', 'er-diagram'], DB10: ['sql', 'normalization'],
        DB11: ['sql', 'query-plan'], DB12: ['sql', 'query-plan'], DB13: ['sql'], DB14: ['sql', 'transaction-timeline'], DB15: ['sql', 'transaction-timeline'],
        DB16: ['sql', 'driver-code', 'protocol-sequence'], DB17: ['sql', 'driver-code'],
        DB18: ['sql', 'visualization'], DB19: ['sql', 'architecture-diagram'],
        DB20: ['sql', 'er-diagram', 'normalization', 'query-plan', 'driver-code', 'visualization'] });
  });

  it('remembers a checked content only for the same lesson: a changed lesson or content is checked again', () => {
    const only = (c: Curriculum) => validateCurriculum(c).filter(p => p.startsWith('DB08'));
    const changed = (patch: Partial<LessonMeta>): Curriculum => ({ ...curriculum, lessons: lessons.map(l => l.lessonId === 'DB08' ? { ...l, ...patch } : l) });
    const emptied: Curriculum = { ...curriculum, contents: { ...curriculum.contents, DB08: { ...curriculum.contents.DB08!, sections: [] } } };
    const wrong = changed({ capabilities: ['sql', 'er-diagram'] });
    for (let i = 0; i < 2; i++) {
      expect(only(curriculum)).toEqual([]);
      expect(only(wrong)).toContain('DB08: the sql capability needs its content');
      expect(only(emptied)).not.toEqual([]);
    }
  });

  it('DB08 (F.1b regression): an ER lesson without SQL is not a program lesson and needs no program code', () => {
    const db08 = lessons.find(l => l.lessonId === 'DB08')!, content = curriculum.contents.DB08!;
    expect(db08).toMatchObject({ slug: 'er-modeling', title: 'ER 模型', prerequisites: ['DB02'], recommended: ['DB07', 'D16'], activity: 'erd-builder',
      capabilities: ['er-diagram'], supportedLanguages: [], lessonStatus: 'complete' });
    expect(db08.queryLanguage).toBeUndefined();
    expect(programLessons).not.toContain(db08);
    expect([content.examples, content.exercises, content.sql]).toEqual([[], [], undefined]);
    expect(validateContent(db08, content, curriculum.visualizations)).toEqual([]);
    // Declaring program-code (or sql) for it is caught: the languages, SQL content and examples would be missing.
    const c = clone('DB08');
    lesson(c, 'DB08').capabilities = ['program-code'];
    expect(validateCurriculum(c).filter(p => p.startsWith('DB08'))).toEqual(expect.arrayContaining(['DB08: supportedLanguages must include C++, Java, Python', 'DB08: has er-diagram content without the er-diagram capability']));
    const d = clone('DB08');
    lesson(d, 'DB08').capabilities = ['sql', 'er-diagram'];
    expect(validateCurriculum(d)).toEqual(expect.arrayContaining(['DB08: a lesson is taught in SQL exactly when it has the sql capability', 'DB08: the sql capability needs its content']));
    // A program lesson declaring a database capability, or none at all, is caught too.
    const e = clone('F01', 'F02');
    lesson(e, 'F01').capabilities = ['program-code', 'sql'];
    lesson(e, 'F02').capabilities = [];
    expect(validateCurriculum(e)).toEqual(expect.arrayContaining(['F01: program-code stands alone (model-diagram and case-analysis are its only companions)', expect.stringMatching(/^F02: capabilities must be distinct values/)]));
  });

  it('every lesson can be reached: prerequisites exist and come earlier, so there is no cycle', () => {
    const done = new Set<string>();
    // F.1d: a prerequisite on an island the curriculum does not have yet (DB16 → PL02) is one of the catalog's planned lessons.
    const ours = new Set(lessons.map(l => l.lessonId.replace(/\d+$/, '')));
    const planned = new Set(planning.plannedLessons.map(l => l.lessonId));
    for (const l of lessons) {
      for (const p of l.prerequisites) expect(ours.has(p.replace(/\d+$/, '')) ? done.has(p) : planned.has(p), `${l.lessonId} needs ${p}`).toBe(true);
      done.add(l.lessonId);
    }
  });

  it('complete lessons use only implemented visualizations; the six labs are linked from their lessons', () => {
    // A complete program lesson shows an implemented visualization, or none by choice (CONTENT_AUTHORING_GUIDE §6: tables
    // and step-by-step text instead of a stand-in; PL04, PL05, whose blueprint activity type-checker is not built yet, and PL19,
    // whose case-study-board is not built either). SA-2c: SA08 is a model-diagram lesson, whose pictures are its diagrams. SA-3: so are SA10 and SA11. SA-4: and SA13 (SA16 has the conditional-branch one). SA-5: SA19 shows tables and programs.
    for (const l of programLessons.filter(l => l.lessonStatus === 'complete'))
      expect(l.visualizationType === 'none' || curriculum.visualizations[l.visualizationType].status === 'implemented', `${l.lessonId} ${l.visualizationType}`).toBe(true);
    expect(programLessons.filter(l => l.visualizationType === 'none').map(l => l.lessonId)).toEqual(['PL04', 'PL05', 'PL19', 'SA08', 'SA10', 'SA11', 'SA13', 'SA19']);
    expect(lessons.flatMap(l => l.labs ?? []).sort()).toEqual(['array', 'array', 'bfs', 'binary-search', 'bubble-sort', 'queue', 'stack']);
  });

  it('the curriculum documents list every lesson', () => {
    const doc = readFileSync('docs/curriculum/PHASE_E_CURRICULUM.md', 'utf8');
    for (const l of programLessons.filter(l => l.islandId !== 'programming-languages' && l.islandId !== 'networks' && l.islandId !== 'systems-analysis')) expect(doc, l.lessonId).toContain(`| ${l.lessonId} |`);
    const pl = readFileSync('docs/curriculum/PROGRAMMING_LANGUAGES_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'programming-languages')) expect(pl, l.lessonId).toContain(`| ${l.lessonId} |`);
    const db = readFileSync('docs/curriculum/DATABASE_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'databases')) expect(db, l.lessonId).toContain(`| ${l.lessonId} |`);
    // CN-1: every written network lesson, scene or program, is in its island's document.
    const cn = readFileSync('docs/curriculum/NETWORKS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'networks')) expect(cn, l.lessonId).toContain(`| ${l.lessonId} |`);
    // SA-2c: SA08 is a program lesson, in its own island's document like every lesson of that island.
    const sa = readFileSync('docs/curriculum/SYSTEMS_ANALYSIS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'systems-analysis')) expect(sa, l.lessonId).toContain(`| ${l.lessonId} |`);
    const aif = readFileSync('docs/curriculum/AI_FOUNDATIONS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'ai-foundations')) expect(aif, l.lessonId).toContain(`| ${l.lessonId} |`);
    const ml = readFileSync('docs/curriculum/MACHINE_LEARNING_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'machine-learning')) expect(ml, l.lessonId).toContain(`| ${l.lessonId} |`);
    const dl = readFileSync('docs/curriculum/DEEP_LEARNING_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'deep-learning')) expect(dl, l.lessonId).toContain(`| ${l.lessonId} |`);
    const lnx = readFileSync('docs/curriculum/LINUX_SYSTEMS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'linux-systems')) expect(lnx, l.lessonId).toContain(`| ${l.lessonId} |`);
    const srv = readFileSync('docs/curriculum/NETWORK_SERVERS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'network-servers')) expect(srv, l.lessonId).toContain(`| ${l.lessonId} |`);
    const dkr = readFileSync('docs/curriculum/DOCKER_CONTAINERS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'docker-containers')) expect(dkr, l.lessonId).toContain(`| ${l.lessonId} |`);
    const llm = readFileSync('docs/curriculum/LARGE_LANGUAGE_MODELS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'large-language-models')) expect(llm, l.lessonId).toContain(`| ${l.lessonId} |`);
    const gen = readFileSync('docs/curriculum/GENERATIVE_AI_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'generative-ai')) expect(gen, l.lessonId).toContain(`| ${l.lessonId} |`);
    const ag = readFileSync('docs/curriculum/AI_AGENTS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'ai-agents')) expect(ag, l.lessonId).toContain(`| ${l.lessonId} |`);
    const web = readFileSync('docs/curriculum/WEB_FOUNDATIONS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'web-foundations')) expect(web, l.lessonId).toContain(`| ${l.lessonId} |`);
    const rwd = readFileSync('docs/curriculum/RESPONSIVE_DESIGN_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'responsive-design')) expect(rwd, l.lessonId).toContain(`| ${l.lessonId} |`);
    const mob = readFileSync('docs/curriculum/MOBILE_APPS_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'mobile-apps')) expect(mob, l.lessonId).toContain(`| ${l.lessonId} |`);
    const cicd = readFileSync('docs/curriculum/DEVOPS_CICD_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'devops-cicd')) expect(cicd, l.lessonId).toContain(`| ${l.lessonId} |`);
    const kub = readFileSync('docs/curriculum/KUBERNETES_RELIABILITY_ISLAND.md', 'utf8');
    for (const l of lessons.filter(l => l.islandId === 'kubernetes-reliability')) expect(kub, l.lessonId).toContain(`| ${l.lessonId} |`);
  });
});

describe('curriculum validator (E.1)', () => {
  it('accepts a recommended lesson of a planned island (F.1c: DB15 → PL14) but not an unknown one of a curriculum island', () => {
    const c = clone('DB05');
    lesson(c, 'DB05').recommended = ['PL14', 'DB02'];
    expect(validateCurriculum(c)).toEqual([]);
    lesson(c, 'DB05').recommended = ['DB99' as 'DB01'];
    expect(validateCurriculum(c)).toContain('DB05: unknown recommended lesson DB99');
    lesson(c, 'DB05').recommended = ['XX01' as 'DB01'];
    expect(validateCurriculum(c)).toContain('DB05: unknown recommended lesson XX01');
  });

  it('catches a cycle and a prerequisite that comes later', () => {
    const c = clone('F02');
    lesson(c, 'F02').prerequisites = ['F03'];
    expect(validateCurriculum(c)).toContain('F02: prerequisite F03 does not come earlier');
  });

  it('catches duplicate IDs and slugs, and unknown references', () => {
    const c = clone('F07', 'F08', 'D05', 'D06');
    lesson(c, 'F07').slug = 'conditionals';
    lesson(c, 'F08').prerequisites = ['F99' as never];
    lesson(c, 'D05').labs = ['heap' as never];
    lesson(c, 'D06').visualizationType = 'hologram' as never;
    const problems = validateCurriculum(c);
    expect(problems).toEqual(expect.arrayContaining(['F07: duplicate slug conditionals', 'F08: unknown prerequisite F99', 'D05: unknown lab heap', 'D06: unknown visualization hologram']));
  });

  it('catches a lesson that claims to be complete without content, and planned lessons with content', () => {
    const c = clone('A01', 'A02');
    // Every lesson is complete since E.4: take one's content away and mark another planned while it keeps its content.
    lesson(c, 'A01').lessonStatus = 'complete';
    lesson(c, 'A01').version = '1.0.0';
    delete c.contents.A01;
    lesson(c, 'A02').lessonStatus = 'planned';
    lesson(c, 'A02').version = '0.1.0';
    c.contents.A02 = c.contents.F01;
    const problems = validateCurriculum(c);
    expect(problems).toEqual(expect.arrayContaining(['A01: complete lesson has no content', 'A02: planned lesson has content (mark it complete or remove it)']));
  });

  it('catches missing languages, a thin quiz, an unknown example and an exercise without tests', () => {
    const c = clone('F02');
    const content = c.contents.F02!;
    content.examples[0].code.Java = '';
    content.quiz = content.quiz.slice(0, 2);
    content.sections[0].blocks.push({ type: 'example', id: 'nope' });
    content.exercises[0].tests = content.exercises[0].tests.filter(t => t.kind !== 'edge');
    content.exercises[0].errorPolicy = undefined;
    expect(validateCurriculum(c)).toEqual(expect.arrayContaining([
      'F02: example declare is missing a language', 'F02: needs at least 4 quiz questions', 'F02: section variables shows unknown example nope',
      'F02: exercise e1 has no edge test', 'F02: exercise e1 needs an error test or an errorPolicy',
    ]));
  });

  it('catches a lesson that is not one of the three languages, or an APCS label that cannot stand with others', () => {
    const c = clone('A01', 'A02');
    lesson(c, 'A01').supportedLanguages = ['C++', 'Python'];
    lesson(c, 'A02').apcsRelevance = ['none', 'concept'];
    expect(validateCurriculum(c)).toEqual(expect.arrayContaining(['A01: supportedLanguages must include C++, Java, Python', "A02: apcsRelevance 'none' must stand alone"]));
  });

  it('JavaScript (2026-11-02): a lesson that offers it needs it everywhere; one that does not, has none', () => {
    const c = clone('F05', 'F06', 'F07');
    delete c.contents.F05!.examples[0].code.JavaScript;
    delete c.contents.F05!.exercises[0].solution.JavaScript;
    lesson(c, 'F06').supportedLanguages = ['C++', 'Java', 'Python'];
    c.contents.F06!.examples[0].code.JavaScript = 'console.log(1);';
    lesson(c, 'F07').supportedLanguages = ['C++', 'Java', 'Python', 'JavaScript', 'JavaScript'];
    expect(validateCurriculum(c)).toEqual(expect.arrayContaining([
      'F05: example pass is missing a language', 'F05: exercise e1 is missing a reference solution',
      `F06: example ${c.contents.F06!.examples[0].id} has code in a language the lesson does not offer`,
      'F07: supportedLanguages may add only JavaScript, once',
    ]));
  });

  it('catches inconsistent data-structure visualizations (E.3)', () => {
    const c = clone('D01', 'D04', 'D10');
    const cmp = c.contents.D01!.visualization as Extract<VisualizationConfig, { kind: 'ds-comparison' }>;
    delete cmp.structures[0].costs[cmp.operations[0].id];
    const list = c.contents.D04!.visualization as TraceConfig;
    const step = list.steps.find(s => s.list?.nodes.length)!;
    step.list!.pointers = { cur: step.list!.nodes.length };
    const hash = c.contents.D10!.visualization as TraceConfig;
    hash.playground = { structure: 'hash-set', buckets: 40 };
    hash.steps = hash.steps.map(s => ({ ...s, buckets: undefined }));
    const problems = validateCurriculum(c);
    expect(problems).toEqual(expect.arrayContaining([
      `D01: ds-comparison: ${cmp.structures[0].name} has no cost for ${cmp.operations[0].id}`,
      `D04: step ${list.steps.indexOf(step) + 1} pointer cur is outside the list`,
      'D10: a hash-set playground needs 2–13 buckets', 'D10: hash-table trace never shows its panel',
    ]));
  });

  it('a complete lesson cannot use a planned visualization', () => {
    const c = clone('F05');
    // Every type is implemented since E.4, so mark one planned in the copy.
    c.visualizations = { ...c.visualizations, 'sorting-steps': { ...c.visualizations['sorting-steps'], status: 'planned' } };
    lesson(c, 'F05').visualizationType = 'sorting-steps';
    expect(validateCurriculum(c)).toContain('F05: complete lesson uses visualization sorting-steps, which is not implemented');
  });
});

describe('subject units (2026-11-01)', () => {
  it('each island\'s units hold every one of its lessons exactly once, in the recommended order', () => {
    for (const island of ['foundations', 'structures', 'algorithms', 'databases'] as const) {
      const own = lessons.filter(l => l.islandId === island).map(l => l.lessonId);
      const listed = UNITS[island].flatMap(u => u.lessonIds);
      expect([...listed].sort(), island).toEqual([...own].sort());
      expect(new Set(listed).size, island).toBe(listed.length);
      for (const unit of UNITS[island]) {
        // A unit of an island still being written (the database island) may be smaller for now.
        if (own.length === 20) expect(unit.lessonIds.length, unit.title).toBeGreaterThanOrEqual(3);
        expect(unit.lessonIds, unit.title).toEqual([...unit.lessonIds].sort());
      }
    }
  });
});

describe('conditional branch (E.1)', () => {
  const viz = curriculum.contents.F05!.visualization;
  if (viz?.kind !== 'conditional-branch') throw new Error('F05 has a conditional-branch visualization');
  const result = (score: number) => viz.branches.find(b => branchTaken(score, b))?.result ?? viz.otherwise;
  it('takes the first branch that holds, the same as the reference solution', () => {
    expect([-1, 0, 59, 60, 69, 70, 79, 80, 89, 90, 100, 101].map(result)).toEqual(['Invalid', 'F', 'F', 'D', 'D', 'C', 'C', 'B', 'B', 'A', 'A', 'Invalid']);
  });
});
