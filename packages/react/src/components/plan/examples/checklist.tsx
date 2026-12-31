'use client';

import { Button } from '@snitt-ui/react/button';
import { Plan } from '@snitt-ui/react/plan';
import { useState } from 'react';

export default function PlanChecklist() {
  const [added, setAdded] = useState(false);
  return (
    <Plan
      className="w-full max-w-md"
      title="Set up your shop"
      steps={[
        { id: 'name', title: 'Name the shop', status: 'done' },
        {
          id: 'product',
          title: 'Add your first product',
          description: 'A name and a price are enough to start.',
          status: added ? 'done' : 'running',
          action: (
            <Button size="sm" onClick={() => setAdded(true)}>
              Add product
            </Button>
          ),
        },
        { id: 'pay', title: 'Connect payments', status: added ? 'running' : 'pending' },
        { id: 'ship', title: 'Choose a carrier', status: 'pending' },
      ]}
    />
  );
}
