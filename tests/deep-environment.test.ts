import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonId } from '@/content/curriculum/schema';
import { PYTHON_ENVIRONMENTS } from '@/content/curriculum/python-environments';
import { DEEP_PARTS, deepPart } from './support/deep-programs';
import { environmentPrograms, lockedVersions, readLock } from './support/python-environment';
import { partProblems } from './support/science-programs';

/*
 * DL-0b (docs/curriculum/DL0B_PYTORCH_CI.md): the parts of the deep-learning environment that need nothing installed, so
 * they run everywhere. PyTorch is the CPU build from its official index, everything else is from PyPI, every file is
 * locked by hash, and none of it reaches the site. tests/python-deep*.test.ts run it, in the dl-python job alone.
 */
const root = join(__dirname, '..'), folder = join(root, 'python/environments/deep');
const read = (file: string) => readFileSync(join(folder, file), 'utf8');
const torchLock = read('torch.txt'), restLock = read('requirements.txt');
const torchVersions = lockedVersions(torchLock), restVersions = lockedVersions(restLock);
const CPU_INDEX = 'https://download.pytorch.org/whl/cpu';

describe('the deep environment', () => {
  it('locks every package to one version and every file to a hash, with no address in the lock', () => {
    for (const [lock, versions] of [[torchLock, torchVersions], [restLock, restVersions]] as const) {
      const entries = lock.split('\n').filter(l => l && !/^\s*#/.test(l) && !/^\s+--hash=/.test(l));
      expect(entries.length).toBe(versions.size);
      for (const l of entries) expect(l).toMatch(/^[a-z0-9][a-z0-9._-]*==\d[\w.]*(?:\+cpu)? \\$/);
      for (const block of lock.split(/^(?=[a-z0-9])/m).slice(1)) expect(block, block.split('\n')[0]).toMatch(/--hash=sha256:[0-9a-f]{64}/);
      // The addresses are in the comments that say how the lock was made, and in the CI job; none is a line pip reads.
      expect(lock.split('\n').filter(l => !l.startsWith('#')).join('\n')).not.toMatch(/--(?:index-url|extra-index-url|find-links|trusted-host)|git\+|https?:/);
    }
  });
  it('is PyTorch\'s CPU build alone in one lock, and what it needs in the other', () => {
    expect([...torchVersions]).toEqual([['torch', '2.15.0+cpu']]);
    expect(restVersions.has('torch')).toBe(false);
    // The owner approved CPU PyTorch for CI (2026-12-15); any other package is a decision of theirs. No CUDA, no Triton.
    expect([...restVersions.keys()].sort()).toEqual(['filelock', 'fsspec', 'jinja2', 'markupsafe', 'mpmath', 'networkx', 'numpy', 'setuptools', 'sympy', 'typing-extensions']);
    expect(torchLock + restLock).not.toMatch(/nvidia|cuda|triton|torchvision|torchaudio/i);
  });
  it('asks for PyTorch from the CPU index and NumPy as the science environment has it, on the same Python', () => {
    const project = read('pyproject.toml');
    expect(/^dependencies = \[(.*)\]$/m.exec(project)?.[1]).toBe('"torch==2.15.0+cpu", "numpy==2.5.5"');
    expect(project).toContain('torch = { index = "pytorch-cpu" }');
    expect(project).toContain(`url = "${CPU_INDEX}"\nexplicit = true`);
    expect(restVersions.get('numpy')).toBe(lockedVersions(readLock('science')).get('numpy'));
    expect(read('.python-version')).toBe(readFileSync(join(root, 'python/environments/science/.python-version'), 'utf8'));
  });
  it('is what the site tells the learner, and only the listed lessons use it', () => {
    const { packages, python, lessons: listed } = PYTHON_ENVIRONMENTS.deep;
    expect(packages.map(p => [p.pip, p.version, p.index])).toEqual([['torch', torchVersions.get('torch')!.replace('+cpu', ''), CPU_INDEX], ['numpy', restVersions.get('numpy'), undefined]]);
    expect(read('.python-version').startsWith(`${python}.`)).toBe(true);
    expect(lessons.filter(l => l.pythonEnvironment === 'deep').map(l => l.lessonId)).toEqual(listed);
    // A lesson that needs a GPU says that nothing here ran it.
    const gpu = listed!.filter(id => { const text = JSON.stringify(curriculum.contents[id as LessonId]!.sections); if (!/\b(cuda|mps)\b/.test(text)) return false; expect(text, id).toContain('沒有執行過'); return true; });
    expect(gpu).toContain('DL08');
  });
  it('stays out of the site: no dependency, nothing the build runs', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<string, Record<string, string>>;
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).join(' ')).not.toMatch(/torch|onnx|tensorflow/i);
    expect(Object.values(pkg.scripts).join(' ')).not.toMatch(/python|pip /);
    const deploy = readFileSync(join(root, '.github/workflows/deploy.yml'), 'utf8');
    expect(deploy).not.toMatch(/setup-python|pip install|environments\/deep/);
  });
});

/** The files of the dl-python job's three groups, two in each. */
const DEEP_FILES = ['tests/python-deep.test.ts', 'tests/python-deep-order.test.ts', 'tests/python-deep-lessons-1.test.ts', 'tests/python-deep-lessons-2.test.ts', 'tests/python-deep-lessons-3.test.ts', 'tests/python-deep-lessons-4.test.ts'];

