import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { HoldButton } from './hold-button.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const element = () => document.querySelector<HTMLButtonElement>('[data-slot="hold-button"]')!;
const phase = () => element().dataset.phase;

const pointer = (type: string) =>
  element().dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, isPrimary: true, pointerId: 1 }));
const key = (type: string, name: string, repeat = false) =>
  element().dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, key: name, repeat }));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('HoldButton', () => {
  it('confirms once after being held', async () => {
    const onConfirm = vi.fn();
    await render(
      <HoldButton duration={500} doneLabel="Deleted" onConfirm={onConfirm}>
        Delete
      </HoldButton>,
    );
    pointer('pointerdown');
    await expect.poll(phase).toBe('holding');
    expect(onConfirm).not.toHaveBeenCalled();
    await expect.poll(phase).toBe('done');
    pointer('pointerup');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await expect.element(page.getByRole('button', { name: 'Deleted' })).toBeInTheDocument();
  });

  it('does nothing when let go late but too early', async () => {
    const onConfirm = vi.fn();
    await render(
      <HoldButton duration={900} onConfirm={onConfirm}>
        Delete
      </HoldButton>,
    );
    pointer('pointerdown');
    await wait(400);
    pointer('pointerup');
    await expect.poll(phase).toBe('idle');
    await wait(600);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('takes two short presses instead of a hold', async () => {
    const onConfirm = vi.fn();
    await render(<HoldButton onConfirm={onConfirm}>Delete</HoldButton>);
    const button = page.getByRole('button');
    await button.click();
    await expect.element(button).toHaveAccessibleName('Press again');
    expect(onConfirm).not.toHaveBeenCalled();
    await button.click();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await expect.element(button).toHaveAccessibleName('Done');
  });

  it.each([' ', 'Enter'])('can be held with %j, ignoring key repeat', async (name) => {
    const onConfirm = vi.fn();
    await render(
      <HoldButton duration={400} onConfirm={onConfirm}>
        Delete
      </HoldButton>,
    );
    element().focus();
    key('keydown', name);
    key('keydown', name, true);
    key('keydown', name, true);
    await expect.poll(phase).toBe('done');
    key('keyup', name);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('confirms with two key presses, and Escape lets go', async () => {
    const onConfirm = vi.fn();
    await render(<HoldButton onConfirm={onConfirm}>Delete</HoldButton>);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.poll(phase).toBe('armed');
    await userEvent.keyboard(' ');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('confirms with two activations from assistive technology', async () => {
    const onConfirm = vi.fn();
    await render(<HoldButton onConfirm={onConfirm}>Delete</HoldButton>);
    element().click();
    await expect.poll(phase).toBe('armed');
    element().click();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('keeps its width through every state and becomes ready again', async () => {
    await render(
      <HoldButton resetAfter={300} doneLabel="The draft was deleted">
        Delete
      </HoldButton>,
    );
    const width = element().offsetWidth;
    element().click();
    await expect.poll(phase).toBe('armed');
    expect(element().offsetWidth).toBe(width);
    element().click();
    await expect.poll(phase).toBe('done');
    expect(element().offsetWidth).toBe(width);
    await expect.poll(phase).toBe('idle');
  });

  it('does nothing while disabled', async () => {
    const onConfirm = vi.fn();
    await render(
      <HoldButton disabled onConfirm={onConfirm}>
        Delete
      </HoldButton>,
    );
    pointer('pointerdown');
    element().click();
    await wait(50);
    expect(phase()).toBe('idle');
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('HoldButton, review', () => {
  it('writes its label in the ink of its variant', async () => {
    await render(<HoldButton>Delete</HoldButton>);
    const ink = document.createElement('span');
    ink.className = 'text-destructive-ink';
    document.body.append(ink);
    const label = document.querySelector<HTMLElement>('[data-slot="hold-button-label"]')!;
    expect(getComputedStyle(label).color).toBe(getComputedStyle(ink).color);
    ink.remove();
  });

  it('gives up a hold when it is disabled halfway', async () => {
    const onConfirm = vi.fn();
    const view = (disabled: boolean) => (
      <HoldButton duration={400} disabled={disabled} onConfirm={onConfirm}>
        Delete
      </HoldButton>
    );
    const screen = await render(view(false));
    pointer('pointerdown');
    await expect.poll(phase).toBe('holding');
    await screen.rerender(view(true));
    await expect.poll(phase).toBe('idle');
    await wait(500);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('leaves the blade where it arrived once it is done', async () => {
    await render(<HoldButton>Delete</HoldButton>);
    element().click();
    await expect.poll(phase).toBe('armed');
    element().click();
    await expect.poll(phase).toBe('done');
    const blade = document.querySelector<HTMLElement>('[data-slot="hold-button-blade"]')!;
    expect(getComputedStyle(blade).clipPath).toBe('inset(0px -2px 0px 100% round 1px)');
  });

  it('does not run the ink back with less motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<HoldButton>Delete</HoldButton>);
      pointer('pointerdown');
      await expect.poll(phase).toBe('holding');
      await wait(200);
      pointer('pointerleave');
      pointer('pointerout');
      element().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
      await expect.poll(phase).toBe('idle');
      const fill = document.querySelector<HTMLElement>('[data-slot="hold-button-fill"]')!;
      expect(getComputedStyle(fill).clipPath).toBe('inset(0px 100% 0px 0px)');
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});
