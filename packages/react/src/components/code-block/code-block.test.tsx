import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations } from '../../../test/a11y.ts';
import { CodeBlock, CodeBlockTabs, type CodeToken } from './code-block.tsx';
import { linesOf } from './tokens.ts';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const lines = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-slot=code-line]')];
const tokens = (): string[] => [...document.querySelectorAll('[data-token]')].map((node) => node.textContent ?? '');

describe('CodeBlock', () => {
  it('reads line ranges', () => {
    expect(linesOf('2-4, 8')).toEqual([2, 3, 4, 8]);
    expect(linesOf('4-2,x')).toEqual([]);
    expect(linesOf([1])).toEqual([1]);
  });

  it('copies the code without numbers, and names the block', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await render(<CodeBlock code={'a\nb\n'} language="ts" showLineNumbers />);
    await expect.element(page.getByRole('group', { name: 'Code, ts, 2 lines' })).toBeVisible();
    await page.getByRole('button', { name: 'Copy' }).click();
    expect(write).toHaveBeenCalledWith('a\nb\n');
    write.mockRestore();
  });

  it('counts one line in the singular', async () => {
    await render(<CodeBlock code="a" />);
    await expect.element(page.getByRole('group', { name: 'Code, 1 line' })).toBeVisible();
  });

  it('marks added and removed lines in words and signs', async () => {
    await render(<CodeBlock code={'old\nnew'} removedLines="1" addedLines="2" />);
    expect(lines()[0]?.textContent).toBe('−Removed:old');
    expect(lines()[1]?.textContent).toBe('+Added:new');
  });

  it('keeps every token colour readable on every kind of line', async () => {
    const kinds = ['keyword', 'string', 'number', 'comment', 'function', 'type', 'tag', 'attribute', 'constant', 'punctuation'] as const;
    const line: CodeToken[] = kinds.map((kind) => ({ text: `${kind} `, kind }));
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      const screen = await render(
        <CodeBlock lines={[line, line, line, line]} highlightLines="2" addedLines="3" removedLines="4" wrap />,
      );
      expect(await findViolations()).toEqual([]);
      await screen.unmount();
    }
  });

  it('keeps the floating copy button off the code, right to left too', async () => {
    document.documentElement.dir = 'rtl';
    await render(<CodeBlock code="pnpm add @snitt-ui/react" />);
    const button = page.getByRole('button', { name: 'Copy' }).element().getBoundingClientRect();
    const text = document.querySelector('[data-slot=code-line] > span')?.getBoundingClientRect() as DOMRect;
    expect(button.left).toBeGreaterThanOrEqual(text.right);
    document.documentElement.dir = 'ltr';
  });

  it('unrolls a long file', async () => {
    await render(<CodeBlock code={Array.from({ length: 30 }, (_, index) => `line ${index}`).join('\n')} maxLines={5} />);
    const pre = document.querySelector('pre') as HTMLElement;
    expect(pre.getBoundingClientRect().height).toBeLessThan(150);
    const button = page.getByRole('button', { name: 'Show all 30 lines' });
    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect.poll(() => pre.getBoundingClientRect().height).toBeGreaterThan(500);
    await expect.element(page.getByRole('button', { name: 'Show less' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => pre.getBoundingClientRect().height).toBeLessThan(150);
  });

  it('keeps the lines in place while a long file folds back', async () => {
    await render(<CodeBlock code={Array.from({ length: 30 }, (_, index) => `line ${index}`).join('\n')} maxLines={5} />);
    const pre = document.querySelector('pre') as HTMLElement;
    await page.getByRole('button', { name: 'Show all 30 lines' }).click();
    await expect.poll(() => pre.getAnimations().length).toBe(0);
    await page.getByRole('button', { name: 'Show less' }).click();
    // Mid fold the box is still tall, and nothing but the edge limits it.
    if (pre.getAnimations().length) expect(getComputedStyle(pre).maxHeight).toBe('none');
    await expect.poll(() => pre.getAnimations().length).toBe(0);
    expect(pre.getBoundingClientRect().height).toBeLessThan(150);
  });

  it('colours streaming code from an answer that is already out of date', async () => {
    const waiting: (() => void)[] = [];
    const highlight = (code: string) =>
      new Promise<CodeToken[][]>((resolve) => {
        waiting.push(() => resolve(code.split('\n').map((text) => [{ text, kind: 'keyword' as const }])));
      });
    const screen = await render(<CodeBlock code="one" highlight={highlight} streaming />);
    await screen.rerender(<CodeBlock code={'one\ntwo'} highlight={highlight} streaming />);
    waiting[0]?.();
    await expect.poll(tokens).toEqual(['one']);
  });

  it('starts the tab text where the code starts', async () => {
    await render(
      <CodeBlockTabs
        items={[
          { value: 'a', label: 'pnpm', code: 'pnpm add x' },
          { value: 'b', label: 'npm', code: 'npm i x' },
        ]}
      />,
    );
    const start = (node: Node): number => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect().left;
    };
    const label = page.getByRole('tab', { name: 'pnpm' }).element();
    const text = document.querySelector('[data-slot=code-line] > span') as HTMLElement;
    expect(Math.abs(start(label) - start(text))).toBeLessThanOrEqual(1.5);
  });

  it('shows plain code until a slow highlighter is done, and after one fails', async () => {
    let finish: (value: CodeToken[][]) => void = () => {};
    const slow = new Promise<CodeToken[][]>((resolve) => {
      finish = resolve;
    });
    const screen = await render(<CodeBlock code="let a" highlight={() => slow} />);
    expect(lines()[0]?.textContent).toBe('let a');
    expect(tokens()).toEqual([]);
    finish([[{ text: 'let', kind: 'keyword' }, { text: ' a' }]]);
    await expect.poll(tokens).toEqual(['let']);
    await screen.rerender(<CodeBlock code="let b" highlight={() => Promise.reject(new Error('no'))} />);
    await expect.poll(() => lines()[0]?.textContent).toBe('let b');
  });

  it('takes a highlighter that answers at once, and never draws HTML', async () => {
    await render(<CodeBlock code="<img src=x onerror=alert(1)>" highlight={(code) => [[{ text: code, kind: 'tag' }]]} />);
    expect(tokens()).toEqual(['<img src=x onerror=alert(1)>']);
    expect(document.querySelector('pre img')).toBeNull();
  });

  it('does not fold while streaming, and scrolls long lines instead of widening the page', async () => {
    await render(
      <div style={{ width: 200 }}>
        <CodeBlock code={`${'x'.repeat(200)}\n2\n3`} maxLines={1} streaming />
      </div>,
    );
    expect(page.getByRole('button', { name: /Show all/ }).query()).toBeNull();
    const pre = document.querySelector('pre') as HTMLElement;
    expect(pre.clientWidth).toBeLessThanOrEqual(200);
    expect(pre.scrollWidth).toBeGreaterThan(200);
  });
});
