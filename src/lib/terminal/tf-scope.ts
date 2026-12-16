import { fault, HclFault, unsupported, type Diag, type Pos } from './hcl-lex';
import { evaluate, isUnknown, UNKNOWN, type Found, type Scope, type Value } from './hcl-eval';
import type { Expr } from './hcl-parse';
import { within, type Config, type Output, type Resource, type Variable } from './tf-config';
import { addressIn, configsOf, convert, graphOf, placeOf } from './tf-graph';
import { resourcesOf } from './tf-network';
import { type Attrs, type ResourceSpec } from './tf-provider';
import { declaredAt, fit, NOTHING, spanOf, wanted } from './tf-vars';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3, §5): what the names in a configuration stand for, and what is
 * wrong with them (undeclared names, arguments, types, cycles). E43 (docs/curriculum/CLD0_E43_STATE.md §3): each module
 * has names of its own — its variables get their values where the module is called, and outside only its outputs can be
 * used — and what is made from a sensitive value is sensitive.
 */
/** What references mean: the root's variables, a resource's attributes by its whole address (undefined: not known yet), which of them are sensitive, and the files. */
export interface Env { vars: ReadonlyMap<string, Value>; resource(address: string): Attrs | undefined; secrets?(address: string): readonly string[]; file: Scope['file'] }
const mark = (is: boolean | undefined): { sensitive?: true } => is ? { sensitive: true } : {};

/** The names of a configuration and of every module it calls. */
export function scopesOf(env: Env): (c: Config) => Scope {
  const made = new Map<Config, Scope>(), busy: string[] = [];
  const once = (what: string, go: () => Found | { error: Diag }) => {
    if (busy.includes(what)) fault(undefined, `Cycle: ${busy.join(', ')}`);
    busy.push(what);
    try { return go(); } finally { busy.pop(); }
  };
  const argument = (c: Config, v: Variable): Found | { error: Diag } => {
    const { parent, call } = c.within!, a = call.args.find(x => x.name === v.name);
    const got = a ? evaluate(a.expr, scope(parent)) : v.default ? evaluate(v.default, NOTHING) : { value: UNKNOWN };
    if ('error' in got) return got;
    const as = fit(got.value, wanted(v.type)), named = `${placeOf(c)}.var.${v.name}`;
    if ('value' in as) return { value: as.value, ...mark(got.sensitive || v.sensitive) };
    if (!a) return fault(v.default!.at, 'Invalid default value for variable', `This default value is not compatible with the variable's type constraint: ${as.error}.`);
    return v.sensitive ? fault(v.block.at, 'Invalid value for input variable', `The given value is not suitable for ${named}, which is sensitive: ${as.error}. Invalid value defined at ${spanOf(parent.files.get(a.expr.at.file), a.expr.at)}.`)
      : fault(a.expr.at, 'Invalid value for input variable', `The given value is not suitable for ${named} declared at ${declaredAt(v)}: ${as.error}.`);
  };
  const output = (call: string, child: Config, o: Output) => once(`module.${call}.output.${o.name}`, () => { const r = evaluate(o.value, scope(child)); return 'error' in r ? r : { value: r.value, ...mark(r.sensitive || o.sensitive) }; });
  const find = (c: Config, path: readonly string[], at: Pos): Found | { error: Diag } => {
    const [kind, name, third] = path, here = placeOf(c) || 'the root module';
    if (['each', 'count', 'self', 'data', 'terraform'].includes(kind) || (kind === 'module' && !c.modules)) unsupported(at, `${kind} 的參照`);
    if (path.length < 2) fault(at, 'Invalid reference', kind === 'module' ? 'The "module" object cannot be accessed directly. Instead, access one of its attributes.' : 'A reference to a resource type must be followed by at least one attribute access, specifying the resource name.');
    if (kind === 'path') return { value: name === 'module' && c.within ? c.within.dir : '.' };
    if (kind === 'var') {
      const v = c.variables.get(name) ?? fault(at, 'Reference to undeclared input variable', `An input variable with the name "${name}" has not been declared. This variable can be declared with a variable "${name}" {} block.`);
      return c.within ? once(addressIn(c, `var.${name}`), () => argument(c, v)) : { value: env.vars.get(name) ?? (env.vars.has(name) ? null : UNKNOWN), ...mark(v.sensitive) };
    }
    if (kind === 'local') {
      const l = c.locals.get(name) ?? fault(at, 'Reference to undeclared local value', `A local value with the name "${name}" has not been declared.`);
      return once(addressIn(c, `local.${name}`), () => evaluate(l.expr, scope(c)));
    }
    if (kind === 'module') {
      const { child } = c.modules!.get(name) ?? fault(at, 'Reference to undeclared module', `No module call named "${name}" is declared in ${here}.`);
      if (!child) return { value: UNKNOWN };
      if (third !== undefined) return output(name, child, child.outputs.get(third) ?? fault(at, 'Unsupported attribute', `This object does not have an attribute named "${third}".`));
      const all = [...child.outputs.values()].map(o => [o.name, output(name, child, o)] as const), bad = all.find(([, r]) => 'error' in r);
      return bad ? bad[1] : { value: Object.fromEntries(all.map(([n, r]) => [n, (r as Found).value])), ...mark(all.some(([, r]) => (r as Found).sensitive)) };
    }
    const address = `${kind}.${name}`, spec = resourcesOf(!!c.networks)[kind];
    if (!c.resources.has(address)) fault(at, 'Reference to undeclared resource', `A managed resource "${kind}" "${name}" has not been declared in ${here}.`);
    if (third !== undefined && spec && !Object.hasOwn(spec.attributes, third)) fault(at, 'Unsupported attribute', `This object has no argument, nested block, or exported attribute named "${third}".`);
    const whole = addressIn(c, address), of = env.resource(whole), secrets = env.secrets?.(whole) ?? [];
    return { value: !of ? UNKNOWN : third !== undefined ? of[third] ?? null : { ...of }, ...mark(third !== undefined ? secrets.includes(third) : secrets.length > 0) };
  };
  function scope(c: Config): Scope {
    const old = made.get(c);
    if (old) return old;
    const its: Scope = {
      file: env.file,
      ref(path, at) {
        try { return find(c, path, at); } catch (e) {
          if (e instanceof HclFault) return { error: e.diag };
          throw e;
        }
      },
    };
    made.set(c, its);
    return its;
  }
  return scope;
}

