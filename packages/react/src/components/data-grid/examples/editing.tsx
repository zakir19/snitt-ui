import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';
import { useState } from 'react';

interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
  listed: boolean;
}

const start: Product[] = [
  { id: 'P1', name: 'Shell jacket', category: 'jackets', stock: 24, price: 2499, listed: true },
  { id: 'P2', name: 'Wool base layer', category: 'layers', stock: 80, price: 699, listed: true },
  { id: 'P3', name: 'Hiking trousers', category: 'trousers', stock: 0, price: 1199, listed: false },
  { id: 'P4', name: 'Down vest', category: 'jackets', stock: 11, price: 1599, listed: true },
];

const column = dataGridColumns<Product>();
const columns = [
  column('name', {
    header: 'Product',
    rowHeader: true,
    editable: true,
    validate: (name) => (name.trim() ? undefined : 'Give the product a name'),
  }),
  column('category', {
    header: 'Category',
    type: 'select',
    editable: true,
    options: [
      { value: 'jackets', label: 'Jackets' },
      { value: 'layers', label: 'Layers' },
      { value: 'trousers', label: 'Trousers' },
    ],
  }),
  column('stock', {
    header: 'In stock',
    type: 'number',
    editable: true,
    validate: (stock) => (stock !== null && stock >= 0 && Number.isInteger(stock) ? undefined : 'Type a whole number, 0 or more'),
  }),
  column('price', { header: 'Price', type: 'number', editable: true, format: { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } }),
  column('listed', { header: 'In shop', type: 'boolean', editable: true }),
];

export default function DataGridEditing() {
  const [products, setProducts] = useState(start);
  return (
    <DataGrid
      aria-label="Products"
      data={products}
      columns={columns}
      getRowId={(product) => product.id}
      onCellEdit={({ rowId, columnId, value }) => {
        setProducts((now) => now.map((product) => (product.id === rowId ? { ...product, [columnId]: value } : product)));
      }}
    />
  );
}
