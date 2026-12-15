import { fault, HclFault, type Diag, type Pos } from './hcl-lex';
import { parseExpr, parseHcl, type Expr } from './hcl-parse';
import { evaluate, isList, isMap, isUnknown, type Scope, type Value } from './hcl-eval';
import { convert } from './tf-graph';
import type { Config, Variable } from './tf-config';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2): the values of the input variables. Terraform's order, the
 * later winning: default, TF_VAR_name, terraform.tfvars, *.auto.tfvars by name, then -var and -var-file as given.
 * https://developer.hashicorp.com/terraform/language/values/variables
 */
export type VarOption = { kind: 'var'; text: string } | { kind: 'file'; name: string };
export interface VarSources { env: Readonly<Record<string, string>>; options: readonly VarOption[]; names: readonly string[]; read(name: string): { text: string } | { error: string } }
interface Given { value: Value; at?: Pos; from?: string; text?: string }

export const NOTHING: Scope = { ref: (_path, at) => ({ error: { severity: 'error', summary: 'Variables not allowed', detail: 'Variables may not be used here.', at } }), file: () => ({ error: 'functions may not be called here' }) };
export const declaredAt = (v: Variable) => `${v.block.at.file}:${v.block.at.line},${v.block.at.col}-${v.block.at.col + `variable "${v.name}"`.length}`;

/** The place of a value that ends with its line, as file:line,column-column. */
export const spanOf = (text: string | undefined, at: Pos) => `${at.file}:${at.line},${at.col}-${Math.max(at.col, ((text ?? '').split('\n')[at.line - 1] ?? '').trimEnd().length + 1)}`;

export type Wanted = { of: 'string' | 'number' | 'bool' | 'any' } | { of: 'list' | 'map'; each: 'string' | 'number' | 'bool' };
/** A type constraint: string, number, bool, any, list(…) or map(…) of those; others are reported as not simulated. */
export function wanted(e: Expr | undefined): Wanted {
  if (!e) return { of: 'any' };
  if (e.k === 'ref' && e.path.length === 1 && ['string', 'number', 'bool', 'any'].includes(e.path[0])) return { of: e.path[0] as 'string' };
  if (e.k === 'call' && ['list', 'map'].includes(e.name) && e.args.length === 1) {
    const each = wanted(e.args[0]);
    if (['string', 'number', 'bool'].includes(each.of)) return { of: e.name as 'list', each: each.of as 'string' };
  }
  if (e.k === 'call' && ['list', 'map', 'set', 'object', 'tuple'].includes(e.name)) fault(e.at, `模擬環境不支援型別 ${e.name}(…)（只有 string、number、bool，以及它們的 list(…) 與 map(…)）`);
  return fault(e.at, 'Invalid type specification', 'A type specification is either a primitive type keyword (bool, number, string) or a complex type constructor call, like list(string).');
}
/** A value as a type constraint has it. */
export function fit(v: Value, to: Wanted): { value: Value } | { error: string } {
  if (to.of === 'any' || v === null || isUnknown(v)) return { value: v };
  if (to.of === 'list' || to.of === 'map') {
    if (to.of === 'list' ? !isList(v) : !isMap(v)) return { error: `${to.of} of ${to.each} required` };
    const entries = Object.entries(v as Value[]).map(([k, x]) => [k, convert(x, to.each)] as const), wrong = entries.find(([, x]) => 'error' in x);
    if (wrong) return { error: `element ${to.of === 'list' ? wrong[0] : `"${wrong[0]}"`}: ${(wrong[1] as { error: string }).error}` };
    const values = entries.map(([k, x]) => [k, (x as { value: Value }).value] as const);
    return { value: to.of === 'list' ? values.map(([, x]) => x) : Object.fromEntries(values) };
  }
  return convert(v, to.of);
}
/** A value written on the command line or in the environment: text for string, number and bool, HCL for the rest. */
function literal(text: string, to: Wanted): Value {
  if (to.of !== 'list' && to.of !== 'map') return text;
  const e = parseExpr('<value for var>', text), r = 'error' in e ? e : evaluate(e.expr, NOTHING);
  if ('error' in r) throw new HclFault({ severity: 'error', summary: r.error.summary, detail: r.error.detail });
  return r.value;
}

