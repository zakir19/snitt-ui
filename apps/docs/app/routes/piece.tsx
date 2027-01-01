import { MoonIcon, PilcrowRightIcon, RotateCcwIcon, SmartphoneIcon, SunIcon } from 'lucide-react';
import { useState } from 'react';
import { data, Link } from 'react-router';
import { Button } from '@snitt-ui/react/button';
import { CodeBlock } from '@snitt-ui/react/code-block';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { useTheme } from '@snitt-ui/react/theme-provider';
import { cn } from '@snitt-ui/react/lib/utils';
import type { Route } from './+types/piece.ts';
import { getPiece, getPieces } from '../lib/data.server.ts';
import { missingMeta, pageMeta } from '../lib/meta.ts';
import { piecePage } from '../lib/pages.server.ts';
import { ADD_REGISTRY } from '../lib/site.ts';
import { DirectionProviderLike } from '../ui/direction.tsx';
import { FrameToggle } from '../ui/example-frame.tsx';
import { PauseButton } from '../ui/pause-button.tsx';
import { PieceControls, type Values } from '../ui/piece-controls.tsx';
import { LivePiece, PieceGrid } from '../ui/piece.tsx';
import { PropsTable } from '../ui/props-table.tsx';

export async function loader({ params }: Route.LoaderArgs) {
  const [piece, { pieces, categories }] = await Promise.all([getPiece(params.category, params.name), getPieces()]);
  if (!piece) throw data(null, { status: 404 });
  const siblings = pieces.filter(({ category }) => category === piece.category);
  const at = siblings.findIndex(({ name }) => name === piece.name);
  // The ones that share most words with it, from anywhere in the collection.
  const alike = pieces
    .filter(({ name }) => name !== piece.name)
    .map((item) => ({ item, score: item.tags.filter((tag) => piece.tags.includes(tag)).length + (item.category === piece.category ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ item }) => item);
  const short = (item: (typeof pieces)[number] | undefined) => item && { name: item.name, title: item.title };
  const category = categories.find(({ key }) => key === piece.category)?.title ?? piece.category;
  return {
    page: piecePage(piece, category),
    piece,
    category,
    before: short(siblings[at - 1]),
    after: short(siblings[at + 1]),
    alike,
  };
}

export const meta = ({ loaderData }: Route.MetaArgs) => (loaderData ? pageMeta(loaderData.page) : missingMeta());

const DRAWN = {
  css: 'CSS and SVG',
  canvas: 'A canvas that only draws while you can see it',
  shader: 'A shader. All shaders on a page share one WebGL context',
  chart: 'SVG, with a table of the numbers for screen readers',
};

export default function PiecePage({ loaderData }: Route.ComponentProps) {
  return <Piece key={loaderData.piece.id} {...loaderData} />;
}

function Piece({ piece, category, before, after, alike }: Omit<Route.ComponentProps['loaderData'], 'page'>) {
  const { controls, title, summary, height, bleed, isClient } = piece;
  const initial = Object.fromEntries(Object.entries(controls).map(([name, { value }]) => [name, value])) as Values;
  const [values, setValues] = useState(initial);
  const [round, setRound] = useState(0);
  const [rtl, setRtl] = useState(false);
  const [phone, setPhone] = useState(false);
  const [other, setOther] = useState(false);
  const { resolvedTheme } = useTheme();
  const opposite = resolvedTheme === 'dark' ? 'light' : 'dark';
  const hasControls = Object.keys(controls).length > 0;

  return (
    <main id="content" className="mx-auto grid max-w-[80rem] gap-14 px-3 pt-10 sm:px-5">
      <div className="grid gap-7">
        <header className="grid gap-3 px-2 sm:px-3">
          <p>
            <Link to={`/pieces/${piece.category}`} className="rounded-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline">
              {category}
            </Link>
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{summary}</p>
        </header>

        <div className={cn('grid page-cut overflow-clip rounded-3xl', hasControls && 'lg:grid-cols-[minmax(0,1fr)_18rem]')}>
          <section aria-label={`${title}, live`} className="page-piece grid grid-rows-[1fr_auto] p-1.5">
            <div dir={rtl ? 'rtl' : undefined} className={cn('grid overflow-clip rounded-[0.65rem] bg-background text-foreground', other && opposite)}>
              <DirectionProviderLike rtl={rtl}>
                <div
                  className={cn('mx-auto w-full', !bleed && 'grid place-items-center p-6 *:max-w-full *:min-w-0', phone && 'max-w-[375px] outline outline-border')}
                  style={{ minHeight: Math.max(height, bleed ? 0 : 360) }}
                >
                  <LivePiece key={round} category={piece.category} name={piece.name} values={values} />
                </div>
              </DirectionProviderLike>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5">
              <div className="flex">
                <Button variant="ghost" size="sm" onClick={() => setRound(round + 1)}>
                  <RotateCcwIcon aria-hidden="true" />
                  Again
                </Button>
                {piece.play === 'loop' || piece.draws === 'canvas' || piece.draws === 'shader' ? <PauseButton size="sm" /> : null}
              </div>
              <div className="flex gap-1">
                <FrameToggle label="Phone width" pressed={phone} onPressedChange={setPhone}>
                  <SmartphoneIcon aria-hidden="true" className="size-4" />
                </FrameToggle>
                <FrameToggle label={opposite === 'dark' ? 'In the dark theme' : 'In the light theme'} pressed={other} onPressedChange={setOther}>
                  {opposite === 'dark' ? <MoonIcon aria-hidden="true" className="size-4" /> : <SunIcon aria-hidden="true" className="size-4" />}
                </FrameToggle>
                <FrameToggle label="Right to left" pressed={rtl} onPressedChange={setRtl}>
                  <PilcrowRightIcon aria-hidden="true" className="size-4" />
                </FrameToggle>
              </div>
            </div>
          </section>
          {hasControls ? (
            <section aria-label="Try the props" className="page-piece grid content-start gap-6 p-5">
              <h2 className="font-semibold">Try it</h2>
              <PieceControls controls={controls} values={values} onChange={setValues} />
              <Button variant="ghost" size="sm" className="-ms-3 justify-self-start" onClick={() => setValues(initial)}>
                Back to the start
              </Button>
            </section>
          ) : null}
        </div>
      </div>

      <div className="grid gap-14 px-2 sm:px-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 content-start gap-12">
          <section aria-labelledby="use" className="grid min-w-0 gap-5">
            <h2 id="use" className="text-2xl font-semibold tracking-tight">
              Use it
            </h2>
            <Tabs defaultValue="copied">
              <TabsList aria-label="How to install">
                <TabsTrigger value="copied">Copy the code</TabsTrigger>
                <TabsTrigger value="package">Use the package</TabsTrigger>
              </TabsList>
              {(['copied', 'package'] as const).map((way) => (
                <TabsContent key={way} value={way} className="grid gap-5">
                  {way === 'copied' ? (
                    <div className="grid gap-2">
                      <p className="text-sm text-muted-foreground">
                        Once per project, tell the CLI where Snitt lives. It needs a components.json, as{' '}
                        <Link to="/docs/installation#as-copied-code" className="rounded-sm text-foreground underline underline-offset-4 sn-focus">
                          the guide says
                        </Link>
                        .
                      </p>
                      <CodeBlock code={ADD_REGISTRY} />
                    </div>
                  ) : null}
                  <div className="grid gap-(--cut)">
                    {piece.install[way].map((block) => (
                      <CodeBlock key={block.code} code={block.code} lines={block.lines} className="first:rounded-b-cut last:rounded-t-cut" />
                    ))}
                  </div>
                  <CodeBlock filename="The example above" code={piece.example[way].code} lines={piece.example[way].lines} language="tsx" />
                </TabsContent>
              ))}
            </Tabs>
          </section>
          <section aria-labelledby="code" className="grid min-w-0 gap-5">
            <h2 id="code" className="text-2xl font-semibold tracking-tight">
              The whole piece
            </h2>
            <CodeBlock filename={`${piece.name}.tsx`} code={piece.source.code} lines={piece.source.lines} language="tsx" />
          </section>
          <section aria-labelledby="props" className="grid min-w-0 gap-5">
            <h2 id="props" className="text-2xl font-semibold tracking-tight">
              Props
            </h2>
            {piece.parts.map((part) => (
              <PropsTable key={part.name} part={part} />
            ))}
          </section>
        </div>
        <aside aria-label="Good to know" className="grid content-start gap-5 text-sm">
          <dl className="grid gap-4">
            <div>
              <dt className="font-semibold">Drawn with</dt>
              <dd className="text-muted-foreground">{DRAWN[piece.draws]}.</dd>
            </div>
            <div>
              <dt className="font-semibold">Needs</dt>
              <dd className="text-muted-foreground">React 19.2. Nothing else.</dd>
            </div>
            <div>
              <dt className="font-semibold">On the server</dt>
              <dd className="text-muted-foreground">{isClient ? 'Rendered there, wakes up in the browser.' : 'A server component. It sends no JavaScript of its own.'}</dd>
            </div>
            <div>
              <dt className="font-semibold">With less motion</dt>
              <dd className="text-muted-foreground">Shows a finished picture and stands still.</dd>
            </div>
            <div>
              <dt className="font-semibold">Search words</dt>
              <dd className="flex flex-wrap gap-x-3">
                {piece.tags.map((tag) => (
                  <Link key={tag} to={`/pieces?q=${encodeURIComponent(tag)}`} className="rounded-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline">
                    {tag}
                  </Link>
                ))}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      {alike.length ? (
        <section aria-labelledby="alike" className="grid gap-5">
          <h2 id="alike" className="px-2 text-2xl font-semibold tracking-tight sm:px-3">
            Goes well with it
          </h2>
          <PieceGrid label="Goes well with it" pieces={alike} />
        </section>
      ) : null}

      <nav aria-label="Before and after" className="flex justify-between gap-4 px-2 sm:px-3">
        {before ? (
          <Link to={`/pieces/${piece.category}/${before.name}`} prefetch="intent" className="rounded-sm underline-offset-4 sn-focus hover:underline">
            Before: {before.title}
          </Link>
        ) : (
          <span />
        )}
        {after ? (
          <Link to={`/pieces/${piece.category}/${after.name}`} prefetch="intent" className="rounded-sm text-end underline-offset-4 sn-focus hover:underline">
            Next: {after.title}
          </Link>
        ) : null}
      </nav>
    </main>
  );
}