/** A resource's arguments with the values its expressions have now (missing ones get their default), and which of them are sensitive. */
export function argumentsOf(spec: ResourceSpec, r: Resource, scope: Scope): { attrs: Record<string, Value>; sensitive: string[] } | { error: Diag } {
  const attrs: Record<string, Value> = {}, sensitive: string[] = [];
  for (const [name, a] of Object.entries(spec.attributes)) if (a.use === 'optional') attrs[name] = a.default ?? null;
  for (const a of r.attrs) {
    const got = evaluate(a.expr, scope);
    if ('error' in got) return got;
    const as = convert(got.value, spec.attributes[a.name].type);
    if ('error' in as) return { error: { severity: 'error', summary: 'Incorrect attribute value type', detail: `Inappropriate value for attribute "${a.name}": ${as.error}.`, at: a.expr.at } };
    if (as.value !== null) attrs[a.name] = as.value;
    if ((got.sensitive || spec.attributes[a.name].secret) && as.value !== null) sensitive.push(a.name);
  }
  return { attrs, sensitive: sensitive.sort() };
}

/** E44: what is wrong when exactly one of some arguments is wanted (validators ExactlyOneOf of terraform-plugin-framework); nothing as long as one of them is not known. */
export function oneOf(spec: ResourceSpec, r: Resource, attrs: Attrs): Diag | undefined {
  const all = spec.oneOf ?? [], n = all.filter(k => (attrs[k] ?? null) !== null).length;
  return !all.length || n === 1 || all.some(k => isUnknown(attrs[k] ?? null)) ? undefined : {
    severity: 'error', summary: 'Invalid Attribute Combination', at: n ? r.attrs.find(a => a.name === all[0])!.at : within(r.block), detail: `${n || 'No'} attribute${n ? 's' : ''} specified when one (and only one) of [${all.join(',')}] is required`,
  };
}

