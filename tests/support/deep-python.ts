import { afterAll, beforeAll, it } from 'vitest';
import { OTHER_TORCH_PROCESSOR } from './python-environment';
import { PythonFork } from './python-fork';

/*
 * DL-0b (docs/curriculum/DL0B_PYTORCH_CI.md): what the test files that run PyTorch share. Only CI's dl-python job installs
 * it, and runs each of the files in a part of its own; with CI set and no interpreter every test fails, and on a machine
 * without the environment they are skipped (Not Executed).
 */
export const python = process.env.LOGIC_ISLAND_DEEP_PYTHON || undefined;
export const deep = it.skipIf(!python && !process.env.CI);
/** DL-4b: importing torch was most of the job's time, so a file imports it twice, once for each processor, and every program is a fork. */
export const OTHER = { seed: '1', env: OTHER_TORCH_PROCESSOR };
/** Opens both before the file's tests and closes them after; asked for without the environment, they throw. */
export function deepForks(): { here: () => PythonFork; other: () => PythonFork } {
  let here: PythonFork | undefined, other: PythonFork | undefined;
  beforeAll(() => { if (python) { here = new PythonFork(python, ['torch']); other = new PythonFork(python, ['torch'], OTHER); } });
  afterAll(async () => { await here?.close(); await other?.close(); });
  const installed = (fork: PythonFork | undefined) => {
    if (!fork) throw new Error('LOGIC_ISLAND_DEEP_PYTHON is not set: the deep environment is not installed');
    return fork;
  };
  return { here: () => installed(here), other: () => installed(other) };
}
