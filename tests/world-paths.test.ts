import { describe, expect, it } from 'vitest';
import { courses } from '../src/content/courses';
import { lessons } from '../src/content/curriculum/lessons';
import { visualizations } from '../src/content/curriculum/registry';
import { worldIslands } from '../src/content/world';
import { activities, activitiesOfIsland, getActivity, validateActivities, type ActivityMeta } from '../src/content/world/activities';
import { catalogLessons, getCatalogLesson, isLearnable } from '../src/content/world/catalog';
import { labRegistry } from '../src/content/world/labs';
import { parseLessonId } from '../src/content/world/lesson-id';
import { getLearningPath, learningPaths, pathProgress, pathsWithLesson, validatePaths, type LearningPath } from '../src/content/world/paths';

// Phase F.0: the six learning paths (src/content/world/paths.ts) and the activity registry (activities.ts).
const islandIds = worldIslands.map(i => i.id);
const path = (id: string) => getLearningPath(id)!;
const prefix = (id: string) => parseLessonId(id)?.prefix;

describe('learning paths (F.0)', () => {
  it('has twelve valid paths, in the planning order (J: AI 架構, multi-archipelago v2; G, H: design and web, R7; K, L, M: P6)', () => {
    expect(validatePaths(learningPaths)).toEqual([]);
    expect(learningPaths.map(p => p.id[0])).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M']);
    expect(learningPaths.map(p => p.lessons.length)).toEqual([60, 86, 54, 84, 142, 89, 62, 56, 66, 62, 60, 48]);
    for (const p of learningPaths) expect(p.description, p.id).not.toBe('');
  });

  it('builds path J (AI 架構) from MCP, guardrails, evaluation and operations, without Machine Learning or Deep Learning', () => {
    const j = path('J-ai-architecture');
    for (const id of ['AG12', 'AG13', 'AG17', 'AG18', 'AG24', 'OPS03', 'OPS17', 'LLM20', 'LLM24']) expect(j.targets).toContain(id);
    expect(j.lessons.filter(id => /^(ML|DL)\d/.test(id))).toEqual([]);
    // AG-5: AG19 to AG24 were its last planned lessons (66/66).
    expect(j.completion).toMatchObject({ lessonCount: 66, completeLessons: 66, plannedLessons: 0, learnable: true });
  });

  it('routes the three systems paths from their regions into sys, with existing lessons only (P6)', () => {
    const prefixes = (id: string) => new Set(path(id).lessons.map(l => parseLessonId(l)!.prefix));
    expect([...prefixes('K-fullstack-deployment')]).toEqual(expect.arrayContaining(['FE', 'DB', 'DKR', 'LNX', 'SRV', 'CICD', 'CLD']));
    expect([...prefixes('L-ai-infrastructure')]).toEqual(expect.arrayContaining(['LLM', 'OPS', 'DKR', 'CLD', 'CICD', 'KUB']));
    expect([...prefixes('M-cloud-devops-foundations')]).toEqual(expect.arrayContaining(['CN', 'LNX', 'SRV', 'DKR', 'CLD', 'CICD', 'KUB']));
    expect(path('L-ai-infrastructure').targets).toContain('OPS07');
    expect(path('M-cloud-devops-foundations').gaps).toContain('作業系統原理（行程、排程、記憶體管理）');
  });

  // R7: every lesson of the web islands, and only the 基礎程式島 lessons they require; the design islands need nothing outside.
  it('builds path G (前端工程) from the four web islands and path H (產品設計) from the four design islands', () => {
    const g = path('G-frontend-engineering'), h = path('H-product-design');
    expect(new Set(g.targets.map(prefix))).toEqual(new Set(['WEB', 'RWD', 'FE', 'MOB']));
    expect(g.targets).toHaveLength(55);
    expect(g.requiredPrerequisites).toEqual(['F01', 'F02', 'F03', 'F04', 'F05', 'F07', 'F13']);
    expect(new Set(h.targets.map(prefix))).toEqual(new Set(['UI', 'UX', 'IXD', 'DSY']));
    expect(h).toMatchObject({ requiredPrerequisites: [], lessons: h.targets });
    // FE-5 published FE15, the last web lesson: path G is learnable. UX-4 published UX15, the last design lesson: so is path H (56/56).
    expect(g.completion).toMatchObject({ plannedLessons: 0, learnable: true });
    expect(h.completion).toMatchObject({ lessonCount: 56, completeLessons: 56, plannedLessons: 0, learnable: true });
  });

  it('keeps path A to the 60 complete lessons; CN-5 makes path C (network and systems) learnable too, FE-5 path G (前端工程), CLD-2 path K (全端部署), SA-6 path B (軟體工程), MIS-5 path D (企業資訊系統), UX-4 path H (產品設計), CLD-4 path M (雲端與 DevOps 基礎), LLM-2c path L (AI 基礎設施), AG-5 path J (AI 架構), GEN-9 and AG-6 the last two, E (AI 研究) and F (AI 應用工程)', () => {
    expect(path('A-apcs-cs-foundations').completion).toEqual({ lessonCount: 60, completeLessons: 60, plannedLessons: 0, learnable: true, rule: 'all-lessons' });
    // CN20 completes the networks island, the last planned lesson on path C.
    expect(path('C-network-and-systems').completion).toMatchObject({ plannedLessons: 0, learnable: true });
    // CLD-2: CLD03–CLD05 were path K's (全端部署) last planned lesson, so it is learnable too (62/62).
    expect(path('K-fullstack-deployment').completion).toMatchObject({ lessonCount: 62, completeLessons: 62, plannedLessons: 0, learnable: true });
    // SA-6: SA20 was path B's (軟體工程) last planned lesson (86/86).
    expect(path('B-software-engineering').completion).toMatchObject({ lessonCount: 86, completeLessons: 86, plannedLessons: 0, learnable: true });
    // MIS-5: MIS20 was path D's (企業資訊系統) last planned lesson (84/84).
    expect(path('D-enterprise-information-systems').completion).toMatchObject({ lessonCount: 84, completeLessons: 84, plannedLessons: 0, learnable: true });
    // CLD-4: CLD09 and CLD10 were path M's (雲端與 DevOps 基礎) last planned lessons (48/48).
    expect(path('M-cloud-devops-foundations').completion).toMatchObject({ lessonCount: 48, completeLessons: 48, plannedLessons: 0, learnable: true });
    // LLM-2c: LLM09 was path L's (AI 基礎設施) last planned lesson (60/60).
    expect(path('L-ai-infrastructure').completion).toMatchObject({ lessonCount: 60, completeLessons: 60, plannedLessons: 0, learnable: true });
    for (const id of ['E-ai-research', 'F-ai-application-engineering']) expect(path(id).completion, id).toMatchObject({ plannedLessons: 0, learnable: true });
    expect(learningPaths.filter(p => p.completion.learnable).map(p => p.id)).toEqual(['A-apcs-cs-foundations', 'B-software-engineering', 'C-network-and-systems', 'D-enterprise-information-systems', 'E-ai-research', 'F-ai-application-engineering', 'G-frontend-engineering', 'H-product-design', 'J-ai-architecture', 'K-fullstack-deployment', 'L-ai-infrastructure', 'M-cloud-devops-foundations']);
  });

  it('counts the written database lessons as available on every path that has them, and the rest as planned (F.1a)', () => {
    const open = new Set(catalogLessons.filter(l => l.lessonStatus === 'complete').map(l => l.lessonId as string));
    for (const p of learningPaths) {
      expect(p.completion.completeLessons, p.id).toBe(p.lessons.filter(id => open.has(id)).length);
      expect(p.completion.plannedLessons, p.id).toBe(p.lessons.length - p.completion.completeLessons);
    }
    for (const id of ['B-software-engineering', 'C-network-and-systems', 'D-enterprise-information-systems']) {
      const db = path(id).lessons.filter(l => prefix(l) === 'DB');
      expect(db.filter(l => open.has(l)), id).toEqual(db.filter(l => isLearnable(l)));
      // F.1d: once a database lesson is written it is open on every path (the island ends with DB20 written, none planned).
      expect(db.filter(l => !open.has(l)), `${id} planned DB lessons`).toEqual(db.filter(l => getCatalogLesson(l)?.lessonStatus === 'planned'));
    }
  });

  it('lists recommended lessons beside a path, never on it', () => {
    const b = path('B-software-engineering');
    expect(b.recommendedPrerequisites).toHaveLength(13);
    for (const p of learningPaths) for (const id of p.recommendedPrerequisites) expect(p.lessons, `${p.id} ${id}`).not.toContain(id);
    expect(b.requiredPrerequisites).toHaveLength(86 - 60);
    expect(b.gaps).toEqual(['operating-systems', 'cloud-platforms', 'software-engineering-practice']);
  });

  it('does not make Machine Learning or Deep Learning required for AI Application Engineering (path F)', () => {
    const f = path('F-ai-application-engineering');
    expect(f.lessons.filter(id => prefix(id) === 'ML' || prefix(id) === 'DL')).toEqual([]);
    // Each lesson's whole chain of required prerequisites stays clear of ML and DL…
    for (const id of f.lessons) {
      const chain = new Set<string>(), stack = [id as string];
      while (stack.length) { const x = stack.pop()!; if (chain.has(x)) continue; chain.add(x); stack.push(...getCatalogLesson(x)!.prerequisites); }
      expect([...chain].filter(x => prefix(x) === 'ML' || prefix(x) === 'DL'), id).toEqual([]);
    }
    // …while the LLM concepts it needs (tokenization, embeddings) are on it, and DL lessons are only recommended.
    expect(f.lessons).toEqual(expect.arrayContaining(['LLM02', 'LLM03']));
    expect(f.recommendedPrerequisites).toEqual(expect.arrayContaining(['DL01']));
    // Path E (AI research) does go through ML and DL.
    expect(path('E-ai-research').lessons.filter(id => prefix(id) === 'ML' || prefix(id) === 'DL')).toHaveLength(50);
  });

  it('catches a recommended lesson added to a path, a missing prerequisite, a wrong order and ML on path F', () => {
    const edit = (id: string, change: (p: LearningPath) => LearningPath) => learningPaths.map(p => p.id === id ? change(structuredClone(p)) : p);
    expect(validatePaths(edit('B-software-engineering', p => ({ ...p, lessons: [...p.lessons, p.recommendedPrerequisites[0]] }))).join('\n'))
      .toMatch(/neither a target nor required by one/);
    expect(validatePaths(edit('B-software-engineering', p => ({ ...p, lessons: p.lessons.filter(id => id !== 'F13') }))).join('\n'))
      .toMatch(/requires F13, which is not on the path/);
    expect(validatePaths(edit('A-apcs-cs-foundations', p => ({ ...p, lessons: [...p.lessons].reverse() }))).join('\n'))
      .toMatch(/comes before its prerequisite/);
    expect(validatePaths(edit('F-ai-application-engineering', p => ({ ...p, targets: [...p.targets, 'ML01'], lessons: [...p.lessons, 'ML01'] }))).join('\n'))
      .toMatch(/ML01: the AI application path must not require Machine Learning or Deep Learning/);
  });

  it('answers which paths a lesson is on and how far a learner is, without storing progress', () => {
    expect(pathsWithLesson('F01').map(p => p.id[0])).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'J', 'K', 'L', 'M']);  // R7: F01 is required by the web path G too.
    expect(pathsWithLesson('LNX01').map(p => p.id[0])).toEqual(['K', 'L', 'M']);
    expect(pathsWithLesson('AG25').map(p => p.id[0])).toEqual(['F']);
    expect(pathsWithLesson('AG12').map(p => p.id[0])).toEqual(['F', 'J']);
    const done = new Set(['F01', 'F02']);
    expect(pathProgress(path('A-apcs-cs-foundations'), id => done.has(id))).toEqual({ completed: 2, total: 60, done: false });
  });
});

