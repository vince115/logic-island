import type { Language } from '@/content/courses';
import type { AlgorithmId } from '@/lib/engine';
import { parseLessonId, type AnyLessonId, type LessonNumber } from '@/content/world/lesson-id';
import { compare, LANGUAGES, OPTIONAL_LANGUAGES, PLAYGROUND_LIMIT, TRY_IT_LIMIT, type Comparison, type LessonLanguage } from './page-values';
import { DATASET_IDS, type DatasetId } from '@/lib/sql/datasets';
import type { SqlCheckSpec, SqlProbe, SqlTable } from '@/lib/sql/engine';
import type { ErModel, ErRole, ErTerm } from '@/lib/er/model';
import type { FD, NormalForm } from '@/lib/normalization/fd';
import type { PlanRequirement } from '@/lib/sql/plan';
import type { TimelineScript } from '@/lib/txn/recovery';
import { MODEL_LEVELS, type Anomaly, type Level, type Model, type Schedule } from '@/lib/txn/schedule';
import type { TxAnswer, TxTask } from '@/lib/txn/check';
import type { SequenceStrategy } from '@/lib/sql/sequence';
import type { BackupPlan, RecoveryOption, RecoverySteps, RecoveryTarget, ReplicationScenario } from '@/lib/ops/sim';
import { opsTaskProblems, type OpsAnswer, type OpsTask } from '@/lib/ops/check';
import { checkNetworkAnswer, expectedNetworkAnswer, LAYER_MODELS, networkSceneProblems, type NetworkScene, type NetworkTask } from '@/lib/network/model';
import type { SqlValue } from '@/lib/sql/engine';
import { terminalContentProblems, type TerminalLessonContent } from '@/lib/terminal/lesson';
import { agentContentProblems, agentExplorers, type AgentLessonContent } from '@/lib/agent/lesson';
import { llmContentProblems, llmExplorers, type LlmLessonContent } from '@/lib/llm/lesson';
import { isNetwork, isSurface } from '@/lib/ml/deep';
import { isAssemble, isStages } from '@/lib/ml/assemble';
import { isMelody } from '@/lib/ml/sequence';
import { isVideo } from '@/lib/ml/video';
import { isDiffusion, isDuel, isEdit, isFlow, isGuide, isLatent } from '@/lib/ml/generate';
import { isCheckpoint, isClinic, isGraph, isTraining, isTransfer } from '@/lib/ml/learn';
import { isBlock, isRecurrent, isSelfAttention, isWindow } from '@/lib/ml/sequential';
import { isScaling } from '@/lib/ml/budget';
import { isServing } from '@/lib/ml/deploy';
import { isVision } from '@/lib/ml/vision';
import { isClassification, isClustering, isMetric, isRegression, isTree, mlContentProblems, type MlLessonContent } from '@/lib/ml/lesson';
import { webContentProblems, type WebLessonContent } from '@/lib/webcode/lesson';
import { devopsContentProblems } from '@/lib/devops/check';
import { pipelineChecks } from '@/lib/devops/pipeline-check';
import { retrainChecks } from '@/lib/devops/retrain-check';
import { driftChecks } from '@/lib/devops/drift-check';
import { scalingChecks } from '@/lib/devops/scaling-check';
import { devopsExplorers, type DevopsLessonContent } from '@/lib/devops/types';
import { caseContentProblems } from '@/lib/case/validate';
import type { CaseLessonContent } from '@/lib/case/types';
import { modelContentProblems } from '@/lib/model/validate';
import type { ModelLessonContent } from '@/lib/model/types';
import { unsetMarkup } from './prose';
import { PYTHON_ENVIRONMENT_IDS, PYTHON_ENVIRONMENTS, type PythonEnvironmentId } from './python-environments';

export * from './page-values';

/*
 * Phase E curriculum: the shape of the 60 lessons and of a lesson's full content, and the checks every lesson must
 * pass (validateCurriculum). Lesson data lives in lessons.ts and content/*.ts; components only render it.
 * See docs/curriculum/LESSON_CONTENT_SCHEMA.md.
 */

/** Code in the three languages every lesson has, plus JavaScript where the lesson offers it. */
export type LessonCode = Record<Language, string> & Partial<Record<'JavaScript', string>> | PythonCode;
/**
 * AIF-0 (2026-11-22): a python-code lesson (the AI islands, whose blueprint exercises are code-python) has Python only;
 * the other languages are absent, never empty strings.
 */
