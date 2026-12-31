import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Badge } from '../badge/badge.tsx';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from './description-list.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const list = (value: string, width = 600) => (
  <div style={{ width }}>
    <DescriptionList>
      <DescriptionTerm>Status</DescriptionTerm>
      <DescriptionDetails>{value}</DescriptionDetails>
    </DescriptionList>
  </div>
);
const place = (tag: 'dt' | 'dd') => document.querySelector(tag)!.getBoundingClientRect();

describe('DescriptionList', () => {
  it('uses dl, dt and dd', async () => {
    await render(list('Packed'));
    await expect.element(page.getByRole('term')).toHaveTextContent('Status');
    await expect.element(page.getByRole('definition')).toHaveTextContent('Packed');
  });

  it('goes side by side by the width it has, not the screen', async () => {
    const { rerender } = await render(list('Packed', 600));
    expect(place('dd').left).toBeGreaterThan(place('dt').right);
    await rerender(list('Packed', 240));
    expect(place('dd').top).toBeGreaterThanOrEqual(place('dt').bottom);
  });

  it('moves only the value that changed, and not on first show', async () => {
    const { rerender } = await render(list('Packed'));
    const details = document.querySelector('dd')!;
    expect(details.getAnimations()).toHaveLength(0);
    await rerender(list('Delivered'));
    await expect.poll(() => details.getAnimations().length).toBeGreaterThan(0);
    await settled();
    await expect.element(page.getByRole('definition')).toHaveTextContent('Delivered');
  });
});

describe('DescriptionList with parts that move by themselves', () => {
  it('leaves a badge to roll its own words', async () => {
    const view = (status: string) => (
      <DescriptionList>
        <DescriptionTerm>Status</DescriptionTerm>
        <DescriptionDetails>
          <Badge>{status}</Badge>
        </DescriptionDetails>
      </DescriptionList>
    );
    const { rerender } = await render(view('Packed'));
    await rerender(view('Delivered'));
    await expect.element(page.getByRole('definition')).toMatchTextContent('Delivered');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(document.querySelector('dd')!.getAnimations()).toHaveLength(0);
  });
});

describe('DescriptionList with things that load', () => {
  it('stays still when a value gains a picture and no new words', async () => {
    const view = (loaded: boolean) => (
      <DescriptionList>
        <DescriptionTerm>Owner</DescriptionTerm>
        <DescriptionDetails>
          {loaded ? <img alt="" width={8} height={8} /> : <span aria-hidden="true">ML</span>}
          Maja Lindqvist
        </DescriptionDetails>
      </DescriptionList>
    );
    const { rerender } = await render(view(false));
    await rerender(view(true));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(document.querySelector('dd')!.getAnimations()).toHaveLength(0);
  });
});
