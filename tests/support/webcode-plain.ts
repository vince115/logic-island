import { webDocument } from '../../src/lib/webcode/lesson';
import { FIRST, FIRST_IN_MODULE } from '../../src/lib/webcode/script-policy';

/** A page without the first words of its scripts (script-policy.ts). */
export const withoutWords = (page: string) => page.replaceAll(FIRST_IN_MODULE, '').replaceAll(`"use strict";${FIRST}`, '').replaceAll(FIRST, '');
/**
 * The document of a page without what script-policy.ts puts into it, for the tests of everything else in it: no first
 * words, and no hashes in its policy. tests/webcode-script-policy.test.ts has those two.
 */
export const plainDocument = (...args: Parameters<typeof webDocument>) => withoutWords(webDocument(...args)).replace(/script-src (?:'sha256-[\w+/=]+' ?)+;/, 'script-src [its scripts];');
