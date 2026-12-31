import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Separator } from './separator.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const line = () => document.querySelector('[data-slot=separator]') as HTMLElement;

describe('Separator', () => {
  it('is decoration unless you say otherwise', async () => {
    await render(<Separator />);
    expect(page.getByRole('separator').query()).toBeNull();
    expect(line().getBoundingClientRect().height).toBe(1);
  });

  it('can mean something, in either direction', async () => {
    await render(
      <div style={{ display: 'flex', height: 40 }}>
        <Separator orientation="vertical" decorative={false} />
      </div>,
    );
    await expect.element(page.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    expect(line().getBoundingClientRect().height).toBe(40);
    expect(line().getBoundingClientRect().width).toBe(1);
    expect(await findViolations()).toEqual([]);
  });

  it('keeps its word readable, also as a real separator', async () => {
    const { rerender } = await render(<Separator>or</Separator>);
    await expect.element(page.getByText('or')).toBeInTheDocument();
    await rerender(<Separator decorative={false}>New</Separator>);
    await expect.element(page.getByRole('separator', { name: 'New' })).toBeInTheDocument();
    expect(await findViolations()).toEqual([]);
  });

  it('names itself with words that come in pieces', async () => {
    const count = 3;
    await render(<Separator decorative={false}>{count} new messages</Separator>);
    await expect.element(page.getByRole('separator', { name: '3 new messages' })).toBeInTheDocument();
  });
});
