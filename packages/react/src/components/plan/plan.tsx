'use client';

import { ChevronDownIcon, MinusIcon } from 'lucide-react';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible/collapsible.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';

/** `waiting` is for a step that waits for a person, such as a review or an approval. */
export type PlanStatus = 'pending' | 'running' | 'waiting' | 'done' | 'failed' | 'skipped';

export interface PlanStep {
  id: string;
  title: ReactNode;
  status: PlanStatus;
  description?: ReactNode;
  /** A button or link for this step, such as “Add a product” in a checklist. */
  action?: ReactNode;
  steps?: PlanStep[];
}

const defaultLabels = defineLabels({
  pending: 'Not started',
  running: 'In progress',
  waiting: 'Waiting for you',
  done: 'Done',
  failed: 'Failed',
  skipped: 'Skipped',
  progress: { other: '{done} of {count} done' },
  now: 'Step {step} of {total}',
  nowWaiting: 'Step {step} of {total}. Waiting for you',
  nowFailed: 'Step {step} of {total} failed',
  complete: 'All steps done',
});

export type PlanLabels = typeof defaultLabels;

const isOver = (step: PlanStep): boolean => step.status === 'done' || step.status === 'skipped';
/** The step at hand, whether it works or waits. */
const isNow = (step: PlanStep): boolean => step.status === 'running' || step.status === 'waiting';
/** The one to look at. A step with running children is not, its child is. */
const isLoose = (step?: PlanStep): boolean => step !== undefined && ((isNow(step) && !step.steps?.some(isNow)) || step.status === 'failed');

function Mark({ status }: { status: PlanStatus }) {
  if (status === 'skipped') {
    return (
      <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full border border-input text-muted-foreground">
        <MinusIcon className="size-3" />
      </span>
    );
  }
  return (
    <StatusIcon
      status={status === 'running' ? 'pending' : status === 'waiting' ? 'warning' : status === 'done' ? 'success' : status === 'failed' ? 'error' : 'idle'}
    />
  );
}

interface StepProps {
  step: PlanStep;
  labels: PlanLabels;
  nested: boolean;
  /** Its neighbours, which it turns a round side to when they come loose. */
  before?: PlanStep;
  after?: PlanStep;
}

function Step({ step, labels, nested, before, after }: StepProps) {
  const list = useListMotion<HTMLOListElement>();
  const over = isOver(step);
  const loose = isLoose(step);
  return (
    <li
      data-slot="plan-step"
      data-status={step.status}
      data-loose={loose ? '' : undefined}
      aria-current={isNow(step) ? 'step' : undefined}
      className={cn(
        'min-w-0 [transition:border-radius_var(--spring-loose),margin_var(--spring-loose)] motion-reduce:transition-none',
        nested
          ? 'rounded-md border border-transparent data-loose:bg-card'
          : 'rounded-cut border border-transparent bg-block data-loose:my-0.5 data-loose:rounded-xl! data-loose:last:mb-0 last:rounded-b-xl',
        !nested && isLoose(before) && 'rounded-t-xl',
        !nested && isLoose(after) && 'rounded-b-xl',
      )}
    >
      <div className={cn('flex items-start gap-2.5', nested ? 'px-2 py-1' : 'px-3 py-2')}>
        <span className="mt-0.5 flex">
          <Mark status={step.status} />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'wrap-anywhere decoration-1 transition-[color,text-decoration-color] duration-200',
              over ? 'text-muted-foreground line-through decoration-muted-foreground' : 'text-foreground line-through decoration-transparent',
              isNow(step) && 'font-medium',
            )}
          >
            {step.title}
            <span className="sr-only">. {labels[step.status]}</span>
          </p>
          {step.description ? <p className="text-muted-foreground wrap-anywhere">{step.description}</p> : null}
          {step.action && !over ? <div className="mt-2">{step.action}</div> : null}
        </div>
        {step.status === 'failed' || step.status === 'skipped' || step.status === 'waiting' ? (
          <span aria-hidden="true" className={cn('shrink-0', step.status === 'failed' ? 'text-destructive-ink' : 'text-muted-foreground')}>
            {labels[step.status]}
          </span>
        ) : null}
      </div>
      {step.steps?.length ? (
        <ol ref={list} className="relative grid gap-0.5 pe-1 pb-1 ps-7">
          {step.steps.map((child) => (
            <Step key={child.id} step={child} labels={labels} nested />
          ))}
        </ol>
      ) : null}
    </li>
  );
}

