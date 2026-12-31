import { BarGraph } from '@snitt-ui/react/chart';

const products = [
  { product: 'Fjäll shell jacket', revenue: 248000 },
  { product: 'Myr rain trousers', revenue: 176500 },
  { product: 'Lin wool base layer', revenue: 141200 },
  { product: 'Sten hiking boots', revenue: 118900 },
  { product: 'Vind fleece', revenue: 86400 },
];

export default function Example() {
  return (
    <BarGraph
      horizontal
      label="Revenue per product in June"
      data={products}
      index="product"
      series={[{ key: 'revenue', label: 'Revenue' }]}
      format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
      height={200}
    />
  );
}
