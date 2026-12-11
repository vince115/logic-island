import { kindLabel, normName, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import { control, exclusive, fragmentProblems, isElse, messageText, operationName, placeFragments, lifelineText, type ControlIssue } from './sequence';
import type { ModelContext, ModelDiagram, ModelEdge, ModelFailure, ModelFragment, ModelMember, ModelNode } from './types';

/*
 * MD4: the rules of sequence diagrams (§5.6.1, §5.6.4). Standard (UML's own): a reply goes from the lifeline called back
 * to the one that called it, innermost call first; a lifeline takes no message before the one that creates it; an opt or
 * a loop has one part, a part is a run of messages, and fragments nest or stay apart. Lesson rules, stricter than UML
 * and said as 「本課的規則」: one flow of control, so only whoever has it sends messages; every call is answered; a call
 * and its reply are in the same part of a fragment; an alt has two parts or more, its else last. Two optional rules read
 * a class diagram beside the sequence diagram (the lifelines' classes exist, and calls are operations of the receiver's
 * class, inherited ones included), and one reads it the other way round (class.message-operation).
 */

/** A fragment in a message: alt 片段（第 3 到第 6 則）. */
export function fragmentText(d: ModelDiagram, f: ModelFragment): string {
  const p = placeFragments(d).find(x => x.fragment.id === f.id);
  if (!p || p.from < 0) return `${f.kind} 片段`;
  return `${f.kind} 片段（第 ${p.from + 1}${p.to > p.from ? ` 到第 ${p.to + 1}` : ''} 則）`;
}

/** The messages of control() that break one rule (a lesson rule says so in each of them). Called by plain functions below: nothing runs at import. */
const controlFailures = (d: ModelDiagram, id: string, rule: ControlIssue['rule'], lesson = ''): ModelFailure[] =>
  control(d).issues.filter(x => x.rule === rule).map(x => ({ rule: id, elements: [d.edges[x.message].id], message: lesson ? `${x.text.replace(/。$/, '')}（本課的規則：${lesson}）。` : x.text }));

export const SEQUENCE_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'seq.control': {
    label: '訊息由握有控制權的那一方送出', scope: 'lesson',
    note: 'UML 允許好幾條生命線同時做事（例如收到非同步訊息之後各自繼續），誰都可以送出訊息；本課的圖只有一條控制流程：開始的人握有控制權，同步呼叫把它交給對方，回覆再交回來。',
    check: d => controlFailures(d, 'seq.control', 'control', '訊息由握有控制權的那一方送出'),
  },
  'seq.reply': {
    label: '回覆由被呼叫的生命線送回給呼叫它的那一方，先回覆最內層的呼叫', scope: 'standard',
    check: d => controlFailures(d, 'seq.reply', 'reply'),
  },
  'seq.unanswered': {
    label: '每個同步呼叫都畫出回覆', scope: 'lesson',
    note: 'UML 可以省略回覆，啟動條的結束就表示做完了；本課要求畫出來，才看得出控制權什麼時候交回去。呼叫自己的訊息不必畫回覆。',
    check: d => controlFailures(d, 'seq.unanswered', 'unanswered', '每個同步呼叫都畫出回覆'),
  },
  'seq.create': {
    label: '建立訊息是被建立的生命線收到的第一則訊息', scope: 'standard',
    check: d => {
      const out: ModelFailure[] = [], apart = exclusive(d);
      for (const n of d.nodes) {
        const at = d.edges.findIndex(e => e.kind === 'create' && e.to === n.id);
        if (at < 0) continue;
        d.edges.forEach((e, i) => {
          if (i === at || (e.from !== n.id && e.to !== n.id) || apart(i, at)) return;
          if (e.kind === 'create' && e.to === n.id) out.push({ rule: 'seq.create', elements: [e.id], message: `${quote(n.name)}建立了兩次：${messageText(d, at)}已經建立它了。` });
          else if (i < at) out.push({ rule: 'seq.create', elements: [e.id], message: `${messageText(d, i)}用到${quote(n.name)}，但它到${messageText(d, at)}才建立。` });
        });
      }
      return out;
    },
  },
  'seq.operands': {
    label: 'opt 與 loop 只有一個操作數，每個操作數是連續的訊息', scope: 'standard',
    check: d => {
      const out: ModelFailure[] = [];
      const fail = (f: ModelFragment, message: string) => out.push({ rule: 'seq.operands', elements: [f.id], message });
      for (const f of d.fragments ?? []) {
        if (f.kind === 'alt') continue;
        if (f.operands.length !== 1) fail(f, `${fragmentText(d, f)}有 ${f.operands.length} 個操作數：${f.kind} 只有一個，有兩種以上的情況要用 alt。`);
        if (f.operands.some(o => isElse(o.guard))) fail(f, `${fragmentText(d, f)}的守衛寫成 else：else 是 alt 其他守衛都不成立的意思，${f.kind} 要寫出自己的條件。`);
      }
      for (const { kind, fragments: [f], part = 0 } of fragmentProblems(d)) {
        if (kind === 'range') fail(f, `${f.kind} 片段的第 ${part + 1} 個操作數沒有包住訊息：它的第一則要在最後一則之前（或同一則）。`);
        if (kind === 'gap') fail(f, `${fragmentText(d, f)}的第 ${part + 1} 個操作數沒有緊接在前一個操作數後面。`);
      }
      return out;
    },
  },
  'seq.alt': {
    label: 'alt 至少兩個操作數，else 最多一個並寫在最後', scope: 'lesson',
    note: 'UML 沒有規定 alt 的操作數至少幾個，也沒有規定 else 的位置；本課要求寫成這樣：只有一種情況時用 opt，else 放最後才和「前面都不成立」的讀法一致。',
    check: d => (d.fragments ?? []).filter(f => f.kind === 'alt').flatMap(f => {
      const why = f.operands.length < 2 ? '只有一個操作數，只有一種情況時用 opt' : f.operands.slice(0, -1).some(o => isElse(o.guard)) ? '的 else 沒有寫在最後' : '';
      return why ? [{ rule: 'seq.alt', elements: [f.id], message: `${fragmentText(d, f)}${why}（本課的規則：alt 至少兩個操作數，else 最多一個並寫在最後）。` }] : [];
    }),
  },
  'seq.nesting': {
    label: '片段不交錯：整個在另一個片段的同一個操作數裡，或完全在它外面', scope: 'standard',
    check: d => fragmentProblems(d).filter(x => x.kind === 'cross').map(({ fragments: [a, b] }) => ({ rule: 'seq.nesting', elements: [a.id, b.id],
      message: `${fragmentText(d, a)}與${fragmentText(d, b)}交錯：一個片段要整個在另一個片段的同一個操作數裡，或完全在它外面。` })),
  },
  'seq.balance': {
    label: '呼叫與它的回覆在同一個操作數裡', scope: 'lesson',
    note: 'UML 可以在片段外面呼叫、在 alt 的每個操作數裡各畫一個回覆；本課要求呼叫與它的回覆在同一個操作數裡（或都在片段外面），不論走哪一個情況，控制權在片段結束時都和開始時一樣。',
    check: d => controlFailures(d, 'seq.balance', 'balance', '呼叫與它的回覆在同一個操作數裡'),
  },
  'seq.unknown-type': {
    label: '每條生命線的類別都在類別圖裡', scope: 'standard', optional: true,
    check: (d, p, ctx) => {
      const models = classDiagrams(ctx);
      return !models.length ? [] : d.nodes.filter(n => n.type && !models.some(m => classNamed(m, n.type!))).map(n => ({ rule: 'seq.unknown-type', elements: [n.id],
        message: `${kindLabel(p, n.kind)}${quote(lifelineText(n))}的類別${quote(n.type!)}不在類別圖裡。` }));
    },
  },
  'seq.unknown-operation': {
    label: '每則同步與非同步訊息都是接收者類別的操作（包含繼承來的）', scope: 'standard', optional: true,
    check: (d, _p, ctx) => classDiagrams(ctx).flatMap(m => calls(d).filter(c => classNamed(m, c.type) && !operationsOf(m, c.type).has(normName(c.operation)))
      .map(c => ({ rule: 'seq.unknown-operation', elements: [c.edge.id], message: `${messageText(d, c.index)}送給${quote(lifelineText(c.to))}，但類別${quote(c.type)}（與它的父類別）沒有操作${quote(c.operation)}。` }))),
  },
};

