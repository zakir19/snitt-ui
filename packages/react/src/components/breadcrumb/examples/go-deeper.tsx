import { BreadcrumbTrail } from '@snitt-ui/react/breadcrumb';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const path = ['Files', 'Suppliers', 'Autumn order', 'Invoices', 'June'];

export default function BreadcrumbGoDeeper() {
  const [depth, setDepth] = useState(2);
  return (
    <div className="grid w-full max-w-lg gap-3">
      <BreadcrumbTrail items={path.slice(0, depth).map((label) => ({ label, href: '#files' }))} />
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={depth === path.length} focusableWhenDisabled onClick={() => setDepth(depth + 1)}>
          Open a folder
        </Button>
        <Button size="sm" variant="ghost" disabled={depth === 1} focusableWhenDisabled onClick={() => setDepth(depth - 1)}>
          Go up
        </Button>
      </div>
    </div>
  );
}
