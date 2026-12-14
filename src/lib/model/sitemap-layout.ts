import { layoutFlow, type FlowEdgeLayout, type FlowLayout } from './flow-layout';
import { sizeOf } from './flow-shapes';
import { siteLevels } from './sitemap';
import type { ModelDiagram, ModelNode } from './types';

/*
 * MD7: where a site map's pages go: each level is a column, from left to right, every page that has nothing under it
 * gets a row of its own, and a page above others stands level with the middle of them, so the pages under one page are
 * always together and no line crosses another. Pages with no page above them yet (a map half way) each start a tree of
 * their own. The layered layout (flow-layout.ts) orders a column by the average place of the neighbours, which does not
 * keep the branches apart once there are loose pages or more than three levels; it draws what the editor cannot make (a
 * circle, a page under two others: a lesson's mistake).
 */

const MARGIN = 20, GAP_X = 56, GAP_Y = 14;

/** Whether every page has at most one relationship from above and some top page leads to it. */
function isForest(d: ModelDiagram) {
  const level = siteLevels(d), ids = new Set(d.nodes.map(n => n.id));
  return d.nodes.every(n => level.has(n.id)) && d.edges.every(e => e.from !== e.to && ids.has(e.from) && ids.has(e.to)) && new Set(d.edges.map(e => e.to)).size === d.edges.length;
}

export function layoutSiteMap(d: ModelDiagram): FlowLayout {
  if (!isForest(d)) return layoutFlow(d);
  const level = siteLevels(d), byId = new Map(d.nodes.map(n => [n.id, n])), size = new Map(d.nodes.map(n => [n.id, sizeOf(n)]));
  const deepest = Math.max(0, ...level.values()), left = [MARGIN];
  const widest = (at: number) => Math.max(0, ...d.nodes.filter(n => level.get(n.id) === at).map(n => size.get(n.id)!.width));
  for (let at = 1; at <= deepest; at++) left.push(left[at - 1] + widest(at) + GAP_X);

  const middle = new Map<string, number>();
  let bottom = MARGIN;
  const place = (n: ModelNode): number => {
    const under = d.edges.filter(e => e.from === n.id).map(e => place(byId.get(e.to)!)), h = size.get(n.id)!.height;
    if (!under.length) bottom += h + GAP_Y;
    const mid = under.length ? (under[0] + under.at(-1)!) / 2 : bottom - GAP_Y - h / 2;
    middle.set(n.id, mid);
    return mid;
  };
  for (const n of d.nodes) if (level.get(n.id) === 1) place(n);

  const nodes: FlowLayout['nodes'] = new Map(d.nodes.map(n => {
    const { offset, ...s } = size.get(n.id)!, x = left[level.get(n.id)! - 1], y = middle.get(n.id)! - s.height / 2;
    return [n.id, { ...s, id: n.id, x, y, sx: x + offset, sy: y }];
  }));
  const edges = d.edges.map((edge): FlowEdgeLayout => {
    const a = nodes.get(edge.from)!, b = nodes.get(edge.to)!, from = middle.get(edge.from)!, to = middle.get(edge.to)!, turn = b.x - GAP_X / 2;
    const start = { x: a.x + a.width, y: from }, end = { x: b.x, y: to };
    return { edge, points: from === to ? [start, end] : [start, { x: turn, y: from }, { x: turn, y: to }, end], back: false, out: { x: -1, y: 0 }, label: { x: turn, y: to }, anchor: 'middle' };
  });
  return { width: Math.max(2 * MARGIN, left[deepest] - GAP_X + MARGIN), height: Math.max(2 * MARGIN, bottom - GAP_Y + MARGIN), nodes, bands: [], pools: [], edges, labelWidth: 0 };
}
