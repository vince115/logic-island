import { normName, type NotationProfile } from './profiles';
import { isElse } from './sequence';
import { guardsWritten, nestingOf } from './sequence-assert';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelExercise, type ModelNotation, type ModelScenario } from './types';

/* MD4: what the validator (validate.ts) checks of a sequence diagram's lifelines, messages and fragments, and of an exercise's guards and scenarios. */

const among = (list: readonly string[], text: string) => list.some(x => normName(x) === normName(text));

/** MD4: the notations an exercise's fixed diagrams may have: its own, and a class diagram beside a sequence diagram (or the other way round). */
export const fixedNotations = (n: ModelNotation): readonly ModelNotation[] => n === 'sequence' ? ['sequence', 'class'] : n === 'class' ? ['class', 'sequence'] : [n];

/** MD4: lifelines' classes, messages and fragments: only where the notation has them, and whole. */
export function sequenceProblems(d: ModelDiagram, p: NotationProfile, fail: (what: string) => void) {
  const fragments = d.fragments ?? [];
  for (const n of d.nodes) if (n.type !== undefined && (d.notation !== 'sequence' || n.kind !== 'lifeline' || !n.type.trim() || [...n.type].length > MODEL_LIMITS.name)) fail(`${n.id}: only a lifeline has a class (1–${MODEL_LIMITS.name} characters)`);
  if (d.notation !== 'sequence') { if (d.fragments !== undefined) fail(`the ${d.notation} notation has no fragments`); return; }
  if (d.edges.length > MODEL_LIMITS.messages || fragments.length > MODEL_LIMITS.fragments) fail(`is larger than ${MODEL_LIMITS.messages} messages and ${MODEL_LIMITS.fragments} fragments`);
  for (const e of d.edges) if ((e.kind === 'sync' || e.kind === 'async') && !e.label?.trim()) fail(`${e.id}: a ${e.kind} message needs its text`);
  for (const f of fragments) {
    if (!Object.hasOwn(p.fragments ?? {}, f.kind)) fail(`${f.id}: ${f.kind} is not a fragment of the notation`);
    if (!f.operands.length || f.operands.length > MODEL_LIMITS.operands) fail(`${f.id} needs 1–${MODEL_LIMITS.operands} operands`);
    for (const o of f.operands) {
      if (!o.guard?.trim() || [...o.guard].length > MODEL_LIMITS.name) fail(`${f.id} needs guards of 1–${MODEL_LIMITS.name} characters`);
      if (![o.first, o.last].every(id => d.edges.some(e => e.id === id))) fail(`${f.id} covers an unknown message`);
    }
  }
  if (nestingOf(d) > MODEL_LIMITS.nesting) fail(`nests its fragments more than ${MODEL_LIMITS.nesting} deep`);
}

/** The optional rules that read another diagram, and the notation of that diagram. */
const READS: Readonly<Record<string, ModelNotation>> = { 'seq.unknown-type': 'class', 'seq.unknown-operation': 'class', 'class.message-operation': 'sequence' };

/** MD4: the guards an exercise offers, the classes of its lifelines' terms, and the diagram beside it that its rules read. */
export function sequenceExerciseProblems(e: ModelExercise, diagrams: readonly [ModelDiagram, string][], p: NotationProfile, fail: (what: string) => void) {
  const guards = e.guards ?? [];
  if (e.guards && !p.fragments && e.solution.notation !== 'state') fail(`offers guards, but the ${e.solution.notation} notation has no fragments`);
  if (guards.length > MODEL_LIMITS.guards || new Set(guards.map(normName)).size !== guards.length || guards.some(g => !g.trim() || isElse(g))) fail(`needs at most ${MODEL_LIMITS.guards} distinct guards (else is always offered)`);
  for (const t of e.terms) if (t.type !== undefined && (e.solution.notation !== 'sequence' || !t.kinds.includes('lifeline'))) fail(`term ${t.name} has a class, but is never drawn as a lifeline`);
  for (const [d, what] of diagrams) {
    for (const g of guardsWritten(d)) if (!among(guards, g)) fail(`${what}: the guard ${g} is not one of the guards`);
    if (d.notation === 'sequence') for (const n of d.nodes) {
      const type = e.terms.find(t => normName(t.name) === normName(n.name))?.type;
      if (n.kind === 'lifeline' && (type ?? '') !== (n.type ?? '')) fail(`${what}: the lifeline ${n.name} does not have its term's class`);
    }
  }
  for (const id of [...e.rules ?? [], ...e.checks.flatMap(c => c.check === 'rule' ? [c.rule] : [])])
    if (Object.hasOwn(READS, id) && !e.fixed?.some(f => f.diagram.notation === READS[id])) fail(`turns on ${id}, which needs a fixed ${READS[id]} diagram`);
}

function scenarioProblems(s: ModelScenario, guards: readonly string[], fail: (what: string) => void) {
  if (s.holds.some(g => !among(guards, g)) || Object.keys(s.times ?? {}).some(g => !among(guards, g))) fail(': its scenario names a guard the exercise does not offer');
  if (Object.values(s.times ?? {}).some(n => !Number.isInteger(n) || n < 0 || n > 9)) fail(': its scenario repeats a loop 0–9 times');
}

/** MD4: an `order` or `fragment` check names messages and guards the exercise offers. */
export function sequenceAssertionProblems(c: Extract<ModelAssertion, { check: 'order' | 'fragment' }>, e: ModelExercise, p: NotationProfile, fail: (what: string) => void) {
  if (e.solution.notation !== 'sequence') return fail(`: the ${e.solution.notation} notation has no messages in order`);
  const guards = e.guards ?? [], labels = e.labels ?? [];
  const message = (m: string) => { if (!among(labels, m)) fail(` names the message ${m}, which is not one of the labels`); };
  if (c.check === 'order') {
    if (!c.messages.length && !c.exact) fail(' needs the messages to look for');
    c.messages.forEach(message);
    if (c.given) scenarioProblems(c.given, guards, fail);
    return;
  }
  if (!Object.hasOwn(p.fragments ?? {}, c.kind)) fail(`: ${c.kind} is not a fragment of the notation`);
  if (!c.parts.length || c.parts.length > MODEL_LIMITS.operands) fail(` needs 1–${MODEL_LIMITS.operands} parts`);
  for (const part of c.parts) {
    if (!isElse(part.guard) && !among(guards, part.guard)) fail(` names the guard ${part.guard}, which the exercise does not offer`);
    part.messages?.forEach(message);
  }
}