export type PythonCode = { Python: string; 'C++'?: undefined; Java?: undefined; JavaScript?: undefined };
export const PYTHON_LANGUAGES = ['Python'] as const satisfies readonly Language[];
/** Phase F.1a: the database island joins with its first lessons (DB01–DB05); the rest of its 20 are planned in src/content/world. */
// 2026-11-20: the islands with written lessons, in the world registry's order (programming-languages is the CS region's
// fourth island, databases its fifth), so a database lesson may require a programming-languages one (DB16 → PL02).
// CN-1 (2026-11-22): the computer-networks island joins with CN01–CN05 (it was prepared for authoring in CN-0).
// AIF-1 (2026-11-22): the AI foundations island joins with AIF01–AIF05 (prepared in AIF-0).
// LNX-1 (2026-11-22): the Linux systems island joins with LNX01–LNX04 (prepared in LNX-0).
// WEB-1 (2026-11-23): the web foundations island joins with WEB01–WEB04 (prepared in WEB-0); in the world registry's order it comes before the systems region.
// LLM-1 (2026-11-22): the large-language-models island joins with LLM01–LLM03 (prepared in LLM-0), after AI foundations in the AI region.
// RWD-1 (2026-11-23): the responsive design island joins with RWD01–RWD04, after web foundations in the web region.
// MOB-1 (2026-11-23): the mobile apps island joins with MOB01–MOB04, after responsive design in the web region.
// SA-1 (2026-12-04): the systems-analysis island (系統分析與設計島) joins with SA01–SA05 (prepared in SA-0a), after networks
// in the world's order (the cs region: PL, DB, CN, SA, MIS).
// MIS-1 (2026-12-04): the information-systems island (管理資訊系統島) joins with MIS01–MIS03 (prepared in MIS-0), after
// systems-analysis (the cs region's last island).
// UI-1 (2026-12-06): the ui-design island (UI 設計島) joins with UI01–UI04 (prepared in UI-0c), after generative-ai: the
// world's regions are cs, ai, design, web, sys (src/content/world/types.ts REGION_IDS), and UI is the design region's
// first island (and its first open one), so it sits between the ai region's last island and the web region's first.
// IXD-1a (2026-12-07): the interaction-design island (互動設計島) joins with IXD01–IXD03 (prepared in IXD-0), right after
// ui-design: the design region's order is UI, UX, IXD, DSY (UX is not open), so it is the design region's second open island.
// DSY-1 (2026-12-09): the design-systems island (設計系統島) joins with DSY01–DSY03, right after interaction-design (the
// design region's last island; UX is still not open). It registers and publishes in one step, as OPS did: no prepared step.
// CLD-0 + CLD-1 (2026-12-09): the cloud-infrastructure island joins with CLD01–CLD02 between network-servers and devops-cicd
// (the systems region's order), docs/curriculum/CLD0_CLOUD_CAPABILITY.md.
// ML-1 (2026-12-11): the machine-learning island joins with ML01–ML04 (ml-explorer, python-code with the science
// environment), between ai-foundations and large-language-models (the AI region's order), docs/curriculum/MACHINE_LEARNING_ISLAND.md.
// UX-1 (2026-12-11): the ux-research island (UX 研究島) joins with UX01–UX04 between ui-design and interaction-design (the
// design region's order), docs/curriculum/UX0_UX_RESEARCH_CAPABILITY.md: case-analysis, with BPMN (MD2) in UX02. It
// registers and publishes in one step, as OPS and DSY did. Every island of the design region is open.
// DL-1 (2026-12-14): the deep-learning island joins with DL01–DL03 (ml-explorer, its network and loss-surface explorers,
// ENG-DL1) between machine-learning and large-language-models (the AI region's order), docs/curriculum/DEEP_LEARNING_ISLAND.md.
// AG-1 (2026-12-17): the ai-agents island (AI 代理島) joins with AG01 and AG02 (agent-explorer) between generative-ai and ai-engineering (the AI region's
// order), docs/curriculum/AG0_AGENT_CAPABILITY.md. It was the last one without a lesson: every island of the plan is open.
export const ISLAND_IDS = ['foundations', 'structures', 'algorithms', 'programming-languages', 'databases', 'networks', 'systems-analysis', 'information-systems', 'ai-foundations', 'machine-learning', 'deep-learning', 'large-language-models', 'generative-ai', 'ai-agents', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps', 'linux-systems', 'docker-containers', 'network-servers', 'cloud-infrastructure', 'devops-cicd', 'kubernetes-reliability'] as const;
/**
 * CN-0 (2026-11-21): islands registered for authoring before their first lesson is written. Their prefix and lesson
 * capability are known (so their lessons can be written and validated), but they are not curriculum islands yet: no
 * catalog section, no unit, no page, and validateCurriculum rejects a lesson of theirs until the island moves to
 * ISLAND_IDS together with its first written lesson (as the database and programming-languages islands joined).
 */
// AIF-0 (2026-11-22): the AI foundations island, written with the python-code capability.
// LNX-0 (2026-11-22): the Linux systems island, written with the terminal capability.
// SRV-0 (2026-11-22): the network and servers island, written with the terminal capability (and network-protocol scenes).
// SRV-1 (2026-11-22): the network and servers island joins with SRV01–SRV03 (prepared in SRV-0).
// LLM-0 (2026-11-22): the large-language-models and generative-ai islands, written with the llm-explorer capability
// (alone, or with python-code), docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md.
// LLM-1 (2026-11-22): the large-language-models island joins with LLM01–LLM03 (prepared in LLM-0); generative-ai stays prepared.
// WEB-0 (2026-11-23) prepared the web foundations island, which WEB-1 moved to ISLAND_IDS.
// GEN-1 (2026-11-23): the generative-ai island joins with GEN01–GEN02 (prepared in LLM-0), after large-language-models.
// DKR-0 (2026-11-23): the docker-containers island, written with the terminal capability (engine stage E20 containers on)
// and network-protocol scenes for its architecture and pipeline overviews (docs/curriculum/DKR0_CONTAINER_CAPABILITY.md).
// DKR-1 (2026-11-23): the docker-containers island joins with DKR01–DKR04, between the Linux systems and network servers islands (the world's order).
// RWD-1 (2026-11-23): the responsive design island joined ISLAND_IDS with RWD01–RWD04 (web-code, pages checked at several widths).
// CICD-0 (2026-11-23): the devops-cicd island, written with the new devops-explorer capability (deployment histories and
// DORA metrics, the deployment-simulator) and the terminal capability (git, gh and workflows from engine stage E25),
// docs/curriculum/CICD0_DEVOPS_CAPABILITY.md. CICD-1 moves it to ISLAND_IDS after network-servers.
// CICD-1 (2026-11-23): the devops-cicd island joins with CICD01, after network-servers (the world's order: the cloud
// infrastructure island between them is still planned).
// KUB-0 (2026-11-24): the kubernetes-reliability island is prepared for authoring, written with the terminal capability
// (engine stages E32–E40: a simulated cluster driven with kubectl, from E32 cluster on), network-protocol scenes (KUB02,
// KUB07) and the devops-explorer (KUB12–KUB14), docs/curriculum/KUB0_KUBERNETES_CAPABILITY.md. KUB-1 moves it to
// ISLAND_IDS after devops-cicd.
// KUB-1 (2026-11-24): the kubernetes-reliability island joins with KUB01–KUB04, after devops-cicd (the world's order);
// nothing is prepared.
// SA-0a (2026-12-04): the systems-analysis island (系統分析與設計島) is prepared for authoring, written with the new
// case-analysis capability (engine stages CA1–CA3; docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md). SA01–SA05 can be
// written (saFromBlueprint, SA_SHAPES); the model-diagram capability for SA06 on is not built. SA-1 moves the island to
// ISLAND_IDS after networks with SA01.
// SA-1 (2026-12-04): the systems-analysis island joins ISLAND_IDS with SA01–SA05; nothing is prepared.
// MIS-0 (2026-12-04): the information-systems island (管理資訊系統島) is prepared for authoring on the existing
// case-analysis capability (engine stages CA1–CA3, no new stage; docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md).
// MIS01–MIS03 can be written (misFromBlueprint, MIS_SHAPES); MIS04 on wait for the product owner's decision (§9.1, 1) and
// for CA7–CA11. MIS-1 moves the island to ISLAND_IDS after systems-analysis with MIS01.
// MIS-1 (2026-12-04): the information-systems island joins ISLAND_IDS with MIS01–MIS03; nothing is prepared.
// UI-0c (2026-12-06): the UI design island (UI 設計島) is prepared for authoring on the web-code capability with its design
// stages (W15, W16 checks and the W18 control panel), paired with case-analysis for the owner-approved † exercises
// (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, §6.2a item 1). UI01–UI07 can be written (uiFromBlueprint, UI_SHAPES);
// UI08 on wait for W17 and CA4 and have no row yet. UI-1 moves the island to ISLAND_IDS after generative-ai with UI01.
// UI-1 (2026-12-06): the ui-design island joins ISLAND_IDS with UI01–UI04; nothing is prepared.
// IXD-0 (2026-12-07): the interaction-design island (互動設計島) is prepared for authoring on the pairing UI-0c built for
// it: web-code (W5's accessibility checks, W15, W16 and the W18 panel) with case-analysis (CA1, CA2), no new capability,
// activity, pairing rule or engine stage (docs/curriculum/IXD0_INTERACTION_DESIGN_CAPABILITY.md); reversible. IXD01–IXD05
// have provisional rows (ixdFromBlueprint, IXD_SHAPES) that assume the recommended default of D1, an open product owner's
// decision: no IXD lesson is written before it is decided. IXD06 on have no row yet. IXD-1 moves the island to ISLAND_IDS with IXD01.
// IXD-1a (2026-12-07): the interaction-design island joins ISLAND_IDS with IXD01–IXD03 (they hold under either option of
// D1); nothing is prepared.
export const PREPARED_ISLAND_IDS = [] as const;
export type IslandId = typeof ISLAND_IDS[number] | typeof PREPARED_ISLAND_IDS[number];
/**
 * F = 基礎程式島, D = 資料結構島, A = 演算法島, then a two-digit position (F01..F20). Phase F.0: the number is two digits in
 * the type too (it was any string, so DB01 or AG01 type-checked as a D or A lesson); IDs of every island, planned ones
 * included, are AnyLessonId in src/content/world/lesson-id.ts and are always parsed with their whole prefix.
 */
export type LessonPrefixWritten = 'F' | 'D' | 'A' | 'DB' | 'PL' | 'CN' | 'AIF' | 'LNX' | 'SRV' | 'LLM' | 'GEN' | 'WEB' | 'RWD' | 'MOB' | 'DKR' | 'CICD' | 'KUB' | 'FE' | 'SA' | 'MIS' | 'UI' | 'UX' | 'IXD' | 'OPS' | 'CLD' | 'DSY' | 'ML' | 'DL' | 'AG';
export type LessonId = `${LessonPrefixWritten}${LessonNumber}`;
/** 2026-11-20 (course production, batch 1): the programming-languages island (PL) joins with its first written lessons. */
export const ISLAND_PREFIX: Record<IslandId, LessonPrefixWritten> = { foundations: 'F', structures: 'D', algorithms: 'A', databases: 'DB', 'programming-languages': 'PL', networks: 'CN', 'ai-foundations': 'AIF', 'linux-systems': 'LNX',
  'network-servers': 'SRV', 'large-language-models': 'LLM', 'generative-ai': 'GEN', 'web-foundations': 'WEB', frontend: 'FE', 'responsive-design': 'RWD', 'mobile-apps': 'MOB', 'docker-containers': 'DKR', 'devops-cicd': 'CICD',
  'kubernetes-reliability': 'KUB', 'systems-analysis': 'SA', 'information-systems': 'MIS', 'ui-design': 'UI',
  'ux-research': 'UX', 'interaction-design': 'IXD', 'ai-engineering': 'OPS', 'cloud-infrastructure': 'CLD', 'design-systems': 'DSY', 'machine-learning': 'ML', 'deep-learning': 'DL', 'ai-agents': 'AG' };

/**
 * Phase F.1a: a lesson taught in a query language instead of the four programming languages. A SQL lesson has no program
 * tabs (`supportedLanguages` is empty), and its examples and exercises are SQL (`content.sql`), run in the SQL playground.
 */
export const QUERY_LANGUAGES = ['SQL'] as const;
export type QueryLanguage = typeof QUERY_LANGUAGES[number];
/** WEB-0: the languages of a web page; a web-code lesson's quiz may show a snippet in any of them. */
// FE-0 (W11): TypeScript too, for the lessons whose pages have a script.ts.
export const WEB_LANGUAGES = ['HTML', 'CSS', 'JavaScript', 'TypeScript'] as const;
export type WebLanguage = typeof WEB_LANGUAGES[number];
/**
 * Interactive activities a lesson can carry besides its visualization type (src/content/world/activities.ts). A lesson
 * with an activity is a database lesson: no program tabs; Phase F.1b adds the ER builder and the normalization steps.
 */
export const LESSON_ACTIVITIES = ['sql-playground', 'erd-builder', 'normalization-steps', 'query-plan', 'transaction-timeline',
  'protocol-sequence', 'architecture-diagram', 'ds-comparison', 'challenge-stages', 'packet-journey', 'network-sequence', 'terminal-sim',
  'token-explorer', 'sampling-explorer', 'embedding-space', 'prompt-lab', 'tool-call-trace', 'rag-explorer', 'guardrail-sim', 'eval-dashboard', 'dom-explorer', 'deployment-simulator', 'monitoring-dashboard', 'pipeline-diagram',
  // SA-0a: the case-analysis capability's two activities (uml-designer and process-model come with model-diagram).
  // MIS-3a (CA8): kpi-dashboard, the information-systems island's dashboards (MIS07, MIS09, MIS12), on case-analysis too.
  'case-analysis', 'requirements-board', 'kpi-dashboard',
  // ENG-ML1a: the ml-explorer capability's first activity (the machine-learning island; ME0).
  // ENG-ML2a: regression (ME1): a line by hand, gradient descent, polynomials, ridge and lasso.
  // ENG-ML3a: classification (ME2): k-NN, logistic regression, softmax, naive Bayes.
  // ENG-ML4a: trees (ME3). ENG-ML7a: clustering (ME5). ENG-ML8a: evaluation metrics (ME6).
  'data-explorer', 'regression-explorer', 'classification-explorer', 'decision-tree-explorer', 'clustering-explorer', 'metric-explorer',
  // ENG-DL1: the same capability's network and activation explorers (DE1) and loss surfaces (DE2), the deep-learning island's.
  'nn-forward', 'gradient-descent',
  // ENG-DL2: the same capability's computational graphs and backpropagation (DE3), and training in the browser (DE4).
  'backprop-graph', 'training-curves',
  // ENG-DL5: the same capability's convolution and architecture explorers (DE5).
  'conv-visualizer',
  // ENG-DL10: the same capability's requests answered in batches (DL24); the blueprint's deployment-simulator, which is devops-explorer's name for a rollout.
  'inference-queue',
  // ENG-LLM-A: a scaling law and what a budget buys (LLM06); the blueprint's cost-calculator, a name other islands use for another sum.
  'scaling-budget',
  // ENG-LLM-J: what a reward does to a model's answers, and two people choosing between answers (LLM19); the blueprint's pipeline-diagram, which is devops-explorer's.
  'preference-lab',
  // ENG-LLM-K: LoRA (LLM21); the blueprint's training-curves, which is ml-explorer's.
  'adapter-lab',
  // ENG-LLM-L: what happens when a model writes (LLM22); the blueprint's attention-explorer, which is ml-explorer's.
  'inference-lab',
  // ENG-LLM-M: fewer bits for a weight (LLM23); the blueprint's cost-calculator, a name that other lessons use for other sums.
  'quantization-lab',
  // ENG-DL6: scaled dot-product attention over a few tokens (DL16, DL17).
  'attention-explorer',
  // ENG-GEN2: the same capability's latent spaces (GE1) and diffusion (GE3), the generative-AI island's; its GAN (GE2) is a training-curves activity.
  'latent-space', 'diffusion-steps',
  // ENG-GEN4: how the parts of a generative system fit together (stages, attention, several conditions).
  'multimodal-pipeline',
  // ENG-GEN6: a melody made one note at a time from counted contexts (GE10); DL15 and DL20 are to plug other models in.
  'sequence-model',
  // MD1 (SA-0b): the model-diagram capability's first activity (process-model comes with MD2).
  // UI-0c: the UI design island's hierarchy and grouping lessons (UI02, UI03): pages whose design values the learner sets.
  'uml-designer', 'visual-hierarchy',
  // MD2: process models (BPMN with pools and lanes, DFD with levels) built with the same structured editor (model-diagram).
  'process-model',
  // AG-1: the agent-explorer capability's first activity (the AI agents island): one run of a fixed flow or of an agent (AE1).
  'agent-workflow',
  // AG-8 (AG15): a team of agents on one piece of research (AE2 `team`).
  'multi-agent-board',
  // AG-4: what a long task sends again and again (AG08, AE4).
  'memory-inspector',
  // AG-12 (AG23): what a task costs in points and in seconds (AE1 `cost`); the blueprint's name, which other islands use for another sum.
  'cost-calculator'] as const;
export type LessonActivity = typeof LESSON_ACTIVITIES[number];

/**
 * Phase F.1b: what a lesson is taught and practised with, declared on every lesson, never inferred from a field that is
 * missing. program-code: examples and exercises in the program languages (`supportedLanguages`, `content.examples`);
 * sql: SQL examples, the SQL playground and SQL exercises (`queryLanguage: 'SQL'`, `content.sql`); er-diagram: ER diagrams
 * and the ER builder (`content.er`); normalization: worked normalization, the workbench and its exercises
 * (`content.normalization`). A lesson declares every capability it uses (DB09: sql and er-diagram; DB10: sql and
 * normalization), since each needs its own content, page part and checks; program-code stands alone, except that (MD3) a
 * lesson may also have modeling and case-analysis exercises. New kinds of
 * lesson (UML, networks, AI) add a capability here instead of being told apart by what they lack. Phase F.1c adds
 * query-plan (B+ trees, EXPLAIN QUERY PLAN and plan requirements; with sql) and transaction-timeline (`content.transactions`).
 * Phase F.1d adds driver-code (application code in Python and JavaScript, run by the tests, and Java, compiled:
 * `content.driverCode`), protocol-sequence (the round trips an application makes: `content.sequences`),
 * architecture-diagram (backup, replication and failover simulations: `content.ops`) and visualization (one of the
 * shared visualizations, ds-comparison or challenge-stages: `content.visualization`). CN-0 adds network-protocol: fixed
 * network scenes (nodes, messages with their headers by layer, node tables) and exercises answered from them
 * (`content.network`, src/lib/network/model.ts). It is its own capability: protocol-sequence keeps meaning the SQL round
 * trips of the database lessons. AIF-0 adds python-code: a program lesson in Python only (supportedLanguages ['Python']),
 * for the islands whose blueprint exercises are code-python; program-code keeps requiring C++, Java and Python. LNX-0
 * adds terminal: small machines as data, transcripts replayed on them and exercises checked by replaying the learner's
 * commands in the simulated shell (`content.terminal`, src/lib/terminal/lesson.ts). LLM-0 adds llm-explorer: a BPE
 * tokenizer, a recorded toy model's next-token distribution and hand-written embedding vectors, all illustrative data
 * computed in the browser, with exercises checked by value (`content.llm`, src/lib/llm/lesson.ts). It is the one
 * capability python-code may be combined with (an LLM lesson may also implement BPE or cosine similarity in Python).
 * WEB-0 adds web-code: small web pages (HTML with optional CSS and JavaScript) shown in a sandboxed frame in the
 * learner's browser, with exercises checked by steps run on the page the browser built (`content.webCode`,
 * src/lib/webcode/lesson.ts). CICD-0 adds devops-explorer: authored deployment histories with their DORA metrics and a
 * minute-by-minute rollout simulator (recreate, rolling, blue-green, canary with gates, migrations, feature flags), all
 * integer arithmetic in the browser, with exercises whose answers are computed from the data (`content.devops`,
 * src/lib/devops). D3 adds monitoring dashboards (per-minute series, incidents, alert rules evaluated minute by minute)
 * for the monitoring-dashboard activity, D4 centralized logs (filters, group counts, correlation ids, masking, retention),
 * D5 distributed traces (sampling, cardinality) and D6 SLOs (error budgets, burn-rate alerts, SLA credits) as part of it. It may be combined with terminal and visualization only.
 * SA-0a adds case-analysis: illustrative scenarios (tables, cards, decision tables, cash flows) and exercises that
 * classify, order, fill a matrix, complete a decision table or answer values computed from the scenario with fixed
 * arithmetic (`content.cases`, src/lib/case). It may be combined with visualization only (model-diagram comes later).
 * MD1 (SA-0b) adds model-diagram: typed diagrams in the site's own notation subsets (MD1: use-case), drawn as SVG on the
 * server with a text version, and build exercises the learner composes from a term bank with a structured editor (no
 * canvas, no dragging), checked by structure: the notation's rules, each marked standard or lesson (this site's
 * stricter teaching rule, §14.1a), and the exercise's assertions (`content.models`, src/lib/model). It pairs with
 * case-analysis (and case-analysis with it) and visualization, and since MD3 with program-code (§14.1a, 1: the owner's
 * decision for SA's † lessons): the lesson keeps its own code examples and exercises, and its diagrams, scenarios and
 * their exercises come beside them, as LLM-0's explorers do.
 * UI-0c: and with web-code (the product owner's decision for UI and IXD): the lesson's pages and its cases side by side.
 * ENG-ML1a adds ml-explorer: small illustrative datasets with data explorers (table, statistics, charts, preparation and
 * simple scores) and exercises whose answers are computed from the data (`content.ml`, src/lib/ml). Like llm-explorer it
 * stands alone or beside python-code. ML-7c: the island's capstone (activity challenge-stages) adds visualization for its
 * stages, and may use any of the island's explorers. LLM-4d: so does the language-model island's (LLM25).
 * AG-1 adds agent-explorer: runs of fixed flows and agents on small tables, votes and checked chains of reasoning, and exercises worked out of them
 * (`content.agents`, src/lib/agent, docs/curriculum/AG0_AGENT_CAPABILITY.md). It may be combined with python-code, llm-explorer and visualization.
 */
export const LESSON_CAPABILITIES = ['program-code', 'sql', 'er-diagram', 'normalization', 'query-plan', 'transaction-timeline',
  'driver-code', 'protocol-sequence', 'architecture-diagram', 'visualization', 'network-protocol', 'python-code', 'terminal', 'llm-explorer', 'web-code',
  'devops-explorer', 'case-analysis', 'ml-explorer', 'model-diagram', 'agent-explorer'] as const;
export type LessonCapability = typeof LESSON_CAPABILITIES[number];
export const hasCapability = (lesson: Pick<LessonMeta, 'capabilities'>, capability: LessonCapability) => lesson.capabilities.includes(capability);
/**
 * AIF-0: a lesson taught in program code: program-code (C++, Java and Python, optionally JavaScript) or python-code
 * (Python only). Both have code examples and exercises run by tests/curriculum-code.test.ts in their own languages.
 */
export const hasProgramCode = (lesson: Pick<LessonMeta, 'capabilities'>) => hasCapability(lesson, 'program-code') || hasCapability(lesson, 'python-code');
/** The activity each database capability's lessons may name (the blueprint's `activity`). AG-1: one activity may belong to two capabilities. */
const CAPABILITY_ACTIVITY: Record<LessonActivity, LessonCapability | readonly LessonCapability[]> = { 'sql-playground': 'sql', 'erd-builder': 'er-diagram', 'normalization-steps': 'normalization',
  'query-plan': 'query-plan', 'transaction-timeline': 'transaction-timeline', 'protocol-sequence': 'protocol-sequence',
  'architecture-diagram': 'architecture-diagram', 'ds-comparison': 'visualization', 'challenge-stages': 'visualization',
  // CN-0: a network lesson's packets through the layers and its message sequences are both drawn from network scenes.
  'packet-journey': 'network-protocol', 'network-sequence': 'network-protocol',
  // LNX-0: a Linux lesson's commands run in the simulated terminal.
  'terminal-sim': 'terminal',
  // LLM-0: the three explorers of the language-model lessons.
  'token-explorer': 'llm-explorer', 'sampling-explorer': 'llm-explorer', 'embedding-space': 'llm-explorer',
  // ENG-LLM-C: a chat as tokens and a set of instructions (LLM08), a call and its retries (LLM09); ENG-LLM-D: versions of a prompt on the same cases (LLM10); ENG-LLM-E: what a chat sends again, and a prompt cache (LLM11).
  // AG-1: and asking many times, with a chain of reasoning (AG02), on agent-explorer.
  'prompt-lab': ['llm-explorer', 'agent-explorer'],
  // ENG-LLM-G: one tool, asked for once, in six steps (LLM13).
  // AG-2: and of the agents: a conversation with tools (AE1 `calls`), and which tool is taken (AE3).
  'tool-call-trace': ['llm-explorer', 'agent-explorer'],
  // ENG-LLM-H: passages looked up for a question, and an answer held against them (LLM14).
  // AG-5: and the passages looked up round after round, by an agent (AG10, AE `rounds`).
  'rag-explorer': ['llm-explorer', 'agent-explorer'],
  // ENG-LLM-I: messages past the checks beside a model (LLM18); ENG-LLM-J: preferences (LLM19).
  'guardrail-sim': ['llm-explorer', 'agent-explorer'], 'preference-lab': 'llm-explorer',
  // ENG-LLM-D: two models on the same questions, and a model as the judge (LLM20).
  // AG-10 (AG20, AG21): and a task run many times, and a benchmark taken apart (AE6 `trials`, `benchmark`), on agent-explorer.
  'eval-dashboard': ['llm-explorer', 'agent-explorer'],
  // ENG-LLM-K: what a low rank can learn, and the memory of tuning (LLM21; the blueprint's training-curves is ml-explorer's).
  'adapter-lab': 'llm-explorer',
  // ENG-LLM-L: the cache of keys and values, places in a batch, a draft of a small model (LLM22; the blueprint's attention-explorer is ml-explorer's).
  'inference-lab': 'llm-explorer',
  // ENG-LLM-M: numbers in four formats, and 64 weights on a grid (LLM23; the blueprint's cost-calculator is also what OPS16 and AG23 call another sum).
  'quantization-lab': 'llm-explorer',
  // WEB-0: a web lesson's pages run in a sandboxed frame, beside the DOM the browser built from them.
  'dom-explorer': 'web-code',
  // CICD-0: the devops-explorer's deployment histories and rollout simulator (D1, D2), and its dashboards and alert rules (D3); its machine-learning pipelines (D7, OPS09).
  'deployment-simulator': 'devops-explorer', 'monitoring-dashboard': 'devops-explorer', 'pipeline-diagram': 'devops-explorer',
  // SA-0a: case studies, decision tables and feasibility arithmetic (case-analysis), and requirements boards with the same tools.
  'case-analysis': 'case-analysis', 'requirements-board': 'case-analysis',
  // MIS-3a: KPI dashboards are case-analysis scenarios with derived columns and server-drawn charts (CA7, CA8).
  'kpi-dashboard': 'case-analysis',
  // MD1: UML diagrams built with the structured editor (model-diagram).
  'uml-designer': 'model-diagram',
  // UI-0c: a visual hierarchy is set on a page (W18's controls) and measured there (W15, W16 checks).
  'visual-hierarchy': 'web-code',
  // MD2: BPMN and DFD built with the structured editor (model-diagram).
  'process-model': 'model-diagram',
  // ENG-ML1a: a machine-learning lesson's datasets, explored and prepared in the browser.
  'data-explorer': 'ml-explorer',
  // ENG-ML2a: the same capability's regression explorers (ME1).
  'regression-explorer': 'ml-explorer',
  // ENG-ML3a: the same capability's classification and naive Bayes explorers (ME2).
  'classification-explorer': 'ml-explorer',
  // ENG-ML4a: the same capability's tree and ensemble explorers (ME3).
  'decision-tree-explorer': 'ml-explorer',
  // ENG-ML7a: the same capability's k-means explorer (ME5).
  'clustering-explorer': 'ml-explorer',
  // ENG-ML8a: the same capability's metric and error explorers (ME6).
  'metric-explorer': 'ml-explorer',
  // ENG-DL1: the same capability's network, activation and loss-surface explorers (DE1, DE2).
  'nn-forward': 'ml-explorer', 'gradient-descent': 'ml-explorer',
  // ENG-DL2: the same capability's graph, backpropagation and training explorers (DE3, DE4).
  'backprop-graph': 'ml-explorer', 'training-curves': 'ml-explorer',
  // ENG-DL5: the same capability's convolution and architecture explorers (DE5).
  'conv-visualizer': 'ml-explorer', 'attention-explorer': 'ml-explorer',
  // ENG-DL10: the same capability's serving explorer.
  'inference-queue': 'ml-explorer',
  // ENG-LLM-A: the same capability's scaling explorer.
  'scaling-budget': 'ml-explorer',
  // ENG-GEN2: the same capability's latent-space and diffusion explorers (GE1, GE3).
  'latent-space': 'ml-explorer', 'diffusion-steps': 'ml-explorer',
  // ENG-GEN4: the same capability's stages, attention and control explorers (GE6–GE8).
  'multimodal-pipeline': 'ml-explorer',
  // ENG-GEN6: the same capability's melody explorer (GE10).
  'sequence-model': 'ml-explorer',
  // AG-1: the same request done by a fixed flow and by an agent (AE1).
  'agent-workflow': 'agent-explorer',
  // AG-8 (AG15): a team of agents on one piece of research (AE2 `team`).
  'multi-agent-board': 'agent-explorer',
  // AG-4: the requests of a long task (AE4 `trim`).
  'memory-inspector': 'agent-explorer',
  // AG-12 (AG23): what a task costs in points and in seconds.
  'cost-calculator': 'agent-explorer' };
/** LLM-0: the activities of the llm-explorer capability, and the explorers of `content.llm` each one needs. */
export const LLM_ACTIVITIES = ['token-explorer', 'sampling-explorer', 'embedding-space', 'prompt-lab', 'tool-call-trace', 'rag-explorer', 'guardrail-sim', 'preference-lab', 'eval-dashboard', 'adapter-lab', 'inference-lab', 'quantization-lab'] as const satisfies readonly LessonActivity[];
const LLM_ACTIVITY_PART = { 'token-explorer': ['tokenizers', 'contexts'], 'sampling-explorer': 'samplers', 'embedding-space': ['embeddings', 'graphs'], 'prompt-lab': ['chats', 'calls', 'evals', 'structured'], 'tool-call-trace': 'tools', 'rag-explorer': ['passages', 'chunkings', 'hybrids'], 'guardrail-sim': 'guards', 'preference-lab': 'preferences', 'eval-dashboard': ['grades', 'goldens', 'distances'], 'adapter-lab': 'adapters', 'inference-lab': 'inferences', 'quantization-lab': 'quantizers' } as const;
/** AG-1: the activities of the agent-explorer capability, the explorers of `content.agents` each one needs, and the capabilities it may be combined with. */
export const AGENT_ACTIVITIES = ['agent-workflow', 'prompt-lab', 'tool-call-trace', 'memory-inspector', 'rag-explorer', 'multi-agent-board', 'guardrail-sim', 'eval-dashboard', 'cost-calculator'] as const satisfies readonly LessonActivity[];
const AGENT_ACTIVITY_PART = { 'agent-workflow': ['runs', 'flows'], 'prompt-lab': ['repeats'], 'tool-call-trace': ['calls', 'choices', 'faults', 'traces'], 'memory-inspector': ['memories'], 'rag-explorer': ['rounds'], 'multi-agent-board': ['teams'], 'guardrail-sim': ['policies'], 'eval-dashboard': ['trials', 'benchmarks'], 'cost-calculator': ['costs'] } as const;
const AGENT_COMPANIONS: readonly LessonCapability[] = ['agent-explorer', 'python-code', 'llm-explorer', 'visualization'];
/** ENG-ML1a: the activities of the ml-explorer capability (ME0: data-explorer, docs/curriculum/ML1A_DATA_EXPLORER.md; ME1: regression-explorer, ML2A_REGRESSION_EXPLORER.md; ME2: classification-explorer, ML3A_CLASSIFICATION_EXPLORER.md; ME3: decision-tree-explorer, ML4A_TREE_EXPLORER.md; ME5: clustering-explorer, ML7A_CLUSTERING_EXPLORER.md; ME6: metric-explorer, ML8A_METRIC_EXPLORER.md; DE1 and DE2: nn-forward and gradient-descent, DL1A_NETWORK_SURFACE_ENGINE.md; DE3 and DE4: backprop-graph and training-curves, DL2A_GRAPH_TRAINING_ENGINE.md; GE1 and GE3: latent-space and diffusion-steps, GEN2_GENERATIVE_ENGINES.md). */
export const ML_ACTIVITIES = ['data-explorer', 'regression-explorer', 'classification-explorer', 'decision-tree-explorer', 'clustering-explorer', 'metric-explorer', 'nn-forward', 'gradient-descent', 'backprop-graph', 'training-curves', 'conv-visualizer', 'inference-queue', 'scaling-budget', 'attention-explorer', 'latent-space', 'diffusion-steps', 'multimodal-pipeline', 'sequence-model'] as const satisfies readonly LessonActivity[];
/** The explorer capabilities python-code may be paired with, one at a time (LLM-0, ENG-ML1a; OPS12: the devops-explorer; AG-1: the agent-explorer); otherwise it stands alone. */
const PYTHON_COMPANIONS: readonly LessonCapability[] = ['llm-explorer', 'ml-explorer', 'devops-explorer', 'agent-explorer'];
/** CICD-0: the activities of the devops-explorer capability, and the capabilities it may be combined with. */
export const DEVOPS_ACTIVITIES = ['deployment-simulator', 'monitoring-dashboard', 'pipeline-diagram'] as const satisfies readonly LessonActivity[];
const DEVOPS_COMPANIONS: readonly LessonCapability[] = ['devops-explorer', 'terminal', 'visualization', 'python-code'];
/** OPS20: what the capstone of the ai-engineering island declares, the one lesson with Python beside a terminal. */
const OPS_CAPSTONE: readonly LessonCapability[] = ['python-code', 'terminal', 'devops-explorer', 'visualization'];
/** SA-0a: the activities of the case-analysis capability, and the capabilities it may be combined with (model-diagram joined with MD1; kpi-dashboard with CA8, MIS-3a). */
export const CASE_ACTIVITIES = ['case-analysis', 'requirements-board', 'kpi-dashboard'] as const satisfies readonly LessonActivity[];
/**
 * UI-0c (owner decision, UI0_DESIGN_LAB_CAPABILITY.md §6.2a item 1): case-analysis may also be combined with web-code, the
 * support UI's † exercises use and IXD's will (a page the learner sets or repairs, and a judgement classified beside it).
 * MD1 (SA-0b): and with model-diagram. MD3: and with program-code (SA0 §14.1a item 1). Every other pairing stays as it
 * was: sql (the product owner kept case-analysis and sql apart, MIS0 §9.1a item 2), python-code, terminal,
 * llm-explorer, devops-explorer and the rest are still rejected.
 */
const CASE_COMPANIONS: readonly LessonCapability[] = ['case-analysis', 'model-diagram', 'visualization', 'web-code', 'program-code'];
/** UI-0c: the activities of the web-code capability, which a lesson pairing it with case-analysis may name too. */
export const WEB_CODE_ACTIVITIES = ['dom-explorer', 'visual-hierarchy'] as const satisfies readonly LessonActivity[];
/** MD1: the activities of the model-diagram capability (MD2 adds process-model), and the capabilities it may be combined with (program-code since MD3). */
export const MODEL_ACTIVITIES = ['uml-designer', 'process-model'] as const satisfies readonly LessonActivity[];
const MODEL_COMPANIONS: readonly LessonCapability[] = ['model-diagram', 'case-analysis', 'visualization', 'program-code'];
/** MD3 (owner decision, SA0 §14.1a item 1): program-code stands alone, except beside modeling and case-analysis exercises. */
const PROGRAM_COMPANIONS: readonly LessonCapability[] = ['program-code', 'model-diagram', 'case-analysis'];
/** The shared visualizations a database lesson may show (with the visualization capability). */
export const DATABASE_VISUALIZATIONS = ['ds-comparison', 'challenge-stages'] as const;

/**
 * Beginner: one new idea on top of its prerequisites, short programs. Intermediate: combines several ideas, multi-step
 * programs, first complexity reasoning. Advanced: designs an algorithm or argues why it is correct and fast enough.
 */
export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type Difficulty = typeof DIFFICULTIES[number];

/**
 * How a lesson relates to APCS (大學程式設計先修檢測). Only the kind of question it prepares for, never an official
 * question number, level or score promise. 'none' stands alone.
 */
export const APCS_RELEVANCE = ['concept', 'implementation', 'foundation', 'none'] as const;
export type ApcsRelevance = typeof APCS_RELEVANCE[number];

/** complete: full content, quiz and exercise. planned: outline only (metadata), shown as planned, never as a lesson. */
export const LESSON_STATUSES = ['complete', 'planned'] as const;
export type LessonStatus = typeof LESSON_STATUSES[number];

export const VISUALIZATION_TYPES = [
  'variable-state', 'conditional-branch', 'loop-execution', 'array-index', 'stack-queue', 'tree-traversal', 'sorting-steps',
  'graph-traversal', 'linked-list', 'hash-table', 'heap', 'disjoint-set', 'recursion-tree', 'dp-table',
  'function-call', 'recursion-trace', 'complexity', 'challenge-stages', 'ds-comparison', 'greedy-choice', 'none',
] as const;
/** The visualization kinds drawn by the shared step-by-step trace (code, variables, loops, arrays, call stack). */
export const TRACE_KINDS = [
  'variable-state', 'loop-execution', 'array-index', 'function-call', 'recursion-trace',
  'stack-queue', 'linked-list', 'hash-table', 'tree-traversal', 'heap', 'graph-traversal', 'disjoint-set',
  'sorting-steps', 'recursion-tree', 'dp-table', 'greedy-choice',
] as const;
export type TraceKind = typeof TRACE_KINDS[number];
export type VisualizationType = typeof VISUALIZATION_TYPES[number];

export interface LessonMeta {
  lessonId: LessonId;
  islandId: IslandId;
  slug: string;
  title: string;
  summary: string;
  learningObjectives: string[];
  difficulty: Difficulty;
  estimatedMinutes: number;
  /** Lesson IDs; each must come earlier in the recommended order (so nothing is locked behind itself). */
  prerequisites: LessonId[];
  concepts: string[];
  apcsRelevance: ApcsRelevance[];
  supportedLanguages: LessonLanguage[];
  visualizationType: VisualizationType;
  lessonStatus: LessonStatus;
  /** Semver of the lesson's content: 0.x for an outline, 1.0.0 and up once complete. */
  version: string;
  /** Existing interactive labs (src/content/courses.ts) that already cover part of this lesson. */
  labs?: AlgorithmId[];
  /** Phase F.1a: SQL lessons only. */
  queryLanguage?: QueryLanguage;
  /** Optional reading that helps (the blueprint's `recommended`); never required, never locked. */
  /** F.1c: may name a lesson of an island the curriculum does not have yet (DB15 → PL14); the catalog checks those. */
  recommended?: AnyLessonId[];
  /** An activity other than the visualization, e.g. the SQL playground. */
  activity?: LessonActivity;
  /** Phase F.1b: what the lesson is taught and practised with (LESSON_CAPABILITIES). */
  capabilities: LessonCapability[];
  /** PY1: the packages a python-code lesson's programs import, run in CI only; absent: the standard library alone. */
  pythonEnvironment?: PythonEnvironmentId;
}

// ---- lesson content --------------------------------------------------------------------------------------------
/** Text may hold `inline code` between backticks. */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; tone: 'tip' | 'warning' | 'note'; title: string; text: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'example'; id: string };

