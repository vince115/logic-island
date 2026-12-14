import { lex, type Token } from './hcl-lex';

/*
 * Engine stage E42: terraform fmt (docs/curriculum/CLD0_E42_TERRAFORM.md §2), after hclwrite/format.go: two spaces per
 * open bracket, one space around operators, and the equals signs (and trailing comments) of consecutive lines in one
 * column. A line whose value opens a bracket that closes later ends its group; heredocs keep their text.
 */
interface Line { lead: Token[]; assign: Token[]; comment?: Token }

const opens = (t: Token) => t.t !== 'op' ? 0 : '{[('.includes(t.v) ? 1 : '}])'.includes(t.v) ? -1 : 0;
const net = (tokens: readonly Token[]) => tokens.reduce((n, t) => n + opens(t), 0);
const width = (s: string) => [...s].length;

/** Whether a space goes between two tokens of a line. */
function spaced(before: Token | undefined, a: Token, b: Token): boolean {
  const op = (t: Token | undefined, ...v: string[]) => t?.t === 'op' && v.includes(t.v);
  if (op(b, ',', ')', ']', '.') || op(a, '(', '[', '.', '!')) return false;
  if (op(a, '{') && op(b, '}')) return false;
  if (op(b, '(') && a.t === 'id') return false;
  if (op(b, '[') && (a.t === 'id' || a.t === 'str' || op(a, ']', ')'))) return false;
  if (op(a, '-') && (!before || (before.t === 'op' && !op(before, ')', ']', '}')))) return false;
  return true;
}
const join = (tokens: readonly Token[]) => tokens.map((t, i) => (i && spaced(tokens[i - 2], tokens[i - 1], t) ? ' ' : '') + t.v).join('');

/** The file laid out as terraform fmt does. Throws HclFault when the file cannot be read as HCL tokens. */
export function formatHcl(text: string): string {
  const lines: Line[] = [{ lead: [], assign: [] }];
  for (const t of lex('', text)) {
    if (t.t === 'nl') lines.push({ lead: [], assign: [] });
    else if (t.t !== 'eof') lines.at(-1)!.lead.push(t);
  }
  const indents: number[] = [], indent: number[] = [];
  for (const l of lines) {
    let change = net(l.lead);
    const at = l.lead.findIndex((t, i) => i > 0 && t.t === 'op' && t.v === '=');
    if (l.lead.length > 1 && l.lead.at(-1)!.t === 'comment') l.comment = l.lead.pop();
    if (at > 0 && net(l.lead.slice(at)) === 0) l.assign = l.lead.splice(at);
    for (; change < 0 && indents.length; ) {
      const last = indents.pop()!;
      if (last > -change) indents.push(last + change);
      change = Math.min(0, change + last);
    }
    indent.push(2 * indents.length);
    if (change > 0) indents.push(change);
  }
  const rows = lines.map((l, i) => l.lead.length ? ' '.repeat(indent[i]) + join(l.lead) : '');
  align(rows, lines.map(l => l.assign.length ? join(l.assign) : undefined));
  align(rows, lines.map(l => l.comment?.v));
  return rows.join('\n');
}
/** Adds a cell to the rows that have one, in one column for each run of consecutive rows. */
function align(rows: string[], cells: readonly (string | undefined)[]) {
  for (let i = 0; i < rows.length; i++) {
    if (cells[i] === undefined) continue;
    let end = i;
    while (end < rows.length && cells[end] !== undefined) end++;
    const last = rows.map(r => width(r.split('\n').at(-1)!)), column = Math.max(...last.slice(i, end));
    for (; i < end; i++) rows[i] += `${' '.repeat(column - last[i] + 1)}${cells[i]}`;
  }
}
