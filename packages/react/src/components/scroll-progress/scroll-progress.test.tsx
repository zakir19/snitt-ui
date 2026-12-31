import { describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { ScrollProgress, ScrollProgressLabel, ScrollProgressTrack } from './scroll-progress.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const sections = [
  { id: 'one', title: 'One' },
  { id: 'two', title: 'Two' },
  { id: 'three', title: 'Three' },
];

function Article({ heights = [300, 600, 100] }: { heights?: number[] }) {
  return (
    <div data-testid="scroller" style={{ height: 200, overflowY: 'auto', width: 300 }}>
      <ScrollProgress sections={sections} style={{ position: 'sticky', top: 0 }}>
        <ScrollProgressLabel />
        <ScrollProgressTrack />
      </ScrollProgress>
      {sections.map((section, index) => (
        <section key={section.id} id={section.id} style={{ height: heights[index] }}>
          {section.title}
        </section>
      ))}
    </div>
  );
}

const scroller = () => page.getByTestId('scroller').element() as HTMLElement;
const link = (name: string) => page.getByRole('link', { name, exact: true });
const filled = (): number[] =>
  [...document.querySelectorAll('[data-slot=scroll-progress-fill]')].map((fill) => {
    const scale = getComputedStyle(fill).scale;
    return scale === 'none' ? 1 : Number.parseFloat(scale);
  });

describe('ScrollProgress', () => {
  it('fills one piece after the other, and all of them at the end', async () => {
    await render(<Article />);
    await expect.element(link('One')).toHaveAttribute('aria-current', 'location');
    expect(filled()).toEqual([0, 0, 0]);
    scroller().scrollTop = 150;
    await expect.poll(() => filled()[0]).toBeGreaterThan(0.3);
    expect(filled()[1]).toBe(0);
    scroller().scrollTop = scroller().scrollHeight;
    await expect.poll(filled).toEqual([1, 1, 1]);
    await expect.element(link('Three')).toHaveAttribute('aria-current', 'location');
  });

  it('sizes the pieces by how much there is to read, and a short last one still fills', async () => {
    await render(<Article />);
    await expect.poll(() => link('Two').element().getBoundingClientRect().width).toBeGreaterThan(
      link('One').element().getBoundingClientRect().width,
    );
    expect(link('Three').element().getBoundingClientRect().width).toBeGreaterThan(8);
  });

  it('goes to a section when its piece is pressed, and moves focus there', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Article />);
    await link('Two').click();
    await expect.element(link('Two')).toHaveAttribute('aria-current', 'location');
    await expect.poll(() => document.activeElement?.id).toBe('two');
    await expect.element(page.getByText('2 of 3')).toBeInTheDocument();
    link('Three').element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.id).toBe('three');
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('reports a value without sections', async () => {
    await render(
      <>
        <ScrollProgress target="text" />
        <div data-testid="scroller" style={{ height: 100, overflowY: 'auto' }}>
          <div id="text" style={{ height: 500 }} />
        </div>
      </>,
    );
    const bar = page.getByRole('progressbar', { name: 'Reading progress' });
    await expect.element(bar).toHaveAttribute('aria-valuenow', '0');
    scroller().scrollTop = 200;
    await expect.element(bar).toHaveAttribute('aria-valuenow', '50');
    await expect.poll(() => filled()[0]).toBeCloseTo(0.5, 1);
  });

  it('is full when there is nothing to scroll', async () => {
    await render(
      <>
        <ScrollProgress target="short" />
        <div style={{ height: 100, overflowY: 'auto' }}>
          <div id="short" style={{ height: 20 }} />
        </div>
      </>,
    );
    await expect.element(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    await expect.poll(filled).toEqual([1]);
  });
});