export interface Section { id: string; title: string; blocks: Block[] }

export interface CodeExample {
  id: string;
  title: string;
  description: string;
  code: LessonCode;
  /** Standard input the example is run with, if it reads any. */
  stdin?: string;
  /** Expected standard output (trimmed), the same in every language unless `outputByLanguage` says otherwise. */
  output: string;
  outputByLanguage?: Partial<Record<LessonLanguage, string>>;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  code?: { language: Language | QueryLanguage | WebLanguage; text: string };
  options: string[];
  /** Index into options. */
  answer: number;
  explanation: string;
}

export interface TestCase { kind: 'normal' | 'edge' | 'error'; input: string; output: string; note: string }

export interface Exercise {
  id: string;
  title: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  samples: TestCase[];
  /** Run against the reference solutions by tests/curriculum-code.test.ts. */
  tests: TestCase[];
  /** Why there is no error case, when the input is guaranteed valid. */
  errorPolicy?: string;
  hints: string[];
  /** Code the learner starts from, e.g. input already read before the I/O lesson. */
  starter?: LessonCode;
  solution: LessonCode;
  /** There is no online judge in E.1: exercises show tests, they never grade code. */
  judge: 'none';
}

/** One step of a variable-state trace: the line just run, the variables after it and anything printed so far. */
/**
 * One step of a trace: the line just run and the state after it. Every panel is optional, so one shape serves the
 * variable, loop, array, function-call and recursion visualizations (E.2).
 */
