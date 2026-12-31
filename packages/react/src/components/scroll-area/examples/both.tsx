import { ScrollArea } from '@snitt-ui/react/scroll-area';

const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
const products = ['Storm jacket', 'Wind anorak', 'Fleece cap', 'Rain trousers', 'Down vest', 'Base layer', 'Hiking shorts', 'Sun hat', 'Gaiters'];

export default function ScrollAreaBoth() {
  return (
    <ScrollArea orientation="both" className="h-56 w-full max-w-sm rounded-xl bg-card" viewportProps={{ 'aria-label': 'Stock by size' }}>
      <table className="w-max text-sm">
        <thead>
          <tr>
            <th scope="col" className="px-4 py-2 text-start font-medium">
              Product
            </th>
            {sizes.map((size) => (
              <th key={size} scope="col" className="px-4 py-2 text-end font-medium">
                {size}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((product, row) => (
            <tr key={product}>
              <th scope="row" className="px-4 py-2 text-start font-normal whitespace-nowrap">
                {product}
              </th>
              {sizes.map((size, column) => (
                <td key={size} className="px-4 py-2 text-end text-muted-foreground tabular-nums">
                  {(row * 7 + column * 5) % 23}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollArea>
  );
}
