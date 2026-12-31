import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';

interface Movement {
  number: number;
  product: string;
  warehouse: string;
  date: string;
  quantity: number;
}

const PRODUCTS = ['Fjäll shell jacket', 'Lin wool base layer', 'Myr rain trousers', 'Lodge down vest', 'Ull socks', 'Trail boots', 'Kvist day pack'];
const PLACES = ['Umeå', 'Stockholm', 'Göteborg'];

const movements: Movement[] = Array.from({ length: 10_000 }, (_, index) => ({
  number: 10_000 - index,
  product: PRODUCTS[(index * 5) % PRODUCTS.length]!,
  warehouse: PLACES[(index * 7) % PLACES.length]!,
  date: `2026-06-${String(28 - (index % 28)).padStart(2, '0')}`,
  quantity: ((index * 37) % 90) - 30,
}));

const column = dataGridColumns<Movement>();
const columns = [
  column('number', { header: 'No.', type: 'number', width: 80, format: { useGrouping: false } }),
  column('product', { header: 'Product', rowHeader: true, width: 172 }),
  column('warehouse', { header: 'Warehouse', width: 122 }),
  column('date', { header: 'Date', type: 'date', width: 118 }),
  column('quantity', { header: 'Change', type: 'number', width: 100, format: { signDisplay: 'exceptZero' } }),
];

export function GridDemo() {
  return (
    <LocaleProvider locale="en-SE">
      <DataGrid aria-label="Stock movements" data={movements} columns={columns} scrollClassName="h-100" />
    </LocaleProvider>
  );
}
