import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { DiffView } from './diff-view.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name, exact: true });
const radio = (name: string) => page.getByRole('radio', { name, exact: true });
const lines = (count: number, change?: number) =>
  Array.from({ length: count }, (_, index) => (index === change ? 'changed' : `line ${index}`)).join('\n');
const rows = () => document.querySelectorAll('[data-slot=diff-view-line]').length;

describe('DiffView', () => {
  it('folds unchanged lines and opens them, with focus on what appeared', async () => {
    await render(<DiffView original={lines(40)} modified={lines(40, 20)} />);
    expect(rows()).toBe(8);
    await button('Show 17 unchanged lines').click();
    expect(rows()).toBe(25);
    await expect.poll(() => document.activeElement?.getAttribute('data-slot')).toBe('diff-view-revealed');
  });

  it('says added and removed in words and signs', async () => {
    await render(<DiffView original="a" modified="b" />);
    await expect.element(page.getByRole('region', { name: 'Changes' })).toMatchTextContent(/Removed: a.*Added: b/);
    await expect.element(page.getByText('1 line added, 1 removed')).toBeInTheDocument();
  });

  it('counts several lines in the plural', async () => {
    await render(<DiffView original={'a\nb'} modified={'c\nd'} />);
    await expect.element(page.getByText('2 lines added, 2 removed')).toBeInTheDocument();
  });

  it('takes a decision per change, and moves focus to undo and back', async () => {
    const onDecisionsChange = vi.fn();
    await render(<DiffView reviewable original={lines(30, 3)} modified={lines(30, 20)} onDecisionsChange={onDecisionsChange} />);
    const first = page.getByRole('group', { name: 'Change 1 of 2' });
    (first.getByRole('button', { name: 'Accept', exact: true }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onDecisionsChange).toHaveBeenLastCalledWith({ h1: 'accepted' });
    await expect.element(button('Undo')).toHaveFocus();
    await expect.element(first).toHaveAttribute('data-decision', 'accepted');
    // The line that lost is closed away from everyone.
    expect(first.element().querySelector('[data-gone]')?.getAttribute('aria-hidden')).toBe('true');
    await expect.element(page.getByText('1 of 2 reviewed')).toBeInTheDocument();
    await userEvent.keyboard(' ');
    expect(onDecisionsChange).toHaveBeenLastCalledWith({});
    await expect.element(first.getByRole('button', { name: 'Accept', exact: true })).toHaveFocus();
    expect(first.element().querySelector('[data-gone]')).toBeNull();
  });

  it('can decide everything that is left, and keeps what was decided', async () => {
    const onDecisionsChange = vi.fn();
    await render(
      <DiffView reviewable original={lines(30, 3)} modified={lines(30, 20)} defaultDecisions={{ h1: 'rejected' }} onDecisionsChange={onDecisionsChange} />,
    );
    await button('Accept all').click();
    expect(onDecisionsChange).toHaveBeenLastCalledWith({ h1: 'rejected', h2: 'accepted' });
    await expect.element(button('Accept all')).not.toBeInTheDocument();
    expect(document.activeElement?.getAttribute('data-slot')).toBe('diff-view');
  });

  it('follows a controlled parent that refuses', async () => {
    await render(<DiffView reviewable original="a" modified="b" decisions={{}} />);
    await button('Accept').click();
    await expect.element(button('Accept')).toBeInTheDocument();
  });

  it('switches to two columns, and back to one in a narrow box', async () => {
    const onViewChange = vi.fn();
    const screen = await render(<DiffView original={'a\nb'} modified={'a\nc'} onViewChange={onViewChange} />);
    await radio('Split').click();
    await expect.element(radio('Split')).toBeChecked();
    expect(onViewChange).toHaveBeenLastCalledWith('split');
    expect(document.querySelectorAll('[data-side=old]').length).toBeGreaterThan(0);
    await screen.rerender(
      <div style={{ width: 320 }}>
        <DiffView original={'a\nb'} modified={'a\nc'} defaultView="split" />
      </div>,
    );
    await expect.poll(() => document.querySelectorAll('[data-side=old]').length).toBe(0);
    await expect.element(radio('Split')).not.toBeInTheDocument();
  });

  it('copes with nothing, with no change and with a half patch', async () => {
    const screen = await render(<DiffView />);
    await expect.element(page.getByText('No changes')).toBeInTheDocument();
    await screen.rerender(<DiffView patch={'--- a/x\n+++ b/x\n@@ -1,2 +1'} />);
    await screen.rerender(<DiffView patch={'--- a/x\n+++ b/x\n@@ -5,2 +5,2 @@\n a\n-b'} />);
    await expect.element(page.getByText('4 lines not in this patch')).toBeInTheDocument();
  });

  it('stays fast with thousands of lines', async () => {
    const before = lines(5000);
    const after = before.replaceAll('line 1', 'row 1');
    const started = performance.now();
    await render(<DiffView original={before} modified={after} />);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('is clean while changes are open and decided', async () => {
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      const screen = await render(
        <DiffView reviewable wrap={false} filename="a.ts" original={'const a = 1;\nold'} modified={'const a = 2;\nnew'} />,
      );
      expect(await findViolations()).toEqual([]);
      await button('Accept').click();
      await settled();
      expect(await findViolations()).toEqual([]);
      await screen.unmount();
    }
  });
});
