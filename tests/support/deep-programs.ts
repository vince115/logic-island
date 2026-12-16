import { describe, expect, it } from 'vitest';
import { deep, deepForks } from './deep-python';
import { PYTHON_CHECKS } from './python-checks';
import { environmentPrograms } from './python-environment';
import { PYTHON_ZEROS } from './python-zeros';

/*
 * DL-0b: the deep-learning lessons' programs on the real PyTorch, in the lessons' order. DL-6a: shared out over
 * tests/python-deep-lessons-N.test.ts, which CI's dl-python job runs two and two, side by side on two machines (DL-6d). tests/python-deep.test.ts proves the
 * environment, the page's engines and the forks these run in; tests/deep-environment.test.ts that the parts are the
 * whole, each program once.
 */
export const DEEP_PARTS = 4;
/** Part 1..DEEP_PARTS of a list, dealt out in turn: a lesson's slow programs go to different files. */
export const deepPart = <T,>(all: readonly T[], part: number): T[] => all.filter((_, i) => i % DEEP_PARTS === part - 1);

/** The tests of one part: printed output, checks, every sample and test, twice under different hash seeds and processors. */
export function describeDeepPrograms(part: number) {
  const { here, other } = deepForks();
  describe('the lessons\' programs', () => {
    const programs = deepPart(environmentPrograms('deep'), part);
    it('there are some', () => { expect(programs.length).toBeGreaterThan(0); });
    for (const p of programs) deep(`${p.at}: the printed output, the checks, the same under two hash seeds and on another processor`, async () => {
      for (const [i, { input, output }] of p.runs.entries()) {
        const first = await here().run(p.code, { stdin: input, checks: PYTHON_CHECKS[p.at], zeros: Object.keys(PYTHON_ZEROS[p.at] ?? {}) });
        if (output !== undefined) expect(first.trimEnd(), input).toBe(output.trimEnd());
        if (i === 0) expect(await other().run(p.code, { stdin: input }), input).toBe(first);
      }
    }, 60_000);
  });
}
