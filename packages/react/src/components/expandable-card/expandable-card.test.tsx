import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardHeader,
  ExpandableCardMedia,
  ExpandableCardTitle,
  ExpandableCardTrigger,
  type ExpandableCardProps,
} from './expandable-card.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example({ lines = 2, ...props }: Partial<ExpandableCardProps> & { lines?: number }) {
  return (
    <ExpandableCard {...props}>
      <ExpandableCardTrigger style={{ width: 200 }}>
        <ExpandableCardMedia />
        <ExpandableCardHeader>
          <ExpandableCardTitle>Shell jacket</ExpandableCardTitle>
          <ExpandableCardDescription>Waterproof</ExpandableCardDescription>
        </ExpandableCardHeader>
      </ExpandableCardTrigger>
      <ExpandableCardContent>
        <ExpandableCardMedia />
        <ExpandableCardHeader>
          <ExpandableCardTitle>Shell jacket</ExpandableCardTitle>
          <ExpandableCardDescription>Waterproof</ExpandableCardDescription>
        </ExpandableCardHeader>
        <ExpandableCardBody>
          {Array.from({ length: lines }, (_, at) => (
            <p key={at}>Three layers and taped seams.</p>
          ))}
        </ExpandableCardBody>
      </ExpandableCardContent>
    </ExpandableCard>
  );
}

const card = page.getByRole('button', { name: 'Shell jacket' });
const dialog = page.getByRole('dialog', { name: 'Shell jacket' });
const close = page.getByRole('button', { name: 'Close' });
const surface = () => document.querySelector<HTMLElement>('[data-slot=expandable-card]')!;

describe('ExpandableCard', () => {
  it('opens a named and described dialog, and passes axe in both modes', async () => {
    await render(<Example />);
    await card.click();
    await expect.element(dialog).toHaveAccessibleDescription('Waterproof');
    await expect.element(close).toHaveFocus();
    expect(surface().style.opacity).toBe('0');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('opens from the keyboard, traps focus, closes and gives focus back', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await userEvent.tab();
    await expect.element(card).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(dialog).toBeVisible();
    for (let step = 0; step < 3; step += 1) {
      await userEvent.tab();
      expect(dialog.element().contains(document.activeElement)).toBe(true);
    }
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await expect.element(card).toHaveFocus();
    expect(surface().style.opacity).toBe('');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('starts at the card’s place and size', async () => {
    await render(<Example />);
    const from = surface().getBoundingClientRect();
    await card.click();
    await expect.poll(() => dialog.query()?.getAnimations().length).toBeGreaterThan(0);
    const popup = dialog.element() as HTMLElement;
    const all = document.getAnimations();
    for (const animation of all) {
      animation.pause();
      animation.currentTime = 0;
    }
    const at = popup.getBoundingClientRect();
    expect(at.left).toBeCloseTo(from.left, 0);
    expect(at.top).toBeCloseTo(from.top, 0);
    const media = popup.querySelector('[data-slot=expandable-card-media]')!.getBoundingClientRect();
    // The picture covers the card's picture, so its middle is the same.
    const small = surface().querySelector('[data-slot=expandable-card-media]')!.getBoundingClientRect();
    expect(media.left + media.width / 2).toBeCloseTo(small.left + small.width / 2, 0);
    all.forEach((animation) => animation.finish());
    await settled();
    expect(popup.getAnimations()).toHaveLength(0);
  });

  it('can be closed halfway and opened again', async () => {
    await render(<Example />);
    await card.click();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await card.click();
    await settled();
    await expect.element(dialog).toBeVisible();
    expect(dialog.element().getBoundingClientRect().width).toBeCloseTo(576, 0);
  });

  it('keeps the close button in view over long content and closes from a scrolled place', async () => {
    await render(<Example lines={80} />);
    await card.click();
    await settled();
    dialog.element().scrollTop = 600;
    await expect.element(close).toBeInViewport();
    await close.click();
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('fades in place with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<Example />);
      await card.click();
      await expect.element(dialog).toBeVisible();
      expect(getComputedStyle(dialog.element()).translate).toBe('none');
      await userEvent.keyboard('{Escape}');
      await expect.element(dialog).not.toBeInTheDocument();
    } finally {
      await commands.emulateMedia({ reducedMotion: null });
    }
  });
});
