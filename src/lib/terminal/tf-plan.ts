import type { FsState } from './fs';
import type { Diag } from './hcl-lex';
import { evaluate, hasUnknown, refsOf, same, UNKNOWN, type Scope, type Value } from './hcl-eval';
import type { Config } from './tf-config';
import { graphOf, partsOf, placedResources, reached } from './tf-graph';
import { resourcesIn } from './tf-network';
import { changedArguments, type Attrs } from './tf-provider';
import { argumentsOf, leak, oneOf, scopesOf } from './tf-scope';
import type { StateResource, TfState } from './tf-state';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): what an apply would do. The state's resources are read
 * again from the account (a change made with egret shows up here), then compared with the configuration. E43
 * (docs/curriculum/CLD0_E43_STATE.md §5): a value that is sensitive only now, or no longer, is a change of its own.
 */
export type Action = 'create' | 'update' | 'replace' | 'delete' | 'noop';
export interface Change { address: string; type: string; name: string; action: Action; before: Attrs | null; after: Attrs | null; forced: readonly string[]; orphan?: true | 'module'; secrets?: Secrets }
/** The sensitive attributes before and after (undefined: there are none). */
export interface Secrets { before: readonly string[]; after: readonly string[] }
export interface OutputChange { name: string; before?: Value; after?: Value; sensitive?: true }
/** A resource that changed outside of Terraform, with the attributes something in the plan refers to. */
export interface Drift { address: string; type: string; name: string; before: Attrs; after: Attrs | null; relevant: readonly string[]; secrets?: Secrets }
export interface Plan { destroy: boolean; changes: Change[]; outputs: OutputChange[]; drift: Drift[]; prior: StateResource[] }

export const isEmpty = (p: Plan) => p.changes.every(c => c.action === 'noop') && !p.outputs.length;
export const countsOf = (p: Plan) => {
  const n = (...a: Action[]) => p.changes.filter(c => a.includes(c.action)).length;
  return { add: n('create', 'replace'), change: n('update'), destroy: n('delete', 'replace') };
};

/** The state's resources as the account has them now; the ones that are gone are left out. */
export const refresh = (s: FsState, state: TfState | null): StateResource[] => (state?.resources ?? []).flatMap(r => {
  const attrs = resourcesIn(s)[r.type]?.read(s, r.attrs);
  return attrs ? [{ ...r, attrs }] : [];
});

const split = (of: string) => { const { address, type, name } = partsOf(of); return { address, type, name }; };
const marked = (before: readonly string[] = [], after: readonly string[] = []): { secrets?: Secrets } => before.length || after.length ? { secrets: { before, after } } : {};
const byAddress = <T extends { address: string }>(a: T, b: T) => a.address < b.address ? -1 : 1;

