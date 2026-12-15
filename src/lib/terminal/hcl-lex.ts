/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3): the tokens of HCL, with the raw text and the position of
 * each — hcl-parse.ts builds the syntax tree from them and hcl-fmt.ts (terraform fmt) lays them out again. Summaries and
 * details of errors are hashicorp/hcl's (hclsyntax/parser.go, parser_template.go) unless the spec's table says otherwise.
 */

/** A place in a .tf or .tfvars file (lines and columns start at 1). */
export interface Pos { file: string; line: number; col: number }
/** What Terraform prints in a box: an error or a warning, where it is, and the values shown under the line. source: the line, when no file has it. */
export interface Diag { severity: 'error' | 'warning'; summary: string; detail?: string; at?: Pos; address?: string; values?: readonly string[]; source?: string }
export class HclFault extends Error {
  constructor(readonly diag: Diag) { super(diag.summary); }
}
export const fault = (at: Pos | undefined, summary: string, detail?: string, more: Partial<Diag> = {}): never => {
  throw new HclFault({ severity: 'error', summary, ...detail !== undefined ? { detail } : {}, ...at ? { at } : {}, ...more });
};
/** Syntax that Terraform has and the simulation does not: always reported with its line, never skipped. */
export const unsupported = (at: Pos | undefined, what: string): never => fault(at, `模擬環境不支援${/^[\x21-\x7e]/.test(what) ? ' ' : ''}${what}`);

export type TokenKind = 'id' | 'num' | 'str' | 'heredoc' | 'op' | 'comment' | 'nl' | 'eof';
export interface Token { t: TokenKind; v: string; at: Pos }

const OPS = ['...', '==', '!=', '<=', '>=', '&&', '||', '=>'];

/** The index after the } that closes a ${ or %{ whose inside starts at i (quoted strings inside may hold braces). */
export function closing(text: string, i: number, at: Pos): number {
  let depth = 1;
  for (let k = i; k < text.length; k++) {
    if (text[k] === '"') k = quoted(text, k, at) - 1;
    else if (text[k] === '{') depth++;
    else if (text[k] === '}' && --depth === 0) return k + 1;
  }
  return fault(at, 'Unclosed template interpolation sequence', 'There is no closing brace for this interpolation sequence before the end of the file.');
}
/** The index after the closing quote of the string that starts at i. */
function quoted(text: string, i: number, at: Pos): number {
  for (let k = i + 1; k < text.length; k++) {
    if (text[k] === '\\') k++;
    else if (text[k] === '"') return k + 1;
    else if (text[k] === '\n') fault(at, 'Invalid multi-line string', 'Quoted strings may not be split over multiple lines. To produce a multi-line string, either use the \\n escape to represent a newline character or use the "heredoc" multi-line template syntax.');
    else if ((text[k] === '$' || text[k] === '%') && text[k + 1] === text[k] && text[k + 2] === '{') k += 2;
    else if ((text[k] === '$' || text[k] === '%') && text[k + 1] === '{') k = closing(text, k + 2, at) - 1;
  }
  return fault(at, 'Unterminated template string', 'No closing marker was found for the string.');
}

/** The tokens of a file (or of the inside of ${…}: then start is its position), ending with eof. Throws HclFault. */
export function lex(file: string, text: string, start: Pos = { file, line: 1, col: 1 }): Token[] {
  const out: Token[] = [];
  let i = 0, line = start.line, col = start.col;
  const push = (t: TokenKind, end: number) => {
    const v = text.slice(i, end), rows = v.split('\n');
    out.push({ t, v, at: { file, line, col } });
    line += rows.length - 1;
    col = rows.length > 1 ? [...rows.at(-1)!].length + 1 : col + [...v].length;
    i = end;
  };
  while (i < text.length) {
    const rest = text.slice(i), at: Pos = { file, line, col };
    let m: RegExpExecArray | null;
    if (text[i] === '\n') { push('nl', i + 1); line = at.line + 1; col = 1; continue; }
    if ((m = /^[ \t\r]+/.exec(rest))) { i += m[0].length; col += m[0].length; continue; }
    if ((m = /^(?:#|\/\/)[^\n]*/.exec(rest))) { push('comment', i + m[0].trimEnd().length); continue; }
    if (rest.startsWith('/*')) {
      const end = text.indexOf('*/', i + 2);
      push('comment', end < 0 ? fault(at, 'Unterminated comment', 'There is no "*/" that closes this comment before the end of the file.') : end + 2);
      continue;
    }
    if ((m = /^<<-?([A-Za-z_][\w-]*)[ \t]*\n/.exec(rest))) {
      const close = new RegExp(`^[ \\t]*${m[1]}[ \\t]*$`, 'm').exec(rest.slice(m[0].length));
      if (!close) fault(at, 'Unterminated template string', 'No closing marker was found for the string.');
      push('heredoc', i + m[0].length + close!.index + close![0].trimEnd().length);
      continue;
    }
    if (text[i] === '"') { push('str', quoted(text, i, at)); continue; }
    if ((m = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(rest))) { push('num', i + m[0].length); continue; }
    if ((m = /^[\p{L}_][\p{L}\p{N}_-]*/u.exec(rest))) { push('id', i + m[0].length); continue; }
    const op = OPS.find(o => rest.startsWith(o)) ?? (/^[{}[\]()=,.:?!<>+\-*/%]/.test(rest) ? text[i] : undefined);
    if (!op) fault(at, 'Invalid character', 'This character is not used within the language.');
    push('op', i + op!.length);
  }
  out.push({ t: 'eof', v: '', at: { file, line, col } });
  return out;
}
