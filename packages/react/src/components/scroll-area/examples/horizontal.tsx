import { ScrollArea } from '@snitt-ui/react/scroll-area';

const products = ['Storm jacket', 'Wind anorak', 'Trail boots', 'Wool socks', 'Day pack', 'Fleece cap', 'Rain trousers'];

export default function ScrollAreaHorizontal() {
  return (
    <ScrollArea orientation="horizontal" className="w-full max-w-md" viewportProps={{ 'aria-label': 'New this week' }}>
      <ul className="flex w-max gap-2 pb-4">
        {products.map((product) => (
          <li key={product} className="grid h-24 w-32 content-end rounded-xl bg-card p-3 text-sm font-medium">
            {product}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
