import { nodeMap } from './graph';
import { kindLabel, normName, quote, type NotationProfile } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelContext, ModelDiagram, ModelEdge, ModelFailure, ModelNode } from './types';

/*
 * MD2: DFD levels, numbering and balancing (§5.2, §5.6.4). A context diagram (`view: 'context'`) is level 0: the whole
 * system as one process, numbered 0, with no data stores. A diagram that `refines` a process of another diagram is its
 * decomposition: refining the context diagram's process gives level 1 (processes 1, 2, 3), refining process 2 gives
 * 2.1, 2.2. Data stores are D1, D2, … in model order, and a store keeps the number it has in the level above. Balance
 * compares the data flows on the refined process's boundary, as (data, direction, the element on the other end), with
 * the decomposition's flows between its processes and the elements it shares with the level above; stores only the
 * decomposition draws are inside the process and do not count. Names are compared as the learner reads them.
 */

/** The diagrams above `d`, nearest first (at most two levels, never a loop). */
function parents(d: ModelDiagram, ctx: ModelContext): { diagram: ModelDiagram; node: string }[] {
  const out: { diagram: ModelDiagram; node: string }[] = [];
  for (let at = d; at.refines && out.length < 3;) {
    const up = ctx[at.refines.diagram];
    if (!up || up === d || out.some(x => x.diagram === up)) break;
    out.push({ diagram: up, node: at.refines.node });
    at = up;
  }
  return out;
}

/** Each process's and data store's number: 0 or 1, 2, … or 2.1, 2.2, … for processes, D1, D2, … for stores. */
export function dfdNumbers(d: ModelDiagram, ctx: ModelContext = {}, depth = 0): Map<string, string> {
  const out = new Map<string, string>();
  if (d.notation !== 'dfd') return out;
  const up = depth < 3 ? parents(d, ctx)[0] : undefined;
  const above = up ? dfdNumbers(up.diagram, ctx, depth + 1) : new Map<string, string>();
  const prefix = !up || up.diagram.view === 'context' ? '' : `${above.get(up.node) ?? '?'}.`;
  const processes = d.nodes.filter(n => n.kind === 'process');
  processes.forEach((n, i) => out.set(n.id, d.view === 'context' && !up ? '0' : `${prefix}${i + 1}`));
  // A store keeps its number from the level above (by name); a new one takes the next number.
  const inherited = new Map((up?.diagram.nodes ?? []).filter(n => n.kind === 'store' && above.has(n.id)).map(n => [normName(n.name), above.get(n.id)!]));
  let next = Math.max(0, ...[...inherited.values()].map(v => Number(v.slice(1)))) + 1;
  for (const n of d.nodes.filter(x => x.kind === 'store')) out.set(n.id, inherited.get(normName(n.name)) ?? `D${next++}`);
  return out;
}

/** The level of a DFD: 0 for a context diagram, 1 for its decomposition or a top diagram, one more per decomposition. */
export function dfdLevel(d: ModelDiagram, ctx: ModelContext = {}): number {
  const chain = parents(d, ctx), top = chain.at(-1)?.diagram ?? d;
  return chain.length + (top.view === 'context' ? 0 : 1);
}

/** An element as messages and the text version name it: 處理 1「接收訂單」, 資料儲存 D1「訂單檔」, 外部實體「顧客」. */
export function dfdWho(d: ModelDiagram, p: NotationProfile, ctx: ModelContext = {}) {
  const nodes = nodeMap(d), numbers = dfdNumbers(d, ctx);
  return (id: string) => { const n = nodes.get(id); return n ? `${kindLabel(p, n.kind)}${numbers.has(id) ? ` ${numbers.get(id)}` : ''}${quote(n.name)}` : quote(id); };
}

/** A flow on a process's boundary: its data, whether it goes into the process, and the element on the other end (by name). */
interface Crossing { data: string; into: boolean; other: string; edge?: string; otherId?: string }
const crossingText = (c: Crossing, inner: string) => c.into ? `${quote(c.other)} → ${inner}的「${c.data}」` : `${inner} → ${quote(c.other)}的「${c.data}」`;

