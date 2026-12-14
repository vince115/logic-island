import { fault, HclFault, unsupported, type Diag, type Pos } from './hcl-lex';
import { parseHcl, type Attr, type Block, type Body, type Expr } from './hcl-parse';
import { evaluate, refsOf, UNKNOWN, type Scope, type Value } from './hcl-eval';
import { convert, graphOf } from './tf-graph';
import { RESOURCES, type Attrs } from './tf-provider';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3, §5): the configuration of a folder's .tf files — its
 * resources, variables, locals and outputs, what is wrong with them (undeclared names, arguments, types, cycles), and the
 * order their references give. Blocks and meta-arguments the simulation does not have are reported with their line.
 */
export interface Resource { address: string; type: string; name: string; block: Block; attrs: readonly Attr[]; dependsOn?: Attr }
export interface Variable { name: string; block: Block; type?: Expr; default?: Expr; description?: string; rules: { condition: Expr; message: string; at: Pos }[] }
export interface Output { name: string; value: Expr; block: Block; dependsOn?: Attr }
export interface Config {
  /** The files' texts (a diagnostic shows its source line) and top-level blocks (and names the one it is in). */
  files: ReadonlyMap<string, string>; bodies: ReadonlyMap<string, Body>;
  resources: Map<string, Resource>; variables: Map<string, Variable>; locals: Map<string, Attr>; outputs: Map<string, Output>;
  provider?: { source: string; constraint?: string }; region?: Attr; requiredVersion?: string;
}

const META = ['count', 'for_each', 'provider'];
const NOT_HERE = ['module', 'data', 'moved', 'import', 'removed', 'check', 'ephemeral', 'action'];
const FLAGS = ['sensitive', 'ephemeral', 'nullable', 'precondition'];
const attr = (b: Block, name: string) => b.attrs.find(a => a.name === name);
const range = (at: Pos, text: string) => `${at.file}:${at.line},${at.col}-${at.col + text.length}`;
/** A place inside a block's header: the error names the block it is in. */
export const within = (b: Block): Pos => ({ ...b.at, col: b.at.col + 1 });
const textOf = (e: Expr | undefined) => e?.k === 'lit' && typeof e.value === 'string' ? e.value : undefined;

/** Reads the .tf files (name → text, in name order). The first problem of each file or block is reported. */
/** The folder's configuration files, as Terraform chooses them: .tf and .tf.json. */
export const isConfigFile = (name: string) => /\.tf(\.json)?$/.test(name);
export function loadConfig(files: ReadonlyMap<string, string>): { config: Config; diags: Diag[] } {
  const bodies = new Map<string, Body>(), diags: Diag[] = [];
  const config: Config = { files, bodies, resources: new Map(), variables: new Map(), locals: new Map(), outputs: new Map() };
  for (const [name, text] of files) {
    if (name.endsWith('.json')) { diags.push({ severity: 'error', summary: `模擬環境不支援 ${name}`, detail: '真正的 terraform 會把 .tf.json 和 .tf 一起當成設定讀取；模擬環境只讀 .tf。請改寫成 .tf 檔，或把它移出這個資料夾。' }); continue; }
    const r = parseHcl(name, text);
    if ('error' in r) { diags.push(r.error); continue; }
    bodies.set(name, r.body);
    const each = (read: () => void) => { try { read(); } catch (e) { if (!(e instanceof HclFault)) throw e; diags.push(e.diag); } };
    for (const a of r.body.attrs) each(() => fault(a.at, 'Unsupported argument', `An argument named "${a.name}" is not expected here.`));
    for (const b of r.body.blocks) each(() => top(config, b));
  }
  return { config, diags };
}
function labels(b: Block, ...names: string[]) {
  if (b.labels.length < names.length) fault(b.at, `Missing ${names[b.labels.length]} for ${b.type}`, `All ${b.type} blocks must have ${names.length} label${names.length > 1 ? 's' : ''} (${names.join(', ')}).`);
  if (b.labels.length > names.length) fault(b.at, `Extraneous label for ${b.type}`, names.length ? `Only ${names.length} labels (${names.join(', ')}) are expected for ${b.type} blocks.` : `No labels are expected for ${b.type} blocks.`);
}
/** Only these arguments and blocks may stand in a block. */
function only(b: Block, attrs: readonly string[], blocks: readonly string[] = []) {
  for (const a of b.attrs) if (!attrs.includes(a.name)) (FLAGS.includes(a.name) ? unsupported : extra)(a.at, a.name);
  for (const x of b.blocks) if (!blocks.includes(x.type)) (FLAGS.includes(x.type) ? unsupported : extraBlock)(x.at, x.type);
}
const extra = (at: Pos, name: string) => fault(at, 'Unsupported argument', `An argument named "${name}" is not expected here.`);
const extraBlock = (at: Pos, type: string) => fault(at, 'Unsupported block type', `Blocks of type "${type}" are not expected here.`);
const needed = (b: Block, name: string): Attr => attr(b, name) ?? fault(within(b), 'Missing required argument', `The argument "${name}" is required, but no definition was found.`);

