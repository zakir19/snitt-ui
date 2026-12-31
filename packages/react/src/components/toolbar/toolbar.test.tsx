import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ToggleGroup, ToggleGroupItem } from '../toggle-group/toggle-group.tsx';
import { Toolbar, ToolbarButton, ToolbarInput, ToolbarLink, ToolbarSeparator } from './toolbar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name, exact: true });

function Example({ onSend }: { onSend?: () => void }) {
  return (
    <>
      <Toolbar aria-label="Order">
        <ToolbarButton onClick={onSend}>Send</ToolbarButton>
        <ToolbarButton disabled>Print</ToolbarButton>
        <ToolbarSeparator />
        <ToggleGroup multiple aria-label="Style">
          <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
        </ToggleGroup>
        <ToolbarLink href="#log">Log</ToolbarLink>
        <ToolbarInput aria-label="Find" />
      </Toolbar>
      <button type="button">After</button>
    </>
  );
}

describe('Toolbar', () => {
  it('is one tab stop and moves with the arrow keys, over a toggle group too', async () => {
    const onSend = vi.fn();
    await render(<Example onSend={onSend} />);
    await userEvent.tab();
    await expect.element(button('Send')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(button('Print')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(button('Bold')).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(button('Bold')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(button('Print')).toHaveFocus();
    await userEvent.tab();
    await expect.element(button('After')).toHaveFocus();
  });

  it('moves one plate with the pointer and takes it away on leave', async () => {
    await render(<Example />);
    await button('Send').hover();
    await expect.element(button('Send')).toHaveAttribute('data-hover');
    await button('Bold').hover();
    await expect.element(button('Bold')).toHaveAttribute('data-hover');
    await expect.element(button('Send')).not.toHaveAttribute('data-hover');
    await button('After').hover();
    await expect.element(button('Bold')).not.toHaveAttribute('data-hover');
  });

  it('keeps one plate when the app holds a ref to the bar', async () => {
    const ref = createRef<HTMLDivElement>();
    await render(
      <Toolbar ref={ref} aria-label="Order">
        <ToolbarButton>Send</ToolbarButton>
        <ToolbarButton>Print</ToolbarButton>
      </Toolbar>,
    );
    expect(ref.current?.getAttribute('data-slot')).toBe('toolbar');
    await button('Send').hover();
    await button('Print').hover();
    await expect.element(button('Print')).toHaveAttribute('data-hover');
    await expect.element(button('Send')).not.toHaveAttribute('data-hover');
  });

  it('lets the plate up again when a press ends off the bar', async () => {
    await render(<Example />);
    const bar = page.getByRole('toolbar').element();
    for (const type of ['pointercancel', 'pointerout']) {
      bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      expect(bar.hasAttribute('data-down')).toBe(true);
      bar.dispatchEvent(new PointerEvent(type, { bubbles: true, relatedTarget: document.body }));
      expect(bar.hasAttribute('data-down')).toBe(false);
    }
  });

  // The look itself is checked with `pnpm shot --forced`: emulating forced colours
  // here would leak into the test files that share the page.
  it('keeps a tool that is on readable in forced colours', async () => {
    await render(
      <Toolbar aria-label="Style">
        <ToolbarButton aria-pressed="true">Pinned</ToolbarButton>
      </Toolbar>,
    );
    await expect.element(button('Pinned')).toHaveClass('forced-colors:aria-pressed:text-[HighlightText]');
  });

  it('has a named toolbar and passes axe in both modes', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('toolbar', { name: 'Order' })).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });
});
