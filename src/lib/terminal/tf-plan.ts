import type { FsState } from './fs';
import type { Diag } from './hcl-lex';
import { evaluate, hasUnknown, refsOf, same, UNKNOWN, type Scope, type Value } from './hcl-eval';
import type { Expr } from './hcl-parse';
import { argumentsOf, scopeOf, type Config } from './tf-config';
import { graphOf } from './tf-graph';
import { changedArguments, RESOURCES, type Attrs } from './tf-provider';
import type { StateResource, TfState } from './tf-state';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): what an apply would do. The state's resources are read
 * again from the account (a change made with egret shows up here), then compared with the configuration.
 */
export type Action = 'create' | 'update' | 'replace' | 'delete' | 'noop';
export interface Change { address: string; type: string; name: string; action: Action; before: Attrs | null; after: Attrs | null; forced: readonly string[]; orphan?: true }
export interface OutputChange { name: string; before?: Value; after?: Value }
/** A resource that changed outside of Terraform, with the attributes something in the plan refers to. */
export interface Drift { address: string; type: string; name: string; before: Attrs; after: Attrs | null; relevant: readonly string[] }
export interface Plan { destroy: boolean; changes: Change[]; outputs: OutputChange[]; drift: Drift[]; prior: StateResource[] }

export const isEmpty = (p: Plan) => p.changes.every(c => c.action === 'noop') && !p.outputs.length;
export const countsOf = (p: Plan) => {
  const n = (...a: Action[]) => p.changes.filter(c => a.includes(c.action)).length;
  return { add: n('create', 'replace'), change: n('update'), destroy: n('delete', 'replace') };
};

/** The state's resources as the account has them now; the ones that are gone are left out. */
export const refresh = (s: FsState, state: TfState | null): StateResource[] => (state?.resources ?? []).flatMap(r => {
  const attrs = RESOURCES[r.type]?.read(s, r.attrs);
  return attrs ? [{ ...r, attrs }] : [];
});

const split = (address: string) => { const [type, name] = address.split('.'); return { address, type, name }; };
const byAddress = <T extends { address: string }>(a: T, b: T) => a.address < b.address ? -1 : 1;

export function makePlan(s: FsState, c: Config, vars: ReadonlyMap<string, Value>, file: Scope['file'], state: TfState | null, prior: StateResource[], destroy: boolean): { plan: Plan } | { error: Diag } {
  const now = new Map(prior.map(r => [r.address, r.attrs])), planned = new Map<string, Attrs>(), changes: Change[] = [], outputs: OutputChange[] = [];
  const scope = scopeOf(c, { vars, file, resource: a => planned.get(a) });
  const gone = (address: string, orphan: boolean): Change => ({ ...split(address), action: 'delete', before: now.get(address)!, after: null, forced: [], ...orphan ? { orphan: true } : {} });
  if (destroy) {
    changes.push(...prior.map(r => gone(r.address, false)));
    for (const [name, before] of Object.entries(state?.outputs ?? {})) outputs.push({ name, before });
    return { plan: { destroy, changes: changes.sort(byAddress), outputs, drift: [], prior } };
  }
  for (const address of graphOf(c).order) {
    const r = c.resources.get(address)!, spec = RESOURCES[r.type], got = argumentsOf(r, scope), before = now.get(address) ?? null;
    if ('error' in got) return got;
    const fresh = { ...Object.fromEntries(Object.entries(spec.attributes).filter(([, a]) => a.use === 'computed').map(([k]) => [k, UNKNOWN])), ...got.attrs };
    const changed = before ? changedArguments(spec, before, got.attrs) : [], forced = changed.filter(k => spec.attributes[k].force);
    const action: Action = !before ? 'create' : forced.length ? 'replace' : changed.length ? 'update' : 'noop';
    const after = action === 'noop' ? before! : action === 'update' ? { ...before, ...got.attrs, ...Object.fromEntries(spec.unsettled(s, before!, changed).map(k => [k, UNKNOWN])) } : fresh;
    planned.set(address, after);
    changes.push({ ...split(address), action, before, after, forced });
  }
  changes.push(...prior.filter(r => !c.resources.has(r.address)).map(r => gone(r.address, true)));
  const old = state?.outputs ?? {};
  for (const name of [...new Set([...Object.keys(old), ...c.outputs.keys()])].sort()) {
    const o = c.outputs.get(name), r = o ? evaluate(o.value, scope) : { value: null };
    if ('error' in r) return r;
    const after = r.value ?? undefined, before = Object.hasOwn(old, name) ? old[name] : undefined;
    if (after === undefined ? before !== undefined : before === undefined || hasUnknown(after) || !same(before, after)) outputs.push({ name, ...before !== undefined ? { before } : {}, ...after !== undefined ? { after } : {} });
  }
  changes.sort(byAddress);
  return { plan: { destroy, changes, outputs, drift: driftOf(c, state, now, changes, outputs), prior } };
}

/** The attributes of each resource that an expression names, through local values too. */
function named(c: Config, e: Expr, into: Map<string, Set<string>>, seen = new Set<string>()) {
  for (const { path } of refsOf(e)) {
    const local = path[0] === 'local' ? c.locals.get(path[1]) : undefined, address = `${path[0]}.${path[1]}`;
    if (local && !seen.has(path[1])) { seen.add(path[1]); named(c, local.expr, into, seen); }
    if (c.resources.has(address)) into.set(address, new Set([...into.get(address) ?? [], ...path[2] ? [path[2]] : []]));
  }
}
/** Terraform mentions a change made outside of it only where something that the plan changes refers to it. */
function driftOf(c: Config, state: TfState | null, now: ReadonlyMap<string, Attrs>, changes: readonly Change[], outputs: readonly OutputChange[]): Drift[] {
  const used = new Map<string, Set<string>>();
  for (const x of changes) if (x.action !== 'noop') for (const a of c.resources.get(x.address)?.attrs ?? []) named(c, a.expr, used);
  for (const o of outputs) if (c.outputs.has(o.name)) named(c, c.outputs.get(o.name)!.value, used);
  return (state?.resources ?? []).flatMap((r): Drift[] => {
    const after = now.get(r.address) ?? null, relevant = [...used.get(r.address) ?? []].filter(k => !same(r.attrs[k] ?? null, after?.[k] ?? null));
    return relevant.length ? [{ address: r.address, type: r.type, name: r.name, before: r.attrs, after, relevant }] : [];
  });
}
