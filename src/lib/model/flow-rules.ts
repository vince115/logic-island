import { EXIT, flowOf, flowStructure, reach, type FlowGraph } from './flow';
import { groupMap, nodeMap } from './graph';
import { kindLabel, normName, quote, type NotationProfile } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelDiagram, ModelEdge, ModelFailure } from './types';

/*
 * MD2: the flow rules (§5.6.1, §5.6.4) of BPMN, and BPMN's own rules about pools and lanes. MD5: UML activity diagrams
 * (activity.ts) share the checks that read the flow graph, each said in its own notation's words (FlowWords). Standard (BPMN's own): an exclusive gateway's branches carry conditions except
 * one default flow; sequence flows stay inside a pool; message flows join two pools. Lesson rules, stricter than BPMN
 * and said as 「本課的規則」 with what BPMN itself allows in the note (§14.1a, 3): a start and an end are drawn; every
 * element is reached and reaches an end; tasks and events have one way in and out and a gateway either splits or merges;
 * conditions only on exclusive splits; loops only from an exclusive split back to an earlier exclusive merge; splits
 * and merges pair (block-structured); a diagram with lanes puts every element in one. Messages name the learner's own
 * elements, never the reference answer.
 */

export const who = (d: ModelDiagram, p: NotationProfile) => {
  const nodes = nodeMap(d);
  return (id: string) => { const n = nodes.get(id); return n ? `${kindLabel(p, n.kind)}${quote(n.name)}` : quote(id); };
};
export const flowName = (d: ModelDiagram) => { const nodes = nodeMap(d); return (e: ModelEdge) => `${quote(nodes.get(e.from)?.name ?? e.from)} → ${quote(nodes.get(e.to)?.name ?? e.to)}`; };
/**
 * A rule on the flow graph; a notation without the flow core has nothing to check. Every rule's `check` stays a plain
 * function (nothing is called while the module loads), so a bundle that only reaches this module through
 * schema.ts's validator can drop it: the client chunks of lesson pages never carry the model engine.
 */
export const onFlow = (d: ModelDiagram, p: NotationProfile, check: (g: FlowGraph) => ModelFailure[]) => { const g = flowOf(d, p); return g ? check(g) : []; };

/** MD5: what a notation calls the parts of a flow, in the messages of the checks BPMN and UML activity diagrams share. */
export interface FlowWords {
  start: string; end: string; flow: string;
  /** Where a loop must leave from; the split and merge of alternatives; the merge of parallel branches, and what it gathers. */
  loopFrom: string; xorSplit: string; xorMerge: string; andMerge: string; andSplit: string;
  /** The pairing rule, as its messages end. */
  pairing: string;
}
const BPMN_WORDS: FlowWords = { start: '開始事件', end: '結束事件', flow: '順序流', loopFrom: '互斥閘道的分歧', xorSplit: '互斥分歧', xorMerge: '互斥合併', andMerge: '平行合併', andSplit: '分歧', pairing: '分歧與合併成對' };

export const checkStartEnd = (d: ModelDiagram, p: NotationProfile, rule: string, w: FlowWords) => onFlow(d, p, g => {
  if (!g.nodes.length) return [];
  const lack = [!g.starts.length && w.start, !g.ends.length && w.end].filter(Boolean);
  return lack.length ? [{ rule, message: `流程還沒有${lack.join('與')}（本課的規則：流程至少有一個${w.start}與一個${w.end}）。`, elements: [] }] : [];
});
export const checkReached = (d: ModelDiagram, p: NotationProfile, rule: string, w: FlowWords) => onFlow(d, p, g => {
  if (!g.starts.length) return [];
  const reached = reach(g.starts, id => g.out(id).map(e => e.to)), name = who(d, p);
  return g.nodes.filter(n => !reached.has(n.id)).map(n => ({ rule, elements: [n.id],
    message: `從${w.start}走不到${name(n.id)}（本課的規則：每個元素都能從${w.start}沿${w.flow}到達）。` }));
});
export const checkFinishes = (d: ModelDiagram, p: NotationProfile, rule: string, w: FlowWords) => onFlow(d, p, g => {
  if (!g.ends.length) return [];
  const finishes = reach(g.ends, id => g.in(id).map(e => e.from)), name = who(d, p);
  return g.nodes.filter(n => !finishes.has(n.id)).map(n => ({ rule, elements: [n.id],
    message: `從${name(n.id)}走不到任何${w.end}（本課的規則：每個元素都走得到${w.end}）。` }));
});

