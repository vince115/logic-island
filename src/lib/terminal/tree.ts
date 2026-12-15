import { baseName, childrenOf, groupOf, modeString, type FsState } from './fs';

/** Every node of the machine as an indented text tree, folders first, with mode and owner:group (E1: a link as name -> target); the working directory is marked. */
export function machineTree(state: FsState): string[] {
  const rows: [string, string][] = [];
  const walk = (path: string, depth: number) => {
    const node = state.nodes.get(path)!;
    const name = path === '/' ? '/' : `${baseName(path)}${node.kind === 'dir' ? '/' : node.kind === 'link' ? ` -> ${node.target ?? ''}` : ''}`;
    rows.push([`${modeString(node)} ${node.owner}:${groupOf(node)}`, `${'  '.repeat(depth)}${name}${path === state.cwd ? '  ← 目前位置' : ''}`]);
    if (node.kind !== 'dir') return;
    const kids = childrenOf(state.nodes, path);
    // Folders first, then files and (E1) symbolic links.
    for (const kid of [...kids.filter(k => state.nodes.get(k)!.kind === 'dir'), ...kids.filter(k => state.nodes.get(k)!.kind !== 'dir')]) walk(kid, depth + 1);
  };
  walk('/', 0);
  const width = Math.max(...rows.map(([meta]) => meta.length));
  return rows.map(([meta, name]) => `${meta.padEnd(width)}  ${name}`);
}
