import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Lightbox, LightboxContent, LightboxGallery, LightboxTrigger, type LightboxProps } from './lightbox.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="${color}"/></svg>`)}`;

const names = ['Ridge', 'Lake', 'Snow'];

function Example({ pictures = names, ...props }: Partial<LightboxProps> & { pictures?: string[] }) {
  return (
    <Lightbox {...props}>
      <LightboxGallery style={{ width: 300 }}>
        {pictures.map((name) => (
          <LightboxTrigger key={name} src={picture('steelblue')} alt={name} caption={`${name} in June`} />
        ))}
      </LightboxGallery>
      <LightboxContent />
    </Lightbox>
  );
}

const thumbnail = (name: string) => page.getByRole('button', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const viewer = page.getByRole('dialog', { name: 'Picture viewer' });
const front = () => document.querySelector<HTMLElement>('[data-slot=lightbox-slide][data-current]')!;
const layer = () => front().querySelector<HTMLElement>('[data-slot=lightbox-zoom]')!;
const stage = () => document.querySelector<HTMLElement>('[data-slot=lightbox-stage]')!;
const shown = (name: string) => expect.poll(() => front().querySelector('img')?.alt).toBe(name);

/** A finger or mouse, moving in a few steps. */
async function drag(from: [number, number], to: [number, number], wait = 60) {
  const fire = (type: string, x: number, y: number) =>
    stage().dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, button: 0, clientX: x, clientY: y }));
  fire('pointerdown', ...from);
  for (let step = 1; step <= 4; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    fire('pointermove', from[0] + ((to[0] - from[0]) * step) / 4, from[1] + ((to[1] - from[1]) * step) / 4);
  }
  fire('pointerup', ...to);
}

const middle = (): [number, number] => {
  const box = stage().getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};

