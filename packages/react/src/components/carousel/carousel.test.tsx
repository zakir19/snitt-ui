import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Carousel, CarouselContent, CarouselDots, CarouselItem, CarouselNext, CarouselPrevious, CarouselThumbnails } from './carousel.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const track = () => document.querySelector<HTMLElement>('[data-slot=carousel-content]')!;
const next = page.getByRole('button', { name: 'Next slide' });
const previous = page.getByRole('button', { name: 'Previous slide' });
const dot = (at: number) => page.getByRole('button', { name: `Go to slide ${at}`, exact: true });
const slide = (name: string) => document.querySelector(`[aria-label="${name}"]`)!;

function Example({ count = 4, basis = '100%', ...props }: Partial<React.ComponentProps<typeof Carousel>> & { count?: number; basis?: string }) {
  return (
    <Carousel aria-label="Shots" style={{ width: 300 }} {...props}>
      <CarouselContent>
        {Array.from({ length: count }, (_, index) => (
          <CarouselItem key={index} style={{ flexBasis: basis }}>
            <a href="#top">Slide link {index + 1}</a>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselDots />
      <CarouselNext />
    </Carousel>
  );
}

describe('Carousel', () => {
  it('steps with the buttons and keeps focus at the end', async () => {
    const onIndexChange = vi.fn();
    await render(<Example count={3} onIndexChange={onIndexChange} />);
    await expect.element(previous).toHaveAttribute('aria-disabled', 'true');
    await next.click();
    await next.click();
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
    expect(onIndexChange.mock.calls).toEqual([[1], [2]]);
    await expect.element(dot(3)).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('3 of 3');
  });

  it('turns with arrows and Home on the track, the right way round in RTL', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Example />);
    track().focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(dot(2)).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => Math.round(track().scrollLeft)).toBeLessThan(-250);
    await userEvent.keyboard('{Home}');
    await expect.element(dot(1)).toHaveAttribute('aria-current', 'true');
  });

  it('follows the scroll position', async () => {
    const onIndexChange = vi.fn();
    await render(<Example onIndexChange={onIndexChange} />);
    track().scrollTo({ left: 10000, behavior: 'instant' });
    await expect.poll(() => onIndexChange.mock.lastCall?.[0]).toBe(3);
  });

  it('makes slides out of view inert', async () => {
    await render(<Example />);
    await expect.poll(() => slide('2 of 4').hasAttribute('inert')).toBe(true);
    expect(slide('1 of 4').hasAttribute('inert')).toBe(false);
  });

  it('has fewer stops than slides with several in view', async () => {
    await render(<Example count={6} basis="33.3%" />);
    await expect.element(dot(4)).toBeInTheDocument();
    await expect.element(dot(5)).not.toBeInTheDocument();
  });

  it('follows a controlled index', async () => {
    const view = await render(<Example index={0} />);
    await view.rerender(<Example index={2} />);
    await expect.element(dot(3)).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => Math.round(track().scrollLeft)).toBeGreaterThan(550);
  });

  it('moves by itself only when asked, can be stopped, and not with reduced motion', async () => {
    const onIndexChange = vi.fn();
    const view = await render(
      <>
        <Example autoplay={100} onIndexChange={onIndexChange} />
        <button type="button" style={{ marginTop: 300 }}>
          Elsewhere
        </button>
      </>,
    );
    // The pointer from the test before may still rest on the slides, which holds them.
    await page.getByRole('button', { name: 'Elsewhere' }).hover();
    await expect.poll(() => onIndexChange.mock.calls.length).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Stop the slideshow' }).click();
    await expect.element(page.getByRole('button', { name: 'Start the slideshow' })).toBeVisible();
    await view.unmount();

    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Example autoplay={100} />);
    await expect.element(page.getByRole('button', { name: 'Start the slideshow' })).toBeVisible();
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('jumps from a thumbnail and marks it', async () => {
    await render(
      <Carousel aria-label="Shots" style={{ width: 300 }}>
        <CarouselContent>
          <CarouselItem>One</CarouselItem>
          <CarouselItem>Two</CarouselItem>
        </CarouselContent>
        <CarouselThumbnails>{(index) => index + 1}</CarouselThumbnails>
      </Carousel>,
    );
    const second = page.getByRole('button', { name: 'Go to slide 2 2' });
    await second.click();
    await expect.element(second).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => Math.round(track().scrollLeft)).toBeGreaterThan(250);
  });

  it('holds nothing without slides', async () => {
    await render(
      <Carousel aria-label="Shots">
        <CarouselContent />
        <CarouselDots />
      </Carousel>,
    );
    await expect.element(page.getByRole('group', { name: 'Choose a slide' })).not.toBeInTheDocument();
  });
});
