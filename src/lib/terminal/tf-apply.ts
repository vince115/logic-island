import type { FsState } from './fs';
import type { Diag } from './hcl-lex';
import { evaluate, type Scope, type Value } from './hcl-eval';
import { within, type Config } from './tf-config';
import { ancestorsOf, dependenciesOf, graphOf, inOrder, placedResources } from './tf-graph';
import { countsOf, type Plan } from './tf-plan';
import { resourcesIn } from './tf-network';
import { changedArguments, type Attrs } from './tf-provider';
import { argumentsOf, scopesOf } from './tf-scope';
import { storeState, type Store } from './tf-backend';
import type { StateResource, TfState } from './tf-state';
import type { ShellProfile } from './shell';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): carrying out a plan. First everything that goes, dependents
 * before what they depend on; then what is created or changed, dependencies first. A resource that fails stops only the
 * ones that depend on it; what was done is in the state either way.
 */
export interface Applied { state: FsState; outputs: Readonly<Record<string, Value>>; sensitive: readonly string[]; errors: Diag[]; counts: { add: number; change: number; destroy: number } }

export function applyPlan(s0: FsState, store: Store, c: Config, vars: ReadonlyMap<string, Value>, file: Scope['file'], old: TfState | null, plan: Plan, profile: ShellProfile, out: (line: string) => void): Applied {
  let s = s0;
  const have = new Map<string, StateResource>(plan.prior.map(r => [r.address, r])), failed = new Set<string>(), errors: Diag[] = [];
  const action = new Map(plan.changes.map(x => [x.address, x]));
  const placed = placedResources(c), ancestors = ancestorsOf(c), scopes = scopesOf({ vars, file, resource: a => have.get(a)?.attrs, secrets: a => have.get(a)?.sensitive ?? [] });
  const fail = (address: string, summary: string) => {
    const block = placed.get(address)?.resource.block;
    failed.add(address);
    errors.push({ severity: 'error', summary, address, ...block ? { at: within(block) } : {} });
  };
  const idOf = (a: Attrs) => `[id=${a.id}]`;

  const going = inOrder(new Map(plan.prior.map(r => [r.address, r.dependencies.filter(d => have.has(d))]))).order.reverse();
  for (const address of going) {
    const what = action.get(address)?.action, r = have.get(address)!;
    if (what !== 'delete' && what !== 'replace') continue;
    if (plan.prior.some(x => x.dependencies.includes(address) && failed.has(x.address))) { failed.add(address); continue; }
    out(`${address}: Destroying... ${idOf(r.attrs)}`);
    const done = resourcesIn(s)[r.type].destroy(s, r.attrs);
    if ('error' in done) { fail(address, `destroying ${address}: ${done.error}`); continue; }
    s = done.state;
    have.delete(address);
    out(`${address}: Destruction complete after 0s`);
  }
  for (const address of plan.destroy ? [] : graphOf(c).order) {
    const x = action.get(address), { config, resource: r } = placed.get(address)!, spec = resourcesIn(s)[r.type], dependencies = ancestors.get(address)!;
    if (dependencies.some(d => failed.has(d))) { failed.add(address); continue; }
    if (failed.has(address)) continue;
    const before = have.get(address);
    if (!x || x.action === 'noop') { if (before) have.set(address, { ...before, dependencies }); continue; }
    const got = argumentsOf(spec, r, scopes(config)), marks = 'attrs' in got && got.sensitive.length ? { sensitive: got.sensitive } : {};
    if ('error' in got) { failed.add(address); errors.push({ ...got.error, address }); continue; }
    if (x.action === 'update' && before) {
      out(`${address}: Modifying... ${idOf(before.attrs)}`);
      const done = changedArguments(spec, before.attrs, got.attrs).length ? spec.update(s, before.attrs, got.attrs) : { state: s }; // only the marks: nothing to ask the provider for
      if ('error' in done) { fail(address, done.error); continue; }
      s = done.state;
      have.set(address, { address, type: r.type, name: r.name, dependencies, attrs: spec.read(s, { ...before.attrs, ...got.attrs }) ?? before.attrs, ...marks });
      out(`${address}: Modifications complete after 0s ${idOf(before.attrs)}`);
    } else {
      out(`${address}: Creating...`);
      const done = spec.create(s, got.attrs, profile);
      if ('error' in done) { fail(address, done.error); continue; }
      s = done.state;
      const attrs = spec.read(s, { ...got.attrs, id: done.id })!;
      have.set(address, { address, type: r.type, name: r.name, attrs, dependencies, ...marks });
      out(`${address}: Creation complete after 0s ${idOf(attrs)}`);
    }
  }
  const outputs: Record<string, Value> = {}, sensitive: string[] = [];
  const keep = (name: string, value: Value, hidden: boolean | undefined) => { outputs[name] = value; if (hidden) sensitive.push(name); };
  for (const o of plan.destroy ? [] : c.outputs.values()) {
    if (dependenciesOf(c, o).some(d => failed.has(d))) { if (old && Object.hasOwn(old.outputs, o.name)) keep(o.name, old.outputs[o.name], old.sensitive?.includes(o.name)); continue; }
    const r = evaluate(o.value, scopes(c));
    if ('error' in r) errors.push(r.error);
    else if (r.value !== null) keep(o.name, r.value, o.sensitive);
  }
  return { state: storeState(s, store, old, { outputs, resources: [...have.values()], ...sensitive.length ? { sensitive } : {} }), outputs, sensitive, errors, counts: countsOf(plan) };
}