export function makePlan(s: FsState, c: Config, vars: ReadonlyMap<string, Value>, file: Scope['file'], state: TfState | null, prior: StateResource[], destroy: boolean): { plan: Plan } | { error: Diag } {
  const now = new Map(prior.map(r => [r.address, r.attrs])), planned = new Map<string, Attrs>(), changes: Change[] = [], outputs: OutputChange[] = [];
  const was = new Map(prior.map(r => [r.address, r.sensitive ?? []])), secrets = new Map<string, readonly string[]>(), placed = placedResources(c);
  const scopes = scopesOf({ vars, file, resource: a => planned.get(a), secrets: a => secrets.get(a) ?? [] });
  const called = (module: string | undefined) => !module || c.modules?.has(module.split('.')[1]);
  const gone = (address: string, orphan: boolean): Change => ({ ...split(address), action: 'delete', before: now.get(address)!, after: null, forced: [], ...orphan ? { orphan: called(partsOf(address).module) ? true : 'module' } : {}, ...marked(was.get(address)) });
  if (destroy) {
    changes.push(...prior.map(r => gone(r.address, false)));
    for (const [name, before] of Object.entries(state?.outputs ?? {})) outputs.push({ name, before, ...state?.sensitive?.includes(name) ? { sensitive: true } : {} });
    return { plan: { destroy, changes: changes.sort(byAddress), outputs, drift: [], prior } };
  }
  for (const address of graphOf(c).order) {
    const { config, resource: r } = placed.get(address)!, spec = resourcesIn(s)[r.type], got = argumentsOf(spec, r, scopes(config)), before = now.get(address) ?? null, clash = 'attrs' in got && oneOf(spec, r, got.attrs);
    if ('error' in got) return got;
    if (clash) return { error: clash };
    const fresh = { ...Object.fromEntries(Object.entries(spec.attributes).filter(([, a]) => a.use === 'computed').map(([k]) => [k, UNKNOWN])), ...got.attrs };
    const changed = before ? changedArguments(spec, before, got.attrs) : [], forced = changed.filter(k => spec.attributes[k].force);
    const remarked = !same([...was.get(address) ?? []], got.sensitive);
    const action: Action = !before ? 'create' : forced.length ? 'replace' : changed.length || remarked ? 'update' : 'noop';
    const after = action !== 'create' && !changed.length ? before! : action === 'update' ? { ...before, ...got.attrs, ...Object.fromEntries(spec.unsettled(s, before!, changed).map(k => [k, UNKNOWN])) } : fresh;
    planned.set(address, after);
    secrets.set(address, got.sensitive);
    changes.push({ ...split(address), action, before, after, forced, ...marked(was.get(address), got.sensitive) });
  }
  changes.push(...prior.filter(r => !placed.has(r.address)).map(r => gone(r.address, true)));
  const old = state?.outputs ?? {};
  for (const name of [...new Set([...Object.keys(old), ...c.outputs.keys()])].sort()) {
    const o = c.outputs.get(name), r = o ? evaluate(o.value, scopes(c)) : { value: null }, bad = o && 'value' in r && leak(c, o, r);
    if ('error' in r) return r;
    if (bad) return { error: bad };
    const after = r.value ?? undefined, before = Object.hasOwn(old, name) ? old[name] : undefined;
    if (after === undefined ? before !== undefined : before === undefined || hasUnknown(after) || !same(before, after)) outputs.push({ name, ...before !== undefined ? { before } : {}, ...after !== undefined ? { after } : {}, ...o?.sensitive || state?.sensitive?.includes(name) ? { sensitive: true } : {} });
  }
  changes.sort(byAddress);
  return { plan: { destroy, changes, outputs, drift: driftOf(c, state, now, changes, outputs), prior } };
}

/** Terraform mentions a change made outside of it only where something that the plan changes refers to it. */
function driftOf(c: Config, state: TfState | null, now: ReadonlyMap<string, Attrs>, changes: readonly Change[], outputs: readonly OutputChange[]): Drift[] {
  const used = new Map<string, Set<string>>(), placed = placedResources(c);
  const name = (config: Config, refs: ReturnType<typeof refsOf>) => { for (const { address, attribute } of reached(config, refs)) used.set(address, new Set([...used.get(address) ?? [], ...attribute ? [attribute] : []])); };
  for (const x of changes) { const at = x.action === 'noop' ? undefined : placed.get(x.address); for (const a of at?.resource.attrs ?? []) name(at!.config, refsOf(a.expr)); }
  for (const o of outputs) if (c.outputs.has(o.name)) name(c, refsOf(c.outputs.get(o.name)!.value));
  return (state?.resources ?? []).flatMap((r): Drift[] => {
    const after = now.get(r.address) ?? null, relevant = [...used.get(r.address) ?? []].filter(k => !same(r.attrs[k] ?? null, after?.[k] ?? null));
    return relevant.length ? [{ address: r.address, type: r.type, name: r.name, before: r.attrs, after, relevant, ...marked(r.sensitive, r.sensitive) }] : [];
  });
}
