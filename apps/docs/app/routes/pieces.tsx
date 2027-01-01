import { useDeferredValue, useEffect, useState } from 'react';
import { useHydrated } from '@snitt-ui/react/hooks/use-hydrated';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { SearchField } from '@snitt-ui/react/search-field';
import type { Route } from './+types/pieces.ts';
import { getPieces, type PieceEntry } from '../lib/data.server.ts';
import { pageMeta } from '../lib/meta.ts';
import { PieceGrid } from '../ui/piece.tsx';
import { PauseButton } from '../ui/pause-button.tsx';
import { MOODS, PieceFilters, type Mood } from '../ui/piece-filters.tsx';

/** Enough to get a taste of a category without loading a thousand demos. */
const TASTE = 4;

export async function loader() {
  const { pieces, categories } = await getPieces();
  return {
    total: pieces.length,
    categories: categories.map((category) => {
      const inside = pieces.filter((piece) => piece.category === category.key);
      // Spread over the list, so the row does not show four neighbours.
      const step = Math.max(1, Math.floor(inside.length / TASTE));
      return { ...category, taste: inside.filter((_, index) => index % step === 0).slice(0, TASTE) };
    }),
  };
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  pageMeta({
    title: `${loaderData?.total ?? ''} animated React components`.trim(),
    description: 'Free animated React components: text, buttons, backgrounds, charts, loaders and more. One file each, nothing to install beside React, and no animation library.',
    trail: [['Pieces', '/pieces']],
  });

const PAGE = 48;

export default function PiecesPage({ loaderData }: Route.ComponentProps) {
  const { total, categories } = loaderData;
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState<Mood>('all');
  const [all, setAll] = useState<PieceEntry[]>();
  const [shown, setShown] = useState(PAGE);
  const words = useDeferredValue(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const isSearching = words.length > 0 || mood !== 'all';

  // The address may already hold a search, for example from a link. The server cannot know, so read it here.
  const hydrated = useHydrated();
  const wanted = hydrated ? (params.get('q') ?? '') : '';
  const [fromAddress, setFromAddress] = useState('');
  if (fromAddress !== wanted) {
    setFromAddress(wanted);
    setQuery(wanted);
  }

  // The whole list is only needed once somebody looks for something.
  useEffect(() => {
    if (!isSearching || all) return;
    const stop = new AbortController();
    void fetch('/pieces/index.json', { signal: stop.signal })
      .then((answer) => answer.json() as Promise<PieceEntry[]>)
      .then(setAll, () => undefined);
    return () => stop.abort();
  }, [isSearching, all]);

  const matches = (all ?? []).filter((piece) => {
    const text = `${piece.title} ${piece.summary} ${piece.tags.join(' ')} ${piece.category} ${piece.draws}`.toLowerCase();
    return (mood === 'all' || piece.mood === mood) && words.every((word) => text.includes(word));
  });

  return (
    <main id="content" className="mx-auto grid max-w-[96rem] gap-14 px-3 pt-12 sm:px-5 lg:pt-16">
      <header className="grid gap-6 px-2 sm:px-3">
        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-6xl">{total.toLocaleString('en-US')} pieces that move</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
          Text, buttons, backgrounds, charts and small machines, each with an idea of its own. Every one is a single file that needs nothing but React. Copy it,
          change it, keep it.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <SearchField
            aria-label="Find a piece"
            placeholder="Try “paper”, “switch” or “ranking”"
            value={query}
            onValueChange={(value) => {
              setQuery(value);
              setShown(PAGE);
            }}
            onBlur={() => setParams(query ? { q: query } : {}, { replace: true, preventScrollReset: true })}
            className="w-full max-w-md"
          />
          <PieceFilters mood={mood} onMoodChange={setMood} />
          <PauseButton />
        </div>
        <nav aria-label="Kinds of pieces">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {categories.map(({ key, title, count }) => (
              <li key={key}>
                <Link to={`/pieces/${key}`} prefetch="intent" className="rounded-sm font-medium underline-offset-4 sn-focus hover:underline">
                  {title} <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {isSearching ? (
        <section aria-label="Found" className="grid gap-6">
          <p role="status" className="px-2 text-muted-foreground sm:px-3">
            {all ? `${matches.length} ${matches.length === 1 ? 'piece' : 'pieces'}${mood === 'all' ? '' : `, ${MOODS[mood].toLowerCase()}`}` : 'Looking'}
          </p>
          {all && matches.length === 0 ? (
            <Empty>
              <EmptyTitle>Nothing like “{query}” yet</EmptyTitle>
              <EmptyDescription>Try a thing instead of an effect: rope, ticket, clock. Or a job: save, compare, wait.</EmptyDescription>
            </Empty>
          ) : null}
          <PieceGrid label="Pieces found" pieces={matches.slice(0, shown)} />
          {matches.length > shown ? (
            <Button variant="secondary" className="justify-self-center" onClick={() => setShown(shown + PAGE)}>
              Show {Math.min(PAGE, matches.length - shown)} more
            </Button>
          ) : null}
        </section>
      ) : (
        categories.map(({ key, title, count, taste }) => (
          <section key={key} aria-labelledby={key} className="grid gap-5">
            <div className="flex items-baseline justify-between gap-4 px-2 sm:px-3">
              <h2 id={key} className="text-3xl font-semibold tracking-tight">
                {title}
              </h2>
              <Link to={`/pieces/${key}`} prefetch="intent" className="rounded-sm underline-offset-4 sn-focus hover:underline">
                All {count}
                <span className="sr-only"> in {title.toLowerCase()}</span>
              </Link>
            </div>
            <PieceGrid label={title} pieces={taste} />
          </section>
        ))
      )}
    </main>
  );
}
