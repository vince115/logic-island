import type { Shadow } from './rollout';
import { shadowIssues } from './shadow';

/* OPS-ENGINES D2a (docs/curriculum/OPS5_ENGINES.md §4): the shadow phase as the rollout simulator's fields hold it. */
export interface ShadowFieldValues { on: boolean; percent: string; minutes: string }
export interface ShadowIssue { field: 'percent' | 'minutes'; text: string }
const LABEL = { percent: '複製的比例', minutes: '觀察時間' } as const;

export const shadowFieldsOf = (x: Shadow): ShadowFieldValues => ({ on: true, percent: String(x.percent), minutes: String(x.minutes) });

/** The shadow to simulate (none while it is off), or why its numbers cannot be used. */
export function readShadow(fields: ShadowFieldValues): { shadow?: Shadow; issues: ShadowIssue[] } {
  const issues: ShadowIssue[] = [];
  if (!fields.on) return { issues };
  const whole = (field: ShadowIssue['field']) => {
    const t = fields[field].normalize('NFKC').trim();
    if (!/^\d+$/.test(t)) issues.push({ field, text: t ? `「${LABEL[field]}」要填整數。` : `還沒有填「${LABEL[field]}」。` });
    return Number(t);
  };
  const shadow = { percent: whole('percent'), minutes: whole('minutes') };
  // shadowIssues names the setting after 「shadow: 」.
  if (!issues.length) issues.push(...shadowIssues(shadow).map(i => ({ field: i.en.split(' ')[1] as ShadowIssue['field'], text: i.zh })));
  return issues.length ? { issues } : { shadow, issues };
}
