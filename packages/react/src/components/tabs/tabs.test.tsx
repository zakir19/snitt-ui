import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsProps } from './tabs.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const tab = (name: string) => page.getByRole('tab', { name, exact: true });
const panel = () => page.getByRole('tabpanel');

function Example({ activateOnFocus, ...props }: TabsProps & { activateOnFocus?: boolean }) {
  return (
    <Tabs defaultValue="one" {...props}>
      <TabsList aria-label="Demo" activateOnFocus={activateOnFocus}>
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two">Two</TabsTrigger>
        <TabsTrigger value="three" disabled>
          Three
        </TabsTrigger>
      </TabsList>
      <TabsContent value="one">First</TabsContent>
      <TabsContent value="two">Second</TabsContent>
      <TabsContent value="three">Third</TabsContent>
    </Tabs>
  );
}

const ink = () => document.querySelector<HTMLElement>('[data-slot=glider]');

describe('Tabs', () => {
  it('shows one panel, and reports a new choice', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={(value) => onValueChange(value)} />);
    await expect.element(panel()).toHaveTextContent('First');
    await tab('Two').click();
    await expect.element(panel()).toHaveTextContent('Second');
    await expect.element(tab('Two')).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange.mock.calls).toEqual([['two']]);
  });

  it('follows a controlled value', async () => {
    const { rerender } = await render(<Example value="one" />);
    await tab('Two').click();
    await expect.element(tab('One')).toHaveAttribute('aria-selected', 'true');
    await rerender(<Example value="two" />);
    await expect.element(panel()).toHaveTextContent('Second');
  });

  it('chooses with the arrow keys, Home and End', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.element(tab('One')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(tab('Two')).toHaveFocus();
    await expect.element(tab('Two')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Home}');
    await expect.element(tab('One')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}');
    await expect.element(tab('Three')).toHaveFocus();
    await expect.element(tab('Three')).toHaveAttribute('aria-disabled', 'true');
    await expect.element(tab('Three')).toHaveAttribute('aria-selected', 'false');
    await userEvent.tab();
    await expect.element(panel()).toHaveFocus();
  });

  it('waits for Enter or Space when arrow keys do not choose', async () => {
    await render(<Example activateOnFocus={false} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(tab('Two')).toHaveAttribute('aria-selected', 'false');
    await userEvent.keyboard('{Enter}');
    await expect.element(tab('Two')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowLeft} ');
    await expect.element(tab('One')).toHaveAttribute('aria-selected', 'true');
  });

  it('puts the ink on the chosen tab, and keeps its copy out of the way', async () => {
    await render(<Example />);
    await expect.poll(() => ink()?.hasAttribute('data-on')).toBe(true);
    expect(ink()?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelectorAll('[role=tab]:not([data-ghost])')).toHaveLength(3);
    await tab('Two').click();
    await settled();
    // What the ink shows is a window exactly over the chosen tab.
    const list = document.querySelector('[role=tablist]')!.getBoundingClientRect();
    const target = tab('Two').element().getBoundingClientRect();
    const inset = /inset\(\S+ \S+ \S+ (\S+)px/.exec(ink()!.style.clipPath)?.[1];
    expect(Math.abs(parseFloat(inset ?? '-1') - (target.left - list.left))).toBeLessThan(1.5);
  });

  it('slides a bar under the chosen tab in the line style', async () => {
    await render(
      <Tabs defaultValue="one">
        <TabsList variant="line" aria-label="Demo">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    await tab('Two').click();
    await settled();
    const bar = ink()!.getBoundingClientRect();
    const target = tab('Two').element().getBoundingClientRect();
    expect(bar.height).toBe(2);
    expect(Math.abs(bar.left - target.left)).toBeLessThan(1.5);
    expect(Math.abs(bar.width - target.width)).toBeLessThan(1.5);
  });

  it('keeps each tab the same size when the bar moves to it', async () => {
    await render(
      <Tabs defaultValue="one">
        <TabsList variant="line" aria-label="Demo">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    const width = () => tab('Two').element().getBoundingClientRect().width;
    const before = width();
    await tab('Two').click();
    await settled();
    expect(width()).toBe(before);
  });

  it('does not clip a list that fits, so the focus ring shows', async () => {
    await render(<Example />);
    const scroller = document.querySelector<HTMLElement>('[data-slot=tabs-scroller]')!;
    await expect.poll(() => getComputedStyle(scroller).overflowX).toBe('visible');
  });

  it('scrolls the chosen tab into view and fades the hidden side', async () => {
    const names = Array.from({ length: 30 }, (_, index) => `Category ${index + 1}`);
    await render(
      <div style={{ width: 260 }}>
        <Tabs defaultValue="Category 1">
          <TabsList aria-label="Category">
            {names.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>,
    );
    const scroller = document.querySelector<HTMLElement>('[data-slot=tabs-scroller]')!;
    await expect.poll(() => scroller.hasAttribute('data-fade-right')).toBe(true);
    expect(scroller.hasAttribute('data-fade-left')).toBe(false);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(1000);
    await expect.poll(() => scroller.hasAttribute('data-fade-left')).toBe(true);
    await expect.poll(() => scroller.hasAttribute('data-fade-right')).toBe(false);
  });

  it('takes links as tabs', async () => {
    await render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Pages" activateOnFocus={false}>
          <TabsTrigger value="a" nativeButton={false} render={<a href="#a" />}>
            Alpha
          </TabsTrigger>
          <TabsTrigger value="b" nativeButton={false} render={<a href="#b" />}>
            Beta
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    await expect.element(tab('Beta')).toHaveAttribute('href', '#b');
    await tab('Beta').click();
    await expect.element(tab('Beta')).toHaveAttribute('aria-selected', 'true');
    history.replaceState(null, '', location.pathname + location.search);
  });

  it('tabs back into the list on the chosen tab', async () => {
    const view = (value: string) => (
      <>
        <button type="button">Before</button>
        <Example value={value} activateOnFocus={false} />
      </>
    );
    const { rerender } = await render(view('one'));
    await rerender(view('two'));
    await page.getByRole('button', { name: 'Before' }).click();
    await userEvent.tab();
    await expect.element(tab('Two')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await expect.element(tab('Two')).toHaveFocus();
  });
});
