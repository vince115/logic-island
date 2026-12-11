import { cyclesOf, nameIn, nodeMap, nodesNamed } from './graph';
import { normName, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelAssertion, ModelDiagram, ModelEdge, ModelNode } from './types';

/*
 * MD7: site maps (UX0 §4 D3): the rules, how deep a page is, and the text version. One page at the top and no circle is
 * what a tree is; one page above each page, labels of their own, three levels at most and (only when an exercise asks)
 * labels that do not start alike are this site's rules, each with a note on what real sites do. Levels are counted from
 * the page at the top, which is level 1, by the shortest way down.
 */

/** How many levels a site map may have (the blueprint of UX10: 不超過三層). */
export const SITE_DEPTH = 3;

/** The relationships between two different pages of the diagram. */
const links = (d: ModelDiagram): ModelEdge[] => { const nodes = nodeMap(d); return d.edges.filter(e => e.from !== e.to && nodes.has(e.from) && nodes.has(e.to)); };
const childrenOf = (d: ModelDiagram, id: string): string[] => [...new Set(links(d).filter(e => e.from === id).map(e => e.to))];
/** The pages with no page above them. */
const topPages = (d: ModelDiagram): ModelNode[] => { const under = new Set(links(d).map(e => e.to)); return d.nodes.filter(n => !under.has(n.id)); };

/** Each page's level, from 1 at the top, by the shortest way down; a page no top page leads to (a circle) has none. */
export function siteLevels(d: ModelDiagram): Map<string, number> {
  const level = new Map(topPages(d).map(n => [n.id, 1])), queue = [...level.keys()];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    for (const to of childrenOf(d, at)) if (!level.has(to)) { level.set(to, level.get(at)! + 1); queue.push(to); }
  }
  return level;
}

/** How a label starts: an English label's first word, otherwise its first two characters. */
const startOf = (label: string) => /^[a-z0-9]+/.exec(normName(label))?.[0] ?? [...normName(label)].slice(0, 2).join('');

export const SITEMAP_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'ia.root': {
    label: '只有一頁在最上層', scope: 'standard',
    check: d => {
      const top = topPages(d);
      if (top.length === 1 || !d.nodes.length) return [];
      const message = top.length ? `有 ${top.length} 頁沒有上層頁面：${top.map(n => quote(n.name)).join('、')}。最上層只有一頁，通常是首頁。` : '沒有一頁在最上層：每一頁都有上層頁面。';
      return [{ rule: 'ia.root', message, elements: top.map(n => n.id) }];
    },
  },
  'ia.cycle': {
    label: '上下層不會繞成一圈', scope: 'standard',
    check: d => cyclesOf(d, 'child').map(c => ({ rule: 'ia.cycle', elements: [...new Set(c)], message: `上下層繞成了一圈：${c.map(nameIn(d)).join(' → ')}。` })),
  },
  'ia.parent': {
    label: '每一頁最多一個上層頁面', scope: 'lesson',
    note: '真實的網站常常讓同一頁出現在好幾個分類底下，頁面之間也有不分上下的連結；本課的網站地圖只畫每一頁主要的位置，所以最多一個上層頁面。',
    check: d => d.nodes.flatMap(n => {
      const above = [...new Set(links(d).filter(e => e.to === n.id).map(e => e.from))];
      return above.length > 1 ? [{ rule: 'ia.parent', elements: [n.id], message: `${quote(n.name)}有 ${above.length} 個上層頁面：${above.map(nameIn(d)).join('、')}（本課的規則：每一頁最多一個上層頁面）。` }] : [];
    }),
  },
  'ia.duplicate': {
    label: '每一頁的標籤都不同', scope: 'lesson',
    note: '真實的網站可以有兩頁用同樣的標籤（例如兩個部門各有一頁「聯絡我們」）；本課要求標籤分得出來，圖與需求才能一一對應。',
    check: d => {
      const by = new Map<string, ModelNode[]>();
      for (const n of d.nodes) by.set(normName(n.name), [...by.get(normName(n.name)) ?? [], n]);
      return [...by.values()].filter(x => x.length > 1).map(x => ({ rule: 'ia.duplicate', elements: x.map(n => n.id), message: `${quote(x[0].name)}畫了 ${x.length} 次（本課的規則：每一頁的標籤都不同）。` }));
    },
  },
  'ia.depth': {
    label: `最上層的頁面算第 1 層，最多 ${SITE_DEPTH} 層`, scope: 'lesson',
    note: '沒有標準規定網站最多幾層，「點三次就要找到」也只是經驗法則；內容很多的網站可以更深，只要每一步的標籤都看得出方向。本課練習把內容整理在三層以內。',
    check: d => {
      const level = siteLevels(d);
      const way = (id: string): string[] => { const up = links(d).find(e => e.to === id && level.get(e.from) === level.get(id)! - 1); return up ? [...way(up.from), id] : [id]; };
      return d.nodes.filter(n => (level.get(n.id) ?? 1) > SITE_DEPTH).map(n => ({ rule: 'ia.depth', elements: [n.id],
        message: `${quote(n.name)}在第 ${level.get(n.id)} 層：${way(n.id).map(nameIn(d)).join(' → ')}（本課的規則：最多 ${SITE_DEPTH} 層）。` }));
    },
  },
  'ia.sibling-start': {
    label: '同一頁底下的標籤，開頭不重複', scope: 'lesson', optional: true,
    note: '沒有標準禁止標籤用同樣的字開頭，很多網站都有「關於我們」與「關於本館」；只是開頭一樣的標籤排在一起時，使用者要多讀幾個字才分得出來。本課看標籤的前兩個字（英文看第一個單字）。',
    check: d => d.nodes.flatMap(n => {
      const by = new Map<string, string[]>(), name = nameIn(d), nodes = nodeMap(d);
      for (const id of childrenOf(d, n.id)) { const start = startOf(nodes.get(id)!.name); by.set(start, [...by.get(start) ?? [], id]); }
      return [...by].filter(([, ids]) => ids.length > 1).map(([start, ids]) => ({ rule: 'ia.sibling-start', elements: ids,
        message: `${quote(n.name)}底下的${ids.map(name).join('、')}開頭都是${quote(start)}（本課的規則：同一頁底下的標籤，開頭不重複）。` }));
    }),
  },
};