describe('Lightbox', () => {
  it('opens the pressed picture and passes axe in both modes', async () => {
    await render(<Example />);
    await thumbnail('Lake').click();
    await expect.element(viewer).toBeVisible();
    await shown('Lake');
    await expect.element(page.getByText('2 of 3')).toBeVisible();
    await expect.element(page.getByText('Lake in June')).toBeVisible();
    await expect.element(button('Close')).toHaveFocus();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('steps with keys and buttons, stops at the ends and announces', async () => {
    const onIndexChange = vi.fn();
    await render(<Example onIndexChange={onIndexChange} />);
    await thumbnail('Ridge').click();
    await shown('Ridge');
    await expect.element(button('Previous picture')).toBeDisabled();
    await userEvent.keyboard('{ArrowRight}');
    await shown('Lake');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('2 of 3. Lake');
    await userEvent.keyboard('{End}');
    await shown('Snow');
    await userEvent.keyboard('{ArrowRight}');
    await shown('Snow');
    await button('Previous picture').click();
    await shown('Lake');
    await userEvent.keyboard('{Home}');
    await shown('Ridge');
    expect(onIndexChange.mock.calls.map(([at]) => at)).toEqual([1, 2, 1, 0]);
  });

  it('gives focus to the thumbnail of the last picture seen and fills it again', async () => {
    await render(<Example />);
    await thumbnail('Ridge').click();
    await settled();
    // The page behind is inert while the viewer is open, so the picture is held on to.
    const image = document.querySelector<HTMLElement>('[data-slot=lightbox-gallery] img[alt=Lake]')!;
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => image.style.opacity).toBe('0');
    await userEvent.keyboard('{Escape}');
    await expect.element(viewer).not.toBeInTheDocument();
    await expect.element(thumbnail('Lake')).toHaveFocus();
    expect(image.style.opacity).toBe('');
  });

  it('can be closed while it is still opening, and opened again while closing', async () => {
    await render(<Example />);
    await thumbnail('Ridge').click();
    await userEvent.keyboard('{Escape}');
    await expect.element(viewer).not.toBeInTheDocument();
    await thumbnail('Snow').click();
    await shown('Snow');
    await settled();
    const box = front().querySelector('[data-slot=lightbox-picture]')!.getBoundingClientRect();
    expect(box.width / box.height).toBeCloseTo(1.5, 1);
    expect(box.width).toBeGreaterThan(600);
  });

  it('zooms with buttons, keys and a double click, and pans with arrows', async () => {
    await render(<Example />);
    await thumbnail('Ridge').click();
    await settled();
    await expect.element(button('Zoom out')).toBeDisabled();
    await button('Zoom in').click();
    await expect.poll(() => layer().style.scale).toBe('1.6');
    await userEvent.keyboard('{ArrowRight}');
    await shown('Ridge');
    expect(Number.parseFloat(layer().style.translate)).toBeLessThan(0);
    await userEvent.keyboard('0');
    await expect.poll(() => layer().style.scale).toBe('1');
    await userEvent.keyboard('+');
    await expect.poll(() => layer().style.scale).toBe('1.5');
    await userEvent.keyboard('-');
    await expect.poll(() => layer().style.scale).toBe('1');
    await drag(middle(), middle(), 5);
    await drag(middle(), middle(), 5);
    await expect.poll(() => layer().style.scale).toBe('2.5');
    stage().dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 2000, clientX: 500, clientY: 300 }));
    await expect.poll(() => layer().style.scale).toBe('1');
  });

  it('swipes to the next picture and springs back from a short drag', async () => {
    await render(<Example />);
    await thumbnail('Ridge').click();
    await settled();
    const [x, y] = middle();
    await drag([x, y], [x - 60, y]);
    await settled();
    await shown('Ridge');
    await drag([x + 300, y], [x - 300, y], 20);
    await shown('Lake');
  });

  it('swipes the other way right to left', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Example />);
    await thumbnail('Ridge').click();
    await settled();
    const [x, y] = middle();
    await drag([x - 300, y], [x + 300, y], 20);
    await shown('Lake');
  });

  it('closes when pulled down, not when pulled a little', async () => {
    await render(<Example />);
    await thumbnail('Ridge').click();
    await settled();
    const [x, y] = middle();
    await drag([x, y], [x, y + 40]);
    await expect.element(viewer).toBeVisible();
    await drag([x, y], [x, y + 320], 20);
    await expect.element(viewer).not.toBeInTheDocument();
  });

  it('loads the neighbours ahead and no more', async () => {
    await render(<Example pictures={Array.from({ length: 1000 }, (_, at) => `Photo ${at}`)} />);
    await thumbnail('Photo 500').click();
    await shown('Photo 500');
    expect(document.querySelectorAll('[data-slot=lightbox-slide]')).toHaveLength(3);
    await expect.element(page.getByText('501 of 1,000')).toBeVisible();
  });

  it('has no counter or arrows for one picture, and says when it cannot load', async () => {
    await render(
      <Lightbox defaultOpen>
        <LightboxTrigger src="data:image/png;base64,broken" alt="Missing" />
        <LightboxContent />
      </Lightbox>,
    );
    await expect.element(page.getByText('This picture could not be loaded.')).toBeVisible();
    await expect.element(button('Next picture')).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot=lightbox-counter]')?.textContent).toBe('');
  });

  it('fades with reduced motion and still closes', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<Example />);
      await thumbnail('Ridge').click();
      await expect.element(viewer).toBeVisible();
      await userEvent.keyboard('{Escape}');
      await expect.element(viewer).not.toBeInTheDocument();
    } finally {
      await commands.emulateMedia({ reducedMotion: null });
    }
  });

  it('is translated', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ lightbox: { close: 'Stäng', position: '{index} av {count}' } }}>
        <Example />
      </LocaleProvider>,
    );
    await thumbnail('Ridge').click();
    await expect.element(button('Stäng')).toBeVisible();
    await expect.element(page.getByText('1 av 3')).toBeVisible();
  });
});
