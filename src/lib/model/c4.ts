import { joined, whoIs } from './component';
import { nodeMap } from './graph';
import { kindLabel, normName, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelContext, ModelDiagram, ModelFailure } from './types';

/*
 * MD6: C4's two views (§5.6.4). A context diagram (`view: 'context'`) is one system with the people and external
 * systems around it. A container diagram (`view: 'container'`) opens that system (`refines`): its containers stand
 * inside the boundary. The two agree when every party that deals with the system in one deals with it in the other, in
 * the same direction. Unlike a DFD's balance (dfd.ts) the words on the lines are not compared, and one relationship of
 * the context diagram may become several, because C4 asks for neither.
 */

const OUTSIDE = ['person', 'external-system'], INSIDE = ['container', 'service', 'database', 'queue'];

/** A C4 diagram's first line in the text version: which view it is, and (container view) which system it opens. */
export function c4Heading(d: ModelDiagram, ctx: ModelContext = {}): string[] {
  if (d.notation !== 'component' || !d.view) return [];
  if (d.view === 'context') return ['這張是 C4 的脈絡圖：整個系統畫成一個方塊，只畫它與人物、外部系統的關係。'];
  const system = d.refines && ctx[d.refines.diagram]?.nodes.find(n => n.id === d.refines!.node);
  return [`這張是 C4 的容器圖：把系統${system ? quote(system.name) : ''}打開來，畫出裡面的容器。`];
}

/** A party (a person or an external system) dealing with the system: whether it starts, and the relationships that show it. */
interface Dealing { party: string; into: boolean; edges: string[]; inner: string }
/** Who deals with the inside of a diagram, each party and direction once. */
function dealings(d: ModelDiagram, inside: (id: string) => boolean): Dealing[] {
  const out: Dealing[] = [];
  for (const { e, a, b } of joined(d)) {
    const into = OUTSIDE.includes(a.kind) && inside(b.id);
    if (!into && !(inside(a.id) && OUTSIDE.includes(b.kind))) continue;
    const [party, inner] = into ? [a.name, b.name] : [b.name, a.name];
    const known = out.find(x => normName(x.party) === normName(party) && x.into === into);
    if (known) known.edges.push(e.id); else out.push({ party, into, edges: [e.id], inner });
  }
  return out;
}

/** How a container diagram differs from the context diagram it refines (undefined when it refines none). */
export function c4Difference(d: ModelDiagram, ctx: ModelContext): { system: string; missing: Dealing[]; extra: Dealing[]; strangers: string[] } | undefined {
  const up = d.refines && ctx[d.refines.diagram], system = up?.nodes.find(n => n.id === d.refines!.node);
  if (!up || !system || up === d) return undefined;
  const nodes = nodeMap(d), above = dealings(up, id => id === system.id), here = dealings(d, id => !OUTSIDE.includes(nodes.get(id)!.kind));
  const same = (x: Dealing) => (y: Dealing) => x.into === y.into && normName(x.party) === normName(y.party);
  const known = new Set(up.nodes.filter(n => OUTSIDE.includes(n.kind)).map(n => normName(n.name)));
  return { system: system.name, missing: above.filter(x => !here.some(same(x))), extra: here.filter(x => !above.some(same(x))),
    strangers: d.nodes.filter(n => OUTSIDE.includes(n.kind) && !known.has(normName(n.name))).map(n => n.id) };
}

