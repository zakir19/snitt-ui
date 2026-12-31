import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Gauge } from '@snitt-ui/react/gauge';

const readings = [17, 9, 24, 31, 19];

export default function GaugeLive() {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      <Gauge
        label="Warehouse temperature"
        value={readings[index % readings.length] ?? 17}
        max={40}
        format={{ style: 'unit', unit: 'celsius' }}
        thresholds={[
          { from: 0, label: 'Too cold', tone: 'info' },
          { from: 14, label: 'Good', tone: 'success' },
          { from: 22, label: 'Warm', tone: 'warning' },
          { from: 28, label: 'Too hot', tone: 'destructive' },
        ]}
      />
      <Button variant="secondary" onClick={() => setIndex((current) => current + 1)}>
        Read the sensor
      </Button>
    </div>
  );
}
