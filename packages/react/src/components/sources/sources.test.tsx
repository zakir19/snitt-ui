import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { InlineCitation, safeUrl, Source, Sources, SourcesList, SourcesTrigger } from './sources.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const source = { sourceId: '1', title: 'Returns', url: 'https://nordlund.example/returns', snippet: 'Thirty days.' };
const mark = page.getByRole('button', { name: 'Source 1: Returns' });

describe('Sources', () => {
  it('lets only safe addresses through', () => {
    expect(safeUrl('https://a.example/x')).toBe('https://a.example/x');
    expect(safeUrl('/help')).toBe('/help');
    expect(safeUrl('//evil.example')).toBeUndefined();
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl('data:text/html,x')).toBeUndefined();
    expect(safeUrl('not a url')).toBeUndefined();
    // Browsers drop tabs and new lines, which would turn this into another site.
    expect(safeUrl('/\t/evil.example')).toBeUndefined();
    expect(safeUrl('/\n\\evil.example')).toBeUndefined();
  });

  it('opens the card on focus, keeps it on Enter and closes on Escape', async () => {
    await render(
      <p>
        Free returns.
        <InlineCitation index={1} source={source} />
      </p>,
    );
    await userEvent.tab();
    await expect.element(page.getByText('Thirty days.')).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('Thirty days.')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByText('Thirty days.')).not.toBeInTheDocument();
    await expect.element(mark).toHaveFocus();
  });

  it('opens on a press and links safely', async () => {
    await render(<InlineCitation index={1} source={source} />);
    await mark.click();
    const link = page.getByRole('link', { name: /Returns/ });
    await expect.element(link).toHaveAttribute('rel', 'noreferrer noopener');
  });

  it('counts several sources and fills in a page number', async () => {
    await render(
      <Sources defaultOpen>
        <SourcesTrigger count={2} />
        <SourcesList>
          <Source index={1} source={{ sourceId: 'a', filename: 'returns.pdf', page: 4 }} />
        </SourcesList>
      </Sources>,
    );
    await expect.element(page.getByRole('button', { name: '2 sources' })).toBeVisible();
    await expect.element(page.getByText('Page 4')).toBeVisible();
  });

  it('shows the list and never links an unsafe address', async () => {
    await render(
      <Sources>
        <SourcesTrigger count={1} />
        <SourcesList>
          <Source index={1} source={{ ...source, url: 'javascript:alert(1)' }} />
        </SourcesList>
      </Sources>,
    );
    await page.getByRole('button', { name: '1 source' }).click();
    await expect.element(page.getByText('Returns')).toBeVisible();
    expect(page.getByRole('link').elements()).toHaveLength(0);
  });
});

describe('Sources with thin data and a keyboard', () => {
  it('falls back to the site when the title is empty', async () => {
    await render(<InlineCitation index={1} source={{ ...source, title: '' }} />);
    await expect.element(page.getByRole('button', { name: 'Source 1: nordlund.example' })).toBeVisible();
  });

  it('closes on Escape from inside the card, and stays closed', async () => {
    await render(
      <p>
        Free returns.
        <InlineCitation index={1} source={source} />
      </p>,
    );
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(page.getByRole('link')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(mark).toHaveFocus();
    await expect.element(page.getByText('Thirty days.')).not.toBeInTheDocument();
  });

  it('closes when focus moves past it in either direction', async () => {
    await render(
      <p>
        <button type="button">Before</button>
        <InlineCitation index={1} source={source} />
        <button type="button">After</button>
      </p>,
    );
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(page.getByText('Thirty days.')).toBeVisible();
    await userEvent.tab({ shift: true });
    await expect.element(page.getByText('Thirty days.')).not.toBeInTheDocument();
  });
});

describe('a left to right title on a right to left page', () => {
  it('is cut off at its end, not at its start', async () => {
    await render(
      <div dir="rtl">
        <Sources defaultOpen>
          <SourcesTrigger count={1} />
          <SourcesList>
            <Source index={1} source={source} />
          </SourcesList>
        </Sources>
      </div>,
    );
    const title = page.getByText('Returns', { exact: true }).element();
    expect(getComputedStyle(title).direction).toBe('ltr');
    expect(getComputedStyle(title).textAlign).toBe('right');
  });
});

describe('a source with no title', () => {
  it('does not say its site twice', async () => {
    await render(
      <Sources defaultOpen>
        <SourcesTrigger count={1} />
        <SourcesList>
          <Source index={1} source={{ sourceId: 'a', url: 'https://nordlund.example/help' }} />
        </SourcesList>
      </Sources>,
    );
    await expect.element(page.getByRole('link')).toBeVisible();
    expect(document.querySelector('[data-slot=source]')!.textContent!.match(/nordlund\.example/g)).toHaveLength(1);
  });
});
