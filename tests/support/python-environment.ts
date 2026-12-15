import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { curriculum, lessons } from '@/content/curriculum';
import { PYTHON_ENVIRONMENTS, type PythonEnvironmentId } from '@/content/curriculum/python-environments';
import { PROGRAM_TIMEOUT_MS, runProcess } from './run-program';

/*
 * PY1 (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): how the tests run a lesson's Python in an environment of installed
 * packages. The interpreter is the environment's own, named by a variable; with CI set, its absence is a failure (the
 * CI job that installs it is the only place these tests run), and anywhere else the programs are skipped.
 */
export const environmentFolder = (id: PythonEnvironmentId) => join(__dirname, '../../python/environments', id);
export const INTERPRETER_VARIABLE: Record<PythonEnvironmentId, string> = { science: 'LOGIC_ISLAND_SCIENCE_PYTHON', deep: 'LOGIC_ISLAND_DEEP_PYTHON' };
export const interpreter = (id: PythonEnvironmentId) => process.env[INTERPRETER_VARIABLE[id]] || undefined;
/** The versions the lock names, by distribution. */
export function lockedVersions(text: string): Map<string, string> {
  return new Map([...text.matchAll(/^([a-z0-9][a-z0-9._-]*)==(\S+) \\$/gim)].map(m => [m[1].toLowerCase(), m[2]]));
}
export const readLock = (id: PythonEnvironmentId) => readFileSync(join(environmentFolder(id), 'requirements.txt'), 'utf8');
export const pinnedPython = (id: PythonEnvironmentId) => readFileSync(join(environmentFolder(id), '.python-version'), 'utf8').trim();

/** Runs a program and fails when it prints a number another computer could print differently; then the checks, as DRIVER does. */
const PROBE = join(__dirname, 'python-probe.py');
/**
 * Another processor, as far as one machine can show it: OpenBLAS (NumPy's and SciPy's sums, on Linux) takes the code it
 * would take on a processor without AVX. Elsewhere, such as NumPy on macOS, the variable does nothing.
 */
export const OTHER_PROCESSOR = { OPENBLAS_CORETYPE: 'Nehalem' };
/** The same for PyTorch, whose CPU build has its own kernels, MKL and oneDNN. */
export const OTHER_TORCH_PROCESSOR = { ...OTHER_PROCESSOR, ATEN_CPU_CAPABILITY: 'default', MKL_ENABLE_INSTRUCTIONS: 'SSE4_2', ONEDNN_MAX_CPU_ISA: 'SSE41' };
/** Runs the program as a script, then the checks with the program's own variables in scope. */
const DRIVER = 'import runpy, sys\nscope = runpy.run_path(sys.argv[1], run_name="__main__")\nif len(sys.argv) > 2:\n    exec(compile(open(sys.argv[2], encoding="utf-8").read(), "checks.py", "exec"), scope)\n';
/** `zeros`: run under the probe, with the expressions that may print a 0. `env`: variables to add. */
export interface PythonRun { stdin?: string; seed?: string; checks?: string; zeros?: readonly string[]; env?: Record<string, string>; python: string }
/** One thread (so that sums come out the same everywhere), and UTF-8 whatever the machine's language. */
export const PROGRAM_ENVIRONMENT = { PYTHONUTF8: '1', OMP_NUM_THREADS: '1', OPENBLAS_NUM_THREADS: '1' };
/** Writes the program into its folder; what Python is given to run it: under the probe when `zeros` is there. */
export function programArguments(dir: string, code: string, { checks, zeros }: Pick<PythonRun, 'checks' | 'zeros'>): string[] {
  writeFileSync(join(dir, 'driver.py'), DRIVER);
  writeFileSync(join(dir, 'main.py'), code);
  if (checks) writeFileSync(join(dir, 'checks.py'), checks);
  return [...zeros ? [PROBE, join(dir, 'main.py'), JSON.stringify(zeros)] : [join(dir, 'driver.py'), join(dir, 'main.py')], ...checks ? [join(dir, 'checks.py')] : []];
}
/**
 * One program, in a folder of its own. Every warning is an error: a lesson teaches nothing deprecated, and no model that
 * failed to converge. support/python-fork.ts does the same for many programs that import the same slow packages.
 */
