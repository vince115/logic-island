import type { ModelDiagram } from './types';

/*
 * MD7: changing a site map in the editor. A page is put under another one by naming the page above it, so a page moves
 * with everything under it, has one page above it at most, and can never go under itself or under a page below it: a
 * circle cannot be drawn. Pure functions; validate-sitemap.ts keeps the maps the editor could not draw out of the lessons.
 */

/** The page right above a page, or undefined at the top. */
export const pageAbove = (d: ModelDiagram, page: string): string | undefined => d.edges.find(e => e.to === page)?.from;
/** The pages right under a page. */
export const pagesBelow = (d: ModelDiagram, page: string): string[] => d.edges.filter(e => e.from === page).map(e => e.to);

/** Every page under a page, at any level, each page before the ones under it. */
export function pagesUnder(d: ModelDiagram, page: string): string[] {
  const found = new Set<string>();
  const visit = (at: string) => { for (const to of pagesBelow(d, at)) if (to !== page && !found.has(to)) { found.add(to); visit(to); } };
  visit(page);
  return [...found];
}

/** The pages a page can be put under: not itself, and none of the pages under it. */
export function placesFor(d: ModelDiagram, page: string): string[] {
  const under = new Set(pagesUnder(d, page));
  return d.nodes.filter(n => n.id !== page && !under.has(n.id)).map(n => n.id);
}

/** The map with a page under `above` (last among the pages there), or under no page. An impossible place changes nothing. */
export function placeUnder(d: ModelDiagram, page: string, above: string | undefined): ModelDiagram {
  if (above !== undefined && !placesFor(d, page).includes(above)) return d;
  const edges = d.edges.filter(e => e.to !== page);
  // A page has one relationship from above at most, so its id can come from the page's when there is none to keep.
  return { ...d, edges: above === undefined ? edges : [...edges, { id: d.edges.find(e => e.to === page)?.id ?? `up-${page}`, kind: 'child', from: above, to: page }] };
}

/** The map without a page: the pages right under it stay, with no page above them. */
export const removePage = (d: ModelDiagram, page: string): ModelDiagram =>
  ({ ...d, nodes: d.nodes.filter(n => n.id !== page), edges: d.edges.filter(e => e.from !== page && e.to !== page) });