/** The balance of a decomposition with the level above: what the level above has that this one lacks, and what is extra. */
export function dfdBalance(d: ModelDiagram, ctx: ModelContext): { parent: ModelDiagram; process: ModelNode; missing: Crossing[]; extra: Crossing[] } | undefined {
  const up = d.refines && ctx[d.refines.diagram], p = up && up.nodes.find(n => n.id === d.refines!.node);
  if (!up || !p || up === d) return undefined;
  const upNodes = nodeMap(up), nodes = nodeMap(d), label = (e: ModelEdge) => e.label?.trim() ?? '';
  const parentSide: Crossing[] = up.edges.filter(e => e.kind === 'flow' && (e.from === p.id) !== (e.to === p.id)).map(e => {
    const other = upNodes.get(e.from === p.id ? e.to : e.from);
    return { data: label(e), into: e.to === p.id, other: other?.name ?? '' };
  });
  const shared = new Set(up.nodes.filter(n => n.id !== p.id).map(n => normName(n.name)));
  const isChild = (n?: ModelNode) => n?.kind === 'process', outer = (n?: ModelNode) => !!n && !isChild(n) && shared.has(normName(n.name));
  const childSide: Crossing[] = d.edges.filter(e => e.kind === 'flow').flatMap((e): Crossing[] => {
    const a = nodes.get(e.from), b = nodes.get(e.to);
    if (isChild(a) && outer(b)) return [{ data: label(e), into: false, other: b!.name, edge: e.id, otherId: b!.id }];
    if (outer(a) && isChild(b)) return [{ data: label(e), into: true, other: a!.name, edge: e.id, otherId: a!.id }];
    return [];
  });
  const key = (c: Crossing) => `${normName(c.data)}|${c.into}|${normName(c.other)}`;
  const extra = [...childSide];
  const missing = parentSide.filter(c => { const i = extra.findIndex(x => key(x) === key(c)); if (i < 0) return true; extra.splice(i, 1); return false; });
  return { parent: up, process: p, missing, extra };
}

const stores = (d: ModelDiagram) => d.nodes.filter(n => n.kind === 'store');

