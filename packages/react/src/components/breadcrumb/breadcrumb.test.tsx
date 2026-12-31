import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { BreadcrumbEllipsis, BreadcrumbTrail } from './breadcrumb.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items = [
  { label: 'Catalogue', href: '#catalogue' },
  { label: 'Outdoor clothes', href: '#outdoor' },
  { label: 'Jackets', href: '#jackets' },
  { label: 'Shell jackets', href: '#shell' },
  { label: 'Moss green' },
];

const trail = (width: number) => (
  <div style={{ width }}>
    <BreadcrumbTrail items={items} />
  </div>
);
const link = (name: string) => page.getByRole('link', { name, exact: true });
const more = () => page.getByRole('button', { name: 'Show more pages' });

describe('Breadcrumb', () => {
  it('is a named navigation whose last crumb is the current page', async () => {
    await render(trail(800));
    await expect.element(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(document.querySelector('[aria-current=page]')?.textContent).toBe('Moss green');
    await expect.element(link('Jackets')).toHaveAttribute('href', '#jackets');
    expect(more().elements()).toHaveLength(0);
  });

  it('folds middle crumbs into a menu as room runs out, and unfolds them again', async () => {
    const { rerender } = await render(trail(320));
    await expect.element(more()).toBeInTheDocument();
    await expect.element(link('Catalogue')).toBeInTheDocument();
    expect(link('Outdoor clothes').elements()).toHaveLength(0);
    await rerender(trail(800));
    await expect.element(link('Outdoor clothes')).toBeInTheDocument();
    await expect.poll(() => more().elements().length).toBe(0);
  });

  it('opens the folded crumbs from the keyboard and returns focus', async () => {
    await render(trail(320));
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(more()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Outdoor clothes' })).toHaveAttribute('href', '#outdoor');
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(more()).toHaveFocus();
  });

  it('cuts long names short instead of spilling over', async () => {
    await render(
      <div style={{ width: 200 }}>
        <BreadcrumbTrail items={[{ label: 'A very long first level name', href: '#a' }, { label: 'An even longer name for the current page' }]} />
      </div>,
    );
    const list = document.querySelector<HTMLElement>('ol')!;
    await expect.poll(() => list.scrollWidth).toBeLessThanOrEqual(200);
  });

  it('slides the ink from the old page to the new one', async () => {
    const at = (count: number) => (
      <div style={{ width: 800 }}>
        <BreadcrumbTrail items={items.slice(0, count)} />
      </div>
    );
    const { rerender } = await render(at(2));
    await rerender(at(3));
    const current = () => document.querySelector<HTMLElement>('[aria-current=page]')!;
    await expect.poll(() => current().getAnimations().length).toBeGreaterThan(0);
  });

  it('keeps the first name whole and cuts the current page short', async () => {
    await render(
      <div style={{ width: 220 }}>
        <BreadcrumbTrail items={[{ label: 'Catalogue', href: '#a' }, { label: 'A very long name for the current page' }]} />
      </div>,
    );
    const name = link('Catalogue').element().querySelector('span')!;
    expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
  });

  it('still folds when you hold a ref to it', async () => {
    const ref = createRef<HTMLElement>();
    await render(
      <div style={{ width: 320 }}>
        <BreadcrumbTrail ref={ref} items={items} />
      </div>,
    );
    expect(ref.current?.tagName).toBe('NAV');
    await expect.element(more()).toBeInTheDocument();
  });

  it('does not offer to show pages where there is nothing to press', async () => {
    await render(<BreadcrumbEllipsis />);
    await expect.element(page.getByText('More pages', { exact: true })).toBeInTheDocument();
  });
});
