import { CalendarHeatmap } from '@snitt/react/heatmap';

export default function HeatmapEmpty() {
  return <CalendarHeatmap label="Returns per day" data={[]} />;
}
