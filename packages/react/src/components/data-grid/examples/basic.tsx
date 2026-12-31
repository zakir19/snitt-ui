import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';

interface Order {
  id: string;
  customer: string;
  placed: string;
  status: string;
  total: number;
}

const orders: Order[] = [
  { id: 'NL-2041', customer: 'Maja Lindqvist', placed: '2026-12-18', status: 'packed', total: 1249 },
  { id: 'NL-2042', customer: 'Aksel Berg', placed: '2026-12-19', status: 'new', total: 399 },
  { id: 'NL-2043', customer: 'Noor Haddad', placed: '2026-12-19', status: 'sent', total: 2870 },
  { id: 'NL-2044', customer: 'Jonas Ek', placed: '2026-12-20', status: 'new', total: 640 },
  { id: 'NL-2045', customer: 'Elin Sjöberg', placed: '2026-12-21', status: 'sent', total: 1020 },
];

const column = dataGridColumns<Order>();
const columns = [
  column('id', { header: 'Order', width: 120, rowHeader: true }),
  column('customer', { header: 'Customer' }),
  column('placed', { header: 'Placed', type: 'date' }),
  column('status', {
    header: 'Status',
    type: 'select',
    options: [
      { value: 'new', label: 'New' },
      { value: 'packed', label: 'Packed' },
      { value: 'sent', label: 'Sent' },
    ],
  }),
  column('total', { header: 'Total', type: 'number', format: { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } }),
];

export default function DataGridBasic() {
  return <DataGrid aria-label="Orders" data={orders} columns={columns} />;
}
