'use client';

import { ArrowLeftIcon, CheckIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { listFormat } from '../../lib/intl.ts';
import { isComposing, isEditable } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '../choice-card/choice-card.tsx';
import { Input } from '../input/input.tsx';
import { Kbd } from '../kbd/kbd.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Textarea } from '../textarea/textarea.tsx';

export type QuestionType = 'single' | 'multiple' | 'text';

export interface QuestionOption {
  /** What the answer holds. The label when left out. */
  value?: string;
  label?: string;
  description?: string;
}

/**
 * One question. Every field may be missing while an agent is still writing it,
 * so a tool call's half-streamed input can be passed straight in.
 */
export interface Question {
  /** What the answer is filed under. Its position when left out. */
  id?: string;
  question?: string;
  description?: string;
  /**
   * `single` picks one option, `multiple` several, `text` is typed. Without it:
   * `single` when there are options, otherwise `text`.
   */
  type?: QuestionType;
  /** Options to pick from. A plain string is both value and label. */
  options?: readonly (QuestionOption | string | undefined)[];
  /** Adds a field for an answer of one's own, below the options. */
  allowOther?: boolean;
  /** Adds a skip button. */
  optional?: boolean;
  placeholder?: string;
}

/** A value, several values, or `null` for a skipped question. */
export type QuestionAnswer = string | readonly string[] | null;
export type QuestionAnswers = Readonly<Record<string, QuestionAnswer>>;

const defaultLabels = defineLabels({
  position: '{step} of {total}',
  progress: 'Question',
  back: 'Back',
  skip: 'Skip',
  next: 'Next',
  send: 'Send answers',
  other: 'Something else',
  text: 'Your answer',
  pickOne: 'Pick one',
  pickSeveral: 'Pick any number',
  answered: 'Your answers',
  skipped: 'Skipped',
  change: 'Change',
  writing: 'Writing the questions…',
  empty: 'No questions',
  sent: 'Answers sent',
});

export type QuestionFlowLabels = typeof defaultLabels;

interface Option {
  value: string;
  label: string;
  description?: string;
}

interface Ready {
  id: string;
  question: string;
  description?: string;
  type: QuestionType;
  options: Option[];
  allowOther: boolean;
  optional: boolean;
  placeholder?: string;
}

/** Keeps what can be shown. A question without words, or an option without a name, is still arriving. */
function ready(questions: readonly (Question | undefined)[] | undefined): Ready[] {
  if (!Array.isArray(questions)) return [];
  return (questions as readonly (Question | undefined)[]).flatMap((item, index) => {
    if (!item || typeof item.question !== 'string' || !item.question) return [];
    const seen = new Set<string>();
    const options = (Array.isArray(item.options) ? (item.options as NonNullable<Question['options']>) : []).flatMap((option) => {
      const entry = typeof option === 'string' ? { value: option, label: option } : option;
      const value = entry?.value ?? entry?.label;
      if (typeof value !== 'string' || !value || seen.has(value)) return [];
      seen.add(value);
      return [{ value, label: entry?.label ?? value, description: entry?.description }];
    });
    const type = item.type ?? (item.options ? 'single' : 'text');
    return [
      {
        id: item.id ?? String(index),
        question: item.question,
        description: item.description,
        type,
        options: type === 'text' ? [] : options,
        allowOther: Boolean(item.allowOther),
        optional: Boolean(item.optional),
        placeholder: item.placeholder,
      },
    ];
  });
}

const listOf = (answer: QuestionAnswer | undefined): readonly string[] =>
  typeof answer === 'string' ? (answer ? [answer] : []) : (answer ?? []);

const isAnswered = (answer: QuestionAnswer | undefined): boolean => listOf(answer).some((value) => value.trim());

/** One bar, cut into as many pieces as there are questions. */
function Pieces({ step, total, label, text }: { step: number; total: number; label: string; text: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step + 1}
      aria-valuetext={text}
      data-slot="question-flow-progress"
      className="flex h-1.5 min-w-0 flex-1 gap-(--cut,2px)"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-on={index <= step || undefined}
          className="group/piece relative min-w-0 flex-1 overflow-clip rounded-[2px] bg-secondary first:rounded-s-full last:rounded-e-full forced-colors:border forced-colors:border-[CanvasText]"
        >
          <span className="absolute inset-0 origin-left scale-x-0 bg-primary [transition:scale_var(--spring-move)] group-data-on/piece:scale-x-100 motion-reduce:transition-none rtl:origin-right forced-colors:bg-[Highlight]" />
        </span>
      ))}
    </div>
  );
}

interface Parts {
  /** Options that were chosen. */
  ticked: readonly string[];
  /** What was written in the field for something else. */
  typed: string;
}

