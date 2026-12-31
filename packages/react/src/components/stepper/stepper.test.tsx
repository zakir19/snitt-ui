import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  Stepper,
  StepperContent,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
  type StepperProps,
} from './stepper.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const step = (name: RegExp) => page.getByRole('button', { name });

/** No step reaches into its neighbour, and none past the end of the row. */
function expectEachInItsOwnPlace() {
  const list = document.querySelector<HTMLElement>('ol')!;
  for (const item of list.children) {
    const trigger = item.querySelector('button')!.getBoundingClientRect();
    expect(trigger.right).toBeLessThanOrEqual(item.getBoundingClientRect().right + 0.5);
    expect(trigger.right).toBeLessThanOrEqual(list.getBoundingClientRect().right + 0.5);
  }
}

function Example(props: StepperProps) {
  return (
    <Stepper {...props}>
      <StepperList aria-label="Order">
        {['Cart', 'Delivery', 'Payment'].map((title) => (
          <StepperItem key={title}>
            <StepperTrigger>
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
      {[1, 2, 3].map((number) => (
        <StepperContent key={number} step={number}>
          <h3>Heading {number}</h3>
          <input aria-label={`Field ${number}`} />
          <button type="button" onClick={() => props.onValueChange?.(number + 1)}>
            Next
          </button>
        </StepperContent>
      ))}
    </Stepper>
  );
}

describe('Stepper', () => {
  it('marks the current step, says which are done and holds back later ones', async () => {
    const onValueChange = vi.fn();
    await render(<Example defaultValue={2} onValueChange={(value) => onValueChange(value)} />);
    await expect.element(step(/Delivery/)).toHaveAttribute('aria-current', 'step');
    await expect.element(step(/Cart.*Completed/)).toBeInTheDocument();
    await expect.element(step(/Payment/)).toHaveAttribute('aria-disabled', 'true');
    await step(/Payment/).click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
    await step(/Cart/).click();
    expect(onValueChange.mock.calls).toEqual([[1]]);
  });

  it('goes anywhere when it is not linear, from the keyboard too', async () => {
    await render(<Example linear={false} />);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(step(/Payment/)).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(step(/Payment/)).toHaveAttribute('aria-current', 'step');
    await userEvent.keyboard(' ');
  });

  it('moves focus to the new heading and keeps what was typed', async () => {
    const { rerender } = await render(<Example value={1} />);
    expect(document.activeElement).toBe(document.body);
    await page.getByRole('textbox', { name: 'Field 1' }).fill('wool');
    await rerender(<Example value={2} />);
    await expect.element(page.getByRole('heading', { name: 'Heading 2' })).toHaveFocus();
    await expect.element(page.getByRole('group', { name: /Delivery/ })).toBeVisible();
    await rerender(<Example value={1} />);
    await expect.element(page.getByRole('textbox', { name: 'Field 1' })).toHaveValue('wool');
  });

  it('leaves focus alone when the change came from outside', async () => {
    const view = (value: number) => (
      <>
        <button type="button">Elsewhere</button>
        <Example value={value} />
      </>
    );
    const { rerender } = await render(view(1));
    await page.getByRole('button', { name: 'Elsewhere' }).click();
    await rerender(view(2));
    await settled();
    await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  });

  it('opens the content under its own step when vertical', async () => {
    await render(
      <Stepper orientation="vertical" linear={false}>
        <StepperList aria-label="Setup">
          {['One', 'Two'].map((title) => (
            <StepperItem key={title}>
              <StepperTrigger>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
              <StepperContent>
                <p>About {title}</p>
              </StepperContent>
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>,
    );
    await expect.element(page.getByText('About One')).toBeVisible();
    await step(/Two/).click();
    await expect.element(page.getByText('About Two')).toBeVisible();
    await expect.element(page.getByText('About One')).not.toBeVisible();
  });

  it('cuts long names short instead of spilling over', async () => {
    const titles = ['Customer and billing details', 'Delivery address and time', 'Payment and invoice reference'];
    for (const value of [1, 3]) {
      const view = await render(
        <div style={{ width: 600 }}>
          <Stepper value={value}>
            <StepperList aria-label="Order">
              {titles.map((title) => (
                <StepperItem key={title}>
                  <StepperTrigger>
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperList>
          </Stepper>
        </div>,
      );
      expectEachInItsOwnPlace();
      await view.unmount();
    }
  });

  it('keeps the words of the current step off the next number in a narrow row', async () => {
    await render(
      <div style={{ width: 327 }}>
        <Stepper value={2}>
          <StepperList aria-label="Order">
            {['Paid', 'Delivery', 'Sent', 'Delivered'].map((title) => (
              <StepperItem key={title}>
                <StepperTrigger>
                  <StepperTitle>{title}</StepperTitle>
                </StepperTrigger>
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      </div>,
    );
    expectEachInItsOwnPlace();
    const title = page.getByText('Delivery', { exact: true }).element();
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
  });

  it('draws the focus ring of a vertical step beside the line, not across it', async () => {
    const view = (value: number) => (
      <Stepper value={value} orientation="vertical" linear={false}>
        <StepperList aria-label="Setup">
          {['One', 'Two'].map((title) => (
            <StepperItem key={title}>
              <StepperTrigger>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
              <StepperContent>
                <p>About {title}</p>
              </StepperContent>
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    );
    const { rerender } = await render(view(1));
    await userEvent.tab();
    await rerender(view(2));
    const group = page.getByRole('group', { name: 'Two' });
    await expect.element(group).toHaveFocus();
    expect(getComputedStyle(group.element()).outlineStyle).toBe('none');
    const ringed = group.element().querySelector<HTMLElement>('p')!.parentElement!;
    expect(getComputedStyle(ringed).outlineStyle).toBe('solid');
  });
});
