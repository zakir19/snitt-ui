import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render, renderHook } from 'vitest-browser-react';
import { useClipboard } from './use-clipboard.ts';
import { useControllableState } from './use-controllable-state.ts';
import { useDebouncedValue } from './use-debounced-value.ts';
import { useElementSize } from './use-element-size.ts';
import { useHotkey } from './use-hotkey.ts';
import { useInView } from './use-in-view.ts';
import { useListMotion } from './use-list-motion.ts';
import { usePrefersReducedMotion } from './use-media-query.ts';

describe('useControllableState', () => {
  it('owns the value when nobody else does', async () => {
    const onChange = vi.fn();
    const { result, act } = await renderHook(() => useControllableState({ defaultValue: 1, onChange }));
    await act(() => {
      result.current[1]((count) => count + 1);
      result.current[1]((count) => count + 1);
    });
    expect(result.current[0]).toBe(3);
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });

  it('follows the parent, and lets it refuse a change', async () => {
    const onChange = vi.fn();
    const { result, act } = await renderHook(() => useControllableState({ value: 'a', defaultValue: '', onChange }));
    await act(() => result.current[1]('b'));
    await act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('a');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('useHotkey', () => {
  function Example({ onRun, combo }: { onRun: () => void; combo: string }) {
    useHotkey(combo, onRun);
    return <input aria-label="Name" />;
  }

  it('runs with the modifier, also from inside a field', async () => {
    const onRun = vi.fn();
    await render(<Example combo="ctrl+k" onRun={onRun} />);
    await userEvent.keyboard('k');
    expect(onRun).not.toHaveBeenCalled();
    await page.getByLabelText('Name').click();
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(onRun).toHaveBeenCalledOnce();
  });

  it('leaves single keys alone while someone types', async () => {
    const onRun = vi.fn();
    await render(<Example combo="n" onRun={onRun} />);
    await userEvent.keyboard('n');
    await page.getByLabelText('Name').fill('n');
    await userEvent.keyboard('n');
    expect(onRun).toHaveBeenCalledOnce();
  });

  it('can be bound to the plus key itself', async () => {
    const onRun = vi.fn();
    await render(<Example combo="ctrl++" onRun={onRun} />);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '+', ctrlKey: true }));
    expect(onRun).toHaveBeenCalledOnce();
  });

  it('matches the physical key on a non-Latin layout', async () => {
    const onRun = vi.fn();
    await render(<Example combo="ctrl+k" onRun={onRun} />);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true }));
    expect(onRun).toHaveBeenCalledOnce();
  });

  it('ignores keys that belong to text composition', async () => {
    const onRun = vi.fn();
    await render(<Example combo="enter" onRun={onRun} />);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229 }));
    expect(onRun).not.toHaveBeenCalled();
  });
});

describe('useClipboard', () => {
  it('reports success, then goes back to idle', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { result, act } = await renderHook(() => useClipboard(60));
    await act(() => result.current.copy('hej'));
    expect(write).toHaveBeenCalledWith('hej');
    expect(result.current.status).toBe('copied');
    await expect.poll(() => result.current.status).toBe('idle');
  });

  it('reports a refusal instead of throwing', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    const { result, act } = await renderHook(() => useClipboard());
    let worked = true;
    await act(async () => {
      worked = await result.current.copy('hej');
    });
    expect(worked).toBe(false);
    expect(result.current.status).toBe('failed');
  });
});

describe('measuring and watching', () => {
  it('useDebouncedValue waits for a pause', async () => {
    const { result, rerender } = await renderHook((props?: { value: string }) => useDebouncedValue(props?.value ?? 'a', 40), {
      initialProps: { value: 'a' },
    });
    await rerender({ value: 'ab' });
    expect(result.current).toBe('a');
    await expect.poll(() => result.current).toBe('ab');
  });

  it('useElementSize follows the element', async () => {
    function Example() {
      const ref = useRef<HTMLDivElement>(null);
      const [width, setWidth] = useState(100);
      const size = useElementSize(ref);
      return (
        <>
          <div ref={ref} style={{ width, height: 20 }} />
          <button type="button" onClick={() => setWidth(240)}>
            {size.width} by {size.height}
          </button>
        </>
      );
    }
    await render(<Example />);
    await page.getByRole('button', { name: '100 by 20' }).click();
    await expect.element(page.getByRole('button')).toHaveTextContent('240 by 20');
  });

  it('useInView turns true on scroll', async () => {
    function Example() {
      const ref = useRef<HTMLParagraphElement>(null);
      const inView = useInView(ref);
      return (
        <div style={{ paddingTop: 2000 }}>
          <p ref={ref}>{inView ? 'seen' : 'waiting'}</p>
        </div>
      );
    }
    await render(<Example />);
    await expect.element(page.getByText('waiting')).toBeInTheDocument();
    page.getByText('waiting').element().scrollIntoView();
    await expect.element(page.getByText('seen')).toBeInTheDocument();
  });

  it('usePrefersReducedMotion reads the system setting', async () => {
    const { result } = await renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => result.current).toBe(true);
    await commands.emulateMedia({ reducedMotion: null });
  });
});

describe('useListMotion', () => {
  it('lets a table row leave with the width and the columns it had', async () => {
    function Example() {
      const [orders, setOrders] = useState(['1041', '1042', '1043']);
      const body = useListMotion<HTMLTableSectionElement>();
      return (
        <>
          <button type="button" onClick={() => setOrders((all) => all.filter((order) => order !== '1042'))}>
            Remove
          </button>
          <table style={{ width: 400 }}>
            <tbody ref={body} style={{ position: 'relative' }}>
              {orders.map((order) => (
                <tr key={order}>
                  <td style={{ width: 300 }}>{order}</td>
                  <td>Sent</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      );
    }
    await render(<Example />);
    const widths = (row: Element): number[] => [...row.children].map((cell) => Math.round(cell.getBoundingClientRect().width));
    const before = widths(document.querySelector('tr')!);
    const left = document.querySelector('tr')!.getBoundingClientRect().left;
    (page.getByRole('button', { name: 'Remove' }).element() as HTMLElement).click();
    await expect.poll(() => document.querySelector('tr[data-ghost]')).not.toBeNull();
    const ghost = document.querySelector<HTMLElement>('tr[data-ghost]')!;
    // Measured at rest: it shrinks a little as it leaves.
    for (const animation of ghost.getAnimations()) animation.currentTime = 0;
    widths(ghost).forEach((width, at) => expect(Math.abs(width - before[at]!)).toBeLessThanOrEqual(3));
    expect(Math.abs(ghost.getBoundingClientRect().left - left)).toBeLessThanOrEqual(3);
  });
});
