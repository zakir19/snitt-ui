'use client';

import { useState } from 'react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@snitt-ui/react/item';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { Swap } from '@snitt-ui/react/swap';
import { toast } from '@snitt-ui/react/toast';
import type { Ticket } from './data.ts';

export type LabelState = 'none' | 'sending' | 'sent';

/** Who is writing, and what they bought. */
export function Customer({ ticket, label, onSendLabel }: { ticket: Ticket; label: LabelState; onSendLabel: () => void }) {
  const [opened, setOpened] = useState<string | null>(null);
  const { order } = ticket;
  return (
    <div className="grid content-start gap-7 p-5 text-sm">
      <div className="grid justify-items-start gap-1">
        <Avatar name={ticket.name} size="lg" aria-hidden="true" className="mb-2" />
        <h2 className="text-base font-semibold">{ticket.name}</h2>
        <p className="text-muted-foreground">{ticket.city}</p>
        <CopyButton value={ticket.email} variant="ghost" size="sm" className="-ms-3 max-w-[calc(100%+0.75rem)] overflow-hidden">
          {ticket.email}
        </CopyButton>
      </div>

      <section aria-labelledby="order-title" className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 id="order-title" className="font-semibold">
            Order {order.id}
          </h3>
          <Badge tone={order.tone}>{order.status}</Badge>
        </div>
        <p className="text-muted-foreground">{order.note}</p>
        <dl className="grid gap-1.5">
          {order.items.map(([name, price]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt>{name}</dt>
              <dd className="whitespace-nowrap tabular-nums">{price}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 font-semibold">
            <dt>Total</dt>
            <dd className="whitespace-nowrap tabular-nums">{order.total}</dd>
          </div>
        </dl>
        <Button
          variant="secondary"
          className="justify-self-stretch"
          // Stays focusable after the label has gone, so the keyboard does not lose its place.
          disabled={label !== 'none'}
          focusableWhenDisabled
          onClick={onSendLabel}
        >
          {label === 'none' ? null : <StatusIcon status={label === 'sent' ? 'success' : 'pending'} className="size-4" />}
          <Swap value={label}>{label === 'none' ? 'Send return label' : label === 'sending' ? 'Sending label' : 'Return label sent'}</Swap>
        </Button>
      </section>

      {ticket.earlier.length ? (
        <section aria-labelledby="earlier-title" className="grid gap-2">
          <h3 id="earlier-title" className="font-semibold">
            Earlier orders
          </h3>
          <ItemGroup aria-labelledby="earlier-title" className="-mx-3 w-auto">
            {ticket.earlier.map((past) => (
              <Item
                key={past.id}
                size="sm"
                render={
                  <button
                    type="button"
                    onClick={() => {
                      setOpened(past.id);
                      toast(`Order ${past.id}`, { description: `${past.what}, ${past.total}. Delivered and paid.` });
                    }}
                  />
                }
                aria-current={opened === past.id || undefined}
              >
                <ItemContent>
                  <ItemTitle>{past.what}</ItemTitle>
                  <ItemDescription>{past.id}</ItemDescription>
                </ItemContent>
                <span className="whitespace-nowrap text-muted-foreground tabular-nums">{past.total}</span>
              </Item>
            ))}
          </ItemGroup>
        </section>
      ) : null}

      <section aria-labelledby="facts-title" className="grid gap-2">
        <h3 id="facts-title" className="font-semibold">
          With us
        </h3>
        <DescriptionList layout="side">
          <DescriptionTerm>Since</DescriptionTerm>
          <DescriptionDetails>{ticket.since}</DescriptionDetails>
          <DescriptionTerm>Orders</DescriptionTerm>
          <DescriptionDetails>{ticket.orders}</DescriptionDetails>
          <DescriptionTerm>Spent</DescriptionTerm>
          <DescriptionDetails>{ticket.spent}</DescriptionDetails>
        </DescriptionList>
      </section>
    </div>
  );
}
