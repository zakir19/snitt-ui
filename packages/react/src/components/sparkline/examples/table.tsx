import { Sparkline } from '@snitt-ui/react/sparkline';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';

const products = [
  { name: 'Fjäll shell jacket', sold: 71, trend: [40, 44, 52, 49, 61, 66, 71] },
  { name: 'Vind fleece', sold: 118, trend: [160, 151, 144, 130, 131, 122, 118] },
  { name: 'Ull socks', sold: 342, trend: [290, 301, null, 320, 318, 339, 342] },
];

export default function Example() {
  return (
    <Table aria-label="Products this week">
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead numeric>Sold</TableHead>
          <TableHead numeric>Seven weeks</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.name}>
            <TableHead scope="row" className="font-medium">
              {product.name}
            </TableHead>
            <TableCell numeric>{product.sold}</TableCell>
            <TableCell numeric>
              <Sparkline label={`${product.name}, sold per week`} data={product.trend} className="h-6 w-20" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
