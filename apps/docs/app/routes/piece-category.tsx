import { useState } from 'react';
import { data, Link } from 'react-router';
import { Button } from '@snitt-ui/react/button';
import type { Route } from './+types/piece-category.ts';
import { getPieces } from '../lib/data.server.ts';
import { pageMeta } from '../lib/meta.ts';
import { PauseButton } from '../ui/pause-button.tsx';
import { PieceFilters, type Mood } from '../ui/piece-filters.tsx';
import { PieceGrid } from '../ui/piece.tsx';

export async function loader({ params }: Route.LoaderArgs) {
  const { pieces, categories } = await getPieces();
  const category = categories.find(({ key }) => key === params.category);
  if (!category) throw data(null, { status: 404 });
  return { category, categories, pieces: pieces.filter((piece) => piece.category === category.key) };
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  loaderData ? pageMeta(`${loaderData.category.title}, pieces`, `${loaderData.category.count} animated ${loaderData.category.title.toLowerCase()} for React, one file each.`) : pageMeta('Page not found', '');

const PAGE = 36;

export default function PieceCategoryPage({ loaderData }: Route.ComponentProps) {
  const { category, categories, pieces } = loaderData;
  return <Category key={category.key} category={category} categories={categories} pieces={pieces} />;
}

function Category({ category, categories, pieces }: Route.ComponentProps['loaderData']) {
  const [mood, setMood] = useState<Mood>('all');
  const [shown, setShown] = useState(PAGE);
  const matches = pieces.filter((piece) => mood === 'all' || piece.mood === mood);
  return (
    <main id="content" className="mx-auto grid max-w-[96rem] gap-10 px-3 pt-10 sm:px-5">
      <header className="grid gap-5 px-2 sm:px-3">
        <p>
          <Link to="/pieces" className="rounded-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline">
            All pieces
          </Link>
        </p>
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">{category.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <PieceFilters mood={mood} onMoodChange={setMood} />
          <PauseButton />
          <p role="status" className="text-muted-foreground tabular-nums">
            {matches.length} of {pieces.length}
          </p>
        </div>
      </header>
      <PieceGrid label={category.title} pieces={matches.slice(0, shown)} />
      {matches.length > shown ? (
        <Button variant="secondary" className="justify-self-center" onClick={() => setShown(shown + PAGE)}>
          Show {Math.min(PAGE, matches.length - shown)} more
        </Button>
      ) : null}
      {/* Every page is one click away, also the ones that are not on screen yet. */}
      <nav aria-label={`Names of all ${category.title.toLowerCase()}`} className="px-2 sm:px-3">
        <ul className="columns-2 gap-6 text-sm sm:columns-3 lg:columns-5">
          {pieces.map(({ name, title }) => (
            <li key={name} className="py-0.5">
              <Link to={`/pieces/${category.key}/${name}`} className="rounded-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline">
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Other kinds of pieces" className="px-2 sm:px-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {categories
            .filter(({ key }) => key !== category.key)
            .map(({ key, title, count }) => (
              <li key={key}>
                <Link to={`/pieces/${key}`} prefetch="intent" className="rounded-sm font-medium underline-offset-4 sn-focus hover:underline">
                  {title} <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </main>
  );
}