/** A saved answer taken apart again: what is not an option must have been typed. */
const apart = (answer: readonly string[], options: Ready['options']): Parts => {
  const isOption = (value: string): boolean => options.some((option) => option.value === value);
  return { ticked: answer.filter(isOption), typed: answer.find((value) => !isOption(value)) ?? '' };
};

interface StepProps {
  question: Ready;
  answer: QuestionAnswer | undefined;
  onAnswer: (answer: QuestionAnswer) => void;
  disabled: boolean;
  headingId: string;
  labels: QuestionFlowLabels;
}

function Step({ question, answer, onAnswer, disabled, headingId, labels }: StepProps) {
  const { type, options, allowOther } = question;
  // What was ticked and what was typed are kept apart, because on the way to “Large” somebody types “L”.
  const [own, setOwn] = useState(() => apart(listOf(answer), options));
  const together = ({ ticked, typed }: Parts): readonly string[] => (typed && !ticked.includes(typed) ? [...ticked, typed] : ticked);
  // The answer changed from outside: that is what counts.
  if (together(own).join('\n') !== listOf(answer).join('\n')) setOwn(apart(listOf(answer), options));
  const change = (next: Parts): void => {
    setOwn(next);
    onAnswer(type === 'multiple' ? together(next) : (together(next)[0] ?? ''));
  };
  const hintId = useId();
  const hint = question.description ?? (type === 'multiple' ? labels.pickSeveral : type === 'single' ? labels.pickOne : undefined);

  const cards = options.map((option, index) => (
    <ChoiceCard key={option.value} value={option.value} className="items-center py-2.5 ps-3 pe-10">
      <ChoiceCardTitle>{option.label}</ChoiceCardTitle>
      {option.description ? <ChoiceCardDescription>{option.description}</ChoiceCardDescription> : null}
      {index < 9 ? (
        <Kbd aria-hidden="true" className="absolute inset-e-3 top-1/2 -translate-y-1/2 pointer-coarse:hidden">
          {index + 1}
        </Kbd>
      ) : null}
    </ChoiceCard>
  ));
  const group = { 'aria-labelledby': headingId, 'aria-describedby': hint ? hintId : undefined, disabled };

  return (
    <div className="grid gap-3 pb-1">
      <div className="grid gap-1">
        <h3 id={headingId} tabIndex={-1} className="sn-focus m-0 rounded-sm text-base leading-6 font-semibold text-pretty wrap-anywhere">
          {question.question}
        </h3>
        {hint ? (
          <p id={hintId} className="m-0 text-sm leading-5 text-pretty text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {type === 'text' ? (
        <Textarea
          aria-labelledby={headingId}
          aria-describedby={hint ? hintId : undefined}
          placeholder={question.placeholder ?? labels.text}
          minRows={2}
          disabled={disabled}
          value={typeof answer === 'string' ? answer : ''}
          onValueChange={onAnswer}
        />
      ) : !options.length ? null : type === 'multiple' ? (
        <ChoiceCardGroup multiple {...group} value={[...own.ticked]} onValueChange={(ticked) => change({ ...own, ticked })}>
          {cards}
        </ChoiceCardGroup>
      ) : (
        <ChoiceCardGroup {...group} value={own.ticked[0] ?? ''} onValueChange={(value) => change({ ticked: [value], typed: '' })}>
          {cards}
        </ChoiceCardGroup>
      )}
      {type !== 'text' && (allowOther || !options.length) ? (
        <Input
          data-other=""
          aria-label={`${labels.other}: ${question.question}`}
          placeholder={question.placeholder ?? labels.other}
          disabled={disabled}
          value={own.typed}
          onValueChange={(typed) => change({ ticked: type === 'multiple' ? own.ticked : [], typed })}
        />
      ) : null}
    </div>
  );
}

