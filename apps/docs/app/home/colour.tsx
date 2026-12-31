import { CheckIcon, PipetteIcon } from 'lucide-react';
import { cn } from '@snitt-ui/react/lib/utils';
import { parseColor, toHex } from '@snitt-ui/react/theme';

export interface Colour {
  name: string;
  value: string;
}

export interface ColourPickerProps {
  /** Of the group of radio buttons. */
  name: string;
  label: string;
  colours: Colour[];
  value: string;
  onPick: (value: string) => void;
  className?: string;
}

/** A few colours as parts of one block, and a last part for any other. */
export function ColourPicker({ name, label, colours, value: brand, onPick, className }: ColourPickerProps) {
  const isOwn = !colours.some(({ value }) => value === brand);
  return (
    <div role="radiogroup" aria-label={label} className={cn('sn-cut-x', className)}>
      {colours.map((colour) => (
        <label key={colour.name} className="hm-colour sn-press" title={colour.name} style={{ backgroundColor: colour.value }}>
          <input type="radio" name={name} aria-label={colour.name} checked={colour.value === brand} onChange={() => onPick(colour.value)} />
          {colour.value === brand ? <CheckIcon aria-hidden="true" className={cn('size-3.5', parseColor(colour.value).l > 0.7 ? 'text-black' : 'text-white')} /> : null}
        </label>
      ))}
      <label className="hm-colour hm-colour-own sn-press" title="Any other colour" data-own={isOwn || undefined}>
        <PipetteIcon aria-hidden="true" className="size-3.5" />
        <input type="color" aria-label="Any other colour" value={toHex(parseColor(brand))} onChange={(event) => onPick(event.currentTarget.value)} />
      </label>
    </div>
  );
}
