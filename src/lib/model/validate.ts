import { distractors, effectiveChecks, isGenerated } from './assert';
import { activeRules, checkModel, fixedContext } from './check';
import { c4RefinesProblem, impactAssertionProblems, impactExampleProblems, viewProblems } from './validate-component';
import { sameMember, VISIBILITY_NAMES } from './class';
import { parseMultiplicity } from './multiplicity';
import { normName, PROFILES } from './profiles';
import { alwaysRules, isRuleOf, optionalRules, ruleDef, ruleFailures } from './rules';
import { MODEL_LIMITS, MODEL_NOTATIONS, type ModelAssertion, type ModelContext, type ModelDiagram, type ModelDiagramExample, type ModelExercise, type ModelLessonContent, type ModelTerm } from './types';
import { bankProblems, classProblems } from './validate-class';
import { fixedNotations, sequenceAssertionProblems, sequenceExerciseProblems, sequenceProblems } from './validate-sequence';
import { sitemapExerciseProblems } from './validate-sitemap';
import { runAssertionProblems, stateExerciseProblems, stateProblems, transitionAssertionProblems } from './validate-state';

/*
 * MD1: everything the validator checks in `content.models` (§5.7; validateContent runs it and prefixes the lesson id).
 * Diagrams: a known notation, kinds of its profile, unique ids, ends and groups that exist, labels only where a kind has
 * one, within MODEL_LIMITS (breaking a rule is not a shape problem: mistakes do it on purpose). Examples: they keep every
 * always-checked rule, and `shows` lists exactly the rules they break. Exercises: a term bank with distractors, diagrams
 * drawn from it, known optional rules, checks that name terms and kinds, a reference and alternatives that pass, a
 * starting diagram that does not, and typical mistakes that fail on the rule or check they name.
 * MD2: a lane may be `in` a pool (a group kind with `within`); `view` and `refines` are DFD only, and `refines` names a
 * process of another diagram of the lesson (an example, or one of the exercise's fixed diagrams), never itself or a
 * loop. Examples are checked with the lesson's examples as context; an exercise's diagrams with its fixed diagrams, and
 * every diagram of an exercise refines what its reference refines. path / no-path checks need a notation with flows.
 * MD3: members only where the notation's elements hold them, drawn from the exercise's member bank; multiplicities only
 * on relationships that carry them, from the ones the editor offers (validate-class.ts). MD4: messages, fragments, guards
 * and scenarios of sequence diagrams (validate-sequence.ts); a sequence diagram may be fixed beside a class diagram, and
 * the other way round. MD5: a state machine's events, guards, actions and ignored events, and the runs an exercise
 * checks (validate-state.ts); a state machine example may say `play`. MD6: C4's views, the context diagram a container
 * diagram opens, and what a change affects (validate-component.ts). MD7: the level a check asks of a site map's page, and maps the editor
 * can draw (validate-sitemap.ts).
 */

function diagramProblems(d: ModelDiagram, where: string): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`${where}: ${what}`);
  if (!(MODEL_NOTATIONS as readonly string[]).includes(d.notation)) { fail(`unknown notation ${d.notation}`); return problems; }
  const p = PROFILES[d.notation], groups = d.groups ?? [];
  if (d.nodes.length > MODEL_LIMITS.nodes || d.edges.length > MODEL_LIMITS.edges || groups.length > MODEL_LIMITS.groups)
    fail(`is larger than ${MODEL_LIMITS.nodes} elements, ${MODEL_LIMITS.edges} relationships and ${MODEL_LIMITS.groups} groups`);
  const ids = [...d.nodes, ...d.edges, ...groups, ...d.fragments ?? []].map(x => x.id);
  if (ids.some(id => !id?.trim()) || new Set(ids).size !== ids.length) fail('needs distinct ids for its elements, relationships and groups');
  for (const x of [...d.nodes, ...groups]) if (!x.name?.trim() || [...x.name].length > MODEL_LIMITS.name) fail(`${x.id} needs a name of 1–${MODEL_LIMITS.name} characters`);
  for (const n of d.nodes) {
    if (!Object.hasOwn(p.nodes, n.kind)) fail(`${n.id}: ${n.kind} is not an element of the ${d.notation} notation`);
    if (n.in !== undefined && !groups.some(g => g.id === n.in)) fail(`${n.id} is in unknown group ${n.in}`);
  }
  for (const g of groups) {
    if (!Object.hasOwn(p.groups, g.kind)) { fail(`${g.id}: ${g.kind} is not a group of the ${d.notation} notation`); continue; }
    if (g.in === undefined) continue;
    const within = p.groups[g.kind].within;
    if (!within) fail(`${g.id}: a ${g.kind} is not drawn inside another group`);
    else if (!groups.some(x => x.id === g.in && x.kind === within && x.id !== g.id)) fail(`${g.id} is in ${g.in}, which is not a ${within} of the diagram`);
  }
  viewProblems(d, fail);
  for (const [kind, { max }] of Object.entries(p.groups)) if (groups.filter(g => g.kind === kind).length > max) fail(`has more than ${max} ${kind}`);
  for (const e of d.edges) {
    const info = Object.hasOwn(p.edges, e.kind) ? p.edges[e.kind] : undefined;
    if (!info) fail(`${e.id}: ${e.kind} is not a relationship of the ${d.notation} notation`);
    if (!d.nodes.some(n => n.id === e.from) || !d.nodes.some(n => n.id === e.to)) fail(`${e.id} joins an unknown element`);
    if (e.label !== undefined && (!info?.labelName || !e.label.trim())) fail(`${e.id}: ${e.kind} carries no label`);
  }
  classProblems(d, p, fail);
  sequenceProblems(d, p, fail);
  stateProblems(d, fail);
  return problems;
}

