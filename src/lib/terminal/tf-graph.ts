import { isMap, isUnknown, refsOf, type Ref, type Value } from './hcl-eval';
import type { Attr, Expr } from './hcl-parse';
import type { Config } from './tf-config';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): which resources an expression depends on, the order that
 * gives (Terraform works on independent resources at the same time; the simulation goes by address, so a run always
 * prints the same), and the conversions between Terraform's types.
 */

/** The resources an expression depends on, through local values too. */
export function resourcesOf(c: Config, refs: readonly Ref[], seen = new Set<string>()): string[] {
  return [...new Set(refs.flatMap(r => {
    if (r.path[0] !== 'local') return c.resources.has(`${r.path[0]}.${r.path[1]}`) ? [`${r.path[0]}.${r.path[1]}`] : [];
    const l = c.locals.get(r.path[1]);
    if (!l || seen.has(r.path[1])) return [];
    seen.add(r.path[1]);
    return resourcesOf(c, refsOf(l.expr), seen);
  }))].sort();
}
export const dependenciesOf = (c: Config, r: { attrs?: readonly Attr[]; value?: Expr; dependsOn?: Attr }) =>
  resourcesOf(c, [...(r.attrs ?? []).map(a => a.expr), ...r.value ? [r.value] : [], ...r.dependsOn ? [r.dependsOn.expr] : []].flatMap(refsOf));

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
export const graphOf = (c: Config) => inOrder(new Map([...c.resources.values()].map(r => [r.address, dependenciesOf(c, r)])));

const NEEDS: Readonly<Record<string, string>> = { string: 'string', number: 'a number', bool: 'a bool', map: 'map of string' };
/** A value as an argument's or variable's type has it (numbers and booleans become strings and back, as Terraform converts them). */
export function convert(v: Value, type: 'string' | 'number' | 'bool' | 'map'): { value: Value } | { error: string } {
  const bad = { error: type === 'string' || type === 'map' ? `${NEEDS[type]} required` : `${NEEDS[type]} is required` };
  if (v === null || isUnknown(v)) return { value: v };
  if (type === 'map') {
    if (!isMap(v)) return bad;
    const each = Object.entries(v).map(([k, x]) => [k, convert(x, 'string')] as const), wrong = each.find(([, x]) => 'error' in x);
    return wrong ? { error: `element "${wrong[0]}": string required` } : { value: Object.fromEntries(each.map(([k, x]) => [k, (x as { value: Value }).value])) };
  }
  if (typeof v === 'object') return bad;
  if (type === 'string') return { value: String(v) };
  if (type === 'number') return typeof v === 'number' ? { value: v } : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? { value: Number(v) } : bad;
  return typeof v === 'boolean' ? { value: v } : v === 'true' || v === 'false' ? { value: v === 'true' } : bad;
}