export const checkLoops = (d: ModelDiagram, p: NotationProfile, rule: string, w: FlowWords) => onFlow(d, p, g => {
  const s = flowStructure(g), name = who(d, p), out: ModelFailure[] = [];
  for (const e of g.edges.filter(x => s.back.has(x.id))) {
    const fail = (message: string) => out.push({ rule, elements: [e.id], message: `${message}（本課的規則：迴圈只由${w.loopFrom}回到之前的${w.xorMerge}）。` });
    if (g.role(e.from) !== 'xor' || g.out(e.from).length < 2) fail(`從${name(e.from)}回到${name(e.to)}的${w.flow}形成迴圈：回頭的${w.flow}要從${w.loopFrom}出發`);
    else if (g.role(e.to) !== 'xor' || g.in(e.to).length < 2) fail(`${name(e.from)}的${w.flow}回到${name(e.to)}：迴圈要回到之前的${w.xorMerge}`);
    else if (s.dom.has(e.from) && !s.dom.get(e.from)!.has(e.to)) fail(`${name(e.from)}回到${name(e.to)}，但不經過${name(e.to)}也走得到${name(e.from)}：這個迴圈有不只一個入口`);
  }
  return out;
});
export const checkPairs = (d: ModelDiagram, p: NotationProfile, rule: string, w: FlowWords) => onFlow(d, p, g => {
  const s = flowStructure(g), name = who(d, p), out: ModelFailure[] = [];
  const fail = (ids: string[], message: string) => out.push({ rule, elements: ids, message: `${message}（本課的規則：${w.pairing}）。` });
  const isMerge = (id: string) => s.merges.includes(id), paired = new Map<string, string[]>();
  for (const split of s.splits) {
    const m = s.ipdom.get(split)!, branches = s.dagOut(split).length, kind = g.role(split);
    if (m !== EXIT && isMerge(m)) paired.set(m, [...paired.get(m) ?? [], split]);
    if (kind === 'xor') {
      if (m === EXIT || (g.role(m) === 'xor' && isMerge(m))) continue;
      fail([split, ...m === EXIT ? [] : [m]], g.role(m) === 'and' && isMerge(m)
        ? `${name(split)}的分支由${name(m)}收回：${w.xorSplit}只走其中一條分支，${w.andMerge}卻要等每一條都到，流程會卡住`
        : `${name(split)}的分支在${name(m)}會合，前面沒有${w.xorMerge}`);
    } else {
      if (m !== EXIT && g.role(m) === 'and' && isMerge(m) && s.dagIn(m).length === branches) continue;
      if (m === EXIT) fail([split], `${name(split)}的 ${branches} 條分支沒有以${w.andMerge}收回就各自結束：平行分支要全部到齊才繼續`);
      else if (g.role(m) === 'xor' && isMerge(m)) {
        const after = g.out(m)[0]?.to;
        fail([split, m], `${name(split)}的分支由${name(m)}收回：${w.xorMerge}不等待，${after ? name(after) : '之後的步驟'}會因每條分支各執行一次（缺少同步）`);
      } else if (g.role(m) === 'and' && isMerge(m)) fail([split, m], `${name(split)}有 ${branches} 條分支，${name(m)}卻收回 ${s.dagIn(m).length} 條：${w.andMerge}收回同一個${w.andSplit}的全部分支`);
      else fail([split, m], `${name(split)}的分支在${name(m)}會合，前面沒有${w.andMerge}`);
    }
  }
  for (const m of s.merges) {
    const splits = paired.get(m) ?? [];
    if (!splits.length) fail([m], `${name(m)}合併的分支不是來自同一個分歧的全部分支：有分支各自結束時，把要合併的分支放進內層的分歧`);
    else if (splits.length > 1) fail([m, ...splits], `${name(m)}同時收回${splits.map(name).join('與')}的分支：內層的分歧要先用自己的合併收回`);
  }
  return out;
});

