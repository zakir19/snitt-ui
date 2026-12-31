import { HouseIcon } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { Avatar } from '@snitt-ui/react/avatar';
import { cn } from '@snitt-ui/react/lib/utils';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { createTheme, DEFAULT_THEME, themeColors } from '@snitt-ui/react/theme';
import { ColourPicker } from '../../../apps/docs/app/home/colour.tsx';
import { Desk } from '../../../apps/docs/app/home/desk.tsx';
import { aim, boxIn, camera, middle, type Look } from './camera.ts';
import { INK } from './chain.ts';
import { hand, type Stop } from './hand.ts';
import { at, clamp, cue, ease, mix, share, type Scene } from './kit.ts';
import { PILL, SHOP } from './moves.ts';
import { caption, layer } from './words.ts';

/** When the camera has arrived somewhere, and how long it was on its way. */
const GOES = { control: [at(39.4), 0.64], sales: [at(40.6), 0.74], orders: [at(41.5), 0.7], product: [at(43.4), 0.76], all: [at(45.2), 0.85] } satisfies Record<string, [number, number]>;

/*
 * The shop from the home page, running. The hand presses what a visitor would press, and nothing
 * here is drawn for the film: the numbers roll, the row leaves and the colours change by themselves.
 */
export const CLOSE = at(50);
const COLOURS = [
  { name: 'Cobalt', value: DEFAULT_THEME.brand as string },
  { name: 'Lingon', value: '#c0123c' },
  { name: 'Ember', value: '#d2500a' },
  { name: 'Sun', value: '#facc15' },
  { name: 'Spruce', value: '#0f766e' },
  { name: 'Heather', value: '#8b3fd1' },
];

function Shop() {
  const [brand, setBrand] = useState(COLOURS[0]!.value);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const colours = useMemo(() => themeColors(createTheme({ brand }), mode), [brand, mode]);
  return (
    <div className={cn('hm-window', mode)} style={colours as CSSProperties}>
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
    </div>
  );
}

