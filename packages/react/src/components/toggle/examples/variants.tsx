import { BellIcon } from 'lucide-react';
import { Toggle, type ToggleVariant } from '@snitt-ui/react/toggle';

const variants: { variant: ToggleVariant; label: string }[] = [
  { variant: 'solid', label: 'Solid' },
  { variant: 'primary', label: 'Primary' },
  { variant: 'outline', label: 'Outline' },
];

export default function ToggleVariants() {
  return (
    <div className="grid gap-3">
      {variants.map(({ variant, label }) => (
        <div key={variant} className="flex flex-wrap items-center gap-3">
          <Toggle variant={variant}>
            <BellIcon aria-hidden="true" />
            {label} off
          </Toggle>
          <Toggle variant={variant} defaultPressed>
            <BellIcon aria-hidden="true" />
            {label} on
          </Toggle>
          <Toggle variant={variant} disabled>
            {label} disabled
          </Toggle>
        </div>
      ))}
    </div>
  );
}
