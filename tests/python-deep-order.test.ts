import { expect } from 'vitest';
import { deep, deepForks } from './support/deep-python';
import { environmentPrograms } from './support/python-environment';

/*
 * DL-0b: the lessons' examples once more, the last one first, all in forks of the one interpreter: what a program prints
 * may not hang on those that ran before it. python-deep-lessons-N.test.ts run them in the lessons' order. A test for each
 * program since DL-6a: one test for them all was near its limit of 60 s, and grew with every lesson.
 */
const { here } = deepForks();
const examples = environmentPrograms('deep').filter(p => p.example).reverse();

deep.each(examples)('$at prints the same in the opposite order', async p => {
  expect((await here().run(p.code, { stdin: p.runs[0].input })).trimEnd()).toBe(p.runs[0].output!.trimEnd());
}, 60_000);