/** What is wrong with a page's level, or undefined when the assertion holds. */
export function depthProblem(a: Extract<ModelAssertion, { check: 'depth' }>, d: ModelDiagram): string | undefined {
  const page = nodesNamed(d, a.name)[0];
  if (!page) return `要先畫出${quote(a.name)}，才能檢查它在第幾層。`;
  const at = siteLevels(d).get(page.id);
  if (at === undefined) return `${quote(a.name)}不在從最上層往下的任何一層。`;
  if (a.is !== undefined ? at === a.is : at <= a.max!) return undefined;
  return `${quote(a.name)}在第 ${at} 層，要求在第 ${a.is ?? a.max} 層${a.is === undefined ? '以內' : ''}。`;
}

/**
 * The text version: the pages level by level, each under the page above it. What is not a tree's (a page in a circle, a
 * second way to a page) comes last, so every page and relationship is there; `mark` says which rules an element breaks.
 */
export function siteMapLines(d: ModelDiagram, mark: (id: string) => string): string[] {
  const level = siteLevels(d), name = nameIn(d), all = links(d), list = (ids: readonly string[]) => ids.map(id => `${name(id)}${mark(id)}`).join('、');
  const isDown = (e: ModelEdge) => level.has(e.from) && level.get(e.to) === level.get(e.from)! + 1;
  const deepest = Math.max(0, ...level.values()), lost = d.nodes.filter(n => !level.has(n.id)).map(n => n.id), named = new Set<string>();
  // A page's own mark where it is first named as a page under another; a relationship's wherever it is.
  const under = (edges: readonly ModelEdge[]) => [...new Set(edges.map(e => e.from))].map(from => `${name(from)}的下一層有${edges.filter(e => e.from === from).map(e => {
    const own = named.has(e.to) || !level.has(e.to) ? '' : mark(e.to);
    named.add(e.to);
    return `${name(e.to)}${mark(e.id)}${own}`;
  }).join('、')}`).join('；');
  const lines = [`這張網站地圖有 ${d.nodes.length} 頁，共 ${deepest} 層。`];
  const inOrder = (at: number) => [...level].filter(([, l]) => l === at).flatMap(([id]) => all.filter(e => e.from === id && isDown(e)));
  if (deepest) lines.push(`第 1 層：${list(topPages(d).map(n => n.id))}。`);
  for (let at = 2; at <= deepest; at++) lines.push(`第 ${at} 層：${under(inOrder(at - 1))}。`);
  if (lost.length) lines.push(`不在任何一層：${list(lost)}。`);
  const others = d.edges.filter(e => !(all.includes(e) && isDown(e)));
  if (others.length) lines.push(`另外的上下層關係：${under(others)}。`);
  return lines;
}
