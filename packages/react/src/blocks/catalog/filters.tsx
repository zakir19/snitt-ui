'use client';

import { Checkbox, CheckboxGroup } from '@snitt-ui/react/checkbox';
import { Field, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { Slider, SliderLabel, SliderValue } from '@snitt-ui/react/slider';
import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';
import { COLOURS, PRICES, SIZES, type Filters } from './data.ts';

/** The same controls stand beside the list on a wide screen and in a drawer on a phone. */
export function FilterControls({ filters, onChange }: { filters: Filters; onChange: (next: Filters) => void }) {
  return (
    <div className="grid gap-7">
      <Slider
        value={filters.price}
        onValueChange={(price) => onChange({ ...filters, price: price as [number, number] })}
        min={PRICES[0]}
        max={PRICES[1]}
        step={100}
        largeStep={500}
        minStepsBetweenValues={1}
        thumbLabels={['Lowest price', 'Highest price']}
        format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
      >
        <SliderLabel>Price</SliderLabel>
        <SliderValue />
      </Slider>

      <FieldSet>
        <FieldLegend className="text-sm">Colour</FieldLegend>
        <CheckboxGroup value={filters.colours} onValueChange={(colours) => onChange({ ...filters, colours })}>
          {COLOURS.map((colour) => (
            <Field key={colour.id} orientation="inline">
              <Checkbox value={colour.id} />
              <FieldLabel className="flex items-center gap-2 font-normal">
                <span aria-hidden="true" className="size-4 rounded-full border border-transparent forced-color-adjust-none" style={{ backgroundColor: colour.paint }} />
                {colour.name}
              </FieldLabel>
            </Field>
          ))}
        </CheckboxGroup>
      </FieldSet>

      <div className="grid gap-2">
        <p aria-hidden="true" className="text-sm font-medium">
          Size
        </p>
        <ToggleGroup
          aria-label="Size"
          multiple
          className="w-full"
          value={filters.sizes}
          onValueChange={(sizes) => onChange({ ...filters, sizes })}
        >
          {SIZES.map((size) => (
            <ToggleGroupItem key={size} value={size} className="flex-1 px-1">
              {size}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}
