import { useState } from 'react';
import { TreeItem, TreeView } from '@snitt-ui/react/tree-view';

export default function TreeViewCheckboxes() {
  const [value, setValue] = useState(['orders-view', 'products-view']);
  return (
    <div className="grid w-full max-w-xs min-w-0 gap-2">
      <p id="access" className="text-sm font-medium">
        What Jonas can do
      </p>
      <TreeView
        aria-labelledby="access"
        selectionMode="multiple"
        value={value}
        onValueChange={setValue}
        defaultExpanded={['orders', 'products']}
      >
        <TreeItem value="orders" label="Orders">
          <TreeItem value="orders-view" label="See orders" />
          <TreeItem value="orders-refund" label="Refund an order" />
          <TreeItem value="orders-cancel" label="Cancel an order" />
        </TreeItem>
        <TreeItem value="products" label="Products">
          <TreeItem value="products-view" label="See products" />
          <TreeItem value="products-edit" label="Change prices" />
        </TreeItem>
        <TreeItem value="billing" label="Billing" disabled />
      </TreeView>
    </div>
  );
}
