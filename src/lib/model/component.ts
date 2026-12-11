import { cyclesOf, groupMap, nameIn, nodeMap } from './graph';
import { kindLabel, mayJoin, normName, quote, type NotationProfile } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelDiagram, ModelEdge, ModelFailure, ModelGroup, ModelNode } from './types';

/*
 * MD6: the rules of architecture diagrams (§5.6.1). All of them are this site's own (「本課的規則」): UML's component
 * diagram only knows dependencies (and interfaces), C4 only asks every relationship for a description, and no standard
 * says what an architecture style allows. Always checked: what each relationship may join (data stores and queues never
 * start one), and distinct names. Optional, one per style an exercise asks for: layers (strict ones too), MVC, pipes and
 * filters, events through a queue, a database of one's own. Messages name the learner's own elements. C4's two views
 * are c4.ts; what a change affects is impact.ts.
 */

const PASSIVE = ['database', 'queue'];
/** The elements a layer holds (a database, a queue, a person or an external system may stand outside every layer). */
const LAYERED = ['component', 'service', 'model', 'view', 'controller', 'container'];

/** 服務「借閱」: an element with its kind. */
export const whoIs = (p: NotationProfile) => (n: ModelNode) => `${kindLabel(p, n.kind)}${quote(n.name)}`;
/** 「呼叫了」, 「以管線連到」: what a relationship does, between its two ends. */
const does = (p: NotationProfile, e: ModelEdge) => e.kind === 'pipe' ? '以管線連到' : `${kindLabel(p, e.kind)}了`;
/** The relationships whose ends are two different elements of the diagram, with the elements. */
export function joined(d: ModelDiagram): { e: ModelEdge; a: ModelNode; b: ModelNode }[] {
  const nodes = nodeMap(d);
  return d.edges.flatMap(e => { const a = nodes.get(e.from), b = nodes.get(e.to); return a && b && a !== b ? [{ e, a, b }] : []; });
}

/** The layers, from top to bottom, and the relationships between elements that are in one (levels from 0). */
function layering(d: ModelDiagram) {
  const layers = (d.groups ?? []).filter(g => g.kind === 'layer'), groups = groupMap(d);
  const at = (n: ModelNode): ModelGroup | undefined => { const g = n.in ? groups.get(n.in) : undefined; return g?.kind === 'layer' ? g : undefined; };
  const calls = joined(d).flatMap(x => { const from = at(x.a), to = at(x.b); return from && to ? [{ ...x, from, to, down: layers.indexOf(to) - layers.indexOf(from) }] : []; });
  return { layers, at, calls };
}

