import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Input } from './input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Input', () => {
  it('reports the new value', async () => {
    const onValueChange = vi.fn();
    await render(<Input aria-label="Name" onValueChange={(value) => onValueChange(value)} />);
    await page.getByRole('textbox', { name: 'Name' }).fill('Maja');
    expect(onValueChange).toHaveBeenLastCalledWith('Maja');
  });

  it('lets one class override the shared field style', async () => {
    await render(<Input aria-label="Name" className="rounded-none border-0 bg-transparent" />);
    const style = getComputedStyle(page.getByRole('textbox').element());
    expect([style.borderTopWidth, style.borderTopLeftRadius, style.backgroundColor]).toEqual(['0px', '0px', 'rgba(0, 0, 0, 0)']);
  });

  it('forwards the ref to the input', async () => {
    const ref = createRef<HTMLInputElement>();
    await render(<Input aria-label="Name" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
});
