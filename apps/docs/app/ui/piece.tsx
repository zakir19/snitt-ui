import { Component, lazy, Suspense, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { cn } from '@snitt-ui/react/lib/utils';
import type { PieceEntry } from '../lib/data.server.ts';

type Demo = ComponentType<Record<string, unknown>>;
type Demos = Record<string, () => Promise<{ default: Demo }>>;
/** One small list per category, so a page with one chart does not carry the addresses of all pieces. */
const lists = import.meta.glob<{ default: Demos }>('../demos/*.ts');

const loaded = new Map<string, Demo>();
function getDemo(category: string, name: string): Demo | undefined {
  const load = lists[`../demos/${category}.ts`];
  if (!load) return undefined;
  const key = `${category}/${name}`;
  const known =
    loaded.get(key) ??
    lazy(async () => {
      const demo = (await load()).default[`../../../../packages/pieces/src/${key}.demo.tsx`];
      if (!demo) throw new Error(`There is no demo of ${key}`);
      return demo();
    });
  loaded.set(key, known);
  return known;
}

/** One broken demo should not take the page with it. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <p className="text-sm text-muted-foreground">This piece could not be loaded. Reload the page to try again.</p> : this.props.children;
  }
}

/** The demo of a piece, straight from its own folder. */
export function LivePiece({ category, name, values }: { category: string; name: string; values?: Record<string, unknown> }) {
  const Demo = getDemo(category, name);
  if (!Demo) return null;
  return (
    <Boundary>
      <Suspense>
        {/* oxlint-disable-next-line react/static-components - looked up, made once when the page loads */}
        <Demo {...values} />
      </Suspense>
    </Boundary>
  );
}

const CARD_HEIGHT = 272;

export const PLAYS: Record<PieceEntry['play'], string> = {
  load: 'Plays once',
  loop: 'Keeps going',
  hover: 'Point at it',
  press: 'Press it',
  click: 'Click it',
  scroll: 'Scroll it',
  pointer: 'Move over it',
  type: 'Type in it',
  drag: 'Drag it',
};

/**
 * A piece in a list, alive. It is only there while it is near the screen, so a
 * page can list a hundred of them. You can play with it as soon as you point at
 * it. With the keyboard, Tab goes from piece to piece, not through every demo.
 */
export function PieceCard({ piece }: { piece: PieceEntry }) {
  const card = useRef<HTMLLIElement>(null);
  const isNear = useInView(card, { margin: '250px' });
  const [touched, setTouched] = useState(false);
  const [round, setRound] = useState(0);
  const { category, name, title, height, bleed, play } = piece;
  const zoom = Math.min(1, CARD_HEIGHT / height);
  return (
    <li
      ref={card}
      className="page-piece group relative grid grid-rows-[17rem_auto] content-start p-1.5 [contain-intrinsic-size:auto_22rem] [content-visibility:auto]"
      onPointerEnter={() => {
        setTouched(true);
        // What plays once plays again for someone who came to look.
        if (play === 'load') setRound((old) => old + 1);
      }}
      onPointerLeave={() => setTouched(false)}
    >
      <div inert={!touched} className="overflow-clip rounded-[0.65rem] bg-background">
        <div
          className={cn(!bleed && 'grid place-items-center p-6 *:max-w-full *:min-w-0')}
          style={{ height: CARD_HEIGHT / zoom, zoom }}
        >
          {isNear ? <LivePiece key={round} category={category} name={name} /> : null}
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-3 px-3 py-2.5 text-sm">
        <h3 className="font-semibold">
          <Link to={`/pieces/${category}/${name}`} prefetch="intent" className="rounded-sm underline-offset-4 sn-focus hover:underline">
            {title}
          </Link>
        </h3>
        <span className="shrink-0 text-muted-foreground">{PLAYS[play]}</span>
      </div>
    </li>
  );
}

export function PieceGrid({ pieces, label }: { pieces: PieceEntry[]; label: string }) {
  return (
    <ul aria-label={label} className="grid page-cut overflow-clip rounded-3xl sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {pieces.map((piece) => (
        <PieceCard key={`${piece.category}/${piece.name}`} piece={piece} />
      ))}
    </ul>
  );
}
