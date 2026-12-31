'use client';

import { Button } from '@snitt-ui/react/button';
import { Plan, type PlanStatus } from '@snitt-ui/react/plan';
import { useState } from 'react';

const titles = ['Find unpaid invoices', 'Check what has been paid since', 'Write reminders', 'Ask you before sending'];

export default function PlanAgent() {
  const [at, setAt] = useState(1);
  const status = (index: number): PlanStatus => (index < at ? 'done' : index === at ? 'running' : 'pending');
  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <Plan
        className="w-full"
        title="Payment reminders"
        steps={titles.map((title, index) => ({ id: title, title, status: status(index) }))}
      />
      <Button variant="outline" size="sm" onClick={() => setAt((at + 1) % (titles.length + 1))}>
        Next step
      </Button>
    </div>
  );
}
