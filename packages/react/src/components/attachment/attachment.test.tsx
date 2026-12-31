import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations } from '../../../test/a11y.ts';
import { AttachmentFile, AttachmentGroup, type AttachmentState } from './attachment.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const spoken = (): string =>
  [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join('|');

describe('AttachmentFile', () => {
  it('shows name, size and type, and hands focus on when removed', async () => {
    function Example() {
      const [names, setNames] = useState(['a.pdf', 'b.pdf', 'c.pdf']);
      return (
        <AttachmentGroup>
          {names.map((name) => (
            <AttachmentFile key={name} name={name} size={84_000} onRemove={() => setNames((all) => all.filter((n) => n !== name))} />
          ))}
        </AttachmentGroup>
      );
    }
    await render(<Example />);
    expect(document.body.textContent).toContain('84 kB');
    await page.getByRole('button', { name: 'Remove b.pdf' }).click();
    await expect.element(page.getByRole('button', { name: 'Remove c.pdf', exact: true })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Remove a.pdf', exact: true })).toHaveFocus();
  });

  it('reports progress and announces the end', async () => {
    function Example() {
      const [state, setState] = useState<AttachmentState>('uploading');
      return (
        <>
          <AttachmentFile name="note.pdf" state={state} progress={40} />
          <button type="button" onClick={() => setState('done')}>
            Finish
          </button>
        </>
      );
    }
    await render(<Example />);
    await expect.element(page.getByRole('progressbar', { name: 'Uploading note.pdf' })).toHaveAttribute('aria-valuenow', '40');
    await page.getByRole('button', { name: 'Finish' }).click();
    await expect.poll(spoken).toContain('note.pdf uploaded');
    expect(page.getByRole('progressbar').query()).toBeNull();
  });

  it('shows what went wrong and offers to try again', async () => {
    const onRetry = vi.fn();
    await render(<AttachmentFile name="x.csv" state="error" error="Too large." onRetry={onRetry} onRemove={() => {}} />);
    await expect.element(page.getByText('Too large.')).toBeVisible();
    await page.getByRole('button', { name: 'Upload x.csv again' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('makes a thumbnail for a picked picture and previews it', async () => {
    const bytes = await (await fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=')).blob();
    await render(<AttachmentFile file={new File([bytes], 'dot.gif', { type: 'image/gif' })} />);
    await page.getByRole('button', { name: 'Preview dot.gif' }).click();
    await expect.element(page.getByRole('dialog', { name: 'dot.gif' })).toBeVisible();
    expect(await findViolations()).toEqual([]);
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('button', { name: 'Preview dot.gif' })).toHaveFocus();
  });

  it('keeps a very long name inside the tile', async () => {
    await render(<AttachmentFile name={`${'very-long-name-'.repeat(20)}.pdf`} onRemove={() => {}} />);
    const tile = document.querySelector('[data-slot=attachment]') as HTMLElement;
    expect(tile.scrollWidth).toBeLessThanOrEqual(tile.clientWidth + 1);
  });
});

describe('retry without a remove button', () => {
  it('keeps focus on the file', async () => {
    function Example() {
      const [state, setState] = useState<AttachmentState>('error');
      return <AttachmentFile name="x.csv" state={state} onRetry={() => setState('uploading')} />;
    }
    await render(<Example />);
    await page.getByRole('button', { name: 'Upload x.csv again' }).click();
    await expect.poll(() => document.activeElement?.getAttribute('data-slot')).toBe('attachment');
  });
});

describe('a left to right name on a right to left page', () => {
  it('lines up with the rest of the tile', async () => {
    await render(
      <div dir="rtl">
        <AttachmentFile name="Invoice 2041.pdf" size={84_000} />
      </div>,
    );
    const title = document.querySelector('[data-slot=attachment-title]') as HTMLElement;
    expect(getComputedStyle(title).direction).toBe('ltr');
    expect(getComputedStyle(title).textAlign).toBe('right');
  });
});

describe('a size on a right to left page', () => {
  it('keeps the number before its unit', async () => {
    await render(
      <div dir="rtl">
        <AttachmentFile name="a.pdf" size={84_000} />
      </div>,
    );
    const description = document.querySelector('[data-slot=attachment-description]') as HTMLElement;
    expect(description.querySelector('bdi')?.textContent).toBe('84 kB');
  });
});

describe('a file that is being processed', () => {
  it('does not say it is still uploading', async () => {
    await render(<AttachmentFile name="x.csv" state="processing" />);
    await expect.element(page.getByRole('progressbar', { name: 'Processing x.csv' })).toBeInTheDocument();
    // The bar is as wide as its track and only drawn shorter, so it can travel on from here.
    const track = page.getByRole('progressbar', { name: 'Processing x.csv' }).element() as HTMLElement;
    expect((track.firstElementChild as HTMLElement).offsetWidth).toBe(track.offsetWidth);
  });
});
