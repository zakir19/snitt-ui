import { DonutGraph } from '@snitt-ui/react/chart';

const stock = [
  { category: 'Jackets', units: 1240 },
  { category: 'Trousers', units: 860 },
  { category: 'Base layers', units: 710 },
  { category: 'Boots', units: 390 },
  { category: 'Accessories', units: 280 },
];

export default function Example() {
  return (
    <div className="mx-auto max-w-sm">
      <DonutGraph label="Stock by category" data={stock} index="category" value="units" totalLabel="units" />
    </div>
  );
}
