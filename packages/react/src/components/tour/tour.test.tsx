import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Tour, TourTrigger, type TourProps } from './tour.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example({ extra, ...props }: Partial<TourProps> & { extra?: boolean }) {
  return (
    <div>
      <button id="one">One</button>
      {extra === false ? null : <button id="two">Two</button>}
      <button id="three" style={{ display: 'block', marginBlockStart: 1600 }}>
        Three
      </button>
      <Tour
        steps={[
          { target: '#one', title: 'First thing', description: 'About one.' },
          { target: '#two', title: 'Second thing', description: 'About two.' },
          { target: '#gone', title: 'Never shown' },
          { target: '#three', title: 'Third thing', description: 'About three.' },
        ]}
        {...props}
      >
        <TourTrigger>Start</TourTrigger>
      </Tour>
    </div>
  );
}

const trigger = page.getByRole('button', { name: 'Start' });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const dialog = (name: string) => page.getByRole('dialog', { name });
const hole = () => document.querySelector<HTMLElement>('[data-slot=tour-spotlight]')!;
const announced = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

/** How far the hole is from fitting round the element. */
const miss = (id: string) => {
  const target = document.getElementById(id)!.getBoundingClientRect();
  const box = hole().getBoundingClientRect();
  return Math.abs(box.left - (target.left - 6)) + Math.abs(box.top - (target.top - 6)) + Math.abs(box.width - target.width - 12);
};

describe('Tour', () => {
  it('opens on the first step with focus on Next, and passes axe in both modes', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog('First thing')).toHaveAccessibleDescription('About one.');
    await expect.element(button('Next')).toHaveFocus();
    await expect.element(page.getByText('Step 1 of 3')).toBeVisible();
    await expect.poll(() => miss('one')).toBeLessThan(1);
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('moves the hole, passes over a missing target, scrolls and announces', async () => {
    const onStepChange = vi.fn();
    const onFinish = vi.fn();
    await render(<Example onStepChange={onStepChange} onFinish={onFinish} />);
    await trigger.click();
    await button('Next').click();
    await expect.element(dialog('Second thing')).toBeVisible();
    await expect.poll(() => miss('two')).toBeLessThan(1);
    await expect.poll(announced).toContain('Step 2 of 3. Second thing. About two.');
    await button('Next').click();
    await expect.element(dialog('Third thing')).toBeVisible();
    await expect.poll(() => window.scrollY).toBeGreaterThan(500);
    await expect.poll(() => miss('three'), { timeout: 3000 }).toBeLessThan(1);
    expect(onStepChange.mock.calls.map(([step]) => step)).toEqual([1, 3]);
    await expect.element(button('Skip tour')).not.toBeInTheDocument();
    await button('Done').click();
    await expect.element(dialog('Third thing')).not.toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledOnce();
    window.scrollTo(0, 0);
  });

  it('works from the keyboard and gives focus back', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(button('Next')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(dialog('Second thing')).toBeVisible();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(dialog('First thing')).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await expect.element(dialog('Second thing')).toBeVisible();
    for (let step = 0; step < 4; step += 1) {
      await userEvent.tab();
      await expect.poll(() => document.activeElement?.closest('[role=dialog]')).toBeTruthy();
    }
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog('Second thing')).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('keeps focus in the card when Back reaches the first step and goes away', async () => {
    await render(<Example />);
    await trigger.click();
    await button('Next').click();
    await button('Back').click();
    await expect.element(dialog('First thing')).toBeVisible();
    await expect.element(button('Next')).toHaveFocus();
  });

  it('flips the arrows right to left', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Example />);
    await trigger.click();
    await expect.element(button('Next')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(dialog('Second thing')).toBeVisible();
  });

  it('closes from Skip and ignores a press on the page', async () => {
    const onOpenChange = vi.fn();
    const onFinish = vi.fn();
    await render(<Example onOpenChange={onOpenChange} onFinish={onFinish} />);
    await trigger.click();
    await settled();
    await userEvent.click(document.querySelector('[data-slot=tour-backdrop]')!, { position: { x: 500, y: 600 } });
    await expect.element(dialog('First thing')).toBeVisible();
    await button('Skip tour').click();
    await expect.element(dialog('First thing')).not.toBeInTheDocument();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('moves on when the target is removed while shown', async () => {
    const screen = await render(<Example />);
    await trigger.click();
    await button('Next').click();
    await expect.element(dialog('Second thing')).toBeVisible();
    await screen.rerender(<Example extra={false} />);
    await expect.element(dialog('Third thing')).toBeVisible();
    await expect.element(page.getByText('Step 2 of 2')).toBeVisible();
    window.scrollTo(0, 0);
  });

  it('does not open when nothing it points at exists', async () => {
    const onOpenChange = vi.fn();
    await render(<Example steps={[{ target: '#nothing', title: 'Lost' }, { target: '((', title: 'Bad' }]} onOpenChange={onOpenChange} />);
    await trigger.click();
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('jumps with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await render(<Example />);
      await trigger.click();
      await expect.element(dialog('First thing')).toBeVisible();
      expect(miss('one')).toBeLessThan(1);
      await button('Next').click();
      await expect.element(dialog('Second thing')).toBeVisible();
      expect(miss('two')).toBeLessThan(1);
    } finally {
      await commands.emulateMedia({ reducedMotion: null });
    }
  });

  it('docks to the bottom edge on a phone', async () => {
    await page.viewport(360, 640);
    await render(<Example />);
    await trigger.click();
    await settled();
    await expect
      .poll(() => dialog('First thing').element().getBoundingClientRect().bottom)
      .toBeCloseTo(632, 0);
    await page.viewport(1024, 768);
  });

  it('is translated', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ tour: { next: 'Nästa', stepOf: 'Steg {step} av {count}' } }}>
        <Example />
      </LocaleProvider>,
    );
    await trigger.click();
    await expect.element(button('Nästa')).toBeVisible();
    await expect.element(page.getByText('Steg 1 av 3')).toBeVisible();
  });
});
