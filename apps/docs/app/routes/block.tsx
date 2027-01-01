import { MonitorIcon, SmartphoneIcon, TabletIcon } from 'lucide-react';
import { useState } from 'react';
import { data, Link } from 'react-router';
import { CodeBlock, CodeBlockTabs } from '@snitt-ui/react/code-block';
import { LinkButton } from '@snitt-ui/react/button';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import type { Route } from './+types/block.ts';
import { getBlock, getCatalog } from '../lib/data.server.ts';
import { missingMeta, pageMeta } from '../lib/meta.ts';
import { blockPage } from '../lib/pages.server.ts';
import { BlockPreview, type PreviewWidth } from '../ui/block-preview.tsx';

export async function loader({ params }: Route.LoaderArgs) {
  const [block, { components }] = await Promise.all([getBlock(params.name), getCatalog()]);
  if (!block) throw data(null, { status: 404 });
  return { page: blockPage(block), block, uses: components.filter(({ name }) => block.uses.includes(name)).map(({ name, title }) => ({ name, title })) };
}

export const meta = ({ loaderData }: Route.MetaArgs) => (loaderData ? pageMeta(loaderData.page) : missingMeta());

const SIZES = [
  { value: 'phone', label: 'Phone', Icon: SmartphoneIcon },
  { value: 'tablet', label: 'Tablet', Icon: TabletIcon },
  { value: 'desktop', label: 'Desktop', Icon: MonitorIcon },
] as const;

export default function BlockPage({ loaderData }: Route.ComponentProps) {
  const { block, uses } = loaderData;
  const [width, setWidth] = useState<PreviewWidth>('desktop');
  return (
    <main id="content" className="mx-auto grid max-w-[96rem] gap-10 px-3 pt-10 sm:px-5">
      <header className="flex flex-wrap items-end justify-between gap-6 px-2 sm:px-3">
        <div className="grid gap-3">
          <p>
            <Link to="/blocks" className="rounded-sm text-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline">
              All blocks
            </Link>
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{block.title}</h1>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{block.summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl aria-label="Width of the preview" value={width} onValueChange={(value) => setWidth(value as PreviewWidth)}>
            {SIZES.map(({ value, label, Icon }) => (
              <SegmentedControlItem key={value} value={value} aria-label={label}>
                <Icon aria-hidden="true" className="size-4" />
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <LinkButton variant="outline" href={`/preview/${block.name}`} target="_blank" rel="noreferrer">
            Open alone
          </LinkButton>
        </div>
      </header>

      <div className="page-piece rounded-3xl p-1.5">
        <BlockPreview name={block.name} title={block.title} height={block.height} width={width} className="rounded-[1.15rem]" />
      </div>

      <div className="grid gap-x-12 gap-y-10 px-2 sm:px-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="code" className="grid min-w-0 content-start gap-4">
          <h2 id="code" className="text-2xl font-semibold tracking-tight">
            Take it
          </h2>
          <CodeBlock code={`npx shadcn@latest add @snitt-ui/block-${block.name}`} />
          {block.files.length > 1 ? (
            <CodeBlockTabs label="Files" items={block.files.map((file) => ({ value: file.name, label: file.name, code: file.code, lines: file.lines, maxLines: 40 }))} />
          ) : (
            block.files.map((file) => <CodeBlock key={file.name} filename={file.name} code={file.code} lines={file.lines} maxLines={40} />)
          )}
        </section>
        <section aria-labelledby="uses" className="grid content-start gap-4">
          <h2 id="uses" className="text-2xl font-semibold tracking-tight">
            Made from
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-1">
            {uses.map(({ name, title }) => (
              <li key={name}>
                <Link to={`/components/${name}`} className="rounded-sm underline-offset-4 sn-focus hover:underline">
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
