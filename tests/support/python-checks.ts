import { DL06 } from './python-checks/DL06';
import { DL08 } from './python-checks/DL08';
import { DL09 } from './python-checks/DL09';
import { DL10 } from './python-checks/DL10';
import { DL12 } from './python-checks/DL12';
import { DL13 } from './python-checks/DL13';
import { DL15 } from './python-checks/DL15';
import { DL17 } from './python-checks/DL17';
import { DL18 } from './python-checks/DL18';
import { DL19 } from './python-checks/DL19';
import { DL20 } from './python-checks/DL20';
import { DL21 } from './python-checks/DL21';
import { DL22 } from './python-checks/DL22';
import { DL23 } from './python-checks/DL23';
import { DL24 } from './python-checks/DL24';
import { DL25 } from './python-checks/DL25';
import { GEN08 } from './python-checks/GEN08';
import { LLM04 } from './python-checks/LLM04';
import { ML02 } from './python-checks/ML02';
import { ML03 } from './python-checks/ML03';
import { ML04 } from './python-checks/ML04';
import { ML05 } from './python-checks/ML05';
import { ML07 } from './python-checks/ML07';
import { ML08 } from './python-checks/ML08';
import { ML09 } from './python-checks/ML09';
import { ML10 } from './python-checks/ML10';
import { ML12 } from './python-checks/ML12';
import { ML13 } from './python-checks/ML13';
import { ML14 } from './python-checks/ML14';
import { ML15 } from './python-checks/ML15';
import { ML16 } from './python-checks/ML16';
import { ML17 } from './python-checks/ML17';
import { ML18 } from './python-checks/ML18';
import { ML20 } from './python-checks/ML20';
import { ML21 } from './python-checks/ML21';
import { ML22 } from './python-checks/ML22';
import { ML23 } from './python-checks/ML23';
import { ML25 } from './python-checks/ML25';

/*
 * PY1: what each environment lesson's example must be true of, beyond its printed output: shapes, values within a
 * tolerance, how a model behaves. Python, run after the example with its variables in scope (tests/python-science.test.ts).
 * Keyed "<lesson> <example>"; every example of such a lesson has an entry, with at least one assert. Never in the site.
 * One file per lesson, in python-checks/.
 */
export const PYTHON_CHECKS: Record<string, string> = { ...DL06, ...DL08, ...DL09, ...DL10, ...DL12, ...DL13, ...DL15, ...DL17, ...DL18, ...DL19, ...DL20, ...DL21, ...DL22, ...DL23, ...DL24, ...DL25, ...GEN08, ...LLM04, ...ML02, ...ML03, ...ML04, ...ML05, ...ML07, ...ML08, ...ML09, ...ML10, ...ML12, ...ML13, ...ML14, ...ML15, ...ML16, ...ML17, ...ML18, ...ML20, ...ML21, ...ML22, ...ML23, ...ML25 };