describe('the dl-python job', () => {
  const workflow = readFileSync(join(root, '.github/workflows/trials-ci.yml'), 'utf8');
  const jobs = new Map(workflow.slice(workflow.indexOf('\njobs:\n') + 7).split(/^(?= {2}[\w-]+:\n)/m).flatMap(b => { const m = /^ {2}([\w-]+):\n/.exec(b); return m ? [[m[1], b] as const] : []; }));
  const job = jobs.get('dl-python') ?? '';
  it('installs PyTorch alone from the CPU index, the rest from PyPI, by hash, and checks them together', () => {
    expect(job).toMatch(/^ {4}timeout-minutes: 15$/m);
    expect(job).toContain('python-version-file: python/environments/deep/.python-version');
    expect(job).toMatch(new RegExp(`pip install [^\\n]*--index-url ${CPU_INDEX.replace(/[./]/g, '\\$&')} --no-deps --require-hashes --only-binary :all: -r python/environments/deep/torch\\.txt\\n`));
    expect(job).toMatch(/pip install [^\n]*--no-deps --require-hashes --only-binary :all: -r python\/environments\/deep\/requirements\.txt\n/);
    expect(job.match(/pip install/g)).toHaveLength(2);
    expect(job.match(/--index-url/g)).toHaveLength(1);
    expect(job).toContain('-m pip check');
    expect(job).not.toMatch(/pnpm build|next build/);
  });
  it('runs the deep tests and nothing else, after a check that this is PyTorch for the processor alone', () => {
    expect(job).toContain('torch.version.cuda is None');
    expect(job).toContain('run: LOGIC_ISLAND_DEEP_PYTHON="$RUNNER_TEMP/deep/bin/python" pnpm exec vitest run ${{ matrix.files }} --maxWorkers=2\n');
  });
  it('in three fixed groups, each file in one of them, and none may fail, stop another or be left out quietly', () => {
    // The whole of `strategy`: no exclude, no max-parallel, nothing worked out while it runs. `needs` reports success when the groups that ran did; that none is missing, gates asks by name (tests/ci-gates.test.ts).
    expect(/^ {4}strategy:\n((?: {6}.*\n)+)/m.exec(job)?.[1]).toBe(`      fail-fast: false
      matrix:
        include:
          - group: engines
            files: ${DEEP_FILES[0]} ${DEEP_FILES[1]}
          - group: lessons-1
            files: ${DEEP_FILES[2]} ${DEEP_FILES[3]}
          - group: lessons-2
            files: ${DEEP_FILES[4]} ${DEEP_FILES[5]}
`);
    // Each file in one group, once; and the full run leaves out these and no other file of the kind.
    expect([...job.matchAll(/^ {12}files: (.+)$/gm)].flatMap(m => m[1].split(' '))).toEqual(DEEP_FILES);
    expect([...(jobs.get('unit') ?? '').matchAll(/--exclude (tests\/python-deep\S*)/g)].map(m => m[1]).sort()).toEqual([...DEEP_FILES].sort());
    expect(job).not.toMatch(/continue-on-error|^ {4}if:/m);
    expect(job.match(/matrix\.\w+/g)).toEqual(['matrix.files', 'matrix.group']);
  });
  it('is the only job that installs it, and the full suite leaves its tests to it', () => {
    for (const [id, text] of jobs) if (id !== 'dl-python') expect(text, id).not.toMatch(/environments\/deep|LOGIC_ISLAND_DEEP_PYTHON/);
    for (const file of DEEP_FILES) expect(jobs.get('unit')).toContain(`--exclude ${file} `);
  });
  it('only those six run PyTorch, and between them every lesson\'s program and everything else once', () => {
    const read = (file: string) => readFileSync(join(__dirname, file), 'utf8'), asks = (text: string) => /from '\.\/support\/deep-(?:python|programs)'/.test(text) || text.includes('LOGIC_ISLAND_DEEP_PYTHON');
    const users = readdirSync(__dirname).filter(f => /\.test\.tsx?$/.test(f) && asks(read(f)));
    expect(users.sort()).toEqual(['deep-environment.test.ts', ...DEEP_FILES.map(f => f.slice('tests/'.length))].sort());
    // The parts are every program of the environment, each once, whichever file they go to; the third file takes the examples backwards.
    const all = environmentPrograms('deep').map(p => p.at), parts = Array.from({ length: DEEP_PARTS }, (_, i) => deepPart(all, i + 1));
    expect(new Set(all).size).toBe(all.length); expect(partProblems(all, parts)).toEqual([]); expect(partProblems(all, parts.slice(1))).toHaveLength(parts[0].length);
    // The same list straight from the lessons' content, not by way of the function that also registers the tests: a new lesson has to be in it.
    const written = lessons.filter(l => l.pythonEnvironment === 'deep').flatMap(l => { const c = curriculum.contents[l.lessonId]!; return [...c.examples, ...c.exercises].map(x => `${l.lessonId} ${x.id}`); });
    expect([...parts.flat()].sort()).toEqual([...written].sort());
    expect(DEEP_FILES.filter(f => f.includes('-lessons-'))).toEqual(parts.map((_, i) => `tests/python-deep-lessons-${i + 1}.test.ts`)); expect(Math.min(...parts.map(p => p.length))).toBeGreaterThan(0);
    parts.forEach((_, i) => { const text = read(`python-deep-lessons-${i + 1}.test.ts`); expect(text.match(/describeDeepPrograms\((\d+)\)/g)).toEqual([`describeDeepPrograms(${i + 1})`]); expect(text).not.toMatch(/\.(?:skip|only|todo)/); });
    expect(read('python-deep-order.test.ts')).toContain("environmentPrograms('deep').filter(p => p.example).reverse()"); expect(read('python-deep.test.ts')).not.toContain('for (const p of programs');
  });
});
