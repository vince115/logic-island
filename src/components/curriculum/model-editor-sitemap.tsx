'use client';

import { nameIn } from '@/lib/model/graph';
import { pageAbove, pagesBelow, pagesUnder, placesFor, placeUnder } from '@/lib/model/sitemap-edit';
import type { ModelDiagram, ModelNode } from '@/lib/model/types';
import type { Change } from './model-editor-class';
import styles from './model-editor.module.css';

/*
 * MD7: the editor's part for site maps. Each page has one menu, 「上一層」, in place of the list of relationships: a map
 * of twelve pages would have eleven more rows, and moving a page would take a deletion and an addition. Choosing another
 * page moves this one with everything under it. The menu leaves out the page itself and the pages under it, so neither a
 * circle nor a second page above can be drawn.
 */
const NONE = '（沒有上一層）';
const isMap = (d: ModelDiagram) => d.notation === 'sitemap';

/** A menu of pages, and of none. */
function Above({ diagram, pages, value, onChange, label, focus }: { diagram: ModelDiagram; pages: readonly string[]; value: string; onChange: (page: string) => void; label: string; focus?: string }) {
  const names = new Map(diagram.nodes.map(n => [n.id, n.name]));
  return <label className={styles.field}><span>上一層</span>
    <select aria-label={label} data-focus={focus} value={value} onChange={ev => onChange(ev.target.value)}>
      {pages.map(id => <option key={id} value={id}>{names.get(id)}</option>)}
      <option value="">{NONE}</option>
    </select></label>;
}

/** Where a new page goes: where the last one went, at first the page at the top. */
export const newPageAbove = (d: ModelDiagram, chosen: string | undefined): string | undefined =>
  !isMap(d) || chosen === '' ? undefined : d.nodes.find(n => n.id === chosen)?.id ?? d.nodes.find(n => pageAbove(d, n.id) === undefined)?.id;

export function NewPageAbove({ diagram, value, onChange }: { diagram: ModelDiagram; value: string | undefined; onChange: (page: string) => void }) {
  return isMap(diagram) ? <Above diagram={diagram} pages={diagram.nodes.map(n => n.id)} value={value ?? ''} onChange={onChange} label="新增元素：上一層"/> : null;
}

/** A page's own menu. */
export function PageAbove({ diagram, node, change }: { diagram: ModelDiagram; node: ModelNode; change: Change }) {
  if (!isMap(diagram)) return null;
  const name = nameIn(diagram), under = pagesUnder(diagram, node.id).length;
  return <Above diagram={diagram} pages={placesFor(diagram, node.id)} value={pageAbove(diagram, node.id) ?? ''} label={`${name(node.id)}的上一層`} focus={`in:${node.id} row:${node.id}`}
    onChange={to => change(placeUnder(diagram, node.id, to || undefined),
      `${name(node.id)}${to ? `的上一層現在是${name(to)}` : '現在沒有上一層'}${under ? `，它底下的 ${under} 頁跟著移動` : ''}。`, `in:${node.id}`)}/>;
}

/** What is said of the pages right under a page that is deleted: they stay, with no page above them. */
export function leftBehind(d: ModelDiagram, page: string): string {
  const below = pagesBelow(d, page);
  return below.length ? `，原本在它下一層的 ${below.length} 頁現在沒有上一層：${below.map(nameIn(d)).join('、')}` : '';
}