export const DFD_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'dfd.process-end': {
    label: '資料流至少有一端是處理', scope: 'standard',
    check: (d, p, ctx) => {
      const nodes = nodeMap(d), name = dfdWho(d, p, ctx);
      return d.edges.filter(e => e.kind === 'flow' && nodes.has(e.from) && nodes.has(e.to) && nodes.get(e.from)!.kind !== 'process' && nodes.get(e.to)!.kind !== 'process')
        .map(e => ({ rule: 'dfd.process-end', elements: [e.id],
          message: `資料流${e.label?.trim() ? `「${e.label}」` : ''}從${name(e.from)}直接到${name(e.to)}：資料流至少有一端是處理（資料要經過處理才能進出資料儲存；外部實體之間的往來不在系統裡，不畫）。` }));
    },
  },
  'dfd.flow-name': {
    label: '每條資料流都寫出資料名稱', scope: 'lesson',
    note: 'DFD 的方法允許進出資料儲存的資料流不寫名稱（代表整筆紀錄）；本課要求每條資料流都寫出資料名稱，上下層的平衡與需求的檢查才能逐條比對。',
    check: (d, p, ctx) => {
      const name = dfdWho(d, p, ctx);
      return d.edges.filter(e => e.kind === 'flow' && !e.label?.trim()).map(e => ({ rule: 'dfd.flow-name', elements: [e.id],
        message: `${name(e.from)} → ${name(e.to)}的資料流沒有寫出資料名稱（本課的規則：每條資料流都寫出資料名稱）。` }));
    },
  },
  'dfd.black-hole': {
    label: '每個處理都有流出（沒有黑洞）', scope: 'standard',
    check: (d, p, ctx) => {
      const name = dfdWho(d, p, ctx), flows = d.edges.filter(e => e.kind === 'flow' && e.from !== e.to);
      return d.nodes.filter(n => n.kind === 'process' && !flows.some(e => e.from === n.id)).map(n => ({ rule: 'dfd.black-hole', elements: [n.id],
        message: flows.some(e => e.to === n.id) ? `${name(n.id)}只有流入、沒有流出（黑洞）：處理一定會產生輸出。` : `${name(n.id)}沒有任何資料流：處理要有輸入也有輸出。` }));
    },
  },
  'dfd.miracle': {
    label: '每個處理都有流入（沒有奇蹟）', scope: 'standard',
    check: (d, p, ctx) => {
      const name = dfdWho(d, p, ctx), flows = d.edges.filter(e => e.kind === 'flow' && e.from !== e.to);
      return d.nodes.filter(n => n.kind === 'process' && flows.some(e => e.from === n.id) && !flows.some(e => e.to === n.id)).map(n => ({ rule: 'dfd.miracle', elements: [n.id],
        message: `${name(n.id)}只有流出、沒有流入（奇蹟）：處理的輸出要由輸入算出來。` }));
    },
  },
  'dfd.context': {
    label: '環境圖只有一個處理、沒有資料儲存', scope: 'standard',
    check: (d, p, ctx) => {
      if (d.view !== 'context') return [];
      const name = dfdWho(d, p, ctx), processes = d.nodes.filter(n => n.kind === 'process'), out: ModelFailure[] = [];
      if (processes.length !== 1) out.push({ rule: 'dfd.context', elements: processes.map(n => n.id),
        message: `環境圖（第 0 層）把整個系統畫成一個處理，這張圖有 ${processes.length} 個處理。` });
      for (const s of stores(d)) out.push({ rule: 'dfd.context', elements: [s.id], message: `環境圖（第 0 層）不畫資料儲存：${name(s.id)}屬於系統內部，在第 1 層才畫。` });
      return out;
    },
  },
  'dfd.new-external': {
    label: '分解圖不新增外部實體', scope: 'standard',
    check: (d, p, ctx) => {
      const up = d.refines && ctx[d.refines.diagram];
      if (!up) return [];
      const known = new Set(up.nodes.filter(n => n.kind === 'external').map(n => normName(n.name)));
      return d.nodes.filter(n => n.kind === 'external' && !known.has(normName(n.name))).map(n => ({ rule: 'dfd.new-external', elements: [n.id],
        message: `外部實體${quote(n.name)}沒有出現在上一層的圖：分解圖只是把一個處理拆開，系統外部的對象不會因此變多。` }));
    },
  },
  'dfd.balance': {
    label: '與上一層平衡：邊界上的資料流（資料名稱、方向與對象）逐條相同', scope: 'lesson',
    note: 'DFD 的方法要求上下層平衡，但允許上一層的一條資料流在資料字典裡拆成下一層的幾條（例如「訂單」拆成「訂單明細」與「付款資料」），很多教材也不在分解圖重畫外部實體。本課不做資料字典的拆分：分解圖重畫與上一層相連的外部實體與資料儲存，邊界上的資料流以資料名稱、方向與對象逐條比對；只出現在分解圖的資料儲存屬於處理內部，不算在邊界上。',
    check: (d, p, ctx) => {
      const b = dfdBalance(d, ctx);
      if (!b) return [];
      const inner = dfdWho(b.parent, p, ctx)(b.process.id), mine = dfdWho(d, p, ctx), out: ModelFailure[] = [];
      const extra = [...b.extra], tail = '（本課的規則：分解圖邊界上的資料流與上一層逐條相同）';
      const pull = (match: (x: Crossing) => boolean) => { const i = extra.findIndex(match); return i < 0 ? undefined : extra.splice(i, 1)[0]; };
      for (const m of b.missing) {
        const same = (x: Crossing) => normName(x.other) === normName(m.other);
        const reversed = pull(x => same(x) && x.into !== m.into && normName(x.data) === normName(m.data));
        if (reversed) { out.push({ rule: 'dfd.balance', elements: [reversed.edge!], message: `資料流「${m.data}」的方向與上一層相反：上一層是${crossingText(m, inner)}，這一層是${mine(reversed.otherId!)}${reversed.into ? '送進子處理' : '收到子處理送出'}的「${m.data}」${tail}。` }); continue; }
        const renamed = pull(x => same(x) && x.into === m.into);
        if (renamed) { out.push({ rule: 'dfd.balance', elements: [renamed.edge!], message: `${quote(m.other)}與${inner}之間的資料名稱和上一層不同：上一層是「${m.data}」，這一層是「${renamed.data}」${tail}。` }); continue; }
        out.push({ rule: 'dfd.balance', elements: d.nodes.filter(n => normName(n.name) === normName(m.other)).map(n => n.id), message: `上一層有${crossingText(m, inner)}，這一層沒有${tail}。` });
      }
      for (const x of extra) out.push({ rule: 'dfd.balance', elements: [x.edge!], message: `這一層多出${x.into ? `${mine(x.otherId!)}送進子處理` : `子處理送給${mine(x.otherId!)}`}的「${x.data}」，上一層的${inner}沒有這條資料流${tail}。` });
      return out;
    },
  },
  'dfd.store-use': {
    label: '每個資料儲存都有處理寫入、也有處理讀取', scope: 'lesson', optional: true,
    note: '有些 DFD 教材允許只讀或只寫的資料儲存（資料由別的系統維護或取用）；本課在開啟這條規則的練習要求每個資料儲存都有處理寫入、也有處理讀取，沒有人讀的資料不必存。',
    check: (d, p, ctx) => {
      const nodes = nodeMap(d), name = dfdWho(d, p, ctx), flows = d.edges.filter(e => e.kind === 'flow');
      const processEnd = (id: string) => nodes.get(id)?.kind === 'process';
      return stores(d).flatMap(s => {
        const written = flows.some(e => e.to === s.id && processEnd(e.from)), read = flows.some(e => e.from === s.id && processEnd(e.to));
        if (written && read) return [];
        const what = !written && !read ? '沒有處理寫入也沒有處理讀取' : written ? '有寫入、沒有被讀取' : '被讀取、但沒有處理寫入';
        return [{ rule: 'dfd.store-use', elements: [s.id], message: `${name(s.id)}${what}（本課的規則：每個資料儲存都有處理寫入、也有處理讀取）。` }];
      });
    },
  },
};
