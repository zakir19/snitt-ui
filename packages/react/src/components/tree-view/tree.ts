/** The shape of a tree and what can be worked out from it. Nothing here touches React or the DOM. */
import type { ReactNode } from 'react';

export interface TreeNode {
  /** Unique in the whole tree. */
  id: string;
  /** The name in the row, used for typeahead and renaming. */
  label: string;
  /** Leave it out for a leaf. */
  children?: TreeNode[];
  /** True when there are children that are not loaded yet. */
  hasChildren?: boolean;
  /** Shown before the label. */
  icon?: ReactNode;
  /** Shown instead of `icon` while the branch is open. */
  expandedIcon?: ReactNode;
  /** Quiet text at the end of the row, such as a size or a count. */
  meta?: ReactNode;
  disabled?: boolean;
}

export interface TreeMove {
  id: string;
  /** The new parent, or `null` for the top level. */
  parent: string | null;
  /** The place among its new siblings, not counting itself. */
  index: number;
}

export type CheckState = 'on' | 'off' | 'mixed';

export type Loaded = Readonly<Record<string, TreeNode[]>>;

export const childrenOf = (node: TreeNode, loaded: Loaded): TreeNode[] | undefined => node.children ?? loaded[node.id];

export const isBranch = (node: TreeNode, loaded: Loaded): boolean =>
  Boolean(node.hasChildren) || childrenOf(node, loaded) !== undefined;

/**
 * Which rows are ticked. A ticked branch ticks everything under it, and a branch
 * whose every child is ticked is ticked too.
 */
export function checkStates(nodes: TreeNode[], value: ReadonlySet<string>, loaded: Loaded): Map<string, CheckState> {
  const states = new Map<string, CheckState>();
  const visit = (node: TreeNode, inherited: boolean): CheckState => {
    const on = inherited || value.has(node.id);
    const children = childrenOf(node, loaded) ?? [];
    const below = children.map((child) => visit(child, on));
    let state: CheckState = on ? 'on' : 'off';
    if (below.length) {
      const enabled = below.filter((_, index) => !children[index]?.disabled);
      const counted = enabled.length ? enabled : below;
      state = counted.every((s) => s === 'on') ? 'on' : below.every((s) => s === 'off') ? 'off' : 'mixed';
    }
    states.set(node.id, state);
    return state;
  };
  for (const node of nodes) visit(node, false);
  return states;
}

/** The ticked ids after ticking or clearing one row and everything under it. */
export function toggleCheck(nodes: TreeNode[], value: ReadonlySet<string>, loaded: Loaded, id: string): string[] {
  const before = checkStates(nodes, value, loaded);
  const on = before.get(id) !== 'on';
  // Ids that are not in the tree yet, such as children still to be fetched, are kept.
  const next = new Set([...value].filter((key) => !before.has(key)));
  for (const [key, state] of before) if (state === 'on') next.add(key);
  const set = (node: TreeNode): void => {
    if (!node.disabled) {
      if (on) next.add(node.id);
      else next.delete(node.id);
    }
    childrenOf(node, loaded)?.forEach(set);
  };
  // Works upwards again: a branch is ticked only while all of it is.
  const settle = (node: TreeNode): boolean => {
    const children = childrenOf(node, loaded);
    if (!children?.length) return next.has(node.id);
    const below = children.map((child) => [child, settle(child)] as const);
    const counted = below.filter(([child]) => !child.disabled);
    const full = (counted.length ? counted : below).every(([, ticked]) => ticked);
    if (full) next.add(node.id);
    else next.delete(node.id);
    return full;
  };
  const find = (list: TreeNode[]): void => {
    for (const node of list) {
      if (node.id === id) set(node);
      else find(childrenOf(node, loaded) ?? []);
    }
  };
  find(nodes);
  nodes.forEach(settle);
  return [...next];
}

/** The tree with one node somewhere else. Use it in `onMove`. */
function moveNode(nodes: TreeNode[], { id, parent, index }: TreeMove): TreeNode[] {
  let moved: TreeNode | undefined;
  const without = (list: TreeNode[]): TreeNode[] =>
    list.flatMap((node) => {
      if (node.id === id) {
        moved = node;
        return [];
      }
      return [node.children ? { ...node, children: without(node.children) } : node];
    });
  const rest = without(nodes);
  if (!moved) return nodes;
  const node = moved;
  const insert = (list: TreeNode[]): TreeNode[] => list.toSpliced(index, 0, node);
  if (parent === null) return insert(rest);
  const into = (list: TreeNode[]): TreeNode[] =>
    list.map((entry) => {
      if (entry.id === parent) return { ...entry, children: insert(entry.children ?? []) };
      return entry.children ? { ...entry, children: into(entry.children) } : entry;
    });
  return into(rest);
}

/** The tree with one node renamed. Use it in `onRename`. */
function renameNode(nodes: TreeNode[], id: string, label: string): TreeNode[] {
  return nodes.map((node) => {
    if (node.id === id) return { ...node, label };
    return node.children ? { ...node, children: renameNode(node.children, id, label) } : node;
  });
}

export { moveNode, renameNode };