export function shop(top: CanvasRenderingContext2D): Scene & { layers: HTMLElement[] } {
  const sky = layer('layer sky');
  const holder = layer('layer');
  const stage = layer('hm shop', holder);
  // Paint that runs out from the colour that was picked, behind the window.
  const paint = [
    { beat: 45.5, name: 'Lingon', tone: '#c0123c' },
    { beat: 46, name: 'Ember', tone: '#e0570d' },
    { beat: 46.5, name: 'Sun', tone: '#facc15' },
    { beat: 47, name: 'Spruce', tone: '#0f766e' },
    { beat: 47.5, name: 'Heather', tone: '#8b3fd1' },
    { beat: 48.5, name: 'Dark', tone: '#0c0f18' },
  ].map((pot) => {
    const element = document.createElement('i');
    element.style.background = pot.tone;
    sky.append(element);
    return { ...pot, element, spot: undefined as [number, number] | undefined };
  });
  const pill = layer('pill pill-shop', holder);
  pill.textContent = 'Week';
  const words = caption('One colour makes the theme.', at(45.6), CLOSE - 0.02, 'caption under', holder);
  sky.style.visibility = holder.style.visibility = 'hidden';
  let root: Root | undefined;
  let looks: Look[] = [];

  const find = (selector: string): HTMLElement | null => stage.querySelector<HTMLElement>(selector);
  const item = (group: string, index: number): HTMLElement | null => stage.querySelectorAll<HTMLElement>(`[aria-label="${group}"] button`)[index] ?? null;
  const press = (target: () => HTMLElement | null, t: number, way: number, more: Partial<Stop> = {}): Stop => ({
    t,
    way,
    spot: () => middle(target()),
    act: () => {
      const element = target();
      element?.animate({ scale: ['1', '.95', '1'] }, { duration: 260, easing: 'ease-out' });
      element?.click();
    },
    ...more,
  });
  const colour = (name: string) => () => find(`[aria-label="${name}"]`);
  const point = hand(
    [
      press(() => item('Period', 1), at(39.5), 0.5),
      press(() => find('[data-pack="1042"]'), at(41.5), 0.6),
      press(() => find('[data-order]'), at(43.5), 0.6),
      press(colour('Lingon'), at(45.5), 0.62),
      press(colour('Ember'), at(46), 0.17, { gain: -2 }),
      press(colour('Sun'), at(46.5), 0.17, { gain: -2 }),
      press(colour('Spruce'), at(47), 0.17, { gain: -2 }),
      press(colour('Heather'), at(47.5), 0.17, { gain: -2 }),
      press(() => item('Light or dark', 1), at(48.5), 0.36),
    ],
    [1250, 1200],
    [1180, 1240],
    at(49.1),
  );
  cue(at(39.5) + 0.12, 'slide', { gain: -8 });
  [0, 1, 2, 3, 4, 5].forEach((n) => cue(at(39.5) + 0.12 + n * 0.055, 'tick', { gain: -11, pitch: 0.9 + n * 0.06 }));
  cue(at(41.5) + 0.62, 'slide', { gain: -8, pitch: 1.2 });
  cue(at(43.5) + 0.1, 'pop', { gain: -5 });
  cue(at(43.5) + 0.12, 'chime', { gain: -10 });
  [45.5, 46, 46.5, 47, 47.5].forEach((beat, n) => cue(at(beat) + 0.06, 'knock', { gain: -4, pitch: 0.8 + n * 0.12 }));
  cue(at(48.5) + 0.06, 'thud', { gain: -2 });

  return {
    layers: [sky, holder],
    from: SHOP - at(1),
    to: CLOSE + 0.05,
    live: true,
    async show(isOn) {
      sky.style.visibility = holder.style.visibility = 'hidden';
      if (!isOn) {
        words(-1);
        root?.unmount();
        stage.replaceChildren();
        return;
      }
      stage.style.transform = 'none';
      root = createRoot(stage);
      flushSync(() => root!.render(<Shop />));
      await window.clock.to(window.clock.now + 1, true);
      await window.clock.to(window.clock.now + 1, true);
      const week = boxIn(stage, item('Period', 0));
      const [control, sales, orders, product, desk] = ['[aria-label="Period"]', '.hm-part-sales', '.hm-part-orders', '.hm-part-product', '.hm-window'].map((selector) => boxIn(stage, find(selector)));
      const near = PILL.h / week.h;
      looks = [
        { t: 0, x: week.x, y: week.y, zoom: near },
        { t: GOES.control[0], way: GOES.control[1], x: control!.x + 20, y: control!.y + 34, zoom: 3.2, curve: ease.swing },
        { t: GOES.sales[0], way: GOES.sales[1], x: sales!.x, y: sales!.y + 14, zoom: 2.02, curve: ease.swing },
        { t: GOES.orders[0], way: GOES.orders[1], x: orders!.x, y: orders!.y - 40, zoom: 2.3, curve: ease.swing },
        { t: GOES.product[0], way: GOES.product[1], x: product!.x - 60, y: product!.y + 60, zoom: 2.1, curve: ease.swing },
        { t: GOES.all[0], way: GOES.all[1], x: desk!.w / 2, y: desk!.h / 2, zoom: Math.min(1500 / desk!.w, 850 / desk!.h) },
      ];
      if (location.hash === '#sizes') console.error(JSON.stringify({ week, sales, orders, product, desk, looks }));
    },
    draw(t) {
      const isOn = t >= SHOP;
      sky.style.visibility = isOn ? 'visible' : 'hidden';
      holder.style.visibility = isOn && t < CLOSE ? 'visible' : 'hidden';
      if (!isOn) return;
      const look = camera(t, looks);
      const wide = share(t, GOES.all[0] - GOES.all[1], GOES.all[1], ease.travel);
      aim(stage, { ...look, zoom: look.zoom * (1 + 0.012 * clamp((t - SHOP) / 3)) }, [960, mix(540, 474, wide)]);
      // The word from the sentence before is the chosen part here. For a moment both are drawn.
      const same = 1 - share(t, SHOP, 0.14, ease.linear);
      const box = item('Period', 0)?.getBoundingClientRect();
      if (box) Object.assign(pill.style, { visibility: same > 0 ? 'inherit' : 'hidden', opacity: String(same), width: `${box.width}px`, height: `${box.height}px`, left: `${box.left}px`, top: `${box.top}px`, borderRadius: `${box.height / 2}px`, fontSize: `${(PILL.font * box.height) / PILL.h}px`, color: '#fff', background: INK });
      for (const pot of paint) {
        const s = share(t, at(pot.beat) + 0.05, 0.42, ease.swing);
        if (s > 0) pot.spot ??= middle(pot.name === 'Dark' ? item('Light or dark', 1) : find(`[aria-label="${pot.name}"]`));
        else pot.spot = undefined;
        pot.element.style.visibility = s > 0 ? 'inherit' : 'hidden';
        if (pot.spot) pot.element.style.clipPath = `circle(${(s * 2000).toFixed(1)}px at ${pot.spot[0].toFixed(1)}px ${pot.spot[1].toFixed(1)}px)`;
      }
      words(t);
      // On yellow the words are ink, on everything darker they are white.
      const below = paint.filter(({ beat }) => t > at(beat) + 0.27).at(-1)?.tone;
      stage.parentElement!.style.color = !below || below === '#facc15' ? INK : '#fff';
      if (t < CLOSE) point(top, t);
    },
    blur: (t) => (t < SHOP ? 1 : Object.values(GOES).some(([there, way]) => t > there - way + 0.08 && t < there - 0.06) ? 8 : 2),
  };
}