export const C4_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'c4.context': {
    label: '脈絡圖只有一個系統，周圍是人物與外部系統', scope: 'standard', standard: 'C4', view: 'context',
    check: (d, p) => {
      if (d.view !== 'context') return [];
      const who = whoIs(p), systems = d.nodes.filter(n => n.kind === 'system'), out: ModelFailure[] = [];
      const fail = (message: string, elements: string[]) => out.push({ rule: 'c4.context', message, elements });
      if (systems.length !== 1) fail(`脈絡圖要有恰好一個系統，這張圖有 ${systems.length} 個。`, systems.map(n => n.id));
      for (const n of d.nodes) if (n.kind !== 'system' && !OUTSIDE.includes(n.kind)) fail(`${who(n)}在系統的裡面：脈絡圖把整個系統畫成一個方塊，裡面的東西到容器圖才畫。`, [n.id]);
      for (const g of d.groups ?? []) fail(`脈絡圖不畫${kindLabel(p, g.kind)}${quote(g.name)}：系統只是一個方塊。`, [g.id]);
      return out;
    },
  },
  'c4.container': {
    label: '容器圖打開一個系統：容器在系統邊界裡，人物與外部系統在外面', scope: 'lesson', view: 'container',
    note: 'C4 的容器圖以一個系統為範圍，畫出裡面的容器與直接往來的人物、外部系統，沒有規定一定要畫出邊界的框；本課要求畫出系統邊界，並把每個容器都放進去，才看得出哪些在系統裡面。',
    check: (d, p) => {
      if (d.view !== 'container') return [];
      const who = whoIs(p), out: ModelFailure[] = [], boundary = (d.groups ?? []).find(g => g.kind === 'boundary');
      const fail = (message: string, elements: string[]) => out.push({ rule: 'c4.container', elements, message: `${message}（本課的規則：容器都畫在系統邊界裡，人物與外部系統在外面）。` });
      if (!boundary) fail('圖上還沒有系統邊界', []);
      for (const n of d.nodes) {
        const inside = !!boundary && n.in === boundary.id;
        if (n.kind === 'system') fail(`${who(n)}在容器圖裡要打開，畫成系統邊界`, [n.id]);
        else if (OUTSIDE.includes(n.kind)) { if (inside) fail(`${who(n)}畫在系統邊界裡`, [n.id]); }
        else if (!INSIDE.includes(n.kind)) fail(`${who(n)}是容器裡面的東西，容器圖還不畫它`, [n.id]);
        else if (boundary && !inside) fail(`${who(n)}畫在系統邊界外`, [n.id]);
      }
      return out;
    },
  },
  'c4.refine': {
    label: '容器圖與脈絡圖一致：與系統往來的對象與方向都相同', scope: 'lesson', view: 'container',
    note: 'C4 只說容器圖是把脈絡圖裡的系統放大來看，沒有規定兩張圖要逐條對應。本課要求脈絡圖上每一個與系統往來的對象，在容器圖裡都以相同的方向連到某個容器，容器圖也不多出別的對象或方向；一條關係可以拆成幾條，線上的說明也可以不同。',
    check: (d, _p, ctx) => {
      const x = c4Difference(d, ctx);
      if (!x) return [];
      const tail = '（本課的規則：容器圖與脈絡圖往來的對象與方向都相同）', out: ModelFailure[] = [], extra = [...x.extra];
      const ids = (name: string) => d.nodes.filter(n => normName(n.name) === normName(name)).map(n => n.id);
      const text = (party: string, into: boolean, inner: string) => into ? `${quote(party)}連到${quote(inner)}` : `${quote(inner)}連到${quote(party)}`;
      for (const m of x.missing) {
        const at = extra.findIndex(y => normName(y.party) === normName(m.party)), turned = at < 0 ? undefined : extra.splice(at, 1)[0];
        out.push(turned ? { rule: 'c4.refine', elements: turned.edges, message: `方向與脈絡圖相反：脈絡圖是${text(m.party, m.into, x.system)}，這張圖是${text(turned.party, turned.into, turned.inner)}${tail}。` }
          : { rule: 'c4.refine', elements: ids(m.party), message: `脈絡圖有${text(m.party, m.into, x.system)}，這張圖裡沒有任何容器${m.into ? '接' : '做'}這件事${tail}。` });
      }
      for (const id of x.strangers) { const n = d.nodes.find(y => y.id === id)!; out.push({ rule: 'c4.refine', elements: [id], message: `${quote(n.name)}沒有出現在脈絡圖：打開系統不會多出外面的對象${tail}。` }); }
      for (const y of extra) if (!x.strangers.some(id => ids(y.party).includes(id))) out.push({ rule: 'c4.refine', elements: y.edges, message: `這張圖有${text(y.party, y.into, y.inner)}，脈絡圖沒有這個方向的關係${tail}。` });
      return out;
    },
  },
};
