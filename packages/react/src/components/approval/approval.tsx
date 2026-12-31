'use client';

import { createContext, use, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { Checkbox } from '../checkbox/checkbox.tsx';
import { Collapsible, CollapsibleContent } from '../collapsible/collapsible.tsx';
import { HoldButton } from '../hold-button/hold-button.tsx';
import { Input } from '../input/input.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';
import { Swap } from '../swap/swap.tsx';

/** What the person decided. It fits `addToolApprovalResponse` of the AI SDK, with your `id` added. */
export interface ApprovalDecision {
  approved: boolean;
  /** True when they ticked “Always allow”. */
  always?: boolean;
  /** Why it was denied, if they said. */
  reason?: string;
}

const defaultLabels = {
  approve: 'Approve',
  deny: 'Deny',
  hold: 'Hold to approve',
  again: 'Press again to approve',
  always: 'Always allow this',
  reason: 'Why not? (optional)',
  confirmDeny: 'Deny request',
  back: 'Back',
  waiting: 'Needs your approval',
  approved: 'Approved',
  alwaysAllowed: 'Approved, and allowed from now on',
  denied: 'Denied',
};

export type ApprovalLabels = typeof defaultLabels;

interface ApprovalState {
  decide: (decision: ApprovalDecision) => void;
  destructive: boolean;
  disabled: boolean;
  labels: ApprovalLabels;
}

const ApprovalContext = createContext<ApprovalState | null>(null);

function useApproval(): ApprovalState {
  const state = use(ApprovalContext);
  if (!state) throw new Error('ApprovalActions goes inside Approval.');
  return state;
}

export interface ApprovalProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** What will happen, in a few words: “Refund 1 295 kr to Maja Lindqvist”. */
  title: ReactNode;
  /** The decision when you keep it. `null` while it is still open. */
  decision?: ApprovalDecision | null;
  /** The decision at first, for a saved conversation. */
  defaultDecision?: ApprovalDecision | null;
  /** Called once, when the person approves or denies. */
  onDecision?: (decision: ApprovalDecision) => void;
  /**
   * Something that cannot be taken back. Approving then takes a held press.
   * @default false
   */
  destructive?: boolean;
  /**
   * Turns the buttons off, for example while the run is stopped.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<ApprovalLabels>;
}

/** Asks before an agent does something, and stays behind as the receipt. */
function Approval({
  title,
  decision: controlled,
  defaultDecision = null,
  onDecision,
  destructive = false,
  disabled = false,
  labels: own,
  className,
  children,
  ref,
  ...props
}: ApprovalProps) {
  const labels = useLabels('approval', defaultLabels, own);
  const [decision, setDecision] = useControllableState<ApprovalDecision | null>({
    value: controlled,
    defaultValue: defaultDecision,
    onChange: (next) => next && onDecision?.(next),
  });
  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const id = useId();
  const hydrated = useHydrated();
  // Only a request that shows up while you watch splits off the thread.
  const [arrives] = useState(hydrated);
  const wasOpen = useRef(decision === null);
  const status = !decision ? labels.waiting : !decision.approved ? labels.denied : decision.always ? labels.alwaysAllowed : labels.approved;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (decision && wasOpen.current) {
      announce(status);
      // The buttons are about to go, so focus moves to the receipt instead of the top of the page.
      const active = document.activeElement;
      if (active === document.body || root.current?.contains(active)) root.current?.focus({ preventScroll: true });
    }
    wasOpen.current = decision === null;
  }, [decision, status]);

  const state = useMemo(
    () => ({ decide: setDecision, destructive, disabled, labels }),
    [setDecision, destructive, disabled, labels],
  );

  return (
    <ApprovalContext value={state}>
      <div
        ref={both}
        role="group"
        // A title with markup in it cannot be a label, but it can be pointed at.
        {...(typeof title === 'string' ? { 'aria-label': `${status}: ${title}` } : { 'aria-labelledby': `${id}status ${id}title` })}
        tabIndex={-1}
        data-slot="approval"
        data-state={!decision ? 'waiting' : decision.approved ? 'approved' : 'denied'}
        className={cn(
          'sn-focus min-w-0 overflow-x-clip rounded-xl text-sm text-foreground',
          arrives && !decision && '[transition:translate_var(--spring-move),opacity_160ms_ease] starting:translate-y-2 starting:opacity-0 motion-reduce:starting:translate-y-0',
          className,
        )}
        {...props}
      >
        <div
          data-slot="approval-header"
          className={cn(
            'flex items-start gap-2.5 border border-transparent bg-block px-3.5 py-3 [transition:border-radius_var(--spring-loose)] motion-reduce:transition-none',
            decision ? 'rounded-xl' : 'rounded-t-xl rounded-b-cut',
          )}
        >
          <StatusIcon status={!decision ? 'warning' : decision.approved ? 'success' : 'error'} className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <p id={`${id}title`} data-slot="approval-title" className="font-medium wrap-anywhere">
              {title}
            </p>
            <p id={`${id}status`} data-slot="approval-status" className="text-muted-foreground wrap-anywhere">
              <Swap value={status}>{status}</Swap>
              {decision?.reason ? <span className="whitespace-normal">: {decision.reason}</span> : null}
            </p>
          </div>
        </div>
        <Collapsible open={!decision}>
          <CollapsibleContent hiddenUntilFound={false}>
            <div className="sn-cut-y pt-0.5 *:rounded-t-cut!">{children}</div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </ApprovalContext>
  );
}