export interface TraceStep {
  line: number;
  note: string;
  vars?: Record<string, string>;
  /** Everything printed so far. */
  output?: string;
  /** What the variables should hold here (debugging: a mismatch is shown in words). */
  expected?: Record<string, string>;
  /** Loops that are running, outermost first: which round, and the condition just checked. */
  loops?: { label: string; iteration: number; condition: string; holds: boolean | null }[];
  /** Arrays or strings as cells (2D as rows), with the cells this step reads, writes or tries out of bounds. */
  arrays?: { name: string; cells: string[] | string[][]; marks?: { at: number | [number, number]; kind: Mark }[];
    /** A dynamic array's capacity: cells from cells.length up to it are allocated but unused. */
    capacity?: number;
    /** E.4: named indices (lo, mid, hi, i, j, left, right…); −1 and cells.length mean just outside the array. */
    pointers?: Record<string, number | null>;
    /** E.4: the cells still in play (a search range, a window, a partition), from..to inclusive; to = from − 1 is empty. */
    range?: { from: number; to: number; label: string };
    /** E.4: headers for a 2D table (a DP table's states), instead of the bare indices. */
    rowLabels?: string[]; colLabels?: string[] }[];
  /** The call stack, oldest first; the last frame is running. */
  frames?: { name: string; vars: Record<string, string>; returns?: string }[];
  /** E.3: stacks, queues and deques, items from bottom/front to top/back. */
  containers?: { name: string; kind: 'stack' | 'queue' | 'deque'; items: string[]; marks?: { at: number; kind: Mark }[]; underflow?: boolean }[];
  /** A singly linked list from head; named pointers point at a node position, or null. */
  list?: { name: string; nodes: string[]; marks?: { at: number; kind: Mark }[]; pointers?: Record<string, number | null> };
  /** A hash table with separate chaining: one chain per bucket. */
  buckets?: { name: string; buckets: string[][]; marks?: { bucket: number; index?: number; kind: Mark }[] };
  /** A tree or forest: binary nodes use left/right, general nodes use children. */
  tree?: { name: string; nodes: TreeNode[]; roots: string[]; marks?: { id: string; kind: Mark }[] };
  graph?: { name: string; nodes: string[]; edges: { from: string; to: string; weight?: number }[]; directed: boolean;
    marks?: { node?: string; edge?: number; kind: Mark }[]; show: ('list' | 'matrix')[] };
  /** E.4: a labelled table (distances and parents, greedy candidates, queries), with marked rows or cells. */
  table?: { name: string; head: string[]; rows: string[][]; marks?: { row: number; col?: number; kind: Mark }[] };
  /** Union-find: parent and size per element (the forest is drawn from parent). */
  dsu?: { parent: number[]; size: number[]; marks?: { at: number; kind: Mark }[] };
}
/** How a step marks a cell, node or edge; every mark is also written out in words. */
export type Mark = 'read' | 'write' | 'bad' | 'removed' | 'visited' | 'found' | 'current' | 'pending';
export interface TreeNode { id: string; label: string; left?: string | null; right?: string | null; children?: string[] }
export interface Branch { label: string; when: { any?: Comparison[]; all?: Comparison[] }; result: string }

export type ComplexityModel = '1' | 'log n' | 'n' | 'n log n' | 'n^2';
export interface ChallengeStage { title: string; concepts: LessonId[]; goal: string; detail: string }

export type VisualizationConfig =
  // 2026-11-20 (course production, batch 3): a trace may be of a JavaScript program (PL15's event loop); the highlighter has it.
  | { kind: TraceKind; title: string; language: LessonLanguage; code: string; steps: TraceStep[]; playground?: Playground; tryIt?: TryIt }
  | { kind: 'conditional-branch'; title: string; variable: string; min: number; max: number; initial: number; branches: Branch[]; otherwise: string }
  /** Counted operations of model programs for an input size (an illustrative model, not measured time). */
  | { kind: 'complexity'; title: string; min: number; max: number; initial: number; models: { model: ComplexityModel; example: string }[] }
  /** A multi-part problem walked through stage by stage, each naming the lessons it uses. */
  | { kind: 'challenge-stages'; title: string; stages: ChallengeStage[] }
  /** Structures against operations: the learner picks the operations a problem needs and sees which structures fit. */
  | { kind: 'ds-comparison'; title: string; operations: { id: string; label: string }[]; structures: DsProfile[]; wording?: DsWording };
/**
 * E.3: a structure the learner can operate on with their own values (integers 0–99, at most PLAYGROUND_LIMIT
 * elements), run by the same simulators as the lesson's steps (src/content/curriculum/simulate.ts).
 */
export type Playground = { structure: 'stack' | 'queue' | 'deque' | 'dynamic-array' | 'list' | 'hash-set' | 'bst' | 'heap' | 'dsu'; buckets?: number; size?: number };
/**
 * E.4: run the lesson's algorithm on the learner's own input (validated: at most TRY_IT_LIMIT integers in −99..99,
 * sorted where the algorithm requires it, non-negative for windows), stepping through the real steps of
 * src/content/curriculum/simulate-algorithms.ts.
 */
export type TryIt =
  | { algorithm: 'linear-search' | 'binary-search' | 'lower-bound' | 'bubble-sort' | 'selection-sort' | 'insertion-sort' | 'merge-sort' | 'quick-sort' | 'two-sum' | 'min-window' | 'prefix-sum';
      initial: number[]; target?: number }
  | { algorithm: 'bfs' | 'dfs' | 'dijkstra'; nodes: string[]; edges: { from: string; to: string; weight?: number }[]; directed: boolean; start: string }
  | { algorithm: 'knapsack'; items: { name: string; weight: number; value: number }[]; capacity: number };
/** One structure's cost per operation (Big-O text) and whether it is a good fit for it. */
export interface DsProfile { name: string; note: string; costs: Record<string, { cost: string; good: boolean }> }
/**
 * Phase F.1d: the comparison's words when its costs are not time complexities (DB18 compares data models in prose).
 * Without it the table speaks of structures and their complexity in the usual case, and a cost is shown as code.
 */
export interface DsWording { caption: string; subject: string; good: string; poor: string }

/** Phase F.1a: a SQL example, run on a dataset; its result is checked by tests/curriculum-sql.test.ts. */
export interface SqlExample { id: string; title: string; description: string; dataset: DatasetId; sql: string; result: SqlTable }

/**
 * A SQL exercise. The learner's query and `solution` run on fresh copies of `dataset` (shown) and of each `hidden`
 * dataset, and the results are compared (src/lib/sql/engine.ts checkSql), so any query with the right result passes.
 * Phase F.1b: an exercise that defines tables or changes data has `probes`: statements run afterwards whose outcomes
 * (result, accepted or rejected) are compared instead.
 */
export interface SqlExercise {
  id: string;
  title: string;
  statement: string;
  dataset: DatasetId;
  /** Datasets the answer is also checked on; their expected rows are never shown. */
  hidden: DatasetId[];
  /** The task asks for an order (ORDER BY), so row order counts. */
  ordered: boolean;
  /** The task names the columns, so names count too (case-insensitive). */
  columnNames?: boolean;
  starter?: string;
  hints: string[];
  solution: string;
  /** Other correct ways to write it; each must pass every check (tested). */
  alternatives: string[];
  /** Typical mistakes; each must fail some check (tested), and `why` explains it. */
  mistakes: { sql: string; why: string }[];
  /** F.1b: run after the learner's SQL; visible ones are listed with the exercise, hidden ones only on hidden checks. */
  probes?: SqlProbe[];
  /** F.1c: the learner's last statement must also have a query plan meeting this (query exercises). */
  plan?: PlanRequirement;
  /** F.1d: run once per parameter set (a parameterized query called with different, also hostile, inputs). */
  paramSets?: { label: string; values: SqlValue[]; hidden?: boolean }[];
  /** F.1d: crash consistency (probe exercises): every state a crash can leave must be one the reference can leave. */
  atomic?: { probe: string };
}

/** How an exercise is checked: its dataset, then each hidden dataset (src/lib/sql/engine.ts checkSql). */
export const sqlCheckSpec = (e: SqlExercise): SqlCheckSpec => ({ solution: e.solution, ordered: e.ordered, columnNames: e.columnNames,
  checks: [{ dataset: e.dataset }, ...e.hidden.map(dataset => ({ dataset, hidden: true }))], ...(e.probes ? { probes: e.probes } : {}), ...(e.plan ? { plan: e.plan } : {}),
  ...(e.paramSets ? { paramSets: e.paramSets } : {}), ...(e.atomic ? { atomic: e.atomic } : {}) });

/** A SQL lesson's runnable part: the playground's dataset and preset queries, examples and exercises. */
export interface SqlLessonContent {
  dataset: DatasetId; presets: { label: string; sql: string }[]; examples: SqlExample[]; exercises: SqlExercise[];
  /** F.1d: the playground takes parameter values for `?` placeholders (DB16, DB17). */
  params?: boolean;
}

/** Phase F.1b: an ER diagram shown in a section (crow's foot notation), with optional grid cells [column, row] per entity. */
export interface ErDiagramExample { id: string; title: string; description: string; model: ErModel; at?: Record<string, [number, number]> }
/**
 * An ER modeling exercise (the erd-builder activity): the learner gives each term of the scenario a role, the diagram
 * is drawn from those roles, and the roles are compared with `answer` by meaning (src/lib/er/model.ts checkRoles).
 */
export interface ErExercise {
  id: string;
  title: string;
  /** The scenario: the requirements the terms come from. */
  statement: string;
  terms: ErTerm[];
  answer: Record<string, ErRole>;
  /** Other roles a term may reasonably have (each passes). */
  accept?: Record<string, ErRole[]>;
  /** Per term, shown when it is wrong: guidance without the answer. */
  termHints: Record<string, string>;
  hints: string[];
  /** Shown with the reference diagram: why it is modeled this way. */
  explanation: string;
  at?: Record<string, [number, number]>;
  /** Typical wrong role choices (each must fail, tested), and why. */
  mistakes: { roles: Record<string, ErRole>; why: string }[];
}
export interface ErLessonContent { diagrams: ErDiagramExample[]; exercises: ErExercise[] }

/** Phase F.1b: a relation with its functional dependencies; `labels` say what each attribute means. */
export interface NfRelation { name: string; attributes: string[]; fds: FD[]; labels?: Record<string, string>; sample?: (string | number | null)[][] }
export interface NfPart { name: string; attributes: string[] }
/** Normalization worked step by step; keys, normal forms and losslessness on the page are computed, not written. */
export interface NfStepsExample { id: string; title: string; description: string; relation: NfRelation; steps: { title: string; note: string; parts: NfPart[] }[] }
/**
 * A normalization exercise (the normalization-steps activity), checked by meaning (src/lib/normalization/check.ts):
 * find the candidate keys, or decompose to a target normal form.
 */
export type NfExercise = {
  id: string; title: string; statement: string; relation: NfRelation; hints: string[]; explanation: string;
} & (
  | { task: 'keys'; all: boolean; solution: string[][]; mistakes: { keys: string[][]; why: string }[] }
  | { task: 'decompose'; target: NormalForm; preserve: boolean; solution: NfPart[]; alternatives: NfPart[][]; mistakes: { parts: NfPart[]; why: string }[] }
);
export interface NormalizationLessonContent { explorer: NfRelation & { title: string }; examples: NfStepsExample[]; exercises: NfExercise[] }

/** Phase F.1c: a B+ tree built from `keys` inserted in order (src/lib/bplus), searched or range-scanned; the learner can try others. */
export interface BPlusExample { id: string; title: string; description: string; order: number; keys: number[]; search?: number; range?: [number, number] }
/** The query-plan capability's own part (plans themselves come from the SQL playground and plan requirements). */
export interface QueryPlanLessonContent { trees: BPlusExample[] }

/** Phase F.1c: one session's transactions with a write-ahead log; the learner steps through and crashes it anywhere. */
export interface TimelineExample { id: string; title: string; description: string; script: TimelineScript }
/** Two interleaved transactions under a concurrency model and isolation level; the learner can switch both. */
export interface ScheduleExample { id: string; title: string; description: string; schedule: Schedule; model: Model; level: Level }
/** A transaction exercise; its answer is computed by the engines (src/lib/txn/check.ts), never written here. */
export type TxExercise = TxTask & { id: string; title: string; statement: string; hints: string[]; explanation: string; mistakes: { answer: TxAnswer; why: string }[] };
export interface TransactionLessonContent { timelines: TimelineExample[]; schedules: ScheduleExample[]; exercises: TxExercise[] }

