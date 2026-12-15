import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PythonEnvironmentNotice, PythonExampleLabel, PythonExerciseNotice } from '@/components/curriculum/python-environment';
import { curriculum, lessons } from '@/content/curriculum';
import { installCommands, PYTHON_ENVIRONMENT_IDS, PYTHON_ENVIRONMENTS } from '@/content/curriculum/python-environments';
import { validateCurriculum, type LessonMeta } from '@/content/curriculum/schema';
import { PYTHON_CHECKS } from './support/python-checks';
import { PYTHON_ZEROS } from './support/python-zeros';
import { environmentFolder, environmentPrograms, importedModules, lockedVersions, negativeZeros, OTHER_PROCESSOR, pinnedPython, programProblems, readLock, runPythonProgram, standardLibrary } from './support/python-environment';
import { partProblems, PROGRAM_PARTS, programPart } from './support/science-programs';

/*
 * PY1 (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): the parts that need no installed package, so they run everywhere: the
 * lock is exact and hashed, what the site says matches it, nothing of it reaches the site's dependencies, and lessons
 * import only what their environment has. The programs themselves run in tests/python-programs-N.test.ts.
 */
const root = join(__dirname, '..');
/** What the ml-python job runs, four at a time (docs/curriculum/ML1C_PYTHON_CI_TIME.md). */
const PART_FILES = Array.from({ length: PROGRAM_PARTS }, (_, i) => `tests/python-programs-${i + 1}.test.ts`), SCIENCE_FILES = ['tests/python-science.test.ts', ...PART_FILES];

// The deep environment's two locks are read in tests/deep-environment.test.ts.
describe.each(['science'] as const)('the %s environment', id => {
  const lock = readLock(id), versions = lockedVersions(lock), environment = PYTHON_ENVIRONMENTS[id];
  it('locks every package to one version and every file to a hash', () => {
    const entries = lock.split('\n').filter(l => l && !/^\s*#/.test(l) && !/^\s+--hash=/.test(l));
    expect(entries.length).toBe(versions.size);
    for (const l of entries) expect(l).toMatch(/^[a-z0-9][a-z0-9._-]*==\d[\w.]* \\$/);
    for (const block of lock.split(/^(?=[a-z0-9])/m).slice(1)) expect(block, block.split('\n')[0]).toMatch(/--hash=sha256:[0-9a-f]{64}/);
    expect(lock).not.toMatch(/--(?:index-url|extra-index-url|find-links|trusted-host)|git\+|https?:/);
  });
  it('is what the site tells the learner', () => {
    for (const p of environment.packages) expect(versions.get(p.pip), p.name).toBe(p.version);
    expect(pinnedPython(id)).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pinnedPython(id).startsWith(`${environment.python}.`)).toBe(true);
    const asked = readFileSync(join(environmentFolder(id), 'requirements.in'), 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
    expect(asked).toEqual(environment.packages.map(p => p.pip));
  });
  it('holds only the approved packages and what they need', () => {
    // The owner approved NumPy, pandas and scikit-learn for CI (2026-12-11); any other package is a decision of theirs.
    expect([...versions.keys()].sort()).toEqual(['cloudpickle', 'joblib', 'narwhals', 'numpy', 'pandas', 'python-dateutil', 'scikit-learn', 'scipy', 'threadpoolctl', 'tzdata']);
  });
  it('stays out of the site: no dependency, no mention in what the build runs', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<string, Record<string, string>>;
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).join(' ');
    expect(names).not.toMatch(/pyodide|numpy|pandas|scikit/i);
    expect(Object.values(pkg.scripts).join(' ')).not.toMatch(/python|pip /);
  });
});

describe.each(PYTHON_ENVIRONMENT_IDS)('the lessons of the %s environment', id => {
  it('every program of its lessons imports only that, and would print the same tomorrow', () => {
    const stdlib = standardLibrary();
    if (!stdlib) return;
    for (const p of environmentPrograms(id)) expect(programProblems(p.code, id, stdlib), p.at).toEqual([]);
  });
  it('every example of its lessons has checks, and no check is left over', () => {
    const examples = environmentPrograms(id).filter(p => p.example).map(p => p.at), everywhere = PYTHON_ENVIRONMENT_IDS.flatMap(environmentPrograms).filter(p => p.example).map(p => p.at);
    expect(Object.keys(PYTHON_CHECKS).filter(k => !everywhere.includes(k))).toEqual([]);
    for (const at of examples) expect(PYTHON_CHECKS[at] ?? '', at).toMatch(/^\s*assert /m);
  });
  it('no output of its lessons has a negative zero, and every zero that is allowed has a program and a reason', () => {
    const programs = environmentPrograms(id), everywhere = PYTHON_ENVIRONMENT_IDS.flatMap(environmentPrograms);
    for (const p of programs) for (const r of p.runs) expect(negativeZeros(r.output ?? ''), p.at).toEqual([]);
    expect(Object.keys(PYTHON_ZEROS).filter(k => !everywhere.some(p => p.at === k))).toEqual([]);
    for (const [at, zeros] of Object.entries(PYTHON_ZEROS)) for (const why of Object.values(zeros)) expect(why.length, at).toBeGreaterThan(10);
  });
});