function top(c: Config, b: Block) {
  switch (b.type) {
    case 'terraform': {
      labels(b);
      for (const x of b.blocks) {
        if (['backend', 'cloud', 'provider_meta'].includes(x.type)) unsupported(x.at, x.type);
        if (x.type !== 'required_providers') extraBlock(x.at, x.type);
        for (const a of x.attrs) {
          const of = a.expr.k === 'map' ? new Map(a.expr.entries.map(e => [textOf(e.key), e.value])) : new Map<string | undefined, Expr>();
          if (a.name !== 'egret') unsupported(a.at, `${a.name} 這個 provider（只有 egret）`);
          const constraint = textOf(of.get('version') ?? a.expr);
          c.provider = { source: textOf(of.get('source')) ?? `hashicorp/${a.name}`, ...constraint !== undefined ? { constraint } : {} };
        }
      }
      only({ ...b, blocks: [] }, ['required_version']);
      c.requiredVersion = textOf(attr(b, 'required_version')?.expr);
      return;
    }
    case 'provider':
      labels(b, 'name');
      if (b.labels[0] !== 'egret') unsupported(b.at, `${b.labels[0]} 這個 provider（只有 egret）`);
      if (attr(b, 'alias')) unsupported(attr(b, 'alias')!.at, 'alias');
      only(b, ['region']);
      c.region = attr(b, 'region');
      return;
    case 'resource': {
      labels(b, 'type', 'name');
      const [type, name] = b.labels, address = `${type}.${name}`, old = c.resources.get(address);
      if (old) fault(b.at, `Duplicate resource "${type}" configuration`, `A ${type} resource named "${name}" was already declared at ${range(old.block.at, `resource "${type}" "${name}"`)}. Resource names must be unique per type in each module.`);
      for (const a of b.attrs) if (META.includes(a.name)) unsupported(a.at, a.name);
      for (const x of b.blocks) if (['lifecycle', 'provisioner', 'connection', 'dynamic'].includes(x.type)) unsupported(x.at, x.type);
      c.resources.set(address, { address, type, name, block: b, attrs: b.attrs.filter(a => a.name !== 'depends_on'), ...attr(b, 'depends_on') ? { dependsOn: attr(b, 'depends_on') } : {} });
      for (const x of b.blocks) extraBlock(x.at, x.type);
      return;
    }
    case 'variable': {
      labels(b, 'name');
      const name = b.labels[0], old = c.variables.get(name);
      if (old) fault(b.at, 'Duplicate variable declaration', `A variable named "${name}" was already declared at ${range(old.block.at, `variable "${name}"`)}. Variable names must be unique within a module.`);
      const type = attr(b, 'type')?.expr, value = attr(b, 'default')?.expr;
      c.variables.set(name, {
        name, block: b, ...type ? { type } : {}, ...value ? { default: value } : {}, description: textOf(attr(b, 'description')?.expr),
        rules: b.blocks.filter(x => x.type === 'validation').map(x => { only(x, ['condition', 'error_message']); return { condition: needed(x, 'condition').expr, message: textOf(needed(x, 'error_message').expr) ?? '', at: x.at }; }),
      });
      only(b, ['type', 'default', 'description'], ['validation']);
      for (const r of value ? refsOf(value) : []) fault(r.at, 'Variables not allowed', 'Variables may not be used here.');
      return;
    }
    case 'locals':
      labels(b);
      for (const a of b.attrs) {
        const old = c.locals.get(a.name);
        if (old) fault(a.at, 'Duplicate local value definition', `A local value named "${a.name}" was already defined at ${range(old.at, a.name)}. Local value names must be unique within a module.`);
        c.locals.set(a.name, a);
      }
      for (const x of b.blocks) extraBlock(x.at, x.type);
      return;
    case 'output': {
      labels(b, 'name');
      const name = b.labels[0], old = c.outputs.get(name);
      if (old) fault(b.at, 'Duplicate output definition', `An output named "${name}" was already defined at ${range(old.block.at, `output "${name}"`)}. Output names must be unique within a module.`);
      c.outputs.set(name, { name, value: needed(b, 'value').expr, block: b, ...attr(b, 'depends_on') ? { dependsOn: attr(b, 'depends_on') } : {} });
      only(b, ['value', 'description', 'depends_on']);
      return;
    }
    default: (NOT_HERE.includes(b.type) ? unsupported : extraBlock)(b.at, b.type);
  }
}

