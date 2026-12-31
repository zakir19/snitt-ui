import { AreaGraph, BarGraph } from '@snitt-ui/react/chart';

const visits = [
  { week: '2026-05-04', search: 4200, direct: 2100, email: 900 },
  { week: '2026-05-11', search: 4600, direct: 2300, email: 2100 },
  { week: '2026-05-18', search: 5100, direct: 2250, email: 1200 },
  { week: '2026-05-25', search: 4800, direct: 2600, email: 1100 },
  { week: '2026-06-01', search: 5600, direct: 2900, email: 2500 },
  { week: '2026-06-08', search: 6100, direct: 3100, email: 1500 },
];

const series = [
  { key: 'search', label: 'Search' },
  { key: 'direct', label: 'Direct' },
  { key: 'email', label: 'Newsletter' },
];

export default function Example() {
  return (
    <div className="grid gap-6">
      <BarGraph stacked label="Visits per week by source" data={visits} index="week" series={series} />
      <AreaGraph stacked label="Visits piled up by source" data={visits} index="week" series={series} />
    </div>
  );
}
