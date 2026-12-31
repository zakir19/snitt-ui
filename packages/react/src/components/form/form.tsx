'use client';

import { Form as FormPrimitive } from '@base-ui/react/form';
import {
  createContext,
  use,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ComponentProps,
} from 'react';
import { flushSync } from 'react-dom';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { FieldModeContext, UNSUBMITTED } from '../field/field.tsx';
import { ErrorSummaryBody, type ErrorSummaryLabels } from './error-summary.tsx';
import { validateSchema, type FormErrors, type StandardSchema } from './standard-schema.ts';

interface FormContextValue {
  pending: boolean;
  errors: FormErrors;
  attempt: number;
  form: HTMLFormElement | null;
}

const FormContext = createContext<FormContextValue | null>(null);

function useFormState(): FormContextValue {
  const context = use(FormContext);
  if (!context) throw new Error('FormSubmit and FormErrorSummary have to be inside a Form.');
  return context;
}

export interface FormProps<Values = Record<string, unknown>>
  extends Omit<FormPrimitive.Props, 'className' | 'action' | 'onFormSubmit' | 'errors'> {
  /**
   * Messages from your server, by field name. Each shows under its field until
   * the value changes, and the first wrong field is focused.
   */
  errors?: FormErrors;
  /**
   * Checks the values after the fields’ own rules pass. Any Standard Schema
   * works: Zod, Valibot, ArkType and others.
   */
  schema?: StandardSchema<Values>;
  /**
   * Called with the values by field name, and with what the schema made of them.
   * Return a promise and the form stays busy until it settles.
   */
  onFormSubmit?: (values: Values, details: FormPrimitive.SubmitEventDetails) => unknown;
  /**
   * A form action, such as the one from `useActionState`, or a URL. Values are
   * kept after it runs, unlike a plain React form.
   */
  action?: string | ((data: FormData) => void | Promise<void>);
  /**
   * Marks the form as busy. Pass the pending flag from `useActionState`.
   * @default false
   */
  pending?: boolean;
  className?: string;
}

/** `submit()` forgets which button was pressed, so its name, value and address are put back by hand. */
function sendNatively(form: HTMLFormElement, button: HTMLButtonElement | null): void {
  const extra = button?.name ? Object.assign(document.createElement('input'), { type: 'hidden', name: button.name, value: button.value }) : null;
  const action = form.getAttribute('action');
  const formAction = button?.getAttribute('formaction');
  if (extra) form.append(extra);
  if (formAction) form.setAttribute('action', formAction);
  // Not `form.submit`: a field named “submit” would be in its place.
  HTMLFormElement.prototype.submit.call(form);
  // The form has been read by now.
  extra?.remove();
  if (formAction) {
    if (action === null) form.removeAttribute('action');
    else form.setAttribute('action', action);
  }
}

/**
 * A form that collects the values of its fields, shows what is wrong beside
 * each one and keeps the person’s place while it is busy.
 */