describe('the static checks', () => {
  const stdlib = new Set(['math', 'collections', 'random']);
  it('read the imports of a program', () => {
    expect(importedModules('import numpy as np, math\nfrom sklearn.linear_model import Ridge\nimport os.path  # x\nx = "import torch"')).toEqual(['numpy', 'math', 'sklearn', 'os']);
  });
  it('refuse a package the environment does not have, and an output that would change', () => {
    expect(programProblems('import torch', 'science', stdlib)).toEqual(['imports torch, which the science environment does not offer']);
    expect(programProblems('import numpy as np\nrng = np.random.default_rng(7)', 'science', stdlib)).toEqual([]);
    expect(programProblems('import numpy as np\nnp.random.seed(0)\nrng = np.random.default_rng()', 'science', stdlib)).toHaveLength(2);
    expect(programProblems('from sklearn.datasets import fetch_openml\nX = fetch_openml("x")', 'science', stdlib)).toEqual(['a dataset from the network']);
    expect(programProblems('import torch\nfrom torch import nn', 'deep', stdlib)).toEqual([]);
    expect(programProblems('import pandas', 'deep', stdlib)).toEqual(['imports pandas, which the deep environment does not offer']);
    for (const line of ['x = torch.randn(3)', 'x = torch.randperm(3)', 'net = torch.nn.Linear(2, 1)']) {
      expect(programProblems(`import torch\n${line}`, 'deep', stdlib), line).toEqual(['PyTorch\'s random state without torch.manual_seed(seed)']);
      expect(programProblems(`import torch\ntorch.manual_seed(1)\n${line}`, 'deep', stdlib), line).toEqual([]);
    }
    expect(programProblems('import torch\nx = torch.zeros(2).to("cuda")', 'deep', stdlib)).toEqual(['a GPU, which CI does not have']);
  });
});

describe('a negative zero in a stated output', () => {
  it('is found, and nothing that only looks like one', () => {
    expect(negativeZeros('r -0.000\n-0 x\n−0.00')).toEqual(['-0.000', '-0', '−0.00']);
    expect(negativeZeros('-0.011 0.000 1-0 -0.5 x-0.0 -05 [-0.0]')).toEqual(['-0.0']);
  });
});

describe('a lesson that names an environment', () => {
  const swap = (patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, contents: {}, lessons: lessons.map(l => l.lessonId === 'AIF04' ? { ...l, ...patch } : l) }).filter(p => p.startsWith('AIF04')).join('\n');
  it('is a python-code lesson, and the environment exists', () => {
    expect(swap({ pythonEnvironment: 'science' })).not.toMatch(/environment/);
    expect(swap({ pythonEnvironment: 'deep' })).toMatch(/AIF04: is not one of the lessons of the deep environment/);
    expect(swap({ pythonEnvironment: 'torch' as never })).toMatch(/AIF04: unknown Python environment torch/);
    expect(swap({ pythonEnvironment: 'science', capabilities: ['terminal'], supportedLanguages: [] })).toMatch(/AIF04: only a python-code lesson names a Python environment/);
  });
  it('is never one of the lessons that keep to the standard library', () => {
    // GEN-3: GEN08 compares whole tables of vectors, so it uses NumPy and pandas.
    expect(lessons.find(l => l.lessonId === 'GEN08')!.pythonEnvironment).toBe('science');
    for (const l of lessons.filter(l => ['ai-foundations', 'generative-ai', 'ai-engineering'].includes(l.islandId) && l.lessonId !== 'GEN08')) expect(l.pythonEnvironment, l.lessonId).toBeUndefined();
  });
  it('tells the four kinds apart: the browser, the examples, what CI ran, the learner\'s own computer', () => {
    const page = renderToStaticMarkup(<><PythonEnvironmentNotice id="science"/><PythonExampleLabel id="science"/><PythonExerciseNotice id="science"/></>);
    for (const words of ['瀏覽器互動', 'Python 範例', 'CI 驗證', '本機練習', '這個網站不能執行 Python', ...installCommands('science')]) expect(page).toContain(words);
    expect(installCommands('science')).toEqual(['python -m pip install numpy==2.5.5 pandas==3.1.1 scikit-learn==1.9.1']);
    // PyTorch for the processor alone comes from its own index, so it is a command of its own.
    expect(installCommands('deep')).toEqual(['python -m pip install torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu', 'python -m pip install numpy==2.5.5']);
    const deep = renderToStaticMarkup(<><PythonExampleLabel id="deep"/><PythonExerciseNotice id="deep"/></>);
    for (const words of ['PyTorch 2.15.0、NumPy 2.5.5', ...installCommands('deep').map(c => `<code>${c}</code>`)]) expect(deep).toContain(words);
  });
});

