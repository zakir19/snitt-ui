'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import type { FormErrors } from './standard-schema.ts';

export interface Problem {
  id: string;
  label: string;
  message: string;
  control: HTMLElement | null;
}

const defaultLabels = defineLabels({
  heading: { one: 'Fix {count} field to continue', other: 'Fix {count} fields to continue' },
});

export type ErrorSummaryLabels = typeof defaultLabels;

const CONTROL = 'input:not([type=hidden]):not([aria-hidden=true]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

const messageOf = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';

/** What the form shows as wrong right now, in the order it appears on the page. */
function collect(form: HTMLFormElement, errors: FormErrors): Problem[] {
  const named = new Set<string>();
  const problems: Problem[] = [];
  const fields = form.querySelectorAll<HTMLElement>('[data-slot="field"][data-invalid]');
  fields.forEach((field, index) => {
    if (field.closest('[data-ghost]')) return;
    const control = field.querySelector<HTMLElement>(CONTROL);
    const name = field.querySelector('[name]')?.getAttribute('name') ?? '';
    if (name) named.add(name);
    const label = field.querySelector<HTMLElement>('[data-slot="field-label"], [data-slot="field-legend"]');
    const heading = label?.firstChild?.textContent || label?.textContent || control?.getAttribute('aria-label') || name;
    const message =
      field.querySelector('[data-slot="field-error"]')?.textContent ||
      messageOf(errors[name]) ||
      (control as HTMLInputElement | null)?.validationMessage ||
      '';
    problems.push({ id: name || `field-${index}`, label: heading.trim(), message, control });
  });
  // Messages that belong to no field on the page, such as “The card was declined”.
  for (const [name, value] of Object.entries(errors)) {
    if (named.has(name) || form.querySelector(`[name="${CSS.escape(name)}"]`)) continue;
    problems.push({ id: `form-${name}`, label: '', message: messageOf(value), control: null });
  }
  return problems;
}

const same = (a: Problem[], b: Problem[]): boolean =>
  a.length === b.length && a.every((item, i) => item.id === b[i]!.id && item.message === b[i]!.message && item.label === b[i]!.label);

export interface ErrorSummaryBodyProps extends ComponentProps<'div'> {
  form: HTMLFormElement | null;
  errors: FormErrors;
  /** Counts submit attempts. Nothing is listed before the first one. */
  attempt: number;
  labels: Partial<ErrorSummaryLabels> | undefined;
}

/** The part of `FormErrorSummary` that reads the form. */
export function ErrorSummaryBody({ form, errors, attempt, labels, className, ...props }: ErrorSummaryBodyProps) {
  const text = useLabels('form', defaultLabels, labels);
  const locale = useLocale();
  const [problems, setProblems] = useState<Problem[]>([]);
  const list = useListMotion<HTMLUListElement>();

  const heading = (count: number): string => fillLabel(locale, text.heading, { count });

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (!form || (attempt === 0 && Object.keys(errors).length === 0)) return;
    let frame = 0;
    const read = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = collect(form, errors);
        setProblems((current) => (same(current, next) ? current : next));
      });
    };
    read();
    const changes = new MutationObserver(read);
    changes.observe(form, { subtree: true, childList: true, characterData: true, attributeFilter: ['data-invalid'] });
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
    };
  }, [form, errors, attempt]);

  // Said once per attempt, not for every field that is fixed afterwards, and not
  // again when a parent renders and passes the same messages in a new object.
  const said = useRef('');
  useEffect(() => {
    if (!form || (attempt === 0 && Object.keys(errors).length === 0)) return;
    const frame = requestAnimationFrame(() => {
      const found = collect(form, errors);
      const round = `${attempt} ${JSON.stringify(errors)}`;
      if (!found.length || said.current === round) return;
      said.current = round;
      announce(heading(found.length));
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, errors, attempt]);

  const shown = attempt === 0 && Object.keys(errors).length === 0 ? [] : problems;
  // Only for leaving: the box fades as it closes, so it does not blank out first.
  const box = useListMotion<HTMLDivElement>({ enabled: shown.length === 0 });

  return (
    <AutoHeight>
      {/* Without movement nothing closes, so a leaving copy would lie over what comes after. */}
      <div ref={box} className="relative flow-root motion-reduce:*:data-ghost:hidden">
        {shown.length ? (
          <div className="pb-5">
            <div
              role="group"
              aria-label={heading(shown.length)}
              data-slot="form-error-summary"
              className={cn(
                'sn-cut-x items-stretch *:border *:border-transparent [transition:opacity_160ms_ease,translate_var(--spring-pop)] starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0 in-data-ghost:transition-none',
                className,
              )}
              {...props}
            >
              <span aria-hidden="true" className="flex w-10 shrink-0 justify-center rounded-xl bg-destructive pt-3.5 text-destructive-foreground">
                <CircleAlertIcon className="size-4" />
              </span>
              <div className="min-w-0 flex-1 rounded-xl bg-block p-1 text-secondary-foreground">
                <p className="px-2.5 pt-2 pb-1 text-sm leading-5 font-medium">{heading(shown.length)}</p>
                <ul ref={list} className="relative">
                  {shown.map((problem) => (
                    <li key={problem.id}>
                      {problem.control ? (
                        <button
                          type="button"
                          onClick={() => problem.control?.focus()}
                          className="sn-focus-inset block w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-start text-sm leading-5 underline-offset-4 hover:underline pointer-coarse:py-3"
                        >
                          <span className="font-medium">{problem.label}</span>{' '}
                          <span className="ms-1 text-destructive-ink">{problem.message}</span>
                        </button>
                      ) : (
                        <p className="px-2.5 py-1.5 text-sm leading-5 text-destructive-ink">{problem.message}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AutoHeight>
  );
}
