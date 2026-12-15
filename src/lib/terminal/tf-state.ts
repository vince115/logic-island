import { can, groupsOf, parentOf, resolvePath, type FsState } from './fs';
import { writeFiles } from './helm-repo';
import { hasUnknown, isList, isMap, type Value } from './hcl-eval';
import { sha256, base64 } from './ssh';
import type { Diag } from './hcl-lex';
import { PROVIDER_SOURCE, PROVIDER_VERSIONS, type Attrs } from './tf-provider';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): what Terraform keeps in the folder — the state
 * (terraform.tfstate and its backup, format version 4), the provider under .terraform/ and .terraform.lock.hcl. They are
 * ordinary files of the machine: cat shows them, rm deletes them, and the state holds every value in plain text.
 * E43 (docs/curriculum/CLD0_E43_STATE.md §5): a resource's module, and marks on what is sensitive — its value stays.
 */
export const TERRAFORM_VERSION = '1.17.3';
export const STATE_FILE = 'terraform.tfstate', LOCK_FILE = '.terraform.lock.hcl';
export interface StateResource { address: string; type: string; name: string; attrs: Attrs; dependencies: string[]; sensitive?: readonly string[] }
export interface TfState { serial: number; lineage: string; outputs: Readonly<Record<string, Value>>; resources: readonly StateResource[]; sensitive?: readonly string[] }
export type Reader = (name: string) => { text: string } | { error: string };

const bytes = (text: string) => sha256(new TextEncoder().encode(text));
export const hexOf = (text: string) => [...bytes(text)].map(b => b.toString(16).padStart(2, '0')).join('');

/** Terraform's type of an output value, as the state writes it. */
export const typeJson = (v: Value): unknown => isList(v) ? ['tuple', v.map(typeJson)] : isMap(v) ? ['object', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeJson(x)]))] : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? 'number' : 'string';

/** A list that is only there when it has something in it (a state without sensitive values is written as before). */
const names = <K extends string>(key: K, list: readonly string[]) => (list.length ? { [key]: [...list] } : {}) as { [P in K]?: string[] };
interface Written { module?: string; type: string; name: string; instances: { attributes: Attrs; dependencies?: string[]; sensitive_attributes: { value: string }[][] }[] }
/** The state of the folder (null: there is none), or why it cannot be read. */
export function readState(read: Reader, name = STATE_FILE): { state: TfState | null } | { error: Diag } {
  const r = read(name);
  if ('error' in r) return r.error === 'ENOENT' ? { state: null } : { error: { severity: 'error', summary: 'Error loading state', detail: `cannot read ${name}` } };
  return parseState(r.text, name);
}
/** A state's text; an empty one is no state (a state that has been moved to a server leaves an empty file). */
export function parseState(text: string, name: string): { state: TfState | null } | { error: Diag } {
  if (!text) return { state: null };
  try {
    const j = JSON.parse(text), resources = j.resources.map((x: Written): StateResource =>
      ({ address: [x.module, x.type, x.name].filter(Boolean).join('.'), type: x.type, name: x.name, attrs: x.instances[0].attributes, dependencies: x.instances[0].dependencies ?? [], ...names('sensitive', x.instances[0].sensitive_attributes.map(p => p[0].value)) }));
    if (j.version !== 4 || typeof j.serial !== 'number' || typeof j.lineage !== 'string') throw new Error();
    const outputs = Object.entries(j.outputs as Record<string, { value: Value; sensitive?: boolean }>);
    return { state: { serial: j.serial, lineage: j.lineage, outputs: Object.fromEntries(outputs.map(([k, o]) => [k, o.value])), resources, ...names('sensitive', outputs.filter(([, o]) => o.sensitive).map(([k]) => k)) } };
  } catch {
    return { error: { severity: 'error', summary: 'Error loading state', detail: `The state file ${name} could not be read as Terraform state (format version 4).（模擬環境的訊息：state 不要手動編輯；把它從 ${name}.backup 或版本控制之外的備份復原。）` } };
  }
}
export function stateText(s: TfState): string {
  return `${JSON.stringify({
    version: 4, terraform_version: TERRAFORM_VERSION, serial: s.serial, lineage: s.lineage,
    outputs: Object.fromEntries(Object.entries(s.outputs).sort(([a], [b]) => a < b ? -1 : 1).map(([k, value]) => [k, { value, type: typeJson(value), ...s.sensitive?.includes(k) ? { sensitive: true } : {} }])),
    resources: [...s.resources].sort((a, b) => a.address < b.address ? -1 : 1).map(r => ({
      ...r.address.startsWith('module.') ? { module: r.address.split('.').slice(0, -2).join('.') } : {}, mode: 'managed', type: r.type, name: r.name, provider: `provider["${PROVIDER_SOURCE}"]`,
      instances: [{ schema_version: 0, attributes: Object.fromEntries(Object.entries(r.attrs).sort(([a], [b]) => a < b ? -1 : 1)), sensitive_attributes: (r.sensitive ?? []).map(value => [{ type: 'get_attr', value }]), ...r.dependencies.length ? { dependencies: r.dependencies } : {} }],
    })),
    check_results: null,
  }, null, 2)}\n`;
}
/** An id in the form of a UUID, made from a text: a lesson replays the same. */
export const idOf = (text: string) => { const h = hexOf(text); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join('-'); };
/** A new state's lineage: an id that tells this state apart from any other (made from the machine and the folder, or the address on a server). */
export const newLineage = (s: FsState, address = '') => idOf(`lineage/${s.cloud?.account}/${s.host}/${s.cwd}${address && `/${address}`}`);
/** Whether a state holds nothing: no resources and no outputs. */
export const isBare = (s: Pick<TfState, 'resources' | 'outputs'>) => !s.resources.length && !Object.keys(s.outputs).length;
/** Whether the session's user may create or change a file of the folder. */
export function writable(s: FsState, name: string): boolean {
  const path = resolvePath(s, name), node = s.nodes.get(path), parent = s.nodes.get(parentOf(path));
  return node ? node.kind === 'file' && can(node, s.user, 'w', groupsOf(s)) : parent?.kind === 'dir' && can(parent, s.user, 'w', groupsOf(s)) && can(parent, s.user, 'x', groupsOf(s));
}
export const write = (s: FsState, files: readonly (readonly [string, string])[]): FsState => writeFiles(s, files.map(([name, text]) => [resolvePath(s, name), text, 0o644]));
/** Saves the state when it differs from the one before: the serial goes up by one and the old file becomes the backup. */
export function saveState(s: FsState, before: TfState | null, after: Omit<TfState, 'serial' | 'lineage'>): FsState {
  const base = before ?? { serial: 0, lineage: newLineage(s), outputs: {}, resources: [] }, next = { ...base, sensitive: undefined, ...after };
  if (Object.values(next.outputs).some(hasUnknown)) throw new Error('a state holds only known values');
  if (before ? stateText(next) === stateText(before) : isBare(after)) return s;
  return write(s, [...before ? [[`${STATE_FILE}.backup`, stateText(before)] as const] : [], [STATE_FILE, stateText({ ...next, serial: base.serial + 1 })]]);
}