export const FLOW_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'flow.start-end': {
    label: '流程至少有一個開始事件與一個結束事件', scope: 'lesson',
    note: 'BPMN 允許流程不畫開始與結束事件（這時沒有流入的元素在流程開始時都會執行）；本課的流程圖都畫出開始與結束，「從哪裡開始、到哪裡結束」一目了然，也才能檢查每一步走不走得到、走不走得完。',
    check: (d, p) => checkStartEnd(d, p, 'flow.start-end', BPMN_WORDS),
  },
  'flow.unreachable': {
    label: '每個元素都能從開始事件沿順序流到達', scope: 'lesson',
    note: 'BPMN 規格本身不檢查每一步走不走得到；本課要求每個元素都能從某個開始事件沿順序流到達。到不了的步驟永遠不會執行，通常是少畫了一條順序流。',
    check: (d, p) => checkReached(d, p, 'flow.unreachable', BPMN_WORDS),
  },
  'flow.dead-end': {
    label: '每個元素都走得到結束事件', scope: 'lesson',
    note: 'BPMN 規格本身不檢查流程走不走得完；本課要求從每個元素出發都走得到某個結束事件（流程分析稱為健全性的一部分），沒有卡住或繞不出去的路徑。',
    check: (d, p) => checkFinishes(d, p, 'flow.dead-end', BPMN_WORDS),
  },
  'flow.degree': {
    label: '工作與事件一進一出，閘道只做分歧或只做合併', scope: 'lesson',
    note: 'BPMN 允許一個工作有多條流入或流出（隱含的合併與分歧），也允許一個閘道同時分歧與合併；本課要求分歧與合併都畫成閘道，而且一個閘道只做其中一件事，流程的結構才看得清楚，分歧與合併也才能成對檢查。',
    check: (d, p) => onFlow(d, p, g => {
      const name = who(d, p), out: ModelFailure[] = [];
      const fail = (id: string, message: string) => out.push({ rule: 'flow.degree', elements: [id], message });
      for (const n of g.nodes) {
        const ins = g.in(n.id).length, outs = g.out(n.id).length, role = g.role(n.id);
        if (role === 'xor' || role === 'and') {
          if (ins === 1 && outs === 1) fail(n.id, `${name(n.id)}只有一條流入與一條流出，沒有分歧也沒有合併（本課的規則：閘道只用來分歧或合併）。`);
          else if (ins >= 2 && outs >= 2) fail(n.id, `${name(n.id)}有 ${ins} 條流入、${outs} 條流出，同時是合併與分歧（本課的規則：一個閘道只做分歧或只做合併，請拆成兩個閘道）。`);
          continue;
        }
        if (ins > 1) fail(n.id, `${name(n.id)}有 ${ins} 條流入（本課的規則：工作與事件只有一條流入，多條路徑要先以合併閘道收回）。`);
        if (outs > 1) fail(n.id, `${name(n.id)}有 ${outs} 條流出（本課的規則：工作與事件只有一條流出，要分岔時畫一個分歧閘道）。`);
      }
      return out;
    }),
  },
  'flow.conditions': {
    label: '互斥閘道的分歧：除了一條預設流，每條流出都寫條件', scope: 'standard',
    check: (d, p) => onFlow(d, p, g => {
      const name = who(d, p);
      return g.nodes.filter(n => g.role(n.id) === 'xor' && g.out(n.id).length >= 2).flatMap(n => {
        const bare = g.out(n.id).filter(e => !e.label?.trim());
        return bare.length > 1 ? [{ rule: 'flow.conditions', elements: bare.map(e => e.id),
          message: `${name(n.id)}有 ${bare.length} 條流出沒有寫條件：互斥分歧的每條流出都要寫條件，只有一條可以不寫（沒有寫條件的那一條是預設流）。` }] : [];
      });
    }),
  },
  'flow.condition-use': {
    label: '條件只寫在互斥閘道的分歧上，同一個分歧的條件互不相同', scope: 'lesson',
    note: 'BPMN 也允許從工作直接畫出有條件的順序流，而平行閘道的流出不評估條件；本課的子集只在互斥閘道的分歧寫條件，判斷都畫成閘道。',
    check: (d, p) => onFlow(d, p, g => {
      const name = who(d, p), out: ModelFailure[] = [];
      for (const e of g.edges.filter(x => x.label?.trim())) {
        const role = g.role(e.from), split = (role === 'xor' || role === 'and') && g.out(e.from).length >= 2;
        if (role === 'xor' && split) continue;
        out.push({ rule: 'flow.condition-use', elements: [e.id], message: role === 'and' && split
          ? `${name(e.from)}的流出寫了條件「${e.label}」：平行分歧的每條分支都會執行，不評估條件（本課的規則：條件只寫在互斥閘道的分歧上）。`
          : `${flowName(d)(e)}的順序流寫了條件「${e.label}」（本課的規則：條件只寫在互斥閘道的分歧上；要依條件走不同的路，先畫互斥閘道）。` });
      }
      for (const n of g.nodes.filter(x => g.role(x.id) === 'xor')) {
        const by = new Map<string, ModelEdge[]>();
        for (const e of g.out(n.id)) if (e.label?.trim()) by.set(normName(e.label), [...by.get(normName(e.label)) ?? [], e]);
        for (const same of by.values()) if (same.length > 1) out.push({ rule: 'flow.condition-use', elements: same.map(e => e.id),
          message: `${name(n.id)}有 ${same.length} 條流出的條件都是「${same[0].label}」（本課的規則：同一個分歧的條件互不相同，否則無法決定要走哪一條）。` });
      }
      return out;
    }),
  },
  'flow.loop': {
    label: '迴圈只由互斥閘道的分歧回到之前的互斥合併', scope: 'lesson',
    note: 'BPMN 允許順序流回到流程中任何較早的位置；本課要求迴圈畫成結構化的形式：迴圈的入口是一個互斥合併，迴圈的最後由互斥分歧決定要回到入口還是離開，而且只有這一個入口。',
    check: (d, p) => checkLoops(d, p, 'flow.loop', BPMN_WORDS),
  },
  'flow.pairing': {
    label: '分歧與合併成對（同種閘道，平行分支全部收回）', scope: 'lesson',
    note: 'BPMN 不要求閘道成對；本課把每個分歧配上收回它的同種合併（區塊結構）：互斥分歧的分支可以各自結束，平行分歧的分支要全部以平行合併收回才繼續。這是本站為了教學與檢查做的簡化，不是 BPMN 完整的語意（例如沒有包容閘道）。',
    check: (d, p) => checkPairs(d, p, 'flow.pairing', BPMN_WORDS),
  },
};

