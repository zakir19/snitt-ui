'use client';

import { DryRun } from '@snitt-ui/react/dry-run';

const changes = [
  { id: '10482', name: 'Order 10482', before: 'Waiting', after: 'Sent' },
  { id: '10485', name: 'Order 10485', before: 'Waiting', after: 'Sent' },
  { id: '10479', name: 'Order 10479', before: 'Waiting', after: 'Cancelled', flag: 'Aksel Berg has paid for it' },
];

export default function DryRunWords() {
  // Your own call. The button waits until it is done.
  const save = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));
  return (
    <DryRun
      className="max-w-md"
      title="Clearing the waiting list"
      changes={changes}
      defaultValue={['10482', '10485']}
      onApply={save}
      labels={{ apply: { one: 'Change {count} order', other: 'Change {count} orders' }, applied: { one: '{count} order changed', other: '{count} orders changed' } }}
    />
  );
}