/** Phase F.1d: driver languages. Python and JavaScript (node:sqlite) examples run in the tests; Java (JDBC) is compiled only. */
export const DRIVER_LANGUAGES = ['Python', 'JavaScript', 'Java'] as const;
export type DriverLanguage = typeof DRIVER_LANGUAGES[number];
/** Application code using a SQLite driver; `output` is what the Python and JavaScript versions print (tested). */
export interface DriverExample { id: string; title: string; description: string; code: Partial<Record<DriverLanguage, string>>; output: string }
/** The round trips of one task under several strategies, run on `dataset` (src/lib/sql/sequence.ts). */
export interface SequenceExample { id: string; title: string; description: string; dataset: DatasetId; strategies: SequenceStrategy[] }
export interface ReplicationExample { id: string; title: string; description: string; scenario: ReplicationScenario }
/** `steps` (CLD14): also shows how long the service is away, with every step besides the restore. */
export interface BackupExample { id: string; title: string; description: string; plan: BackupPlan; failureAt: number; steps?: RecoverySteps }
/** CLD14: recovery plans side by side; the learner changes the targets (one of `rpos` and `rtos`, minutes) and the failures. */
export interface RecoveryPlansExample { id: string; title: string; description: string; options: RecoveryOption[]; target: RecoveryTarget; rpos: number[]; rtos: number[] }
/** A backup or replication exercise; its answer is computed by src/lib/ops/check.ts, never written here. */
export type OpsExercise = OpsTask & { id: string; title: string; statement: string; hints: string[]; explanation: string; mistakes: { answer: OpsAnswer; why: string }[] };
/** CN-0: an exercise answered from the lesson's scenes (or computed, subnet); a typical mistake must fail the check. */
export type NetworkExercise = NetworkTask & { id: string; title: string; statement: string; hints: string[]; explanation: string; mistakes: { answer: Record<string, string>; why: string }[] };
export interface NetworkLessonContent { scenes: NetworkScene[]; exercises: NetworkExercise[] }
export interface OpsLessonContent { replication: ReplicationExample[]; backups: BackupExample[]; plans?: RecoveryPlansExample[]; exercises: OpsExercise[] }
export type { Anomaly };

export interface LessonContent {
  lessonId: LessonId;
  /** Why the topic is worth learning: what it lets the learner do. */
  motivation: string;
  sections: Section[];
  examples: CodeExample[];
  quiz: QuizQuestion[];
  exercises: Exercise[];
  visualization?: VisualizationConfig;
  /** SQL lessons only; then `examples` and `exercises` (programs) are empty. */
  sql?: SqlLessonContent;
  /** F.1b database lessons: ER diagrams and modeling exercises; normalization steps and exercises. */
  er?: ErLessonContent;
  normalization?: NormalizationLessonContent;
  /** F.1c: B+ tree examples (query-plan) and transaction timelines and exercises (transaction-timeline). */
  queryPlan?: QueryPlanLessonContent;
  transactions?: TransactionLessonContent;
  /** F.1d: driver code, round-trip sequences, backup and replication simulations. */
  driverCode?: { examples: DriverExample[] };
  sequences?: SequenceExample[];
  ops?: OpsLessonContent;
  /** CN-0: network scenes (shown in sections by id) and their exercises. */
  network?: NetworkLessonContent;
  /** LNX-0: machines, transcripts replayed on them (shown in sections by id) and exercises checked in the simulated shell. */
  terminal?: TerminalLessonContent;
  /** LLM-0: token, sampling and embedding explorers (shown in sections by id) and exercises checked by value. */
  llm?: LlmLessonContent;
  /** AG-1: runs, votes and chains of reasoning, and their exercises (agent-explorer). */
  agents?: AgentLessonContent;
  /** ENG-ML1a: datasets, data explorers over them (shown in sections by id) and exercises answered from the data. */
  ml?: MlLessonContent;
  /** WEB-0: web pages shown in sections by id (each with checks that hold in a browser) and exercises checked on the page the browser built. */
  webCode?: WebLessonContent;
  /** CICD-0: deployment histories and rollouts (shown in sections by id) and exercises whose answers are computed from them. */
  devops?: DevopsLessonContent;
  /** SA-0a: case-analysis scenarios (shown in sections by id) and exercises checked by rule or by values computed from them. */
  cases?: CaseLessonContent;
  /** MD1: example diagrams (shown in sections by id) and build exercises checked by the notation's rules and the exercise's assertions. */
  models?: ModelLessonContent;
}

export interface IslandMeta { id: IslandId; name: string; englishName: string; summary: string }

// ---- validation ------------------------------------------------------------------------------------------------
export interface Curriculum {
  islands: IslandMeta[];
  lessons: LessonMeta[];
  contents: Partial<Record<LessonId, LessonContent>>;
  visualizations: Record<VisualizationType, { status: 'implemented' | 'planned' | 'not-available' }>;
  labs: readonly string[];
  /**
   * 2026-11-20 (course production): every lesson the blueprint outlines, written or not, for the recommended-lesson
   * check of islands written in batches. Passed in (lessons.ts reads the blueprint) so that this module, which client
   * code imports, never bundles the planning data.
   */
  outlined?: readonly string[];
}

export const MIN_OBJECTIVES = 3;
export const MIN_QUIZ = 4;
export const MIN_EXAMPLES = 3;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER = /^\d+\.\d+\.\d+$/;

/**
 * Every rule the curriculum must keep, as a list of problems (empty when valid): schema, unique IDs and slugs, each
 * island's lessons numbered 01..n in ID order, prerequisites that exist and come earlier (so there is no cycle and every
 * lesson can be reached), the three base languages in every program lesson (SQL lessons: none, SQL content instead),
 * references to visualizations, labs and examples, and content that is complete exactly when the lesson says so.
 */
export function validateCurriculum({ islands, lessons, contents, visualizations, labs, outlined = [] }: Curriculum): string[] {
  const OUTLINED = new Set<string>(outlined);
  const problems: string[] = [];
  const fail = (where: string, what: string) => problems.push(`${where}: ${what}`);
  const order = new Map(lessons.map((lesson, index) => [lesson.lessonId, index]));
  const seen = { ids: new Set<string>(), slugs: new Set<string>() };

  if (islands.map(i => i.id).join() !== ISLAND_IDS.join()) fail('islands', `expected ${ISLAND_IDS.join(', ')}`);
  // Phase F.1a: an island's lessons are its first n in ID order (01..n): F, D, A have all 20; the database island has
  // the lessons written so far, the rest are planned in src/content/world and have no page (validateWorld checks the
  // island's lesson count).
  for (const island of ISLAND_IDS) {
    const ids = lessons.filter(l => l.islandId === island).map(l => l.lessonId);
    const expected = Array.from({ length: Math.max(1, ids.length) }, (_, i) => `${ISLAND_PREFIX[island]}${String(i + 1).padStart(2, '0')}`);
    if (ids.join() !== expected.join()) fail(island, `lessons must be ${expected[0]}..${expected.at(-1)} in order`);
  }

  for (const lesson of lessons) {
    const at = lesson.lessonId;
    if (seen.ids.has(at)) fail(at, 'duplicate lessonId');
    seen.ids.add(at);
    if (seen.slugs.has(lesson.slug)) fail(at, `duplicate slug ${lesson.slug}`);
    seen.slugs.add(lesson.slug);
    if (!SLUG.test(lesson.slug)) fail(at, `slug ${lesson.slug} is not kebab-case`);
    if (parseLessonId(at)?.prefix !== ISLAND_PREFIX[lesson.islandId]) fail(at, `does not belong to ${lesson.islandId}`);
    // CN-0: an island prepared for authoring publishes nothing until it joins ISLAND_IDS with its first written lesson.
    if (!(ISLAND_IDS as readonly string[]).includes(lesson.islandId)) fail(at, `${lesson.islandId} is prepared for authoring, not a curriculum island yet: move it to ISLAND_IDS with its first written lesson`);
    for (const [field, value] of [['title', lesson.title], ['summary', lesson.summary]] as const) if (!value.trim()) fail(at, `empty ${field}`);
    if (lesson.learningObjectives.length < MIN_OBJECTIVES) fail(at, `needs at least ${MIN_OBJECTIVES} learning objectives`);
    if (!lesson.concepts.length) fail(at, 'needs concepts');
    if (!DIFFICULTIES.includes(lesson.difficulty)) fail(at, `unknown difficulty ${lesson.difficulty}`);
    if (!Number.isInteger(lesson.estimatedMinutes) || lesson.estimatedMinutes < 10 || lesson.estimatedMinutes > 120) fail(at, 'estimatedMinutes must be 10..120');
    if (!lesson.apcsRelevance.length || lesson.apcsRelevance.some(r => !APCS_RELEVANCE.includes(r))) fail(at, 'invalid apcsRelevance');
    if (lesson.apcsRelevance.includes('none') && lesson.apcsRelevance.length > 1) fail(at, "apcsRelevance 'none' must stand alone");
    // Phase F.1b: the declared capabilities decide the languages, the query language and the activity.
    const capabilities = lesson.capabilities ?? [];
    if (!capabilities.length || capabilities.some(c => !LESSON_CAPABILITIES.includes(c)) || new Set(capabilities).size !== capabilities.length)
      fail(at, `capabilities must be distinct values of ${LESSON_CAPABILITIES.join(', ')}`);
    const program = capabilities.includes('program-code'), python = capabilities.includes('python-code'), llm = capabilities.includes('llm-explorer');
    if (program && capabilities.some(c => !PROGRAM_COMPANIONS.includes(c))) fail(at, 'program-code stands alone (model-diagram and case-analysis are its only companions)');
    // LLM-0, ENG-ML1a: python-code keeps standing alone, except beside one kind of explorer (PYTHON_COMPANIONS).
    // ML-7c: the machine-learning capstone has the stages of challenge-stages beside them.
    const mlCapstone = capabilities.includes('ml-explorer') && capabilities.includes('visualization') && lesson.activity === 'challenge-stages';
    const opsCapstone = lesson.islandId === 'ai-engineering' && lesson.activity === 'challenge-stages' && capabilities.length === OPS_CAPSTONE.length && OPS_CAPSTONE.every(c => capabilities.includes(c));
    // LLM-4d: so does the language-model capstone, LLM25 (the coordinator's condition: for challenge-stages alone; every other lesson stays at two).
    const llmCapstone = llm && capabilities.includes('visualization') && lesson.activity === 'challenge-stages';
    if (python && !opsCapstone && !((mlCapstone || llmCapstone) && capabilities.length === 3) && (capabilities.length > 2 || capabilities.some(c => c !== 'python-code' && !PYTHON_COMPANIONS.includes(c)))) fail(at, `python-code stands alone (${PYTHON_COMPANIONS.join(' or ')} is its only companion)`);
    if (llm && !llmCapstone && !(LLM_ACTIVITIES as readonly string[]).includes(lesson.activity ?? '')) fail(at, `an llm-explorer lesson names one of ${LLM_ACTIVITIES.join(', ')} as its activity`);
    // AG-1: agent-explorer pairs with python-code, llm-explorer and visualization only, and its activity is its own (or the capstone's stages).
    if (capabilities.includes('agent-explorer')) {
      if (capabilities.some(c => !AGENT_COMPANIONS.includes(c))) fail(at, `agent-explorer is combined with ${AGENT_COMPANIONS.slice(1).join(', ')} only`);
      if (![...AGENT_ACTIVITIES, ...capabilities.includes('visualization') ? ['challenge-stages'] : []].includes(lesson.activity ?? '')) fail(at, `an agent-explorer lesson names one of ${AGENT_ACTIVITIES.join(', ')} as its activity`);
      // AG-25: the stages (visualization) beside the agent explorers are the capstone's alone; an ordinary lesson has none.
      if (capabilities.includes('visualization') && lesson.activity !== 'challenge-stages') fail(at, 'the visualization capability beside agent-explorer is the capstone\'s: its activity is challenge-stages');
    }
    // ENG-ML1a: ml-explorer stands alone or beside python-code, and its activity is its own (or, in the capstone, the stages').
    if (capabilities.includes('ml-explorer')) {
      if (capabilities.some(c => c !== 'ml-explorer' && c !== 'python-code' && !(mlCapstone && c === 'visualization'))) fail(at, 'ml-explorer is combined with python-code only');
      if (!mlCapstone && !(ML_ACTIVITIES as readonly string[]).includes(lesson.activity ?? '')) fail(at, `an ml-explorer lesson names one of ${ML_ACTIVITIES.join(', ')} as its activity`);
    }
    // CICD-0: devops-explorer pairs with terminal, visualization and (OPS12) python-code only; without the terminal its activity is its own.
    if (capabilities.includes('devops-explorer')) {
      if (capabilities.some(c => !DEVOPS_COMPANIONS.includes(c))) fail(at, `devops-explorer is combined with ${DEVOPS_COMPANIONS.slice(1).join(' and ')} only`);
      // GEN20: a capstone on D7 (visualization beside it) names challenge-stages; without that capability the rule is as it was.
      if (!capabilities.includes('terminal') && !(DEVOPS_ACTIVITIES as readonly string[]).includes(lesson.activity ?? '') && !(capabilities.includes('visualization') && lesson.activity === 'challenge-stages')) fail(at, `a devops-explorer lesson without the terminal names ${DEVOPS_ACTIVITIES.join(' or ')} as its activity`);
    }
    // SA-0a: case-analysis pairs with model-diagram (MD1), visualization and web-code (UI-0c, owner decision) only; its
    // activity is its own, model-diagram's when the lesson has that capability too (SA06's uml-designer), web-code's when it
    // has web-code (UI02's visual-hierarchy), or challenge-stages (a capstone). MD1: the same for model-diagram, the other way round.
    // MD3: with program-code too, whose lessons need no activity; one they name is still one of these.
    const cases = capabilities.includes('case-analysis'), models = capabilities.includes('model-diagram'), web = capabilities.includes('web-code');
    const studio: readonly string[] = [...cases ? CASE_ACTIVITIES : [], ...models ? MODEL_ACTIVITIES : [], ...cases && web ? WEB_CODE_ACTIVITIES : [], 'challenge-stages'];
    const named = !program || lesson.activity !== undefined;
    if (cases) {
      if (capabilities.some(c => !CASE_COMPANIONS.includes(c))) fail(at, `case-analysis is combined with ${CASE_COMPANIONS.slice(1).join(' and ')} only`);
      if (named && !studio.includes(lesson.activity ?? '')) fail(at, `a case-analysis lesson ${web ? 'with web-code ' : ''}names ${studio.slice(0, -1).join(', ')} or challenge-stages as its activity`);
    }
    if (models) {
      if (capabilities.some(c => !MODEL_COMPANIONS.includes(c))) fail(at, `model-diagram is combined with ${MODEL_COMPANIONS.slice(1).join(' and ')} only`);
      if (named && !cases && !studio.includes(lesson.activity ?? '')) fail(at, `a model-diagram lesson names ${studio.slice(0, -1).join(', ')} or challenge-stages as its activity`);
    }
    if (program && LANGUAGES.some(l => !lesson.supportedLanguages.includes(l))) fail(at, `supportedLanguages must include ${LANGUAGES.join(', ')}`);
    if (python && lesson.supportedLanguages.join() !== PYTHON_LANGUAGES.join()) fail(at, 'a python-code lesson offers Python only');
    if (lesson.pythonEnvironment && !python) fail(at, 'only a python-code lesson names a Python environment');
    if (lesson.pythonEnvironment && !PYTHON_ENVIRONMENT_IDS.includes(lesson.pythonEnvironment)) fail(at, `unknown Python environment ${lesson.pythonEnvironment}`);
    else if (lesson.pythonEnvironment && !(PYTHON_ENVIRONMENTS[lesson.pythonEnvironment].lessons ?? [lesson.lessonId]).includes(lesson.lessonId)) fail(at, `is not one of the lessons of the ${lesson.pythonEnvironment} environment`);
    if (!program && !python && lesson.supportedLanguages.length) fail(at, 'only a program-code or python-code lesson has program languages');
    if (capabilities.includes('sql') !== (lesson.queryLanguage === 'SQL')) fail(at, 'a lesson is taught in SQL exactly when it has the sql capability');
    if (lesson.queryLanguage && !QUERY_LANGUAGES.includes(lesson.queryLanguage)) fail(at, `unknown query language ${lesson.queryLanguage}`);
    if (lesson.activity && !LESSON_ACTIVITIES.includes(lesson.activity)) fail(at, `unknown activity ${lesson.activity}`);
    else if (lesson.activity && ![CAPABILITY_ACTIVITY[lesson.activity]].flat().some(c => capabilities.includes(c))) fail(at, `activity ${lesson.activity} needs the ${[CAPABILITY_ACTIVITY[lesson.activity]].flat().join(' or ')} capability`);
    if (!program && !python && !lesson.activity) fail(at, 'a lesson without program code names its activity');
    for (const id of lesson.recommended ?? []) {
      // A lesson of an island the curriculum has must exist here, or (2026-11-20, an island written in batches: DB15 → PL14)
      // be one of its outlined lessons still to write; one of a planned island (CN, LNX…) is the catalog's to check.
      const ours = (Object.values(ISLAND_PREFIX) as string[]).includes(parseLessonId(id)?.prefix ?? '');
      if (!parseLessonId(id) || (ours && !order.has(id as LessonId) && !OUTLINED.has(id))) fail(at, `unknown recommended lesson ${id}`);
      if (id === at || lesson.prerequisites.includes(id as LessonId)) fail(at, `${id} is recommended and also the lesson itself or a prerequisite`);
    }
    const extra = python ? [] : lesson.supportedLanguages.filter(l => !(LANGUAGES as readonly string[]).includes(l));
    if (extra.some(l => !(OPTIONAL_LANGUAGES as readonly string[]).includes(l)) || new Set(lesson.supportedLanguages).size !== lesson.supportedLanguages.length)
      fail(at, `supportedLanguages may add only ${OPTIONAL_LANGUAGES.join(', ')}, once`);
    if (!(lesson.visualizationType in visualizations)) fail(at, `unknown visualization ${lesson.visualizationType}`);
    if (!LESSON_STATUSES.includes(lesson.lessonStatus)) fail(at, `unknown status ${lesson.lessonStatus}`);
    if (!SEMVER.test(lesson.version)) fail(at, `version ${lesson.version} is not semver`);
    for (const lab of lesson.labs ?? []) if (!labs.includes(lab)) fail(at, `unknown lab ${lab}`);
    for (const prerequisite of lesson.prerequisites) {
      // F.1d: a prerequisite on an island the curriculum does not have yet (DB16 → PL02) is the catalog's to check.
      const ours = (Object.values(ISLAND_PREFIX) as string[]).includes(parseLessonId(prerequisite)?.prefix ?? '');
      if (!parseLessonId(prerequisite) || (ours && !order.has(prerequisite))) fail(at, `unknown prerequisite ${prerequisite}`);
      else if (ours && order.get(prerequisite)! >= order.get(at)!) fail(at, `prerequisite ${prerequisite} does not come earlier`);
    }
    if (new Set(lesson.prerequisites).size !== lesson.prerequisites.length) fail(at, 'repeated prerequisite');

    const content = contents[at];
    if (lesson.lessonStatus === 'planned') {
      if (content) fail(at, 'planned lesson has content (mark it complete or remove it)');
      if (!lesson.version.startsWith('0.')) fail(at, 'a planned lesson is version 0.x');
      continue;
    }
    if (!content) { fail(at, 'complete lesson has no content'); continue; }
    if (lesson.version.startsWith('0.')) fail(at, 'a complete lesson is version 1.0.0 or later');
    problems.push(...checkedContent(lesson, content, visualizations));
  }
  for (const id of Object.keys(contents)) if (!order.has(id as LessonId)) fail(id, 'content for an unknown lesson');
  return problems;
}

