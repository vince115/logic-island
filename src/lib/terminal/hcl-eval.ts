import { fault, HclFault, unsupported, type Diag, type Pos } from './hcl-lex';
import type { Expr } from './hcl-parse';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3): the values of HCL expressions. A value that only an apply
 * can tell (a new VM's public IP) is UNKNOWN, and so is everything computed from it; a plan prints "(known after apply)".
 * The functions are file, join, length, lower and upper; any other name is reported as not simulated.
 * E43 (docs/curriculum/CLD0_E43_STATE.md §3): a value made from a sensitive one is sensitive as a whole.
 */
export interface Unknown { readonly unknown: true }
export const UNKNOWN: Unknown = Object.freeze({ unknown: true as const });
export type Value = string | number | boolean | null | Unknown | Value[] | { [key: string]: Value };
export const isUnknown = (v: Value): v is Unknown => v === UNKNOWN;
export const isList = (v: Value): v is Value[] => Array.isArray(v);
export const isMap = (v: Value): v is { [key: string]: Value } => typeof v === 'object' && v !== null && !Array.isArray(v) && !isUnknown(v);
/** Whether a value is, or holds, something not known until apply. */
export const hasUnknown = (v: Value): boolean => isUnknown(v) || (isList(v) ? v.some(hasUnknown) : isMap(v) && Object.values(v).some(hasUnknown));
export function same(a: Value, b: Value): boolean {
  if (isUnknown(a) || isUnknown(b)) return false;
  if (isList(a) && isList(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isMap(a) && isMap(b)) return Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, x]) => k in b && same(x, b[k]));
  return a === b;
}
export const typeName = (v: Value) => v === null ? 'null' : isList(v) ? 'tuple' : isMap(v) ? 'object' : typeof v === 'boolean' ? 'bool' : typeof v;

/** A value; sensitive: it, or something it was made from, is marked so. */
export interface Found { value: Value; sensitive?: true }
/** Where references and files come from. ref gets a whole object's path (var.name, local.name, path.module, module.name.output or type.name.attribute). */
export interface Scope {
  ref(path: readonly string[], at: Pos): Found | { error: Diag };
  file(name: string): { text: string } | { error: string };
}
export interface Ref { path: string[]; at: Pos }
const TWO_PARTS = ['var', 'local', 'path', 'each', 'count', 'self', 'terraform'];
/** The part of a reference that names an object of the configuration: two names, or a resource's type, name and attribute (a module's name and output). */
const baseOf = (path: readonly string[]) => path.slice(0, TWO_PARTS.includes(path[0]) ? 2 : 3);

/** Every reference in an expression, in order. */
export function refsOf(e: Expr): Ref[] {
  switch (e.k) {
    case 'lit': return [];
    case 'ref': return [{ path: e.path, at: e.at }];
    case 'tpl': return e.parts.flatMap(p => typeof p === 'string' ? [] : refsOf(p));
    case 'list': return e.items.flatMap(refsOf);
    case 'map': return e.entries.flatMap(x => [...refsOf(x.key), ...refsOf(x.value)]);
    case 'call': return e.args.flatMap(refsOf);
    case 'cond': return [e.test, e.yes, e.no].flatMap(refsOf);
    case 'bin': return [...refsOf(e.a), ...refsOf(e.b)];
    case 'not': return refsOf(e.of);
    case 'index': return [...refsOf(e.of), ...refsOf(e.key)];
  }
}

export function evaluate(e: Expr, scope: Scope): Found | { error: Diag } {
  let secret = false;
  const noting: Scope = { file: scope.file, ref: (path, at) => { const r = scope.ref(path, at); if ('value' in r && r.sensitive) secret = true; return r; } };
  try {
    const value = run(e, noting);
    return secret ? { value, sensitive: true } : { value };
  } catch (x) {
    if (x instanceof HclFault) return { error: x.diag };
    throw x;
  }
}

