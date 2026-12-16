/*
 * PY1 (2026-12-11, docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): the Python environments, beyond the standard library, that
 * a python-code lesson may be written for (LessonMeta.pythonEnvironment). Each is one folder of python/environments/ with
 * its Python version and its lock file; CI installs it and runs the lessons' programs there. The site itself never runs
 * Python: these facts are shown to the learner and checked against the lock (tests/python-environment.test.ts).
 */
/** `index`: where pip gets it when not from PyPI. */
export interface PythonPackage { name: string; pip: string; module: string; version: string; index?: string }
/** `lessons`: the only ones that may name the environment; without it any python-code lesson may. */
export interface PythonEnvironment { label: string; python: string; packages: readonly PythonPackage[]; lessons?: readonly string[] }

export const PYTHON_ENVIRONMENT_IDS = ['science', 'deep'] as const;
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
  // DL-0b (docs/curriculum/DL0B_PYTORCH_CI.md): PyTorch for the processor alone.
  deep: {
    label: '深度學習 Python', python: '3.15', lessons: ['DL08', 'DL09', 'DL10', 'DL12', 'DL13', 'DL15', 'DL17', 'DL18', 'DL19', 'DL20', 'DL21', 'DL22', 'DL23', 'DL24', 'DL25'],
    packages: [
      { name: 'PyTorch', pip: 'torch', module: 'torch', version: '2.15.0', index: 'https://download.pytorch.org/whl/cpu' },
      { name: 'NumPy', pip: 'numpy', module: 'numpy', version: '2.5.5' },
    ],
  },
};
/** The commands that install an environment's packages on the learner's own computer: one for each place they come from. */
export function installCommands(id: PythonEnvironmentId): string[] {
  const { packages } = PYTHON_ENVIRONMENTS[id];
  return [...new Set(packages.map(p => p.index))].map(index => `python -m pip install ${packages.filter(p => p.index === index).map(p => `${p.pip}==${p.version}`).join(' ')}${index ? ` --index-url ${index}` : ''}`);
}
