import { normName } from './profiles';
import { eventsOf } from './state';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelExercise } from './types';

/* MD5: what the validator (validate.ts) checks of a state machine's events, guards, actions and ignored events, and of an exercise's runs. */

const among = (list: readonly string[], text: string) => list.some(x => normName(x) === normName(text));
const distinct = (list: readonly string[]) => new Set(list.map(normName)).size === list.length && list.every(x => x.trim() && [...x].length <= MODEL_LIMITS.name);

/** A state machine's own parts: only where the notation has them, and whole. */
export function stateProblems(d: ModelDiagram, fail: (what: string) => void) {
  if (d.notation !== 'state') {
    if (d.events !== undefined || d.ignores !== undefined) fail(`the ${d.notation} notation has no events`);
    for (const e of d.edges) if (e.guard !== undefined || e.action !== undefined) fail(`${e.id}: only a state machine's transition has a guard or an action`);
    return;
  }
  if (d.nodes.filter(n => n.kind === 'state').length > MODEL_LIMITS.states || eventsOf(d).length > MODEL_LIMITS.events) fail(`is larger than ${MODEL_LIMITS.states} states and ${MODEL_LIMITS.events} events`);
  if (!distinct(d.events ?? [])) fail('needs distinct events');
  for (const e of d.edges) if ([e.guard, e.action].some(x => x !== undefined && (!x.trim() || [...x].length > MODEL_LIMITS.name))) fail(`${e.id} needs a guard and an action of 1–${MODEL_LIMITS.name} characters, or none`);
  const keys = (d.ignores ?? []).map(x => `${x.node}|${normName(x.event)}`);
  if (new Set(keys).size !== keys.length) fail('ignores an event twice in the same state');
  for (const x of d.ignores ?? []) {
    if (d.nodes.find(n => n.id === x.node)?.kind !== 'state') fail(`ignores ${x.event} in ${x.node}, which is not a state`);
    if (!among(eventsOf(d), x.event)) fail(`ignores ${x.event}, which is not one of its events`);
  }
}

/** An exercise's events, guards and actions: every diagram uses the ones offered, and they all know the same events. */
export function stateExerciseProblems(e: ModelExercise, diagrams: readonly [ModelDiagram, string][], fail: (what: string) => void) {
  const state = e.solution.notation === 'state', actions = e.actions ?? [];
  if (e.actions && !state) fail(`offers actions, but the ${e.solution.notation} notation has none`);
  if (actions.length > MODEL_LIMITS.actions || !distinct(actions)) fail(`needs at most ${MODEL_LIMITS.actions} distinct actions`);
  if (!state) return;
  const events = JSON.stringify(e.solution.events ?? []);
  for (const [d, what] of diagrams) {
    if (d.notation !== 'state') continue;
    if (JSON.stringify(d.events ?? []) !== events) fail(`${what} does not declare the same events as the reference`);
    for (const x of d.events ?? []) if (!among(e.labels ?? [], x)) fail(`${what}: the event ${x} is not one of the labels`);
    for (const x of d.edges) {
      if (x.guard !== undefined && !among(e.guards ?? [], x.guard)) fail(`${what}: the guard ${x.guard} is not one of the guards`);
      if (x.action !== undefined && !among(actions, x.action)) fail(`${what}: the action ${x.action} is not one of the actions`);
    }
  }
}

/** A `run` check: events and guards the exercise offers, and one outcome. */
export function runAssertionProblems(c: Extract<ModelAssertion, { check: 'run' }>, e: ModelExercise, fail: (what: string) => void) {
  if (e.solution.notation !== 'state') return fail(`: the ${e.solution.notation} notation does not run`);
  if (!c.events.length || c.events.length > MODEL_LIMITS.run) fail(` needs 1–${MODEL_LIMITS.run} events`);
  for (const x of c.events) {
    if (!among(e.labels ?? [], x.event)) fail(` names the event ${x.event}, which is not one of the labels`);
    for (const g of x.holds ?? []) if (!among(e.guards ?? [], g)) fail(` names the guard ${g}, which the exercise does not offer`);
  }
  if ((c.ends === undefined) === (c.refuses === undefined)) fail(' says either where the events end or which one is refused');
  if (c.ends !== undefined && !e.terms.some(t => normName(t.name) === normName(c.ends!))) fail(` ends in ${c.ends}, which is not a term`);
  if (c.refuses !== undefined && (!Number.isInteger(c.refuses) || c.refuses < 1 || c.refuses > c.events.length)) fail(' refuses an event it does not have');
}

/** An `edge` check's guard and action: only on transitions, and ones the exercise offers ('' for none). */
export function transitionAssertionProblems(c: Extract<ModelAssertion, { check: 'edge' }>, e: ModelExercise, fail: (what: string) => void) {
  if (c.guard === undefined && c.action === undefined) return;
  if (e.solution.notation !== 'state') return fail(': only a transition has a guard or an action');
  if (c.guard && !among(e.guards ?? [], c.guard)) fail(` names the guard ${c.guard}, which the exercise does not offer`);
  if (c.action && !among(e.actions ?? [], c.action)) fail(` names the action ${c.action}, which the exercise does not offer`);
}
