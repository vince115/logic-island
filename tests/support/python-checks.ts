import { ML02 } from './python-checks/ML02';
import { ML03 } from './python-checks/ML03';
import { ML04 } from './python-checks/ML04';
import { ML05 } from './python-checks/ML05';
import { ML07 } from './python-checks/ML07';

/*
 * PY1: what each environment lesson's example must be true of, beyond its printed output: shapes, values within a
 * tolerance, how a model behaves. Python, run after the example with its variables in scope (tests/python-science.test.ts).
 * Keyed "<lesson> <example>"; every example of such a lesson has an entry, with at least one assert. Never in the site.
 * One file per lesson, in python-checks/.
 */
export const PYTHON_CHECKS: Record<string, string> = { ...ML02, ...ML03, ...ML04, ...ML05, ...ML07 };
