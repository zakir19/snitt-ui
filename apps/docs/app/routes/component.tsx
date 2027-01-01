import { data, Link } from 'react-router';
import { Badge } from '@snitt-ui/react/badge';
import { CodeBlock } from '@snitt-ui/react/code-block';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { Kbd } from '@snitt-ui/react/kbd';
import { TableOfContents } from '@snitt-ui/react/table-of-contents';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import type { Route } from './+types/component.ts';
import { SITE } from '../lib/site.ts';
import { getCatalog, getComponent, getSize } from '../lib/data.server.ts';
import { missingMeta, pageMeta } from '../lib/meta.ts';
import { componentPage } from '../lib/pages.server.ts';
import { ExampleFrame } from '../ui/example-frame.tsx';
import { Inline } from '../ui/inline.tsx';
import { PropsTable } from '../ui/props-table.tsx';

export async function loader({ params }: Route.LoaderArgs) {
  const [component, catalog] = await Promise.all([getComponent(params.name), getCatalog()]);
  if (!component) throw data(null, { status: 404 });
  // Screens that use it. Each page starts at another one, so that all of them are linked from somewhere.
  const at = catalog.components.findIndex(({ name }) => name === component.name) % catalog.blocks.length;
  const screens = [...catalog.blocks.slice(at), ...catalog.blocks.slice(0, at)].filter(({ uses }) => uses.includes(component.name)).slice(0, 6);
  return {
    page: componentPage(component),
    component,
    size: getSize(component.name),
    related: catalog.components
      .filter(({ name }) => component.related.includes(name))
      .map(({ name, title, summary }) => ({ name, title, summary })),
    screens: screens.map(({ name, title, summary }) => ({ name, title, summary })),
  };
}

export const meta = ({ loaderData }: Route.MetaArgs) => (loaderData ? pageMeta(loaderData.page) : missingMeta());

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid min-w-0 gap-5">
      <h2 id={id} className="scroll-mt-24 text-2xl font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Pages({ items, under }: { items: { name: string; title: string; summary: string }[]; under: '/blocks' | '/components' }) {
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.name} className="grid content-start gap-0.5">
          <Link to={`${under}/${item.name}`} className="w-fit rounded-sm font-semibold underline-offset-4 sn-focus hover:underline">
            {item.title}
          </Link>
          <p className="text-sm text-pretty text-muted-foreground">{item.summary}</p>
        </li>
      ))}
    </ul>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="grid list-disc gap-2 ps-5 text-pretty marker:text-muted-foreground">
      {items.map((item) => (
        <li key={item}>
          <Inline>{item}</Inline>
        </li>
      ))}
    </ul>
  );
}

