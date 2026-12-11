import { checkFinishes, checkLoops, checkPairs, checkReached, checkStartEnd, flowName, onFlow, who, type FlowWords } from './flow-rules';
import { groupMap } from './graph';
import { kindLabel, normName, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelEdge, ModelFailure } from './types';

/*
 * MD5: the rules of UML activity diagrams (§5.6.1). They share the flow core's checks with BPMN (flow-rules.ts), said
 * in this notation's words. Standard (UML's own): decisions and forks have one way in, merges and joins one way out.
 * Lesson rules, stricter than UML and said as 「本課的規則」 with what UML itself allows in the note: no two elements share
 * a name; a start and an end are drawn; every element is reached and reaches an end; actions have one way in and out (UML reads several as an
 * implicit join or fork, which is seldom what is meant); every branch of a decision has its own guard; loops and pairs
 * are block-structured; with partitions every element is in one.
 */

const WORDS: FlowWords = { start: '起始點', end: '終點', flow: '控制流', loopFrom: '決策', xorSplit: '決策', xorMerge: '合併', andMerge: '匯合', andSplit: '分叉', pairing: '決策與合併、分叉與匯合成對' };
const SPLITS = ['decision', 'fork'], GATHERS = ['merge', 'join'];

export const ACTIVITY_RULES: Readonly<Record<string, ModelRuleDef>> = {
  // The common model.duplicate, as this site's own rule here: to UML two actions of a name are two actions.
  'act.duplicate': {
    label: '每個元素的名稱都不同', scope: 'lesson',
    note: 'UML 允許同一張活動圖有兩個同名的動作，表示同一件事在兩個地方做；本課要求名稱分得出來，圖與需求才能一一對應。',
    check: d => {
      const by = new Map<string, { name: string; ids: string[] }>();
      for (const x of [...d.nodes, ...d.groups ?? []]) {
        const k = normName(x.name), entry = by.get(k) ?? { name: x.name, ids: [] };
        entry.ids.push(x.id); by.set(k, entry);
      }
      return [...by.values()].filter(x => x.ids.length > 1).map(x => ({ rule: 'act.duplicate', elements: x.ids, message: `${quote(x.name)}畫了 ${x.ids.length} 次（本課的規則：每個元素的名稱都不同）。` }));
    },
  },
  'act.start-end': {
    label: '流程至少有一個起始點與一個終點', scope: 'lesson',
    note: 'UML 允許活動圖不畫起始點（這時沒有流入的動作在活動一開始就執行）與終點；本課的活動圖都畫出來，「從哪裡開始、到哪裡結束」一目了然，也才能檢查每一步走不走得到、走不走得完。',
    check: (d, p) => checkStartEnd(d, p, 'act.start-end', WORDS),
  },
  'act.unreachable': {
    label: '每個元素都能從起始點沿控制流到達', scope: 'lesson',
    note: 'UML 本身不檢查每一步走不走得到；到不了的動作永遠不會執行，通常是少畫了一條控制流。',
    check: (d, p) => checkReached(d, p, 'act.unreachable', WORDS),
  },
  'act.dead-end': {
    label: '每個元素都走得到終點', scope: 'lesson',
    note: 'UML 本身不檢查流程走不走得完；本課要求從每個元素出發都走得到某個終點，沒有卡住或繞不出去的路徑。',
    check: (d, p) => checkFinishes(d, p, 'act.dead-end', WORDS),
  },
  'act.node-degree': {
    label: '決策與分叉只有一條流入，合併與匯合只有一條流出', scope: 'standard',
    check: (d, p) => onFlow(d, p, g => g.nodes.flatMap(n => {
      const ins = g.in(n.id).length, outs = g.out(n.id).length, name = who(d, p)(n.id);
      if (SPLITS.includes(n.kind) && ins > 1) return [{ rule: 'act.node-degree', elements: [n.id], message: `${name}有 ${ins} 條流入：${kindLabel(p, n.kind)}只有一條流入，多條路徑要先收回成一條。` }];
      if (GATHERS.includes(n.kind) && outs > 1) return [{ rule: 'act.node-degree', elements: [n.id], message: `${name}有 ${outs} 條流出：${kindLabel(p, n.kind)}只有一條流出，要分開走時另外畫${n.kind === 'merge' ? '決策' : '分叉'}。` }];
      return [];
    })),
  },
  'act.degree': {
    label: '動作、起始點與終點一進一出；決策與分叉至少分成兩條，合併與匯合至少收回兩條', scope: 'lesson',
    note: 'UML 允許動作有多條流入或流出，但意思和直覺不同：多條流入要全部到齊才開始（等於藏著一個匯合），多條流出會同時走每一條（等於藏著一個分叉）。本課要求都明白畫出來，分開與收回的地方才看得清楚。',
    check: (d, p) => onFlow(d, p, g => {
      const name = who(d, p), out: ModelFailure[] = [];
      const fail = (id: string, message: string) => out.push({ rule: 'act.degree', elements: [id], message });
      for (const n of g.nodes) {
        const ins = g.in(n.id).length, outs = g.out(n.id).length, label = kindLabel(p, n.kind);
        if (SPLITS.includes(n.kind)) { if (outs === 1) fail(n.id, `${name(n.id)}只有一條流出，沒有分開（本課的規則：決策與分叉至少分成兩條）。`); continue; }
        if (GATHERS.includes(n.kind)) { if (ins === 1) fail(n.id, `${name(n.id)}只有一條流入，沒有東西要收回（本課的規則：合併與匯合至少收回兩條）。`); continue; }
        if (ins > 1) fail(n.id, `${name(n.id)}有 ${ins} 條流入（本課的規則：${label}只有一條流入。幾條路選一條來的，先畫合併；同時進行、要等齊的，先畫匯合）。`);
        if (outs > 1) fail(n.id, `${name(n.id)}有 ${outs} 條流出（本課的規則：${label}只有一條流出。依條件選一條走，畫決策；同時進行，畫分叉）。`);
      }
      return out;
    }),
  },
  'act.guards': {
    label: '決策的每條流出都寫守衛而且互不相同，其他控制流不寫守衛', scope: 'lesson',
    note: 'UML 允許任何控制流寫守衛，沒有寫守衛視為永遠成立，只規定 else 最多一條；同時有好幾個守衛成立時，沒有規定走哪一條。本課要求判斷都畫成決策，每條流出各寫一個不同的守衛（其餘情況寫 else）。',
    check: (d, p) => onFlow(d, p, g => {
      const name = who(d, p), out: ModelFailure[] = [];
      const fail = (elements: string[], message: string) => out.push({ rule: 'act.guards', elements, message });
      for (const e of g.edges.filter(x => x.label?.trim() && d.nodes.find(n => n.id === x.from)?.kind !== 'decision'))
        fail([e.id], `${flowName(d)(e)}的控制流寫了守衛「${e.label}」（本課的規則：守衛只寫在決策的流出，要依條件走不同的路，先畫決策）。`);
      for (const n of g.nodes.filter(x => x.kind === 'decision')) {
        const outs = g.out(n.id), bare = outs.filter(e => !e.label?.trim()), by = new Map<string, ModelEdge[]>();
        if (outs.length >= 2 && bare.length) fail(bare.map(e => e.id), `${name(n.id)}有 ${bare.length} 條流出沒有寫守衛（本課的規則：決策的每條流出都寫守衛，其餘情況寫 else）。`);
        for (const e of outs) if (e.label?.trim()) by.set(normName(e.label), [...by.get(normName(e.label)) ?? [], e]);
        for (const same of by.values()) if (same.length > 1) fail(same.map(e => e.id), `${name(n.id)}有 ${same.length} 條流出的守衛都是「${same[0].label}」（本課的規則：同一個決策的守衛互不相同，否則無法決定走哪一條）。`);
      }
      return out;
    }),
  },
  'act.loop': {
    label: '迴圈只由決策回到之前的合併', scope: 'lesson',
    note: 'UML 允許控制流回到流程中任何較早的位置；本課要求迴圈畫成結構化的形式：迴圈的入口是一個合併，迴圈的最後由決策決定要回到入口還是離開，而且只有這一個入口。',
    check: (d, p) => checkLoops(d, p, 'act.loop', WORDS),
  },
  'act.pairing': {
    label: '決策與合併、分叉與匯合成對（分叉的分支全部匯合）', scope: 'lesson',
    note: 'UML 不要求成對；本課把每個決策配上收回它的合併、每個分叉配上收回它的匯合（區塊結構）：決策的分支可以各自到終點結束，分叉的分支要全部匯合才繼續。畫錯配對是活動圖最常見的錯誤：用匯合收決策會永遠等不到另一條，用合併收分叉會讓後面的動作做好幾次。',
    check: (d, p) => checkPairs(d, p, 'act.pairing', WORDS),
  },
  'act.partition': {
    label: '有泳道時，每個元素都在一條泳道裡', scope: 'lesson',
    note: 'UML 允許只有部分元素放在泳道裡；本課畫了泳道的活動圖要求每個元素都放在一條泳道裡，看得出每一步由誰負責。',
    check: (d, p) => {
      const groups = groupMap(d);
      if (!groups.size) return [];
      return d.nodes.filter(n => !n.in || !groups.has(n.in)).map(n => ({ rule: 'act.partition', elements: [n.id], message: `${kindLabel(p, n.kind)}${quote(n.name)}不在任何泳道裡（本課的規則：有泳道時，每個元素都在一條泳道裡）。` }));
    },
  },
};
