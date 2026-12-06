import { cyclesOf, groupMap, nameIn } from './graph';
import { quote } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelDiagram, ModelFailure } from './types';

/*
 * MD1: the use-case notation's rules (§5.2, §5.6.1). Standard (UML's own): an actor stands outside the system boundary
 * (it is external to the system), and include and generalization never form a cycle. Lesson rules (stricter than UML,
 * said as 「本課的規則」 everywhere, with what UML itself allows in the note): the diagram draws one system boundary with
 * every use case inside it; every use case can be reached from some actor; every actor uses some use case. Optional
 * lesson rules an exercise may turn on: every extend states its condition; an included use case is shared by at least
 * two use cases. Each failure names the learner's own elements, never the reference answer.
 */

const actors = (d: ModelDiagram) => d.nodes.filter(n => n.kind === 'actor');
const caseNodes = (d: ModelDiagram) => d.nodes.filter(n => n.kind === 'use-case');
const cycleText = (d: ModelDiagram, cycle: string[]) => cycle.map(nameIn(d)).join(' → ');

/** Use cases reached from the actors: association, include (base → included), extend (base → extension), generalization (either way). */
function reachedUseCases(d: ModelDiagram): Set<string> {
  const reached = new Set<string>(), queue: string[] = [];
  const kinds = new Map(d.nodes.map(n => [n.id, n.kind]));
  const reach = (id: string) => { if (kinds.get(id) === 'use-case' && !reached.has(id)) { reached.add(id); queue.push(id); } };
  for (const e of d.edges) if (e.kind === 'association') {
    if (kinds.get(e.from) === 'actor') reach(e.to);
    if (kinds.get(e.to) === 'actor') reach(e.from);
  }
  while (queue.length) {
    const u = queue.shift()!;
    for (const e of d.edges) {
      if (e.kind === 'include' && e.from === u) reach(e.to);
      if (e.kind === 'extend' && e.to === u) reach(e.from);
      if (e.kind === 'generalization' && (e.to === u || e.from === u)) reach(e.to === u ? e.from : e.to);
    }
  }
  return reached;
}

