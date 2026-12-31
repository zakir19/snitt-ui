import { Badge, BadgeDot, type BadgeTone } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const steps: { label: string; tone: BadgeTone }[] = [
  { label: 'Paid', tone: 'info' },
  { label: 'Packed', tone: 'primary' },
  { label: 'Waiting for pickup', tone: 'warning' },
  { label: 'Delivered', tone: 'success' },
];

export default function BadgeAdvance() {
  const [index, setIndex] = useState(0);
  const step = steps[index % steps.length]!;
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        Order 1042
        <Badge tone={step.tone}>
          <BadgeDot />
          {step.label}
        </Badge>
      </p>
      <Button variant="outline" size="sm" onClick={() => setIndex(index + 1)}>
        Move to next step
      </Button>
    </div>
  );
}
