import { DataGrid, dataGridColumns, type DataGridState } from '@snitt-ui/react/data-grid';
import { useEffect, useState } from 'react';

interface Customer {
  id: number;
  name: string;
  orders: number;
}

const first = ['Maja', 'Aksel', 'Noor', 'Jonas', 'Elin', 'Omar', 'Sara'];
const last = ['Lindqvist', 'Berg', 'Haddad', 'Ek', 'Sjöberg'];
const all: Customer[] = Array.from({ length: 35 }, (_, index) => ({
  id: index + 1,
  name: `${first[index % first.length]} ${last[index % last.length]}`,
  orders: (index * 13) % 40,
}));

const column = dataGridColumns<Customer>();
const columns = [
  column('name', { header: 'Customer', rowHeader: true, filterable: false }),
  column('orders', { header: 'Orders', type: 'number', filterable: false }),
];

const PAGE = 10;

export default function DataGridServer() {
  const [view, setView] = useState<Pick<DataGridState, 'pagination' | 'sorting'>>({
    pagination: { pageIndex: 0, pageSize: PAGE },
    sorting: [],
  });
  const [result, setResult] = useState<{ rows: Customer[]; view?: typeof view }>({ rows: [] });
  // Until the answer for this view is here, the rows on screen are the old ones.
  const loading = result.view !== view;

  // Stands in for a request: your server sorts and cuts out the page.
  useEffect(() => {
    const timer = setTimeout(() => {
      const [sort] = view.sorting;
      const rows = [...all].sort((a, b) => {
        if (!sort) return a.id - b.id;
        const way = sort.desc ? -1 : 1;
        return way * (sort.id === 'orders' ? a.orders - b.orders : a.name.localeCompare(b.name, 'sv'));
      });
      const from = view.pagination.pageIndex * view.pagination.pageSize;
      setResult({ rows: rows.slice(from, from + view.pagination.pageSize), view });
    }, 400);
    return () => clearTimeout(timer);
  }, [view]);

  return (
    <DataGrid
      aria-label="Customers"
      data={result.rows}
      columns={columns}
      getRowId={(customer) => String(customer.id)}
      manual
      rowCount={all.length}
      pageSize={PAGE}
      loading={loading}
      state={view}
      onStateChange={({ pagination, sorting }) =>
        setView((now) => (now.pagination === pagination && now.sorting === sorting ? now : { pagination, sorting }))
      }
    />
  );
}