/** MD2: the pool an element or a lane belongs to ('' for the implicit pool of a diagram that draws none). */
export function poolOf(d: ModelDiagram): (id: string | undefined) => string {
  const groups = groupMap(d), nodes = nodeMap(d);
  return id => {
    let g = id ? groups.get(nodes.get(id)?.in ?? id) : undefined;
    if (g?.kind === 'lane') g = g.in ? groups.get(g.in) : undefined;
    return g?.kind === 'pool' ? g.id : '';
  };
}

export const BPMN_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'bpmn.lane': {
    label: '有泳道時，每個元素都在一條泳道裡', scope: 'lesson',
    note: 'BPMN 允許流程不畫泳道；本課畫了泳道的流程圖要求每個流程元素都放在一條泳道裡（池裡畫了泳道時，元素不直接放在池裡），每條泳道都畫在一個池裡（圖上有池時），看得出每一步由誰負責。沒有畫泳道的池（例如另一家公司）整個由一個參與者負責，裡面的元素不必在泳道裡。',
    check: (d, p) => {
      const groups = d.groups ?? [], lanes = groups.filter(g => g.kind === 'lane'), byId = groupMap(d), out: ModelFailure[] = [];
      if (!lanes.length) return [];
      const pooled = new Set(lanes.flatMap(l => l.in ? [l.in] : []));
      for (const n of d.nodes) {
        const g = n.in ? byId.get(n.in) : undefined;
        // A pool without lanes is one participant's whole process (another company, MIS04's supplier): no lane is needed.
        if (g?.kind === 'lane' || (g?.kind === 'pool' && !pooled.has(g.id))) continue;
        out.push({ rule: 'bpmn.lane', elements: [n.id], message: g && pooled.has(g.id)
          ? `${kindLabel(p, n.kind)}${quote(n.name)}直接放在池${quote(g.name)}裡，但這個池畫了泳道（本課的規則：有泳道時，每個元素都在一條泳道裡）。`
          : `${kindLabel(p, n.kind)}${quote(n.name)}不在任何泳道裡（本課的規則：有泳道時，每個元素都在一條泳道裡）。` });
      }
      if (groups.some(g => g.kind === 'pool')) for (const l of lanes.filter(x => !x.in || byId.get(x.in)?.kind !== 'pool'))
        out.push({ rule: 'bpmn.lane', elements: [l.id], message: `泳道${quote(l.name)}不在任何池裡（本課的規則：圖上有池時，每條泳道都畫在一個池裡）。` });
      return out;
    },
  },
  'bpmn.sequence-pool': {
    label: '順序流不跨池', scope: 'standard',
    check: d => {
      const pool = poolOf(d), groups = groupMap(d), nodes = nodeMap(d);
      const where = (id: string) => { const g = groups.get(pool(id)); return g ? `在池${quote(g.name)}` : '不在任何池裡'; };
      return d.edges.filter(e => e.kind === 'sequence' && nodes.has(e.from) && nodes.has(e.to) && pool(e.from) !== pool(e.to)).map(e => ({ rule: 'bpmn.sequence-pool', elements: [e.id],
        message: `順序流${flowName(d)(e)}跨了池：${quote(nodes.get(e.from)!.name)}${where(e.from)}、${quote(nodes.get(e.to)!.name)}${where(e.to)}。順序流只在一個池（參與者）裡，不同參與者之間用訊息流。` }));
    },
  },
  'bpmn.message-flow': {
    label: '訊息流連接不同池的元素', scope: 'standard',
    check: d => {
      const pool = poolOf(d), groups = groupMap(d), nodes = nodeMap(d);
      return d.edges.filter(e => e.kind === 'message' && nodes.has(e.from) && nodes.has(e.to) && pool(e.from) === pool(e.to)).map(e => {
        const g = groups.get(pool(e.from));
        return { rule: 'bpmn.message-flow', elements: [e.id], message: g
          ? `訊息流${flowName(d)(e)}在同一個池${quote(g.name)}裡：同一個參與者內部用順序流，訊息流只畫在不同的池之間。`
          : `訊息流${flowName(d)(e)}的兩端都不在池裡：訊息流只畫在兩個池（參與者）之間。` };
      });
    },
  },
};
