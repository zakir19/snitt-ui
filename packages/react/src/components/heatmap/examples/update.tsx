import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Heatmap } from '@snitt-ui/react/heatmap';

const sizes = ['XS', 'S', 'M', 'L', 'XL'];
const jackets = ['Fjäll shell', 'Skog parka', 'Vind fleece'];
const stock = [
  [2, 7, 12, 9, 3],
  [0, 4, 8, 11, 6],
  [9, 14, 16, 12, 5],
];

export default function HeatmapUpdate() {
  const [sold, setSold] = useState(0);
  const cells = jackets.flatMap((row, y) =>
    sizes.map((column, x) => ({ row, column, value: Math.max(0, (stock[y]?.[x] ?? 0) - sold * ((x + y) % 3)) })),
  );
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Heatmap label="Jackets in stock by size" data={cells} max={16} formatValue={(value) => `${value} in stock`} className="w-full" />
      <Button variant="secondary" onClick={() => setSold((current) => (current + 2) % 8)}>
        Load the next day
      </Button>
    </div>
  );
}
