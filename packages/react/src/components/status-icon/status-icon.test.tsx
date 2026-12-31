import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import StatusIconBasic from './examples/basic.tsx';
import { StatusIcon } from './status-icon.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('StatusIcon', () => {
  it('is an image with a name when it has a label', async () => {
    await render(<StatusIcon status="success" label="Paid" />);
    await expect.element(page.getByRole('img', { name: 'Paid' })).toBeInTheDocument();
  });

  it('is hidden when the text beside it does the talking', async () => {
    const { container } = await render(<StatusIcon status="error" />);
    expect(container.querySelector('[data-slot=status-icon]')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('closes the spinner into a ring when the task ends', async () => {
    const screen = await render(<StatusIcon status="pending" />);
    const arc = () => document.querySelectorAll<SVGCircleElement>('[data-slot=status-icon] svg > circle')[1]!;
    expect(arc().getAttribute('stroke-dasharray')).toBe('28 72');
    await screen.rerender(<StatusIcon status="success" />);
    expect(arc().getAttribute('stroke-dasharray')).toBe('100 0');
  });

  it('keeps focus on the example button while it is unavailable', async () => {
    await render(<StatusIconBasic />);
    const button = page.getByRole('button', { name: 'Upload' });
    await button.click();
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
    await expect.element(button).toHaveFocus();
  });
});
