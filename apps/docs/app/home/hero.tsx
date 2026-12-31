import { ChevronRightIcon, HouseIcon } from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '@snitt-ui/react/avatar';
import { cn } from '@snitt-ui/react/lib/utils';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { createTheme, themeColors } from '@snitt-ui/react/theme';
import { DEFAULT_DIALS } from '../lib/theme-dials.ts';
import { ColourPicker } from './colour.tsx';
import { Desk } from './desk.tsx';
import { WatchLink } from './film.tsx';
import { Hand, useHand, type Move } from './hand.tsx';
import { Horizon } from './horizon.tsx';
import type { HomeProps } from './page.tsx';
import { Start } from './start.tsx';

const COLOURS = [
  { name: 'Cobalt', value: DEFAULT_DIALS.brand },
  { name: 'Lingon', value: '#c0123c' },
  { name: 'Ember', value: '#d2500a' },
  { name: 'Sun', value: '#facc15' },
  { name: 'Spruce', value: '#0f766e' },
  { name: 'Heather', value: '#8b3fd1' },
];

/** What the hand shows, in this order. */
const TOUR: Move[] = [
  { press: '.hm-desk [data-slot="segmented-control-item"]:nth-of-type(2) button', rest: 1200 },
  { press: '[data-pack="1041"]', rest: 1500 },
  { press: '[data-order]', rest: 1500 },
  { press: '[aria-label="Ember"]', rest: 1700 },
  { press: '[aria-label="Spruce"]', rest: 1200 },
];

/** A small shop, made of components, in a window that lies back until you scroll. */
function Shop() {
  const [stage, hand] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const [brand, setBrand] = useState(DEFAULT_DIALS.brand);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const colours = useMemo(() => themeColors(createTheme({ brand }), mode), [brand, mode]);
  useHand(stage, hand, TOUR);
  return (
    <div className="hm-view">
      <div ref={stage} className={cn('hm-window', mode)} style={colours as CSSProperties}>
        <div className="hm-tools">
          <div className="hm-tool">
            <span className="hm-lights" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="hm-place">
              <HouseIcon aria-hidden="true" className="size-3.5" />
              Nordlund & Co
            </span>
          </div>
          <div className="hm-tool hm-tool-mode">
            <SegmentedControl size="sm" aria-label="Light or dark" value={mode} onValueChange={(value) => setMode(value as typeof mode)}>
              <SegmentedControlItem value="light">Light</SegmentedControlItem>
              <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
            </SegmentedControl>
          </div>
          <div className="hm-tool">
            <ColourPicker name="shop-colour" label="Colour of the shop" colours={COLOURS} value={brand} onPick={setBrand} />
            <Avatar name="Maja Lindqvist" size="sm" />
          </div>
        </div>
        <div className="hm-greeting">
          <p>Good morning, Maja</p>
          <span>Wednesday 10 June</span>
          <span>PostNord leaves at 14:00</span>
        </div>
        <Desk />
        <Hand ref={hand} />
      </div>
    </div>
  );
}

export function Hero({ version, components, blocks }: Pick<HomeProps, 'version' | 'components' | 'blocks'>) {
  return (
    <section className="hm-hero" data-tone="dark" aria-labelledby="hero">
      <Horizon top={0.43} tall={420} />
      <i className="hm-daylight" data-tone="light" />
      <div className="hm-wide">
        <a href="#checked" className="hm-news">
          Version {version}, see what is checked
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </a>
        <div className="hm-head">
          <h1 id="hero">React components cut from one block</h1>
          <div>
            <p>
              {components} components and {blocks} finished screens that already look like one product. Give them your colour, copy the code or install it, and get
              on with what you are making.
            </p>
            <Start>
              <WatchLink />
            </Start>
            <p className="hm-small">Free under the MIT licence. For React 19.2, with Tailwind or without.</p>
          </div>
        </div>
        <Shop />
      </div>
    </section>
  );
}
