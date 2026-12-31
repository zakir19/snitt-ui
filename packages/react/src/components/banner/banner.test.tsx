import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import Basic from './examples/basic.tsx';
import { Banner, BannerClose, BannerContent } from './banner.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Page(props: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Banner
        open={open}
        onOpenChange={(next) => {
          props.onOpenChange?.(next);
          setOpen(next);
        }}
      >
        <BannerContent>Sale</BannerContent>
        <BannerClose />
      </Banner>
      <button type="button" onClick={() => setOpen(true)}>
        Below
      </button>
    </>
  );
}

describe('Banner', () => {
  it('is a named region and does not move at load', async () => {
    await render(<Page />);
    await expect.element(page.getByRole('region', { name: 'Announcement' })).toBeVisible();
    expect(document.querySelector('[data-slot=banner-panel]')!.getAnimations()).toHaveLength(0);
  });

  it('pushes the page down and lets it back up', async () => {
    const onOpenChange = vi.fn();
    await render(<Page onOpenChange={onOpenChange} />);
    const below = page.getByRole('button', { name: 'Below' });
    const top = () => below.element().getBoundingClientRect().top;
    const open = top();

    (page.getByRole('button', { name: 'Dismiss' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await expect.element(below).toHaveFocus();
    await expect.poll(() => page.getByText('Sale').query()).toBeNull();
    expect(top()).toBeLessThan(open);

    await below.click();
    await expect.poll(top).toBeCloseTo(open, 0);
  });

  it('is read out when it appears later, not when it is there from the start', async () => {
    const region = () => document.querySelector('[data-snitt-announcer=polite]');
    const said = () => region()?.textContent ?? '';
    // The region outlives each test.
    region()?.replaceChildren();
    await render(<Page />);
    expect(said()).toBe('');
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await page.getByRole('button', { name: 'Below' }).click();
    await expect.poll(said).toBe('Sale');
  });

  it('keeps focus in the basic example when the banner goes and comes back', async () => {
    await render(<Basic />);
    (page.getByRole('button', { name: 'Dismiss' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    const again = page.getByRole('button', { name: 'Show the banner again' });
    await expect.element(again).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(again).toHaveFocus();
  });
});
