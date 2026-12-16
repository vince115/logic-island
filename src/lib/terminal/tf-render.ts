import { diffLines } from './git';
import type { Diag } from './hcl-lex';
import { isList, isMap, isUnknown, same, type Value } from './hcl-eval';
import type { Config } from './tf-config';
import { partsOf } from './tf-graph';
import { countsOf, isEmpty, type Action, type Change, type Drift, type Plan, type Secrets } from './tf-plan';
import type { Attrs } from './tf-provider';
import type { TfState } from './tf-state';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): what Terraform prints — a plan, a state, outputs and the
 * box of an error — laid out as hashicorp/terraform v1.17.3 does on a terminal of 78 columns (internal/command/jsonformat
 * and internal/command/format/diagnostic.go). E43: a sensitive value is never printed here.
 */
/** A stream that is no terminal has 78 columns (internal/terminal/stream.go); text and rules keep one free, an error's box three. */
const WIDTH = 78;
export const RULE = '─'.repeat(WIDTH - 1);
/** Breaks text at spaces so that no line is longer than width (lines that start with a space stay whole, as Terraform leaves them). */
export const wrap = (text: string, width = WIDTH - 1): string[] => text.split('\n').flatMap(line => {
  if (line.startsWith(' ')) return [line];
  const out: string[] = [''];
  for (const word of line.split(' ')) {
    const last = out.at(-1)!;
    if (last && [...last].length + 1 + [...word].length > width) out.push(word);
    else out[out.length - 1] = last ? `${last} ${word}` : word;
  }
  return out;
});

/* ---- values ---- */

const quote = (s: string) => JSON.stringify(s).replaceAll('${', '$${').replaceAll('%{', '%%{');
const simple = (v: Value) => isUnknown(v) ? '(known after apply)' : typeof v === 'string' ? quote(v) : String(v);
const SYMBOL = { create: '  + ', delete: '  - ', update: '  ~ ', replace: '-/+ ', noop: '    ' } as const satisfies Record<Action, string>;
const textLines = (v: Value) => typeof v === 'string' ? (v.endsWith('\n') ? v.slice(0, -1) : v).split('\n') : [];
const changes = (a: readonly string[], b: readonly string[]): ['noop' | 'create' | 'delete', string][] => {
  const as = (what: 'noop' | 'create' | 'delete', lines: readonly string[]) => lines.map((l): ['noop' | 'create' | 'delete', string] => [what, l]);
  const out: ['noop' | 'create' | 'delete', string][] = [];
  let i = 0;
  for (const c of diffLines(a, b)) { out.push(...as('noop', a.slice(i, c.i1)), ...as('delete', a.slice(c.i1, c.i1 + c.chg1)), ...as('create', b.slice(c.i2, c.i2 + c.chg2))); i = c.i1 + c.chg1; }
  return [...out, ...as('noop', a.slice(i))];
};

/** One "name = value" of a plan: what it was and what it becomes (null: nothing), indented by some spaces plus the symbol's column. */
function entry(indent: number, label: string, before: Value, after: Value, o: { tail?: string; all?: boolean; bare?: boolean; hide?: boolean; remarked?: boolean; set?: boolean } = {}): string[] {
  const action: Action = same(before, after) ? o.remarked ? 'update' : 'noop' : before === null ? 'create' : after === null ? 'delete' : 'update', pad = ' '.repeat(indent);
  const head = `${pad}${SYMBOL[action]}${label}`, tail = o.tail ?? '', end = action === 'delete' && !o.bare ? ' -> null' : '', some = after ?? before;
  const inner = (what: 'noop' | 'create' | 'delete', v: string) => `${pad}    ${SYMBOL[what]}${v}`;
  if (o.hide) return [`${head}(sensitive value)${end}${tail}`];
  if (isMap(some) && (before === null || isMap(before))) {
    const a = before ?? {}, b = (after ?? {}) as Record<string, Value>, keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(), width = Math.max(0, ...keys.map(k => quote(k).length));
    if (!keys.length) return [`${head}{}${end}${tail}`];
    const shown = keys.filter(k => action !== 'update' || o.all || !same(a[k] ?? null, b[k] ?? null)), hidden = keys.length - shown.length;
    return [`${head}{${tail}`, ...shown.flatMap(k => entry(indent + 4, `${quote(k).padEnd(width)} = `, a[k] ?? null, b[k] ?? null, { bare: action === 'delete' })), ...hidden ? [inner('noop', `# (${hidden} unchanged element${hidden > 1 ? 's' : ''} hidden)`)] : [], `${pad}    }${end}`];
  }
  if (o.set && before !== null && isList(before) && before.length && isUnknown(after)) return [`${head}[`, ...before.map(v => inner('delete', `${simple(v)},`)), `${pad}    ] -> (known after apply)${tail}`]; // renderers/unknown.go
  if (isList(some) && (before === null || isList(before))) {
    if (!some.length) return [`${head}[]${end}${tail}`];
    if (o.set && action === 'update') { // E44, renderers/set.go: what goes, what comes, and how many stay
      const a = before ?? [], b = (after ?? []) as Value[], gone = a.filter(x => !b.includes(x)), stay = a.length - gone.length;
      return [`${head}[${tail}`, ...gone.map(v => inner('delete', `${simple(v)},`)), ...b.filter(x => !a.includes(x)).map(v => inner('create', `${simple(v)},`)), ...stay ? [inner('noop', `# (${stay} unchanged element${stay > 1 ? 's' : ''} hidden)`)] : [], `${pad}    ]`];
    }
    return [`${head}[${tail}`, ...changes((before ?? []).map(simple), ((after ?? []) as Value[]).map(simple)).map(([w, v]) => inner(w, `${v},`)), `${pad}    ]${end}`];
  }
  if ([before, after].some(v => typeof v === 'string' && v.includes('\n')) && !isUnknown(after)) {
    const lines = action === 'update' ? changes(textLines(before), textLines(after)) : textLines(some).map(l => ['noop', l] as const);
    return [`${head}<<-EOT${tail}`, ...lines.map(([w, l]) => inner(w, l).trimEnd()), `${pad}    EOT${end}`];
  }
  return [`${head}${action === 'update' ? `${simple(before)} -> ${simple(after)}` : simple(some)}${end}${tail}`];
}

