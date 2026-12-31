import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Button, ButtonIcon, LinkButton } from './button.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Button', () => {
  it('runs on click, Enter and Space', async () => {
    const onClick = vi.fn();
    await render(<Button onClick={onClick}>Save</Button>);

    await page.getByRole('button', { name: 'Save' }).click();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');

    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does not submit a form unless asked to', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    await render(
      <form onSubmit={onSubmit}>
        <Button>Plain</Button>
        <Button type="submit">Send</Button>
      </form>,
    );

    await page.getByRole('button', { name: 'Plain' }).click();
    expect(onSubmit).not.toHaveBeenCalled();
    await page.getByRole('button', { name: 'Send' }).click();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('keeps focus and width while loading, and ignores presses', async () => {
    const onClick = vi.fn();
    function Example() {
      const [loading, setLoading] = useState(false);
      return (
        <Button
          loading={loading}
          onClick={() => {
            onClick();
            setLoading(true);
          }}
        >
          Save changes
        </Button>
      );
    }
    await render(<Example />);
    const button = page.getByRole('button', { name: 'Save changes' });
    const width = button.element().getBoundingClientRect().width;

    await button.click();
    await expect.element(button).toHaveAttribute('aria-busy', 'true');
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
    await expect.element(button).toHaveFocus();
    expect(button.element().getBoundingClientRect().width).toBeCloseTo(width, 0);

    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('announces that it is loading', async () => {
    await render(
      <Button loading loadingText="Publishing…">
        Publish
      </Button>,
    );
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain('Publishing…');
  });

  it('announces the wait in the language of the app', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ button: { loading: 'Läser in' } }}>
        <Button loading>Spara</Button>
      </LocaleProvider>,
    );
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain('Läser in');
  });

  it('does not send a form again while it loads', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    await render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" loading>
          Send
        </Button>
      </form>,
    );
    await page.getByRole('textbox', { name: 'Name' }).click();
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps its label in the middle when it is wider, unless told otherwise', async () => {
    await render(
      <div style={{ width: 400 }}>
        <Button className="w-full">Save customer</Button>
        <Button className="w-full justify-start">Add a note</Button>
      </div>,
    );
    const gaps = (name: string): [number, number] => {
      const button = page.getByRole('button', { name }).element();
      const range = document.createRange();
      range.selectNodeContents(button);
      const words = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode()!;
      range.selectNodeContents(words);
      const inner = range.getBoundingClientRect();
      const outer = button.getBoundingClientRect();
      return [inner.left - outer.left, outer.right - inner.right];
    };
    const [before, after] = gaps('Save customer');
    expect(Math.abs(before - after)).toBeLessThan(1.5);
    expect(gaps('Add a note')[0]).toBeLessThan(24);
  });

  it('lets a class name win over the variant', async () => {
    await render(<Button className="h-20 bg-destructive">Big</Button>);
    const button = page.getByRole('button').element();
    expect(button.classList.contains('h-9')).toBe(false);
    expect(button.getBoundingClientRect().height).toBe(80);
  });

  it('forwards the ref', async () => {
    const ref = createRef<HTMLButtonElement>();
    await render(<Button ref={ref}>Save</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});

describe('LinkButton', () => {
  it('stays a link', async () => {
    await render(<LinkButton href="/billing">Billing</LinkButton>);
    await expect.element(page.getByRole('link', { name: 'Billing' })).toHaveAttribute('href', '/billing');
    expect(page.getByRole('button').query()).toBeNull();
  });

  it('renders your router link and keeps its own props', async () => {
    const RouterLink = ({ to, ...props }: { to: string } & React.ComponentProps<'a'>) => (
      <a href={`#${to}`} data-router {...props} />
    );
    await render(<LinkButton render={<RouterLink to="/orders" />}>Orders</LinkButton>);
    const link = page.getByRole('link', { name: 'Orders' });
    await expect.element(link).toHaveAttribute('href', '#/orders');
    await expect.element(link).toHaveAttribute('data-router');
    await expect.element(link).toHaveAttribute('data-slot', 'link-button');
  });
});

describe('ButtonIcon', () => {
  const piece = () => document.querySelector<HTMLElement>('[data-slot=button-icon]')!;

  it('is a square piece at the end you choose, and the page shows between it and the words', async () => {
    const { rerender } = await render(
      <Button>
        <ButtonIcon>
          <svg />
        </ButtonIcon>
        New order
      </Button>,
    );
    const button = page.getByRole('button', { name: 'New order', exact: true }).element();
    const outer = button.getBoundingClientRect();
    expect(piece().getBoundingClientRect().left).toBeCloseTo(outer.left, 0);
    expect(piece().getBoundingClientRect().width).toBeCloseTo(outer.height, 0);
    // The button hands its colour on instead of painting it, so nothing fills the cut.
    expect(getComputedStyle(button).backgroundClip).toBe('text');
    expect(getComputedStyle(piece()).backgroundColor).toBe(getComputedStyle(button).backgroundColor);
    const words = parseFloat(getComputedStyle(button, '::before').left);
    expect(words).toBeGreaterThan(piece().offsetLeft + piece().offsetWidth);

    await rerender(
      <Button>
        Download
        <ButtonIcon side="end">
          <svg />
        </ButtonIcon>
      </Button>,
    );
    expect(piece().getBoundingClientRect().right).toBeCloseTo(button.getBoundingClientRect().right, 0);
  });

  it('gives its place to the spinner while the words stay', async () => {
    const { rerender } = await render(
      <Button>
        <ButtonIcon>
          <svg data-testid="plus" />
        </ButtonIcon>
        Save
      </Button>,
    );
    const button = page.getByRole('button', { name: 'Save' });
    const width = button.element().getBoundingClientRect().width;
    await rerender(
      <Button loading>
        <ButtonIcon>
          <svg data-testid="plus" />
        </ButtonIcon>
        Save
      </Button>,
    );
    expect(piece().querySelector('[data-slot=spinner]')).not.toBeNull();
    // Only the one in the piece can be seen.
    const seen = [...button.element().querySelectorAll('[data-slot=spinner]')].filter((node) => node.checkVisibility());
    expect(seen).toHaveLength(1);
    expect(button.element().getBoundingClientRect().width).toBeCloseTo(width, 0);
  });

  it('keeps the corners a group gives it', async () => {
    await render(
      <Button className="rounded-none">
        <ButtonIcon>
          <svg />
        </ButtonIcon>
        New
      </Button>,
    );
    expect(getComputedStyle(piece()).borderStartStartRadius).toBe('0px');
  });
});
