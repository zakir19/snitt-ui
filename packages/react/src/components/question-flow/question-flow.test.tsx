import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { QuestionFlow, type Question } from './question-flow.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const questions: Question[] = [
  { id: 'size', question: 'Which size?', options: ['S', 'M', 'L'] },
  { id: 'extras', question: 'Any extras?', type: 'multiple', options: ['Gift wrap', 'Card'], allowOther: true },
  { id: 'note', question: 'A note?', type: 'text', optional: true },
];

const button = (name: string) => page.getByRole('button', { name, exact: true });
const heading = (name: string) => page.getByRole('heading', { name, exact: true });
const bar = () => page.getByRole('progressbar', { name: 'Question' });

describe('QuestionFlow', () => {
  it('asks one at a time, goes back, skips and reports the answers', async () => {
    const onComplete = vi.fn();
    await render(<QuestionFlow questions={questions} onComplete={onComplete} />);
    await expect.element(bar()).toHaveAttribute('aria-valuetext', '1 of 3');
    await expect.element(button('Next')).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('radio', { name: 'M' }).click();
    await button('Next').click();
    await expect.element(heading('Any extras?')).toHaveFocus();
    await button('Back').click();
    await expect.element(page.getByRole('radio', { name: 'M' })).toBeChecked();
    await button('Next').click();
    await page.getByRole('checkbox', { name: 'Card' }).click();
    await page.getByRole('textbox').fill('A ribbon');
    await button('Next').click();
    await button('Skip').click();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ size: 'M', extras: ['Card', 'A ribbon'], note: null });
    await expect.element(heading('Your answers')).toBeInTheDocument();
    await expect.element(page.getByText('Card and A ribbon')).toBeInTheDocument();
    await expect.element(page.getByText('Skipped')).toBeInTheDocument();
    await expect.element(button('Change: Which size?')).not.toBeInTheDocument();
  });

  it('works from the keyboard alone', async () => {
    const onComplete = vi.fn();
    await render(<QuestionFlow questions={questions} onComplete={onComplete} />);
    await userEvent.tab();
    await userEvent.keyboard('3');
    await expect.element(page.getByRole('radio', { name: 'L' })).toBeChecked();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('checkbox', { name: 'Gift wrap' })).toHaveFocus();
    await userEvent.keyboard('12');
    await userEvent.keyboard('1');
    await expect.element(page.getByRole('checkbox', { name: 'Gift wrap' })).not.toBeChecked();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('1 line{Shift>}{Enter}{/Shift}two{Enter}');
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ size: 'L', extras: ['Card'], note: '1 line\ntwo' });
  });

  it('does not act on keys while text is composed', async () => {
    const onComplete = vi.fn();
    await render(<QuestionFlow questions={[{ question: 'Name?' }]} onComplete={onComplete} />);
    const field = page.getByRole('textbox');
    await field.fill('a');
    field.element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
    field.element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('opens at the first open question, and can be controlled', async () => {
    const onStepChange = vi.fn();
    const onAnswersChange = vi.fn();
    await render(
      <QuestionFlow
        questions={questions}
        defaultAnswers={{ size: 'S' }}
        onStepChange={onStepChange}
        onAnswersChange={onAnswersChange}
      />,
    );
    await expect.element(bar()).toHaveAttribute('aria-valuenow', '2');
    await page.getByRole('checkbox', { name: 'Card' }).click();
    expect(onAnswersChange).toHaveBeenLastCalledWith({ size: 'S', extras: ['Card'] });
    await button('Back').click();
    expect(onStepChange).toHaveBeenLastCalledWith(0);
  });

  it('changes one answer from the receipt and comes straight back', async () => {
    const onComplete = vi.fn();
    await render(
      <QuestionFlow questions={questions} editable defaultDone defaultAnswers={{ size: 'S', extras: ['Card'], note: null }} onComplete={onComplete} />,
    );
    await button('Change: Which size?').click();
    await page.getByRole('radio', { name: 'L' }).click();
    await button('Next').click();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ size: 'L', extras: ['Card'], note: null });
    await expect.element(heading('Your answers')).toHaveFocus();
  });

  it('survives half written input', async () => {
    const screen = await render(<QuestionFlow streaming />);
    await expect.element(page.getByText('Writing the questions…')).toBeInTheDocument();
    const halves: (Question | undefined)[][] = [
      [undefined],
      [{}],
      [{ question: 'Pick', options: [undefined, {}] }],
      [{ question: 'Pick', options: [{ label: 'One' }, 'One', ''] }],
    ];
    for (const half of halves) await screen.rerender(<QuestionFlow streaming questions={half} />);
    await expect.element(page.getByRole('radio', { name: 'One' })).toBeInTheDocument();
    await page.getByRole('radio', { name: 'One' }).click();
    await expect.element(button('Next')).toHaveAttribute('aria-busy', 'true');
    await screen.rerender(<QuestionFlow questions={halves[3]} />);
    await expect.element(button('Send answers')).toHaveAttribute('aria-disabled', 'false');
  });

  it('can be stopped', async () => {
    await render(<QuestionFlow questions={questions} disabled />);
    await expect.element(page.getByRole('radio', { name: 'S' })).toHaveAttribute('aria-disabled', 'true');
    await expect.element(button('Next')).toHaveAttribute('aria-disabled', 'true');
  });

  it('is clean on every kind of question', async () => {
    for (const step of [0, 1, 2]) {
      const screen = await render(<QuestionFlow questions={questions} defaultStep={step} />);
      expect(await findViolations()).toEqual([]);
      await screen.unmount();
    }
  });
});