export const COMPONENT_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'comp.ends': {
    label: '關係從主動的一方指向對方；資料庫與佇列只被讀寫、發布與訂閱', scope: 'lesson',
    note: 'UML 的元件圖只有相依與介面，C4 只要求每條關係寫出說明，都沒有規定關係有哪幾種；真實的資料庫可以用觸發程序主動做事，有些佇列也會主動把訊息推給訂閱者。本課把關係分成使用、呼叫、讀取、寫入、發布、訂閱與管線，一律從主動的一方指出去，圖上的方向才有一致的意思。',
    check: (d, p) => {
      const nodes = nodeMap(d), who = whoIs(p), out: ModelFailure[] = [], tail = '（本課的規則：資料庫與佇列只被讀寫、發布與訂閱）';
      for (const e of d.edges) {
        const info = p.edges[e.kind], a = nodes.get(e.from), b = nodes.get(e.to);
        const fail = (message: string) => out.push({ rule: 'comp.ends', message, elements: [e.id] });
        if (!info) fail(`${kindLabel(p, e.kind)}不是${p.name}的關係。`);
        else if (!a || !b) fail(`有一條${info.label}的一端不在圖上。`);
        else if (a === b) fail(`${who(a)}不能和自己有${info.label}（本課的規則：關係連接兩個不同的元素）。`);
        else if (PASSIVE.includes(a.kind)) fail(`${who(a)}連到${who(b)}：${kindLabel(p, a.kind)}不會主動連出去，要由使用它的一方連向它${tail}。`);
        else if (e.kind === 'call' && PASSIVE.includes(b.kind)) fail(`${who(a)}呼叫${who(b)}：對${b.kind === 'queue' ? '佇列用「發布」或「訂閱」' : '資料庫用「讀取」或「寫入」'}${tail}。`);
        else if (!mayJoin(info, a.kind, b.kind)) fail(`「${info.label}」${info.endsText}：${quote(a.name)}是${kindLabel(p, a.kind)}、${quote(b.name)}是${kindLabel(p, b.kind)}（本課的規則：每種關係連接固定的種類）。`);
      }
      return out;
    },
  },
  // The common model.duplicate, as this site's own rule here: neither UML nor C4 asks for distinct names.
  'comp.duplicate': {
    label: '每個元素的名稱都不同', scope: 'lesson',
    note: 'UML 與 C4 都允許同名的元素（例如兩個系統各有一個叫「API」的容器）；本課要求名稱分得出來，圖與需求才能一一對應。',
    check: d => {
      const by = new Map<string, { name: string; ids: string[] }>();
      for (const x of [...d.nodes, ...d.groups ?? []]) {
        const k = normName(x.name), entry = by.get(k) ?? { name: x.name, ids: [] };
        entry.ids.push(x.id); by.set(k, entry);
      }
      return [...by.values()].filter(x => x.ids.length > 1).map(x => ({ rule: 'comp.duplicate', elements: x.ids, message: `${quote(x.name)}畫了 ${x.ids.length} 次（本課的規則：每個元素的名稱都不同）。` }));
    },
  },
  'style.layered': {
    label: '分層：只連到同一層或更下面的層', scope: 'lesson', optional: true,
    note: '分層是一種約定，不是標準：有些團隊允許下層用事件或回呼通知上層，也有人把層畫成同心圓。本課把分層定義成「每個元件都在一層裡，只連到同一層或更下面的層」；資料庫、佇列、人物與外部系統可以畫在所有的層外面。',
    check: (d, p) => {
      const { layers, at, calls } = layering(d), who = whoIs(p), tail = '（本課的規則：分層只連到同一層或更下面的層）';
      if (!layers.length) return [{ rule: 'style.layered', message: `圖上還沒有畫出任何一層${tail}。`, elements: [] }];
      return [
        ...d.nodes.filter(n => LAYERED.includes(n.kind) && !at(n)).map(n => ({ rule: 'style.layered', elements: [n.id], message: `${who(n)}不在任何一層裡（本課的規則：分層的圖裡，每個元件都在一層裡）。` })),
        ...calls.filter(x => x.down < 0).map(x => ({ rule: 'style.layered', elements: [x.e.id], message: `下層${quote(x.from.name)}的${who(x.a)}${does(p, x.e)}上層${quote(x.to.name)}的${who(x.b)}${tail}。` })),
      ];
    },
  },
  'style.layered-strict': {
    label: '嚴格分層：只連到同一層或緊鄰的下一層', scope: 'lesson', optional: true,
    note: '很多分層的系統允許跳過中間的層（例如畫面直接讀取簡單的設定），少寫一些只是轉手的程式；本課在開啟這條規則的練習採用嚴格的版本，換掉一層時只影響緊鄰的上一層。',
    check: (d, p) => {
      const { layers, calls } = layering(d), who = whoIs(p);
      return calls.filter(x => x.down > 1).map(x => {
        const skipped = layers.slice(layers.indexOf(x.from) + 1, layers.indexOf(x.to)).map(g => quote(g.name)).join('、');
        return { rule: 'style.layered-strict', elements: [x.e.id], message: `${quote(x.from.name)}的${who(x.a)}${does(p, x.e)}${quote(x.to.name)}的${who(x.b)}，跳過了${skipped}（本課的規則：嚴格分層只連到同一層或緊鄰的下一層）。` };
      });
    },
  },
  'style.mvc': {
    label: 'MVC：模型不依賴畫面與控制器', scope: 'lesson', optional: true,
    note: 'MVC 有很多變化（網頁框架的 MVC、MVP、MVVM），誰可以認識誰，各家規定不同。本課取它們共同的核心：模型只管資料與規則，不連到畫面也不連到控制器，換一個畫面時模型不用改。',
    check: (d, p) => {
      const who = whoIs(p);
      return joined(d).filter(x => x.a.kind === 'model' && (x.b.kind === 'view' || x.b.kind === 'controller')).map(x => ({ rule: 'style.mvc', elements: [x.e.id],
        message: `${who(x.a)}${does(p, x.e)}${who(x.b)}（本課的規則：MVC 的模型不依賴畫面與控制器）。` }));
    },
  },
  'style.pipeline': {
    label: '管線與過濾器：過濾器用管線接成一條，不分岔也不成環', scope: 'lesson', optional: true,
    note: '管線與過濾器的系統可以分岔、匯合（例如把資料同時送給兩個過濾器）；本課只練習最基本的一條線：每個過濾器只有一條管線進、一條管線出，頭尾各一個，中間沒有繞回去。',
    check: (d, p) => {
      const pipes = joined(d).filter(x => x.e.kind === 'pipe'), who = whoIs(p), name = nameIn(d), out: ModelFailure[] = [];
      const fail = (message: string, elements: string[]) => out.push({ rule: 'style.pipeline', elements, message: `${message}（本課的規則：過濾器用管線接成一條，不分岔也不成環）。` });
      if (!pipes.length) { fail('圖上還沒有任何管線', []); return out; }
      for (const c of cyclesOf(d, 'pipe')) fail(`管線繞成了一圈：${c.map(name).join(' → ')}`, [...new Set(c)]);
      for (const n of d.nodes) {
        const o = pipes.filter(x => x.a === n), i = pipes.filter(x => x.b === n);
        if (o.length > 1) fail(`${who(n)}的輸出分給了${o.map(x => quote(x.b.name)).join('、')}`, [n.id]);
        if (i.length > 1) fail(`${who(n)}同時接了${i.map(x => quote(x.a.name)).join('、')}的輸出`, [n.id]);
      }
      const heads = [...new Set(pipes.map(x => x.a))].filter(n => !pipes.some(x => x.b === n));
      if (!out.length && heads.length > 1) fail(`管線斷成了 ${heads.length} 段，起點分別是${heads.map(n => quote(n.name)).join('、')}`, heads.map(n => n.id));
      const loose = d.nodes.filter(n => n.kind === 'component' && !pipes.some(x => x.a === n || x.b === n));
      for (const n of loose) fail(`${who(n)}沒有接在管線上`, [n.id]);
      return out;
    },
  },
  'style.events-via-queue': {
    label: '事件驅動：服務之間只經由佇列傳事件', scope: 'lesson', optional: true,
    note: '真實的系統常常混用：需要立刻知道結果的地方（例如查庫存）仍然直接呼叫，其他的才用事件。本課在開啟這條規則的練習要求服務之間一律經由佇列，看清楚兩種做法對彼此的影響有什麼不同。',
    check: (d, p) => {
      const who = whoIs(p);
      return joined(d).filter(x => x.a.kind === 'service' && x.b.kind === 'service').map(x => ({ rule: 'style.events-via-queue', elements: [x.e.id],
        message: `${who(x.a)}直接${x.e.kind === 'pipe' ? '以管線連到' : kindLabel(p, x.e.kind)}${who(x.b)}（本課的規則：服務之間只經由佇列傳事件）。` }));
    },
  },
  'style.own-database': {
    label: '微服務：每個資料庫只屬於一個服務', scope: 'lesson', optional: true,
    note: '「每個服務有自己的資料庫」是微服務常見的建議，不是定義；有些系統在拆分的過程中會先共用一個資料庫。本課在開啟這條規則的練習要求一個資料庫只由一個服務讀寫，其他服務要資料就問那個服務，或訂閱它的事件。',
    check: (d, p) => {
      const who = whoIs(p), links = joined(d);
      return d.nodes.filter(n => n.kind === 'database').flatMap(n => {
        const users = [...new Set(links.filter(x => x.b === n).map(x => x.a))];
        return users.length > 1 ? [{ rule: 'style.own-database', elements: [n.id], message: `${who(n)}被 ${users.length} 個對象讀寫：${users.map(u => quote(u.name)).join('、')}（本課的規則：每個資料庫只屬於一個服務）。` }] : [];
      });
    },
  },
};
