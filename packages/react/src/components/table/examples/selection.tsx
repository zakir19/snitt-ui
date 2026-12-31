import { Checkbox } from '@snitt-ui/react/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { useState } from 'react';

const orders = [
  { id: 'NL-2041', customer: 'Maja Lindqvist', total: '1 249 kr' },
  { id: 'NL-2042', customer: 'Aksel Berg', total: '399 kr' },
  { id: 'NL-2043', customer: 'Noor Haddad', total: '2 870 kr' },
  { id: 'NL-2044', customer: 'Jonas Ek', total: '640 kr' },
  { id: 'NL-2045', customer: 'Elin Sjöberg', total: '1 020 kr' },
];

export default function TableSelection() {
  const [selected, setSelected] = useState(['NL-2042', 'NL-2043']);
  const all = selected.length === orders.length;
  return (
    <Table aria-label="Orders to pack">
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all orders"
              checked={all}
              indeterminate={!all && selected.length > 0}
              onCheckedChange={(checked) => setSelected(checked ? orders.map((order) => order.id) : [])}
            />
          </TableHead>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead numeric>Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} selected={selected.includes(order.id)}>
            <TableCell>
              <Checkbox
                aria-label={`Select order ${order.id}`}
                checked={selected.includes(order.id)}
                onCheckedChange={(checked) =>
                  setSelected((now) => (checked ? [...now, order.id] : now.filter((id) => id !== order.id)))
                }
              />
            </TableCell>
            <TableCell className="font-medium">{order.id}</TableCell>
            <TableCell>{order.customer}</TableCell>
            <TableCell numeric>{order.total}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
