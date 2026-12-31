'use client';

import { Autonomy, type AutonomyValue } from '@snitt-ui/react/autonomy';
import { useState } from 'react';

const actions = [
  { id: 'read', title: 'Read orders and customers' },
  { id: 'draft', title: 'Draft replies' },
  { id: 'send', title: 'Send emails' },
  { id: 'refund', title: 'Refund orders', description: 'Up to 500 kr' },
  { id: 'price', title: 'Change prices' },
  { id: 'delete', title: 'Delete customers' },
];

export default function AutonomyBasic() {
  const [value, setValue] = useState<AutonomyValue>({ alone: ['read', 'draft'], ask: ['send', 'refund', 'price'], never: ['delete'] });
  return <Autonomy aria-label="What the shop agent may do" className="max-w-sm" actions={actions} value={value} onValueChange={setValue} />;
}
