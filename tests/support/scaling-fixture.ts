import type { ScalingRule, ScalingScenario } from '@/lib/devops/scaling';
import type { DevopsExercise, DevopsLessonContent, ScalingExplorer } from '@/lib/devops/types';

/*
 * OPS08, D8's screen and exercises. `peak` is the hand-worked example of docs/curriculum/OPS5_ENGINES.md §6 (its numbers are
 * asserted minute by minute in devops-scaling.test.ts); `exam` is the lesson's: 60 requests a minute, 300 in minutes 5–14.
 */
const rule = (r: Partial<ScalingRule> = {}): ScalingRule => ({ metric: 'backlog', target: 100, min: 1, max: 4, downAfter: 3, ...r });
export const byUse = rule({ metric: 'utilization', target: 80 });
export const peak: ScalingScenario = { minutes: 12, load: { values: [80, 80, 320, 320, 320, 320, 80, 80, 80, 80, 80, 80] }, capacityRpm: 100, startSeconds: 120, initial: 1, queueMax: 300, rule: rule() };
export const day = (most: number) => [...Array(5).fill(60), ...Array(10).fill(most), ...Array(25).fill(60)] as number[];
export const exam: ScalingScenario = { minutes: 40, load: { values: day(300) }, capacityRpm: 60, startSeconds: 150, initial: 2, queueMax: 300, rule: { metric: 'backlog', target: 60, min: 2, max: 8, downAfter: 3 } };

const base = { hints: ['提示'], explanation: '說明' };
export const scalingExplorers = (): ScalingExplorer[] => [
  { id: 'peak', title: '尖峰', description: '手算例。', scenario: peak, versus: [{ label: '看使用率 80%', rule: byUse }] },
  { id: 'exam', title: '考試週', description: '問答服務。', scenario: exam },
];
export const planExercise = (): DevopsExercise & { kind: 'scaling-plan' } => ({ ...base, id: 'plan', title: '設計', statement: '填一組設定。', kind: 'scaling-plan',
  scaling: { scaling: 'exam', maxInstances: 8, queueLimit: 3000, reference: { rule: { metric: 'backlog', target: 60, min: 3, max: 8, downAfter: 3 }, queueMax: 360 }, days: [
    { label: '考試週', constraints: { maxRejected: 180, maxInstanceMinutes: 170 } },
    { label: '平常日', load: day(60), constraints: { maxInstanceMinutes: 120 } },
    { label: '超量日', load: day(600), constraints: { maxLongestWait: 3 } },
  ] },
  mistakes: [{ answer: { metric: 'backlog', target: '60', min: '2', max: '8', downAfter: '3', queueMax: '360' }, why: '最少 2 台' }] });
export const tableExercise = (): DevopsExercise => ({ ...base, id: 'table', title: '兩種規則', statement: '各拒絕幾個？', kind: 'table', blanks: [
  { id: 'queue', label: '看佇列：拒絕', query: { task: 'scaling', scaling: 'peak', metric: 'rejected' } },
  { id: 'use', label: '看使用率：拒絕', query: { task: 'scaling', scaling: 'peak', metric: 'rejected', rule: byUse } }],
  mistakes: [{ answer: { queue: '480', use: '360' }, why: '兩個看反了' }] });
export const scalingContent = (): DevopsLessonContent => ({ scalings: scalingExplorers(), exercises: [tableExercise(), planExercise()] });
