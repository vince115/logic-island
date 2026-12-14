import { closing, fault, HclFault, lex, unsupported, type Diag, type Pos, type Token } from './hcl-lex';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3): the syntax tree of the HCL subset — blocks, arguments and
 * expressions (templates, lists, maps, references, calls, comparisons, conditionals), each with its line. Arithmetic, for
 * expressions, template directives and splats are named as not simulated, with their line.
 */
export type Expr = { at: Pos } & (
  | { k: 'lit'; value: string | number | boolean | null }
  | { k: 'tpl'; parts: (string | Expr)[] }
  | { k: 'list'; items: Expr[] }
  | { k: 'map'; entries: { key: Expr; value: Expr }[] }
  | { k: 'ref'; path: string[] }
  | { k: 'call'; name: string; args: Expr[] }
  | { k: 'cond'; test: Expr; yes: Expr; no: Expr }
  | { k: 'bin'; op: string; a: Expr; b: Expr }
  | { k: 'not'; of: Expr }
  | { k: 'index'; of: Expr; key: Expr });
export interface Attr { name: string; expr: Expr; at: Pos }
export interface Block { type: string; labels: string[]; attrs: Attr[]; blocks: Block[]; at: Pos; end: number }
export interface Body { attrs: Attr[]; blocks: Block[] }

const guarded = <T,>(read: () => T): T | { error: Diag } => {
  try { return read(); } catch (e) { if (e instanceof HclFault) return { error: e.diag }; throw e; }
};
/** A .tf or .tfvars file's syntax tree, or its first syntax error. */
export const parseHcl = (file: string, text: string): { body: Body } | { error: Diag } => guarded(() => ({ body: new Parser(lex(file, text)).body(null) }));
/** One expression on its own (-var and TF_VAR_ values of a list or a map). */
export const parseExpr = (file: string, text: string): { expr: Expr } | { error: Diag } => guarded(() => { const p = new Parser(lex(file, text)); return { expr: p.done(p.expr()) }; });

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' };
/** The parts of a template (a string's inside, or a heredoc's lines), from the position of its first character; cut: the indentation <<- took from each line. */
function template(text: string, at: Pos, escapes: boolean, cut: readonly number[] = []): (string | Expr)[] {
  const parts: (string | Expr)[] = [];
  let lit = '', line = at.line, col = at.col;
  const step = (s: string) => { for (const c of s) if (c === '\n') { line++; col = 1 + (cut[line - at.line] ?? 0); } else col++; };
  for (let i = 0; i < text.length;) {
    const two = text.slice(i, i + 2), three = text.slice(i, i + 3), here = { file: at.file, line, col };
    let used = text[i];
    if (three === '$${' || three === '%%{') { lit += three.slice(1); used = three; }
    else if (two === '%{') unsupported(here, '%{ … } 樣板指令');
    else if (two === '${') {
      const end = closing(text, i + 2, here), p = new Parser(lex(at.file, text.slice(i + 2, end - 1), { ...here, col: col + 2 }));
      if (lit) parts.push(lit);
      lit = '';
      p.nest = 1;
      parts.push(p.done(p.expr()));
      used = text.slice(i, end);
    } else if (escapes && text[i] === '\\') {
      const u = /^\\u([0-9a-fA-F]{4})/.exec(text.slice(i)), e = ESCAPES[text[i + 1]];
      if (!u && e === undefined) fault(here, 'Invalid escape sequence', `The symbol "${text[i + 1]}" is not a valid escape sequence selector.`);
      lit += u ? String.fromCharCode(parseInt(u[1], 16)) : e;
      used = u ? u[0] : two;
    } else lit += text[i];
    step(used);
    i += used.length;
  }
  if (lit) parts.push(lit);
  return parts;
}
function heredoc(t: Token): (string | Expr)[] {
  const inside = t.v.split('\n').slice(1, -1), indent = inside.map(l => /^[ \t]*/.exec(l)![0].length);
  const least = t.v.startsWith('<<-') ? Math.min(Infinity, ...indent.filter((_, i) => inside[i].trim())) : 0, cut = indent.map(n => Math.min(n, least));
  return inside.length ? template(`${inside.map((l, i) => l.slice(cut[i])).join('\n')}\n`, { file: t.at.file, line: t.at.line + 1, col: 1 + cut[0] }, false, cut) : [];
}

