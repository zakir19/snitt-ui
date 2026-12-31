import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Blockquote, ExpandableText, Heading, List, ListItem, Text } from './typography.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const long = 'Warm, dry and light enough to pack. '.repeat(30);

describe('Typography', () => {
  it('keeps the level apart from the size', async () => {
    await render(
      <Heading level={3} size="display">
        Sale
      </Heading>,
    );
    const heading = page.getByRole('heading', { level: 3, name: 'Sale' });
    await expect.element(heading).toBeInTheDocument();
    expect(Number.parseFloat(getComputedStyle(heading.element()).fontSize)).toBeGreaterThan(30);
  });

  it('clamps text to a number of lines and still holds all of it', async () => {
    const { container } = await render(
      <Text lines={2} style={{ width: 200 }}>
        {long}
      </Text>,
    );
    const text = container.querySelector('p')!;
    expect(text.textContent).toBe(long);
    expect(text.scrollHeight).toBeGreaterThan(text.clientHeight);
  });

  it('opens and closes long text from the keyboard', async () => {
    const onOpenChange = vi.fn();
    await render(
      <ExpandableText lines={2} style={{ width: 240 }} onOpenChange={onOpenChange}>
        {long}
      </ExpandableText>,
    );
    const more = page.getByRole('button', { name: 'Show more' });
    await expect.element(more).toHaveAttribute('aria-expanded', 'false');
    await userEvent.tab();
    await expect.element(more).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const less = page.getByRole('button', { name: 'Show less' });
    await expect.element(less).toHaveAttribute('aria-expanded', 'true');
    await expect.element(less).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(more).toBeInTheDocument();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('shows no button when everything fits, and follows a controlled prop', async () => {
    const screen = await render(<ExpandableText>Short.</ExpandableText>);
    await expect.element(page.getByRole('button')).not.toBeInTheDocument();
    await screen.rerender(<ExpandableText open>Short.</ExpandableText>);
    await expect.element(page.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
  });

  it('names the quote’s author and keeps plain lists as lists', async () => {
    await render(
      <>
        <Blockquote author="Jonas Ek">Good zips.</Blockquote>
        <List variant="plain">
          <ListItem>One</ListItem>
        </List>
      </>,
    );
    await expect.element(page.getByRole('figure')).toMatchTextContent('Jonas Ek');
    await expect.element(page.getByRole('list')).toHaveAttribute('role', 'list');
  });
});
