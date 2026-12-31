import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Image } from './image.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>')}`;
const frame = () => document.querySelector('[data-slot=image]') as HTMLElement;

describe('Image', () => {
  it('reserves its space before and after', async () => {
    await render(
      <div style={{ width: 400 }}>
        <Image src={picture} alt="Square" width={200} height={100} />
      </div>,
    );
    expect(frame().getBoundingClientRect().height).toBe(100);
    await expect.element(page.getByRole('img', { name: 'Square' })).toBeInTheDocument();
    await expect.poll(() => frame().dataset.status).toBe('loaded');
    expect(frame().getBoundingClientRect().height).toBe(100);
  });

  it('falls back when it fails, and keeps the name', async () => {
    const onStatus = vi.fn();
    await render(<Image src="data:image/png;base64,nope" alt="Jacket" onLoadingStatusChange={onStatus} />);
    await expect.poll(() => frame().dataset.status).toBe('error');
    await expect.element(page.getByRole('img', { name: 'Jacket' })).toHaveAttribute('data-slot', 'image-fallback');
    expect(document.querySelector('[data-slot=image-picture]')).toBeNull();
    expect(onStatus).toHaveBeenLastCalledWith('error');
  });

  it('treats a missing source as failed, and tries again with a new one', async () => {
    const { rerender } = await render(<Image src="" alt="Jacket" />);
    expect(frame().dataset.status).toBe('error');
    await rerender(<Image src={picture} alt="Jacket" />);
    await expect.poll(() => frame().dataset.status).toBe('loaded');
  });

  it('works with your own image element and ref', async () => {
    const ref = createRef<HTMLImageElement>();
    await render(<Image src={picture} alt="Own" ref={ref} render={<img data-own="" />} />);
    expect(ref.current?.hasAttribute('data-own')).toBe(true);
    await expect.poll(() => frame().dataset.status).toBe('loaded');
  });

  it('tells you about a missing source too', async () => {
    const onStatus = vi.fn();
    await render(<Image alt="Jacket" onLoadingStatusChange={onStatus} />);
    await expect.poll(() => onStatus.mock.lastCall?.[0]).toBe('error');
  });

  it('takes a set of sources without src', async () => {
    await render(<Image srcSet={`${picture.replaceAll(' ', '%20')} 1x`} alt="Set" />);
    await expect.poll(() => frame().dataset.status).toBe('loaded');
  });
});
