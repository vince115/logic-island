import { sameMember, VISIBILITY_NAMES } from './class';
import { DEFAULT_MULTIPLICITIES, parseMultiplicity } from './multiplicity';
import type { NotationProfile } from './profiles';
import { MODEL_LIMITS, type ModelDiagram, type ModelExercise, type ModelMemberTerm } from './types';

/* MD3: what the validator (validate.ts) checks of a class diagram's members and multiplicities, and of an exercise's member bank. */

/** MD3: a member of a class or of a member bank: a name, and only the parts its kind has. */
function memberProblems(m: ModelMemberTerm, fail: (what: string) => void) {
  const long = (text: string | undefined) => text !== undefined && [...text].length > MODEL_LIMITS.memberText;
  if (!m.name?.trim() || [...m.name].length > MODEL_LIMITS.name) fail(`a member needs a name of 1–${MODEL_LIMITS.name} characters`);
  else if ((m.type !== undefined && !m.type.trim()) || long(m.type) || long(m.params)) fail(`the member ${m.name} needs a type and parameters of at most ${MODEL_LIMITS.memberText} characters`);
  else if (m.kind !== 'operation' && (m.params !== undefined || m.abstract !== undefined)) fail(`the member ${m.name} is not an operation, so it has no parameters and is not abstract`);
  else if (m.kind === 'literal' && m.type !== undefined) fail(`the value ${m.name} has no type`);
}

/** MD3: the members and multiplicities of a diagram. */
export function classProblems(d: ModelDiagram, p: NotationProfile, fail: (what: string) => void) {
  for (const n of d.nodes) {
    if (n.members === undefined) continue;
    const kinds = p.members?.[n.kind];
    if (!kinds) { fail(`${n.id}: a ${n.kind} of the ${d.notation} notation has no members`); continue; }
    if (n.members.length > MODEL_LIMITS.members) fail(`${n.id} has more than ${MODEL_LIMITS.members} members`);
    for (const [i, m] of n.members.entries()) {
      if (!kinds.includes(m.kind)) fail(`${n.id}: a ${n.kind} has no ${m.kind}`);
      memberProblems(m, what => fail(`${n.id}: ${what}`));
      if (m.visibility !== undefined && (!Object.hasOwn(VISIBILITY_NAMES, m.visibility) || m.kind === 'literal')) fail(`${n.id}: ${m.name} has a visibility it cannot have`);
      if (n.members.findIndex(x => sameMember(x, m)) !== i) fail(`${n.id} has ${m.name} twice`);
    }
  }
  for (const e of d.edges) {
    if (e.ends === undefined) continue;
    if (!p.edges[e.kind]?.multiplicity) fail(`${e.id}: ${e.kind} carries no multiplicities`);
    else if ([e.ends.from, e.ends.to].some(t => t !== undefined && (!t.trim() || t.length > 9))) fail(`${e.id} needs multiplicities of 1–9 characters`);
  }
}

/** MD3: the member bank and the multiplicities the editor offers; every diagram's members and multiplicities come from them. */
export function bankProblems(e: ModelExercise, diagrams: readonly [ModelDiagram, string][], p: NotationProfile, fail: (what: string) => void) {
  const bank = e.members ?? [], holds = new Set(Object.values(p.members ?? {}).flat());
  if (bank.length && !p.members) fail(`has a member bank, but the ${e.solution.notation} notation has no members`);
  if (bank.length > MODEL_LIMITS.terms) fail(`has more than ${MODEL_LIMITS.terms} members in its bank`);
  for (const [i, m] of bank.entries()) {
    memberProblems(m, what => fail(`member bank: ${what}`));
    if (p.members && !holds.has(m.kind)) fail(`member bank: ${m.name} is a ${m.kind}, which no element of the notation holds`);
    if (bank.findIndex(x => sameMember(x, m)) !== i) fail(`member bank: ${m.name} twice`);
  }
  for (const [d, what] of diagrams) for (const m of d.nodes.flatMap(n => n.members ?? [])) {
    const inBank = bank.find(x => sameMember(x, m));
    if (!inBank) fail(`${what}: the member ${m.name} is not in the member bank`);
    else if ((inBank.type ?? '') !== (m.type ?? '') || !!inBank.abstract !== !!m.abstract) fail(`${what}: the member ${m.name} is not written as in the member bank`);
  }
  const offered = e.multiplicities ?? DEFAULT_MULTIPLICITIES;
  if (e.multiplicities) {
    if (!Object.values(p.edges).some(x => x.multiplicity)) fail(`offers multiplicities, but no relationship of the ${e.solution.notation} notation has one`);
    if (offered.length < 2 || offered.length > MODEL_LIMITS.multiplicities || new Set(offered).size !== offered.length) fail(`needs 2–${MODEL_LIMITS.multiplicities} distinct multiplicities`);
    for (const t of offered) if (!parseMultiplicity(t)) fail(`offers the multiplicity ${t}, which is not 1, 0..1, *, 1..*, n or n..m`);
  }
  for (const [d, what] of diagrams) for (const x of d.edges) for (const t of [x.ends?.from, x.ends?.to])
    if (t !== undefined && !offered.includes(t)) fail(`${what}: the multiplicity ${t} is not one of those the editor offers`);
}
