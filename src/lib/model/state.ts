import { normName, profileOf, quote } from './profiles';
import type { ModelDiagram, ModelEdge, ModelEvent, ModelNode } from './types';

/*
 * MD5: a UML state machine as something that runs (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.6.3). In the
 * site's subset a transition's event is the relationship's `label`; its guard and action are `guard` and `action`. The
 * machine starts where the initial pseudostate's transition leads. An event takes the transition of the current state
 * with that event whose guard (if any) holds. An event with no such transition is ignored when the diagram lists it as
 * ignored in that state; otherwise it is refused, which is this site's teaching choice: UML itself silently discards an
 * event nothing waits for (the rules and the player say so). When two transitions may be taken UML leaves the choice
 * open, so the run stops there as ambiguous. Pure functions, in model order.
 */

const same = (a: string | undefined, b: string | undefined) => normName(a ?? '') === normName(b ?? '');
const nodeOf = (d: ModelDiagram, id: string) => d.nodes.find(n => n.id === id);

/** A transition as it is drawn: 「付款 [金額正確] / 寄出收據」 (empty when nothing is written). */
export const transitionText = (e: Pick<ModelEdge, 'label' | 'guard' | 'action'>): string =>
  [e.label?.trim(), e.guard?.trim() && `[${e.guard.trim()}]`, e.action?.trim() && `/ ${e.action.trim()}`].filter(Boolean).join(' ');

/** The text drawn on a relationship's line: a transition's three parts, an activity flow's guard in brackets, (MD6) what an architecture's relationship does, otherwise its label. */
export function lineText(d: Pick<ModelDiagram, 'notation'>, e: ModelEdge): string {
  if (d.notation === 'state') return transitionText(e);
  const label = e.label?.trim() ?? '';
  if (d.notation === 'component' && e.kind !== 'use' && e.kind !== 'call') return [profileOf(d).edges[e.kind]?.label ?? e.kind, label].filter(Boolean).join('：');
  return label && d.notation === 'activity' ? `[${label}]` : label;
}

/** The state the machine starts in: where the first initial pseudostate's first transition leads. */
export function startState(d: ModelDiagram): ModelNode | undefined {
  const initial = d.nodes.find(n => n.kind === 'initial'), first = initial && d.edges.find(e => e.from === initial.id && e.to !== initial.id);
  return first && nodeOf(d, first.to);
}

/** The events of the machine, in order: the declared ones, then any other a transition waits for. */
export function eventsOf(d: ModelDiagram): string[] {
  const out: string[] = [];
  for (const x of [...d.events ?? [], ...d.edges.filter(e => nodeOf(d, e.from)?.kind === 'state').map(e => e.label?.trim() ?? '')])
    if (x && !out.some(y => same(x, y))) out.push(x);
  return out;
}
/** The guards written on the machine's transitions, in order. */
export function guardsUsed(d: ModelDiagram): string[] {
  const out: string[] = [];
  for (const e of d.edges) { const g = e.guard?.trim(); if (g && !out.some(y => same(g, y))) out.push(g); }
  return out;
}

/** The transitions out of a state for an event, whatever their guards. */
export const transitionsOn = (d: ModelDiagram, state: string, event: string): ModelEdge[] => d.edges.filter(e => e.from === state && !!e.label?.trim() && same(e.label, event));
export const isIgnored = (d: ModelDiagram, state: string, event: string) => !!d.ignores?.some(x => x.node === state && same(x.event, event));

/**
 * What one event does in a state: a transition taken; `ignored`, the diagram says the state ignores it; `ended`, the
 * machine is already in a final state; `guarded`, there are transitions but no guard holds; `none`, no transition;
 * `ambiguous`, more than one may be taken.
 */
