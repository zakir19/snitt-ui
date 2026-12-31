'use client';

import { DryRun } from '@snitt-ui/react/dry-run';

const changes = [
  { id: 'fjell', name: 'Fjell trousers', before: 1195, after: 995 },
  { id: 'tarn', name: 'Tarn jacket', before: 2495, after: 1995 },
  { id: 'skog', name: 'Skog boots', before: 1895, after: 1595 },
  { id: 'myr', name: 'Myr hat', before: 349, after: 295 },
  { id: 'isen', name: 'Isen down jacket', before: 3995, after: 1295, flag: 'Below what you pay for it' },
  { id: 'kall', name: 'Kall mittens', before: 495, after: 395 },
  { id: 'sund', name: 'Sund rain trousers', before: 895, after: 745 },
  { id: 'dal', name: 'Dal wool sweater', before: 1295, after: 1095 },
];

export default function DryRunPrices() {
  return (
    <DryRun
      className="max-w-md"
      title="Spring sale"
      changes={changes}
      format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
      limit={5}
      labels={{
        apply: { one: 'Change {count} price', other: 'Change {count} prices' },
        applied: { one: '{count} price changed', other: '{count} prices changed' },
      }}
    />
  );
}
