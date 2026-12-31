import { useActionState, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations } from '../../../test/a11y.ts';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { Input } from '../input/input.tsx';
import { fieldStateProps, Form, FormErrorSummary, FormSubmit, validateSchema, type StandardSchema } from './form.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const box = (name: string) => page.getByRole('textbox', { name, exact: true });
const submit = () => page.getByRole('button', { name: 'Send' });
const summary = () => page.getByRole('group', { name: /to continue/ });

function TwoFields(props: Partial<React.ComponentProps<typeof Form>>) {
  return (
    <Form onFormSubmit={() => undefined} {...props}>
      <FormErrorSummary />
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError match="valueMissing">Write your name.</FieldError>

      </Field>
      <Field name="city">
        <FieldLabel>City</FieldLabel>
        <Input required />
        <FieldError />
      </Field>
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}

const sameSchema: StandardSchema<{ a: string; b: string }> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) => {
      const { a, b } = value as { a: string; b: string };
      return a === b ? { value: { a: a.toUpperCase(), b } } : { issues: [{ path: ['b'], message: 'Make them match.' }] };
    },
  },
};

describe('Form', () => {
  it('collects values by field name', async () => {
    const onFormSubmit = vi.fn();
    await render(<TwoFields onFormSubmit={onFormSubmit} />);
    await box('Name').fill('Maja');
    await box('City').fill('Malmö');
    await submit().click();
    await expect.poll(() => onFormSubmit.mock.calls[0]?.[0]).toEqual({ name: 'Maja', city: 'Malmö' });
  });

  it('focuses the first wrong field and lists them all, then lets each line go', async () => {
    const onFormSubmit = vi.fn();
    await render(<TwoFields onFormSubmit={onFormSubmit} />);
    await expect.element(summary()).not.toBeInTheDocument();
    await submit().click();
    await expect.element(box('Name')).toHaveFocus();
    await expect.element(summary()).toHaveAccessibleName('Fix 2 fields to continue');
    expect((await findViolations()).join('\n')).toBe('');
    expect(onFormSubmit).not.toHaveBeenCalled();

    await userEvent.keyboard('Maja');
    await expect.element(summary()).toHaveAccessibleName('Fix 1 field to continue');
    await page.getByRole('button', { name: /^City/ }).click();
    await expect.element(box('City')).toHaveFocus();
    await userEvent.keyboard('Lund');
    await expect.element(summary()).not.toBeInTheDocument();
  });

  it('fades the list out while it closes, rather than blanking it first', async () => {
    await render(<TwoFields />);
    await submit().click();
    await expect.element(summary()).toBeInTheDocument();
    let left = false;
    const watch = new MutationObserver(() => {
      left ||= Boolean(document.querySelector('[data-ghost] [data-slot=form-error-summary]'));
    });
    watch.observe(document.body, { childList: true, subtree: true });
    await userEvent.keyboard('Maja');
    await page.getByRole('button', { name: /^City/ }).click();
    await userEvent.keyboard('Lund');
    await expect.element(summary()).not.toBeInTheDocument();
    await expect.poll(() => left).toBe(true);
    watch.disconnect();
  });

  it('shows server errors beside their fields, focuses them and clears them on change', async () => {
    const screen = await render(<TwoFields />);
    await box('Name').fill('Maja');
    await box('City').fill('Atlantis');
    await submit().click();
    await screen.rerender(<TwoFields errors={{ city: 'We do not deliver there.', form: 'Try again later.' }} />);
    await expect.element(box('City')).toHaveFocus();
    await expect.element(box('City')).toHaveAccessibleDescription('We do not deliver there.');
    await expect.element(summary()).toMatchTextContent('Try again later.');
    await box('City').fill('Lund');
    await expect.element(box('City')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('checks a schema, clears its old messages and passes on what it returns', async () => {
    const onFormSubmit = vi.fn();
    await render(
      <Form schema={sameSchema} onFormSubmit={onFormSubmit}>
        <Field name="a">
          <FieldLabel>First</FieldLabel>
          <Input />
          <FieldError />
        </Field>
        <Field name="b">
          <FieldLabel>Second</FieldLabel>
          <Input />
          <FieldError />
        </Field>
        <FormSubmit>Send</FormSubmit>
      </Form>,
    );
    await box('First').fill('x');
    await submit().click();
    await expect.element(box('Second')).toHaveFocus();
    await expect.element(box('Second')).toHaveAccessibleDescription('Make them match.');
    // Fixing the other field has to be enough.
    await box('First').clear();
    await submit().click();
    await expect.poll(() => onFormSubmit.mock.calls[0]?.[0]).toEqual({ a: '', b: '' });
  });

  it('stays busy until the promise settles and sends once', async () => {
    let finish = (): void => {};
    const onFormSubmit = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input />
        </Field>
        <FormSubmit>Send</FormSubmit>
      </Form>,
    );
    await submit().click();
    await expect.element(submit()).toHaveAttribute('aria-busy', 'true');
    await box('Name').click();
    await userEvent.keyboard('{Enter}');
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    finish();
    await expect.element(submit()).not.toHaveAttribute('aria-busy');
  });

  it('runs a form action and keeps what was typed', async () => {
    function Action() {
      const [state, action, pending] = useActionState(
        async (_: string, data: FormData) => `Got ${String(data.get('name'))}`,
        '',
      );
      return (
        <Form action={action} pending={pending}>
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Input />
          </Field>
          <FormSubmit>Send</FormSubmit>
          <p role="status">{state}</p>
        </Form>
      );
    }
    await render(<Action />);
    await box('Name').fill('Noor');
    await submit().click();
    await expect.element(page.getByRole('status').first()).toHaveTextContent('Got Noor');
    await expect.element(box('Name')).toHaveValue('Noor');
  });

  it('lets a form library drive a field, with its own register props', async () => {
    const onChange = vi.fn();
    await render(
      <Field name="email" {...fieldStateProps({ invalid: true, isTouched: true })}>
        <FieldLabel>Email</FieldLabel>
        <Input name="email" onChange={onChange} />
        <FieldError match>Write your email address.</FieldError>
      </Field>,
    );
    await expect.element(box('Email')).toHaveAttribute('aria-invalid', 'true');
    await expect.element(box('Email')).toHaveAccessibleDescription('Write your email address.');
    await box('Email').fill('a');
    expect(onChange).toHaveBeenCalled();
  });

  it('files schema messages by path', async () => {
    const outcome = await validateSchema(
      {
        '~standard': {
          version: 1,
          vendor: 'test',
          validate: () => ({ issues: [{ message: 'No', path: ['address', { key: 'city' }] }, { message: 'Nope' }] }),
        },
      },
      {},
    );
    expect(outcome.errors).toEqual({ 'address.city': ['No'], form: ['Nope'] });
  });

  it('still sends to its address after a schema passes', async () => {
    const send = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
    await render(
      <Form action="/save" schema={sameSchema}>
        <Field name="a">
          <FieldLabel>First</FieldLabel>
          <Input />
        </Field>
        <Field name="b">
          <FieldLabel>Second</FieldLabel>
          <Input />
          <FieldError />
        </Field>
        <FormSubmit>Send</FormSubmit>
      </Form>,
    );
    await box('First').fill('x');
    await submit().click();
    await expect.element(box('Second')).toHaveAccessibleDescription('Make them match.');
    expect(send).not.toHaveBeenCalled();
    await box('First').clear();
    await submit().click();
    await expect.poll(() => send.mock.calls.length).toBe(1);
    send.mockRestore();
  });

  it('says how many to fix once, however often the page renders again', async () => {
    const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
    const screen = await render(<TwoFields errors={{ city: 'No.' }} />);
    await expect.poll(said).toContain('Fix 1 field');
    const region = document.querySelector('[data-snitt-announcer=polite]')!;
    region.textContent = '';
    await screen.rerender(<TwoFields errors={{ city: 'No.' }} />);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(said()).toBe('');
  });

});

describe('Form with a schema and only an address to send to', () => {
  const pass: StandardSchema<Record<string, unknown>> = {
    '~standard': { version: 1, vendor: 'test', validate: (value) => ({ value: value as Record<string, unknown> }) },
  };

  it('sends the name, value and address of the button that was pressed', async () => {
    const sent: unknown[] = [];
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function (this: HTMLFormElement) {
      sent.push([this.getAttribute('action'), new FormData(this).get('intent')]);
    });
    await render(
      <Form schema={pass} action="/save">
        <button type="submit" name="intent" value="publish" formAction="/publish">
          Publish
        </button>
      </Form>,
    );
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect.poll(() => sent).toEqual([['/publish', 'publish']]);
    expect(document.querySelector('form')?.getAttribute('action')).toBe('/save');
    expect(document.querySelector('input[type=hidden]')).toBeNull();
    native.mockRestore();
  });
});

describe('Form after it was sent', () => {
  function Note({ onSent, errors }: { onSent?: () => void; errors?: Record<string, string> }) {
    const [note, setNote] = useState('');
    const [problems, setProblems] = useState<Record<string, string>>();
    return (
      <Form
        errors={problems}
        onFormSubmit={() => {
          onSent?.();
          if (errors) setProblems(errors);
          else setNote('');
        }}
      >
        <Field name="note" validate={(value) => (String(value).trim() ? null : 'Write the note first.')}>
          <FieldLabel>Note</FieldLabel>
          <Input value={note} onValueChange={setNote} />
          <FieldError />
        </Field>
        <Field name="other">
          <FieldLabel>Other</FieldLabel>
          <Input required />
          <FieldError />
        </Field>
        <FormSubmit>Send</FormSubmit>
      </Form>
    );
  }
  const complaint = () => page.getByText('Write the note first.');

  it('is like a new form: an emptied field says nothing until the next send', async () => {
    const onSent = vi.fn();
    await render(<Note onSent={onSent} />);
    await box('Other').fill('x');
    await box('Note').fill('Call back');
    await submit().click();
    await expect.poll(() => onSent.mock.calls.length).toBe(1);
    await expect.element(box('Note')).toHaveValue('');
    await expect.element(box('Note')).not.toHaveAttribute('aria-invalid');
    await box('Note').fill('a');
    await box('Note').clear();
    await box('Other').clear();
    await userEvent.tab();
    await expect.element(complaint()).not.toBeInTheDocument();
    await expect.element(box('Other')).not.toHaveAttribute('aria-invalid');

    await submit().click();
    await expect.element(complaint()).toBeVisible();
    expect(onSent).toHaveBeenCalledOnce();
    // It failed, so it checks as you type.
    await box('Note').fill('a');
    await expect.element(complaint()).not.toBeInTheDocument();
    await box('Note').clear();
    await expect.element(complaint()).toBeVisible();
  });

  it('keeps checking when the server answers with something wrong', async () => {
    await render(<Note errors={{ other: 'Taken.' }} />);
    await box('Other').fill('x');
    await box('Note').fill('Call back');
    await submit().click();
    await expect.element(page.getByText('Taken.')).toBeVisible();
    await box('Note').clear();
    await expect.element(complaint()).toBeVisible();
  });
});
