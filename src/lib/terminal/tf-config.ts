import { fault, HclFault, unsupported, type Diag, type Pos } from './hcl-lex';
import { parseHcl, type Attr, type Block, type Body, type Expr } from './hcl-parse';
import { refsOf } from './hcl-eval';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3, §5): the configuration of a folder's .tf files — its
 * resources, variables, locals and outputs (what is wrong with them: tf-scope.ts). Blocks and meta-arguments the simulation
 * does not have are reported with their line. E43 (docs/curriculum/CLD0_E43_STATE.md §3): module blocks, one level deep, and
 * sensitive, and a backend block, from the tf-state profile on; below it they are reported like the rest.
 */
export interface Resource { address: string; type: string; name: string; block: Block; attrs: readonly Attr[]; dependsOn?: Attr }
export interface Variable { name: string; block: Block; type?: Expr; default?: Expr; description?: string; rules: { condition: Expr; message: string; at: Pos }[]; sensitive?: true }
export interface Output { name: string; value: Expr; block: Block; dependsOn?: Attr; sensitive?: true }
/** A module block: where the module is, the values of its variables, and (once it is read) the module's own configuration. */
export interface ModuleCall { name: string; block: Block; source: string; args: readonly Attr[]; dependsOn?: Attr; child?: Config }
export interface Config {
  /** The files' texts (a diagnostic shows its source line) and top-level blocks (and names the one it is in). */
  files: ReadonlyMap<string, string>; bodies: ReadonlyMap<string, Body>;
  resources: Map<string, Resource>; variables: Map<string, Variable>; locals: Map<string, Attr>; outputs: Map<string, Output>;
  provider?: { source: string; constraint?: string }; region?: Attr; requiredVersion?: string;
  /** E43: the module blocks (undefined below the tf-state profile), where the state is kept, and whose module this configuration is. */
  modules?: Map<string, ModuleCall>; backend?: { type: string; block: Block }; within?: { parent: Config; call: ModuleCall; dir: string };
  /** E44: the provider has networks, security groups, load balancers and databases (the tf-network profile). */
  networks?: true;
}
/** What a configuration is read as: with what E43 and E44 add, and as the module of a call. */
export interface Reading { modules?: boolean; networks?: boolean; within?: Config['within'] }

const META = ['count', 'for_each', 'provider'];
const NOT_HERE = ['module', 'data', 'moved', 'import', 'removed', 'check', 'ephemeral', 'action'];
const FLAGS = ['sensitive', 'ephemeral', 'nullable', 'precondition'];
export const attr = (b: Block, name: string) => b.attrs.find(a => a.name === name);
const range = (at: Pos, text: string) => `${at.file}:${at.line},${at.col}-${at.col + text.length}`;
/** A place inside a block's header: the error names the block it is in. */
export const within = (b: Block): Pos => ({ ...b.at, col: b.at.col + 1 });
export const textOf = (e: Expr | undefined) => e?.k === 'lit' && typeof e.value === 'string' ? e.value : undefined;

/** The folder's configuration files, as Terraform chooses them: .tf and .tf.json. */
export const isConfigFile = (name: string) => /\.tf(\.json)?$/.test(name);
/** Reads the .tf files (name → text, in name order). The first problem of each file or block is reported. */
export function loadConfig(files: ReadonlyMap<string, string>, as: Reading = {}): { config: Config; diags: Diag[] } {
  const bodies = new Map<string, Body>(), diags: Diag[] = [];
  const config: Config = { files, bodies, resources: new Map(), variables: new Map(), locals: new Map(), outputs: new Map(), ...as.modules ? { modules: new Map() } : {}, ...as.networks ? { networks: true } : {}, ...as.within ? { within: as.within } : {} };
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

/** sensitive = true (E43); below the tf-state profile only() reports the argument. */
function marked(c: Config, b: Block): { sensitive?: true } {
  const e = c.modules && attr(b, 'sensitive')?.expr;
  if (!e) return {};
  if (refsOf(e).length) fault(refsOf(e)[0].at, 'Variables not allowed', 'Variables may not be used here.');
  if (e.k !== 'lit' || ![true, false, 'true', 'false'].includes(e.value as boolean)) fault(e.at, 'Unsuitable value type', 'Unsuitable value: a bool is required');
  return String((e as { value: unknown }).value) === 'true' ? { sensitive: true } : {};
}

/** Terraform's other backends; any other name is an error of terraform init. */
const BACKENDS = ['azurerm', 'consul', 'cos', 'gcs', 'inmem', 'kubernetes', 'local', 'oci', 'oss', 'pg', 'remote', 's3'];
function backend(c: Config, b: Block) {
  if (c.within) unsupported(b.at, '模組裡的 backend 區塊（state 放在哪裡由根模組決定）');
  labels(b, 'type');
  const type = b.labels[0], old = c.backend?.block;
  if (old) fault(b.at, "Duplicate 'backend' configuration block", `A module may have only one 'backend' configuration block. The backend was previously configured at ${range(old.at, `backend "${old.labels[0]}"`)}.`);
  if (BACKENDS.includes(type)) unsupported(b.at, `backend "${type}"（只有 backend "http"，或不寫 backend 區塊）`);
  for (const x of b.blocks) extraBlock(x.at, x.type);
  c.backend = { type, block: b };
}

function top(c: Config, b: Block) {
  const more = c.modules ? ['sensitive'] : [];
  if (c.within && ['module', 'provider'].includes(b.type)) unsupported(b.at, `模組裡的 ${b.type} 區塊${b.type === 'module' ? '（只有一層模組）' : ''}`);
  switch (b.type) {
    case 'terraform': {
      labels(b);
      for (const x of b.blocks) {
        if (x.type === 'backend' && c.modules) { backend(c, x); continue; }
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
        ...marked(c, b),
        rules: b.blocks.filter(x => x.type === 'validation').map(x => { only(x, ['condition', 'error_message']); return { condition: needed(x, 'condition').expr, message: textOf(needed(x, 'error_message').expr) ?? '', at: x.at }; }),
      });
      only(b, ['type', 'default', 'description', ...more], ['validation']);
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
      c.outputs.set(name, { name, value: needed(b, 'value').expr, block: b, ...attr(b, 'depends_on') ? { dependsOn: attr(b, 'depends_on') } : {}, ...marked(c, b) });
      only(b, ['value', 'description', 'depends_on', ...more]);
      return;
    }
    case 'module': {
      if (!c.modules) return unsupported(b.at, b.type);
      labels(b, 'name');
      const name = b.labels[0], old = c.modules.get(name), source = needed(b, 'source').expr;
      if (old) fault(b.at, 'Duplicate module call', `A module call named "${name}" was already defined at ${range(old.block.at, `module "${name}"`)}. Module calls must have unique names within a module.`);
      for (const a of b.attrs) if (['count', 'for_each', 'providers', 'version'].includes(a.name)) unsupported(a.at, a.name);
      for (const x of b.blocks) extraBlock(x.at, x.type);
      const from = textOf(source) ?? unsupported(source.at, '用運算式寫的 source（請直接寫路徑）');
      if (!/^\.\.?\//.test(from)) unsupported(source.at, `${from} 這個來源（只有 ./ 或 ../ 開頭的本機路徑）`);
      c.modules.set(name, { name, block: b, source: from, args: b.attrs.filter(a => !['source', 'depends_on'].includes(a.name)), ...attr(b, 'depends_on') ? { dependsOn: attr(b, 'depends_on') } : {} });
      return;
    }
    default: (NOT_HERE.includes(b.type) ? unsupported : extraBlock)(b.at, b.type);
  }
}
