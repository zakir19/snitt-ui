import { ScatterGraph } from '@snitt-ui/react/chart';

const products = [
  { product: 'Fjäll shell jacket', range: 'Outerwear', price: 3495, sold: 71 },
  { product: 'Myr rain trousers', range: 'Outerwear', price: 1795, sold: 98 },
  { product: 'Vind fleece', range: 'Layers', price: 1095, sold: 118 },
  { product: 'Lin base layer', range: 'Layers', price: 695, sold: 203 },
  { product: 'Ull socks', range: 'Layers', price: 179, sold: 342 },
  { product: 'Sten hiking boots', range: 'Outerwear', price: 2295, sold: 52 },
  { product: 'Älv down vest', range: 'Outerwear', price: 1995, sold: 64 },
  { product: 'Dis mid layer', range: 'Layers', price: 895, sold: 156 },
];

export default function Example() {
  return (
    <ScatterGraph
      label="Price and units sold"
      data={products}
      x="price"
      y="sold"
      index="product"
      group="range"
      xLabel="Price, SEK"
      yLabel="Units sold"
    />
  );
}
