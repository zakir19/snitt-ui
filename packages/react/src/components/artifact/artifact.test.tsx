import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Artifact, ArtifactLayout, frameDocument } from './artifact.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name, exact: true });
const radio = (name: string) => page.getByRole('radio', { name, exact: true });
const frame = () => document.querySelector('iframe');
const versions = [
  { id: 'a', content: 'first' },
  { id: 'b', content: 'second' },
];

function Shell() {
  const [open, setOpen] = useState(false);
  return (
    <ArtifactLayout className="h-80" open={open} onOpenChange={setOpen} panel={<Artifact title="Letter" content="Hello" />}>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
    </ArtifactLayout>
  );
}

describe('Artifact', () => {
  it('shuts generated HTML in', async () => {
    await render(<Artifact title="Page" language="html" content="<p>hi</p><script>parent.postMessage('x','*')</script>" />);
    expect(frame()?.getAttribute('sandbox')).toBe('');
    expect(frame()?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(frame()?.srcdoc.indexOf('Content-Security-Policy')).toBeLessThan(frame()!.srcdoc.indexOf('<p>hi'));
    expect(frameDocument('', false)).toContain("default-src 'none'");
    expect(frameDocument('', false)).not.toContain('script-src');
  });

  it('lets scripts run only when asked, and never as your origin', async () => {
    const heard: string[] = [];
    const listen = (event: MessageEvent) => heard.push(`${event.origin}:${String(event.data)}`);
    addEventListener('message', listen);
    await render(
      <Artifact title="Page" language="html" allowScripts content="<script>parent.postMessage('ran','*')</script>" />,
    );
    expect(frame()?.getAttribute('sandbox')).toBe('allow-scripts');
    await expect.poll(() => heard).toContain('null:ran');
    removeEventListener('message', listen);
  });

  it('shows the newest version, steps back, and follows new ones', async () => {
    const onVersionChange = vi.fn();
    const screen = await render(<Artifact title="Notes" versions={versions} onVersionChange={onVersionChange} />);
    const code = page.getByRole('region', { name: 'Notes, Code' });
    await expect.element(code).toMatchTextContent('second');
    await expect.element(page.getByText('Version 2 of 2', { exact: true })).toBeInTheDocument();
    await button('Previous version').click();
    expect(onVersionChange).toHaveBeenLastCalledWith('a');
    await expect.element(code).toMatchTextContent('first');
    await screen.rerender(<Artifact title="Notes" versions={[...versions, { id: 'c', content: 'third' }]} />);
    await expect.element(code).toMatchTextContent('first');
    await button('Next version').click();
    await button('Next version').click();
    await screen.rerender(<Artifact title="Notes" versions={[...versions, { id: 'c', content: 'third' }, { id: 'd', content: 'fourth' }]} />);
    await expect.element(code).toMatchTextContent('fourth');
    await expect.element(button('Next version')).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the source while it is written, then the preview', async () => {
    const screen = await render(<Artifact title="Page" language="html" streaming content="<p>ha" />);
    expect(frame()).toBeNull();
    // In the header. The same word is also said out loud.
    await expect.element(page.elementLocator(document.querySelector('[data-slot=artifact-header]')!).getByText('Writing')).toBeInTheDocument();
    await expect.element(button('Download')).toHaveAttribute('aria-disabled', 'true');
    await screen.rerender(<Artifact title="Page" language="html" content="<p>half</p>" />);
    expect(frame()).not.toBeNull();
    await radio('Code').click();
    await expect.element(radio('Code')).toBeChecked();
    expect(frame()).toBeNull();
    await screen.rerender(<Artifact title="Page" language="html" />);
    await expect.element(page.getByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('parts from the chat, takes focus, and gives it back on Escape', async () => {
    await render(<Shell />);
    await button('Open').click();
    await expect.poll(() => document.activeElement?.textContent).toContain('Hello');
    const handle = page.getByRole('separator', { name: 'Resize panel' });
    await expect.element(handle).toHaveAttribute('aria-valuenow', '52');
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(handle).toHaveAttribute('aria-valuenow', '56');
    await userEvent.keyboard('{End}');
    await expect.element(handle).toHaveAttribute('aria-valuenow', '70');
    expect(await findViolations()).toEqual([]);
    await userEvent.keyboard('{Tab}');
    await userEvent.keyboard('{Escape}');
    await expect.element(button('Open')).toHaveFocus();
    await expect.poll(() => document.querySelector('[data-slot=artifact]')).toBeNull();
  });

  it('fills a phone screen as a dialog named by its title', async () => {
    await page.viewport(360, 640);
    await render(<Shell />);
    await button('Open').click();
    await expect.element(page.getByRole('dialog', { name: 'Letter' })).toBeVisible();
    expect(await findViolations()).toEqual([]);
    await button('Close').click();
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await page.viewport(1024, 768);
  });
});

describe('Artifact, more', () => {
  const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

  it('says which version you stepped to, and when writing ends', async () => {
    const screen = await render(<Artifact title="Notes" versions={versions} />);
    await button('Previous version').click();
    await expect.poll(said).toContain('Version 1 of 2');
    await screen.rerender(<Artifact title="Notes" content="x" streaming />);
    await expect.poll(said).toContain('Writing');
    await screen.rerender(<Artifact title="Notes" content="xy" />);
    await expect.poll(said).toContain('Finished writing');
  });

  it('shows the newest when the version you were on is gone', async () => {
    const screen = await render(<Artifact title="Notes" versions={versions} />);
    await button('Previous version').click();
    await screen.rerender(<Artifact title="Notes" versions={[{ id: 'x', content: 'new one' }, { id: 'y', content: 'new two' }]} />);
    await expect.element(page.getByRole('region', { name: 'Notes, Code' })).toMatchTextContent('new two');
  });

  it('can be on a page twice', async () => {
    await render(
      <>
        <div className="h-60">
          <Artifact title="One" content="a" />
        </div>
        <div className="h-60">
          <Artifact title="Two" content="b" />
        </div>
      </>,
    );
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('closes on Escape from the resize handle, and keeps working with your ref', async () => {
    const ref = vi.fn();
    function WithRef() {
      const [open, setOpen] = useState(true);
      return <ArtifactLayout ref={ref} className="h-80" open={open} onOpenChange={setOpen} panel={<Artifact title="Letter" content="Hello" />} />;
    }
    await page.viewport(360, 640);
    const narrow = await render(<WithRef />);
    await expect.element(page.getByRole('dialog', { name: 'Letter' })).toBeVisible();
    await narrow.unmount();
    await page.viewport(1024, 768);
    await render(<WithRef />);
    const handle = page.getByRole('separator', { name: 'Resize panel' });
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelector('[data-slot=artifact]')).toBeNull();
    expect(ref).toHaveBeenCalled();
  });
});