describe('the CI job', () => {
  const workflow = readFileSync(join(root, '.github/workflows/trials-ci.yml'), 'utf8'), [, verify, rest] = workflow.split(/^ {2}(?:verify|ml-python):\n/m), job = rest.split(/^ {2}[\w-]+:\n/m)[0];
  it('installs the locked files alone, by hash, in their own environment, and runs the programs there', () => {
    expect(job).toContain('python-version-file: python/environments/science/.python-version');
    expect(job).toMatch(/pip install [^\n]*--no-deps --require-hashes --only-binary :all: -r python\/environments\/science\/requirements\.txt\n/);
    // One here; the dl-python job has two of its own (tests/deep-environment.test.ts). No other job installs a package.
    expect(job.match(/pip install/g)).toHaveLength(1);
    expect(workflow.match(/pip install/g)).toHaveLength(3);
    expect(job).toContain('run: LOGIC_ISLAND_SCIENCE_PYTHON="$RUNNER_TEMP/science/bin/python" pnpm exec vitest run ' + SCIENCE_FILES.join(' ') + ' --maxWorkers=4\n');
    expect(job).not.toMatch(/pnpm build|next build/);
  });
  it('is the only place they run: the full suite leaves them to it', () => {
    for (const file of SCIENCE_FILES) expect(verify).toContain(`--exclude ${file} `);
    expect(verify).not.toMatch(/LOGIC_ISLAND_SCIENCE_PYTHON|setup-python/);
  });
});

describe('the programs, shared out over the part files', () => {
  it('each program is told to use one thread, whatever the machine or this process says', () => {
    const before = { ...process.env }, show = 'import os\nprint(os.environ.get("OMP_NUM_THREADS"), os.environ.get("OPENBLAS_NUM_THREADS"))';
    try {
      process.env.OMP_NUM_THREADS = process.env.OPENBLAS_NUM_THREADS = '8';
      expect(runPythonProgram(show, { python: 'python3' })).toBe('1 1\n');
      expect(runPythonProgram(show, { python: 'python3', env: OTHER_PROCESSOR })).toBe('1 1\n');
    } finally { for (const k of ['OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS']) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; }
  });
  const all = environmentPrograms('science').map(p => p.at), parts = Array.from({ length: PROGRAM_PARTS }, (_, i) => programPart(all, i + 1));
  it('are all there, each in one part', () => {
    expect(all.length).toBeGreaterThan(100);
    expect(new Set(all).size).toBe(all.length);
    expect(partProblems(all, parts)).toEqual([]);
    for (const part of parts) expect(Math.abs(part.length - all.length / PROGRAM_PARTS)).toBeLessThan(1);
  });
  it('one left out, one there twice and one nobody knows are noticed', () => {
    const [first, ...others] = parts, at = first[0];
    expect(partProblems(all, [first.slice(1), ...others])).toEqual([`${at}: in no part`]);
    expect(partProblems(all, [first, [...others[0], at], ...others.slice(1)])).toEqual([`${at}: 2 times`]);
    expect(partProblems(all, [[...first, 'ML99 x'], ...others])).toEqual(['ML99 x: not a program']);
    expect(partProblems(all, parts.slice(1))).toHaveLength(first.length);
    expect(partProblems(all, [first, first, ...others.slice(1)])).toHaveLength(first.length + others[0].length);
  });
  it('each part has its own file, and the file runs that part and nothing else', () => {
    expect(readdirSync(__dirname).filter(f => /^python-programs/.test(f)).map(f => `tests/${f}`).sort()).toEqual(PART_FILES);
    PART_FILES.forEach((file, i) => {
      const code = readFileSync(join(root, file), 'utf8').replace(/^\/\/.*\n/gm, '').trim();
      expect(code, file).toBe(`import { describePrograms } from './support/science-programs';\n\ndescribePrograms(${i + 1});`);
    });
  });
});
