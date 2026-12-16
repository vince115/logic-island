/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H), LLM15: the nearest points, by looking at all of them and by walking a graph of
 * neighbours. One layer only: HNSW has several and begins at the top, which the lesson says in words. The points stand on a plane and are
 * whole numbers, so every distance is exact; what is compared is how many distances are worked out, never seconds.
 */
export interface Point { id: string; x: number; y: number }
export interface NearestQuery { id: string; label: string; x: number; y: number }
export interface NearestExplorer {
  view: 'nearest'; id: string; title: string; description: string;
  points: Point[]; /** Each point is linked with this many of its nearest; a link goes both ways. */ links: number; /** Where every walk begins. */ entry: string;
  queries: NearestQuery[]; query: string; /** How many are wanted. */ k: number; /** How many the walk keeps while it goes on (ef). */ widths: number[]; width: number;
}
type At = { x: number; y: number };
/** Squared: the order is the same, and the number stays whole. */
export const distance2 = (a: At, b: At) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export interface Near { id: string; d2: number }
const order = (a: Near, b: Near) => a.d2 - b.d2 || (a.id < b.id ? -1 : 1);

export const exactNearest = (points: readonly Point[], q: At, k: number): Near[] => points.map(p => ({ id: p.id, d2: distance2(p, q) })).sort(order).slice(0, k);

/** Each point's neighbours, nearest first. */
export function graphOf(points: readonly Point[], links: number): Map<string, string[]> {
  const g = new Map(points.map(p => [p.id, new Set<string>()]));
  for (const p of points) for (const n of exactNearest(points.filter(o => o !== p), p, links)) { g.get(p.id)!.add(n.id); g.get(n.id)!.add(p.id); }
  const at = new Map(points.map(p => [p.id, p]));
  return new Map([...g].map(([id, to]) => [id, [...to].map(o => ({ id: o, d2: distance2(at.get(o)!, at.get(id)!) })).sort(order).map(n => n.id)]));
}

/** One step: the point stood on, the neighbours looked at for the first time, and the best ones known after it. */
export interface Walk { at: string; looked: string[]; best: Near[]; /** How many distances so far. */ count: number }
/** The search of one layer of HNSW: go on from the nearest point not yet stood on, until it is farther than the worst of the `width` best. */
export function walk(points: readonly Point[], graph: ReadonlyMap<string, readonly string[]>, entry: string, q: At, width: number): Walk[] {
  const at = new Map(points.map(p => [p.id, p])), near = (id: string): Near => ({ id, d2: distance2(at.get(id)!, q) });
  const seen = new Set([entry]); let open = [near(entry)], best = [near(entry)]; const steps: Walk[] = [];
  while (open.length) {
    const here = open[0]; open = open.slice(1);
    if (best.length >= width && here.d2 > best.at(-1)!.d2) break;
    const looked = graph.get(here.id)!.filter(n => !seen.has(n));
    for (const id of looked) { seen.add(id); const n = near(id); if (best.length < width || n.d2 < best.at(-1)!.d2) { open = [...open, n].sort(order); best = [...best, n].sort(order).slice(0, width); } }
    steps.push({ at: here.id, looked, best, count: seen.size });
  }
  return steps;
}
export interface NearestRun { steps: Walk[]; found: Near[]; exact: Near[]; /** How many of the true k nearest were found, over k. */ recall: number; count: number; bruteCount: number }
export function nearestRun(x: NearestExplorer, queryId: string, width: number): NearestRun {
  const q = x.queries.find(c => c.id === queryId); if (!q) throw new Error(`no query ${queryId}`);
  const steps = walk(x.points, graphOf(x.points, x.links), x.entry, q, width), exact = exactNearest(x.points, q, x.k), found = steps.at(-1)!.best.slice(0, x.k);
  return { steps, found, exact, recall: found.filter(f => exact.some(e => e.id === f.id)).length / x.k, count: steps.at(-1)!.count, bruteCount: x.points.length };
}
/** Over all the queries. */
export function meanRecall(x: NearestExplorer, width: number): { recall: number; count: number } {
  const runs = x.queries.map(q => nearestRun(x, q.id, width)), mean = (f: (r: NearestRun) => number) => runs.reduce((s, r) => s + f(r), 0) / runs.length;
  return { recall: mean(r => r.recall), count: mean(r => r.count) };
}
export function nearestProblems(x: NearestExplorer): string[] {
  const problems: string[] = [], ids = x.points.map(p => p.id);
  if (new Set(ids).size !== ids.length || new Set(x.queries.map(q => q.id)).size !== x.queries.length) problems.push('two points or two queries have the same id');
  if ([...x.points, ...x.queries].some(p => ![p.x, p.y].every(n => Number.isInteger(n) && n >= 0 && n <= 100))) problems.push('a point is a whole number from 0 to 100 each way');
  if (new Set(x.points.map(p => `${p.x} ${p.y}`)).size !== ids.length) problems.push('two points stand on the same place');
  if (!ids.includes(x.entry)) problems.push(`no point ${x.entry} to begin at`);
  if (!x.queries.some(q => q.id === x.query)) problems.push(`no query ${x.query}`);
  if (!Number.isInteger(x.links) || x.links < 1 || x.links >= ids.length || !Number.isInteger(x.k) || x.k < 1 || x.k >= ids.length) problems.push('the links and the number wanted are from 1 up and fewer than the points');
  if (!x.widths.includes(x.width) || x.widths.some((w, i) => !Number.isInteger(w) || w < x.k || (i > 0 && w <= x.widths[i - 1]))) problems.push('the widths go up from the number wanted, and include the first one shown');
  if (problems.length) return problems;
  const g = graphOf(x.points, x.links), reached = new Set([x.entry]); for (const id of reached) for (const n of g.get(id)!) reached.add(n);
  if (reached.size !== ids.length) problems.push(`the walk can never get to ${ids.filter(i => !reached.has(i)).join(', ')}`);
  // Two points as near as each other would leave it to the order of names which one is right.
  for (const q of x.queries) { const all = exactNearest(x.points, q, ids.length); for (let i = 1; i <= x.k; i++) if (all[i].d2 === all[i - 1].d2) problems.push(`query ${q.id}: ${all[i - 1].id} and ${all[i].id} are as near as each other`); }
  return problems;
}