describe('activity registry (F.0)', () => {
  it('passes every rule', () => {
    expect(validateActivities(activities, islandIds)).toEqual([]);
  });

  it('holds the 20 visualizations and 6 labs as implemented, and every other activity of the plan as an activity', () => {
    const of = (type: ActivityMeta['type']) => activities.filter(a => a.type === type);
    expect(of('visualization').map(a => a.id)).toEqual(Object.keys(visualizations).filter(k => k !== 'none'));
    expect(of('visualization').every(a => a.tier === 'T0' && a.availability === 'implemented')).toBe(true);
    expect(of('lab').map(a => a.id)).toEqual(courses.map(c => `lab:${c.slug}`));
    expect(of('lab').every(a => a.availability === 'implemented' && a.subjects[0] === 'labs')).toBe(true);
    // One entry per activity the lessons name that is not an existing visualization (61 for the CS and AI plan).
    // RWD-1: and one per activity of an implemented tool lab, which stays when its lessons are written with another
    // activity (the Flexbox Playground, whose two lessons are web-code lessons). DKR-5: a planned tool lab's activity stays
    // too (the Docker Container Playground: DKR03–DKR14 were outlined with container-playground and written as terminal-sim).
    const ofLabs = labRegistry.filter(l => l.kind === 'tool').flatMap(l => l.activities);
    const named = new Set([...catalogLessons.map(l => l.activity), ...ofLabs].filter(id => id !== 'none' && !(id in visualizations)));
    expect(of('activity').map(a => a.id).sort()).toEqual([...named].sort());
    // Phase F.1a: the SQL playground is implemented (the written database lessons use it); F.1b adds the ER builder and
    // the normalization steps once a written lesson uses them; the rest stay planned.
    const used = new Set(lessons.filter(l => l.lessonStatus === 'complete' && l.activity).map(l => l.activity!));
    // Multi-archipelago v2 (P4): color-contrast is implemented by its standalone lab (/learn/color-contrast).
    // P7: terminal-sim likewise, by /learn/linux-terminal (R7: flexbox-playground by its own page).
    // R8.1: grid-playground by /learn/css-grid-playground.
    // LLM-1: the llm-explorer activities (token-explorer, sampling-explorer, embedding-space) by LLM01–LLM03; LLM-2a: attention-explorer by LLM04 too, token-explorer by LLM05; LLM-2b: the ml-explorer capability's scaling-budget by LLM06, sampling-explorer by LLM07; LLM-2c: prompt-lab by LLM08 and LLM09; LLM-3a: prompt-lab by LLM10 and token-explorer by LLM11 too; LLM-3b: prompt-lab by LLM12 too, tool-call-trace by LLM13; LLM-3c: rag-explorer by LLM14, embedding-space by LLM15 too; LLM-3d: rag-explorer by LLM16, LLM17 too; LLM-3e: guardrail-sim by LLM18, preference-lab by LLM19 (LLM_RENAMED); LLM-3f: eval-dashboard by LLM20; LLM-4a: adapter-lab by LLM21 (LLM_RENAMED); LLM-4b: inference-lab by LLM22 and quantization-lab by LLM23 (the same).
    // CICD-1: deployment-simulator by CICD01; CICD-5: monitoring-dashboard by CICD11 (both devops-explorer).
    // CICD-1: the devops-explorer's deployment-simulator by CICD01 (its deployment histories, D1).
    // SA-1: the case-analysis capability's two activities, case-analysis by SA01–SA03 and requirements-board by SA04–SA05.
    // MIS-3: kpi-dashboard by MIS07 and MIS09 (case-analysis boards with server-drawn charts, CA8).
    // SA-2a: the model-diagram capability's uml-designer by SA06. UI-1: visual-hierarchy by UI02 and UI03 (web-code pages with the design panel).
    // SA-2b: the model-diagram capability's process-model by SA07 (BPMN and DFD, MD2). SA-2c: uml-designer by SA08 and SA09 too (MD3, MD4). SA-3: and by SA10 (MD5) and SA11 (MD3). SA-4: and by SA12 and SA15 (MD6) and SA13.
    // ML-1: the ml-explorer capability's data-explorer by ML01–ML04; ML-2: its regression-explorer by ML05–ML07; ML-3: its classification-explorer by ML08–ML10; ML-4: its decision-tree-explorer by ML11–ML13; ML-4b: the classification-explorer's margin explorer by ML14; ML-4c: the data-explorer's feature explorer by ML15; ML-5a: the clustering-explorer by ML16; ML-5b: its hierarchy and density explorers by ML17; ML-5c: the data-explorer's PCA explorer by ML18; ML-6a: the metric-explorer by ML19; ML-6b: its cross-validation explorer by ML20; ML-6c: its imbalance explorer by ML21; ML-6d: its settings explorer by ML22; ML-7a: its pipeline explorer by ML23; ML-7b: the classification-explorer's explanation explorer by ML24. ML25, the capstone, uses them again.
    // DL-1: the same capability's nn-forward by DL01 and DL02, and gradient-descent by DL03. DL-2: backprop-graph by DL04 and DL05, training-curves by DL06 and DL07; DL-3: backprop-graph by DL08 too; DL-4a: training-curves by DL09 too; DL-4b: gradient-descent by DL11 too; DL-5a: conv-visualizer by DL13 and DL14; DL-5b: sequence-model by DL15 too, attention-explorer by DL16; DL-5c: attention-explorer by DL17 and DL18 too; DL-6a: training-curves by DL19 too, sequence-model by DL20 too; DL-6b: training-curves by DL21 and DL22 too; DL-6c: conv-visualizer by DL23 too, inference-queue by DL24. DL25, the capstone, uses four of them again. GEN-2: latent-space by GEN03, training-curves by GEN04 too, diffusion-steps by GEN05; GEN-3: and by GEN06 and GEN07, embedding-space by GEN08 too; GEN-4: multimodal-pipeline by GEN09 and GEN11, diffusion-steps by GEN10 and GEN12 too. GEN-5b: sequence-model by GEN15.
    // AG-2: the agent-explorer capability's tool-call-trace by AG03 and AG04 too, agent-workflow by AG05–AG07, memory-inspector by AG08 and AG09. AG-3: rag-explorer by AG10 too (with the llm-explorer's LLM14, LLM16 and LLM17). AG-4: multi-agent-board by AG15, guardrail-sim by AG17 and AG18 too (with LLM18). AG-5: cost-calculator by AG23.
    // OPS-6: pipeline-diagram by OPS09 (the devops-explorer's pipelines, D7).
    const standalone = new Set(['color-contrast', 'flexbox-playground', 'grid-playground', 'responsive-sim', 'mobile-nav-sim', 'terminal-sim']);
    expect(of('activity').filter(a => a.availability === 'implemented').map(a => a.id)).toEqual(['adapter-lab', 'agent-workflow', 'architecture-diagram', 'attention-explorer', 'backprop-graph', 'case-analysis', 'classification-explorer', 'clustering-explorer', 'color-contrast', 'conv-visualizer', 'cost-calculator', 'data-explorer', 'decision-tree-explorer', 'deployment-simulator', 'diffusion-steps', 'dom-explorer', 'embedding-space', 'erd-builder', 'eval-dashboard', 'flexbox-playground', 'gradient-descent', 'grid-playground', 'guardrail-sim', 'inference-lab', 'inference-queue', 'kpi-dashboard', 'latent-space', 'memory-inspector', 'metric-explorer', 'mobile-nav-sim', 'monitoring-dashboard', 'multi-agent-board', 'multimodal-pipeline', 'network-sequence', 'nn-forward', 'normalization-steps', 'packet-journey', 'pipeline-diagram', 'preference-lab', 'process-model', 'prompt-lab', 'protocol-sequence', 'quantization-lab', 'query-plan', 'rag-explorer', 'regression-explorer', 'requirements-board', 'responsive-sim', 'sampling-explorer', 'scaling-budget', 'sequence-model', 'sql-playground', 'terminal-sim', 'token-explorer', 'tool-call-trace', 'training-curves', 'transaction-timeline', 'uml-designer', 'visual-hierarchy'].filter(id => standalone.has(id) || used.has(id as 'sql-playground')));
    expect(getActivity('color-contrast')).toMatchObject({ lab: 'color-contrast', version: '1.0.0', subjects: ['labs', 'ui-design'] });
    // RWD-1: RWD03 and RWD04, the lessons the blueprint outlined with the Flexbox Playground, are written as web-code
    // lessons (dom-explorer). The lab's activity stays in the registry, still offered on the responsive design island.
    expect(catalogLessons.filter(l => l.activity === 'flexbox-playground')).toEqual([]);
    expect(getActivity('flexbox-playground')).toMatchObject({ lab: 'flexbox-playground', availability: 'implemented', subjects: ['labs', 'responsive-design'] });
    expect(activitiesOfIsland('responsive-design').map(a => a.id)).toEqual(expect.arrayContaining(['dom-explorer', 'flexbox-playground', 'grid-playground', 'responsive-sim', 'mobile-nav-sim']));
    expect(getActivity('terminal-sim')).toMatchObject({ lab: 'linux-terminal', version: '1.0.0', availability: 'implemented' });
    // DKR-1: the Docker island's container-playground lessons (DKR03, DKR04) are terminal-sim lessons too. CICD-2: so is CICD02 (decision-simulation in the blueprint).
    // KUB-1: and the Kubernetes island's cluster-sim lessons (KUB01, KUB03, KUB04; KUB-2: KUB05, KUB06; KUB-3: KUB08–KUB10; KUB-4: KUB11).
    // OPS-1: OPS04 (containers for AI services) is a terminal-sim lesson on the runtime profile.
    // CLD-2: CLD03 (cloud VMs) is a terminal-sim lesson on the cloud profile (E41).
    expect(getActivity('terminal-sim')!.subjects).toEqual(['labs', 'ai-engineering', 'linux-systems', 'docker-containers', 'network-servers', 'cloud-infrastructure', 'devops-cicd', 'kubernetes-reliability']);
    // KUB-4: KUB11 was the last lesson outlined with cluster-sim and no lab offers it, so it leaves the registry; KUB13 and
    // KUB14, outlined with metric-explorer, are monitoring-dashboard lessons, so metric-explorer is ML's alone (ML19–ML23 use it).
    expect(getActivity('cluster-sim')).toBeUndefined();
    expect(getActivity('metric-explorer')).toMatchObject({ availability: 'implemented', subjects: ['machine-learning'] });
    expect(getActivity('monitoring-dashboard')).toMatchObject({ availability: 'implemented', subjects: ['ai-engineering', 'devops-cicd', 'kubernetes-reliability'] });
    for (const id of ['token-explorer', 'sampling-explorer', 'embedding-space', 'deployment-simulator']) expect(used.has(id as 'token-explorer'), id).toBe(true);
    expect(getActivity('token-explorer')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['large-language-models'] });
    expect(getActivity('sampling-explorer')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['large-language-models', 'generative-ai'] });
    expect(getActivity('embedding-space')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['large-language-models', 'generative-ai'] });
    expect(used.has('sql-playground')).toBe(true);
    // SA-1: implemented once SA01 and SA04 are complete, with the text equivalent written for them (no longer the requirement).
    // MIS-1: MIS01–MIS03 are case-analysis lessons too, so the activity is the information-systems island's as well.
    // UI-3: and the ui-design island's (UI10 is case-analysis first). IXD-1a: and the interaction-design island's (IXD03 is case-analysis first).
    // DSY-1: and the design-systems island's (DSY01 is case-analysis first).
    expect([used.has('case-analysis'), used.has('requirements-board')]).toEqual([true, true]);
    expect(getActivity('case-analysis')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis', 'information-systems', 'generative-ai', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure'] }); // CLD-1: CLD01–CLD02
    // UX-2: UX08, the last UX lesson outlined with requirements-board, is a case-analysis lesson (as UX03), so the activity is SA's alone.
    expect(getActivity('requirements-board')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis'] });
    for (const id of ['case-analysis', 'requirements-board']) expect(getActivity(id)!.accessibility.textAlternative, id).toMatch(/role="status"/);
    // SA-2a: uml-designer is implemented once SA06 is complete, for the systems-analysis island alone, with its text
    // equivalent written for it (the text version under every diagram, the labelled editor, 「本課的規則」).
    expect(used.has('uml-designer')).toBe(true);
    expect(getActivity('uml-designer')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis'] });
    expect(getActivity('uml-designer')!.accessibility.textAlternative).toMatch(/^每張圖下方都有文字版.*role="status".*「本課的規則」$/);
    // UI-1: implemented once UI02 and UI03 are complete, on the UI design island alone, with its text equivalent.
    expect(used.has('visual-hierarchy')).toBe(true);
    expect(getActivity('visual-hierarchy')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['ui-design'] });
    expect(getActivity('visual-hierarchy')!.accessibility.textAlternative).toMatch(/aria-live/);
    expect(of('activity').every(a => a.subjects.length > 0)).toBe(true);
    // The existing visualization statuses are untouched.
    expect(Object.values(visualizations).filter(v => v.status === 'implemented')).toHaveLength(20);
  });

  it('assigns tiers as planned: one sandbox (SQL), precomputed model outputs, nothing that needs a backend', () => {
    const tiers = (tier: string) => activities.filter(a => a.type === 'activity' && a.tier === tier).map(a => a.id);
    // F.1c: query plans are the learner's SQL run in the same sandbox, so query-plan is T2 too.
    expect(tiers('T2')).toEqual(['protocol-sequence', 'query-plan', 'sql-playground']);
    expect(tiers('T3').sort()).toEqual(['diffusion-steps', 'embedding-space', 'eval-dashboard', 'latent-space', 'multimodal-pipeline', 'prompt-lab', 'rag-explorer', 'training-curves']);
    expect(tiers('T4')).toEqual([]);
    expect(getActivity('sql-playground')).toMatchObject({ runtime: 'browser-sandbox', inputs: ['sql'], subjects: ['databases', 'information-systems'], availability: 'implemented', version: '1.0.0' });
    expect(activitiesOfIsland('databases').map(a => a.id)).toContain('sql-playground');
  });

  it('derives inputs and subjects from the lessons', () => {
    expect(getActivity('stack-queue')?.inputs).toEqual(['preset', 'custom-values']);
    expect(getActivity('variable-state')?.subjects).toEqual(expect.arrayContaining(['foundations', 'programming-languages']));
    expect(getActivity('lab:bfs')?.subjects).toEqual(expect.arrayContaining(['labs', 'algorithms']));
  });

  it('catches a wrong runtime, a backend activity and an unknown island', () => {
    const edit = (id: string, change: Partial<ActivityMeta>) => activities.map(a => a.id === id ? { ...a, ...change } : a);
    expect(validateActivities(edit('sql-playground', { runtime: 'browser' }), islandIds).join('\n')).toMatch(/tier T2 runs on browser-sandbox/);
    expect(validateActivities(edit('prompt-lab', { tier: 'T4', runtime: 'server' }), islandIds).join('\n')).toMatch(/prompt-lab: T4 needs a backend/);
    expect(validateActivities(edit('heap', { subjects: ['nowhere'] }), islandIds).join('\n')).toMatch(/heap: unknown island nowhere/);
  });
});