/**
 * The tests validate the whole curriculum many times over with one lesson changed, and the cost of that grows with every
 * lesson (2026-12-12: a test in tests/llm-capability.test.ts reached the 5 s limit on a slow runner). As for the terminal
 * replays below, the result is remembered per content object, and only for the same lesson object and visualizations:
 * a changed lesson or content is a new object (a spread, a factory, structuredClone) and is checked again.
 */
const checkedContents = new WeakMap<LessonContent, { lesson: LessonMeta; visualizations: Curriculum['visualizations']; problems: readonly string[] }>();
function checkedContent(lesson: LessonMeta, content: LessonContent, visualizations: Curriculum['visualizations']): readonly string[] {
  const known = checkedContents.get(content);
  if (known && known.lesson === lesson && known.visualizations === visualizations) return known.problems;
  const problems = validateContent(lesson, content, visualizations);
  checkedContents.set(content, { lesson, visualizations, problems });
  return problems;
}

/**
 * SRV-3: replaying a terminal lesson is the slowest part of validation (tens of milliseconds a lesson), and the tests
 * validate the whole curriculum many times over. The result is remembered per terminal content object, so content is
 * treated as immutable once validated: a check that changes it builds a new object (a factory or structuredClone),
 * which is replayed again.
 */
const terminalReplays = new WeakMap<TerminalLessonContent, readonly string[]>();
function replayedTerminalProblems(terminal: TerminalLessonContent): readonly string[] {
  let problems = terminalReplays.get(terminal);
  if (!problems) terminalReplays.set(terminal, problems = terminalContentProblems(terminal));
  return problems;
}
/** GEN-3: the same for a machine-learning lesson, whose exercises train models to check the answers. */
const mlChecks = new WeakMap<MlLessonContent, readonly string[]>();
function knownMlProblems(ml: MlLessonContent): readonly string[] {
  let problems = mlChecks.get(ml);
  if (!problems) mlChecks.set(ml, problems = mlContentProblems(ml));
  return problems;
}

/**
 * Phase F.1a/F.1b: the checks on a database lesson's content: sections and quiz as for every lesson, at least
 * MIN_EXAMPLES examples in all (SQL examples, ER diagrams, normalization steps; each shown in a section by id), at least
 * one exercise, SQL exercises with hints and hidden checks on known datasets, ER and normalization exercises whose
 * reference answers are well formed, and no program code. Whether the SQL runs and the answers pass their own checks is
 * tests/curriculum-sql.test.ts and tests/curriculum-db.test.ts. CN-0: the same checks serve every lesson without program
 * code, so a network lesson's scenes count as examples (each consistent, networkSceneProblems) and its exercises as
 * exercises (answer derivable from the scenes, typical mistakes rejected); tests/network-capability.test.ts. LNX-0: a
 * terminal lesson's transcripts count as examples and its terminal exercises as exercises; terminalContentProblems
 * replays both (tests/terminal-capability.test.ts). WEB-0: a web-code lesson's pages count as examples and its web
 * exercises as exercises; webContentProblems checks their shape, and tests/curriculum-webcode.test.ts runs every page in
 * Chromium (the examples' stated checks hold, solutions pass, starters and typical mistakes fail).
 */
export function validateDatabaseContent(lesson: LessonMeta, content: LessonContent): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`${lesson.lessonId}: ${what}`);
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) fail(`duplicate id ${id}`); ids.add(id); };
  const dataset = (id: string, where: string) => { if (!(DATASET_IDS as readonly string[]).includes(id)) fail(`${where} uses unknown dataset ${id}`); };
  const { sql, er, normalization, queryPlan, transactions } = content;
  if (content.examples.length || content.exercises.length) fail('a database lesson has no program examples or exercises');
  // F.1c: query plans are read in the SQL playground and checked on SQL exercises, so the capability comes with sql and
  // at least one exercise judged by its plan.
  if (hasCapability(lesson, 'query-plan')) {
    if (!hasCapability(lesson, 'sql')) fail('the query-plan capability needs the sql capability');
    if (!sql?.exercises.some(e => e.plan || e.probes?.some(p => p.plan))) fail('a query-plan lesson checks at least one exercise by its query plan');
  }
  if (content.visualization && !(DATABASE_VISUALIZATIONS as readonly string[]).includes(content.visualization.kind)) fail(`a database lesson shows only ${DATABASE_VISUALIZATIONS.join(' or ')}`);
  if (content.visualization && content.visualization.kind !== lesson.visualizationType) fail(`visualization ${content.visualization.kind} does not match ${lesson.visualizationType}`);
  if (content.visualization) for (const p of sharedVisualizationProblems(content.visualization)) fail(p);
  if (sql) {
    dataset(sql.dataset, 'the playground');
    if (!sql.presets.length) fail('the playground needs preset queries');
    for (const p of sql.presets) if (!p.label.trim() || !p.sql.trim()) fail('a preset needs a label and SQL');
  }
  const { driverCode, sequences, ops, network, terminal, llm, webCode, devops, cases, models, ml, agents } = content;
  // LLM-0: an explorer counts as an example (its data is checked by llmContentProblems, in validateContent). CICD-0: so
  // does a devops-explorer history, rollout or dashboard (devopsContentProblems). SA-0a: so does a case-analysis
  // scenario, and its exercises count as exercises (caseContentProblems). MD1: so does a model diagram, and its build
  // exercises count as exercises (modelContentProblems).
  const examples = [...sql?.examples ?? [], ...er?.diagrams ?? [], ...normalization?.examples ?? [],
    ...queryPlan?.trees ?? [], ...transactions?.timelines ?? [], ...transactions?.schedules ?? [],
    ...driverCode?.examples ?? [], ...sequences ?? [], ...ops?.replication ?? [], ...ops?.backups ?? [], ...ops?.plans ?? [], ...network?.scenes ?? [], ...terminal?.examples ?? [],
    ...llm ? llmExplorers(llm) : [], ...webCode?.examples ?? [], ...devops ? devopsExplorers(devops) : [], ...cases?.scenarios ?? [], ...models?.diagrams ?? [], ...ml?.explorers ?? [], ...agents ? agentExplorers(agents) : []];
  for (const scene of network?.scenes ?? []) for (const p of networkSceneProblems(scene)) fail(p);
  if (terminal) for (const p of replayedTerminalProblems(terminal)) fail(p);
  if (webCode) for (const p of webContentProblems(webCode)) fail(p);
  for (const e of driverCode?.examples ?? []) {
    const langs = Object.keys(e.code);
    if (!langs.length || langs.some(l => !(DRIVER_LANGUAGES as readonly string[]).includes(l))) fail(`driver example ${e.id} uses ${DRIVER_LANGUAGES.join(', ')} only`);
    if ((e.code.Python || e.code.JavaScript) && !e.output.trim()) fail(`driver example ${e.id} needs its expected output`);
  }
  for (const q of sequences ?? []) {
    dataset(q.dataset, `sequence ${q.id}`);
    if (q.strategies.length < 2) fail(`sequence ${q.id} compares at least two strategies`);
  }
  const shown = new Set(content.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'example' ? [b.id] : [])));
  for (const section of content.sections) {
    unique(section.id);
    if (!section.blocks.length) fail(`section ${section.id} is empty`);
    for (const block of section.blocks) {
      if (block.type === 'example' && !examples.some(e => e.id === block.id)) fail(`section ${section.id} shows unknown example ${block.id}`);
      if (block.type === 'table' && block.rows.some(row => row.length !== block.head.length)) fail(`section ${section.id} has a ragged table`);
    }
  }
  if (!content.motivation?.trim()) fail('needs a motivation');
  if (examples.length < MIN_EXAMPLES) fail(`needs at least ${MIN_EXAMPLES} examples`);
  for (const example of examples) {
    unique(example.id);
    if (!example.title.trim()) fail(`example ${example.id} needs a title`);
    if (!shown.has(example.id)) fail(`example ${example.id} is never shown`);
  }
  for (const example of sql?.examples ?? []) {
    dataset(example.dataset, `example ${example.id}`);
    if (!example.sql.trim()) fail(`example ${example.id} needs SQL`);
  }
  if (content.quiz.length < MIN_QUIZ) fail(`needs at least ${MIN_QUIZ} quiz questions`);
  for (const question of content.quiz) {
    unique(question.id);
    // WEB-0: a web-code lesson's snippets are HTML, CSS or JavaScript; every other lesson without program code shows SQL only.
    if (question.code && hasCapability(lesson, 'web-code') ? !(WEB_LANGUAGES as readonly string[]).includes(question.code.language) : question.code && question.code.language !== 'SQL')
      fail(hasCapability(lesson, 'web-code') ? `quiz ${question.id}: a web-code lesson shows ${WEB_LANGUAGES.join(', ')} snippets only` : `quiz ${question.id}: a database lesson shows SQL snippets only`);
    if (question.options.length < 2 || new Set(question.options).size !== question.options.length) fail(`quiz ${question.id} needs distinct options`);
    if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length) fail(`quiz ${question.id} answer out of range`);
    if (!question.explanation.trim()) fail(`quiz ${question.id} has no explanation`);
  }
  const exercises = [...sql?.exercises ?? [], ...er?.exercises ?? [], ...normalization?.exercises ?? [], ...transactions?.exercises ?? [], ...ops?.exercises ?? [], ...network?.exercises ?? [], ...terminal?.exercises ?? [],
    ...llm?.exercises ?? [], ...agents?.exercises ?? [], ...webCode?.exercises ?? [], ...devops?.exercises ?? [], ...cases?.exercises ?? [], ...models?.exercises ?? [], ...ml?.exercises ?? []];
  // CN-0: each network exercise's answer comes from the scenes (or is computed), and each typical mistake is rejected.
  for (const exercise of network?.exercises ?? []) {
    try {
      expectedNetworkAnswer(exercise, network!.scenes);
      if (!exercise.mistakes.length) fail(`exercise ${exercise.id} needs at least one typical mistake`);
      for (const m of exercise.mistakes) if (checkNetworkAnswer(exercise, network!.scenes, m.answer).ok) fail(`exercise ${exercise.id}: the typical mistake "${m.why}" passes the check`);
      if (exercise.task === 'layer') {
        const model = network!.scenes.find(s => s.id === exercise.scene)!.model;
        if (!LAYER_MODELS[model].layers.some(l => l.id === expectedNetworkAnswer(exercise, network!.scenes).layer)) fail(`exercise ${exercise.id}: the answer is not a layer of the ${model} model`);
      }
    } catch (e) { fail(`exercise ${exercise.id}: ${(e as Error).message}`); }
  }
  if (!exercises.length) fail('needs at least one exercise');
  for (const exercise of exercises) {
    unique(exercise.id);
    if (!exercise.statement.trim() || !exercise.hints.length) fail(`exercise ${exercise.id} needs a statement and hints`);
  }
  for (const exercise of sql?.exercises ?? []) {
    dataset(exercise.dataset, `exercise ${exercise.id}`);
    for (const d of exercise.hidden) dataset(d, `exercise ${exercise.id}`);
    if (!exercise.hidden.length) fail(`exercise ${exercise.id} needs a hidden check`);
    if (!exercise.solution.trim()) fail(`exercise ${exercise.id} needs a solution`);
    if (!exercise.mistakes.length) fail(`exercise ${exercise.id} needs at least one typical mistake (it shows the check rejects it)`);
    for (const probe of exercise.probes ?? []) if (!probe.label.trim() || !probe.sql.trim()) fail(`exercise ${exercise.id} has a probe without a label or SQL`);
    if (exercise.probes && !exercise.probes.some(p => !p.hidden)) fail(`exercise ${exercise.id} needs a visible probe (the learner sees what is checked)`);
  }
  for (const exercise of er?.exercises ?? []) {
    for (const t of exercise.terms) if (!exercise.termHints[t.id]?.trim()) fail(`exercise ${exercise.id}: term ${t.id} needs a hint`);
    if (!exercise.mistakes.length) fail(`exercise ${exercise.id} needs at least one typical mistake`);
  }
  for (const exercise of [...transactions?.exercises ?? [], ...ops?.exercises ?? []]) if (!exercise.mistakes.length) fail(`exercise ${exercise.id} needs at least one typical mistake`);
  for (const exercise of ops?.exercises ?? []) for (const p of opsTaskProblems(exercise)) fail(`exercise ${exercise.id}: ${p}`);
  for (const e of ops?.plans ?? []) {
    for (const p of opsTaskProblems({ task: 'choose-plan', options: e.options, target: e.target })) fail(`example ${e.id}: ${p}`);
    if (!e.rpos.includes(e.target.rpo) || !e.rtos.includes(e.target.rto)) fail(`example ${e.id}: the first target must be one of its choices`);
  }
  for (const exercise of sql?.exercises ?? []) if (exercise.paramSets && !exercise.paramSets.some(p => !p.hidden)) fail(`exercise ${exercise.id} needs a visible parameter set`);
  for (const x of [...transactions?.schedules ?? [], ...(transactions?.exercises ?? []).filter(e => e.task === 'final' || e.task === 'anomalies')] as { id: string; model: Model; level: Level }[])
    if (!MODEL_LEVELS[x.model]?.includes(x.level)) fail(`${x.id}: the ${x.model} model has no ${x.level}`);
  for (const exercise of normalization?.exercises ?? []) {
    const attrs = exercise.relation.attributes;
    for (const fd of exercise.relation.fds) if (![...fd.lhs, ...fd.rhs].every(a => attrs.includes(a))) fail(`exercise ${exercise.id}: a dependency uses an unknown attribute`);
    if (!exercise.mistakes.length) fail(`exercise ${exercise.id} needs at least one typical mistake`);
  }
  return problems;
}

