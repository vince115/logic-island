import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { calmFiring, ringsWhenCalm } from '@/lib/devops/alerts';
import { checkDevopsAnswer, referenceAnswer } from '@/lib/devops/check';
import { dashboardById } from '@/lib/devops/dashboard-check';
import { evaluateOn } from '@/lib/devops/dashboard';
import { driftById, driftChecks, sourcesOf } from '@/lib/devops/drift-check';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';

/*
 * A rule that always holds sends one notification at the start and is still firing at every incident, so by the engine's counts it
 * finds each of them at once without a false alarm (CICD0 §10). Nobody is told anything when something breaks, so an alert-rule
 * exercise refuses it and says why (2026-12-16: "p95 >= 0" passed in every one of them). A warning that comes shortly before the
 * incident is still welcome.
 */
type Rule = Extract<DevopsExercise, { kind: 'alert-rule' }>;
const tasks = Object.entries(curriculum.contents).flatMap(([lesson, l]) => (l?.devops?.exercises ?? []).filter((e): e is Rule => e.kind === 'alert-rule').map(e => [`${lesson} ${e.id}`, e, l!.devops!] as [string, Rule, DevopsLessonContent]));
const dashboards = tasks.filter(([, e]) => 'dashboard' in e.plan);
const fill = (series: string, op: string, threshold: string, hold = '0') => ({ series, op, threshold, agg: '', window: '', for: hold });

it('counts the calm steps, and those on which the alert fires', () => {
  const states = ['firing', 'firing', 'inactive', 'pending', 'firing', 'resolved'] as const;
  expect(calmFiring(states, [])).toEqual({ calm: 6, firing: 3 }); expect(calmFiring(states, [{ start: 1, end: 3 }])).toEqual({ calm: 4, firing: 2 }); expect(calmFiring([], [])).toEqual({ calm: 0, firing: 0 });
});
it('more than a quarter of the calm time is too much; without any calm time there is nothing to say', () => {
  expect([[4, 1], [100, 25], [0, 0]].map(([calm, firing]) => ringsWhenCalm({ calm, firing }))).toEqual([false, false, false]); expect([[3, 1], [100, 26], [1, 1]].map(([calm, firing]) => ringsWhenCalm({ calm, firing }))).toEqual([true, true, true]);
});
describe('a rule that is always on', () => {
  it('there are exercises to look at', () => expect(dashboards.map(([name]) => name)).toEqual(expect.arrayContaining(['CICD11 cicd11-x-plan', 'CICD15 cicd15-x-alert', 'KUB12 kub12-x-capacity-rule', 'OPS13 ops13-x-latency', 'OPS13 ops13-x-errors'])));
  it.each(dashboards)('%s refuses it on every series, and says why', (_, e, c) => {
    const d = dashboardById(c, (e.plan as { dashboard: string }).dashboard);
    for (const s of d.series) { const r = checkDevopsAnswer(e, c, fill(s.id, '>=', '0')); expect(r.ok, s.id).toBe(false); expect(r.messages.join(), s.id).toMatch(/沒有事故的 (\d+) 分鐘裡，有 \1 分鐘都在觸發/); }
    expect(checkDevopsAnswer(e, c, referenceAnswer(e, c)).ok).toBe(true);
  });
  it.each(tasks.filter(([, e]) => 'drift' in e.plan))('%s refuses it over the weeks too', (_, e, c) => {
    for (const s of sourcesOf(driftById(c, (e.plan as { drift: string }).drift))) for (const op of ['>=', '<='] as const) { const r = checkDevopsAnswer(e, c, fill(s.id, op, op === '>=' ? '0' : s.id === 'quality' ? '100' : '10'), driftChecks); expect(r.ok, s.id).toBe(false); expect(r.messages.join(), s.id).toMatch(/週裡，有 \d+ 週都在觸發/); }
  });
  it('every alert-rule exercise is one of the two kinds', () => expect(tasks.filter(([, e]) => !('dashboard' in e.plan) && !('drift' in e.plan))).toEqual([]));
  it('a warning some minutes before the incident passes', () => {
    const [, e, c] = tasks.find(([name]) => name.startsWith('KUB12'))!, d = dashboardById(c, (e.plan as { dashboard: string }).dashboard), r = evaluateOn(d, { series: 'cpu', op: '>', threshold: 30, forMinutes: 5 });
    expect(r.intervals[0].start).toBeLessThan(d.incidents![0].start); expect(checkDevopsAnswer(e, c, fill('cpu', '>', '30', '5'))).toMatchObject({ ok: true });
  });
});
