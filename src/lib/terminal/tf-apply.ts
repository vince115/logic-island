import type { FsState } from './fs';
import type { Diag } from './hcl-lex';
import { evaluate, type Scope, type Value } from './hcl-eval';
import { argumentsOf, scopeOf, within, type Config } from './tf-config';
import { dependenciesOf, graphOf, inOrder } from './tf-graph';
import { countsOf, type Plan } from './tf-plan';
import { RESOURCES, type Attrs } from './tf-provider';
import { saveState, type StateResource, type TfState } from './tf-state';
import type { ShellProfile } from './shell';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): carrying out a plan. First everything that goes, dependents
 * before what they depend on; then what is created or changed, dependencies first. A resource that fails stops only the
 * ones that depend on it; what was done is in the state either way.
 */
export interface Applied { state: FsState; outputs: Readonly<Record<string, Value>>; errors: Diag[]; counts: { add: number; change: number; destroy: number } }

export function applyPlan(s0: FsState, c: Config, vars: ReadonlyMap<string, Value>, file: Scope['file'], old: TfState | null, plan: Plan, profile: ShellProfile, out: (line: string) => void): Applied {
  let s = s0;
  const have = new Map<string, StateResource>(plan.prior.map(r => [r.address, r])), failed = new Set<string>(), errors: Diag[] = [];
  const action = new Map(plan.changes.map(x => [x.address, x]));
  const scope = scopeOf(c, { vars, file, resource: a => have.get(a)?.attrs });
  const fail = (address: string, summary: string) => {
    const block = c.resources.get(address)?.block;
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
    const done = RESOURCES[r.type].destroy(s, r.attrs);
    if ('error' in done) { fail(address, `destroying ${address}: ${done.error}`); continue; }
    s = done.state;
    have.delete(address);
    out(`${address}: Destruction complete after 0s`);
  }
  for (const address of plan.destroy ? [] : graphOf(c).order) {
    const x = action.get(address), r = c.resources.get(address)!, spec = RESOURCES[r.type], dependencies = dependenciesOf(c, r);
    if (dependencies.some(d => failed.has(d))) { failed.add(address); continue; }
    if (failed.has(address)) continue;
    const before = have.get(address);
    if (!x || x.action === 'noop') { if (before) have.set(address, { ...before, dependencies }); continue; }
    const got = argumentsOf(r, scope);
    if ('error' in got) { failed.add(address); errors.push({ ...got.error, address }); continue; }
    if (x.action === 'update' && before) {
      out(`${address}: Modifying... ${idOf(before.attrs)}`);
      const done = spec.update(s, before.attrs, got.attrs);
      if ('error' in done) { fail(address, done.error); continue; }
      s = done.state;
      have.set(address, { ...before, dependencies, attrs: spec.read(s, { ...before.attrs, ...got.attrs }) ?? before.attrs });
      out(`${address}: Modifications complete after 0s ${idOf(before.attrs)}`);
    } else {
      out(`${address}: Creating...`);
      const done = spec.create(s, got.attrs, profile);
      if ('error' in done) { fail(address, done.error); continue; }
      s = done.state;
      const attrs = spec.read(s, { ...got.attrs, id: done.id })!;
      have.set(address, { address, type: r.type, name: r.name, attrs, dependencies });
      out(`${address}: Creation complete after 0s ${idOf(attrs)}`);
    }
  }
  const outputs: Record<string, Value> = {};
  for (const o of plan.destroy ? [] : c.outputs.values()) {
    if (dependenciesOf(c, o).some(d => failed.has(d))) { if (old && Object.hasOwn(old.outputs, o.name)) outputs[o.name] = old.outputs[o.name]; continue; }
    const r = evaluate(o.value, scope);
    if ('error' in r) errors.push(r.error);
    else if (r.value !== null) outputs[o.name] = r.value;
  }
  return { state: saveState(s, old, { outputs: plan.destroy && failed.size ? old?.outputs ?? {} : outputs, resources: [...have.values()] }), outputs, errors, counts: countsOf(plan) };
}
