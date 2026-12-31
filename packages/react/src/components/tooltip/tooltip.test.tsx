import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle } from '../dialog/dialog.tsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Toolbar() {
  return (
    <TooltipProvider delay={50}>
      <div style={{ display: 'flex', gap: 8, padding: 100 }}>
        <Tooltip>
          <TooltipTrigger>First</TooltipTrigger>
          <TooltipContent>Print</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger aria-label="Second">
            <span aria-hidden="true">⧉</span>
          </TooltipTrigger>
          <TooltipContent shortcut="mod+d">Duplicate this order</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

const first = page.getByRole('button', { name: 'First' });
const second = page.getByRole('button', { name: 'Second' });
const tip = page.getByRole('tooltip');

describe('Tooltip', () => {
  it('shows on focus, describes its trigger and hides on Escape', async () => {
    await render(<Toolbar />);
    await userEvent.tab();
    await expect.element(tip).toHaveTextContent('Print');
    await expect.element(first).toHaveAccessibleDescription('Print');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(tip).not.toBeInTheDocument();
    await expect.element(first).toHaveFocus();
  });

  it('does not describe a trigger with the name it already has', async () => {
    await render(<Toolbar />);
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(tip).toMatchTextContent('Duplicate this order');
    await expect.element(second).not.toHaveAttribute('aria-describedby');
  });

  it('waits for the first one, then glides to the next', async () => {
    await render(<Toolbar />);
    await first.hover();
    await expect.element(tip).toHaveTextContent('Print');
    await settled();
    const before = tip.element().getBoundingClientRect();
    await second.hover();
    await expect.element(tip).toMatchTextContent('Duplicate this order');
    const popup = tip.element();
    // It starts where the last one was and travels, instead of jumping.
    await expect.poll(() => popup.getAnimations().length).toBeGreaterThan(0);
    const animations = popup.getAnimations();
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 0;
    }
    const start = popup.getBoundingClientRect();
    expect(start.left).toBeCloseTo(before.left, -1);
    expect(start.width).toBeCloseTo(before.width, -1);
    // The new label stays on its line while the box is still narrow.
    expect(popup.querySelector<HTMLElement>('[data-tooltip-text]')!.offsetHeight).toBeLessThan(24);
    animations.forEach((animation) => animation.finish());
    await settled();
    expect(popup.getBoundingClientRect().width).toBeGreaterThan(before.width);
    expect(document.querySelectorAll('[role="tooltip"]')).toHaveLength(1);
  });

  it('does not fly in from anywhere the first time, also in StrictMode', async () => {
    await render(
      <StrictMode>
        <Toolbar />
      </StrictMode>,
    );
    // Any tooltip an earlier test left behind is too old to start from.
    await new Promise((resolve) => setTimeout(resolve, 350));
    await first.hover();
    await expect.element(tip).toBeVisible();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const moving = tip
      .element()
      .getAnimations()
      .flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
      .filter((frame) => String(frame.translate ?? 'none') !== 'none');
    expect(moving).toEqual([]);
  });

  it('takes Escape before the dialog it is in', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Tooltip>
            <TooltipTrigger>Print</TooltipTrigger>
            <TooltipContent>Print packing slip</TooltipContent>
          </Tooltip>
        </DialogContent>
      </Dialog>,
    );
    await settled();
    (page.getByRole('button', { name: 'Print', exact: true }).element() as HTMLElement).focus();
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await expect.element(tip).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(tip).not.toBeInTheDocument();
    await expect.element(page.getByRole('dialog')).toBeVisible();
  });

  it('stays while the pointer is on it', async () => {
    await render(<Toolbar />);
    await first.hover();
    await expect.element(tip).toBeVisible();
    await settled();
    await tip.hover();
    await expect.element(tip).toBeVisible();
  });
});
