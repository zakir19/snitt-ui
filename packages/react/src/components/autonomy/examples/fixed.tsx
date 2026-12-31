'use client';

import { Autonomy } from '@snitt-ui/react/autonomy';

const actions = [
  { id: 'stock', title: 'Check the stock' },
  { id: 'reserve', title: 'Reserve products' },
  { id: 'order', title: 'Order from suppliers' },
  { id: 'pay', title: 'Pay invoices', description: 'Finance has to approve this', fixed: true },
];

export default function AutonomyFixed() {
  return (
    <Autonomy
      aria-label="What the stock agent may do"
      className="max-w-sm"
      actions={actions}
      defaultValue={{ alone: ['stock'], ask: ['reserve', 'order', 'pay'] }}
    />
  );
}
