import { normName, quote } from './profiles';
import { refusalText, runMachine } from './state';
import type { ModelAssertion, ModelDiagram, ModelEdge, ModelEvent } from './types';

/*
 * MD5: what an exercise asks of a state machine (§5.6.2): a transition's guard and action (an `edge` check), and what
 * a sequence of events does (`run`). A failure names the event and the state where the learner's machine goes wrong;
 * a hidden sequence only says that one failed.
 */
type Of<K extends ModelAssertion['check']> = Extract<ModelAssertion, { check: K }>;
const same = (a: string | undefined, b: string | undefined) => normName(a ?? '') === normName(b ?? '');

/** An `edge` check's guard and action, on the transitions that have its ends and its event (any one that has both will do). */
export function transitionProblem(a: Of<'edge'>, edges: readonly ModelEdge[]): string | undefined {
  const wrong = (e: ModelEdge) => a.guard !== undefined && !same(a.guard, e.guard) ? '守衛' : a.action !== undefined && !same(a.action, e.action) ? '動作' : undefined;
  const problems = edges.map(wrong);
  if (problems.includes(undefined)) return undefined;
  // The one nearest to right: its guard, at least, is the one asked for.
  const i = Math.max(0, problems.indexOf('動作')), part = problems[i]!, wanted = part === '守衛' ? a.guard : a.action, has = (part === '守衛' ? edges[i].guard : edges[i].action)?.trim();
  return `從${quote(a.from)}到${quote(a.to)}${edges[i].label?.trim() ? `、事件是${quote(edges[i].label!.trim())}` : ''}的轉移${!wanted ? `不需要寫${part}（你寫的是${quote(has!)}）` : has ? `的${part}不對（你寫的是${quote(has)}）` : `還沒有寫出${part}`}。`;
}

/** Events in words: 「付款」（「金額正確」成立）→「出貨」. */
export const eventsText = (events: readonly ModelEvent[]) => events.map(x => `${quote(x.event)}${x.holds?.length ? `（${x.holds.map(quote).join('、')}成立）` : ''}`).join(' → ');

/** A `run` check: where the events lead, or which one is refused. */
export function runProblem(a: Of<'run'>, d: ModelDiagram): string | undefined {
  const message = rawRun(a, d);
  return message && a.hidden ? '有一組沒有公開的事件序列，執行的結果和題目的要求不同：對照題目，再檢查每個狀態收到每個事件時會怎樣。' : message;
}
function rawRun(a: Of<'run'>, d: ModelDiagram): string | undefined {
  const r = runMachine(d, a.events), list = `依序收到${eventsText(a.events)}`;
  if (!r.start || !r.at) return '圖上還沒有起始點指出一開始在哪個狀態，還不能執行事件。';
  const last = r.steps.at(-1)?.outcome, refused = r.refused;
  const stuck = last && last.kind !== 'taken' && last.kind !== 'ignored' ? refusalText(last) : '';
  if (last?.kind === 'ambiguous') return `${list}，到第 ${refused} 個事件時在${quote(r.at.name)}：${stuck}。`;
  if (a.refuses !== undefined) {
    const n = a.refuses, event = quote(a.events[n - 1]?.event ?? '');
    if (refused === n) return undefined;
    return refused !== undefined && refused < n ? `${list}，第 ${refused} 個事件${quote(a.events[refused - 1].event)}在${quote(r.at.name)}就被拒絕了（${stuck}），應該到第 ${n} 個${event}才被拒絕。`
      : `${list}，第 ${n} 個事件${event}應該被拒絕，你的圖卻接受了它。`;
  }
  if (refused !== undefined) return `${list}，第 ${refused} 個事件${quote(a.events[refused - 1].event)}在${quote(r.at.name)}被拒絕：${stuck}。`;
  return same(r.at.name, a.ends) ? undefined : `${list}之後停在${quote(r.at.name)}，應該停在${quote(a.ends ?? '')}。`;
}
