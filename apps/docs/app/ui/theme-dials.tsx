import { toHex, parseColor } from '@snitt-ui/react/theme';
import { Button } from '@snitt-ui/react/button';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Slider } from '@snitt-ui/react/slider';
import { cn } from '@snitt-ui/react/lib/utils';
import { CheckIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { DEFAULT_DIALS, resetDials, setDials, useDials, type Dials } from '../lib/theme-dials.ts';

export const BRANDS = [
  { name: 'Cobalt', value: DEFAULT_DIALS.brand },
  { name: 'Spruce', value: '#0f766e' },
  { name: 'Moss', value: '#4d7c0f' },
  { name: 'Sun', value: '#facc15' },
  { name: 'Ember', value: '#c2410c' },
  { name: 'Lingon', value: '#be123c' },
  { name: 'Heather', value: '#7e22ce' },
  { name: 'Slate', value: '#334155' },
];

function Dial({ label, value, children, className }: { label: ReactNode; value?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <p className="flex items-baseline justify-between gap-3 text-sm font-medium">
        {label}
        {value ? <span className="font-normal text-muted-foreground tabular-nums">{value}</span> : null}
      </p>
      {children}
    </div>
  );
}

/** The brand colours to start from, as pieces of one block. */
export function BrandPicker({ dials }: { dials: Dials }) {
  const known = BRANDS.find((brand) => brand.value === dials.brand);
  return (
    <Dial label="Brand" value={known?.name ?? toHex(parseColor(dials.brand))}>
      <div role="radiogroup" aria-label="Brand colour" className="flex sn-cut-x">
        {BRANDS.map(({ name, value }) => (
          <label
            key={name}
            className="relative grid h-9 flex-1 rounded-lg cursor-pointer place-items-center text-white sn-press has-checked:sn-loose has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            style={{ backgroundColor: value }}
          >
            <input
              type="radio"
              name="brand"
              value={value}
              checked={value === dials.brand}
              onChange={() => setDials({ brand: value })}
              className="absolute inset-0 cursor-pointer appearance-none outline-none"
              aria-label={name}
            />
            {value === dials.brand ? <CheckIcon aria-hidden="true" className={cn('size-4', name === 'Sun' && 'text-black')} /> : null}
          </label>
        ))}
      </div>
    </Dial>
  );
}

/** Changes the theme of the whole site while you watch. */
export function ThemeDials({ className }: { className?: string }) {
  const dials = useDials();
  const id = useId();
  const changed = Object.entries(DEFAULT_DIALS).some(([key, value]) => dials[key as keyof Dials] !== value);

  return (
    <div className={cn('grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr_auto] lg:items-start', className)}>
      <BrandPicker dials={dials} />
      <Dial label="Corners" value={`${dials.radius} px`}>
        <Slider aria-label="Corners" min={0} max={20} value={dials.radius} onValueChange={(value) => setDials({ radius: value as number })} />
      </Dial>
      <Dial label="Cut" value={`${dials.cut} px`}>
        <Slider aria-label="Cut" min={0} max={6} value={dials.cut} onValueChange={(value) => setDials({ cut: value as number })} />
      </Dial>
      <Dial label={<span id={`${id}-density`}>Density</span>}>
        <SegmentedControl
          aria-labelledby={`${id}-density`}
          value={dials.density}
          onValueChange={(value) => setDials({ density: value as Dials['density'] })}
        >
          <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
          <SegmentedControlItem value="default">Normal</SegmentedControlItem>
          <SegmentedControlItem value="roomy">Roomy</SegmentedControlItem>
        </SegmentedControl>
      </Dial>
      <Button variant="ghost" disabled={!changed} onClick={resetDials} className="self-end">
        Reset
      </Button>
    </div>
  );
}