const ALWAYS = ['id', 'name', 'tags'];
/** What stands above an attribute whose mark changes (not when the resource comes or goes). */
const remark = (was: boolean, same: boolean) => [was ? '      # Warning: this attribute value will no longer be marked as sensitive' : '      # Warning: this attribute value will be marked as sensitive and will not',
  `      # ${was ? 'after' : 'display in UI output after'} applying this change.${same ? ' The value is unchanged.' : ''}`];
function block(x: { type: string; name: string }, action: Action, before: Attrs | null, after: Attrs | null, forced: readonly string[], secrets: Secrets = { before: [], after: [] }, only?: readonly string[]): string[] {
  const value = (of: Attrs | null, k: string): Value => of?.[k] ?? null;
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter(k => value(before, k) !== null || value(after, k) !== null).sort(), width = Math.max(0, ...keys.map(k => k.length));
  const out = [`${SYMBOL[action]}resource "${x.type}" "${x.name}" {`];
  let hidden = 0;
  for (const k of keys) {
    const a = value(before, k), b = only && !only.includes(k) ? a : value(after, k);
    const was = secrets.before.includes(k), is = secrets.after.includes(k), remarked = was !== is && a !== null && b !== null;
    if (same(a, b) && !remarked && !ALWAYS.includes(k)) hidden++;
    else out.push(...remarked ? remark(was, same(a, b)) : [], ...entry(4, `${k.padEnd(width)} = `, a, b, { all: ALWAYS.includes(k), hide: was || is, remarked, set: true, ...forced.includes(k) ? { tail: ' # forces replacement' } : {} }));
  }
  return [...out, ...hidden ? [`        # (${hidden} unchanged attribute${hidden > 1 ? 's' : ''} hidden)`] : [], '    }'];
}

/* ---- plans ---- */

const HEADER = { create: 'will be created', update: 'will be updated in-place', replace: 'must be replaced', delete: 'will be destroyed', noop: '' } as const satisfies Record<Action, string>;
const LEGEND: readonly (readonly [Action, string])[] = [['create', '  + create'], ['update', '  ~ update in-place'], ['delete', '  - destroy'], ['replace', '-/+ destroy and then create replacement']];
const change = (c: Change) => ['', `  # ${c.address} ${HEADER[c.action]}`, ...c.orphan ? [`  # (because ${c.orphan === 'module' ? partsOf(c.address).module : `${c.type}.${c.name}`} is not in configuration)`] : [], ...block(c, c.action, c.before, c.after, c.forced, c.secrets)];
const drifted = (d: Drift) => ['', `  # ${d.address} has ${d.after ? 'changed' : 'been deleted'}`, ...block(d, d.after ? 'update' : 'delete', d.before, d.after, [], d.secrets, d.relevant)];