/** The checks on one complete lesson's content. */
export function validateContent(lesson: LessonMeta, content: LessonContent, visualizations: Curriculum['visualizations']): string[] {
  const problems: string[] = [];
  const at = lesson.lessonId;
  const fail = (what: string) => problems.push(`${at}: ${what}`);
  const full = (code: Partial<Record<LessonLanguage, string>> | undefined) => lesson.supportedLanguages.every(l => code?.[l]?.trim());
  // Code in a language the lesson does not offer would never be shown or run.
  const offered = (code: Partial<Record<LessonLanguage, string>> | undefined) => Object.keys(code ?? {}).every(l => (lesson.supportedLanguages as string[]).includes(l));
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) fail(`duplicate id ${id}`); ids.add(id); };

  if (content.lessonId !== at) fail(`content is for ${content.lessonId}`);
  if (content.sections.length < 3) fail('needs at least 3 sections');
  for (const text of unsetMarkup([lesson.title, lesson.summary, lesson.learningObjectives, lesson.concepts, content])) fail(`${text} would show its marks: lesson text has inline code only`);
  // Phase F.1b: each declared capability has its content, and no content appears without its capability.
  const parts: [LessonCapability, boolean][] = [['sql', !!content.sql], ['er-diagram', !!content.er], ['normalization', !!content.normalization],
    ['query-plan', !!content.queryPlan], ['transaction-timeline', !!content.transactions], ['driver-code', !!content.driverCode],
    ['protocol-sequence', !!content.sequences], ['architecture-diagram', !!content.ops], ['network-protocol', !!content.network], ['terminal', !!content.terminal],
    ['llm-explorer', !!content.llm], ['web-code', !!content.webCode], ['devops-explorer', !!content.devops], ['case-analysis', !!content.cases],
    ['model-diagram', !!content.models], ['ml-explorer', !!content.ml], ['agent-explorer', !!content.agents]];
  // A database lesson shows a shared visualization only with the visualization capability (program lessons always may).
  if (!hasProgramCode(lesson) && hasCapability(lesson, 'visualization') !== !!content.visualization)
    fail(content.visualization ? 'has a visualization without the visualization capability' : 'the visualization capability needs a visualization');
  for (const [capability, present] of parts) if (hasCapability(lesson, capability) !== present)
    fail(present ? `has ${capability} content without the ${capability} capability` : `the ${capability} capability needs its content`);
  // LLM-0: the explorers' data and the exercises' answers, on either path below; the lesson's activity names an explorer it has.
  if (content.llm) {
    for (const p of llmContentProblems(content.llm)) fail(p);
    const part = lesson.activity && (LLM_ACTIVITIES as readonly string[]).includes(lesson.activity) ? LLM_ACTIVITY_PART[lesson.activity as typeof LLM_ACTIVITIES[number]] : undefined;
    const parts = part === undefined ? [] : [part].flat(), llm = content.llm;
    if (parts.length && !parts.some(p => llm[p]?.length)) fail(`the ${lesson.activity} activity needs at least one of content.llm.${parts.join(' or ')}`);
  }
  // AG-1: the same for the agent explorers.
  if (content.agents) {
    for (const p of agentContentProblems(content.agents)) fail(p);
    const parts = (AGENT_ACTIVITIES as readonly string[]).includes(lesson.activity ?? '') ? AGENT_ACTIVITY_PART[lesson.activity as typeof AGENT_ACTIVITIES[number]] : [], agents = content.agents;
    if (parts.length && !parts.some(p => agents[p]?.length)) fail(`the ${lesson.activity} activity needs at least one of content.agents.${parts.join(' or ')}`);
  }
  // CICD-0: the histories', rollouts', dashboards', logs', traces', SLOs' and exercises' data; the deployment-simulator
  // activity shows a history, a rollout or a scaling, the monitoring-dashboard activity a dashboard (D3), logs (D4), traces (D5), an SLO (D6) or a drift (D9), the pipeline-diagram activity a pipeline (D7).
  if (content.devops) {
    for (const p of devopsContentProblems(content.devops, { ...scalingChecks, ...pipelineChecks, ...retrainChecks, ...driftChecks })) fail(p);
    if (lesson.activity === 'deployment-simulator' && !content.devops.histories?.length && !content.devops.rollouts?.length && !content.devops.scalings?.length) fail('the deployment-simulator activity needs at least one of content.devops.histories, content.devops.rollouts or content.devops.scalings');
    if (lesson.activity === 'monitoring-dashboard' && !content.devops.dashboards?.length && !content.devops.logs?.length && !content.devops.traces?.length && !content.devops.slos?.length && !content.devops.drifts?.length)
      fail('the monitoring-dashboard activity needs at least one of content.devops.dashboards, content.devops.logs, content.devops.traces, content.devops.slos or content.devops.drifts');
    if (lesson.activity === 'pipeline-diagram' && !content.devops.pipelines?.length && !content.devops.retrainings?.length) fail('the pipeline-diagram activity needs content.devops.pipelines or retrainings');
  }
  // SA-0a: the scenarios' data and the exercises' answers (references pass, typical mistakes fail on the rule they name).
  if (content.cases) for (const p of caseContentProblems(content.cases)) fail(p);
  // MD1: the diagrams' shape, the examples' rules (`shows` exactly), the exercises' references, starters and mistakes.
  if (content.models) for (const p of modelContentProblems(content.models)) fail(p);
  // ENG-ML1a: the datasets, the explorers over them and the exercises' answers, recomputed from the data.
  if (content.ml) for (const p of knownMlProblems(content.ml)) fail(p);
  // ENG-ML2a: a regression lesson shows a regression explorer, and only such a lesson does. ML-7c: a capstone uses any of them.
  const mlCapstone = lesson.activity === 'challenge-stages';
  if (content.ml && !mlCapstone && content.ml.explorers.some(isRegression) !== (lesson.activity === 'regression-explorer')) fail('has a regression explorer exactly when its activity is regression-explorer');
  // ENG-ML3a: likewise for classification.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isClassification) !== (lesson.activity === 'classification-explorer')) fail('has a classification or naive Bayes explorer exactly when its activity is classification-explorer');
  // ENG-ML4a: likewise for the tree explorers.
  // ENG-ML7a: likewise for the k-means explorer.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isClustering) !== (lesson.activity === 'clustering-explorer')) fail('has a cluster explorer exactly when its activity is clustering-explorer');
  // ENG-ML8a: likewise for the metric and error explorers.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isMetric) !== (lesson.activity === 'metric-explorer')) fail('has a metric or error explorer exactly when its activity is metric-explorer');
  // ENG-DL1: likewise for networks and for loss surfaces.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isNetwork) !== (lesson.activity === 'nn-forward')) fail('has a network or activation explorer exactly when its activity is nn-forward');
  if (content.ml && !mlCapstone && content.ml.explorers.some(isSurface) !== (lesson.activity === 'gradient-descent')) fail('has a surface explorer exactly when its activity is gradient-descent');
  // ENG-DL2: likewise for graphs and for trainings.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isGraph) !== (lesson.activity === 'backprop-graph')) fail('has a graph or backpropagation explorer exactly when its activity is backprop-graph');
  if (content.ml && !mlCapstone && content.ml.explorers.some(x => isTraining(x) || isDuel(x) || isTransfer(x) || isCheckpoint(x) || isClinic(x)) !== (lesson.activity === 'training-curves')) fail('has a training, duel, transfer, checkpoint or clinic explorer exactly when its activity is training-curves');
  // ENG-DL5: likewise for convolution and architectures.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isVision) !== (lesson.activity === 'conv-visualizer')) fail('has a convolution, architecture or heatmap explorer exactly when its activity is conv-visualizer');
  // ENG-DL10: likewise for requests answered in batches.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isServing) !== (lesson.activity === 'inference-queue')) fail('has a serving explorer exactly when its activity is inference-queue');
  // ENG-LLM-A: likewise for a scaling law.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isScaling) !== (lesson.activity === 'scaling-budget')) fail('has a scaling explorer exactly when its activity is scaling-budget');
  // ENG-GEN2: likewise for latent spaces and for diffusion.
  if (content.ml && !mlCapstone && content.ml.explorers.some(isLatent) !== (lesson.activity === 'latent-space')) fail('has a latent explorer exactly when its activity is latent-space');
  // ENG-GEN6: a sequence-model lesson may make spectrograms with GE3's diffusion (GEN15), and no other diffusion explorer.
  if (content.ml && !mlCapstone && lesson.activity === 'sequence-model' && content.ml.explorers.some(x => isFlow(x) || isGuide(x) || isEdit(x) || isVideo(x))) fail('has no flow, guide, edit or video explorer when its activity is sequence-model (a diffusion explorer may make its spectrograms)');
  // ENG-DL6: a sequence is made note by note (a melody, GEN15), read step by step (a recurrent cell, DL15) or cut into windows (DL20): one of the three.
  if (content.ml && !mlCapstone && content.ml.explorers.some(x => isMelody(x) || isRecurrent(x) || isWindow(x)) !== (lesson.activity === 'sequence-model')) fail('has a melody, a recurrent or a window explorer exactly when its activity is sequence-model');
  if (content.ml && [isMelody, isRecurrent, isWindow].filter(is => content.ml!.explorers.some(x => is(x))).length > 1) fail('has only one of a melody, a recurrent and a window explorer');
  if (content.ml && !mlCapstone && content.ml.explorers.some(isSelfAttention) !== (lesson.activity === 'attention-explorer')) fail('has a self-attention explorer exactly when its activity is attention-explorer');
  if (content.ml && !mlCapstone && content.ml.explorers.some(isBlock) && lesson.activity !== 'attention-explorer') fail('has a transformer-block explorer only when its activity is attention-explorer');
  if (content.ml && !mlCapstone && lesson.activity !== 'sequence-model' && content.ml.explorers.some(x => isDiffusion(x) || isFlow(x) || isGuide(x) || isEdit(x) || isVideo(x)) !== (lesson.activity === 'diffusion-steps')) fail('has a diffusion, flow, guide, edit or video explorer exactly when its activity is diffusion-steps');
  // ENG-GEN5: a diffusion lesson may count what its stages cost (GEN13); attention and several conditions stay with the pipeline.
  if (content.ml && !mlCapstone && (lesson.activity === 'multimodal-pipeline' ? !content.ml.explorers.some(isAssemble) : content.ml.explorers.some(x => isAssemble(x) && !(isStages(x) && lesson.activity === 'diffusion-steps')))) fail('has a stages, attention or control explorer when its activity is multimodal-pipeline, and otherwise at most a stages explorer in a diffusion-steps lesson');
  if (content.ml && !mlCapstone && content.ml.explorers.some(isTree) !== (lesson.activity === 'decision-tree-explorer')) fail('has a tree or ensemble explorer exactly when its activity is decision-tree-explorer');
  if (!hasProgramCode(lesson)) return [...problems, ...validateDatabaseContent(lesson, content)];
  // AIF-0: a trace shows a language the lesson teaches (PL15's JavaScript trace is one of its languages).
  if (content.visualization && 'language' in content.visualization && !(lesson.supportedLanguages as string[]).includes(content.visualization.language))
    fail(`the visualization traces ${content.visualization.language}, which this lesson does not teach`);
  const examples = new Set(content.examples.map(e => e.id));
  // OPS20: the ai-engineering capstone's transcripts are replayed as a terminal lesson's are, and shown in sections.
  if (content.terminal) for (const p of replayedTerminalProblems(content.terminal)) fail(p);
  // LLM-0, ENG-ML1a: a python-code lesson with an explorer capability (OPS12: devops-explorer too) shows its explorers in sections too, like its code examples.
  // MD3: so does a program-code lesson its model diagrams and case-analysis scenarios (checked by their own validators above).
  const explorers: { id: string }[] = [...content.terminal?.examples ?? [], ...content.llm ? llmExplorers(content.llm) : [], ...content.agents ? agentExplorers(content.agents) : [], ...content.ml?.explorers ?? [], ...content.models?.diagrams ?? [], ...content.cases?.scenarios ?? [], ...content.devops ? devopsExplorers(content.devops) : []];
  for (const section of content.sections) {
    unique(section.id);
    if (!section.blocks.length) fail(`section ${section.id} is empty`);
    for (const block of section.blocks) {
      if (block.type === 'example' && !examples.has(block.id) && !explorers.some(x => x.id === block.id)) fail(`section ${section.id} shows unknown example ${block.id}`);
      if (block.type === 'table' && block.rows.some(row => row.length !== block.head.length)) fail(`section ${section.id} has a ragged table`);
    }
  }
  if (!content.motivation?.trim()) fail('needs a motivation');
  if (content.examples.length < MIN_EXAMPLES) fail(`needs at least ${MIN_EXAMPLES} code examples`);
  for (const example of content.examples) {
    unique(example.id);
    if (!full(example.code)) fail(`example ${example.id} is missing a language`);
    if (!offered(example.code)) fail(`example ${example.id} has code in a language the lesson does not offer`);
    if (!example.output.trim()) fail(`example ${example.id} has no expected output`);
    if (!content.sections.some(s => s.blocks.some(b => b.type === 'example' && b.id === example.id))) fail(`example ${example.id} is never shown`);
  }
  for (const explorer of explorers) {
    unique(explorer.id);
    if (!content.sections.some(s => s.blocks.some(b => b.type === 'example' && b.id === explorer.id))) fail(`example ${explorer.id} is never shown`);
  }
  for (const exercise of [...content.terminal?.exercises ?? [], ...content.llm?.exercises ?? [], ...content.agents?.exercises ?? [], ...content.ml?.exercises ?? [], ...content.models?.exercises ?? [], ...content.cases?.exercises ?? [], ...content.devops?.exercises ?? []]) unique(exercise.id);
  if (content.quiz.length < MIN_QUIZ) fail(`needs at least ${MIN_QUIZ} quiz questions`);
  for (const question of content.quiz) {
    unique(question.id);
    // AIF-0: a snippet is in one of the lesson's own languages (was: any of the four; no lesson used another).
    if (question.code && !(lesson.supportedLanguages as string[]).includes(question.code.language)) fail(`quiz ${question.id} shows ${question.code.language}, which this lesson does not teach`);
    if (question.options.length < 2 || new Set(question.options).size !== question.options.length) fail(`quiz ${question.id} needs distinct options`);
    if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length) fail(`quiz ${question.id} answer out of range`);
    if (!question.explanation.trim()) fail(`quiz ${question.id} has no explanation`);
  }
  if (!content.exercises.length) fail('needs at least one exercise');
  for (const exercise of content.exercises) {
    unique(exercise.id);
    if (!full(exercise.solution)) fail(`exercise ${exercise.id} is missing a reference solution`);
    if (!offered(exercise.solution) || !offered(exercise.starter)) fail(`exercise ${exercise.id} has code in a language the lesson does not offer`);
    if (exercise.starter && !full(exercise.starter)) fail(`exercise ${exercise.id} starter is missing a language`);
    if (!exercise.samples.length) fail(`exercise ${exercise.id} has no sample`);
    for (const kind of ['normal', 'edge'] as const) if (!exercise.tests.some(t => t.kind === kind)) fail(`exercise ${exercise.id} has no ${kind} test`);
    if (!exercise.tests.some(t => t.kind === 'error') && !exercise.errorPolicy?.trim()) fail(`exercise ${exercise.id} needs an error test or an errorPolicy`);
    if (exercise.judge !== 'none') fail(`exercise ${exercise.id} claims a judge`);
  }
  const type = lesson.visualizationType;
  if (type !== 'none') {
    if (visualizations[type]?.status !== 'implemented') fail(`complete lesson uses visualization ${type}, which is not implemented`);
    if (content.visualization?.kind !== type) fail(`visualization config must be ${type}`);
  } else if (content.visualization) fail('visualization config without a visualization type');
  const viz = content.visualization;
  if (viz && (TRACE_KINDS as readonly string[]).includes(viz.kind) && 'steps' in viz) problems.push(...validateTrace(at, viz.kind as TraceKind, viz.code, viz.steps));
  if (viz && 'playground' in viz && viz.playground) {
    const { structure, buckets, size } = viz.playground;
    if (structure === 'hash-set' && !(buckets && buckets >= 2 && buckets <= 13)) fail('a hash-set playground needs 2–13 buckets');
    if (structure === 'dsu' && !(size && size >= 2 && size <= PLAYGROUND_LIMIT)) fail(`a union-find playground needs 2–${PLAYGROUND_LIMIT} elements`);
  }
  if (viz && 'tryIt' in viz && viz.tryIt) {
    const t = viz.tryIt;
    if ('initial' in t && (!t.initial.length || t.initial.length > TRY_IT_LIMIT || t.initial.some(v => !Number.isInteger(v) || v < -99 || v > 99))) fail(`try-it input needs 1–${TRY_IT_LIMIT} integers in −99..99`);
    if ('initial' in t && ['binary-search', 'lower-bound', 'two-sum'].includes(t.algorithm) && t.initial.some((v, i) => i > 0 && v < t.initial[i - 1])) fail(`try-it ${t.algorithm} needs sorted input`);
    if ('nodes' in t && (!t.nodes.includes(t.start) || t.edges.some(e => !t.nodes.includes(e.from) || !t.nodes.includes(e.to) || (t.algorithm === 'dijkstra' && !(e.weight! >= 0))))) fail('try-it graph needs a start node, known edge ends and (Dijkstra) non-negative weights');
    if ('items' in t && (!t.items.length || t.capacity < 0 || t.items.some(i => i.weight < 1 || i.value < 0))) fail('try-it knapsack needs items with positive weights');
  }
  if (viz?.kind === 'conditional-branch' && (!viz.branches.length || viz.initial < viz.min || viz.initial > viz.max)) fail('conditional-branch needs branches and an initial value in range');
  if (viz?.kind === 'complexity' && (viz.models.length < 2 || viz.min < 1 || viz.initial < viz.min || viz.initial > viz.max)) fail('complexity needs two models and an input size in range');
  if (viz) for (const p of sharedVisualizationProblems(viz)) fail(p);
  return problems;
}

