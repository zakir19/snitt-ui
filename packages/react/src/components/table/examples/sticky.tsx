import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';

const products = [
  'Shell jacket',
  'Wool base layer',
  'Hiking trousers',
  'Down vest',
  'Rain cape',
  'Merino socks',
  'Trail shoes',
  'Fleece hoodie',
  'Winter gloves',
  'Knit beanie',
  'Daypack 22 l',
  'Water bottle',
  'Gaiters',
  'Sleeping mat',
];

export default function TableSticky() {
  return (
    <Table aria-label="Stock by product" stickyHeader density="compact" containerClassName="max-h-72">
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead numeric>Stockholm</TableHead>
          <TableHead numeric>Umeå</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product, index) => (
          <TableRow key={product}>
            <TableCell>{product}</TableCell>
            <TableCell numeric>{(index * 37) % 120}</TableCell>
            <TableCell numeric>{(index * 53) % 90}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