/** A root output made from a sensitive value has to be marked so itself. */
export const leak = (c: Config, o: Output, found: Found): Diag | undefined => c.within || o.sensitive || !found.sensitive ? undefined : {
  severity: 'error', summary: 'Output refers to sensitive values', at: o.block.at,
  detail: 'To reduce the risk of accidentally exporting sensitive data that was intended to be only internal, Terraform requires that any root module output containing sensitive data be explicitly marked as sensitive, to confirm your intent.\n\nIf you do intend to export this data, annotate the output value as sensitive by adding the following argument:\n    sensitive = true',
};

/** What is wrong with a configuration and its modules before any value is known (terraform validate; plan and apply check it first). */
export function problemsOf(root: Config, file: Scope['file']): Diag[] {
  const diags: Diag[] = [], scopes = scopesOf({ vars: new Map(), resource: () => undefined, file });
  for (const c of configsOf(root)) check(c, scopes(c), diags);
  const { cycle } = graphOf(root);
  if (cycle.length) diags.push({ severity: 'error', summary: `Cycle: ${cycle.join(', ')}` });
  return [...new Map(diags.map(d => [`${d.summary}|${d.detail}|${d.at?.file}|${d.at?.line}|${d.at?.col}`, d])).values()];
}
function check(c: Config, scope: Scope, diags: Diag[]) {
  const error = (at: Pos, summary: string, detail: string) => { diags.push({ severity: 'error', summary, detail, at }); };
  const expression = (e: Expr) => { const r = evaluate(e, scope); if ('error' in r) diags.push(r.error); return r; };
  for (const r of c.resources.values()) {
    const spec = resourcesOf(!!c.networks)[r.type];
    if (!spec) { error(within(r.block), 'Invalid resource type', `The provider registry.example/shirasagi/egret does not support resource type "${r.type}".`); continue; }
    for (const [name, a] of Object.entries(spec.attributes)) if (a.use === 'required' && !r.attrs.some(x => x.name === name)) error(within(r.block), 'Missing required argument', `The argument "${name}" is required, but no definition was found.`);
    const unknown = r.attrs.filter(a => !Object.hasOwn(spec.attributes, a.name)), fixed = r.attrs.filter(a => spec.attributes[a.name]?.use === 'computed');
    for (const a of unknown) error(a.at, 'Unsupported argument', `An argument named "${a.name}" is not expected here.`);
    for (const a of fixed) error(a.at, 'Value for unconfigurable attribute', `Can't configure a value for "${a.name}": its value will be decided automatically based on the result of applying this configuration.`);
    if (unknown.length || fixed.length) continue;
    for (const a of r.attrs) { const got = argumentsOf(spec, { ...r, attrs: [a] }, scope); if ('error' in got) diags.push(got.error); }
    const got = spec.oneOf && argumentsOf(spec, r, scope), clash = got && 'attrs' in got && oneOf(spec, r, got.attrs);
    if (clash) diags.push(clash);
  }
  for (const a of c.locals.values()) expression(a.expr);
  for (const o of c.outputs.values()) { const r = expression(o.value), bad = 'value' in r && leak(c, o, r); if (bad) diags.push(bad); }
  if (c.region) expression(c.region.expr);
  for (const v of c.variables.values()) for (const rule of v.rules) expression(rule.condition);
  const calls = [...c.modules?.values() ?? []];
  for (const r of [...c.resources.values(), ...c.outputs.values(), ...calls]) if (r.dependsOn) {
    const e = r.dependsOn.expr;
    if (e.k !== 'list' || e.items.some(x => x.k !== 'ref')) error(e.at, 'Invalid expression', 'A static list expression is required.');
    else for (const x of e.items) expression(x);
  }
  for (const { block, args, child } of calls) {
    for (const v of child?.variables.values() ?? []) if (!v.default && !args.some(a => a.name === v.name)) error(within(block), 'Missing required argument', `The argument "${v.name}" is required, but no definition was found.`);
    for (const a of args) if (child && !child.variables.has(a.name)) error(a.at, 'Unsupported argument', `An argument named "${a.name}" is not expected here.`);
    for (const a of args) expression(a.expr);
  }
  if (c.within) for (const v of c.variables.values()) { const r = scope.ref(['var', v.name], v.block.at); if ('error' in r) diags.push(r.error); }
}