export function runPythonProgram(code: string, { stdin = '', seed = '0', checks, zeros, env, python }: PythonRun): string {
  const dir = mkdtempSync(join(tmpdir(), 'logic-island-py-env-'));
  try {
    return runProcess(python, ['-W', 'error', ...programArguments(dir, code, { checks, zeros })], stdin, PROGRAM_TIMEOUT_MS, { PYTHONHASHSEED: seed, ...PROGRAM_ENVIRONMENT, ...env }).stdout;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** The top-level modules a program imports. */
export const importedModules = (code: string): string[] => [...new Set([...code.matchAll(/^\s*(?:from\s+([\w.]+)\s+import|import\s+([^\n#]+))/gm)]
  .flatMap(m => m[1] ? [m[1]] : m[2].split(',')).map(m => m.trim().split(/\s+as\s+/)[0].split('.')[0]).filter(Boolean))];

/** Random numbers without a seed, data from the network: what makes a program's output another one next time. */
const UNREPEATABLE: [RegExp, string][] = [
  [/default_rng\(\s*\)/, 'default_rng() without a seed'],
  [/\bnp\.random\.(?!default_rng|Generator)\w+/, 'NumPy\'s global random state (use np.random.default_rng(seed))'],
  [/\bfetch_\w+\(/, 'a dataset from the network'],
  [/\b(?:urllib|requests|httpx|socket)\b/, 'the network'],
  [/\b(?:time|perf_counter|datetime\.now)\(/, 'the clock'],
  [/^(?![\s\S]*\btorch\.manual_seed\()[\s\S]*\btorch\.(?:rand\w*|normal|bernoulli|multinomial|nn\.(?:Linear|Bilinear|Conv\w*|Embedding|RNN|LSTM|GRU|Dropout\w*|MultiheadAttention|Transformer\w*))\(/, 'PyTorch\'s random state without torch.manual_seed(seed)'],
  [/\b(?:cuda|mps|accelerator)\b/, 'a GPU, which CI does not have'],
];
export function unrepeatable(code: string): string[] { return UNREPEATABLE.filter(([re]) => re.test(code)).map(([, why]) => why); }

/** The static problems of a lesson's program: modules its environment does not have, outputs that would not repeat. */
export function programProblems(code: string, id: PythonEnvironmentId, stdlib: ReadonlySet<string>): string[] {
  const modules = new Set(PYTHON_ENVIRONMENTS[id].packages.map(p => p.module));
  return [...importedModules(code).filter(m => !stdlib.has(m) && !modules.has(m)).map(m => `imports ${m}, which the ${id} environment does not offer`), ...unrepeatable(code)];
}

export interface EnvironmentProgram { at: string; code: string; runs: { input: string; output?: string }[]; example: boolean }
/** Every program of the lessons written for an environment: each example, each solution on its samples and tests, each starter. */
export function environmentPrograms(id: PythonEnvironmentId): EnvironmentProgram[] {
  return lessons.filter(l => l.pythonEnvironment === id).flatMap(l => {
    const c = curriculum.contents[l.lessonId]!;
    return [...c.examples.map(e => ({ at: `${l.lessonId} ${e.id}`, code: e.code.Python!, runs: [{ input: e.stdin ?? '', output: e.output }], example: true })),
      ...c.exercises.flatMap(x => [{ at: `${l.lessonId} ${x.id}`, code: x.solution.Python!, runs: [...x.samples, ...x.tests].map(t => ({ input: t.input, output: t.output })), example: false },
        ...x.starter ? [{ at: `${l.lessonId} ${x.id} starter`, code: x.starter.Python!, runs: [{ input: x.samples[0].input }], example: false }] : []])];
  });
}
/** A stated output with a negative zero: -0, -0.00. What it was computed from is 0, or too small for the decimals shown. */
export const negativeZeros = (output: string): string[] => output.match(/(?<![\w.])[-−]0(?:\.0+)?(?![\w.])/g) ?? [];
/** The modules of the standard library of whichever python3 this machine has. */
export function standardLibrary(): Set<string> | undefined {
  const r = spawnSync('python3', ['-c', 'import sys; print("\\n".join(sys.stdlib_module_names))'], { encoding: 'utf8' });
  return r.status === 0 ? new Set(r.stdout.split('\n').filter(Boolean)) : undefined;
}
