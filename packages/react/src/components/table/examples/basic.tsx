import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@snitt-ui/react/table';

const invoices = [
  { number: 'INV-1042', customer: 'Aksel Berg', status: 'Paid', amount: '2 450 kr' },
  { number: 'INV-1043', customer: 'Noor Haddad', status: 'Due', amount: '890 kr' },
  { number: 'INV-1044', customer: 'Jonas Ek', status: 'Paid', amount: '1 195 kr' },
];

export default function TableBasic() {
  return (
    <Table>
      <TableCaption>Invoices from the past week</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.number}>
            <TableCell className="font-medium whitespace-nowrap">{invoice.number}</TableCell>
            <TableCell>{invoice.customer}</TableCell>
            <TableCell>{invoice.status}</TableCell>
            <TableCell numeric>{invoice.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row" colSpan={3}>
            Total
          </TableHead>
          <TableCell numeric>4 535 kr</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