class Parser {
  private i = 0;
  /** Above 0 inside ( ), [ ] and ${ }, where line ends do not separate anything. */
  nest = 0;
  constructor(private readonly tokens: readonly Token[]) {}

  private get cur(): Token {
    while (this.tokens[this.i].t === 'comment' || (this.nest > 0 && this.tokens[this.i].t === 'nl')) this.i++;
    return this.tokens[this.i];
  }
  private next(): Token { const t = this.cur; if (t.t !== 'eof') this.i++; return t; }
  private is(v: string) { const t = this.cur; return t.t === 'op' && t.v === v; }
  private take(v: string) { if (!this.is(v)) return false; this.i++; return true; }
  private lines() { while (this.cur.t === 'nl') this.i++; }
  done(e: Expr): Expr {
    this.lines();
    if (this.cur.t !== 'eof') fault(this.cur.at, 'Extra characters after interpolation expression', 'Expected a closing brace to end the interpolation expression, but found extra characters.');
    return e;
  }

  /** The arguments and blocks up to the block's } (open) or the end of the file (null). */
  body(open: { at: Pos } | null): Body & { end: number } {
    const attrs: Attr[] = [], blocks: Block[] = [];
    for (;;) {
      this.lines();
      const t = this.next();
      if (t.t === 'eof') { if (open) fault(open.at, 'Unclosed configuration block', 'There is no closing brace for this block before the end of the file. This may be caused by incorrect brace nesting elsewhere in this file.'); return { attrs, blocks, end: t.at.line }; }
      if (open && t.t === 'op' && t.v === '}') return { attrs, blocks, end: t.at.line };
      if (t.t === 'str') fault(t.at, 'Invalid argument name', 'Argument names must not be quoted.');
      if (t.t !== 'id') fault(t.at, 'Argument or block definition required', 'An argument or block definition is required here.');
      if (this.take('=')) {
        const old = attrs.find(a => a.name === t.v);
        if (old) fault(t.at, 'Attribute redefined', `The argument "${t.v}" was already set at ${old.at.file}:${old.at.line},${old.at.col}-${old.at.col + t.v.length}. Each argument may be set only once.`);
        attrs.push({ name: t.v, expr: this.expr(), at: t.at });
        const end = this.cur;
        if (end.t !== 'nl' && end.t !== 'eof' && !(open && this.is('}'))) fault(end.at, 'Missing newline after argument', 'An argument definition must end with a newline.');
        continue;
      }
      if (!['id', 'str'].includes(this.cur.t) && !this.is('{')) fault(t.at, 'Argument or block definition required', 'An argument or block definition is required here. To set an argument, use the equals sign "=" to introduce the argument value.');
      const labels: string[] = [];
      while (this.cur.t === 'id' || this.cur.t === 'str') { const l = this.next(); labels.push(l.t === 'str' ? l.v.slice(1, -1) : l.v); }
      if (!this.take('{')) fault(this.cur.at.line === t.at.line ? this.cur.at : t.at, 'Invalid block definition', 'Either a quoted string block label or an opening brace ("{") is expected here.');
      const inner = this.body({ at: t.at });
      blocks.push({ type: t.v, labels, attrs: inner.attrs, blocks: inner.blocks, at: t.at, end: inner.end });
    }
  }