/** MD2: `refines` names a process of a DFD in the context, never the diagram itself, and the chain above has no loop. */
function refinesProblems(d: ModelDiagram, self: string, ctx: ModelContext, fail: (what: string) => void) {
  const seen = new Set([self]);
  let at = d, id = self;
  while (at.refines) {
    const { diagram, node } = at.refines, up = ctx[diagram], who = at === d ? 'refines' : `${id} refines`;
    if (seen.has(diagram)) {
      const first = d.refines!.diagram;
      fail(at === d ? 'refines itself' : diagram === self ? `refines ${first}, which leads back to it` : `refines ${first}, whose levels above refine each other in a loop`);
      return;
    }
    if (!up) { fail(`${who} ${diagram}, which is not a diagram it can refer to`); return; }
    if (d.notation === 'component') { const problem = c4RefinesProblem(up, node); if (problem) fail(`refines ${diagram}:${node}, ${problem}`); return; }
    if (up.notation !== 'dfd' || up.nodes.find(n => n.id === node)?.kind !== 'process') { fail(`${who} ${diagram}:${node}, which is not a process of a DFD`); return; }
    seen.add(diagram);
    if (seen.size > 4) { fail('refines more than three levels'); return; }
    at = up; id = diagram;
  }
}

function exampleProblems(x: ModelDiagramExample, ctx: ModelContext): string[] {
  const where = `diagram ${x.id}`, problems = diagramProblems(x.diagram, where);
  const fail = (what: string) => problems.push(`${where}: ${what}`);
  if (!x.title?.trim() || !x.description?.trim()) fail('needs a title and a description');
  if (problems.length) return problems;
  refinesProblems(x.diagram, x.id, ctx, fail);
  const grid = PROFILES[x.diagram.notation].layout;
  if (x.at !== undefined && (grid === 'layered' || grid === 'sequence')) fail('at gives grid cells, which only use-case and class diagrams have (MD2 diagrams are laid out by the engine)');
  impactExampleProblems(x, fail);
  if (x.play !== undefined && grid !== 'sequence' && x.diagram.notation !== 'state') fail('only a sequence diagram plays its scenarios, and a state machine its events');
  if (problems.length) return problems;
  const n = x.diagram.notation, shows = x.shows ?? [];
  for (const id of shows) if (!isRuleOf(n, id)) fail(`shows ${id}, which is not a rule of the ${n} notation`);
  if (new Set(shows).size !== shows.length) fail('repeats a rule in shows');
  for (const [id, cell] of Object.entries(x.at ?? {})) {
    const node = x.diagram.nodes.find(m => m.id === id);
    if (!node) fail(`at names unknown element ${id}`);
    else if (cell.length !== 2 || cell.some(v => !Number.isInteger(v) || v < 0 || v > 20) || (node.kind === 'actor' && !node.in && cell[0] > 1) || (grid === 'class' && cell[0] > 3)) fail(`at gives ${id} a cell that is not a grid cell`);
  }
  const region = (id: string) => { const m = x.diagram.nodes.find(y => y.id === id)!; return m.kind === 'actor' && !m.in ? 'side' : m.in ?? 'free'; };
  const cells = Object.entries(x.at ?? {}).filter(([id]) => x.diagram.nodes.some(m => m.id === id)).map(([id, c]) => `${region(id)}:${c.join()}`);
  if (new Set(cells).size !== cells.length) fail('at puts two elements in the same cell');
  // The example keeps every always-checked rule, and breaks exactly the rules it says it shows.
  const checked = [...new Set([...PROFILES[n].rules.filter(id => !ruleDef(id)?.optional), ...shows.filter(id => isRuleOf(n, id))])];
  const broken = [...new Set(ruleFailures(x.diagram, checked, ctx).map(f => f.rule))];
  const extra = broken.filter(id => !shows.includes(id)), unseen = shows.filter(id => !broken.includes(id));
  if (extra.length) fail(`breaks ${extra.join(', ')}, which it does not say it shows`);
  if (unseen.length) fail(`says it shows ${unseen.join(', ')}, which it does not break`);
  return problems;
}

