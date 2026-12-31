import { CheckIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { cn } from '@snitt-ui/react/lib/utils';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Slider } from '@snitt-ui/react/slider';
import { Switch } from '@snitt-ui/react/switch';
import { contrast, createTheme, themeToCss, type ColorToken, type Theme, type ThemeMode } from '@snitt-ui/react/theme';
import { DEFAULT_DIALS, resetDials, setDials, useDials, type Dials } from '../lib/theme-dials.ts';
import { ColourPicker } from './colour.tsx';
import { Head } from './head.tsx';

const HARD = [
  { name: 'Lemon', value: '#fff100' },
  { name: 'Mint', value: '#b6f2cf' },
  { name: 'Pale rose', value: '#ffb3c7' },
  { name: 'Hot pink', value: '#ff2d95' },
  { name: 'Midnight', value: '#0b1030' },
  { name: 'Black', value: '#000000' },
];

/** What has to be readable or visible on what, and the ratio WCAG asks for. */
const PAIRS: { name: string; on: ColorToken; front: ColorToken; needs: number }[] = [
  { name: 'Text on a card', front: 'foreground', on: 'card', needs: 4.5 },
  { name: 'Quiet text on the page', front: 'muted-foreground', on: 'background', needs: 4.5 },
  { name: 'Words on the main button', front: 'primary-foreground', on: 'primary', needs: 4.5 },
  { name: 'Coloured text on its tint', front: 'primary-ink', on: 'primary-soft', needs: 4.5 },
  { name: 'Edge of a field', front: 'input', on: 'background', needs: 3 },
  { name: 'Focus ring', front: 'ring', on: 'background', needs: 3 },
];

/** Rounded down, so that it never claims more than there is. */
const write = (ratio: number): string => (Math.floor(ratio * 10) / 10).toFixed(1);

function Sample({ mode }: { mode: ThemeMode }) {
  const [isOn, setIsOn] = useState(true);
  return (
    <div className={cn('hm-sample', mode)}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{mode === 'light' ? 'Light' : 'Dark'}</p>
        <Badge tone="primary" variant="soft">
          In stock
        </Badge>
      </div>
      <Field>
        <FieldLabel>Name on the parcel</FieldLabel>
        <Input defaultValue="Noor Haddad" autoComplete="off" />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel>Wrap it as a gift</FieldLabel>
        <Switch checked={isOn} onCheckedChange={setIsOn} />
      </Field>
      <div className="flex gap-2">
        <Button className="flex-1">Save</Button>
        <Button variant="outline" className="flex-1">
          Not now
        </Button>
      </div>
    </div>
  );
}

function Ratios({ theme }: { theme: Theme }) {
  return (
    <table className="hm-ratios">
      <caption className="sr-only">Contrast of this theme, worked out just now</caption>
      <thead>
        <tr>
          <th scope="col">Contrast, worked out just now</th>
          <th scope="col">Needs</th>
          <th scope="col">Light</th>
          <th scope="col">Dark</th>
        </tr>
      </thead>
      <tbody>
        {PAIRS.map(({ name, front, on, needs }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{needs}</td>
            {(['light', 'dark'] as const).map((mode) => {
              const ratio = contrast(theme.colors[mode][front], theme.colors[mode][on]);
              return (
                <td key={mode} data-pass={ratio >= needs || undefined}>
                  {ratio >= needs ? <CheckIcon aria-hidden="true" /> : null}
                  {write(ratio)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** One colour in, a theme out, and the proof next to it. */
export function ThemeEngine() {
  const dials = useDials();
  const theme = useMemo(() => createTheme(dials), [dials]);
  const isChanged = Object.entries(DEFAULT_DIALS).some(([key, value]) => dials[key as keyof Dials] !== value);
  return (
    <section className="hm-section hm-theme" data-tone="dark" aria-labelledby="theme">
      <i className="hm-limb" aria-hidden="true" />
      <div className="hm-wide dark">
        <Head id="theme" title={<>Bring the colour that breaks everything else</>}>
          Most themes fall over at the first yellow. This one moves every shade until it can be read on every surface it is used on, in light and in dark. Our
          tests do that for 1,260 colours. Try yours.
        </Head>
        <div className="hm-engine">
          <div className="hm-engine-dials">
            <div className="grid gap-2.5">
              <p className="hm-label">Hard ones to start with</p>
              <ColourPicker name="hard-colour" label="Your colour" colours={HARD} value={dials.brand} onPick={(brand) => setDials({ brand })} />
            </div>
            <div className="grid gap-3">
              <p className="hm-label">
                Corners <span>{dials.radius} px</span>
              </p>
              <Slider aria-label="Corners" min={0} max={20} value={dials.radius} onValueChange={(value) => setDials({ radius: value as number })} />
            </div>
            <div className="grid gap-3">
              <p className="hm-label">
                Cut <span>{dials.cut} px</span>
              </p>
              <Slider aria-label="Cut" min={0} max={6} value={dials.cut} onValueChange={(value) => setDials({ cut: value as number })} />
            </div>
            <div className="grid gap-2.5">
              <p className="hm-label">Density</p>
              <SegmentedControl aria-label="Density" value={dials.density} onValueChange={(value) => setDials({ density: value as Dials['density'] })}>
                <SegmentedControlItem value="compact">Tight</SegmentedControlItem>
                <SegmentedControlItem value="default">Normal</SegmentedControlItem>
                <SegmentedControlItem value="roomy">Roomy</SegmentedControlItem>
              </SegmentedControl>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <CopyButton value={themeToCss(theme)}>Copy this theme</CopyButton>
              <Button variant="ghost" disabled={!isChanged} focusableWhenDisabled onClick={resetDials}>
                Reset
              </Button>
            </div>
          </div>
          <div className="hm-samples">
            <Sample mode="light" />
            <Sample mode="dark" />
          </div>
          <Ratios theme={theme} />
        </div>
      </div>
    </section>
  );
}
