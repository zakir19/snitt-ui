'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { relativeTimeFormat } from '@snitt-ui/react/lib/intl';
import { cn } from '@snitt-ui/react/lib/utils';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { toast } from '@snitt-ui/react/toast';
import { LASTS, ROLES, TODAY, type Invite } from './data.ts';

export interface InvitesProps {
  invites: Invite[];
  /** Addresses that have just been invited, so their rows can be pointed out. */
  fresh: string[];
  onChange: (update: (now: Invite[]) => Invite[]) => void;
}

export function Invites({ invites, fresh, onChange }: InvitesProps) {
  const locale = useLocale();
  const [sending, setSending] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const list = useListMotion<HTMLUListElement>();
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    prepareAnnouncer();
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);

  const resend = (email: string) => {
    if (sending.includes(email)) return;
    setSending((now) => [...now, email]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setSending((now) => now.filter((item) => item !== email));
      setSent((now) => [...now, email]);
      onChange((now) => now.map((item) => (item.email === email ? { ...item, sent: TODAY } : item)));
      announce(`Invite sent again to ${email}`);
    }, 800);
    timers.current.add(timer);
  };

  const revoke = (invite: Invite) => {
    const at = invites.indexOf(invite);
    const next = invites[at + 1] ?? invites[at - 1];
    flushSync(() => onChange((now) => now.filter((item) => item.email !== invite.email)));
    const rows = box.current;
    (next ? rows?.querySelector<HTMLElement>(`li[data-id="${next.email}"]:not([data-ghost]) [data-revoke]`) : rows?.querySelector<HTMLElement>('h2'))?.focus();
    toast('Invite withdrawn', {
      description: invite.email,
      action: { label: 'Undo', onClick: () => onChange((now) => now.toSpliced(at, 0, invite)) },
    });
  };

  return (
    <div ref={box} className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 tabIndex={-1} className="sr-only">
        Invites waiting for an answer
      </h2>
      <ul ref={list} aria-label="Invites" className="sn-cut-y relative isolate m-0 flex list-none flex-col p-0">
        {invites.map((invite) => {
          const days = Math.round((Date.parse(invite.sent) - Date.parse(TODAY)) / 86_400_000);
          const expired = -days >= LASTS;
          const busy = sending.includes(invite.email);
          return (
            <li
              key={invite.email}
              data-id={invite.email}
              className={cn(
                'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-card p-3 text-card-foreground sm:px-4',
                fresh.includes(invite.email) && '[transition:background-color_1200ms_300ms_ease] starting:bg-accent',
              )}
            >
              <div className="grid min-w-0 flex-[1_1_16rem]">
                <p className="flex min-w-0 items-center gap-2 font-medium">
                  <span className="truncate">{invite.email}</span>
                  {expired ? <Badge tone="warning">Expired</Badge> : null}
                </p>
                <p className="text-muted-foreground">
                  {ROLES.find((role) => role.value === invite.role)?.label}, invited by {invite.by}{' '}
                  {relativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')}
                </p>
              </div>
              <div className="ms-auto flex gap-1.5">
                <Button variant="secondary" size="sm" loading={busy} aria-label={`Send again to ${invite.email}`} onClick={() => resend(invite.email)} className="min-w-24">
                  <TextMorph>{sent.includes(invite.email) ? 'Sent' : 'Send again'}</TextMorph>
                </Button>
                <Button variant="ghost" size="sm" data-revoke="" aria-label={`Withdraw the invite to ${invite.email}`} onClick={() => revoke(invite)}>
                  Withdraw
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {invites.length ? null : (
        <Empty>
          <EmptyMedia>
            <EmptyArt name="start" />
          </EmptyMedia>
          <EmptyTitle>No invites waiting</EmptyTitle>
          <EmptyDescription>Everyone you asked has joined. Use Invite people to ask someone else.</EmptyDescription>
        </Empty>
      )}
    </div>
  );
}
