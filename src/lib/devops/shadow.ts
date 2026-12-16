import type { Shadow } from './rollout';

/*
 * What makes a shadow's two numbers unusable, in a file of its own: the terminal's engine loads rollout.ts too, and a
 * terminal lesson has no shadow to set. The longest shadow is as long as a canary step may be (tests/devops-shadow-check.test.ts).
 */
const MOST_MINUTES = 120;
const within = (x: unknown, most: number) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= most;
export function shadowIssues(x: Shadow): { en: string; zh: string }[] {
  return [...within(x.percent, 100) ? [] : [{ en: 'shadow: percent is a whole number 1…100', zh: '複製的比例要填 1 到 100 的整數（%）。' }],
    ...within(x.minutes, MOST_MINUTES) ? [] : [{ en: `shadow: minutes is a whole number 1…${MOST_MINUTES}`, zh: `影子階段的時間要填 1 到 ${MOST_MINUTES} 的整數分鐘。` }]];
}