/** Each element and group is a term allowing its kind, and each label one of the exercise's labels. */
function termProblems(d: ModelDiagram, terms: readonly ModelTerm[], labels: readonly string[], fail: (what: string) => void, what: string) {
  for (const x of [...d.nodes, ...d.groups ?? []]) {
    const term = terms.find(t => normName(t.name) === normName(x.name));
    if (!term) fail(`${what}: ${x.name} is not a term`);
    else if (!term.kinds.includes(x.kind)) fail(`${what}: the term ${x.name} is not offered as ${x.kind}`);
  }
  for (const e of d.edges) if (e.label !== undefined && !labels.some(l => normName(l) === normName(e.label!))) fail(`${what}: the label ${e.label} is not one of the labels`);
}

function assertionProblems(c: ModelAssertion, e: ModelExercise, fail: (what: string) => void) {
  const p = PROFILES[e.solution.notation], at = `check ${c.id}`;
  const term = (name: string) => { if (!e.terms.some(t => normName(t.name) === normName(name))) fail(`${at} names ${name}, which is not a term`); };
  const kinds = { node: [...Object.keys(p.nodes), ...Object.keys(p.groups)], edge: Object.keys(p.edges), group: [...Object.keys(p.groups), ...Object.keys(p.fragments ?? {})], member: [...new Set(Object.values(p.members ?? {}).flat())] as string[] };
  if (!c.label?.trim()) fail(`${at} needs a label`);
  switch (c.check) {
    case 'node': case 'no-node':
      term(c.name);
      if (c.kind !== undefined && !kinds.node.includes(c.kind)) fail(`${at}: ${c.kind} is not an element of the notation`);
      if (c.check === 'node' && c.in !== undefined) term(c.in);
      break;
    case 'edge': case 'no-edge':
      term(c.from); term(c.to);
      if (c.kind !== undefined && !kinds.edge.includes(c.kind)) fail(`${at}: ${c.kind} is not a relationship of the notation`);
      if (c.check === 'edge' && c.ends !== undefined && (!Object.hasOwn(p.edges, c.kind) || !p.edges[c.kind].multiplicity || [c.ends.from, c.ends.to].every(t => t === undefined)
        || [c.ends.from, c.ends.to].some(t => t !== undefined && !parseMultiplicity(t)))) fail(`${at}: ends gives the multiplicities of a relationship that has them`);
      if (c.check === 'edge') transitionAssertionProblems(c, e, what => fail(`${at}${what}`));
      if (c.check === 'edge' && c.edgeLabel !== undefined && !(e.labels ?? []).some(l => normName(l) === normName(c.edgeLabel!))) fail(`${at}: the label ${c.edgeLabel} is not one of the labels`);
      break;
    case 'count':
      if (c.kind !== undefined && !kinds[c.of].includes(c.kind)) fail(`${at}: ${c.kind} is not a kind of ${c.of}`);
      if ((c.min === undefined && c.max === undefined) || [c.min, c.max].some(v => v !== undefined && (!Number.isInteger(v) || v < 0)) || (c.min !== undefined && c.max !== undefined && c.min > c.max))
        fail(`${at} needs a min or max: whole numbers, min not above max`);
      if (c.of === 'member' && !p.members) fail(`${at}: the ${e.solution.notation} notation has no members`);
      if (c.in !== undefined) { if (c.of === 'member') term(c.in); else fail(`${at}: only members are counted in a class`); }
      break;
    case 'member': case 'no-member':
      if (c.of !== undefined) term(c.of);
      if (!kinds.member.includes(c.member)) fail(`${at}: the ${e.solution.notation} notation has no ${c.member}`);
      else if (!(e.members ?? []).some(m => sameMember(m, { kind: c.member, name: c.name, params: c.params }))) fail(`${at} names the member ${c.name}, which is not in the member bank`);
      if (c.check === 'member' && c.visibility !== undefined && !Object.hasOwn(VISIBILITY_NAMES, c.visibility)) fail(`${at}: ${c.visibility} is not a visibility`);
      break;
    case 'rule':
      if (!optionalRules(e.solution.notation).includes(c.rule)) fail(`${at} names ${c.rule}, which is not an optional rule of the notation (always-checked rules need no check)`);
      break;
    case 'run': runAssertionProblems(c, e, what => fail(`${at}${what}`)); break;
    case 'impact': impactAssertionProblems(c, e, what => fail(`${at}${what}`)); break;
    case 'depth':
      if (e.solution.notation !== 'sitemap') { fail(`${at}: only a site map has levels`); break; }
      term(c.name);
      if ((c.is === undefined) === (c.max === undefined) || !Number.isInteger(c.is ?? c.max) || (c.is ?? c.max)! < 1) fail(`${at} needs one level, is or max: a whole number from 1`);
      break;
    case 'order': case 'fragment': sequenceAssertionProblems(c, e, p, what => fail(`${at}${what}`)); break;
    case 'path': case 'no-path':
      if (!p.pathEdges?.length) { fail(`${at}: the ${e.solution.notation} notation has no flows to follow`); break; }
      term(c.from); term(c.to);
      if (c.avoid !== undefined) term(c.avoid);
      if (c.check === 'path' && c.via !== undefined) term(c.via);
      if ([c.check === 'path' ? c.via : undefined, c.avoid].some(v => v !== undefined && [c.from, c.to].some(x => normName(x) === normName(v)))) fail(`${at}: via and avoid name an element other than both ends`);
      break;
    default: fail(`${at}: unknown check`);
  }
}

