import { readFileSync } from 'node:fs';
import { PRIVATE_MANIFEST } from '../../scripts/trials/ledger-io';

/*
 * P1-52: what the private bank says it holds, from its own register (its assessment manifest), for the tests that compare
 * the bank as it is loaded with it: every question by its id, so one that is missing, doubled or not registered fails.
 * A number written here instead fell behind when a batch was added (2026-11-20), and tells the public how many
 * unpublished questions there are; the bank's own tests hold the exact counts. Call it only with the private bank.
 */
export function registeredQuestions(exam = ''): string[] {
  const { entries } = JSON.parse(readFileSync(PRIVATE_MANIFEST, 'utf8')) as { entries: Record<string, unknown> };
  return [...new Set(Object.keys(entries).map(key => key.split('@')[0]))].filter(id => id.startsWith(exam)).sort();
}
