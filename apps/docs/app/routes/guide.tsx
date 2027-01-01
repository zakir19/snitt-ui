import { data, Link, useRouteLoaderData } from 'react-router';
import { TableOfContents } from '@snitt-ui/react/table-of-contents';
import type { Route } from './+types/guide.ts';
import type { SiteData } from './site.tsx';
import { getGuide } from '../lib/data.server.ts';
import { missingMeta, pageMeta } from '../lib/meta.ts';
import { guidePage } from '../lib/pages.server.ts';
import { GuideBody, slug } from '../ui/guide-body.tsx';

export async function loader({ params }: Route.LoaderArgs) {
  const guide = await getGuide(params.name);
  if (!guide) throw data(null, { status: 404 });
  return { page: guidePage(guide), guide };
}

export const meta = ({ loaderData }: Route.MetaArgs) => (loaderData ? pageMeta(loaderData.page) : missingMeta());

export default function GuidePage({ loaderData: { guide } }: Route.ComponentProps) {
  const site = useRouteLoaderData<SiteData>('routes/site');
  const headings = [...guide.body.replace(/```[\s\S]*?```/g, '').matchAll(/^## (.+)$/gm)].map(([, title = '']) => ({
    id: slug(title),
    title: title.replace(/`/g, ''),
  }));
  const guides = site?.guides ?? [];
  const next = guides[guides.findIndex(({ name }) => name === guide.name) + 1];

  return (
    <div className="grid gap-12 pt-8 xl:grid-cols-[minmax(0,1fr)_12rem]">
      <main id="content" className="grid min-w-0 max-w-3xl content-start gap-10 px-1">
        <header className="grid gap-3">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{guide.title}</h1>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{guide.summary}</p>
        </header>
        <GuideBody body={guide.body} code={guide.code} />
        {next ? (
          <p className="border-t border-border pt-6">
            Next:{' '}
            <Link to={`/docs/${next.name}`} className="rounded-sm font-semibold underline underline-offset-4 sn-focus">
              {next.title}
            </Link>
          </p>
        ) : null}
      </main>
      <aside className="max-xl:hidden">
        <TableOfContents headings={headings} className="sticky top-24" />
      </aside>
    </div>
  );
}
