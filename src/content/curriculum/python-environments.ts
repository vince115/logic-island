/*
 * PY1 (2026-12-11, docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): the Python environments, beyond the standard library, that
 * a python-code lesson may be written for (LessonMeta.pythonEnvironment). Each is one folder of python/environments/ with
 * its Python version and its lock file; CI installs it and runs the lessons' programs there. The site itself never runs
 * Python: these facts are shown to the learner and checked against the lock (tests/python-environment.test.ts).
 */
export interface PythonPackage { name: string; pip: string; module: string; version: string }
export interface PythonEnvironment { label: string; python: string; packages: readonly PythonPackage[] }

export const PYTHON_ENVIRONMENT_IDS = ['science'] as const;
export type PythonEnvironmentId = typeof PYTHON_ENVIRONMENT_IDS[number];

export const PYTHON_ENVIRONMENTS: Record<PythonEnvironmentId, PythonEnvironment> = {
  science: {
    label: '科學 Python', python: '3.15',
    packages: [
      { name: 'NumPy', pip: 'numpy', module: 'numpy', version: '2.5.5' },
      { name: 'pandas', pip: 'pandas', module: 'pandas', version: '3.1.1' },
      { name: 'scikit-learn', pip: 'scikit-learn', module: 'sklearn', version: '1.9.1' },
    ],
  },
};
/** The command that installs an environment's packages on the learner's own computer. */
export const installCommand = (id: PythonEnvironmentId) => `python -m pip install ${PYTHON_ENVIRONMENTS[id].packages.map(p => `${p.pip}==${p.version}`).join(' ')}`;
