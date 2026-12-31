import '../../../apps/docs/app/fonts/fonts.css';
import { StrictMode, Suspense, use, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { LocaleProvider } from '../src/components/locale-provider/locale-provider.tsx';
import type { ComponentMeta } from '../src/meta.ts';
import './workbench.css';

/**
 * Every example of every component, straight from source. Open it with
 * `pnpm workbench`, or let `pnpm shot` take pictures of it.
 *
 *   /?c=button              all button examples
 *   /?c=button&e=loading    one example
 *   /?b=sign-in             a block
 *   &theme=dark &dir=rtl &density=compact
 */
const metas = import.meta.glob<{ default: ComponentMeta }>('../src/components/*/*.meta.ts');
const examples = import.meta.glob<{ default: ComponentType }>('../src/components/*/examples/*.tsx');

const blocks = import.meta.glob<{ default: ComponentType }>('../src/blocks/*/*.tsx');

const query = new URLSearchParams(location.search);
const block = query.get('b');
const component = query.get('c');
const only = query.get('e');
const root = document.documentElement;
root.className = query.get('theme') ?? 'light';
root.dir = query.get('dir') ?? 'ltr';
if (query.has('density')) root.dataset.density = query.get('density') ?? '';

const cache = new Map<string, Promise<unknown>>();
function load<T>(path: string, loader: (() => Promise<T>) | undefined): Promise<T> {
  if (!loader) throw new Error(`Nothing at ${path}`);
  const known = cache.get(path) ?? loader();
  cache.set(path, known);
  return known as Promise<T>;
}

function Example({ id, bare }: { id: string; bare: boolean }) {
  const path = `../src/components/${component}/examples/${id}.tsx`;
  const { default: Component } = use(load(path, examples[path]));
  if (bare) return <Component />;
  return (
    <section aria-label={id} className="border-t border-border py-6 first:border-0">
      <p className="mb-4 text-xs text-muted-foreground">{id}</p>
      <Component />
    </section>
  );
}

function ComponentPage() {
  const path = `../src/components/${component}/${component}.meta.ts`;
  const { default: meta } = use(load(path, metas[path]));
  const shown = only ? meta.examples.filter((example) => example.id === only) : meta.examples;
  return (
    <main className="mx-auto max-w-4xl p-6" data-ready>
      {shown.map((example) => (
        <Example key={example.id} id={example.id} bare={only !== null} />
      ))}
    </main>
  );
}

function BlockPage() {
  const path = `../src/blocks/${block}/${block}.tsx`;
  const { default: Block } = use(load(path, blocks[path]));
  return (
    <div data-ready>
      <Block />
    </div>
  );
}

function Index() {
  const names = Object.keys(metas).map((path) => path.split('/').at(-2) ?? '');
  return (
    <main className="mx-auto max-w-4xl p-6" data-ready>
      <h1 className="mb-4 text-2xl font-semibold">Workbench</h1>
      <ul className="columns-3 gap-6 text-sm">
        {names.map((name) => (
          <li key={name}>
            <a className="focus-ring underline-offset-4 hover:underline" href={`?c=${name}`}>
              {name}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      {/* A real app says which way it reads. English text, so that we can judge the layout. */}
      <LocaleProvider locale="en-US" direction={root.dir === 'rtl' ? 'rtl' : 'ltr'}>
        <Suspense>{block ? <BlockPage /> : component ? <ComponentPage /> : <Index />}</Suspense>
      </LocaleProvider>
    </StrictMode>,
  );
}