export interface PlanProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The steps in order, each with its status. */
  steps: PlanStep[];
  /** What the plan is for. */
  title: ReactNode;
  /** Whether the steps show. */
  open?: boolean;
  /**
   * Whether they show at first.
   * @default true
   */
  defaultOpen?: boolean;
  /** Called when the reader opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<PlanLabels>;
}

/** The steps of a task or a checklist, with how far it has come. The step at hand comes loose. */
function Plan({ steps, title, open, defaultOpen = true, onOpenChange, labels: own, className, ...props }: PlanProps) {
  const labels = useLabels('plan', defaultLabels, own);
  const locale = useLocale();
  const list = useListMotion<HTMLOListElement>();
  const done = steps.filter((step) => step.status === 'done').length;
  // A skipped step is not work that was done, nor work that is left.
  const total = steps.filter((step) => step.status !== 'skipped').length;
  const complete = steps.length > 0 && steps.every(isOver);
  const last = useRef({ complete, statuses: new Map(steps.map((step) => [step.id, step.status])) });

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const { complete: wasComplete, statuses } = last.current;
    last.current = { complete, statuses: new Map(steps.map((step) => [step.id, step.status])) };
    if (complete && !wasComplete) return announce(labels.complete);
    // What needs a person comes before what goes on by itself.
    for (const [status, label] of [['failed', labels.nowFailed], ['waiting', labels.nowWaiting], ['running', labels.now]] as const) {
      const at = steps.findIndex((step) => step.status === status && statuses.get(step.id) !== status);
      if (at !== -1) return announce(fillLabel(locale, label, { step: at + 1, total: steps.length }));
    }
  }, [steps, complete, labels, locale]);

  return (
    <div data-slot="plan" className={cn('min-w-0 overflow-x-clip text-sm', className)} {...props}>
      <Collapsible {...(open === undefined ? { defaultOpen } : { open })} onOpenChange={onOpenChange} className="group/plan">
        <CollapsibleTrigger
          className={cn(
            'sn-focus-inset block w-full cursor-pointer rounded-xl border border-transparent bg-block px-3 py-2.5 text-start text-foreground [transition:border-radius_var(--spring-loose)] motion-reduce:transition-none',
            !isLoose(steps[0]) && 'data-panel-open:rounded-b-cut',
          )}
        >
          <span className="flex items-center gap-2">
            <span data-slot="plan-title" className="min-w-0 flex-1 truncate font-medium">
              {title}
            </span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {fillLabel(locale, labels.progress, { done, count: total })}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground [transition:rotate_var(--spring-move)] group-data-open/plan:rotate-180 motion-reduce:transition-none"
            />
          </span>
          {/* One piece for every step, filled when it is done. */}
          <span aria-hidden="true" data-slot="plan-progress" className="mt-2 flex h-1.5 gap-0.5">
            {steps.map((step) => (
              <span
                key={step.id}
                className="relative min-w-0 flex-1 overflow-clip rounded-[1px] border border-transparent bg-input/40 first:rounded-s-full last:rounded-e-full"
              >
                <span
                  className={cn(
                    'absolute -inset-px origin-left [transition:scale_var(--spring-move)] motion-reduce:transition-none rtl:origin-right forced-colors:bg-[CanvasText]',
                    step.status === 'failed' ? 'bg-destructive' : 'bg-foreground',
                    step.status === 'done' || step.status === 'failed' ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
            ))}
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ol ref={list} data-slot="plan-steps" className="relative flex flex-col gap-0.5 pt-0.5">
            {steps.map((step, at) => (
              <Step key={step.id} step={step} labels={labels} nested={false} before={steps[at - 1]} after={steps[at + 1]} />
            ))}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

export { Plan };