function Form<Values = Record<string, unknown>>({
  errors,
  schema,
  onFormSubmit,
  action,
  pending: busy = false,
  onSubmit,
  onSubmitCapture,
  validationMode,
  className,
  ref,
  ...props
}: FormProps<Values>) {
  const [schemaErrors, setSchemaErrors] = useState<FormErrors>();
  const [waiting, setWaiting] = useState(false);
  const [transitioning, startTransition] = useTransition();
  const [attempt, setAttempt] = useState(0);
  // The last send went through, and nothing has been pressed since.
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState<HTMLFormElement | null>(null);
  const both = useMemo(() => mergeRefs(setForm, ref), [ref]);
  // State updates too late to stop a second click in the same moment.
  const locked = useRef(false);
  const pending = busy || waiting || transitioning;
  const shown = useMemo(
    () => (errors || schemaErrors ? { ...schemaErrors, ...errors } : undefined),
    [errors, schemaErrors],
  );
  const handled = Boolean(schema || onFormSubmit || typeof action === 'function');

  async function send(values: Record<string, unknown>, details: FormPrimitive.SubmitEventDetails): Promise<void> {
    const event = details.event as SubmitEvent;
    // Read now: the submitter and the form are gone from the event after an await.
    const target = event.target as HTMLFormElement;
    const submitter = event.submitter as HTMLButtonElement | null;
    const data = typeof action === 'function' ? new FormData(target, event.submitter) : null;
    locked.current = true;
    setWaiting(true);
    let failed = true;
    try {
      let output = values as Values;
      if (schema) {
        const outcome = await validateSchema(schema, values);
        if (outcome.errors) {
          setSchemaErrors(outcome.errors);
          return;
        }
        output = outcome.value;
      }
      // Before anyone is told, so that fields emptied in there say nothing.
      flushSync(() => setSent(true));
      if (data && typeof action === 'function') {
        startTransition(async () => {
          await action(data);
        });
      }
      await onFormSubmit?.(output, details);
      // The browser was held back while the schema ran. With nobody else to
      // send it, send it now. `submit()` does not start another round.
      if (schema && !onFormSubmit && typeof action === 'string') sendNatively(target, submitter);
      failed = false;
    } finally {
      if (failed) setSent(false);
      locked.current = false;
      setWaiting(false);
    }
  }

  const context = useMemo<FormContextValue>(
    () => ({ pending, errors: shown ?? {}, attempt, form }),
    [pending, shown, attempt, form],
  );

  // Messages from the server mean it did not go through after all.
  const fresh = sent && !(shown && Object.keys(shown).length > 0) && (validationMode ?? 'onSubmit') === 'onSubmit';

  return (
    <FormContext value={context}>
      <FieldModeContext value={fresh ? UNSUBMITTED : undefined}>
        <FormPrimitive
          data-slot="form"
          data-pending={pending || undefined}
          aria-busy={pending || undefined}
          className={cn('min-w-0', className)}
          errors={shown}
          validationMode={validationMode}
          // A URL goes to the browser. A function is run by `send`, so React does
          // not empty the fields afterwards; it stays here for use before the page
          // has its script.
          action={action}
          onSubmitCapture={(event) => {
            onSubmitCapture?.(event);
            if (locked.current || pending) {
              event.preventDefault();
              event.stopPropagation();
              return;
            }
            // Last round’s schema messages must not block this one.
            if (schemaErrors) flushSync(() => setSchemaErrors(undefined));
            setAttempt((count) => count + 1);
            setSent(false);
          }}
          onSubmit={onSubmit}
          onFormSubmit={handled ? (values, details) => void send(values, details) : undefined}
          ref={both}
          {...props}
        />
      </FieldModeContext>
    </FormContext>
  );
}

export interface FormSubmitProps extends ButtonProps {}

/** The button that sends the form. It shows a spinner while the form is busy. */
function FormSubmit({ loading = false, ...props }: FormSubmitProps) {
  const { pending } = useFormState();
  return <Button type="submit" data-slot="form-submit" loading={loading || pending} {...props} />;
}

export interface FormErrorSummaryProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Replaces the heading. `{count}` becomes the number of fields. */
  labels?: Partial<ErrorSummaryLabels>;
}

/**
 * A list of everything that is wrong, shown after a failed submit. Each line
 * takes you to its field and leaves once that is fixed. Put it where the eye
 * lands: at the top of the form, or just above the button.
 */
function FormErrorSummary(props: FormErrorSummaryProps) {
  const { errors, attempt, form } = useFormState();
  return <ErrorSummaryBody form={form} errors={errors} attempt={attempt} {...props} labels={props.labels} />;
}

export interface FieldStateLike {
  invalid?: boolean;
  isTouched?: boolean;
  isDirty?: boolean;
}

/**
 * For a form library that keeps its own state, such as React Hook Form. Spread
 * the result on `Field`. No wrapper per control is needed:
 *
 *   const { register, handleSubmit, getFieldState, formState } = useForm();
 *   const state = getFieldState('email', formState);
 *
 *   <form onSubmit={handleSubmit(save)} noValidate>
 *     <Field name="email" {...fieldStateProps(state)}>
 *       <FieldLabel>Email</FieldLabel>
 *       <Input {...register('email', { required: true })} />
 *       <FieldError match={state.invalid}>Write your email address.</FieldError>
 *     </Field>
 *   </form>
 *
 * For a control with no native input, such as `Select`, use `useController` and
 * pass `field.value` and `field.onChange` to it.
 */
export function fieldStateProps({ invalid, isTouched, isDirty }: FieldStateLike): {
  invalid: boolean;
  touched: boolean | undefined;
  dirty: boolean | undefined;
} {
  return { invalid: Boolean(invalid), touched: isTouched, dirty: isDirty };
}

export { Form, FormErrorSummary, FormSubmit, validateSchema };
export type { FormErrors, StandardSchema };
