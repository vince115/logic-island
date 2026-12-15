import { expect, it } from 'vitest';
import { describeDeepPrograms } from './support/deep-programs';

// DL-0b, DL-6a: part 1 of 2 of the deep-learning lessons' programs; run by CI's dl-python job.
describeDeepPrograms(1);

it('fails on purpose, to see that gates stops it: this branch is never merged', () => { expect('this group').toBe('a failing one'); });
