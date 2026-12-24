/*
 * The shapes of the navigation data and the helpers the client sidebar needs, with no import at all. P8.4: they
 * lived in site-nav.ts, which builds the trees from the whole curriculum; the client sidebar imported
 * them from there, and the bundler followed that import to every lesson's content, so each page of the site
 * downloaded all of it (about 1.4 MB of script). A client component imports from here; site-nav.ts stays server only.
 */

/** The three areas of the sidebar, also the header's 2D sections. */
export type NavArea = 'curriculum' | 'labs' | 'trials';

export interface NavLeaf { id: string; label: string; href: string; code?: string; lessonId?: string; hint?: string }
export interface NavGroup { id: string; label: string; hint?: string; children: NavNode[]; kind?: 'region' | 'group' | 'island' | 'level' }
export type NavNode = NavLeaf | NavGroup | NavDisabled;
/** An entry that exists in the data but has no page yet (a planned lesson or exam): shown, never linked. */
export interface NavDisabled { id: string; label: string; disabled: string; code?: string }
export const isGroup = (n: NavNode): n is NavGroup => 'children' in n;
export const isDisabled = (n: NavNode): n is NavDisabled => 'disabled' in n;

// ---- V1.0.1: what the sidebar shows, by the page it is beside ------------------------------------------------------
/** An island's own address: its lessons in the whole curriculum (no island has a page of its own). */
export const CURRICULUM_PATH = '/curriculum';
export const islandHref = (islandId: string) => `${CURRICULUM_PATH}#island-${islandId}`;
/** The registry's id of an island or a region, from its place in the tree (c:ux-research, c:r:design). */
export const registryId = (node: NavGroup) => node.id.replace(/^c:(r:)?/, '');

export interface Found { leaf?: NavLeaf; path: NavGroup[] }
/** The leaf whose address is this page (or the longest one this page sits under, like a paper's result), and its groups. */
export function locate(tree: NavGroup[], pathname: string): Found {
  let best: Found = { path: [] }, bestLength = -1;
  const walk = (nodes: NavNode[], path: NavGroup[]) => {
    for (const node of nodes) {
      if (isGroup(node)) walk(node.children, [...path, node]);
      else if ('href' in node && (pathname === node.href || pathname.startsWith(`${node.href}/`)) && node.href.length > bestLength) {
        best = { leaf: node, path }; bestLength = node.href.length;
      }
    }
  };
  walk(tree, []);
  return best;
}

/** Every island of the tree with the groups above it. */
export function islandsOfTree(nodes: NavNode[], above: NavGroup[] = []): { island: NavGroup; above: NavGroup[] }[] {
  return nodes.flatMap(n => !isGroup(n) ? [] : n.kind === 'island' ? [{ island: n, above }] : islandsOfTree(n.children, [...above, n]));
}

/**
 * How much of the curriculum the sidebar shows: only what the page is about. A lesson, or an island's own address: that
 * island. A region's overview: that region's islands. Anything else (the whole curriculum, the labs, the exams): all of
 * the area's tree. It follows from the address and the tree alone, so nothing of the page before can stay behind.
 */
export type NavScope = { kind: 'all' } | { kind: 'region'; region: NavGroup } | { kind: 'island'; island: NavGroup; region?: NavGroup };
export function scopeOf(tree: NavGroup[], pathname: string, hash = ''): NavScope {
  const { path } = locate(tree, pathname);
  const region = (list: NavGroup[]) => list.find(g => g.kind === 'region');
  const island = path.find(g => g.kind === 'island');
  if (island) return { kind: 'island', island, region: region(path) };
  const own = region(path);
  if (own) return { kind: 'region', region: own };
  if (pathname === CURRICULUM_PATH && hash.startsWith('#island-')) {
    // An island, or one of its levels (#island-networks-beginner); the longest id wins, should one begin with another.
    const at = hash.slice(8), named = islandsOfTree(tree).filter(({ island: i }) => at === registryId(i) || at.startsWith(`${registryId(i)}-`))
      .sort((a, b) => registryId(b.island).length - registryId(a.island).length)[0];
    if (named) return { kind: 'island', island: named.island, region: region(named.above) };
  }
  return { kind: 'all' };
}

/** What the sidebar lists: an island's levels and lessons; a region's islands, each a way in; or the whole tree. */
export function nodesOf(scope: NavScope, tree: NavGroup[]): NavNode[] {
  if (scope.kind === 'all') return tree;
  if (scope.kind === 'island') return scope.island.children;
  const ways = (nodes: NavNode[]): NavNode[] => nodes.map(n => {
    if (!isGroup(n)) return n;
    if (n.kind !== 'island') return { ...n, children: ways(n.children) };
    return lessonIdsIn([n]).length ? { id: `${n.id}:way`, label: n.label, href: islandHref(registryId(n)), hint: n.hint } : { id: `${n.id}:way`, label: n.label, disabled: '規劃中' };
  });
  return ways(scope.region.children);
}
/** The lessons with a page under these nodes. */
export const lessonIdsIn = (nodes: NavNode[]): string[] => nodes.flatMap(n => isGroup(n) ? lessonIdsIn(n.children) : 'lessonId' in n && n.lessonId ? [n.lessonId] : []);

/**
 * What a preview card stands for, shown on the card so one picture is never read as another level: the whole world,
 * one region, one island, or the shared lab tool (which belongs to no region).
 */
export type PreviewLevel = 'world' | 'region' | 'island' | 'tool';
export const PREVIEW_LEVEL_LABELS: Record<PreviewLevel, string> = { world: '世界', region: '群島', island: '島嶼', tool: '共用工具' };

/** An island preview: the screenshot taken from the 3D map, and the address that opens the map on that island. */
export interface IslandPreview {
  id: string; name: string; nameEn: string; image: string; accent: string; level: PreviewLevel;
  /** The region the island belongs to (islands only). */
  region?: string;
  /** The home map, focused on this island (`/?island=`); the whole home map for an island that is not on it. */
  mapHref: string;
  /** Whether the public 3D map shows this island. Without it no link may promise the island in 3D. */
  onMap: boolean;
  /** This island's lessons with a page, for the learner's progress; none for the lab island (it keeps no record). */
  lessonIds?: string[];
}
/** A region's card in the sidebar; its name and lessons come from the tree. */
export interface RegionCardData { nameEn: string; accent: string }
