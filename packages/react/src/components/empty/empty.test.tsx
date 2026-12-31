import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Empty, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from './empty.tsx';
import EmptyNoResults from './examples/basic.tsx';
import EmptyError from './examples/error.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Empty', () => {
  it('has a heading, a hidden drawing and assembles when it comes after the page', async () => {
    await render(
      <Empty>
        <EmptyMedia>
          <EmptyArt name="search" />
        </EmptyMedia>
        <EmptyTitle>No orders found</EmptyTitle>
        <EmptyDescription>Try again.</EmptyDescription>
      </Empty>,
    );
    await expect.element(page.getByRole('heading', { name: 'No orders found' })).toBeVisible();
    const art = document.querySelector('[data-slot=empty-art]')!;
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(art.querySelectorAll('path')).toHaveLength(3);
    expect(document.querySelector('[data-slot=empty]')!.hasAttribute('data-appeared')).toBe(true);
  });

  it('takes another heading level', async () => {
    await render(<EmptyTitle render={<h3 />}>Nothing</EmptyTitle>);
    await expect.element(page.getByRole('heading', { level: 3, name: 'Nothing' })).toBeVisible();
  });
});

describe('Empty examples', () => {
  it('moves focus to the search field when the search is cleared', async () => {
    await render(<EmptyNoResults />);
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect.element(page.getByRole('textbox', { name: 'Search orders' })).toHaveFocus();
  });

  it('keeps focus on the button after trying again', async () => {
    await render(<EmptyError />);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.element(page.getByRole('button', { name: 'Try again' })).toHaveFocus();
  });

  it('breaks the block from where its halves meet, without crossing', async () => {
    await render(
      <Empty>
        <EmptyArt name="error" />
      </Empty>,
    );
    const [first, second] = [...document.querySelectorAll<SVGPathElement>('[data-slot=empty-art] path')].map((path) =>
      Number.parseFloat(path.style.getPropertyValue('--from')),
    );
    // The gap is about five units wide, so more than that would lay one half over the other.
    expect(first! - second!).toBeLessThanOrEqual(5);
  });
});
