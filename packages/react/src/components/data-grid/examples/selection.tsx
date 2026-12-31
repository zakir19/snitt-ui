import { ActionBarButton } from '@snitt-ui/react/action-bar';
import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';
import { useState } from 'react';

interface Invoice {
  id: string;
  customer: string;
  city: string;
  due: string;
  paid: boolean;
  amount: number;
}

const names = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sjöberg', 'Omar Nilsson', 'Sara Holm'];
const cities = ['Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Umeå'];

const start: Invoice[] = Array.from({ length: 48 }, (_, index) => ({
  id: `INV-${1042 + index}`,
  customer: names[index % names.length]!,
  city: cities[(index * 3) % cities.length]!,
  due: `2027-01-${String((index % 27) + 1).padStart(2, '0')}`,
  paid: index % 3 === 0,
  amount: 450 + ((index * 733) % 4800),
}));

const column = dataGridColumns<Invoice>();
const columns = [
  column('id', { header: 'Invoice', width: 104, rowHeader: true }),
  column('customer', { header: 'Customer', width: 148 }),
  column('city', {
    header: 'City',
    type: 'select',
    width: 112,
    options: cities.map((city) => ({ value: city, label: city })),
  }),
  column('due', { header: 'Due', type: 'date', width: 120 }),
  column('paid', { header: 'Paid', type: 'boolean', width: 72, minWidth: 72 }),
  column('amount', { header: 'Amount', type: 'number', width: 112, format: { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } }),
];

export default function DataGridSelection() {
  const [invoices, setInvoices] = useState(start);
  return (
    <DataGrid
      aria-label="Invoices"
      data={invoices}
      columns={columns}
      getRowId={(invoice) => invoice.id}
      selectable
      toolbar
      pageSize={10}
      exportName="invoices"
      selectionActions={(rows, clear) => (
        <ActionBarButton
          onClick={() => {
            setInvoices((now) => now.map((invoice) => (rows.includes(invoice) ? { ...invoice, paid: true } : invoice)));
            clear();
          }}
        >
          Mark as paid
        </ActionBarButton>
      )}
    />
  );
}