function run(e: Expr, s: Scope): Value {
  switch (e.k) {
    case 'lit': return e.value;
    case 'tpl': return template(e.parts, s);
    case 'list': return e.items.map(x => run(x, s));
    case 'map': return Object.fromEntries(e.entries.map(x => [text(run(x.key, s), x.key.at), run(x.value, s)]));
    case 'ref': {
      const base = baseOf(e.path), r = s.ref(base, e.at);
      if ('error' in r) throw new HclFault(r.error);
      return e.path.slice(base.length).reduce<Value>((v, key) => item(v, key, e.at), r.value);
    }
    case 'index': { const of = run(e.of, s), key = run(e.key, s); return isUnknown(key) ? UNKNOWN : item(of, key, e.key.at); }
    case 'not': { const v = run(e.of, s); return isUnknown(v) ? UNKNOWN : !bool(v, e.at, 'operand'); }
    case 'bin': return binary(e, s);
    case 'cond': {
      const v = run(e.test, s);
      if (isUnknown(v)) return UNKNOWN;
      if (typeof v !== 'boolean') fault(e.test.at, 'Incorrect condition type', 'The condition expression must be of type bool.');
      return run(v ? e.yes : e.no, s);
    }
    case 'call': return call(e, s);
  }
}
function template(parts: readonly (string | Expr)[], s: Scope): Value {
  if (parts.length === 1 && typeof parts[0] !== 'string') return run(parts[0], s);
  const values = parts.map(p => {
    if (typeof p === 'string') return p;
    const v = run(p, s);
    return isUnknown(v) ? v : text(v, p.at);
  });
  return values.some(v => typeof v !== 'string') ? UNKNOWN : values.join('');
}
function text(v: Value, at: Pos): string {
  if (v === null) fault(at, 'Invalid template interpolation value', 'The expression result is null. Cannot include a null value in a string template.');
  if (typeof v === 'object') fault(at, 'Invalid template interpolation value', 'Cannot include the given value in a string template: string required.');
  return String(v);
}
function item(v: Value, key: Value, at: Pos): Value {
  if (isUnknown(v)) return UNKNOWN;
  if (isList(v)) {
    const n = typeof key === 'number' ? key : typeof key === 'string' && /^\d+$/.test(key) ? Number(key) : -1;
    return n in v ? v[n] : fault(at, 'Invalid index', 'The given key does not identify an element in this collection value.');
  }
  if (isMap(v)) return Object.hasOwn(v, String(key)) ? v[String(key)] : fault(at, 'Invalid index', 'The given key does not identify an element in this collection value.');
  return fault(at, 'Invalid index', 'This value does not have any indices.');
}
const operand = (at: Pos, side: string, need: string): never => fault(at, 'Invalid operand', `Unsuitable value for ${side}: ${need} required.`);
const bool = (v: Value, at: Pos, side: string): boolean => typeof v === 'boolean' ? v : operand(at, side, 'a bool is');
const num = (v: Value, at: Pos, side: string): number => typeof v === 'number' ? v : operand(at, side, 'a number is');

function binary(e: Extract<Expr, { k: 'bin' }>, s: Scope): Value {
  const a = run(e.a, s), b = run(e.b, s), left = [a, e.a.at, 'left operand'] as const, right = [b, e.b.at, 'right operand'] as const;
  if (e.op === '==' || e.op === '!=') return hasUnknown(a) || hasUnknown(b) ? UNKNOWN : same(a, b) === (e.op === '==');
  if (isUnknown(a) || isUnknown(b)) return UNKNOWN;
  switch (e.op) {
    case '&&': { const x = bool(...left), y = bool(...right); return x && y; }
    case '||': { const x = bool(...left), y = bool(...right); return x || y; }
    case '<': return num(...left) < num(...right);
    case '>': return num(...left) > num(...right);
    case '<=': return num(...left) <= num(...right);
    default: return num(...left) >= num(...right);
  }
}

const PARAMETERS: Readonly<Record<string, readonly string[]>> = { file: ['path'], join: ['separator', 'list'], length: ['value'], lower: ['str'], upper: ['str'] };
function call(e: Extract<Expr, { k: 'call' }>, s: Scope): Value {
  const names = Object.hasOwn(PARAMETERS, e.name) ? PARAMETERS[e.name] : unsupported(e.at, `函式 ${e.name}（只有 ${Object.keys(PARAMETERS).join('、')}）`);
  if (e.args.length < names.length) fault(e.at, 'Not enough function arguments', `Function "${e.name}" expects ${names.length} argument(s). Missing value for "${names[e.args.length]}".`);
  if (e.args.length > names.length) fault(e.args[names.length].at, 'Too many function arguments', `Function "${e.name}" expects only ${names.length} argument(s).`);
  const args = e.args.map(a => run(a, s));
  const bad = (i: number, why: string): never => fault(e.args[i].at, 'Invalid function argument', `Invalid value for "${names[i]}" parameter: ${why}.`);
  if (args.some(isUnknown)) return UNKNOWN;
  const str = (i: number): string => { const v = args[i]; return typeof v === 'object' ? bad(i, v === null ? 'argument must not be null' : 'string required') : String(v); };
  switch (e.name) {
    case 'upper': return str(0).toUpperCase();
    case 'lower': return str(0).toLowerCase();
    case 'length': {
      const v = args[0];
      return isList(v) ? v.length : isMap(v) ? Object.keys(v).length : typeof v === 'string' ? [...v].length : bad(0, 'argument must be a string, a collection type, or a structural type');
    }
    case 'join': {
      const list = isList(args[1]) ? args[1] : bad(1, 'list of string required');
      return hasUnknown(list) ? UNKNOWN : list.map(v => typeof v === 'object' ? bad(1, 'list of string required') : String(v)).join(str(0));
    }
    default: {
      const r = s.file(str(0));
      return 'error' in r ? bad(0, r.error) : r.text;
    }
  }
}