export interface QuestionFlowProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** What to ask, one at a time. Unfinished entries are left out until they have words. */
  questions?: readonly (Question | undefined)[];
  /** The answers so far, by question `id`. */
  answers?: QuestionAnswers;
  /** Answers to start from, for a flow that is picked up again. */
  defaultAnswers?: QuestionAnswers;
  /** Called on every change, so a half finished flow can be saved. */
  onAnswersChange?: (answers: QuestionAnswers) => void;
  /** Which question shows, counted from 0. */
  step?: number;
  /** Where to start. The first question without an answer when left out. */
  defaultStep?: number;
  /** Called when someone moves to another question. */
  onStepChange?: (step: number) => void;
  /** Whether the answers are in, which shows the receipt. */
  done?: boolean;
  /**
   * Starts as a receipt.
   * @default false
   */
  defaultDone?: boolean;
  /** Called when the flow turns into a receipt or back. */
  onDoneChange?: (done: boolean) => void;
  /** Called with all the answers when the last question is answered or skipped. */
  onComplete?: (answers: QuestionAnswers) => void;
  /**
   * Set it while the questions are still arriving. The last one cannot be sent yet.
   * @default false
   */
  streaming?: boolean;
  /**
   * Lets an answer be changed from the receipt. `onComplete` is called again.
   * @default false
   */
  editable?: boolean;
  /**
   * Stops every control, for a question that is no longer waited for.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<QuestionFlowLabels>;
}

const NO_ANSWERS: QuestionAnswers = {};

/** Asks one thing at a time, and keeps a receipt of what was said. */
function QuestionFlow({
  questions: given,
  answers: answersProp,
  defaultAnswers = NO_ANSWERS,
  onAnswersChange,
  step: stepProp,
  defaultStep,
  onStepChange,
  done: doneProp,
  defaultDone = false,
  onDoneChange,
  onComplete,
  streaming = false,
  editable = false,
  disabled = false,
  labels: own,
  className,
  onKeyDown,
  ref,
  ...props
}: QuestionFlowProps) {
  const labels = useLabels('question-flow', defaultLabels, own);
  const locale = useLocale();
  const questions = ready(given);
  const [answers, setAnswers] = useControllableState({ value: answersProp, defaultValue: defaultAnswers, onChange: onAnswersChange });
  const [step, setStep] = useControllableState({
    value: stepProp,
    defaultValue:
      defaultStep ??
      Math.max(
        0,
        questions.findIndex((question) => (answersProp ?? defaultAnswers)[question.id] === undefined),
      ),
    onChange: onStepChange,
  });
  const [done, setDone] = useControllableState({ value: doneProp, defaultValue: defaultDone, onChange: onDoneChange });
  // Someone who came back from the receipt to fix one answer goes straight back to it.
  const [fixing, setFixing] = useState(false);
  const headingId = useId();
  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const page = useRef<HTMLDivElement>(null);
  /** How the last move was made, until the new page has used it. */
  const move = useRef<{ keyboard: boolean; direction: 1 | -1 }>(undefined);

  const total = questions.length;
  const at = Math.min(Math.max(0, step), Math.max(0, total - 1));
  const question = questions[at];
  const last = at === total - 1;
  const answered = isAnswered(question && answers[question.id]);
  const position = fillLabel(locale, labels.position, { step: at + 1, total });
  const waiting = streaming && last;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useLayoutEffect(() => {
    const made = move.current;
    if (!made) return;
    move.current = undefined;
    const element = page.current;
    if (!element) return;
    // Focus follows into the new page, so it does not fall back to the top of the document.
    // In order of preference: a plain selector list would give whichever comes first on the page.
    const wanted = made.keyboard
      ? ['[role=radio][data-checked]', '[role=radio], [role=checkbox]', 'textarea, input[data-other]', 'h3']
      : ['h3'];
    const target = wanted.map((selector) => element.querySelector<HTMLElement>(selector)).find(Boolean);
    target?.focus({ preventScroll: true });
    if (made.keyboard || prefersReducedMotion()) return;
    const sign = made.direction * (element.matches(':dir(rtl)') ? -1 : 1);
    motion(element, { opacity: [0, 1] }, { duration: 160 });
    motion(element, { translate: [`${sign * 1.5}rem 0`, '0 0'] }, { spring: 'move' });
  }, [at, done]);

  const go = (next: number, keyboard: boolean): void => {
    move.current = { keyboard, direction: next >= at ? 1 : -1 };
    setStep(next);
  };

  const finish = (result: QuestionAnswers, keyboard: boolean): void => {
    move.current = { keyboard, direction: 1 };
    setFixing(false);
    setDone(true);
    onComplete?.(result);
    announce(labels.sent);
  };

  const advance = (result: QuestionAnswers, keyboard: boolean): void => {
    // Back to the receipt, unless a question that was never reached is still open.
    if (fixing && questions.every((item) => result[item.id] !== undefined)) finish(result, keyboard);
    else if (!last) go(at + 1, keyboard);
    else finish(result, keyboard);
  };

  const submit = (keyboard: boolean): void => {
    if (!question || disabled || waiting || !(answered || question.optional)) return;
    const result = answered ? answers : { ...answers, [question.id]: null };
    if (!answered) setAnswers(result);
    advance(result, keyboard);
  };

  const skip = (event: MouseEvent): void => {
    if (!question) return;
    const result = { ...answers, [question.id]: null };
    setAnswers(result);
    advance(result, event.detail === 0);
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    const target = event.target as HTMLElement;
    // Radios and checkboxes swallow Enter before it gets here. It still means “go on”.
    const handled = event.defaultPrevented && !target.closest('[role=radio], [role=checkbox]');
    if (handled || done || !question || isComposing(event) || event.altKey) return;
    // Command or Control with Enter sends from anywhere, the long text included.
    if (event.ctrlKey || event.metaKey) {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submit(true);
      return;
    }
    if (event.key === 'Enter') {
      // Buttons do their own thing, and Shift+Enter is a new line.
      if (event.shiftKey || target.closest('button')) return;
      event.preventDefault();
      submit(true);
      return;
    }
    if (isEditable(target) || !/^[1-9]$/.test(event.key)) return;
    const card = root.current?.querySelectorAll<HTMLElement>('[data-slot=choice-card]')[Number(event.key) - 1];
    if (!card) return;
    event.preventDefault();
    card.focus();
    card.click();
  };

  const show = (item: Ready): string => {
    const values = listOf(answers[item.id]).map((value) => item.options.find((option) => option.value === value)?.label ?? value);
    return values.length ? listFormat(locale, { type: 'conjunction' }).format(values) : labels.skipped;
  };

  const shell = cn('grid w-full min-w-0 gap-3 rounded-xl border border-transparent bg-card p-4 text-sm text-card-foreground', className);

  if (!total) {
    return (
      <div ref={both} data-slot="question-flow" className={shell} {...props}>
        <p className="m-0 flex items-center gap-2 text-muted-foreground">
          {streaming ? <Spinner label="" /> : null}
          {streaming ? labels.writing : labels.empty}
        </p>
      </div>
    );
  }

  return (
    <div ref={both} data-slot="question-flow" data-done={done || undefined} className={shell} onKeyDown={keys} {...props}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          event.stopPropagation();
          // A click from the keyboard has no clicks to count.
          const native = event.nativeEvent as SubmitEvent & { detail?: number };
          submit(native.submitter?.dataset.keyboard === 'true');
        }}
      >
        {done || !question ? null : (
          <div className="flex items-center gap-3">
            <Pieces step={at} total={total} label={labels.progress} text={position} />
            <span aria-hidden="true" className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {position}
            </span>
          </div>
        )}
        {/* Only what changes is measured, so the buttons under it ride along and are never cut off. */}
        <AutoHeight>
          {done ? (
          <div ref={page} className="grid gap-3">
            <h3 tabIndex={-1} className="sn-focus m-0 flex items-center gap-2 rounded-sm text-sm font-semibold">
              <span className="grid size-5 shrink-0 place-items-center rounded-full border border-transparent bg-success text-success-foreground transition-[scale,opacity] duration-200 starting:scale-50 starting:opacity-0">
                <CheckIcon aria-hidden="true" className="size-3" />
              </span>
              {labels.answered}
            </h3>
            <ul data-slot="question-flow-receipt" className="sn-cut-y m-0 list-none p-0">
              {questions.map((item, index) => (
                <li key={item.id} className="flex min-w-0 items-start gap-2 rounded-lg bg-block px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-xs leading-4 text-muted-foreground wrap-anywhere">{item.question}</p>
                    <p className={cn('m-0 mt-0.5 leading-5 wrap-anywhere whitespace-pre-line', !listOf(answers[item.id]).length && 'text-muted-foreground')}>
                      {show(item)}
                    </p>
                  </div>
                  {editable && !disabled ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      aria-label={`${labels.change}: ${item.question}`}
                      onClick={(event) => {
                        move.current = { keyboard: event.detail === 0, direction: -1 };
                        setFixing(true);
                        setStep(index);
                        setDone(false);
                      }}
                    >
                      {labels.change}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          ) : question ? (
            <div key={question.id} ref={page}>
              <Step
                question={question}
                answer={answers[question.id]}
                disabled={disabled}
                headingId={headingId}
                labels={labels}
                onAnswer={(answer) => setAnswers({ ...answers, [question.id]: answer })}
              />
            </div>
          ) : null}
        </AutoHeight>
        {done || !question ? null : (
          <div data-slot="question-flow-actions" className="flex flex-wrap items-center gap-2">
            {at > 0 ? (
              <Button variant="ghost" size="sm" disabled={disabled} onClick={(event) => go(at - 1, event.detail === 0)}>
                <ArrowLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
                {labels.back}
              </Button>
            ) : null}
            <span className="ms-auto flex flex-wrap justify-end gap-2">
              {question.optional ? (
                <Button variant="ghost" size="sm" disabled={disabled || waiting} focusableWhenDisabled onClick={skip}>
                  {labels.skip}
                </Button>
              ) : null}
              <Button
                type="submit"
                size="sm"
                disabled={disabled || (!answered && !question.optional)}
                focusableWhenDisabled
                loading={waiting}
                onClick={(event) => {
                  event.currentTarget.dataset.keyboard = String(event.detail === 0);
                }}
              >
                {last && !streaming ? labels.send : labels.next}
              </Button>
            </span>
          </div>
        )}
      </form>
    </div>
  );
}

export { QuestionFlow };