export type StepOutcome = { kind: 'taken'; edge: ModelEdge; to: ModelNode } | { kind: 'ignored' } | { kind: 'ended' | 'guarded' | 'none' | 'ambiguous'; edges: ModelEdge[] };
export function stepMachine(d: ModelDiagram, state: string, { event, holds = [] }: ModelEvent): StepOutcome {
  if (nodeOf(d, state)?.kind === 'final') return { kind: 'ended', edges: [] };
  const waiting = transitionsOn(d, state, event), open = waiting.filter(e => !e.guard?.trim() || holds.some(g => same(g, e.guard)));
  if (open.length > 1) return { kind: 'ambiguous', edges: open };
  const to = open[0] && nodeOf(d, open[0].to);
  if (to) return { kind: 'taken', edge: open[0], to };
  if (isIgnored(d, state, event)) return { kind: 'ignored' };
  return { kind: waiting.length ? 'guarded' : 'none', edges: waiting };
}

/** One step of a run: the event, the state before it and what happened. */
export interface RunStep { event: ModelEvent; from: ModelNode; outcome: StepOutcome }
export interface MachineRun { start?: ModelNode; steps: RunStep[]; /** The state after the last accepted event. */ at?: ModelNode; /** The number (from 1) of the event that was refused. */ refused?: number }

/** Runs events until one is refused (anything but a transition taken or an event ignored). */
export const runMachine = (d: ModelDiagram, events: readonly ModelEvent[]): MachineRun => run(d, events, true);
/** The same, going on in the same state after an event that is refused: what the reader's own events do. */
export const playMachine = (d: ModelDiagram, events: readonly ModelEvent[]): MachineRun => run(d, events, false);
function run(d: ModelDiagram, events: readonly ModelEvent[], stop: boolean): MachineRun {
  const start = startState(d), steps: RunStep[] = [];
  let at = start;
  if (!at) return { steps };
  for (const [i, event] of events.entries()) {
    const outcome = stepMachine(d, at.id, event);
    steps.push({ event, from: at, outcome });
    if (outcome.kind === 'taken') at = outcome.to;
    else if (outcome.kind !== 'ignored' && stop) return { start, steps, at, refused: i + 1 };
  }
  return { start, steps, at };
}

/** Why an event is refused, in words. */
export function refusalText(outcome: Exclude<StepOutcome, { kind: 'taken' | 'ignored' }>): string {
  if (outcome.kind === 'ended') return '已經到了結束狀態';
  if (outcome.kind === 'ambiguous') return `有 ${outcome.edges.length} 條轉移都可以走，無法決定走哪一條`;
  return outcome.kind === 'guarded' ? '有轉移在等這個事件，但守衛不成立' : '沒有轉移在等這個事件';
}
/** One step in words: 在「待付款」收到「付款」：換到「已付款」，並執行「寄收據」。 */
export function stepText({ event, from, outcome }: RunStep): string {
  const head = `在${quote(from.name)}收到${quote(event.event)}${event.holds?.length ? `（${event.holds.map(quote).join('、')}成立）` : ''}：`;
  if (outcome.kind === 'ignored') return `${head}圖上寫明這個狀態忽略它，留在原來的狀態。`;
  if (outcome.kind !== 'taken') return `${head}被拒絕，${refusalText(outcome)}，留在原來的狀態。`;
  return `${head}${outcome.to.id === from.id ? '留在原來的狀態' : `換到${quote(outcome.to.name)}`}${outcome.edge.action?.trim() ? `，並執行${quote(outcome.edge.action.trim())}` : ''}。`;
}

/** A cell of the state table: the transitions for a state and an event (each with where it leads), or that the state ignores the event. */
export interface StateCell { transitions: { edge: ModelEdge; to: string }[]; ignored: boolean }
export interface StateTable { events: string[]; rows: { state: ModelNode; cells: StateCell[] }[] }
/** The state table: a row per state (not the initial pseudostate, nor the final ones: nothing leaves those), a column per event. */
export function stateTable(d: ModelDiagram): StateTable {
  const events = eventsOf(d);
  return { events, rows: d.nodes.filter(n => n.kind === 'state').map(state => ({ state, cells: events.map(event => ({
    transitions: transitionsOn(d, state.id, event).map(edge => ({ edge, to: nodeOf(d, edge.to)?.name ?? edge.to })), ignored: isIgnored(d, state.id, event) })) })) };
}
