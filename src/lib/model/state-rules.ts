import { reach } from './flow';
import { kindLabel, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import { eventsOf, isIgnored, transitionsOn, transitionText } from './state';
import type { ModelDiagram, ModelEdge, ModelFailure } from './types';

/*
 * MD5: the rules of UML state machines (§5.6.1). Standard (UML's own): one initial pseudostate at most, with one
 * transition that waits for nothing. Lesson rules, stricter than UML and said as 「本課的規則」 with what UML itself
 * allows in the note: the machine has a start and every state is reached from it; a transition out of a state names
 * its event; the same event never has two transitions that may both be taken. Optional ones an exercise turns on: every
 * state can be left; every state says what it does with every event (a transition, or that it ignores the event).
 */

const name = (d: ModelDiagram, id: string) => quote(d.nodes.find(n => n.id === id)?.name ?? id);
const arrow = (d: ModelDiagram, e: ModelEdge) => `${name(d, e.from)} → ${name(d, e.to)}`;
const kindOf = (d: ModelDiagram, id: string) => d.nodes.find(n => n.id === id)?.kind;
const written = (e: ModelEdge) => quote(transitionText(e));

export const STATE_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'state.initial': {
    label: '起始點最多一個，只有一條轉移離開它，這條轉移不寫事件與守衛', scope: 'standard',
    check: (d, p) => {
      const initials = d.nodes.filter(n => n.kind === 'initial'), what = kindLabel(p, 'initial'), out: ModelFailure[] = [];
      if (initials.length > 1) out.push({ rule: 'state.initial', elements: initials.map(n => n.id), message: `圖上有 ${initials.length} 個${what}：一個狀態機只從一個地方開始。` });
      for (const n of initials) {
        const outs = d.edges.filter(e => e.from === n.id), waits = outs.filter(e => e.label?.trim() || e.guard?.trim());
        if (outs.length > 1) out.push({ rule: 'state.initial', elements: outs.map(e => e.id), message: `${what}${quote(n.name)}有 ${outs.length} 條轉移離開它：只能有一條，指出一開始在哪個狀態。` });
        for (const e of waits) out.push({ rule: 'state.initial', elements: [e.id], message: `離開${what}${quote(n.name)}的轉移寫了${written(e)}：狀態機一開始就走這條轉移，不等任何事件，也不看守衛。` });
      }
      return out;
    },
  },
  'state.unreachable': {
    label: '有起始點，而且從它走得到每個狀態', scope: 'lesson',
    note: 'UML 允許狀態機不畫起始點（這時沒有說一開始在哪個狀態），也不檢查每個狀態走不走得到；本課要求畫出起始點。走不到的狀態，物件永遠不會處於那個狀態，通常是少畫了一條轉移。',
    check: (d, p) => {
      const starts = d.nodes.filter(n => n.kind === 'initial').map(n => n.id), what = kindLabel(p, 'initial');
      if (!d.nodes.length) return [];
      if (!starts.length) return [{ rule: 'state.unreachable', elements: [], message: `圖上還沒有${what}，看不出一開始在哪個狀態（本課的規則：有起始點，而且從它走得到每個狀態）。` }];
      const seen = reach(starts, id => d.edges.filter(e => e.from === id).map(e => e.to));
      return d.nodes.filter(n => !seen.has(n.id)).map(n => ({ rule: 'state.unreachable', elements: [n.id],
        message: `從${what}走不到${kindLabel(p, n.kind)}${quote(n.name)}（本課的規則：從起始點走得到每個狀態）。` }));
    },
  },
  'state.event': {
    label: '離開狀態的每條轉移都寫出事件', scope: 'lesson',
    note: 'UML 允許轉移不寫事件（完成轉移：狀態裡的工作一做完就自動離開）；本課的狀態只是「等待事件」，所以每條離開狀態的轉移都寫出是什麼事件讓它發生。',
    check: d => d.edges.filter(e => kindOf(d, e.from) === 'state' && !e.label?.trim()).map(e => ({ rule: 'state.event', elements: [e.id],
      message: `轉移${arrow(d, e)}沒有寫事件，看不出什麼時候發生（本課的規則：離開狀態的每條轉移都寫出事件）。` })),
  },
  'state.nondeterministic': {
    label: '同一個狀態、同一個事件，最多只有一條轉移可以走', scope: 'lesson',
    note: 'UML 允許兩條轉移同時成立，但沒有規定會走哪一條；本課要求看到事件就知道下一個狀態：同一個狀態、同一個事件有好幾條轉移時，每一條都寫守衛，而且守衛互不相同。守衛的內容會不會同時成立，網站看不出來，要自己確認。',
    check: d => {
      const out: ModelFailure[] = [];
      for (const n of d.nodes.filter(x => x.kind === 'state')) for (const event of eventsOf(d)) {
        const on = transitionsOn(d, n.id, event);
        if (on.length < 2) continue;
        const bare = on.filter(e => !e.guard?.trim()), guards = new Set(on.filter(e => e.guard?.trim()).map(e => e.guard!.normalize('NFKC').trim().toLowerCase()));
        if (!bare.length && guards.size === on.length) continue;
        out.push({ rule: 'state.nondeterministic', elements: on.map(e => e.id), message: `在${quote(n.name)}收到${quote(event)}，有 ${on.length} 條轉移可以走${bare.length ? `，其中 ${bare.length} 條沒有寫守衛` : '，守衛卻相同'}，無法決定走哪一條（本課的規則：同一個狀態、同一個事件，最多只有一條轉移可以走）。` });
      }
      return out;
    },
  },
  'state.dead-end': {
    label: '每個狀態都離得開（結束狀態除外）', scope: 'lesson', optional: true,
    note: 'UML 允許進去之後就出不來的狀態；本練習要求每個狀態至少有一條轉移通往別的狀態，真的結束了就畫成結束狀態。',
    check: (d, p) => d.nodes.filter(n => n.kind === 'state' && !d.edges.some(e => e.from === n.id && e.to !== n.id)).map(n => ({ rule: 'state.dead-end', elements: [n.id],
      message: `${kindLabel(p, 'state')}${quote(n.name)}沒有任何轉移通往別的狀態，進去之後就出不來了（本課的規則：每個狀態都離得開，真的結束就畫成${kindLabel(p, 'final')}）。` })),
  },
  'state.unhandled': {
    label: '每個狀態對每個事件都有轉移，或列為忽略', scope: 'lesson', optional: true,
    note: 'UML 規定：目前的狀態沒有轉移在等的事件，會直接略過，不算錯誤。真正的風險是設計的人沒有想到，所以本練習要求每個狀態與每個事件都明白表態：有轉移，或明白列為忽略，不能都沒有，也不能兩者都有。',
    check: d => {
      const out: ModelFailure[] = [], rule = '本課的規則：每個狀態對每個事件都有轉移，或列為忽略';
      for (const n of d.nodes.filter(x => x.kind === 'state')) {
        const missing: string[] = [];
        for (const event of eventsOf(d)) {
          const on = transitionsOn(d, n.id, event).length > 0, ignored = isIgnored(d, n.id, event);
          if (on && ignored) out.push({ rule: 'state.unhandled', elements: [n.id], message: `${quote(n.name)}對${quote(event)}有轉移，又列為忽略（${rule}，不能兩者都有）。` });
          else if (!on && !ignored) missing.push(event);
        }
        if (missing.length) out.push({ rule: 'state.unhandled', elements: [n.id], message: `在${quote(n.name)}收到${missing.map(quote).join('、')}，圖上沒有說該怎麼辦（${rule}）。` });
      }
      return out;
    },
  },
};
