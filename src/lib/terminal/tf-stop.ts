import type { Diag } from './hcl-lex';

/** Engine stage E42: what ends a terraform command — the errors (and the warnings before them), with a remark of the simulation. */
export class Stop { constructor(readonly diags: readonly Diag[], readonly note?: string) {} }
export const stop = (summary: string, detail?: string): never => { throw new Stop([{ severity: 'error', summary, ...detail ? { detail } : {} }]); };
