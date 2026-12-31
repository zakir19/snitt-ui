import { useState } from 'react';
import { Glider } from '@snitt-ui/react/glider';

const SECTIONS = ['Profile', 'Notifications', 'Shipping zones', 'Taxes and invoices'];

export default function GliderVertical() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <ul className="relative isolate grid w-60" onPointerLeave={() => setActive(null)}>
      {SECTIONS.map((section) => (
        <li key={section}>
          <button
            type="button"
            data-active={section === active || undefined}
            onPointerEnter={() => setActive(section)}
            onFocus={() => setActive(section)}
            onBlur={() => setActive(null)}
            className="sn-focus-inset relative w-full rounded-md px-3 py-2 text-start text-sm"
          >
            {section}
          </button>
        </li>
      ))}
      <Glider match="[data-active]" pace="quick" className="rounded-md bg-accent" />
    </ul>
  );
}
