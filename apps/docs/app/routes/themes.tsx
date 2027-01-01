import { CheckIcon, XIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CodeBlock, type CodeToken } from '@snitt-ui/react/code-block';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { Button } from '@snitt-ui/react/button';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Slider } from '@snitt-ui/react/slider';
import { Switch } from '@snitt-ui/react/switch';
import { contrast, createTheme, parseColor, themeToCss, toHex, type ColorToken, type ThemeMode } from '@snitt-ui/react/theme';
import { cn } from '@snitt-ui/react/lib/utils';
import { DEFAULT_DIALS, resetDials, setDials, useDials, type Dials } from '../lib/theme-dials.ts';
import { pageMeta } from '../lib/meta.ts';
import { PreviewBoard } from '../ui/preview-board.tsx';
import { BrandPicker } from '../ui/theme-dials.tsx';

export const meta = () =>
  pageMeta({
    title: 'Theme generator for React and shadcn/ui tokens',
    description: 'Pick your brand colour and get a light and a dark theme as CSS, with contrast that holds on every surface. For Snitt, with the token names of shadcn/ui.',
    trail: [['Themes', '/themes']],
  });

function isColour(text: string): boolean {
  try {
    parseColor(text);
    return true;
  } catch {
    return false;
  }
}

function OwnColour({ dials }: { dials: Dials }) {
  const hex = toHex(parseColor(dials.brand));
  const [text, setText] = useState<string>();
  const wrong = text !== undefined && text.trim() !== '' && !isColour(text);
  return (
    <Field invalid={wrong}>
      <FieldLabel>Your colour</FieldLabel>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label="Pick a colour"
          value={hex}
          onChange={(event) => {
            setText(undefined);
            setDials({ brand: event.target.value });
          }}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-1 sn-focus [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <Input
          value={text ?? hex}
          spellCheck={false}
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            if (isColour(value)) setDials({ brand: value });
          }}
          onBlur={() => setText(undefined)}
        />
      </div>
      <FieldDescription>{wrong ? 'Write a hex value or an rgb, hsl or oklch colour.' : 'Hex, rgb, hsl or oklch.'}</FieldDescription>
    </Field>
  );
}

const PAIRS: { name: string; text: ColorToken; on: ColorToken; needs: number }[] = [
  { name: 'Text on the page', text: 'foreground', on: 'background', needs: 4.5 },
  { name: 'Quiet text on the page', text: 'muted-foreground', on: 'background', needs: 4.5 },
  { name: 'Text on the main button', text: 'primary-foreground', on: 'primary', needs: 4.5 },
  { name: 'Brand coloured text on a card', text: 'primary-ink', on: 'card', needs: 4.5 },
  { name: 'Error text on its fill', text: 'destructive-ink', on: 'destructive-soft', needs: 4.5 },
  { name: 'Edge of a field', text: 'input', on: 'background', needs: 3 },
  { name: 'Focus ring', text: 'ring', on: 'background', needs: 3 },
];

