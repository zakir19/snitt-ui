import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { TableOfContents } from './table-of-contents.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const headings = [
  { id: 'one', title: 'One' },
  { id: 'two', title: 'Two', level: 3 },
  { id: 'three', title: 'Three' },
  { id: 'four', title: 'Four' },
];

function Example() {
  return (
    <>
      <TableOfContents headings={headings} />
      <div data-testid="scroller" tabIndex={0} aria-label="Text" role="region" style={{ height: 250, overflowY: 'auto' }}>
        {headings.map(({ id }) => (
          <section key={id} style={{ height: 200 }}>
            <h2 id={id}>{id}</h2>
          </section>
        ))}
        <div style={{ height: 200 }} />
      </div>
    </>
  );
}

const link = (name: string) => page.getByRole('link', { name, exact: true });
const scroller = (): HTMLElement => page.getByTestId('scroller').element() as HTMLElement;
const visible = (): string[] =>
  [...document.querySelectorAll('[data-slot="table-of-contents-link"][data-visible]')].map((node) => node.textContent ?? '');
const mark = (): DOMRect => document.querySelector('[data-slot="table-of-contents-mark"]')!.getBoundingClientRect();

describe('TableOfContents', () => {
  it('is a named landmark with nested lists', async () => {
    await render(<Example />);
    const nav = page.getByRole('navigation', { name: 'On this page' });
    await expect.element(nav).toBeInTheDocument();
    expect(nav.element().querySelectorAll('ol ol')).toHaveLength(1);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('covers every section on screen and follows the scrolling', async () => {
    await render(<Example />);
    await expect.poll(visible).toEqual(['One', 'Two']);
    await expect.element(link('One')).toHaveAttribute('aria-current', 'location');
    await settled();
    expect(mark().top).toBeCloseTo(link('One').element().getBoundingClientRect().top + 2, 0);
    expect(mark().bottom).toBeCloseTo(link('Two').element().getBoundingClientRect().bottom - 2, 0);
    scroller().scrollTop = 400;
    await expect.poll(visible).toEqual(['Three', 'Four']);
    await expect.element(link('Three')).toHaveAttribute('aria-current', 'location');
    await settled();
    expect(mark().top).toBeCloseTo(link('Three').element().getBoundingClientRect().top + 2, 0);
  });

  it('jumps to a heading, moves focus there and records it in the address', async () => {
    const before = location.href;
    await render(<Example />);
    await link('Three').click();
    expect(location.hash).toBe('#three');
    await expect.poll(() => document.activeElement?.id).toBe('three');
    await expect.poll(() => Math.round(scroller().scrollTop)).toBe(400);
    await expect.element(link('Three')).toHaveAttribute('aria-current', 'location');
    history.replaceState(null, '', before);
  });

  it('works from the keyboard', async () => {
    const before = location.href;
    await render(<Example />);
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(link('Two')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.id).toBe('two');
    history.replaceState(null, '', before);
  });

  it('marks the right link when a heading is not on the page', async () => {
    await render(
      <>
        <TableOfContents headings={[{ id: 'gone', title: 'Gone' }, { id: 'here', title: 'Here' }]} />
        <h2 id="here">Here</h2>
      </>,
    );
    await expect.element(link('Here')).toHaveAttribute('aria-current', 'location');
    await expect.element(link('Gone')).not.toHaveAttribute('aria-current');
  });

  it('manages without headings on the page', async () => {
    await render(<TableOfContents headings={[{ id: 'nowhere', title: 'Nowhere' }]} />);
    await expect.element(link('Nowhere')).not.toHaveAttribute('aria-current');
    await render(<TableOfContents headings={[]} title="Empty" />);
    await expect.element(page.getByRole('navigation', { name: 'Empty' })).toBeInTheDocument();
  });
});
