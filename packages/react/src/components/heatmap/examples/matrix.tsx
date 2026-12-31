import { Heatmap } from '@snitt-ui/react/heatmap';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const hours = ['09', '11', '13', '15', '17'];
const counts = [
  [4, 9, 14, 11, 6],
  [3, 8, 12, 9, 5],
  [5, 11, 17, 13, 7],
  [6, 12, 15, 18, 9],
  [8, 16, 21, 14, null],
];

const cells = days.flatMap((row, y) => hours.map((column, x) => ({ row, column, value: counts[y]?.[x] ?? null })));

export default function HeatmapMatrix() {
  return (
    <Heatmap
      label="Store visits by weekday and hour"
      data={cells}
      formatValue={(value) => `${value} visits`}
      className="w-full max-w-md"
    />
  );
}
