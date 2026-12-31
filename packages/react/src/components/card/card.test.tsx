import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Theme } from '../theme-provider/theme-provider.tsx';
import { Card, CardAction, CardContent, CardFooter, CardGroup, CardHeader, CardLink, CardTitle } from './card.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const card = () => document.querySelector('[data-slot=card]') as HTMLElement;

describe('Card', () => {
  it('follows the link from anywhere, and leaves other buttons working', async () => {
    const onLink = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const onStar = vi.fn();
    await render(
      <Card style={{ width: 300 }}>
        <CardHeader>
          <CardTitle render={<h3 />}>
            <CardLink href="#jacket" onClick={onLink}>
              Jacket
            </CardLink>
          </CardTitle>
          <CardAction>
            <button type="button" onClick={onStar}>
              Star
            </button>
          </CardAction>
        </CardHeader>
        <CardContent>Three layers</CardContent>
      </Card>,
    );
    await expect.element(page.getByRole('heading', { level: 3, name: 'Jacket' })).toBeInTheDocument();
    const box = card().getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.bottom - 24);
    expect(hit?.closest('[data-slot=card-link]')).not.toBeNull();
    await page.getByRole('button', { name: 'Star' }).click();
    expect(onStar).toHaveBeenCalledOnce();
    expect(onLink).not.toHaveBeenCalled();
    await page.getByRole('link', { name: 'Jacket' }).click({ force: true });
    expect(onLink).toHaveBeenCalledOnce();
  });

  it('rounds off under the pointer only when it is a link, and rings the card', async () => {
    await render(
      <>
        <Card>
          <CardContent>Plain</CardContent>
        </Card>
        <Card>
          <CardLink href="#a">Linked</CardLink>
        </Card>
      </>,
    );
    const [plain, linked] = [...document.querySelectorAll<HTMLElement>('[data-slot=card]')];
    const corner = (element: HTMLElement) => getComputedStyle(element).borderTopLeftRadius;
    await page.getByText('Plain').hover();
    await settled();
    expect(corner(plain!)).toBe('14px');
    await page.getByRole('link').hover();
    await settled();
    expect(corner(linked!)).toBe('24px');
    await userEvent.tab();
    expect(getComputedStyle(linked!).outlineStyle).toBe('solid');
  });

  it('pads for a footer', async () => {
    await render(
      <Card>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    expect(getComputedStyle(card()).paddingBottom).toBe('0px');
  });
});

describe('Card focus', () => {
  it('draws one ring, that the corners of a group do not cut off', async () => {
    await render(
      <CardGroup>
        <Card>
          <CardLink href="#a">Orders</CardLink>
        </Card>
        <Card>
          <CardLink href="#b">Returns</CardLink>
        </Card>
      </CardGroup>,
    );
    await userEvent.tab();
    await settled();
    const linked = card();
    const group = document.querySelector('[data-slot=card-group]')!;
    expect(getComputedStyle(linked).borderTopLeftRadius).toBe(getComputedStyle(group).borderTopLeftRadius);
    // The card carries the ring, so the browser must not draw another round the words.
    expect(getComputedStyle(page.getByRole('link', { name: 'Orders' }).element()).outlineStyle).toBe('none');
  });
});

describe('Blocks on surfaces', () => {
  /** What is painted, as numbers, because the same white can be written in several ways. */
  const paint = (value: string): number[] => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    canvas.fillStyle = value;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  };
  const fill = (id: string) => paint(getComputedStyle(page.getByTestId(id).element()).backgroundColor);
  const token = (name: string, within = 'page') => {
    const probe = document.createElement('i');
    probe.style.backgroundColor = `var(--${name})`;
    page.getByTestId(within).element().append(probe);
    const { backgroundColor } = getComputedStyle(probe);
    probe.remove();
    return paint(backgroundColor);
  };
  /** How far two colours are apart. One step is rounding. */
  const apart = (one: number[], other: number[]) => Math.max(...one.map((value, at) => Math.abs(value - other[at]!)));

  it('are white on the page, grey on a card, and white again inside a grey one', async () => {
    await render(
      <div data-testid="page">
        <div data-testid="on-page" className="bg-block">
          <div data-testid="in-white" className="bg-block" />
        </div>
        <Card>
          <div data-testid="on-card" className="bg-block">
            <div data-testid="in-grey" className="bg-block" />
          </div>
          <div className="bg-background">
            <div data-testid="on-background" className="bg-block" />
          </div>
        </Card>
      </div>,
    );
    expect(apart(fill('on-page'), token('card'))).toBeLessThanOrEqual(1);
    expect(apart(fill('in-white'), token('secondary'))).toBeLessThanOrEqual(1);
    expect(apart(fill('on-card'), token('secondary'))).toBeLessThanOrEqual(1);
    expect(apart(fill('in-grey'), token('card'))).toBeLessThanOrEqual(1);
    expect(apart(fill('on-background'), token('card'))).toBeLessThanOrEqual(1);
  });

  it('take the colours of the theme they are in, and the place they lie on', async () => {
    await render(
      <div data-testid="page" className="dark">
        <div data-testid="on-page" className="bg-block" />
        <Card>
          <Theme data-testid="inner" brand="#b45309" mode="light">
            <div data-testid="on-card" className="bg-block" />
          </Theme>
        </Card>
      </div>,
    );
    expect(apart(fill('on-page'), token('card'))).toBeLessThanOrEqual(1);
    expect(apart(fill('on-card'), token('secondary', 'inner'))).toBeLessThanOrEqual(1);
  });

  it('can be seen in a theme where the page is as white as the cards', async () => {
    await render(
      <div data-testid="page" style={{ '--background': '#fff', '--card': '#fff', '--secondary': '#f4f4f5' } as React.CSSProperties}>
        <div data-testid="on-page" className="bg-block" />
      </div>,
    );
    expect(Math.max(...fill('on-page').slice(0, 3))).toBeLessThan(248);
  });
});