export function planLines(p: Plan): string[] {
  if (isEmpty(p)) {
    return p.destroy ? ['', 'No changes. No objects need to be destroyed.', '', ...wrap('Either you have not created any objects yet or the existing objects were already deleted outside of Terraform.')]
      : ['', 'No changes. Your infrastructure matches the configuration.', '', ...wrap('Terraform has compared your real infrastructure against your configuration and found no differences, so no changes are needed.')];
  }
  const out: string[] = [], real = p.changes.filter(c => c.action !== 'noop'), n = countsOf(p);
  if (p.drift.length) out.push('', 'Note: Objects have changed outside of Terraform', '', ...wrap('Terraform detected the following changes made outside of Terraform since the last "terraform apply" which may have affected this plan:'), ...p.drift.flatMap(drifted), '', '',
    ...wrap('Unless you have made equivalent changes to your configuration, or ignored the relevant attributes using ignore_changes, the following plan may include actions to undo or respond to these changes.'), '', RULE);
  if (real.length) out.push('', ...wrap('Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the following symbols:'),
    ...LEGEND.filter(([a]) => real.some(c => c.action === a)).map(([, text]) => text), '', 'Terraform will perform the following actions:', ...real.flatMap(change), '', `Plan: ${n.add} to add, ${n.change} to change, ${n.destroy} to destroy.`);
  if (p.outputs.length) {
    const width = Math.max(...p.outputs.map(o => o.name.length));
    out.push('', 'Changes to Outputs:', ...p.outputs.flatMap(o => entry(0, `${o.name.padEnd(width)} = `, o.before ?? null, o.after ?? null, { hide: o.sensitive })));
  }
  if (!real.length) out.push('', ...wrap('You can apply this plan to save these new output values to the Terraform state, without changing any real infrastructure.'));
  return out;
}

/* ---- outputs, state, diagnostics ---- */

/** A value as terraform output prints it (internal/repl/format.go): two columns a level, keys quoted, nothing aligned. */
export function formatValue(v: Value, indent = 0): string {
  const pad = ' '.repeat(indent), inner = ' '.repeat(indent + 2);
  if (typeof v === 'string' && v.includes('\n')) return [`<<${indent ? '-' : ''}EOT`, ...v.split('\n').map(l => `${pad}${l}`), `${pad}EOT`].join('\n');
  if (isList(v)) return v.length ? `[\n${v.map(x => `${inner}${formatValue(x, indent + 2)},\n`).join('')}${pad}]` : '[]';
  if (isMap(v)) return Object.keys(v).length ? `{\n${Object.keys(v).sort().map(k => `${inner}${JSON.stringify(k)} = ${formatValue(v[k], indent + 2)}\n`).join('')}${pad}}` : '{}';
  return simple(v);
}
const byName = (outputs: Readonly<Record<string, Value>>) => Object.entries(outputs).sort(([a], [b]) => a < b ? -1 : 1);
export const outputLines = (outputs: Readonly<Record<string, Value>>, sensitive: readonly string[] = []) => byName(outputs).flatMap(([k, v]) => `${k} = ${sensitive.includes(k) ? '<sensitive>' : formatValue(v)}`.split('\n'));
export function stateLines(s: TfState | null): string[] {
  if (!s || (!s.resources.length && !Object.keys(s.outputs).length)) return [s ? 'The state file is empty. No resources are represented.' : 'No state.'];
  const sorted = [...s.resources].sort((a, b) => a.address < b.address ? -1 : 1), placeAt = (i: number) => sorted[i] && partsOf(sorted[i].address).module;
  const each = sorted.map(r => {
    const keys = Object.keys(r.attrs).filter(k => r.attrs[k] !== null).sort(), width = Math.max(...keys.map(k => k.length));
    return [`# ${r.address}:`, `resource "${r.type}" "${r.name}" {`, ...keys.flatMap(k => entry(0, `${k.padEnd(width)} = `, r.attrs[k], r.attrs[k], { all: true, hide: r.sensitive?.includes(k) })), '}'];
  });
  return [...each.flatMap((l, i) => i ? [...placeAt(i) === placeAt(i - 1) ? [] : [''], '', ...l] : l), ...Object.keys(s.outputs).length ? ['', '', 'Outputs:', '', ...byName(s.outputs).flatMap(([k, v]) => entry(0, `${k} = `, v, v, { all: true, hide: s.sensitive?.includes(k) }).map(l => l.slice(4)))] : []];
}

/** The box of an error or a warning: where it is, the source line, the values at fault and the explanation. */
export function boxLines(d: Diag, c?: Pick<Config, 'files' | 'bodies'>): string[] {
  const out = [`${d.severity === 'error' ? 'Error' : 'Warning'}: ${d.summary}`], at = d.at;
  if (d.address || at) out.push('');
  if (d.address) out.push(`  with ${d.address},`);
  if (at) {
    const source = d.source ?? c?.files.get(at.file)?.split('\n')[at.line - 1], inside = c?.bodies.get(at.file)?.blocks.find(b => b.at.line <= at.line && at.line <= b.end);
    const context = inside && (at.line > inside.at.line || at.col > inside.at.col) ? inside : undefined; // none on the first character of a block (hcled.ContextString)
    out.push(`  on ${at.file} line ${at.line}${context ? `, in ${[context.type, ...context.labels.map(l => `"${l}"`)].join(' ')}` : ''}:`);
    if (source !== undefined) out.push(`${String(at.line).padStart(4)}: ${source}`);
    else if (!at.file) out.push('  (source code not available)');
    if (d.values?.length) out.push('    ├────────────────', ...d.values.map(v => `    │ ${v}`));
  }
  out.push('', ...d.detail ? wrap(d.detail, WIDTH - 3) : []);
  return ['╷', ...out.flatMap(l => l.split('\n')).map(l => `│ ${l}`), '╵'];
}
