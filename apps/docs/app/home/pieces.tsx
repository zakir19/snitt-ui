import { ArrowUpRightIcon } from 'lucide-react';
import { useRef, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { cn } from '@snitt-ui/react/lib/utils';
import { LivePiece } from '../ui/piece.tsx';
import { Head } from './head.tsx';
import type { HomeProps } from './page.tsx';

export const SHOWN = [
  { category: 'backgrounds', name: 'hawk-murmuration', title: 'Hawk murmuration', hint: 'You are the hawk. Move over it.', spot: 'wide' },
  { category: 'buttons', name: 'thin-ice-delete', title: 'Thin ice delete', hint: 'Press three times.', spot: '' },
  { category: 'cards', name: 'barn-door', title: 'Barn door', hint: 'Press the handle.', spot: '' },
  { category: 'controls', name: 'gathered-range', title: 'Gathered range', hint: 'Slide the stoppers.', spot: '' },
  { category: 'charts', name: 'guess-first', title: 'Guess first', hint: 'Draw how the year ends, then let go.', spot: 'half' },
  { category: 'feedback', name: 'safety-net', title: 'Safety net', hint: 'Delete a draft, then catch it.', spot: 'half' },
];

function Piece({ category, name, title, hint, spot, height }: (typeof SHOWN)[number] & { height?: number | undefined }) {
  const box = useRef<HTMLElement>(null);
  const isNear = useInView(box, { margin: '400px', once: true });
  return (
    <article ref={box} className={cn('hm-piece', spot && `hm-piece-${spot}`)}>
      {/* Its room is kept, so nothing below it jumps when it arrives. */}
      <div className="hm-piece-stage" style={{ '--tall': `${height ?? 320}px` } as CSSProperties}>{isNear ? <LivePiece category={category} name={name} /> : null}</div>
      <div className="hm-piece-words">
        <h3>
          <Link to={`/pieces/${category}/${name}`}>{title}</Link>
        </h3>
        <p>{hint}</p>
      </div>
    </article>
  );
}

/** The second collection, for the moments people remember. */
export function Pieces({ pieces, weight, heights }: Pick<HomeProps, 'pieces' | 'weight' | 'heights'>) {
  return (
    <section className="hm-section hm-pieces" data-tone="light" aria-labelledby="pieces">
      <div className="hm-wide">
        <Head id="pieces" title={`And ${pieces} pieces for the moments people remember`}>
          Buttons, charts, backgrounds and small machines, each with one idea of its own. A piece is one file that needs nothing but React. {weight} None of them
          draws while it is off screen.
        </Head>
        <div className="hm-wall light">
          {SHOWN.map((piece) => (
            <Piece key={piece.name} {...piece} height={heights[piece.name]} />
          ))}
        </div>
        <Link to="/pieces" prefetch="intent" className="hm-pill hm-pill-large">
          See all {pieces} pieces
          <ArrowUpRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
