import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@snitt-ui/react/chart';
import * as Recharts from 'recharts';

const returns = [
  { month: 'March', returned: 41, exchanged: 22 },
  { month: 'April', returned: 36, exchanged: 27 },
  { month: 'May', returned: 52, exchanged: 31 },
  { month: 'June', returned: 33, exchanged: 38 },
];

const config = {
  returned: { label: 'Returned', color: 'var(--chart-1)' },
  exchanged: { label: 'Exchanged', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export default function Example() {
  return (
    <ChartContainer config={config} className="min-h-48">
      <Recharts.ComposedChart data={returns} accessibilityLayer title="Returns and exchanges per month">
        <Recharts.CartesianGrid vertical={false} />
        <Recharts.XAxis dataKey="month" tickLine={false} axisLine={false} />
        <Recharts.YAxis width={32} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Recharts.Bar dataKey="returned" fill="var(--color-returned)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        <Recharts.Line dataKey="exchanged" stroke="var(--color-exchanged)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </Recharts.ComposedChart>
    </ChartContainer>
  );
}
