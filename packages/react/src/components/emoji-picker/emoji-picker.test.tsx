import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { EmojiPicker, type Emoji } from './emoji-picker.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const data: Emoji[] = [
  ...['😀', '😃', '😄', '😁', '😆', '😅'].map((emoji, index) => ({ emoji, name: `face ${index + 1}`, group: 'smileys' })),
  { emoji: '👍', name: 'thumbs up', group: 'people', keywords: 'like yes', tones: true },
  { emoji: '🍎', name: 'red apple', group: 'food', keywords: 'fruit' },
];

const cell = (name: string) => page.getByRole('button', { name, exact: true });
const search = () => page.getByRole('searchbox', { name: 'Search emoji' });
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('EmojiPicker', () => {
  it('has one tab stop in the grid and walks it with the arrows', async () => {
    await render(<EmojiPicker data={data} columns={4} />);
    search().element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(cell('face 1')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect.element(cell('face 6')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(cell('thumbs up')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{Home}');
    await expect.element(cell('face 5')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(cell('face 6')).toHaveFocus();
    await userEvent.keyboard('{Control>}{End}{/Control}');
    await expect.element(cell('red apple')).toHaveFocus();
    expect(document.querySelectorAll('button[data-emoji][tabindex="0"]').length).toBe(1);
    await userEvent.keyboard('{Control>}{Home}{/Control}{ArrowUp}');
    await expect.element(search()).toHaveFocus();
  });

  it('mirrors left and right in RTL', async () => {
    document.documentElement.dir = 'rtl';
    await render(<EmojiPicker data={data} columns={4} />);
    cell('face 1').element().focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(cell('face 2')).toHaveFocus();
  });

  it('searches names and keywords, announces the count and picks the first with Enter', async () => {
    const onEmojiSelect = vi.fn();
    await render(<EmojiPicker data={data} onEmojiSelect={onEmojiSelect} />);
    await search().fill('fru');
    await expect.element(cell('red apple')).toBeInTheDocument();
    await expect.element(cell('face 1')).not.toBeInTheDocument();
    await expect.poll(said).toContain('1 emoji found');
    await userEvent.keyboard('{Enter}');
    expect(onEmojiSelect).toHaveBeenCalledWith('🍎', expect.objectContaining({ name: 'red apple' }));
    await search().fill('zzzz');
    await expect.element(page.getByText('No emoji found. Try a shorter word.').first()).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(search()).toHaveValue('');
    await expect.element(cell('face 1')).toBeInTheDocument();
  });

  it('remembers what was picked, for next time', async () => {
    const onEmojiSelect = vi.fn();
    const view = await render(<EmojiPicker data={data} onEmojiSelect={onEmojiSelect} />);
    await cell('red apple').click();
    // Nothing moves under the pointer while you are still picking.
    await expect.element(page.getByRole('button', { name: 'Recently used' })).not.toBeInTheDocument();
    await view.unmount();
    await render(<EmojiPicker data={data} />);
    await expect.element(page.getByRole('button', { name: 'Recently used' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-group=recent] [data-emoji]')?.getAttribute('data-emoji')).toBe('🍎');
  });

  it('applies and remembers a skin tone', async () => {
    const onEmojiSelect = vi.fn();
    const onSkinToneChange = vi.fn();
    const view = await render(<EmojiPicker data={data} onEmojiSelect={onEmojiSelect} onSkinToneChange={onSkinToneChange} />);
    await page.getByRole('button', { name: 'Skin tone: Default' }).click();
    await expect.element(page.getByRole('button', { name: 'Default', exact: true })).toHaveFocus();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('button', { name: 'Medium', exact: true }).click();
    expect(onSkinToneChange).toHaveBeenCalledWith(3);
    await cell('thumbs up').click();
    expect(onEmojiSelect.mock.lastCall?.[0]).toBe('👍🏽');
    await view.unmount();
    await render(<EmojiPicker data={data} />);
    await expect.element(page.getByRole('button', { name: 'Skin tone: Medium' })).toBeInTheDocument();
  });

  it('marks the group in view and jumps to one', async () => {
    const many: Emoji[] = ['smileys', 'people', 'food'].flatMap((group) =>
      Array.from({ length: 80 }, (_, index) => ({ emoji: String.fromCodePoint(0x4e00 + index + group.length * 100), name: `${group} ${index}`, group })),
    );
    await render(<EmojiPicker data={many} />);
    const tab = (name: string) => page.getByRole('button', { name, exact: true });
    await expect.element(tab('Smileys')).toHaveAttribute('aria-pressed', 'true');
    await tab('Food and drink').click();
    await expect.element(tab('Food and drink')).toHaveAttribute('aria-pressed', 'true');
    const list = document.querySelector<HTMLElement>('[data-slot=emoji-picker-list]')!;
    expect(list.scrollTop).toBeGreaterThan(400);
    list.scrollTop = 0;
    await expect.element(tab('Smileys')).toHaveAttribute('aria-pressed', 'true');
  });

  it('copes with no data', async () => {
    await render(<EmojiPicker data={[]} storageKey={null} />);
    await expect.element(page.getByRole('paragraph')).toHaveTextContent('No emoji found. Try a shorter word.');
  });
});