export function variablesOf(c: Config, from: VarSources): { values: Map<string, Value>; diags: Diag[]; missing: string[] } {
  const given = new Map<string, Given>(), diags: Diag[] = [], values = new Map<string, Value>(), missing: string[] = [];
  const guard = (read: () => void) => { try { read(); } catch (e) { if (!(e instanceof HclFault)) throw e; diags.push(e.diag); } };
  const file = (name: string) => guard(() => {
    const r = from.read(name);
    if ('error' in r) throw new HclFault({ severity: 'error', summary: 'Failed to read variables file', detail: `Given variables file ${name} does not exist.` });
    if (name.endsWith('.json')) throw new HclFault({ severity: 'error', summary: `模擬環境不支援 ${name}`, detail: '真正的 terraform 讀得懂 JSON 的變數檔；模擬環境只讀 .tfvars。請改寫成 .tfvars 檔，或把它移出這個資料夾。' });
    const p = parseHcl(name, r.text);
    if ('error' in p) throw new HclFault(p.error);
    for (const b of p.body.blocks) fault(b.at, 'Unexpected block', `Blocks of type "${b.type}" are not expected here.`);
    for (const a of p.body.attrs) {
      const v = evaluate(a.expr, NOTHING);
      if ('error' in v) diags.push(v.error);
      else if (c.variables.has(a.name)) given.set(a.name, { value: v.value, at: a.expr.at, text: r.text });
      else diags.push({ severity: 'warning', summary: 'Value for undeclared variable', detail: `The root module does not declare a variable named "${a.name}" but a value was found in file "${name}". If you meant to use this value, add a "variable" block to the configuration.` });
    }
  });
  const typed = (name: string, text: string, how: string) => { const v = c.variables.get(name)!; given.set(name, { value: literal(text, wanted(v.type)), from: how }); };
  for (const name of c.variables.keys()) if (Object.hasOwn(from.env, `TF_VAR_${name}`)) guard(() => typed(name, from.env[`TF_VAR_${name}`], `using the TF_VAR_${name} environment variable`));
  for (const name of ['terraform.tfvars', 'terraform.tfvars.json', ...from.names.filter(n => /\.auto\.tfvars(\.json)?$/.test(n)).sort()]) if (from.names.includes(name)) file(name);
  for (const o of from.options) {
    if (o.kind === 'file') { file(o.name); continue; }
    guard(() => {
      const m = /^([^=]+)=([\s\S]*)$/.exec(o.text), name = m?.[1].trim();
      if (!m || !name) throw new HclFault({ severity: 'error', summary: 'Invalid -var option', detail: `The given -var option "${o.text}" is not correctly specified. Must be a variable name and value separated by an equals sign, like -var="key=value".` });
      if (!c.variables.has(name)) throw new HclFault({ severity: 'error', summary: 'Value for undeclared variable', detail: `A variable named "${name}" was assigned on the command line, but the root module does not declare a variable of that name. To use this value, add a "variable" block to the configuration.` });
      typed(name, m[2], `using -var="${name}=..."`);
    });
  }
  for (const v of c.variables.values()) guard(() => {
    const at = v.block.at, to = wanted(v.type), g = given.get(v.name);
    if (!g && !v.default) { missing.push(v.name); throw new HclFault({ severity: 'error', summary: 'No value for required variable', at, detail: `The root module input variable "${v.name}" is not set, and has no default value. Use a -var or -var-file command line argument to provide a value for this variable.` }); }
    const d = g ? undefined : evaluate(v.default!, NOTHING);
    if (d && 'error' in d) throw new HclFault(d.error);
    const r = fit(g ? g.value : (d as { value: Value }).value, to);
    if ('error' in r) {
      if (!g) return fault(v.default!.at, 'Invalid default value for variable', `This default value is not compatible with the variable's type constraint: ${r.error}.`);
      if (g.at && v.sensitive) return fault(at, 'Invalid value for input variable', `The given value is not suitable for var.${v.name}, which is sensitive: ${r.error}. Invalid value defined at ${spanOf(g.text, g.at)}.`);
      return g.at ? fault(g.at, 'Invalid value for input variable', `The given value is not suitable for var.${v.name} declared at ${declaredAt(v)}: ${r.error}.`)
        : fault(at, 'Invalid value for input variable', `Unsuitable value for var.${v.name} set ${g.from}: ${r.error}.`);
    }
    values.set(v.name, r.value);
  });
  return { values, diags, missing };
}

/** The validation rules that a value breaks (a module's variable got its value where the module is called). */
export function brokenRules(c: Config, scope: Scope): Diag[] {
  return [...c.variables.values()].flatMap(v => v.rules.flatMap((rule): Diag[] => {
    const r = evaluate(rule.condition, scope);
    if ('error' in r) return [r.error];
    if (r.value !== false) return [];
    const value = scope.ref(['var', v.name], rule.at), shown = 'value' in value && !value.sensitive && typeof value.value !== 'object' ? [`var.${v.name} is ${JSON.stringify(value.value)}`] : [];
    const at = c.within?.call.args.find(a => a.name === v.name)?.expr.at ?? v.block.at;
    return [{ severity: 'error', summary: 'Invalid value for variable', at, values: shown, detail: `${rule.message}\n\nThis was checked by the validation rule at ${rule.at.file}:${rule.at.line},${rule.at.col}-${rule.at.col + 'validation'.length}.` }];
  }));
}
