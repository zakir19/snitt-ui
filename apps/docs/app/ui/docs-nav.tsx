import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Glider } from '@snitt-ui/react/glider';
import { cn } from '@snitt-ui/react/lib/utils';
import type { SiteData } from '../routes/site.tsx';

function Group({ title, items, pathname }: { title: string; items: { to: string; title: string }[]; pathname: string }) {
  return (
    <section aria-label={title} className="grid gap-1">
      <h2 className="px-3 pb-1 text-sm font-semibold">{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              prefetch="intent"
              aria-current={pathname === item.to ? 'page' : undefined}
              className="flex min-h-8 items-center rounded-lg px-3 py-1 text-sm text-muted-foreground transition-colors duration-120 sn-focus-inset hover:text-foreground aria-[current=page]:text-background [:where(:not([data-gliding]))_&]:aria-[current=page]:bg-foreground"
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DocsNav({ data, pathname, className }: { data: SiteData; pathname: string; className?: string }) {
  const list = useRef<HTMLElement>(null);

  // Coming from search, the current page can be far down the list.
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[aria-current=page]');
    const scroller = list.current;
    if (!current || !scroller) return;
    const box = current.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    if (box.top < frame.top || box.bottom > frame.bottom) scroller.scrollTop += box.top - frame.top - frame.height / 3;
  }, [pathname]);

  return (
    <nav
      ref={list}
      aria-label="Documentation"
      className={cn('sticky top-16 max-h-[calc(100dvh-4rem)] self-start overflow-y-auto overscroll-contain py-8 [scrollbar-width:thin]', className)}
    >
      <div className="relative isolate grid gap-7">
        <Group title="Guides" pathname={pathname} items={data.guides.map(({ name, title }) => ({ to: `/docs/${name}`, title }))} />
        {data.categories.map(({ key, title }) => {
          const items = data.components.filter((component) => component.category === key);
          return items.length ? (
            <Group key={key} title={title} pathname={pathname} items={items.map((item) => ({ to: `/components/${item.name}`, title: item.title }))} />
          ) : null;
        })}
        <Glider match="[aria-current=page]" className="rounded-lg" />
      </div>
    </nav>
  );
}