/** F.1d: the checks of ds-comparison and challenge-stages, shared by program and database lessons. */
function sharedVisualizationProblems(viz: VisualizationConfig): string[] {
  const problems: string[] = [];
  if (viz.kind === 'ds-comparison') {
    if (viz.operations.length < 2 || viz.structures.length < 2) problems.push('ds-comparison needs at least two operations and two structures');
    for (const st of viz.structures) for (const op of viz.operations) if (!st.costs[op.id]) problems.push(`ds-comparison: ${st.name} has no cost for ${op.id}`);
  }
  if (viz.kind === 'challenge-stages') {
    if (viz.stages.length < 2) problems.push('challenge-stages needs at least two stages');
    for (const stage of viz.stages) for (const id of stage.concepts) if (!(Object.values(ISLAND_PREFIX) as string[]).includes(parseLessonId(id)?.prefix ?? '')) problems.push(`challenge stage ${stage.title} names unknown lesson ${id}`);
  }
  return problems;
}

/** Whether a branch is taken: any of `any` and all of `all` (an empty side does not block). */
export const branchTaken = (value: number, { when }: Branch) =>
  (!when.any?.length || when.any.some(c => compare(value, c))) && (!when.all?.length || when.all.every(c => compare(value, c)));

/** A trace's steps point at its code, and each kind carries the panel it is about. */
export function validateTrace(at: string, kind: TraceKind, code: string, steps: TraceStep[]): string[] {
  const problems: string[] = [];
  const lines = code.split('\n').length;
  if (!steps.length || steps.some(s => s.line < 1 || s.line > lines)) problems.push(`${at}: ${kind} steps must point at lines of its code`);
  const needs = { 'variable-state': (s: TraceStep) => !!s.vars, 'loop-execution': (s: TraceStep) => !!s.loops?.length, 'array-index': (s: TraceStep) => !!s.arrays?.length,
    'function-call': (s: TraceStep) => !!s.frames?.length, 'recursion-trace': (s: TraceStep) => (s.frames?.length ?? 0) > 1,
    'stack-queue': (s: TraceStep) => !!s.containers?.length, 'linked-list': (s: TraceStep) => !!s.list, 'hash-table': (s: TraceStep) => !!s.buckets,
    'tree-traversal': (s: TraceStep) => !!s.tree, heap: (s: TraceStep) => !!s.tree && !!s.arrays?.length, 'graph-traversal': (s: TraceStep) => !!s.graph,
    'disjoint-set': (s: TraceStep) => !!s.dsu, 'sorting-steps': (s: TraceStep) => !!s.arrays?.length, 'recursion-tree': (s: TraceStep) => !!s.tree,
    'dp-table': (s: TraceStep) => !!s.arrays?.length, 'greedy-choice': (s: TraceStep) => !!s.table }[kind];
  if (!steps.some(needs)) problems.push(`${at}: ${kind} trace never shows its panel`);
  for (const [i, step] of steps.entries()) {
    const at_ = `${at}: step ${i + 1}`;
    for (const c of step.containers ?? []) for (const m of c.marks ?? []) if (m.kind !== 'bad' && m.kind !== 'removed' && (m.at < 0 || m.at >= c.items.length)) problems.push(`${at_} marks outside ${c.name}`);
    if (step.list) {
      const n = step.list.nodes.length;
      for (const m of step.list.marks ?? []) if (m.kind !== 'removed' && (m.at < 0 || m.at >= n)) problems.push(`${at_} marks outside list ${step.list.name}`);
      for (const [name, p] of Object.entries(step.list.pointers ?? {})) if (p !== null && (p < 0 || p >= n)) problems.push(`${at_} pointer ${name} is outside the list`);
    }
    if (step.buckets) for (const m of step.buckets.marks ?? []) {
      const chain = step.buckets.buckets[m.bucket];
      if (!chain || (m.index !== undefined && m.kind !== 'removed' && (m.index < 0 || m.index >= chain.length))) problems.push(`${at_} marks outside the buckets`);
    }
    if (step.tree) {
      const ids = new Set(step.tree.nodes.map(n => n.id));
      if (ids.size !== step.tree.nodes.length) problems.push(`${at_} repeats a tree node id`);
      for (const n of step.tree.nodes) for (const child of [n.left, n.right, ...(n.children ?? [])]) if (child && !ids.has(child)) problems.push(`${at_} tree node ${n.id} points at missing ${child}`);
      for (const r of step.tree.roots) if (!ids.has(r)) problems.push(`${at_} tree root ${r} is missing`);
      for (const m of step.tree.marks ?? []) if (m.kind !== 'removed' && !ids.has(m.id)) problems.push(`${at_} marks missing tree node ${m.id}`);
    }
    if (step.graph) {
      const ids = new Set(step.graph.nodes);
      for (const e of step.graph.edges) if (!ids.has(e.from) || !ids.has(e.to)) problems.push(`${at_} graph edge ${e.from}-${e.to} uses a missing node`);
      for (const m of step.graph.marks ?? []) if ((m.node && !ids.has(m.node)) || (m.edge !== undefined && !step.graph.edges[m.edge])) problems.push(`${at_} marks a missing graph node or edge`);
    }
    if (step.table) {
      const { head, rows, marks } = step.table;
      if (rows.some(r => r.length !== head.length)) problems.push(`${at_} table ${step.table.name} has rows that do not match its header`);
      for (const m of marks ?? []) if (m.row < 0 || m.row >= rows.length || (m.col !== undefined && (m.col < 0 || m.col >= head.length))) problems.push(`${at_} marks outside table ${step.table.name}`);
    }
    for (const array of step.arrays ?? []) {
      const grid = Array.isArray(array.cells[0]), n = array.cells.length;
      if (!grid) {
        for (const [name, p] of Object.entries(array.pointers ?? {})) if (p !== null && (p < -1 || p > n)) problems.push(`${at_} pointer ${name} is outside ${array.name}`);
        if (array.range && (array.range.from < 0 || array.range.to >= n || array.range.from > array.range.to + 1)) problems.push(`${at_} range of ${array.name} is outside it`);
      }
      if (array.rowLabels && array.rowLabels.length !== (grid ? n : 1)) problems.push(`${at_} ${array.name} needs one row label per row`);
      if (array.colLabels && array.colLabels.length !== (grid ? (array.cells[0] as string[]).length : n)) problems.push(`${at_} ${array.name} needs one column label per column`);
    }
    if (step.dsu) {
      const n = step.dsu.parent.length;
      if (step.dsu.size.length !== n || step.dsu.parent.some(p => p < 0 || p >= n)) problems.push(`${at_} has an invalid union-find parent array`);
      for (const m of step.dsu.marks ?? []) if (m.at < 0 || m.at >= n) problems.push(`${at_} marks outside the union-find`);
    }
  }
  for (const [i, step] of steps.entries()) for (const array of step.arrays ?? []) {
    const rows = array.cells.length, grid = Array.isArray(array.cells[0]);
    for (const mark of array.marks ?? []) {
      if (mark.kind === 'bad') continue;
      const inside = typeof mark.at === 'number' ? !grid && mark.at >= 0 && mark.at < rows
        : grid && mark.at[0] >= 0 && mark.at[0] < rows && mark.at[1] >= 0 && mark.at[1] < (array.cells[mark.at[0]] as string[]).length;
      if (!inside) problems.push(`${at}: step ${i + 1} marks a cell outside ${array.name} without calling it out of bounds`);
    }
  }
  return problems;
}
