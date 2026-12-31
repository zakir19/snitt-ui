'use client';

import { XIcon } from 'lucide-react';
import type { Ref } from 'react';
import { Badge, BadgeDot } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { Stepper, StepperItem, StepperList, StepperTitle, StepperTrigger } from '@snitt-ui/react/stepper';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { statuses, type Order, type Status } from './data.ts';

const money: Intl.NumberFormatOptions = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 };

/** Where each status stands among the three steps. Four is past the last one. */
const step: Record<Status, number> = { unpaid: 1, new: 2, packed: 3, sent: 4, returned: 4 };

export const nextStep: Partial<Record<Status, { label: string; to?: Status }>> = {
  unpaid: { label: 'Send reminder' },
  new: { label: 'Mark as packed', to: 'packed' },
  packed: { label: 'Mark as sent', to: 'sent' },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, tone } = statuses.find((item) => item.value === status)!;
  return (
    <Badge tone={tone}>
      <BadgeDot />
      {label}
    </Badge>
  );
}

export interface DetailProps {
  order: Order;
  /** Takes the focus when the panel opens. */
  headingRef?: Ref<HTMLHeadingElement>;
  reminded: boolean;
  onAdvance: (order: Order) => void;
  /** Leave it out where the panel brings its own way to close. */
  onClose?: () => void;
}

export function Detail({ order, headingRef, reminded, onAdvance, onClose }: DetailProps) {
  const locale = useLocale();
  const kronor = numberFormat(locale, money);
  const next = nextStep[order.status];
  const done = order.status === 'unpaid' && reminded;
  const placed = dateFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${order.placed}T00:00:00Z`));

  return (
    <div className="flex min-h-full flex-col gap-6 p-5">
      <div className="flex items-start gap-3">
        <div className={onClose ? 'min-w-0 flex-1' : 'min-w-0 flex-1 pe-10'}>
          <h2 ref={headingRef} tabIndex={-1} className="sn-focus rounded-sm text-lg font-semibold tracking-tight">
            Order {order.id}
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <StatusBadge status={order.status} />
            Placed {placed}
          </p>
        </div>
        {onClose ? (
          <Button variant="ghost" size="icon-sm" aria-label="Close order" onClick={onClose}>
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {order.status === 'returned' ? (
        <p className="text-sm">Came back to the shop. Check the goods, then refund {kronor.format(order.total)}.</p>
      ) : (
        <Stepper value={step[order.status]} orientation="vertical">
          <StepperList aria-label={`Progress of order ${order.id}`}>
            {['Payment', 'Packing', 'Sending'].map((title) => (
              <StepperItem key={title} disabled>
                <StepperTrigger>
                  <StepperTitle>{title}</StepperTitle>
                </StepperTrigger>
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      )}

      <ul aria-label="In this order" className="grid gap-2 text-sm">
        {order.lines.map((line) => (
          <li key={line.product} className="flex justify-between gap-3">
            <span className="min-w-0">
              {line.product} <span className="text-muted-foreground">× {line.quantity}</span>
            </span>
            <span className="whitespace-nowrap tabular-nums">{kronor.format(line.quantity * line.price)}</span>
          </li>
        ))}
        <li className="mt-1 flex justify-between gap-3 text-base font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{kronor.format(order.total)}</span>
        </li>
      </ul>

      <DescriptionList layout="stacked">
        <DescriptionTerm>Customer</DescriptionTerm>
        <DescriptionDetails>{order.customer}</DescriptionDetails>
        <DescriptionDetails className="wrap-anywhere text-muted-foreground">{order.email}</DescriptionDetails>
        <DescriptionTerm>Ships to</DescriptionTerm>
        <DescriptionDetails>{order.address}</DescriptionDetails>
      </DescriptionList>

      {next ? (
        <Button
          size="lg"
          variant={next.to ? 'default' : 'secondary'}
          // The label of a button stretched by hand starts at the left without this.
          className="mt-auto w-full"
          disabled={done}
          focusableWhenDisabled
          onClick={() => onAdvance(order)}
        >
          <TextMorph>{done ? 'Reminder sent' : next.label}</TextMorph>
        </Button>
      ) : (
        <p role="status" className="mt-auto text-sm text-muted-foreground">
          Nothing left to do on this order.
        </p>
      )}
    </div>
  );
}
