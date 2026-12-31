import { TreeView, type TreeNode } from '@snitt-ui/react/tree-view';

const regions: TreeNode[] = [
  { id: 'se', label: 'Sweden', hasChildren: true },
  { id: 'no', label: 'Norway', hasChildren: true },
  { id: 'dk', label: 'Denmark', hasChildren: true },
];

const shops: Record<string, string[]> = {
  se: ['Stockholm', 'Gothenburg', 'Umeå'],
  no: ['Oslo', 'Bergen'],
  dk: [],
};

async function loadShops(node: TreeNode): Promise<TreeNode[]> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return (shops[node.id] ?? []).map((city) => ({ id: `${node.id}-${city}`, label: city }));
}

export default function TreeViewLazy() {
  return <TreeView aria-label="Shops by country" items={regions} loadChildren={loadShops} className="w-full max-w-xs" />;
}
