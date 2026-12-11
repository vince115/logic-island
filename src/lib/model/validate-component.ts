import { IMPACT_NOTATIONS } from './impact';
import { normName } from './profiles';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelDiagramExample, type ModelExercise } from './types';

/* MD6: what the validator (validate.ts) checks of a diagram's view and what it refines (a DFD's levels, MD2, and C4's two views), and of `impact` in an example and in a check. */

/** A DFD may be a context diagram; an architecture diagram C4's context or container diagram. Only a DFD, and a container diagram, refine another. */
export function viewProblems(d: ModelDiagram, fail: (what: string) => void) {
  const views = d.notation === 'dfd' ? ['context'] : d.notation === 'component' ? ['context', 'container'] : [];
  if (d.view !== undefined && !views.includes(d.view)) fail(views.length ? `the ${d.notation} notation has no ${d.view} view` : 'only a DFD or an architecture diagram can be a context view');
  if (d.refines === undefined) return;
  if (d.view === 'context') fail('a context diagram is the top level and refines nothing');
  else if (d.notation !== 'dfd' && !(d.notation === 'component' && d.view === 'container')) fail('only a DFD refines a process of another diagram, and a C4 container diagram a system');
  else if (!d.refines.diagram?.trim() || !d.refines.node?.trim()) fail('refines needs a diagram and a process');
}

/** What is wrong with the diagram a container diagram opens. */
export const c4RefinesProblem = (up: ModelDiagram, node: string): string | undefined =>
  up.notation === 'component' && up.view === 'context' && up.nodes.find(n => n.id === node)?.kind === 'system' ? undefined : 'which is not the system of a C4 context diagram';

export function impactExampleProblems(x: ModelDiagramExample, fail: (what: string) => void) {
  if (x.impact === undefined) return;
  if (!IMPACT_NOTATIONS.includes(x.diagram.notation)) { fail('impact follows a change only in class and architecture diagrams'); return; }
  if (!x.impact.length || x.impact.length > MODEL_LIMITS.impact || new Set(x.impact.map(normName)).size !== x.impact.length) fail(`impact needs 1–${MODEL_LIMITS.impact} distinct elements`);
  for (const name of x.impact) if (!x.diagram.nodes.some(n => normName(n.name) === normName(name))) fail(`impact names ${name}, which is not in the diagram`);
}

export function impactAssertionProblems(c: Extract<ModelAssertion, { check: 'impact' }>, e: ModelExercise, fail: (what: string) => void) {
  if (!IMPACT_NOTATIONS.includes(e.solution.notation)) { fail(`: the ${e.solution.notation} notation has no impact`); return; }
  const names = [c.of, ...c.is ?? [], ...c.spares ?? []];
  if (c.is === undefined && !c.spares?.length) fail(' needs what is affected (is) or what is spared (spares)');
  if (new Set(names.map(normName)).size !== names.length) fail(' names an element twice');
  for (const name of names) if (!e.terms.some(t => normName(t.name) === normName(name))) fail(` names ${name}, which is not a term`);
}
