import { describe, expect, it } from 'vitest';
import { PYTHON_ENVIRONMENTS } from '@/content/curriculum/python-environments';
import { PYTHON_CHECKS } from './support/python-checks';
import { environmentPrograms, interpreter, lockedVersions, pinnedPython, readLock, runPythonProgram } from './support/python-environment';
import { runProcess } from './support/run-program';

/*
 * PY1 (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): the scientific Python lessons' programs, really run with the locked
 * NumPy, pandas and scikit-learn: printed output, the examples' checks, every sample and test of the exercises, twice
 * under different hash seeds. CI's ml-python job installs the environment and names its interpreter. With CI set and no
 * interpreter everything here fails; on a machine without the environment it is skipped (Not Executed).
 */
const python = interpreter('science');
const science = it.skipIf(!python && !process.env.CI);
/** As tests/curriculum-code.test.ts allows its programs: each run starts an interpreter and imports the packages. */
const PROGRAMS_MS = 30_000;
const run = (code: string, options: Omit<Parameters<typeof runPythonProgram>[1], 'python'> = {}) => {
  if (!python) throw new Error('LOGIC_ISLAND_SCIENCE_PYTHON is not set: the science environment is not installed');
  return runPythonProgram(code, { ...options, python });
};

describe('the installed science environment', () => {
  science('is the locked one', () => {
    expect(python, 'LOGIC_ISLAND_SCIENCE_PYTHON').toBeTruthy();
    const said = JSON.parse(runProcess(python!, ['-c', 'import importlib.metadata as m, json, platform; print(json.dumps({"python": platform.python_version(), **{d.metadata["Name"].lower(): d.version for d in m.distributions()}}))']).stdout) as Record<string, string>;
    for (const [name, version] of lockedVersions(readLock('science'))) expect(said[name], name).toBe(version);
    const pinned = pinnedPython('science');
    if (process.env.CI) expect(said.python).toBe(pinned); else expect(said.python.startsWith(`${PYTHON_ENVIRONMENTS.science.python}.`), said.python).toBe(true);
  });
});

// What the checks rest on, shown on programs whose answers are known without running them.
const LEAST_SQUARES = `import numpy as np
from sklearn.linear_model import LinearRegression

x = np.array([[1.0], [2.0], [3.0], [4.0]])
y = np.array([3.0, 5.0, 7.0, 9.0])
model = LinearRegression().fit(x, y)
print(f"{model.coef_[0]:.4f} {model.intercept_:.4f}")
`;
const GROUPS = `import pandas as pd

table = pd.DataFrame({"kind": ["tea", "coffee", "tea"], "cups": [3, 5, 4]})
print(table.groupby("kind")["cups"].sum().to_dict())
`;
const FOREST = `import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(7)
X = rng.normal(size=(80, 2))
y = (X[:, 0] + X[:, 1] > 0).astype(int)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=7)
model = RandomForestClassifier(n_estimators=20, random_state=7).fit(X_train, y_train)
score = model.score(X_test, y_test)
print(f"{score:.2f}")
`;
describe('what running a program checks', () => {
  science('the numbers, the shapes and how a model behaves', () => {
    expect(run(LEAST_SQUARES, { checks: 'assert model.coef_.shape == (1,)\nassert abs(model.coef_[0] - 2) < 1e-9\nassert np.allclose(model.predict(x), y)' })).toBe('2.0000 1.0000\n');
    expect(run(GROUPS, { checks: 'assert table.shape == (3, 2)' })).toBe("{'coffee': 5, 'tea': 7}\n");
    expect(run('import numpy as np\na = np.arange(6).reshape(2, 3)\nprint(a.sum(axis=0).tolist())', { checks: 'assert a.shape == (2, 3)' })).toBe('[3, 5, 7]\n');
  }, PROGRAMS_MS);
  science('a seeded model gives the same result every time', () => {
    const checks = 'assert X_train.shape == (60, 2)\nassert score > max(y_test.mean(), 1 - y_test.mean())';
    expect(run(FOREST, { checks, seed: '0' })).toBe(run(FOREST, { checks, seed: '1' }));
  }, PROGRAMS_MS);
  science('standard input reaches the program', () => {
    expect(run('import numpy as np\nprint(np.array(input().split(), dtype=float).mean())', { stdin: '1 2 6\n' })).toBe('3.0\n');
  }, PROGRAMS_MS);
  science('and fails on a check that does not hold, an exception, a warning, a package that is not there', () => {
    expect(() => run(LEAST_SQUARES, { checks: 'assert abs(model.coef_[0] - 3) < 1e-9' })).toThrow(/AssertionError/);
    expect(() => run('import numpy as np\nnp.zeros((2, 2)) @ np.zeros((3, 3))')).toThrow(/ValueError/);
    expect(() => run('import warnings\nwarnings.warn("old", DeprecationWarning)')).toThrow(/DeprecationWarning/);
    expect(() => run('import numpy as np\nprint(np.array([1.0]) / 0)')).toThrow(/RuntimeWarning/);
    expect(() => run('import torch')).toThrow(/ModuleNotFoundError/);
  }, PROGRAMS_MS);
});

describe('the lessons\' programs', () => {
  const programs = environmentPrograms('science');
  it.runIf(programs.length === 0)('there is none yet: the first comes with ML02', () => { expect(Object.keys(PYTHON_CHECKS)).toEqual([]); });
  for (const p of programs) science(`${p.at}: the printed output, the checks, the same under two hash seeds`, () => {
    for (const [i, { input, output }] of p.runs.entries()) {
      const first = run(p.code, { stdin: input, seed: '0', checks: PYTHON_CHECKS[p.at] });
      if (output !== undefined) expect(first.trimEnd(), input).toBe(output.trimEnd());
      if (i === 0) expect(run(p.code, { stdin: input, seed: '1' }), input).toBe(first);
    }
  }, 60_000);
});
