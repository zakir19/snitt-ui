import { useState } from 'react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

const LINES = {
  short: ['Fjäll shell jacket, size M'],
  full: [
    'Fjäll shell jacket, size M',
    'Three-layer fabric, taped seams',
    'Two chest pockets that clear a harness',
    'Made in Borås, repaired for free',
  ],
};

export default function AutoHeightBasic() {
  const [detail, setDetail] = useState<keyof typeof LINES>('short');
  return (
    <div className="grid max-w-sm gap-3">
      <SegmentedControl
        size="sm"
        value={detail}
        onValueChange={(next) => setDetail(next as keyof typeof LINES)}
        aria-label="Detail"
      >
        <SegmentedControlItem value="short">Short</SegmentedControlItem>
        <SegmentedControlItem value="full">Full</SegmentedControlItem>
      </SegmentedControl>
      <div className="rounded-xl bg-card">
        <AutoHeight>
          <ul className="grid gap-1.5 p-4 text-sm">
            {LINES[detail].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </AutoHeight>
      </div>
    </div>
  );
}