export interface ApprovalDetailsProps extends ComponentProps<'div'> {
  /** The exact values, by name. Or leave it out and pass your own content. */
  values?: Record<string, ReactNode>;
}

/** Exactly what it will be done with. */
function ApprovalDetails({ values, className, children, ...props }: ApprovalDetailsProps) {
  return (
    <div data-slot="approval-details" className={cn('rounded-b-cut bg-block px-3.5 py-3', className)} {...props}>
      {values ? (
        <dl className="grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-4 gap-y-1">
          {Object.entries(values).map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="min-w-0 font-medium wrap-anywhere whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
    </div>
  );
}

export interface ApprovalActionsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * Adds a checkbox to stop asking. You remember the answer.
   * @default false
   */
  allowAlways?: boolean;
  /**
   * Asks for a reason before denying.
   * @default true
   */
  askReason?: boolean;
  /** The words on the approve button, such as “Send email”. */
  approveLabel?: string;
}

/** Deny and approve. Neither has focus until someone gives it. */
function ApprovalActions({ allowAlways = false, askReason = true, approveLabel, className, ...props }: ApprovalActionsProps) {
  const { decide, destructive, disabled, labels } = useApproval();
  const [denying, setDenying] = useState(false);
  const [always, setAlways] = useState(false);
  const [reason, setReason] = useState('');
  const deny = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (denying) input.current?.focus();
    else if (moved.current) deny.current?.focus();
    moved.current = denying;
  }, [denying]);

  const approve = (): void => decide({ approved: true, ...(always ? { always: true } : null) });
  const refuse = (): void => decide({ approved: false, ...(reason.trim() ? { reason: reason.trim() } : null) });

  return (
    <div data-slot="approval-actions" className={cn('rounded-b-xl bg-block px-3.5 py-3', className)} {...props}>
      {denying ? (
        <div className="flex flex-wrap items-center gap-2 starting:opacity-0 transition-opacity duration-150">
          <Input
            ref={input}
            size="sm"
            aria-label={labels.reason}
            placeholder={labels.reason}
            value={reason}
            disabled={disabled}
            onChange={(event) => setReason(event.target.value)}
            onKeyDown={(event) => {
              if (isComposing(event)) return;
              if (event.key === 'Enter') refuse();
              if (event.key === 'Escape') {
                event.stopPropagation();
                setDenying(false);
              }
            }}
            className="min-w-48 flex-1"
          />
          <div className="ms-auto flex gap-2">
            <Button variant="ghost" size="sm" disabled={disabled} onClick={() => setDenying(false)}>
              {labels.back}
            </Button>
            <Button variant="outline" size="sm" disabled={disabled} onClick={refuse}>
              {labels.confirmDeny}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {allowAlways ? (
            <label className="relative flex items-center gap-2">
              <Checkbox checked={always} disabled={disabled} onCheckedChange={setAlways} />
              {labels.always}
            </label>
          ) : null}
          <div className="ms-auto flex flex-wrap justify-end gap-2">
            <Button
              ref={deny}
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => (askReason ? setDenying(true) : refuse())}
            >
              {labels.deny}
            </Button>
            {destructive ? (
              <HoldButton
                size="sm"
                disabled={disabled}
                // An answer that is taken folds the buttons away. One that is not gives them back.
                resetAfter={2000}
                againLabel={labels.again}
                doneLabel={labels.approved}
                onConfirm={approve}
              >
                {approveLabel ?? labels.hold}
              </HoldButton>
            ) : (
              <Button size="sm" disabled={disabled} onClick={approve}>
                {approveLabel ?? labels.approve}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { Approval, ApprovalActions, ApprovalDetails };