describe('QuestionFlow, more', () => {
  it('lets you type an answer that begins like an option', async () => {
    const onAnswersChange = vi.fn();
    await render(<QuestionFlow questions={[{ id: 'size', question: 'Size?', options: ['S', 'L'], allowOther: true }]} onAnswersChange={onAnswersChange} />);
    const field = page.getByRole('textbox');
    await field.click();
    await userEvent.keyboard('Large');
    await expect.element(field).toHaveValue('Large');
    expect(onAnswersChange).toHaveBeenLastCalledWith({ size: 'Large' });
    await userEvent.clear(field);
    await userEvent.keyboard('L');
    await expect.element(field).toHaveValue('L');
    await page.getByRole('radio', { name: 'L' }).click();
    await expect.element(page.getByRole('radio', { name: 'L' })).toBeChecked();
    await expect.element(field).toHaveValue('');
  });

  it('keeps a ticked box while you type past its name', async () => {
    const onAnswersChange = vi.fn();
    await render(<QuestionFlow questions={[{ id: 'x', question: 'Extras?', type: 'multiple', options: ['Card'], allowOther: true }]} onAnswersChange={onAnswersChange} />);
    await page.getByRole('checkbox', { name: 'Card' }).click();
    await page.getByRole('textbox').click();
    await userEvent.keyboard('Cards');
    await expect.element(page.getByRole('textbox')).toHaveValue('Cards');
    expect(onAnswersChange).toHaveBeenLastCalledWith({ x: ['Card', 'Cards'] });
  });

  it('keeps the number keys when you pass your own ref', async () => {
    const ref = vi.fn();
    await render(<QuestionFlow questions={questions} ref={ref} />);
    await userEvent.tab();
    await userEvent.keyboard('2');
    await expect.element(page.getByRole('radio', { name: 'M' })).toBeChecked();
    expect(ref).toHaveBeenCalled();
  });

  it('has no empty group while the options are on their way', async () => {
    await render(<QuestionFlow streaming questions={[{ question: 'Pick', options: [] }]} />);
    await expect.element(page.getByRole('radiogroup')).not.toBeInTheDocument();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('does not move through several choices with arrows', async () => {
    await render(<QuestionFlow questions={[{ question: 'Extras?', type: 'multiple', options: ['Wrap', 'Card'] }]} />);
    page.getByRole('checkbox', { name: 'Wrap' }).element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('checkbox', { name: 'Wrap' })).toHaveFocus();
  });
});
