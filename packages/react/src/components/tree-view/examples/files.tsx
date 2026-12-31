import { FileTextIcon, FolderIcon, FolderOpenIcon, ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { moveNode, renameNode, TreeView, type TreeNode } from '@snitt-ui/react/tree-view';

const folder = (id: string, label: string, children: TreeNode[]): TreeNode => ({
  id,
  label,
  children,
  icon: <FolderIcon />,
  expandedIcon: <FolderOpenIcon />,
});
const document = (id: string, label: string): TreeNode => ({ id, label, icon: <FileTextIcon /> });
const photo = (id: string, label: string): TreeNode => ({ id, label, icon: <ImageIcon /> });

const files: TreeNode[] = [
  folder('products', 'Products', [
    folder('jackets', 'Jackets', [photo('shell-front', 'shell-front.jpg'), photo('shell-back', 'shell-back.jpg')]),
    document('prices', 'Price list 2027.pdf'),
  ]),
  folder('invoices', 'Invoices', [document('inv-1038', 'Invoice 1038.pdf'), document('inv-1042', 'Invoice 1042.pdf')]),
  folder('archive', 'Archive', []),
  document('readme', 'How we name files.txt'),
];

export default function TreeViewFiles() {
  const [items, setItems] = useState(files);
  return (
    <TreeView
      aria-label="Shop files"
      items={items}
      selectionMode="single"
      defaultExpanded={['products', 'jackets']}
      defaultValue={['shell-front']}
      onRename={(id, name) => setItems((now) => renameNode(now, id, name))}
      onMove={(move) => setItems((now) => moveNode(now, move))}
      className="w-full max-w-xs"
    />
  );
}
