import { TreeView, type TreeNode } from '@snitt-ui/react/tree-view';

const orders: TreeNode[] = Array.from({ length: 40 }, (_, week) => ({
  id: `week-${week + 1}`,
  label: `Week ${week + 1}`,
  children: Array.from({ length: 30 }, (__, order) => ({
    id: `order-${week * 30 + order}`,
    label: `Order ${1000 + week * 30 + order}`,
  })),
}));

export default function TreeViewLong() {
  return (
    <TreeView
      aria-label="Orders by week"
      items={orders}
      virtualized
      selectionMode="single"
      defaultExpanded={['week-1', 'week-2']}
      className="h-64 w-full max-w-xs"
    />
  );
}
