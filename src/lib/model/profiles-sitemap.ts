import type { NotationProfile } from './profiles';

/*
 * MD7: the notation of site maps, kept beside profiles.ts like profiles-behavior.ts and profiles-component.ts. Plain
 * literals only: nothing runs at import.
 */

/**
 * A site map (UX0 §4 D3): the pages of a site as a tree, one kind of element and one kind of relationship, from a page
 * to each page under it. No standard says how site maps are drawn, so the rules that are not a tree's own are this
 * site's (sitemap.ts). Not in the notation: links across the tree, page groups, and what is on a page.
 */
export const SITEMAP_PROFILE: NotationProfile = {
  name: '網站地圖',
  standard: '樹狀結構',
  nodes: { page: '頁面' },
  groups: {},
  edges: {
    child: { label: '上下層關係', directed: true, ends: [['page', 'page']], endsText: '兩個頁面', option: '上層頁面的底下有下層頁面', roles: ['上層頁面', '下層頁面'],
      sentence: (a, b) => `${a}的下一層有${b}。` },
  },
  rules: ['model.ends', 'ia.root', 'ia.cycle', 'ia.parent', 'ia.duplicate', 'model.duplicate-edge', 'ia.depth', 'ia.sibling-start'],
  insideByDefault: [],
  pathEdges: ['child'],
  layout: 'layered',
  reference: '標籤、上層與下層',
};
