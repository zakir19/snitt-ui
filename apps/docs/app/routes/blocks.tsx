import { Link } from 'react-router';
import type { Route } from './+types/blocks.ts';
import { getCatalog } from '../lib/data.server.ts';
import { pageMeta } from '../lib/meta.ts';
import { BlockPreview } from '../ui/block-preview.tsx';

export async function loader() {
  const { blocks, blockCategories } = await getCatalog();
  return {
    blocks: blocks.map(({ name, title, summary, category, height }) => ({ name, title, summary, category, height })),
    categories: blockCategories.filter(({ key }) => blocks.some((block) => block.category === key)),
  };
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  pageMeta({
    title: 'React templates for dashboards, shops and AI chat',
    description: `${loaderData?.blocks.length ?? ''} free React templates, from dashboard, checkout and login page to AI chat. Whole screens that filter, validate and answer, ready to copy and change.`.trim(),
    trail: [['Blocks', '/blocks']],
  });

export default function BlocksPage({ loaderData }: Route.ComponentProps) {
  const { blocks, categories } = loaderData;
  return (
    <main id="content" className="mx-auto max-w-[96rem] px-3 pt-12 sm:px-5 lg:pt-16">
      <header className="grid gap-4 px-2 pb-12 sm:px-3">
        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-6xl">Whole screens to start from</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
          {blocks.length} blocks, made only from the components on this site. They filter, validate, sort and answer, so you can see how it all works together
          before you copy one.
        </p>
      </header>
      <div className="grid gap-20">
        {categories.map(({ key, title }) => (
          <section key={key} aria-labelledby={key} className="grid gap-6">
            <h2 id={key} className="px-2 text-3xl font-semibold tracking-tight sm:px-3">
              {title}
            </h2>
            <ul className="grid page-cut overflow-clip rounded-3xl md:grid-cols-2">
              {blocks
                .filter((block) => block.category === key)
                .map((block) => (
                  <li key={block.name} className="page-piece group relative grid content-start p-1.5 last:odd:md:col-span-2">
                    <BlockPreview name={block.name} title={block.title} height={860} still className="rounded-[0.65rem]" />
                    <div className="grid gap-1 p-5">
                      <h3 className="text-lg font-semibold">
                        <Link
                          to={`/blocks/${block.name}`}
                          prefetch="intent"
                          className="underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-[inherit] group-hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring"
                        >
                          {block.title}
                        </Link>
                      </h3>
                      <p className="text-pretty text-muted-foreground">{block.summary}</p>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
