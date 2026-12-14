import { describe, expect, it } from 'vitest';
import { PYTHON_CHECKS } from './python-checks';
import { environmentPrograms, interpreter, OTHER_PROCESSOR, runPythonProgram } from './python-environment';
import { PYTHON_ZEROS } from './python-zeros';

/*
 * PY1, 2026-12-12: the scientific Python lessons' programs, shared out over tests/python-programs-N.test.ts so that the
 * ml-python job uses its four CPUs (docs/curriculum/ML1C_PYTHON_CI_TIME.md). Each program runs on one thread whatever
 * runs beside it (support/python-environment.ts). tests/python-environment.test.tsx proves that the parts are the
 * whole, each program once.
 */
const python = interpreter('science');
/** With CI set and no interpreter these fail; on a machine without the environment they are skipped (Not Executed). */
export const science = it.skipIf(!python && !process.env.CI);
export const runScience = (code: string, options: Omit<Parameters<typeof runPythonProgram>[1], 'python'> = {}) => {
  if (!python) throw new Error('LOGIC_ISLAND_SCIENCE_PYTHON is not set: the science environment is not installed');
  return runPythonProgram(code, { ...options, python });
};
/** libsvm's other paths for a program with an SVC (support/python-probe.py). */
export const LIBSVM = ['shuffle', 'exact'] as const;
export const libsvm = (mode: string) => ({ zeros: [], env: { LOGIC_ISLAND_LIBSVM: mode } });

export const PROGRAM_PARTS = 3;
/** Part 1..PROGRAM_PARTS of a list, dealt out in turn: a lesson's slow programs go to different files. */
export const programPart = <T,>(all: readonly T[], part: number): T[] => all.filter((_, i) => i % PROGRAM_PARTS === part - 1);
/** What is wrong with the parts of a list: anything left out, or there more than once. */
export function partProblems(all: readonly string[], parts: readonly (readonly string[])[]): string[] {
  const times = new Map<string, number>();
  for (const at of parts.flat()) times.set(at, (times.get(at) ?? 0) + 1);
  return [...all.filter(at => !times.has(at)).map(at => `${at}: in no part`), ...[...times].filter(([, n]) => n > 1).map(([at, n]) => `${at}: ${n} times`),
    ...[...times.keys()].filter(at => !all.includes(at)).map(at => `${at}: not a program`)];
}

/** The tests of one part: printed output, checks, every sample and test, twice under different hash seeds. */
export function describePrograms(part: number) {
  describe('the lessons\' programs', () => {
    const programs = environmentPrograms('science');
    if (part === 1) it.runIf(programs.length === 0)('there is none yet: the first comes with ML02', () => { expect(Object.keys(PYTHON_CHECKS)).toEqual([]); });
    for (const p of programPart(programs, part)) science(`${p.at}: the printed output, the checks, the same under two hash seeds and on another processor`, () => {
      for (const [i, { input, output }] of p.runs.entries()) {
        const first = runScience(p.code, { stdin: input, seed: '0', checks: PYTHON_CHECKS[p.at], zeros: Object.keys(PYTHON_ZEROS[p.at] ?? {}) });
        if (output !== undefined) expect(first.trimEnd(), input).toBe(output.trimEnd());
        if (i === 0) expect(runScience(p.code, { stdin: input, seed: '1', env: OTHER_PROCESSOR }), input).toBe(first);
        if (/\bSVC\(/.test(p.code)) for (const mode of LIBSVM) expect(runScience(p.code, { stdin: input, ...libsvm(mode), zeros: Object.keys(PYTHON_ZEROS[p.at] ?? {}) }), `${mode}: ${input}`).toBe(first);
      }
    }, 60_000);
  });
}
