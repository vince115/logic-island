import { describe, expect, it } from 'vitest';
import { deep, deepForks } from './support/deep-python';
import { PYTHON_CHECKS } from './support/python-checks';
import { environmentPrograms } from './support/python-environment';
import { PYTHON_ZEROS } from './support/python-zeros';

/*
 * DL-0b: the deep-learning lessons' programs on the real PyTorch, in the lessons' order. tests/python-deep.test.ts proves
 * the environment, the page's engines and the forks these run in; CI's dl-python job runs the two side by side.
 */
const { here, other } = deepForks();

describe('the lessons\' programs', () => {
  const programs = environmentPrograms('deep');
  it('there are some', () => { expect(programs.length).toBeGreaterThan(0); });
  for (const p of programs) deep(`${p.at}: the printed output, the checks, the same under two hash seeds and on another processor`, async () => {
    for (const [i, { input, output }] of p.runs.entries()) {
      const first = await here().run(p.code, { stdin: input, checks: PYTHON_CHECKS[p.at], zeros: Object.keys(PYTHON_ZEROS[p.at] ?? {}) });
      if (output !== undefined) expect(first.trimEnd(), input).toBe(output.trimEnd());
      if (i === 0) expect(await other().run(p.code, { stdin: input }), input).toBe(first);
    }
  }, 60_000);
});