export default function ComponentPage({ loaderData }: Route.ComponentProps) {
  const { component, related, screens, size } = loaderData;
  const { name, title, summary, aliases, status, examples, parts, keyboard, accessibility, usage, motion } = component;
  const [first, ...others] = examples;

  const headings = [
    { id: 'install', title: 'Install' },
    ...(others.length ? [{ id: 'examples', title: 'Examples' }] : []),
    ...(motion ? [{ id: 'motion', title: 'How it moves' }] : []),
    ...(keyboard?.length ? [{ id: 'keyboard', title: 'Keyboard' }] : []),
    ...(accessibility ? [{ id: 'accessibility', title: 'Accessibility' }] : []),
    { id: 'props', title: 'Props' },
    ...(screens.length ? [{ id: 'screens', title: 'In a whole screen' }] : []),
    ...(related.length ? [{ id: 'related', title: 'Related' }] : []),
  ];

  return (
    <div className="grid gap-12 pt-8 xl:grid-cols-[minmax(0,1fr)_12rem]">
      <main id="content" className="grid min-w-0 content-start gap-16 px-1">
        <div className="grid min-w-0 gap-8">
          <header className="grid gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
              {status === 'preview' ? <Badge tone="warning">Preview</Badge> : null}
              <a
                href={`/components/${name}.md`}
                className="ms-auto rounded-sm text-sm text-muted-foreground underline-offset-4 sn-focus hover:text-foreground hover:underline"
              >
                View as Markdown
              </a>
            </div>
            <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{summary}</p>
            {aliases.length ? <p className="text-sm text-muted-foreground">Also called {new Intl.ListFormat('en', { type: 'disjunction' }).format(aliases)}.</p> : null}
          </header>
          {first ? <ExampleFrame component={name} id={first.id} title={first.title} example={first} /> : null}
        </div>

        <Section id="install" title="Install">
          <Tabs defaultValue="copied">
            <TabsList aria-label="How to install">
              <TabsTrigger value="copied">Copy the code</TabsTrigger>
              <TabsTrigger value="package">Use the package</TabsTrigger>
            </TabsList>
            {(['copied', 'package'] as const).map((way) => (
              <TabsContent key={way} value={way} className="grid gap-(--cut)">
                {component.install[way].map((block) => (
                  <CodeBlock key={block.code} code={block.code} lines={block.lines} className="first:rounded-b-cut last:rounded-t-cut" />
                ))}
              </TabsContent>
            ))}
          </Tabs>
          <CodeBlock filename="How the parts fit together" code={component.anatomy.code} lines={component.anatomy.lines} language="tsx" />
          {size ? (
            <p className="text-sm text-pretty text-muted-foreground">
              Adds {size.own} kB of JavaScript to your app, compressed. Another {size.shared} kB is shared by all components.
            </p>
          ) : null}
          {usage?.use?.length || usage?.avoid?.length ? (
            <div className="grid gap-8 pt-2 sm:grid-cols-2">
              {usage.use?.length ? (
                <div className="grid content-start gap-3">
                  <h3 className="font-semibold">Use it for</h3>
                  <Points items={usage.use} />
                </div>
              ) : null}
              {usage.avoid?.length ? (
                <div className="grid content-start gap-3">
                  <h3 className="font-semibold">Use something else for</h3>
                  <Points items={usage.avoid} />
                </div>
              ) : null}
            </div>
          ) : null}
        </Section>

        {others.length ? (
          <Section id="examples" title="Examples">
            <div className="grid min-w-0 gap-14">
              {others.map((example) => (
                <section key={example.id} aria-labelledby={`example-${example.id}`} className="grid min-w-0 gap-4">
                  <div className="grid gap-1">
                    <h3 id={`example-${example.id}`} className="scroll-mt-24 text-lg font-semibold">
                      {example.title}
                    </h3>
                    {example.description ? (
                      <p className="max-w-prose text-pretty text-muted-foreground">
                        <Inline>{example.description}</Inline>
                      </p>
                    ) : null}
                  </div>
                  <ExampleFrame component={name} id={example.id} title={example.title} example={example} />
                </section>
              ))}
            </div>
          </Section>
        ) : null}

        {motion ? (
          <Section id="motion" title="How it moves">
            <p className="max-w-prose text-pretty">{motion}</p>
          </Section>
        ) : null}

        {keyboard?.length ? (
          <Section id="keyboard" title="Keyboard">
            <dl className="grid sn-cut-y">
              {keyboard.map(({ keys, does }) => (
                <div key={keys.join()} className="grid gap-x-6 gap-y-2 rounded-2xl bg-card p-4 text-sm sm:grid-cols-[12rem_1fr]">
                  <dt className="flex flex-wrap items-center gap-1">
                    {keys.map((key) => (
                      <Kbd key={key} keys={key} />
                    ))}
                  </dt>
                  <dd className="text-pretty">
                    <Inline>{does}</Inline>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        ) : null}

        {accessibility ? (
          <Section id="accessibility" title="Accessibility">
            <div className="grid gap-8 sm:grid-cols-2">
              <div className="grid content-start gap-3">
                <h3 className="font-semibold">Taken care of</h3>
                <Points items={accessibility.handled} />
              </div>
              {accessibility.yours?.length ? (
                <div className="grid content-start gap-3">
                  <h3 className="font-semibold">Left to you</h3>
                  <Points items={accessibility.yours} />
                </div>
              ) : null}
            </div>
          </Section>
        ) : null}

        <Section id="props" title="Props">
          <p className="max-w-prose text-pretty text-muted-foreground">
            Every part also takes <code className="font-mono text-sm">className</code>, and passes everything it does not know to its element.
          </p>
          <div className="grid min-w-0 gap-12">
            {parts.map((part) => (
              <PropsTable key={part.name} part={part} />
            ))}
          </div>
        </Section>

        {screens.length ? (
          <Section id="screens" title="In a whole screen">
            <Pages items={screens} under="/blocks" />
          </Section>
        ) : null}

        {related.length ? (
          <Section id="related" title="Related">
            <Pages items={related} under="/components" />
          </Section>
        ) : null}
      </main>
      <aside className="max-xl:hidden">
        <div className="sticky top-24 grid gap-6">
          <TableOfContents headings={headings} />
          <CopyButton value={`Read ${SITE}/components/${name}.md before you use the Snitt ${title} component.`} variant="ghost" size="sm" className="justify-start">
            Copy for an agent
          </CopyButton>
        </div>
      </aside>
    </div>
  );
}
