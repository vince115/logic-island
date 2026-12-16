import type { Pipeline } from '@/lib/devops/pipeline';
import type { DevopsExercise, DevopsLessonContent, RetrainingExplorer, RetrainTask } from '@/lib/devops/types';

/*
 * OPS12: two short terms, small enough to follow by hand. In the busy one the world changes on day 5, on which the first data
 * that knows of it comes; x is a broken import. In the quiet one it changes on day 2, and the only new data has 50 rows.
 */
type Row = [version: string, day: number, rows: number, accuracy: number, urgent: number, ok: number];
const BUSY: Row[] = [['v0', 0, 0, 900, 950, 1000], ['v1', 2, 100, 905, 950, 1000], ['v2', 5, 200, 930, 950, 1000], ['x', 7, 10, 700, 800, 930], ['v3', 8, 300, 950, 945, 1000]];
const QUIET: Row[] = [['q0', 0, 0, 900, 950, 1000], ['q1', 3, 50, 925, 950, 1000]];
const term = (rows: Row[], change: number): Pipeline => ({
  days: 10, sources: [{ id: 'data', label: '資料', kind: 'data', versions: rows.map(r => r[0]) }],
  metrics: [{ id: 'accuracy', label: '準確率' }, { id: 'urgent', label: '緊急的比例' }, { id: 'ok', label: '合格的比例' }],
  stages: [{ id: 'check', label: '驗證資料', kind: 'validate', minutes: 2, needs: [], uses: ['data'], gate: { metric: 'ok', min: 990 } }, { id: 'train', label: '訓練', kind: 'train', minutes: 60, needs: ['check'], uses: [] },
    { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 10, needs: ['train'], uses: [] }, { id: 'register', label: '登錄', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] },
    { id: 'approve', label: '核准', kind: 'approve', minutes: 0, needs: ['register'], uses: [] }, { id: 'deploy', label: '部署', kind: 'deploy', minutes: 3, needs: ['approve'], uses: [] }],
  results: rows.map(([data,,, accuracy, urgent, ok]) => ({ when: { data }, metrics: { accuracy, urgent, ok } })),
  events: [...rows.slice(1).map(([version, day, n]) => ({ day, kind: 'version' as const, source: 'data', version, rows: n })), { day: change, kind: 'drift' as const, source: 'data', metric: 'accuracy', drop: 40 }, { day: 6, kind: 'approve' as const }, { day: 9, kind: 'approve' as const }].sort((a, b) => a.day - b.day),
  triggers: [{ kind: 'schedule', everyDays: 5 }], promotion: { metric: 'accuracy', by: 10, floors: { urgent: 940 }, mode: 'approval' },
});
export const busy = (): RetrainingExplorer => ({ id: 'busy', title: '忙碌的十天', description: '示意資料。', pipeline: term(BUSY, 5), threshold: { metric: 'accuracy', min: 880 } });
export const quiet = (): RetrainingExplorer => ({ id: 'quiet', title: '安靜的十天', description: '示意資料。', pipeline: term(QUIET, 2), threshold: { metric: 'accuracy', min: 880 } });
export const retrainTask = (): RetrainTask => ({
  terms: [{ label: '忙碌', retraining: 'busy', limits: { maxRetrains: 2, maxDaysBelow: 2, endAtLeast: 945, never: { version: 'x', because: '那一批匯入錯了' } } }, { label: '安靜', retraining: 'quiet', limits: { maxRetrains: 2, maxDaysBelow: 4 } }],
  approval: '分錯會影響讀者。', reference: { triggers: [{ kind: 'new-rows', rows: 200 }, { kind: 'metric-below', metric: 'accuracy', min: 880 }], promotion: { metric: 'accuracy', by: 10, floors: { urgent: 940 }, mode: 'approval' } },
});
export const planExercise = (retrain = retrainTask()): DevopsExercise => ({ kind: 'retrain-plan', id: 'plan', title: '計畫', statement: '設計計畫。', hints: ['先看安靜的學期。'], explanation: '兩種觸發互補。', retrain,
  mistakes: [{ answer: { rows: '200', metric: 'accuracy', by: '1', floor: '94', mode: 'approval' }, why: '安靜的學期一次都沒有觸發' }] });
export const countExercise = (): DevopsExercise => ({ kind: 'table', id: 'count', title: '數一數', statement: '每 5 天。', hints: ['看清單。'], explanation: '兩次。', mistakes: [{ answer: { r: '1', b: '1', l: 'v2' }, why: '少算第 10 天' }],
  blanks: [{ id: 'r', label: '再訓練幾次', query: { task: 'retrain', retraining: 'busy', metric: 'retrains', triggers: [{ kind: 'schedule', everyDays: 5 }] } }, { id: 'b', label: '低於門檻幾天', query: { task: 'retrain', retraining: 'busy', metric: 'days-below', triggers: [{ kind: 'schedule', everyDays: 5 }] } },
    { id: 'l', label: '最後的資料', query: { task: 'retrain', retraining: 'busy', metric: 'live-at-end', triggers: [{ kind: 'schedule', everyDays: 5 }] } }] });
export const retrainContent = (): DevopsLessonContent => ({ retrainings: [busy(), quiet()], exercises: [countExercise(), planExercise()] });