function exerciseProblems(e: ModelExercise): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`);
  if (!e.title?.trim() || !e.statement?.trim()) fail('needs a title and a statement');
  if (!e.hints?.length || e.hints.some(h => !h.trim())) fail('needs hints');
  if (!e.explanation?.trim()) fail('needs an explanation');
  if (e.kind !== 'build') fail(`kind ${e.kind} is not built yet (MD1 has build exercises)`);
  const labels = e.labels ?? [];
  if (e.terms.length < 2 || e.terms.length > MODEL_LIMITS.terms) fail(`needs 2–${MODEL_LIMITS.terms} terms`);
  if (new Set(e.terms.map(t => normName(t.name))).size !== e.terms.length || e.terms.some(t => !t.name.trim() || [...t.name].length > MODEL_LIMITS.name)) fail('needs terms with distinct names');
  if (labels.length > MODEL_LIMITS.labels || new Set(labels.map(normName)).size !== labels.length || labels.some(l => !l.trim())) fail('needs distinct labels');
  const diagrams: [ModelDiagram, string][] = [[e.starter, 'the starting diagram'], [e.solution, 'the reference'],
    ...(e.alternatives ?? []).map((d, i): [ModelDiagram, string] => [d, `alternative ${i + 1}`]), ...e.mistakes.map((m, i): [ModelDiagram, string] => [m.diagram, `mistake ${i + 1}`])];
  const fixed = e.fixed ?? [];
  if (fixed.length > MODEL_LIMITS.fixed) fail(`shows more than ${MODEL_LIMITS.fixed} fixed diagrams`);
  if (fixed.some(f => !f.id?.trim() || !f.title?.trim()) || new Set(fixed.map(f => f.id)).size !== fixed.length) fail('needs fixed diagrams with distinct ids and titles');
  for (const f of fixed) problems.push(...diagramProblems(f.diagram, `exercise ${e.id}, fixed diagram ${f.id}`));
  for (const [d, what] of diagrams) problems.push(...diagramProblems(d, `exercise ${e.id}, ${what}`));
  if (problems.length) return problems;
  const notation = e.solution.notation, p = PROFILES[notation], ctx = fixedContext(e);
  for (const [d, what] of diagrams) if (d.notation !== notation) fail(`${what} is a ${d.notation} diagram, not ${notation}`);
  // MD2: the fixed diagrams are read, never edited: each keeps the notation's always-checked rules; every diagram of the
  // exercise is the same view and refines the same process as the reference (the editor keeps both as they are).
  for (const f of fixed) {
    if (!fixedNotations(notation).includes(f.diagram.notation)) fail(`fixed diagram ${f.id} is a ${f.diagram.notation} diagram, not ${fixedNotations(notation).join(' or ')}`);
    refinesProblems(f.diagram, f.id, ctx, what => fail(`fixed diagram ${f.id} ${what}`));
    const broken = [...new Set(ruleFailures(f.diagram, alwaysRules(f.diagram.notation), ctx).map(x => x.rule))];
    if (broken.length) fail(`fixed diagram ${f.id} breaks ${broken.join(', ')}`);
  }
  const frame = (d: ModelDiagram) => JSON.stringify([d.view ?? null, d.refines?.diagram ?? null, d.refines?.node ?? null]);
  for (const [d, what] of diagrams) if (frame(d) !== frame(e.solution)) fail(`${what} does not refine the same diagram (or show the same view) as the reference`);
  refinesProblems(e.solution, e.id, ctx, what => fail(`the reference ${what}`));
  for (const t of e.terms) if (!t.kinds.length || new Set(t.kinds).size !== t.kinds.length || t.kinds.some(k => !Object.hasOwn(p.nodes, k) && !Object.hasOwn(p.groups, k)))
    fail(`term ${t.name} needs distinct kinds of the ${notation} notation`);
  for (const [d, what] of diagrams) termProblems(d, e.terms, labels, fail, what);
  bankProblems(e, diagrams, p, fail);
  sequenceExerciseProblems(e, diagrams, p, fail);
  stateExerciseProblems(e, diagrams, fail);
  sitemapExerciseProblems(e, fail);
  if ((e.alternatives?.length ?? 0) > MODEL_LIMITS.alternatives) fail(`has more than ${MODEL_LIMITS.alternatives} alternatives`);
  const rules = e.rules ?? [];
  for (const id of rules) if (!optionalRules(notation).includes(id)) fail(`turns on ${id}, which is not an optional rule of the ${notation} notation`);
  if (new Set(rules).size !== rules.length) fail('turns a rule on twice');
  const ids = e.checks.map(c => c.id);
  if (e.checks.length > MODEL_LIMITS.checks) fail(`has more than ${MODEL_LIMITS.checks} checks`);
  if (ids.some(id => !id?.trim() || isGenerated(id) || id === 'reference' || id === 'distractors') || new Set(ids).size !== ids.length) fail('needs checks with distinct ids (not reference, distractors or a generated prefix)');
  if (ids.some(id => isRuleOf(notation, id))) fail('a check id is the id of a rule');
  for (const c of e.checks) assertionProblems(c, e, fail);
  if (!e.checks.length && !e.fromReference) fail('needs checks or fromReference (what the diagram must show)');
  if (!distractors(e).length) fail('needs at least one distractor: a term no correct diagram uses');
  if (problems.length) return problems;
  for (const [d, what] of [[e.solution, 'the reference'], ...(e.alternatives ?? []).map((d, i) => [d, `alternative ${i + 1}`] as const)] as const) {
    const r = checkModel(e, d);
    if (!r.ok) fail(`${what} fails its own check: ${r.failures.map(f => `${f.rule} ${f.message}`).join(' ')}`);
  }
  if (checkModel(e, e.starter).ok) fail('the starting diagram already passes');
  if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
  if (e.mistakes.length > MODEL_LIMITS.mistakes) fail(`has more than ${MODEL_LIMITS.mistakes} typical mistakes`);
  const known = new Set([...activeRules(e), ...effectiveChecks(e).map(c => c.id)]);
  for (const m of e.mistakes) {
    if (!m.why?.trim()) fail('a typical mistake needs its reason');
    if (!known.has(m.rule)) { fail(`the typical mistake "${m.why}" names ${m.rule}, which this exercise does not check`); continue; }
    const r = checkModel(e, m.diagram);
    if (r.ok) fail(`the typical mistake "${m.why}" passes the check`);
    else if (!r.failures.some(f => f.rule === m.rule)) fail(`the typical mistake "${m.why}" fails on ${[...new Set(r.failures.map(f => f.rule))].join(', ')}, not on ${m.rule}`);
  }
  return problems;
}

export function modelContentProblems(c: ModelLessonContent): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!c.diagrams.length) problems.push('a model-diagram lesson needs at least one example diagram');
  const ctx = exampleContext(c.diagrams);
  for (const x of c.diagrams) { unique(x.id); problems.push(...exampleProblems(x, ctx)); }
  for (const e of c.exercises) { unique(e.id); for (const f of e.fixed ?? []) unique(f.id); problems.push(...exerciseProblems(e)); }
  return problems;
}

/** MD2: the diagrams an example may refer to (the lesson's examples, by id). */
export const exampleContext = (examples: readonly ModelDiagramExample[]): ModelContext => Object.fromEntries(examples.map(x => [x.id, x.diagram]));

/** The rules an example breaks, as shown on the page (computed, never written in the lesson). */
export const exampleViolations = (x: ModelDiagramExample, ctx: ModelContext = {}) => x.shows?.length ? ruleFailures(x.diagram, x.shows, ctx) : [];