function ContrastList({ dials }: { dials: Dials }) {
  const { colors } = useMemo(() => createTheme(dials), [dials]);
  const modes: ThemeMode[] = ['light', 'dark'];
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-start text-muted-foreground">
          <th scope="col" className="pb-2 text-start font-medium">
            Pair
          </th>
          <th scope="col" className="pb-2 text-end font-medium">
            Light
          </th>
          <th scope="col" className="pb-2 text-end font-medium">
            Dark
          </th>
        </tr>
      </thead>
      <tbody>
        {PAIRS.map(({ name, text, on, needs }) => (
          <tr key={name}>
            <th scope="row" className="py-1.5 text-start font-normal">
              {name}
            </th>
            {modes.map((mode) => {
              const ratio = contrast(colors[mode][text], colors[mode][on]);
              const passes = ratio >= needs;
              const Icon = passes ? CheckIcon : XIcon;
              return (
                <td key={mode} className="py-1.5 ps-4 text-end tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    {ratio.toFixed(1)}
                    <Icon aria-label={passes ? 'passes' : 'too low'} className={cn('size-4', passes ? 'text-success-ink' : 'text-destructive-ink')} />
                  </span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Setting({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <p className="flex justify-between text-sm font-medium">
        {label}
        <span className="font-normal text-muted-foreground tabular-nums">{value}</span>
      </p>
      {children}
    </div>
  );
}

const NEUTRALS = [
  ['cool', 'Cool'],
  ['warm', 'Warm'],
  ['brand', 'Brand'],
  ['none', 'Pure'],
] as const;

/** Enough for a list of variables, without sending a highlighter to the browser. */
const highlightCss = (code: string): CodeToken[][] =>
  code.split('\n').map((line) => {
    const [, start = '', name = '', rest = ''] = /^(\s*)([\w-]+)(:.*)$/.exec(line) ?? [];
    if (!name) return [{ text: line, kind: 'tag' }];
    return [{ text: start }, { text: name, kind: 'attribute' }, { text: rest.slice(0, 1), kind: 'punctuation' }, { text: rest.slice(1) }];
  });

export default function ThemesPage() {
  const dials = useDials();
  const css = useMemo(() => themeToCss(createTheme(dials)), [dials]);
  const changed = (Object.keys(DEFAULT_DIALS) as (keyof Dials)[]).filter((key) => dials[key] !== DEFAULT_DIALS[key]);
  const given = changed.length ? changed : (['brand'] as const);
  const code = `import { createTheme, themeToCss } from '@snitt-ui/react/theme';

const css = themeToCss(
  createTheme({ ${given.map((key) => `${key}: ${JSON.stringify(key === 'brand' ? toHex(parseColor(dials.brand)) : dials[key]).replaceAll('"', "'")}`).join(', ')} }),
);`;

  return (
    <main id="content" className="mx-auto max-w-[96rem] px-3 pt-12 sm:px-5 lg:pt-16">
      <header className="grid gap-4 px-2 pb-10 sm:px-3">
        <h1 className="max-w-3xl text-5xl font-semibold tracking-tight sm:text-6xl">One colour makes a theme</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
          Pick yours. Everything on this site follows, and every colour is moved until it can be read.
        </p>
      </header>

      <div className="grid page-cut lg:grid-cols-[22rem_minmax(0,1fr)]">
        <section aria-label="Settings" className="page-piece grid content-start gap-7 rounded-t-3xl p-6 lg:rounded-se-lg lg:rounded-es-3xl">
          <BrandPicker dials={dials} />
          <OwnColour dials={dials} />
          <Setting label="Greys" value="">
            <SegmentedControl
              aria-label="Greys"
              className="w-full"
              value={String(dials.neutral)}
              onValueChange={(value) => setDials({ neutral: value as Dials['neutral'] })}
            >
              {NEUTRALS.map(([value, name]) => (
                <SegmentedControlItem key={value} value={value}>
                  {name}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Setting>
          <Setting label="Corners" value={`${dials.radius} px`}>
            <Slider aria-label="Corners" min={0} max={20} value={dials.radius} onValueChange={(value) => setDials({ radius: value as number })} />
          </Setting>
          <Setting label="Cut" value={`${dials.cut} px`}>
            <Slider aria-label="Cut" min={0} max={6} value={dials.cut} onValueChange={(value) => setDials({ cut: value as number })} />
          </Setting>
          <Setting label="Density" value="">
            <SegmentedControl
              aria-label="Density"
              className="w-full"
              value={dials.density}
              onValueChange={(value) => setDials({ density: value as Dials['density'] })}
            >
              <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
              <SegmentedControlItem value="default">Normal</SegmentedControlItem>
              <SegmentedControlItem value="roomy">Roomy</SegmentedControlItem>
            </SegmentedControl>
          </Setting>
          <Field orientation="horizontal">
            <FieldLabel>High contrast</FieldLabel>
            <FieldDescription>Text at 7:1 or more.</FieldDescription>
            <Switch checked={dials.contrast === 'high'} onCheckedChange={(checked) => setDials({ contrast: checked ? 'high' : 'standard' })} />
          </Field>
          <Button variant="outline" disabled={!changed.length} onClick={resetDials} className="w-fit">
            Back to the default
          </Button>
        </section>
        <section aria-label="Preview" className="min-w-0">
          <PreviewBoard className="h-full" />
        </section>
      </div>

      <div className="mt-20 grid gap-x-12 gap-y-14 px-2 sm:px-3 lg:grid-cols-2">
        <section aria-labelledby="take" className="grid min-w-0 content-start gap-5">
          <h2 id="take" className="text-3xl font-semibold tracking-tight">
            Take it with you
          </h2>
          <p className="max-w-prose text-pretty text-muted-foreground">
            Paste the CSS after <code className="font-mono text-sm">snitt.css</code>, or make it in code when the colour comes from somewhere else, such as the
            settings of a customer.
          </p>
          <CodeBlock code={css} highlight={highlightCss} language="css" filename="theme.css" maxLines={14} />
          <CodeBlock code={code} language="ts" filename="theme.ts" />
        </section>
        <section aria-labelledby="contrast" className="grid content-start gap-5">
          <h2 id="contrast" className="text-3xl font-semibold tracking-tight">
            Contrast, worked out
          </h2>
          <p className="max-w-prose text-pretty text-muted-foreground">
            Text needs 4.5 and an edge needs 3. The theme starts from your colour and moves it only as far as it has to. Try a yellow.
          </p>
          <ContrastList dials={dials} />
        </section>
      </div>
    </main>
  );
}
