import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { ComponentProps } from 'react';
import { describeExamples } from '../../../test/examples.tsx';
import { Link } from './link.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Link', () => {
  it('is a plain link for addresses inside the app', async () => {
    await render(<Link href="/orders">Orders</Link>);
    const link = page.getByRole('link', { name: 'Orders', exact: true });
    await expect.element(link).toHaveAttribute('href', '/orders');
    expect(link.element().querySelector('svg')).toBeNull();
  });

  it('marks and announces a link that leaves the site', async () => {
    await render(<Link href="https://carrier.example">Carrier</Link>);
    await expect.element(page.getByRole('link', { name: 'Carrier (external site)' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="link"] svg')).not.toBeNull();
  });

  it('says when it opens a new tab, and protects the opener', async () => {
    await render(
      <Link href="/terms" target="_blank">
        Terms
      </Link>,
    );
    const link = page.getByRole('link', { name: 'Terms (opens in a new tab)' });
    await expect.element(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('can be told that a full address is its own', async () => {
    await render(
      <Link href="https://nordlund.example/shop" external={false}>
        Shop
      </Link>,
    );
    await expect.element(page.getByRole('link', { name: 'Shop', exact: true })).toBeInTheDocument();
  });

  it('works with a router link and keeps both click handlers and classes', async () => {
    const onClick = vi.fn();
    function RouterLink({ to, ...props }: ComponentProps<'a'> & { to: string }) {
      return <a href={`#${to}`} {...props} />;
    }
    await render(
      <Link className="font-bold" render={<RouterLink to="x" onClick={(event) => event.preventDefault()} />} onClick={onClick}>
        Products
      </Link>,
    );
    const link = page.getByRole('link', { name: 'Products' });
    await expect.element(link).toHaveAttribute('href', '#x');
    await expect.element(link).toHaveClass('snitt-link', 'font-bold');
    await link.click();
    expect(onClick).toHaveBeenCalled();
  });

  it('takes focus with Tab and draws the whole line', async () => {
    await render(<Link href="#a">Policy</Link>);
    await userEvent.tab();
    const link = page.getByRole('link', { name: 'Policy' });
    await expect.element(link).toHaveFocus();
    await expect.poll(() => getComputedStyle(link.element()).getPropertyValue('--snitt-line')).toBe('100%');
  });
});
