import { CalendarHeatmap } from '@snitt-ui/react/heatmap';
import { addDays, dayOfWeek } from '@snitt-ui/react/lib/dates';

// Half a year of orders, busier towards the weekend and growing into June.
const orders = Array.from({ length: 182 }, (_, index) => {
  const date = addDays('2026-01-01', index);
  const weekend = dayOfWeek(date, 'sv-SE') > 4 ? 6 : 0;
  return { date, value: Math.max(0, ((index * 37) % 11) + weekend + Math.floor(index / 30) - 3) };
});

export default function HeatmapBasic() {
  return (
    <CalendarHeatmap
      label="Orders per day"
      data={orders}
      formatValue={(value) => (value === 1 ? '1 order' : `${value} orders`)}
    />
  );
}
