import { isList, isMap, isUnknown, refsOf, UNKNOWN, type Ref, type Value } from './hcl-eval';
import type { Attr, Expr } from './hcl-parse';
import type { Config, Resource } from './tf-config';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): which resources an expression depends on, the order that
 * gives (Terraform works on independent resources at the same time; the simulation goes by address, so a run always
 * prints the same), and the conversions between Terraform's types. E43 (docs/curriculum/CLD0_E43_STATE.md §5): the same
 * through a module's variables and outputs; a resource of a module has the module in its address.
 */

/** module.name for a module's configuration, nothing for the root module. */
export const placeOf = (c: Config) => c.within ? `module.${c.within.call.name}` : '';
export const addressIn = (c: Config, address: string) => c.within ? `${placeOf(c)}.${address}` : address;
/** The configuration and those of the modules it calls. */
export const configsOf = (c: Config): Config[] => [c, ...[...c.modules?.values() ?? []].flatMap(m => m.child ? [m.child] : [])];
/** Every resource by its whole address, with the configuration it stands in. */
export const placedResources = (c: Config) => new Map(configsOf(c).flatMap(config => [...config.resources.values()].map((resource): [string, { config: Config; resource: Resource }] => [addressIn(config, resource.address), { config, resource }])));
/** The parts of a resource's address. */
export function partsOf(address: string): { address: string; module?: string; type: string; name: string } {
  const all = address.split('.'), [type, name] = all.slice(-2);
  return { address, ...all.length > 2 ? { module: all.slice(0, -2).join('.') } : {}, type, name };
}

/** The resources that references lead to — through local values, a module's variables and its outputs — and the attribute each names. */
export function reached(c: Config, refs: readonly Ref[], seen = new Set<string>()): { address: string; attribute?: string }[] {
  const once = (what: string, go: () => { address: string; attribute?: string }[]) => { const key = addressIn(c, what); if (seen.has(key)) return []; seen.add(key); return go(); };
  return refs.flatMap(({ path: [kind, name, third] }) => {
    if (kind === 'local') { const l = c.locals.get(name); return l ? once(`local.${name}`, () => reached(c, refsOf(l.expr), seen)) : []; }
    if (kind === 'var') {
      const { parent, call } = c.within ?? {}, a = call?.args.find(x => x.name === name);
      return a ? once(`var.${name}`, () => reached(parent!, refsOf(a.expr), seen)) : [];
    }
    if (kind === 'module') {
      const child = c.modules?.get(name)?.child;
      return !child ? [] : [...child.outputs.values()].filter(o => third === undefined || o.name === third).flatMap(o => once(`module.${name}.${o.name}`, () => [...reached(child, refsOf(o.value), seen), ...waitsFor(child, o.dependsOn).map(address => ({ address }))]));
    }
    return c.resources.has(`${kind}.${name}`) ? [{ address: addressIn(c, `${kind}.${name}`), ...third ? { attribute: third } : {} }] : [];
  });
}
/** What a depends_on names: resources, and everything in a module. */
const waitsFor = (c: Config, a: Attr | undefined): string[] => (a ? refsOf(a.expr) : []).flatMap(r => {
  const child = r.path[0] === 'module' ? c.modules?.get(r.path[1])?.child : undefined;
  return child ? [...child.resources.keys()].map(x => addressIn(child, x)) : reached(c, [r]).map(x => x.address);
});
export const dependenciesOf = (c: Config, r: { attrs?: readonly Attr[]; value?: Expr; dependsOn?: Attr }) => [...new Set([
  ...reached(c, [...(r.attrs ?? []).map(a => a.expr), ...r.value ? [r.value] : []].flatMap(refsOf)).map(x => x.address), ...waitsFor(c, r.dependsOn), ...c.within ? waitsFor(c.within.parent, c.within.call.dependsOn) : [],
])].sort();

/** Dependencies first; among those that are ready, by address. The addresses left over form a cycle. */
export function inOrder(of: ReadonlyMap<string, readonly string[]>): { order: string[]; cycle: string[] } {
  const order: string[] = [], left = new Set([...of.keys()].sort());
  for (let ready: string | undefined; (ready = [...left].find(a => of.get(a)!.every(d => !left.has(d)))) !== undefined;) { order.push(ready); left.delete(ready); }
  for (let trimmed = true; trimmed;) { // what only depends on the cycle is not part of it
    const loose = [...left].find(a => ![...left].some(b => of.get(b)!.includes(a)));
    trimmed = loose !== undefined && left.delete(loose);
  }
  return { order, cycle: [...left] };
}
const needs = (c: Config) => new Map([...placedResources(c)].map(([address, { config, resource }]) => [address, dependenciesOf(config, resource)]));
export const graphOf = (c: Config) => inOrder(needs(c));
/** What each resource depends on directly or through others: that is what the state keeps (AttachDependenciesTransformer). */
export function ancestorsOf(c: Config): Map<string, string[]> {
  const direct = needs(c), all = new Map<string, string[]>();
  for (const address of inOrder(direct).order) all.set(address, [...new Set(direct.get(address)!.flatMap(d => [d, ...all.get(d) ?? []]))].sort());
  return all;
}

const NEEDS: Readonly<Record<string, string>> = { string: 'string', number: 'a number', bool: 'a bool', map: 'map of string', set: 'set of string' };
/** A value as an argument's or variable's type has it (numbers and booleans become strings and back, as Terraform converts them). */
export function convert(v: Value, type: 'string' | 'number' | 'bool' | 'map' | 'set'): { value: Value } | { error: string } {
  const bad = { error: type === 'string' || type === 'map' || type === 'set' ? `${NEEDS[type]} required` : `${NEEDS[type]} is required` };
  if (v === null || isUnknown(v)) return { value: v };
  if (type === 'map') {
    if (!isMap(v)) return bad;
    const each = Object.entries(v).map(([k, x]) => [k, convert(x, 'string')] as const), wrong = each.find(([, x]) => 'error' in x);
    return wrong ? { error: `element "${wrong[0]}": string required` } : { value: Object.fromEntries(each.map(([k, x]) => [k, (x as { value: Value }).value])) };
  }
  if (type === 'set') { // E44: sorted, each once; a value that is not known yet leaves the whole set open
    if (!isList(v)) return bad;
    const each = v.map(x => convert(x, 'string')), wrong = each.findIndex(x => 'error' in x || x.value === null);
    if (wrong >= 0) return { error: `element ${wrong}: string required` };
    const values = each.map(x => (x as { value: Value }).value);
    return { value: values.some(isUnknown) ? UNKNOWN : [...new Set(values as string[])].sort() };
  }
  if (typeof v === 'object') return bad;
  if (type === 'string') return { value: String(v) };
  if (type === 'number') return typeof v === 'number' ? { value: v } : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? { value: Number(v) } : bad;
  return typeof v === 'boolean' ? { value: v } : v === 'true' || v === 'false' ? { value: v === 'true' } : bad;
}
