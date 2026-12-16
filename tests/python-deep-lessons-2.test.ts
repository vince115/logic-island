import { expect, it } from 'vitest';
import { describeDeepPrograms } from './support/deep-programs';

// DL-0b, DL-6a: part 2 of 2 of the deep-learning lessons' programs; run by CI's dl-python job.
describeDeepPrograms(2);

// DL-6d: this one failure is on purpose, to see the group fail the job and the job fail `gates`. The next commit takes it out.
it('fails on purpose', () => { expect('a failing group').toBe('a passing one'); });