/* ---- the provider's package and the lock file ---- */

const parts = (v: string) => v.split('.').map(Number);
const compare = (a: readonly number[], b: readonly number[]) => [0, 1, 2].map(i => (a[i] ?? 0) - (b[i] ?? 0)).find(d => d !== 0) ?? 0;
/** Whether a version meets a constraint (=, !=, >, >=, <, <=, ~>, comma-separated); undefined: the constraint is malformed. */
export function meets(version: string, constraint = ''): boolean | undefined {
  const v = parts(version);
  let all = true;
  for (const one of constraint.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = /^(=|!=|>=|<=|~>|>|<)?\s*(\d+(?:\.\d+){0,2})$/.exec(one);
    if (!m) return undefined;
    const w = parts(m[2]), d = compare(v, w), op = m[1] ?? '=';
    all &&= op === '=' ? d === 0 : op === '!=' ? d !== 0 : op === '>' ? d > 0 : op === '>=' ? d >= 0 : op === '<' ? d < 0 : op === '<=' ? d <= 0 : d >= 0 && w.slice(0, Math.max(1, w.length - 1)).every((n, i) => v[i] === n);
  }
  return all;
}
export const newestFor = (constraint?: string) => PROVIDER_VERSIONS.filter(v => meets(v, constraint)).at(-1);
export const pluginFile = (version: string) => `.terraform/providers/${PROVIDER_SOURCE}/${version}/linux_amd64/terraform-provider-egret_v${version}`;
export function lockText(version: string, constraint?: string): string {
  return ['# This file is maintained automatically by "terraform init".', '# Manual edits may be lost in future updates.', '', `provider "${PROVIDER_SOURCE}" {`, ...constraint ? [`  version     = "${version}"`, `  constraints = "${constraint}"`] : [`  version = "${version}"`],
    '  hashes = [', `    "h1:${base64(bytes(`h1/${version}`), true)}",`, ...['darwin_arm64', 'linux_amd64', 'windows_amd64'].map(os => `    "zh:${hexOf(`zh/${version}/${os}`)}",`), '  ]', '}', ''].join('\n');
}
/** The version the lock file selects. */
export function lockedVersion(read: Reader): string | undefined {
  const r = read(LOCK_FILE);
  return 'error' in r ? undefined : /^provider "registry\.example\/shirasagi\/egret" \{\n\s*version\s*=\s*"([\d.]+)"/m.exec(r.text)?.[1];
}
/** The made-up developer's signing key (a function: ssh.ts and this module may still be loading each other). */
export const signature = () => hexOf('shirasagi/signing-key').slice(0, 16).toUpperCase();
