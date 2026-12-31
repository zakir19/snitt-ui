import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef } from './resizable.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const handle = page.getByRole('separator', { name: 'Resize panels' });
const sizes = () => [...document.querySelectorAll<HTMLElement>('[data-panel]')].map((panel) => Math.round(panel.offsetWidth));

function Example({ autoSaveId }: { autoSaveId?: string }) {
  const panel = usePanelRef();
  return (
    <>
      <button type="button" onClick={() => panel.current?.collapse()}>
        Hide
      </button>
      <div style={{ width: 402, height: 200 }}>
        <ResizablePanelGroup autoSaveId={autoSaveId}>
          <ResizablePanel id="a" panelRef={panel} collapsible defaultSize="50%" minSize={80}>
            One
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id="b">Two</ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </>
  );
}

describe('Resizable', () => {
  it('resizes from the keyboard and resets on double-click', async () => {
    await render(<Example />);
    await expect.poll(sizes).toEqual([200, 200]);
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => sizes()[0]).toBeGreaterThan(200);
    await handle.dblClick();
    await expect.poll(sizes).toEqual([200, 200]);
  });

  it('collapses from code', async () => {
    await render(<Example />);
    await page.getByRole('button', { name: 'Hide' }).click();
    await settled();
    await expect.poll(() => sizes()[0]).toBe(0);
  });

  it('opens the cut under focus without moving the content', async () => {
    await render(<Example />);
    const surface = () => document.querySelector('[data-panel] > div') as HTMLElement;
    await expect.poll(sizes).toEqual([200, 200]);
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(handle).toHaveFocus();
    await settled();
    expect(getComputedStyle(surface()).clipPath).toContain('2px');
    expect(sizes()).toEqual([200, 200]);
  });

  it('remembers the sizes under its name', async () => {
    window.localStorage.clear();
    const first = await render(<Example autoSaveId="test-desk" />);
    await expect.poll(sizes).toEqual([200, 200]);
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{End}');
    await expect.poll(() => sizes()[0]).toBeGreaterThan(300);
    await expect.poll(() => window.localStorage.length).toBeGreaterThan(0);
    await first.unmount();
    await render(<Example autoSaveId="test-desk" />);
    await expect.poll(() => sizes()[0]).toBeGreaterThan(300);
    window.localStorage.clear();
  });
});
