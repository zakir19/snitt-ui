import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { formatKeys, Kbd, toAriaKeys } from './kbd.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Kbd', () => {
  it('writes the keys the way each platform does', () => {
    expect(formatKeys('mod+shift+k', true)).toEqual(['⌘', '⇧', 'K']);
    expect(formatKeys('mod+shift+k', false)).toEqual(['Ctrl', 'Shift', 'K']);
    expect(formatKeys('alt+ArrowUp', false)).toEqual(['Alt', '↑']);
    expect(formatKeys('f2', false)).toEqual(['F2']);
  });

  it('gives assistive technology the standard names', () => {
    expect(toAriaKeys('mod+k', true)).toBe('Meta+K');
    expect(toAriaKeys('mod+k', false)).toBe('Control+K');
  });

  it('knows the plus key and the standard spelling of named keys', () => {
    expect(formatKeys('mod++', false)).toEqual(['Ctrl', '+']);
    expect(toAriaKeys('mod++', false)).toBe('Control+Plus');
    expect(toAriaKeys('shift+arrowup', false)).toBe('Shift+ArrowUp');
    expect(toAriaKeys('escape', false)).toBe('Escape');
  });

  it('keeps the order of the keys on a right-to-left page', async () => {
    document.documentElement.dir = 'rtl';
    const { container } = await render(<Kbd keys="mod+k" />);
    const [first, second] = [...container.querySelectorAll('kbd kbd')].map((cap) => cap.getBoundingClientRect().left);
    expect(first).toBeLessThan(second!);
    document.documentElement.dir = 'ltr';
  });

  it('switches to Apple names after hydration on a Mac', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    const { container } = await render(<Kbd keys="mod+k" />);
    const seen = [...container.querySelectorAll('kbd kbd')].map((cap) => cap.querySelector('[aria-hidden]') ?? cap);
    expect(seen.map((cap) => cap.textContent).join('')).toBe('⌘K');
    // The sign is for the eye, the name is for a screen reader.
    expect(container.querySelector('.sr-only')?.textContent).toBe('Command');
  });

  it('takes plain children', async () => {
    const { container } = await render(<Kbd>F2</Kbd>);
    expect(container.textContent).toBe('F2');
  });
});
