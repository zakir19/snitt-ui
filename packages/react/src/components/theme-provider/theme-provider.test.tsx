import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Switch } from '../switch/switch.tsx';
import { Theme, ThemeProvider, ThemeScript, ThemeToggle, useTheme } from './theme-provider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const root = document.documentElement;
const toggle = page.getByRole('button', { name: 'Dark theme' });

afterEach(async () => {
  window.localStorage.clear();
  root.className = '';
  root.style.colorScheme = '';
  await commands.emulateMedia({ colorScheme: 'light' });
});

function State() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <>
      <p data-testid="state">
        {theme} {resolvedTheme}
      </p>
      <button type="button" onClick={() => setTheme('system')}>
        System
      </button>
    </>
  );
}

const state = page.getByTestId('state');

describe('ThemeProvider', () => {
  it('follows the system until someone chooses, and remembers', async () => {
    await commands.emulateMedia({ colorScheme: 'dark' });
    const screen = await render(
      <ThemeProvider storageKey="t" animate={false}>
        <ThemeToggle />
        <State />
      </ThemeProvider>,
    );
    await expect.element(state).toHaveTextContent('system dark');
    expect(root.classList.contains('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
    await toggle.click();
    await expect.element(state).toHaveTextContent('light light');
    expect(root.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('t')).toBe('light');
    await page.getByRole('button', { name: 'System' }).click();
    await expect.element(state).toHaveTextContent('system dark');
    await screen.unmount();
  });

  it('hears a change made in another tab', async () => {
    await render(
      <ThemeProvider storageKey="t">
        <State />
      </ThemeProvider>,
    );
    window.localStorage.setItem('t', 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 't' }));
    await expect.element(state).toHaveTextContent('dark dark');
    await expect.poll(() => root.classList.contains('dark')).toBe(true);
  });

  it('changes the theme from the keyboard without a view transition', async () => {
    const start = vi.spyOn(document, 'startViewTransition');
    await render(<ThemeToggle />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(start).not.toHaveBeenCalled();
    await expect.poll(() => root.hasAttribute('data-snitt-still')).toBe(false);
    start.mockRestore();
  });

  it('wipes from the button on a press, and cleans up', async () => {
    const start = vi.spyOn(document, 'startViewTransition');
    await render(<ThemeToggle />);
    await toggle.click();
    expect(start).toHaveBeenCalledTimes(1);
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => root.hasAttribute('data-snitt-wipe')).toBe(false);
    expect(root.hasAttribute('data-snitt-still')).toBe(false);
    start.mockRestore();
  });
});

describe('ThemeToggle without a provider', () => {
  it('puts the page in the mode it says it is in', async () => {
    await commands.emulateMedia({ colorScheme: 'dark' });
    await render(<ThemeToggle />);
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => root.classList.contains('dark')).toBe(true);
  });
});

describe('ThemeScript', () => {
  it('sets the class on the server-rendered page, with its nonce', async () => {
    const html = renderToString(<ThemeScript storageKey="t" defaultTheme="dark" nonce="abc" />);
    expect(html).toContain('nonce="abc"');
    const code = /<script[^>]*>(.*)<\/script>/s.exec(html)![1]!;
    // Running the string is the point: it is what the browser will do before React.
    await act(async () => new Function(code)());
    expect(root.className).toBe('dark');
    window.localStorage.setItem('t', 'light');
    new Function(code)();
    expect(root.className).toBe('light');
  });

  it('cannot be ended early by a value', () => {
    expect(renderToString(<ThemeScript storageKey="</script><script>x" />).match(/<\/script>/g)).toHaveLength(1);
  });
});

describe('Theme', () => {
  it('reaches what is drawn in our own stylesheets too, such as a switch', async () => {
    const colour = (element: Element) => getComputedStyle(element).getPropertyValue('--color-primary');
    await render(
      <>
        <Switch aria-label="Outside" defaultChecked />
        <Theme brand="#b45309">
          <Switch aria-label="Inside" defaultChecked />
        </Theme>
      </>,
    );
    const [outside, inside] = ['Outside', 'Inside'].map((name) => page.getByRole('switch', { name }).element());
    expect(colour(inside!)).toBe(getComputedStyle(inside!).getPropertyValue('--primary'));
    expect(colour(inside!)).not.toBe(colour(outside!));
  });

  it('gives one part its own colour and corners', async () => {
    await render(
      <>
        <Theme brand="#0f766e" radius={4}>
          <div data-testid="inside">a</div>
        </Theme>
        <div data-testid="outside">b</div>
      </>,
    );
    const value = (id: string, name: string) =>
      getComputedStyle(page.getByTestId(id).element()).getPropertyValue(name);
    expect(value('inside', '--primary')).not.toBe(value('outside', '--primary'));
    expect(value('inside', '--radius')).toBe('0.25rem');
  });
});