/** What references mean: the variables' values, a resource's attributes (undefined: not known yet) and the files. */
export interface Env { vars: ReadonlyMap<string, Value>; resource(address: string): Attrs | undefined; file: Scope['file'] }
export function scopeOf(c: Config, env: Env): Scope {
  const busy = new Set<string>();
  const scope: Scope = {
    file: env.file,
    ref(path, at) {
      try {
        const [kind, name] = path;
        if (['each', 'count', 'self', 'module', 'data', 'terraform'].includes(kind)) unsupported(at, `${kind} 的參照`);
        if (path.length < 2) fault(at, 'Invalid reference', 'A reference to a resource type must be followed by at least one attribute access, specifying the resource name.');
        if (kind === 'path') return { value: '.' };
        if (kind === 'var') {
          if (!c.variables.has(name)) fault(at, 'Reference to undeclared input variable', `An input variable with the name "${name}" has not been declared. This variable can be declared with a variable "${name}" {} block.`);
          return { value: env.vars.get(name) ?? (env.vars.has(name) ? null : UNKNOWN) };
        }
        if (kind === 'local') {
          const l = c.locals.get(name) ?? fault(at, 'Reference to undeclared local value', `A local value with the name "${name}" has not been declared.`);
          if (busy.has(name)) fault(undefined, `Cycle: ${[...busy].map(n => `local.${n}`).join(', ')}`);
          busy.add(name);
          const r = evaluate(l.expr, scope);
          busy.delete(name);
          return r;
        }
        const address = `${kind}.${name}`, spec = RESOURCES[kind];
        if (!c.resources.has(address)) fault(at, 'Reference to undeclared resource', `A managed resource "${kind}" "${name}" has not been declared in the root module.`);
        if (path.length > 2 && spec && !Object.hasOwn(spec.attributes, path[2])) fault(at, 'Unsupported attribute', `This object has no argument, nested block, or exported attribute named "${path[2]}".`);
        const of = env.resource(address);
        return { value: !of ? UNKNOWN : path.length > 2 ? of[path[2]] ?? null : { ...of } };
      } catch (e) {
        if (e instanceof HclFault) return { error: e.diag };
        throw e;
      }
    },
  };
  return scope;
}

/** A resource's arguments with the values its expressions have now; missing ones get their default. */
export function argumentsOf(r: Resource, scope: Scope): { attrs: Record<string, Value> } | { error: Diag } {
  const spec = RESOURCES[r.type], attrs: Record<string, Value> = {};
  for (const [name, a] of Object.entries(spec.attributes)) if (a.use === 'optional') attrs[name] = a.default ?? null;
  for (const a of r.attrs) {
    const got = evaluate(a.expr, scope);
    if ('error' in got) return got;
    const as = convert(got.value, spec.attributes[a.name].type);
    if ('error' in as) return { error: { severity: 'error', summary: 'Incorrect attribute value type', detail: `Inappropriate value for attribute "${a.name}": ${as.error}.`, at: a.expr.at } };
    if (as.value !== null) attrs[a.name] = as.value;
  }
  return { attrs };
}

/** What is wrong with a configuration before any value is known (terraform validate; plan and apply check it first). */
export function problemsOf(c: Config, file: Scope['file']): Diag[] {
  const diags: Diag[] = [], scope = scopeOf(c, { vars: new Map(), resource: () => undefined, file });
  const error = (at: Pos, summary: string, detail: string) => { diags.push({ severity: 'error', summary, detail, at }); };
  const check = (e: Expr) => { const r = evaluate(e, scope); if ('error' in r) diags.push(r.error); return r; };
  for (const r of c.resources.values()) {
    const spec = RESOURCES[r.type];
    if (!spec) { error(within(r.block), 'Invalid resource type', `The provider registry.example/shirasagi/egret does not support resource type "${r.type}".`); continue; }
    for (const [name, a] of Object.entries(spec.attributes)) if (a.use === 'required' && !r.attrs.some(x => x.name === name)) error(within(r.block), 'Missing required argument', `The argument "${name}" is required, but no definition was found.`);
    const unknown = r.attrs.filter(a => !Object.hasOwn(spec.attributes, a.name)), fixed = r.attrs.filter(a => spec.attributes[a.name]?.use === 'computed');
    for (const a of unknown) error(a.at, 'Unsupported argument', `An argument named "${a.name}" is not expected here.`);
    for (const a of fixed) error(a.at, 'Value for unconfigurable attribute', `Can't configure a value for "${a.name}": its value will be decided automatically based on the result of applying this configuration.`);
    if (unknown.length || fixed.length) continue;
    for (const a of r.attrs) { const got = argumentsOf({ ...r, attrs: [a] }, scope); if ('error' in got) diags.push(got.error); }
  }
  for (const a of c.locals.values()) check(a.expr);
  for (const o of c.outputs.values()) check(o.value);
  if (c.region) check(c.region.expr);
  for (const v of c.variables.values()) for (const rule of v.rules) check(rule.condition);
  for (const r of [...c.resources.values(), ...c.outputs.values()]) if (r.dependsOn) {
    const e = r.dependsOn.expr;
    if (e.k !== 'list' || e.items.some(x => x.k !== 'ref')) error(e.at, 'Invalid expression', 'A static list expression is required.');
    else for (const x of e.items) check(x);
  }
  const { cycle } = graphOf(c);
  if (cycle.length) diags.push({ severity: 'error', summary: `Cycle: ${cycle.join(', ')}` });
  return [...new Map(diags.map(d => [`${d.summary}|${d.at?.file}|${d.at?.line}|${d.at?.col}`, d])).values()];
}
