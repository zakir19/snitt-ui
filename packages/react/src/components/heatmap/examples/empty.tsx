import { CalendarHeatmap } from '@snitt-ui/react/heatmap';

export default function HeatmapEmpty() {
  return <CalendarHeatmap label="Returns per day" data={[]} />;
}
