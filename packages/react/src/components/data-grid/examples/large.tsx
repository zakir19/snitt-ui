import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';

interface Movement {
  number: number;
  product: string;
  warehouse: string;
  quantity: number;
}

const products = ['Shell jacket', 'Wool base layer', 'Hiking trousers', 'Down vest', 'Merino socks', 'Trail shoes'];

const movements: Movement[] = Array.from({ length: 10_000 }, (_, index) => ({
  number: index + 1,
  product: products[(index * 7) % products.length]!,
  warehouse: index % 3 === 0 ? 'Umeå' : 'Stockholm',
  quantity: ((index * 37) % 90) - 30,
}));

const column = dataGridColumns<Movement>();
const columns = [
  column('number', { header: 'No.', type: 'number', width: 96, format: { useGrouping: false } }),
  column('product', { header: 'Product', rowHeader: true }),
  column('warehouse', { header: 'Warehouse', width: 160 }),
  column('quantity', { header: 'Change', type: 'number', format: { signDisplay: 'exceptZero' } }),
];

export default function DataGridLarge() {
  return <DataGrid aria-label="Stock movements" data={movements} columns={columns} scrollClassName="h-80" toolbar />;
}