/** The class-diagram rule that reads a sequence diagram beside it: the other way round of seq.unknown-operation. */
export const CLASS_SEQUENCE_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'class.message-operation': {
    label: '循序圖裡的每則同步與非同步訊息，都是接收者類別的操作（包含繼承來的）', scope: 'standard', optional: true,
    check: (d, _p, ctx) => {
      const out = new Map<string, ModelFailure>();
      for (const s of Object.values(ctx).filter(x => x.notation === 'sequence')) for (const c of calls(s)) {
        const owner = classNamed(d, c.type);
        if (!owner) out.set(c.type, { rule: 'class.message-operation', message: `循序圖的生命線${quote(lifelineText(c.to))}的類別${quote(c.type)}還沒有畫出來。` });
        else if (!operationsOf(d, c.type).has(normName(c.operation))) out.set(`${c.type}.${normName(c.operation)}`, { rule: 'class.message-operation', elements: [owner.id],
          message: `循序圖的${messageText(s, c.index)}送給${quote(lifelineText(c.to))}，但類別${quote(c.type)}（與它的父類別）沒有操作${quote(c.operation)}。` });
      }
      return [...out.values()];
    },
  },
};

// ---- a sequence diagram and a class diagram ----------------------------------------------------------------------

const classDiagrams = (ctx: ModelContext): ModelDiagram[] => Object.values(ctx).filter(x => x.notation === 'class');
const classNamed = (d: ModelDiagram, name: string): ModelNode | undefined => d.nodes.find(n => n.kind !== 'enumeration' && normName(n.name) === normName(name));

/** The operations (by normalized name) of a class of the diagram: its own and those of everything it inherits or implements. */
export function operationsOf(d: ModelDiagram, className: string): Set<string> {
  const start = classNamed(d, className), seen = new Set<string>(), todo = start ? [start.id] : [];
  const members: ModelMember[] = [];
  for (let id = todo.pop(); id !== undefined; id = todo.pop()) {
    if (seen.has(id)) continue;
    seen.add(id);
    members.push(...d.nodes.find(n => n.id === id)?.members ?? []);
    todo.push(...d.edges.filter(e => e.from === id && (e.kind === 'generalization' || e.kind === 'realization')).map(e => e.to));
  }
  return new Set(members.filter(m => m.kind === 'operation').map(m => normName(m.name)));
}

/** The synchronous and asynchronous messages sent to a lifeline whose class is written, and the operation each one calls. */
function calls(d: ModelDiagram): { edge: ModelEdge; index: number; to: ModelNode; type: string; operation: string }[] {
  return d.edges.flatMap((edge, index) => {
    const to = d.nodes.find(n => n.id === edge.to), operation = operationName(edge.label ?? '');
    return (edge.kind === 'sync' || edge.kind === 'async') && to?.type && operation ? [{ edge, index, to, type: to.type, operation }] : [];
  });
}
