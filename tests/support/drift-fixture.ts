import type { DevopsExercise, DevopsLessonContent, DriftAlertTask, DriftExplorer } from '@/lib/devops/types';

/*
 * OPS14: ten weeks, small enough to follow by hand. The topics move in weeks 3–4 and nothing gets worse; the answers get worse in
 * weeks 6–7 and neither the topics nor the kinds of answer move. 100 answers a week are graded, and known one week later.
 */
const calm = [50, 30, 20], moved = [80, 12, 8];
export const tenWeeks = (over: Partial<DriftExplorer> = {}): DriftExplorer => ({
  id: 'ten', title: '十週', description: '示意資料。', windowLabel: '週',
  features: [{ id: 'topic', label: '主題', ordered: false, bins: ['進度', '運費', '退貨'], reference: [500, 300, 200], windows: [calm, calm, moved, moved, calm, calm, calm, calm, calm, calm] },
    { id: 'answer', label: '回答的種類', ordered: false, output: true, bins: ['回答', '轉接'], reference: [800, 200], windows: Array.from({ length: 10 }, () => [80, 20]) }],
  labels: { delay: 1, correct: [92, 91, 93, 92, 91, 75, 74, 92, 93, 92], total: Array(10).fill(100) },
  incidents: [{ id: 'holiday', label: '年節', start: 2, end: 4 }, { id: 'rules', label: '規定改了', start: 5, end: 7 }], ...over });
export const qualityTask = (over: Partial<DriftAlertTask> = {}): DriftAlertTask => ({ drift: 'ten', incidents: ['rules'], constraints: { detectWithin: 1, maxFalseAlerts: 0 },
  reference: { series: 'quality', op: '<', threshold: 850, forMinutes: 0 }, ...over });
export const ruleExercise = (plan = qualityTask()): DevopsExercise => ({ kind: 'alert-rule', id: 'rule', title: '規則', statement: '寫一條規則。', hints: ['看正確率。'], explanation: '低於 85% 就通知。', plan,
  mistakes: [{ answer: { series: 'topic', op: '>', threshold: '0.25', for: '0' }, why: '主題沒有變，規定改了也不會通知' }] });
export const driftContent = (over: Partial<DriftExplorer> = {}): DevopsLessonContent => ({ drifts: [tenWeeks(over)], exercises: [ruleExercise(),
  { kind: 'table', id: 'read', title: '讀圖', statement: '讀。', hints: ['看表。'], explanation: '表裡都有。', mistakes: [{ answer: { d: '0.1', b: '運費', w: '6', k: '6' }, why: '看錯' }], blanks: [
    { id: 'd', label: '第 3 週的 PSI', query: { task: 'drift', drift: 'ten', metric: 'distance', feature: 'topic', window: 3 } }, { id: 'b', label: '貢獻最大的主題', query: { task: 'drift', drift: 'ten', metric: 'top-bin', feature: 'topic', window: 3 } },
    { id: 'w', label: '第幾週變差', query: { task: 'drift', drift: 'ten', metric: 'first-below', below: 850 } }, { id: 'k', label: '第幾週知道', query: { task: 'drift', drift: 'ten', metric: 'known-below', below: 850 } }] }] });
