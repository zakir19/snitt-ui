import { LineGraph } from '@snitt-ui/react/chart';

const sales = [
  { month: '2026-01', stores: 412000, online: 268000 },
  { month: '2026-02', stores: 388000, online: 301000 },
  { month: '2026-03', stores: 451000, online: 342000 },
  { month: '2026-04', stores: 502000, online: 355000 },
  { month: '2026-05', stores: 476000, online: 418000 },
  { month: '2026-06', stores: 561000, online: 447000 },
];

export default function Example() {
  return (
    <LineGraph
      label="Sales per month"
      data={sales}
      index="month"
      series={[
        { key: 'stores', label: 'Stores' },
        { key: 'online', label: 'Online' },
      ]}
      format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
    />
  );
}
