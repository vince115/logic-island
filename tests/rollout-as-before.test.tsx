import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RolloutSimulatorView } from '@/components/curriculum/rollout-simulator';
import { getContent, lessons } from '@/content/curriculum';
import { checkDevopsAnswer, referenceAnswer } from '@/lib/devops/check';
import { simulateRollout, type RolloutScenario, type Strategy } from '@/lib/devops/rollout';

/*
 * OPS06 gives the rollout simulator a shadow before the strategy (D2a). A lesson without one must not notice: what the
 * simulator computes, what its page shows and what its exercises take as right are compared with what main 7f70e31c
 * really gave, before any of it was changed. The file was written there (ROLLOUT_BASELINE=write), never by a later engine.
 */
const FILE = 'tests/fixtures/rollout-main-7f70e31c.json', digest = (x: unknown) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 16);
const STRATEGIES: Strategy[] = [{ kind: 'recreate' }, { kind: 'rolling', maxSurge: 1, maxUnavailable: 0 }, { kind: 'rolling', maxSurge: '25%', maxUnavailable: 1 }, { kind: 'blue-green', verifyMinutes: 2, keepBlueMinutes: 4 },
  { kind: 'canary', steps: [{ weight: 10, holdMinutes: 3 }, { weight: 50, holdMinutes: 4 }, { weight: 100, holdMinutes: 3 }] }];
// A style sheet's class names are the bundler's, and useId's ids say where in the tree a part is: neither is the page's.
// The ids are numbered as they come, so that a label which named another field would still be noticed.
const page = (html: string) => { const ids: string[] = []; return html.replace(/ class="[^"]*"/g, '').replace(/_R_\w*?_(?![a-z0-9])/g, id => `id${ids.includes(id) ? ids.indexOf(id) : ids.push(id) - 1}`); };

function now() {
  const found: Record<string, unknown> = {};
  for (const l of lessons) {
    const devops = getContent(l.lessonId)?.devops; if (!devops?.rollouts?.length) continue;
    for (const r of devops.rollouts) {
      const own: RolloutScenario = r.scenario, open = { ...own }; delete open.gate;
      found[`${l.lessonId} ${r.id}`] = { outcome: simulateRollout(own).outcome, totals: simulateRollout(own).totals,
        minutes: digest([own, open].flatMap(s => [s.strategy, ...STRATEGIES].map(strategy => simulateRollout({ ...s, strategy })))), page: digest(page(renderToStaticMarkup(<RolloutSimulatorView explorer={r}/>))) };
    }
    for (const e of devops.exercises ?? []) { const answer = referenceAnswer(e, devops); found[`${l.lessonId} ${e.id}`] = { answer, taken: checkDevopsAnswer(e, devops, answer) }; }
  }
  return found;
}

it('every lesson with a rollout, its simulator and its exercises are as main 7f70e31c had them', () => {
  const found = now();
  if (process.env.ROLLOUT_BASELINE === 'write' && !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(found, null, 1) + '\n');
  const before = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown>;
  expect([...new Set(Object.keys(before).map(k => k.split(' ')[0]))]).toEqual(['CICD10', 'CICD13', 'CICD15']);
  for (const [k, was] of Object.entries(before)) expect(found[k], k).toEqual(was);
});
