import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Rewrite, RewriteCompare, RewriteText, RewriteVersions, type RewriteProps } from './rewrite.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const versions = ['The jacket is late.', 'The jacket ships on Thursday.', 'It ships on Thursday. The jacket is worth it.'];

const example = (props: Partial<RewriteProps> = {}) => (
  <Rewrite versions={versions} {...props}>
    <RewriteText marks />
    <RewriteVersions />
    <RewriteCompare />
  </Rewrite>
);

const text = (): string => document.querySelector('[data-slot="rewrite-text"] p')?.textContent ?? '';
const layer = (): Element | null => document.querySelector('[data-slot="rewrite-text"] [data-ghost]');
const button = (name: string) => page.getByRole('button', { name, exact: true });

describe('Rewrite', () => {
  it('starts with the newest version and marks what is new in it', async () => {
    await render(example({ versions: versions.slice(0, 2) }));
    expect(text()).toBe(versions[1]);
    expect([...document.querySelectorAll('ins')].map((mark) => mark.textContent?.trim())).toEqual(['ships on Thursday.']);
  });

  it('steps through the versions and says which one it is', async () => {
    const onValueChange = vi.fn();
    await render(example({ onValueChange }));
    await expect.element(button('Next version')).toHaveAttribute('aria-disabled', 'true');
    await button('Version before').click();
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    await expect.poll(text).toBe(versions[1]);
    await expect.element(page.getByText('Version 2 of 3', { exact: true })).toBeInTheDocument();
    await button('Version before').click();
    await expect.element(button('Version before')).toHaveFocus();
    await expect.element(button('Hold to see before')).toBeDisabled();
  });

  it('shows a version as soon as it is added', async () => {
    const { rerender } = await render(example({ versions: versions.slice(0, 2) }));
    await rerender(example());
    await expect.poll(text).toBe(versions[2]);
  });

  it('is a plain paragraph again once the words have arrived', async () => {
    const { rerender } = await render(<RewriteText>{versions[0]}</RewriteText>);
    expect(layer()).toBeNull();
    await rerender(<RewriteText>{versions[1]}</RewriteText>);
    expect(layer()).not.toBeNull();
    expect(layer()).toHaveAttribute('aria-hidden', 'true');
    await expect.poll(layer).toBeNull();
    expect(document.querySelector<HTMLElement>('[data-slot="rewrite-text"] p')!.style.opacity).toBe('');
  });

  it('can change again before the words have arrived', async () => {
    const { rerender } = await render(<RewriteText>{versions[0]}</RewriteText>);
    await rerender(<RewriteText>{versions[1]}</RewriteText>);
    await rerender(<RewriteText>{versions[2]}</RewriteText>);
    expect(document.querySelectorAll('[data-slot="rewrite-text"] [data-ghost]')).toHaveLength(1);
    expect(text()).toBe(versions[2]);
    await expect.poll(layer).toBeNull();
  });

  it('does not move words when more of the same text arrives', async () => {
    const { rerender } = await render(<RewriteText>The jacket</RewriteText>);
    await rerender(<RewriteText>The jacket ships</RewriteText>);
    expect(layer()).toBeNull();
    expect(text()).toBe('The jacket ships');
  });

  it('only fades with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    const { rerender } = await render(<RewriteText>{versions[0]}</RewriteText>);
    await rerender(<RewriteText>{versions[1]}</RewriteText>);
    expect(layer()).toBeNull();
    await commands.emulateMedia({ reducedMotion: null });
  });
});

describe('RewriteCompare', () => {
  it('shows the version before while a key is held', async () => {
    await render(example());
    const compare = document.querySelector<HTMLElement>('[data-slot="rewrite-compare"]')!;
    compare.focus();
    await userEvent.keyboard('{ >}');
    await expect.poll(text).toBe(versions[1]);
    expect(compare).toHaveAttribute('aria-pressed', 'true');
    await new Promise((resolve) => setTimeout(resolve, 300)); // longer than a tap
    await userEvent.keyboard('{/ }');
    await expect.poll(text).toBe(versions[2]);
  });

  it('keeps it up after a short press, until the next one', async () => {
    await render(example());
    const compare = document.querySelector<HTMLElement>('[data-slot="rewrite-compare"]')!;
    compare.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(text).toBe(versions[1]);
    expect(document.querySelectorAll('ins')).toHaveLength(0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(text).toBe(versions[2]);
    await settled();
  });

  it('works for a press without a pointer or a key', async () => {
    await render(example());
    const compare = document.querySelector<HTMLElement>('[data-slot="rewrite-compare"]')!;
    compare.click();
    await expect.poll(text).toBe(versions[1]);
    compare.click();
    await expect.poll(text).toBe(versions[2]);
  });

  it('lets go when focus leaves', async () => {
    await render(example());
    const compare = document.querySelector<HTMLElement>('[data-slot="rewrite-compare"]')!;
    compare.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(text).toBe(versions[1]);
    compare.blur();
    await expect.poll(text).toBe(versions[2]);
  });
});
