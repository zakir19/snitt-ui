import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { parseAnsi, tail } from './ansi.ts';
import { Terminal } from './terminal.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const plain = (input: string): string[] => parseAnsi(input).map((line) => line.map((part) => part.text).join(''));
const lines = (count: number): string => Array.from({ length: count }, (_, index) => `line ${index}`).join('\n');

describe('parseAnsi', () => {
  it('reads colour and weight, and resets', () => {
    const [line] = parseAnsi('\u001b[1;31mbad\u001b[0m ok \u001b[38;5;200mpink\u001b[39m');
    expect(line?.[0]).toEqual({ text: 'bad', bold: true, color: 'red' });
    expect(line?.[1]).toEqual({ text: ' ok ' });
    expect(line?.[2]).toEqual({ text: 'pink' });
  });

  it('throws away everything else, also half sequences', () => {
    expect(plain('\u001b]0;title\u0007a\u001b[2Kb\u001b]8;;javascript:x\u001b\\c\u0000d\u001b[3')).toEqual(['abcd']);
    expect(plain('10%\r55%\r100%\r\nabc\bd\n')).toEqual(['100%', 'abd']);
  });

  it('keeps the last lines and counts the rest', () => {
    expect(tail('a\nb\nc\nd', 2)).toEqual({ text: 'c\nd', dropped: 2 });
    expect(tail('a\nb\n', 5)).toEqual({ text: 'a\nb\n', dropped: 0 });
  });
});

describe('Terminal', () => {
  it('follows the end until someone scrolls up', async () => {
    const screen = await render(<Terminal output={lines(40)} running />);
    const log = page.getByRole('log', { name: 'Terminal output' });
    const element = log.element() as HTMLElement;
    const distance = (): number => element.scrollHeight - element.scrollTop - element.clientHeight;
    await expect.poll(distance).toBeLessThan(8);
    element.scrollTop = 0;
    await expect.element(page.getByRole('button', { name: 'Jump to the end' })).toBeVisible();
    await screen.rerender(<Terminal output={lines(60)} running />);
    expect(element.scrollTop).toBe(0);
    await page.getByRole('button', { name: 'Jump to the end' }).click();
    await expect.poll(distance).toBeLessThan(8);
  });

  it('caps what it keeps and never renders markup', async () => {
    await render(<Terminal output={`${lines(5000)}\n<img src=x onerror=alert(1)>`} maxLines={100} exitCode={2} />);
    await expect.element(page.getByText('4,901 earlier lines not shown')).toBeInTheDocument();
    await expect.element(page.getByText('Exit code 2')).toBeVisible();
    expect(document.querySelector('[data-slot=terminal] img')).toBeNull();
  });

  it('counts one dropped line in the singular', async () => {
    await render(<Terminal output={lines(3)} maxLines={2} />);
    await expect.element(page.getByText('1 earlier line not shown')).toBeInTheDocument();
  });

  it('reaches the copy button and the output with Tab, and End follows again', async () => {
    await render(<Terminal output={lines(40)} />);
    const log = page.getByRole('log', { name: 'Terminal output' });
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Copy output' })).toHaveFocus();
    await userEvent.tab();
    await expect.element(log).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(page.getByRole('button', { name: 'Jump to the end' })).toBeVisible();
    await userEvent.keyboard('{End}');
    await expect.element(page.getByRole('button', { name: 'Jump to the end' })).not.toBeInTheDocument();
  });

  it('says how it went, and marks a failure', async () => {
    const screen = await render(<Terminal output="" running />);
    await expect.element(page.getByText('Running')).toBeVisible();
    await screen.rerender(<Terminal output="" exitCode={1} />);
    await expect.element(page.getByText('Exit code 1')).toBeVisible();
    await expect.element(page.getByText('No output')).toBeVisible();
    expect(document.querySelector('[data-slot=terminal]')).toHaveAttribute('data-failed');
  });
});
