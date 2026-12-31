import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, type AccordionProps } from './accordion.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const trigger = (name: string) => page.getByRole('button', { name, exact: true });
const item = (name: string) => trigger(name).element().closest<HTMLElement>('[data-slot=accordion-item]')!;

function Example(props: AccordionProps) {
  return (
    <Accordion {...props}>
      <AccordionItem value="a">
        <AccordionTrigger>Alpha</AccordionTrigger>
        <AccordionContent>
          First answer <a href="#a">link</a>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Beta</AccordionTrigger>
        <AccordionContent>Second answer</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c" disabled>
        <AccordionTrigger>Gamma</AccordionTrigger>
        <AccordionContent>Third answer</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

describe('Accordion', () => {
  it('keeps one row open unless it is told to keep several', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={(value) => onValueChange(value)} />);
    await trigger('Alpha').click();
    await trigger('Beta').click();
    await expect.element(trigger('Alpha')).toHaveAttribute('aria-expanded', 'false');
    await expect.element(trigger('Beta')).toHaveAttribute('aria-expanded', 'true');
    expect(onValueChange.mock.calls).toEqual([[['a']], [['b']]]);
  });

  it('opens with Enter and Space, and skips what is closed when tabbing', async () => {
    await render(<Example multiple />);
    await userEvent.tab();
    await expect.element(trigger('Alpha')).toHaveFocus();
    await userEvent.tab();
    await expect.element(trigger('Beta')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(trigger('Beta')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard(' ');
    await expect.element(trigger('Beta')).toHaveAttribute('aria-expanded', 'false');
  });

  it('follows a controlled value', async () => {
    const { rerender } = await render(<Example value={[]} />);
    await trigger('Alpha').click();
    await expect.element(trigger('Alpha')).toHaveAttribute('aria-expanded', 'false');
    await rerender(<Example value={['a']} />);
    await expect.element(trigger('Alpha')).toHaveAttribute('aria-expanded', 'true');
  });

  it('uses the heading level it is given', async () => {
    await render(<Example headingLevel={4} />);
    expect(document.querySelectorAll('h4')).toHaveLength(3);
  });

  it('keeps closed content findable by the browser', async () => {
    await render(<Example />);
    const panel = item('Beta').querySelector('[data-slot=accordion-content]')!;
    expect(panel.getAttribute('hidden')).toBe('until-found');
    expect(panel.getBoundingClientRect().height).toBe(0);
    panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
    await expect.element(trigger('Beta')).toHaveAttribute('aria-expanded', 'true');
  });

  it('lets the open row come loose from the block', async () => {
    await render(<Example />);
    await trigger('Beta').click();
    await settled();
    expect(getComputedStyle(item('Beta')).borderStartStartRadius).toBe('20px');
    expect(getComputedStyle(item('Beta')).marginTop).toBe('6px');
    // The neighbour takes an outer corner where it faces the open row.
    expect(getComputedStyle(item('Alpha')).borderEndStartRadius).toBe('10px');
  });

  it('springs the panel to the full height of its content', async () => {
    await render(<Example />);
    await trigger('Alpha').click();
    const panel = item('Alpha').querySelector<HTMLElement>('[data-slot=accordion-content]')!;
    const content = panel.firstElementChild as HTMLElement;
    const running = () => panel.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty);
    await expect.poll(running).toContain('height');
    const [spring] = panel.getAnimations();
    // Where it is heading is where it rests, so nothing snaps at the end.
    const end = (spring!.effect as KeyframeEffect).getKeyframes().at(-1)!['height'];
    expect(end).toBe(`${content.offsetHeight}px`);
  });
});
