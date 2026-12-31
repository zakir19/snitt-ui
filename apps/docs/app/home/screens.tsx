import { ArrowUpRightIcon, GlobeIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { BlockPreview, type PreviewWidth } from '../ui/block-preview.tsx';
import { Head } from './head.tsx';
import type { HomeProps } from './page.tsx';

const SCREENS = [
  { name: 'dashboard', title: 'Run the shop', text: 'Sales, orders to pack, stock running low and what changed today.' },
  { name: 'support-inbox', title: 'Answer people', text: 'A queue, a conversation and the customer side by side, with a reply ready to send.' },
  { name: 'product', title: 'Sell a jacket', text: 'Colours, sizes with live stock, and an add to cart that answers.' },
];

const GLOBE = Array.from({ length: 9 }, (_, index) => index - 4);

/** Whole screens in a browser of their own, so each has the width it was made for. */
export function Screens({ blocks }: Pick<HomeProps, 'blocks'>) {
  const stage = useRef<HTMLDivElement>(null);
  const isNear = useInView(stage, { margin: '300px', once: true });
  const isPhone = useMediaQuery('(max-width: 680px)');
  const [name, setName] = useState('dashboard');
  const [chosen, setWidth] = useState<PreviewWidth>('desktop');
  const { title } = SCREENS.find((screen) => screen.name === name)!;
  return (
    <section className="hm-section hm-screens" data-tone="dark" aria-labelledby="screens">
      <svg viewBox="0 0 800 800" aria-hidden="true" className="hm-globe">
        {GLOBE.map((line) => (
          <ellipse key={line} cx="400" cy="400" rx={Math.abs(line) * 96} ry="392" />
        ))}
        {GLOBE.map((line) => (
          <ellipse key={line} cx="400" cy={400 + line * 88} rx={Math.sqrt(1 - (line / 4.5) ** 2) * 392} ry={Math.sqrt(1 - (line / 4.5) ** 2) * 92} />
        ))}
      </svg>
      <div className="hm-wide">
        <Head id="screens" title={<>Start from a screen that already works</>}>
          There are {blocks} of them, made of the same components. The search finds, the filters filter and the forms answer. Copy one and change what you like.
        </Head>
        <div ref={stage} className="hm-browser dark">
          <div className="hm-browser-bar">
            <span className="hm-lights hm-lights-off" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="hm-address">
              <GlobeIcon aria-hidden="true" className="size-3.5" />
              /blocks/{name}
            </span>
            <SegmentedControl size="sm" aria-label="Width of the screen" value={chosen} onValueChange={(value) => setWidth(value as PreviewWidth)} className="hm-browser-widths">
              <SegmentedControlItem value="desktop">Wide</SegmentedControlItem>
              <SegmentedControlItem value="phone">Phone</SegmentedControlItem>
            </SegmentedControl>
            <Link to="/blocks" prefetch="intent" className="hm-pill">
              All {blocks} screens
              <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          <div className="hm-browser-view">{isNear ? <BlockPreview key={name} name={name} title={title} height={820} width={isPhone ? 'phone' : chosen} /> : null}</div>
        </div>
        <div className="hm-captions" role="group" aria-label="Which screen">
          {SCREENS.map((screen) => (
            <button key={screen.name} type="button" aria-pressed={screen.name === name} onClick={() => setName(screen.name)}>
              <span className="hm-caption-title">{screen.title}</span>
              <span>{screen.text}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
