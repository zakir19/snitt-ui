'use client';

import { Button } from '@snitt-ui/react/button';
import { ContextMeter } from '@snitt-ui/react/context-meter';
import { useState } from 'react';

export default function ContextMeterFull() {
  const [used, setUsed] = useState(150000);
  return (
    <div className="flex items-center gap-3">
      <ContextMeter used={used} limit={200000} />
      <Button variant="outline" size="sm" onClick={() => setUsed(used >= 200000 ? 40000 : used + 20000)}>
        Send a long message
      </Button>
    </div>
  );
}
