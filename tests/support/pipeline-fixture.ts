import type { Pipeline } from '@/lib/devops/pipeline';
import type { DevopsExercise, DevopsLessonContent, PipelineExplorer } from '@/lib/devops/types';

/*
 * OPS09, D7's screen and exercises. The library's questions, urgent or not: three versions of the data, two of the code and
 * two sets of questions. Its numbers are near the lesson's (its m2 is worse in the urgent ones); the lesson's own are asserted in ops09-numbers.test.ts, the engine's in devops-pipeline.test.ts.
 */
const SCORES: [string, string, number, number, number, number][] = [ // data, code; on e1 and on e2: accuracy, urgent (‰)
  ['d1', 'c1', 880, 940, 838, 925], ['d1', 'c2', 886, 935, 845, 920], ['d2', 'c1', 904, 905, 860, 880], ['d2', 'c2', 912, 895, 866, 870], ['d3', 'c1', 899, 944, 856, 930], ['d3', 'c2', 906, 946, 863, 932]];
export const library: Pipeline = {
  sources: [{ id: 'data', label: '訓練資料', kind: 'data', versions: ['d1', 'd2', 'd3'] }, { id: 'code', label: '訓練程式', kind: 'code', versions: ['c1', 'c2'] }, { id: 'exam', label: '評估題目', kind: 'config', versions: ['e1', 'e2'] }],
  metrics: [{ id: 'accuracy', label: '正確率' }, { id: 'urgent', label: '緊急問題的召回率' }],
  stages: [{ id: 'fetch', label: '取資料', kind: 'task', minutes: 5, needs: [], uses: ['data'] }, { id: 'validate', label: '驗證資料', kind: 'validate', minutes: 2, needs: ['fetch'], uses: [] }, { id: 'train', label: '訓練', kind: 'train', minutes: 60, needs: ['validate'], uses: ['code'] },
    { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 10, needs: ['train'], uses: ['exam'] }, { id: 'register', label: '登錄', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] }],
  results: SCORES.flatMap(([data, code, a1, u1, a2, u2]) => [{ when: { data, code, exam: 'e1' }, metrics: { accuracy: a1, urgent: u1 } }, { when: { data, code, exam: 'e2' }, metrics: { accuracy: a2, urgent: u2 } }]),
  events: [], days: 1,
};
export const pipelineExplorer = (over: Partial<PipelineExplorer> = {}): PipelineExplorer => ({ id: 'library', title: '讀者問題分類', description: '五次訓練。', pipeline: library, champion: 'm1',
  runs: [{ label: '第一版', change: {} }, { label: '換程式', change: { code: 'c2' } }, { label: '換資料', change: { data: 'd2', code: 'c1' } }, { label: '都換', change: { code: 'c2' } }, { label: '修好資料', change: { data: 'd3' } }, { label: '換題目', change: { exam: 'e2' } }], ...over });

const base = { hints: ['提示'], explanation: '說明' }, ask = { task: 'pipeline' as const, pipeline: 'library' };
export const rerunExercise = (): DevopsExercise => ({ ...base, id: 'rerun', title: '哪些階段要重跑', statement: '填表。', kind: 'table', blanks: [
  { id: 'code', label: '只換程式：重跑幾個階段', query: { ...ask, metric: 'stages-run', after: 1, change: { code: 'c2' } } }, { id: 'minutes', label: '只換程式：幾分鐘', query: { ...ask, metric: 'minutes', after: 1, change: { code: 'c2' } } },
  { id: 'reached', label: 'd2 影響幾個模型', query: { ...ask, metric: 'affected', source: 'data', version: 'd2' } }, { id: 'from', label: 'm5 的資料', query: { ...ask, metric: 'model-version', model: 'm5', source: 'data' } }],
  mistakes: [{ answer: { code: '5', minutes: '78', reached: '2', from: 'd3' }, why: '全部重跑' }] });
const e1 = { exam: 'e1' }, e2 = { exam: 'e2' };
export const fairExercise = (): DevopsExercise & { kind: 'choice' } => ({ ...base, id: 'fair', title: '能不能直接比', statement: '哪一組公平？', kind: 'choice',
  query: { ...ask, metric: 'same-questions', pairs: [[{ model: 'm5', on: e2 }, { model: 'm1', on: e1 }], [{ model: 'm5', on: e2 }, { model: 'm1', on: e2 }], [{ model: 'm4', on: e1 }, { model: 'm1', on: e1 }]] },
  options: [{ value: '1', label: '甲' }, { value: '2', label: '乙' }, { value: '3', label: '丙' }], mistakes: [{ answer: { choice: '0' }, why: '題目不同' }] });
export const promotionExercise = (): DevopsExercise & { kind: 'promotion-rule' } => ({ ...base, id: 'rule', title: '晉升規則', statement: '填一條規則。', kind: 'promotion-rule',
  promotion: { pipeline: 'library', champion: 'm1', on: e1, approval: '漏掉緊急問題會影響讀者的安全。', reference: { metric: 'accuracy', by: 10, floors: { urgent: 930 }, mode: 'approval' }, cases: [
    { model: 'm2', promote: false, because: '只多一點，分不出是不是進步' }, { model: 'm4', promote: false, because: '緊急問題漏掉更多' }, { model: 'm5', promote: true, because: '兩個指標都比較好' }] },
  mistakes: [{ answer: { metric: 'accuracy', by: '1', floor: '80', mode: 'approval' }, why: '只看正確率' }] });
/** OPS11: a service's delivery, with a gate at two stages and a deployment; what a run makes is an image. */
const CHECKS: [prompt: string, model: string, regress: number, pass: number][] = [['p1', 'v1', 1000, 925], ['p1', 'v2', 1000, 880], ['p2', 'v1', 917, 855], ['p2', 'v2', 1000, 900]];
export const delivery: Pipeline = {
  sources: [{ id: 'prompt', label: '提示', kind: 'prompt', versions: ['p1', 'p2'] }, { id: 'model', label: '模型', kind: 'config', versions: ['v1', 'v2'] }],
  metrics: [{ id: 'regress', label: '答對' }, { id: 'pass', label: '通過' }],
  stages: [{ id: 'regress', label: '提示回歸', kind: 'validate', minutes: 1, needs: [], uses: ['prompt', 'model'], gate: { metric: 'regress', min: 1000 } }, { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 4, needs: ['regress'], uses: [], gate: { metric: 'pass', min: 900 } },
    { id: 'image', label: '建置映像', kind: 'register', minutes: 3, needs: ['evaluate'], uses: [] }, { id: 'deploy', label: '部署', kind: 'deploy', minutes: 2, needs: ['image'], uses: [] }],
  results: CHECKS.map(([prompt, model, regress, pass]) => ({ when: { prompt, model }, metrics: { regress, pass } })), events: [], days: 1,
};
export const deliveryExplorer = (over: Partial<PipelineExplorer> = {}): PipelineExplorer => ({ id: 'delivery', title: '客服問答的交付', description: '四次推送。', pipeline: delivery, views: ['runs'], product: '映像',
  runs: [{ label: '現在', change: {} }, { label: '換模型', change: { model: 'v2' } }, { label: '換提示', change: { prompt: 'p2', model: 'v1' } }, { label: '都換', change: { model: 'v2' } }], ...over });
export const pipelineContent = (): DevopsLessonContent => ({ pipelines: [pipelineExplorer()], exercises: [rerunExercise(), fairExercise(), promotionExercise()] });
