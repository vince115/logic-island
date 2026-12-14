import { cyclesOf, nodeMap } from './graph';
import type { ModelDiagram, ModelExercise } from './types';

/*
 * MD7: what the validator (validate.ts) checks of a site map exercise: the maps the learner starts from or is to reach
 * must be ones the editor can draw (sitemap-edit.ts), where a page has one page above it at most and none goes round in
 * a circle. Pages with no page above them are allowed: putting such a map in order is an exercise. Mistakes may be
 * anything, since they only show what the rules refuse.
 */
export function sitemapExerciseProblems(e: ModelExercise, fail: (what: string) => void) {
  if (e.solution.notation !== 'sitemap') return;
  const maps: [ModelDiagram, string][] = [[e.starter, 'the starting diagram'], [e.solution, 'the reference'], ...(e.alternatives ?? []).map((d, i): [ModelDiagram, string] => [d, `alternative ${i + 1}`])];
  for (const [d, what] of maps) {
    if (cyclesOf(d, 'child').length || d.edges.some(x => x.from === x.to)) fail(`${what} has pages that go round in a circle, which the editor cannot draw`);
    for (const [id, n] of nodeMap(d)) {
      const above = d.edges.filter(x => x.to === id).length;
      if (above > 1) fail(`${what} puts ${n.name} under ${above} pages, which the editor cannot draw`);
    }
  }
}