  expr(): Expr {
    const test = this.binary(0);
    if (!this.take('?')) return test;
    const yes = this.expr();
    if (!this.take(':')) fault(this.cur.at, 'Missing false expression in conditional', 'The conditional operator (...?...:...) requires a false expression, delimited by a colon.');
    return { k: 'cond', test, yes, no: this.expr(), at: test.at };
  }
  private static readonly LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>=']];
  private binary(level: number): Expr {
    if (level === Parser.LEVELS.length) {
      const e = this.unary(), t = this.cur;
      if (t.t === 'op' && '+-*/%'.includes(t.v)) unsupported(t.at, '算術運算（+、-、*、/、%）');
      return e;
    }
    let a = this.binary(level + 1);
    for (;;) {
      const op = Parser.LEVELS[level].find(o => this.is(o));
      if (!op) return a;
      this.i++;
      a = { k: 'bin', op, a, b: this.binary(level + 1), at: a.at };
    }
  }
  private unary(): Expr {
    const at = this.cur.at;
    if (this.take('!')) return { k: 'not', of: this.unary(), at };
    if (this.take('-')) {
      if (this.cur.t !== 'num') unsupported(at, '算術運算（+、-、*、/、%）');
      return { k: 'lit', value: -Number(this.next().v), at };
    }
    return this.postfix(this.primary());
  }
  private postfix(e: Expr): Expr {
    for (;;) {
      const at = this.cur.at;
      if (this.take('.')) {
        if (this.is('*')) unsupported(at, '[*] 與 .* 展開');
        const t = this.next();
        if (t.t !== 'id' && t.t !== 'num') fault(t.at, 'Invalid attribute name', 'An attribute name is required after a dot.');
        if (e.k === 'ref') e = { ...e, path: [...e.path, t.v] };
        else e = { k: 'index', of: e, key: { k: 'lit', value: t.v, at: t.at }, at: e.at };
      } else if (this.is('[')) {
        this.nest++;
        this.i++;
        if (this.is('*')) unsupported(at, '[*] 與 .* 展開');
        const key = this.expr();
        if (!this.is(']')) fault(this.cur.at, 'Missing close bracket on index', 'The index operator must end with a closing bracket ("]").');
        this.nest--;
        this.i++;
        e = { k: 'index', of: e, key, at: e.at };
      } else return e;
    }
  }
  private primary(): Expr {
    const t = this.next(), at = t.at;
    if (t.t === 'num') return { k: 'lit', value: Number(t.v), at };
    if (t.t === 'str' || t.t === 'heredoc') {
      const parts = t.t === 'str' ? template(t.v.slice(1, -1), { ...at, col: at.col + 1 }, true) : heredoc(t);
      return parts.every(p => typeof p === 'string') ? { k: 'lit', value: parts.join(''), at } : { k: 'tpl', parts, at };
    }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return { k: 'lit', value: t.v === 'true', at };
      if (t.v === 'null') return { k: 'lit', value: null, at };
      if (this.is('(')) return { k: 'call', name: t.v, args: this.items(')', 'for'), at };
      return { k: 'ref', path: [t.v], at };
    }
    if (t.t === 'op' && t.v === '(') {
      const e = this.inside(() => this.expr());
      if (!this.take(')')) fault(this.cur.at, 'Unbalanced parentheses', 'Expected a closing parenthesis to terminate the expression.');
      return e;
    }
    if (t.t === 'op' && t.v === '[') { this.i--; return { k: 'list', items: this.items(']', 'for'), at }; }
    if (t.t === 'op' && t.v === '{') return this.map(at);
    if (t.t === 'eof') fault(at, 'Missing expression', 'Expected the start of an expression, but found the end of the file.');
    return fault(at, 'Invalid expression', 'Expected the start of an expression, but found an invalid expression token.');
  }
  /** Reads with line ends ignored; the closing token is looked for with them ignored too. */
  private inside<T>(read: () => T): T {
    this.nest++;
    const r = read();
    void this.cur;
    this.nest--;
    return r;
  }
  /** The comma-separated items between the opening token (current) and close. */
  private items(close: ')' | ']', loop: string): Expr[] {
    this.i++;
    const out = this.inside(() => {
      const list: Expr[] = [];
      while (!this.is(close)) {
        if (this.cur.t === 'id' && this.cur.v === loop) unsupported(this.cur.at, 'for 運算式');
        list.push(this.expr());
        if (!this.take(',') && !this.is(close)) fault(this.cur.at, 'Missing item separator', 'Expected a comma to mark the beginning of the next item.');
      }
      return list;
    });
    this.i++;
    return out;
  }
  private map(at: Pos): Expr {
    const entries: { key: Expr; value: Expr }[] = [], outer = this.nest;
    this.nest = 0;
    for (this.lines(); !this.take('}'); this.lines()) {
      if (this.cur.t === 'id' && this.cur.v === 'for') unsupported(this.cur.at, 'for 運算式');
      const t = this.cur, key: Expr = t.t === 'id' ? { k: 'lit', value: this.next().v, at: t.at } : this.primary();
      if (!this.take('=') && !this.take(':')) fault(this.cur.at, 'Missing key/value separator', 'Expected an equals sign ("=") to mark the beginning of the attribute value.');
      entries.push({ key, value: this.expr() });
      if (!this.take(',') && this.cur.t !== 'nl' && !this.is('}')) fault(this.cur.at, 'Missing attribute separator', 'Expected a newline or comma to mark the beginning of the next attribute.');
    }
    this.nest = outer;
    return { k: 'map', entries, at };
  }
}
