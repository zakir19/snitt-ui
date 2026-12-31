import { Button } from '@snitt-ui/react/button';
import { Meter, MeterLabel, MeterValue, type MeterThreshold } from '@snitt-ui/react/meter';
import { useState } from 'react';

const LEVELS: MeterThreshold[] = [
  { from: 75, tone: 'warning', text: 'Almost full' },
  { from: 95, tone: 'destructive', text: 'Full. Remove some photos to add more.' },
];

export default function MeterBasic() {
  const [used, setUsed] = useState(62);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Meter value={used} thresholds={LEVELS}>
        <MeterLabel>Photo storage</MeterLabel>
        <MeterValue />
      </Meter>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setUsed(Math.min(100, used + 18))}>
          Add photos
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setUsed(Math.max(0, used - 18))}>
          Remove photos
        </Button>
      </div>
    </div>
  );
}
