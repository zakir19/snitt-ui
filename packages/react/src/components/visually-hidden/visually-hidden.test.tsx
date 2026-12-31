import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { SkipLink, VisuallyHidden } from './visually-hidden.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('VisuallyHidden', () => {
  it('takes no room and keeps its text', async () => {
    await render(<VisuallyHidden render={<h2 />}>Orders</VisuallyHidden>);
    const heading = page.getByRole('heading', { name: 'Orders' });
    await expect.element(heading).toBeInTheDocument();
    expect(heading.element().getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });
});

describe('SkipLink', () => {
  it('shows on focus and moves focus to its target', async () => {
    await render(
      <>
        <SkipLink />
        <div id="main">Content</div>
      </>,
    );
    const link = page.getByRole('link', { name: 'Skip to content' });
    await settled();
    expect(link.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(0);
    await userEvent.tab();
    await expect.element(link).toHaveFocus();
    await expect.poll(() => link.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement?.id).toBe('main');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  });
});
