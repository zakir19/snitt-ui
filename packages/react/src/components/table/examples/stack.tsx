import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';

const customers = [
  { name: 'Maja Lindqvist', email: 'maja@nordlund.example', city: 'Göteborg', spent: '12 480 kr' },
  { name: 'Aksel Berg', email: 'aksel.berg@kundmail.example', city: 'Malmö', spent: '3 215 kr' },
  { name: 'Noor Haddad', email: 'noor@haddad.example', city: 'Uppsala', spent: '7 940 kr' },
];

export default function TableStack() {
  return (
    <Table aria-label="Customers" stack>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>City</TableHead>
          <TableHead numeric>Spent</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.email}>
            <TableCell className="font-medium">{customer.name}</TableCell>
            <TableCell label="Email" className="wrap-anywhere">{customer.email}</TableCell>
            <TableCell label="City">{customer.city}</TableCell>
            <TableCell label="Spent" numeric>{customer.spent}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