export const USE_CASE_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'uc.actor-outside': {
    label: '參與者畫在系統邊界外', scope: 'standard',
    check: d => {
      const groups = groupMap(d);
      return actors(d).filter(a => a.in && groups.has(a.in)).map(a => ({ rule: 'uc.actor-outside', elements: [a.id],
        message: `參與者${quote(a.name)}畫在系統邊界${quote(groups.get(a.in!)!.name)}裡面：參與者代表系統外部的人或其他系統，要畫在邊界外。` }));
    },
  },
  'uc.boundary': {
    label: '畫出一個系統邊界，每個使用案例都在邊界內', scope: 'lesson',
    note: 'UML 允許使用案例圖不畫系統邊界，也允許使用案例畫在邊界外；本課的使用案例圖都只描述一個系統，所以要求畫出它的邊界，並把每個使用案例放在裡面。',
    check: d => {
      const cases = caseNodes(d), boundaries = new Set((d.groups ?? []).filter(g => g.kind === 'boundary').map(g => g.id));
      if (!cases.length) return [];
      if (!boundaries.size) return [{ rule: 'uc.boundary', message: '圖裡還沒有系統邊界（本課的規則：使用案例圖畫出一個系統邊界，使用案例都放在裡面）。', elements: cases.map(c => c.id) }];
      return cases.filter(c => !c.in || !boundaries.has(c.in)).map(c => ({ rule: 'uc.boundary', elements: [c.id],
        message: `使用案例${quote(c.name)}畫在系統邊界外（本課的規則：每個使用案例都畫在系統邊界內）。` }));
    },
  },
  'uc.include-cycle': {
    label: 'include 不形成循環', scope: 'standard',
    check: d => cyclesOf(d, 'include').map(c => ({ rule: 'uc.include-cycle', elements: [...new Set(c)],
      message: `include 形成循環：${cycleText(d, c)}。一個使用案例不能直接或間接 include 自己。` })),
  },
  'uc.generalization-cycle': {
    label: '一般化不形成循環', scope: 'standard',
    check: d => cyclesOf(d, 'generalization').map(c => ({ rule: 'uc.generalization-cycle', elements: [...new Set(c)],
      message: `一般化形成循環：${cycleText(d, c)}。一個元素不能直接或間接是自己的一種。` })),
  },
  'uc.orphan': {
    label: '每個使用案例都有參與者能觸發', scope: 'lesson',
    note: 'UML 本身不要求每個使用案例都連到參與者；本課要求每個使用案例都能從某個參與者，經由關聯、include、extend 或一般化到達，才看得出是誰、在什麼情況下使用它。',
    check: d => {
      const reached = reachedUseCases(d);
      return caseNodes(d).filter(c => !reached.has(c.id)).map(c => ({ rule: 'uc.orphan', elements: [c.id],
        message: `沒有任何參與者能觸發使用案例${quote(c.name)}（本課的規則：每個使用案例都要能從某個參與者，經由關聯、include、extend 或一般化到達）。` }));
    },
  },
  'uc.idle-actor': {
    label: '每個參與者至少使用一個使用案例', scope: 'lesson',
    note: 'UML 本身不要求參與者一定要有關聯；本課要求每個畫出來的參與者都關聯至少一個使用案例（或經由一般化，與父或子參與者共用），沒有用到系統的人不畫進圖裡。',
    check: d => {
      const kinds = new Map(d.nodes.map(n => [n.id, n.kind]));
      const direct = new Set(d.edges.filter(e => e.kind === 'association').flatMap(e => [e.from, e.to]).filter(id => kinds.get(id) === 'actor'));
      // An actor shares its parents' and children's use cases (generalization between actors, both ways).
      const family = new Map<string, string[]>();
      for (const e of d.edges) if (e.kind === 'generalization' && kinds.get(e.from) === 'actor' && kinds.get(e.to) === 'actor') {
        family.set(e.from, [...family.get(e.from) ?? [], e.to]); family.set(e.to, [...family.get(e.to) ?? [], e.from]);
      }
      const uses = (id: string, seen = new Set<string>()): boolean => {
        if (direct.has(id)) return true;
        seen.add(id);
        return (family.get(id) ?? []).some(x => !seen.has(x) && uses(x, seen));
      };
      return actors(d).filter(a => !uses(a.id)).map((a): ModelFailure => ({ rule: 'uc.idle-actor', elements: [a.id],
        message: `參與者${quote(a.name)}沒有使用任何使用案例（本課的規則：每個參與者至少關聯一個使用案例）。` }));
    },
  },
  'uc.extend-condition': {
    label: '每個 extend 都寫出條件', scope: 'lesson', optional: true,
    note: 'UML 的 extend 可以不寫條件；本課在開啟這條規則的練習要求寫出條件，讓「什麼情況下才會擴充」一目了然。',
    check: d => {
      const name = nameIn(d);
      return d.edges.filter(e => e.kind === 'extend' && !e.label?.trim()).map(e => ({ rule: 'uc.extend-condition', elements: [e.id],
        message: `${name(e.from)} extend ${name(e.to)} 沒有寫出條件（本課的規則：每個 extend 都寫出在什麼條件下擴充）。` }));
    },
  },
  'uc.include-shared': {
    label: '被 include 的使用案例至少由兩個使用案例共用', scope: 'lesson', optional: true,
    note: 'UML 允許一個使用案例只被一個使用案例 include；本課在開啟這條規則的練習用 include 表示多個使用案例共用的步驟，只有一處用到的步驟直接寫在那個使用案例的流程裡。',
    check: d => {
      const name = nameIn(d), by = new Map<string, string[]>();
      for (const e of d.edges) if (e.kind === 'include' && e.from !== e.to) by.set(e.to, [...new Set([...by.get(e.to) ?? [], e.from])]);
      return [...by.entries()].filter(([, bases]) => bases.length < 2).map(([to, bases]) => ({ rule: 'uc.include-shared', elements: [to],
        message: `${name(to)}只被 ${name(bases[0])} include（本課的規則：被 include 的使用案例至少由兩個使用案例共用；只有一處用到時，寫在那個使用案例的流程裡）。` }));
    },
  },
};
