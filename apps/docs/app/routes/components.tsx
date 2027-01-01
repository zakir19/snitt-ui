import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '@snitt-ui/react/badge';
import { Empty, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { SearchField } from '@snitt-ui/react/search-field';
import type { Route } from './+types/components.ts';
import { getCatalog, getComponent } from '../lib/data.server.ts';
import { pageMeta } from '../lib/meta.ts';
import { ExamplePicture } from '../ui/live-example.tsx';

export async function loader() {
  const { categories, components } = await getCatalog();
  const first = await Promise.all(components.map(async ({ name }) => [name, (await getComponent(name))?.examples[0]?.id ?? 'basic'] as const));
  const example = Object.fromEntries(first);
  return {
    categories: categories.filter(({ key }) => components.some((item) => item.category === key)),
    components: components.map(({ name, title, summary, category, status, aliases }) => ({ name, title, summary, category, status, aliases, example: example[name] ?? 'basic' })),
  };
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  pageMeta({
    title: `${loaderData?.components.length ?? ''} free React components`.trim(),
    description: 'Free React components for real products: buttons, forms, data grids, date pickers, charts and AI chat. Accessible, animated, and yours to copy or install.',
    trail: [['Components', '/components']],
  });

export default function ComponentsPage({ loaderData }: Route.ComponentProps) {
  const { categories, components } = loaderData;
  const [query, setQuery] = useState('');
  const words = useDeferredValue(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = components.filter(({ title, summary, aliases }) => {
    const text = `${title} ${summary} ${aliases.join(' ')}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <main id="content" className="grid content-start gap-14 px-1 pt-8">
      <header className="grid gap-5">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Components</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
          {components.length} of them. They share the same names, tokens and way of moving, so they fit together.
        </p>
        <SearchField aria-label="Find a component" placeholder="Try “autocomplete” or “upload”" value={query} onValueChange={setQuery} className="max-w-md" />
      </header>

      {matches.length === 0 ? (
        <Empty>
          <EmptyTitle>Nothing is called “{query}”</EmptyTitle>
          <EmptyDescription>Try another word for it. Search also knows the names other libraries use.</EmptyDescription>
        </Empty>
      ) : null}

      {categories.map(({ key, title }) => {
        const items = matches.filter((item) => item.category === key);
        if (!items.length) return null;
        return (
          <section key={key} aria-labelledby={key} className="grid gap-5">
            <h2 id={key} className="scroll-mt-24 text-2xl font-semibold tracking-tight">
              {title}
            </h2>
            <ul className="grid page-cut overflow-clip rounded-3xl sm:grid-cols-2 2xl:grid-cols-3">
              {items.map((item) => (
                <li
                  key={item.name}
                  className="page-piece group relative grid grid-rows-[14rem_auto] p-1.5 [contain-intrinsic-size:auto_20rem] [content-visibility:auto]"
                >
                  <div className="grid place-items-center overflow-clip rounded-[0.65rem] bg-background px-5 group-first:rounded-ss-[1.15rem] max-sm:group-first:rounded-se-[1.15rem] sm:max-2xl:group-nth-2:rounded-se-[1.15rem] 2xl:group-nth-3:rounded-se-[1.15rem]">
                    <ExamplePicture component={item.name} id={item.example} />
                  </div>
                  <div className="grid content-start gap-1 p-4">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Link
                        to={`/components/${item.name}`}
                        prefetch="intent"
                        className="underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-[inherit] after:sn-focus-inset group-hover:underline focus-visible:after:outline-2"
                      >
                        {item.title}
                      </Link>
                      {item.status === 'preview' ? (
                        <Badge tone="warning">
                          Preview
                        </Badge>
                      ) : null}
                    </h3>
                    <p className="text-sm text-pretty text-muted-foreground">{item.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
