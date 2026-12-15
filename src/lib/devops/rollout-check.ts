import type { InstanceAmount, RolloutScenario, Shadow, Strategy } from './rollout';
import { readShadow } from './shadow-form';
import type { RolloutPlanTask } from './types';

/*
 * D2's scenarios and plans, for the rollout simulator and for check.ts. Apart from check.ts, as the other stages' are
 * (dashboard-check.ts, logs-check.ts …): check.ts knows the exercises of every stage, and a lesson would download it with
 * the simulator and once more with the exercise box (P0, docs/curriculum/OPS5_ENGINES.md).
 */

/** The scenario a rollout query runs: the explorer's, with the query's strategy and gate in its place. */
export function scenarioFor(base: RolloutScenario, strategy?: Strategy, gate?: RolloutScenario['gate'] | null): RolloutScenario {
  const s: RolloutScenario = { ...base, ...(strategy ? { strategy } : {}) };
  if (gate === null) delete s.gate; else if (gate) s.gate = gate;
  return s;
}

/** The fields a learner sets in a rollout-plan exercise, by strategy, with their labels. */
export const PLAN_FIELDS: Record<RolloutPlanTask['strategy'], Record<string, string>> = {
  rolling: { maxSurge: 'maxSurge（個數或百分比，例如 1 或 25%）', maxUnavailable: 'maxUnavailable（個數或百分比）' },
  'blue-green': { verifyMinutes: '切換前驗證幾分鐘', keepBlueMinutes: '切換後保留藍色環境幾分鐘' },
  canary: { steps: '各步驟（流量%/觀察分鐘，用逗號分開，例如 10/5, 50/5, 100/5）' },
};

/** The two fields more of a plan that sets a shadow (OPS06). */
export const SHADOW_FIELDS = { shadowPercent: '影子：複製多少請求（%）', shadowMinutes: '影子：觀察幾分鐘' } as const;
export const planFields = (task: RolloutPlanTask): Record<string, string> => task.shadow ? { ...PLAN_FIELDS[task.strategy], ...SHADOW_FIELDS } : PLAN_FIELDS[task.strategy];
/** The learner's shadow, or the reasons it cannot be read; a plan without one has neither. */
export function parsePlanShadow(task: RolloutPlanTask, answer: Record<string, string>): { shadow?: Shadow; messages: string[] } {
  if (!task.shadow) return { messages: [] };
  const { shadow, issues } = readShadow({ on: true, percent: answer.shadowPercent ?? '', minutes: answer.shadowMinutes ?? '' });
  return { shadow, messages: issues.map(i => i.text.replace('「', '「影子')) };
}

/** A plan's parameters as the learner types them. */
export function planAnswer(st: Strategy): Record<string, string> {
  switch (st.kind) {
    case 'rolling': return { maxSurge: String(st.maxSurge), maxUnavailable: String(st.maxUnavailable) };
    case 'blue-green': return { verifyMinutes: String(st.verifyMinutes), keepBlueMinutes: String(st.keepBlueMinutes) };
    case 'canary': return { steps: st.steps.map(x => `${x.weight}/${x.holdMinutes}`).join(', ') };
    case 'recreate': return {};
  }
}
/** The learner's parameters as a strategy, or the reasons they cannot be read. */
export function parsePlan(kind: RolloutPlanTask['strategy'], answer: Record<string, string>): { strategy?: Strategy; messages: string[] } {
  const messages: string[] = [];
  const text = (k: string) => (answer[k] ?? '').normalize('NFKC').trim();
  const whole = (k: string, label: string) => {
    const t = text(k).replace(/\s+/g, '').replace(/(?:分鐘|分)$/, '');
    if (!t) { messages.push(`還沒有填「${label}」。`); return 0; }
    if (!/^\d+$/.test(t)) { messages.push(`「${label}」要填整數。`); return 0; }
    return Number(t);
  };
  const amount = (k: string, label: string): InstanceAmount => {
    const t = text(k).replace(/\s+/g, '');
    if (!t) { messages.push(`還沒有填「${label}」。`); return 0; }
    if (/^\d+$/.test(t)) return Number(t);
    if (/^\d+%$/.test(t)) return t as `${number}%`;
    messages.push(`「${label}」要填個數（整數）或百分比（例如 25%）。`); return 0;
  };
  if (kind === 'rolling') {
    const strategy: Strategy = { kind, maxSurge: amount('maxSurge', 'maxSurge'), maxUnavailable: amount('maxUnavailable', 'maxUnavailable') };
    return messages.length ? { messages } : { strategy, messages };
  }
  if (kind === 'blue-green') {
    const strategy: Strategy = { kind, verifyMinutes: whole('verifyMinutes', '驗證時間'), keepBlueMinutes: whole('keepBlueMinutes', '保留藍色環境的時間') };
    return messages.length ? { messages } : { strategy, messages };
  }
  const raw = text('steps');
  if (!raw) return { messages: ['還沒有填金絲雀發布的步驟。'] };
  const steps = raw.split(/[,，、;；\n]+/).map(p => p.trim()).filter(Boolean).map(p => /^(\d+)%?\s*[/:：／]\s*(\d+)\s*(?:分鐘|分)?$/.exec(p));
  if (steps.some(m => !m)) return { messages: ['步驟要寫成「流量%/觀察分鐘」，用逗號分開，例如 10/5, 50/5, 100/5。'] };
  return { strategy: { kind: 'canary', steps: steps.map(m => ({ weight: Number(m![1]), holdMinutes: Number(m![2]) })) }, messages };
}
