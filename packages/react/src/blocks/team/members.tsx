'use client';

import { EllipsisIcon, UserMinusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@snitt-ui/react/alert-dialog';
import { Avatar } from '@snitt-ui/react/avatar';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { dateFormat, relativeTimeFormat } from '@snitt-ui/react/lib/intl';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { SearchField } from '@snitt-ui/react/search-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { toast } from '@snitt-ui/react/toast';
import { GIVEN, ROLES, TODAY, YOU, type Member, type Role } from './data.ts';

const FILTERS = [{ value: 'all', label: 'All roles' }, ...ROLES.map(({ value, label }) => ({ value, label }))];
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export interface MembersProps {
  members: Member[];
  onChange: (update: (now: Member[]) => Member[]) => void;
  onRemove: (id: string) => void;
}

export function Members({ members, onChange, onRemove }: MembersProps) {
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [leaving, setLeaving] = useState<Member | null>(null);
  const [asking, setAsking] = useState(false);
  const list = useListMotion<HTMLUListElement>();
  const box = useRef<HTMLDivElement>(null);
  const after = useRef<string | null>(null);

  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = members.filter(
    (member) => (filter === 'all' || member.role === filter) && `${member.name} ${member.email}`.toLocaleLowerCase(locale).includes(needle),
  );

  const lastSeen = (iso: string) => {
    const days = Math.round((day(iso) - day(TODAY)) / 86_400_000);
    return days > -7
      ? relativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')
      : dateFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(day(iso));
  };

  const setRole = (member: Member, role: Role) => {
    const change = (to: Role) => onChange((now) => now.map((item) => (item.id === member.id ? { ...item, role: to } : item)));
    change(role);
    const name = ROLES.find((item) => item.value === role)?.label;
    toast.success(`${member.name} is now ${name}`, { id: `role-${member.id}`, action: { label: 'Undo', onClick: () => change(member.role) } });
  };

  const remove = () => {
    if (!leaving) return;
    const next = shown[shown.indexOf(leaving) + 1] ?? shown[shown.indexOf(leaving) - 1];
    after.current = next?.id ?? null;
    flushSync(() => {
      onChange((now) => now.filter((item) => item.id !== leaving.id));
      onRemove(leaving.id);
      setAsking(false);
    });
    toast(`${leaving.name} was removed`);
  };

  return (
    <div ref={box} className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 className="sr-only">Members</h2>
      <div className="flex gap-2">
        <SearchField aria-label="Search members" placeholder="Search by name or email" value={query} onValueChange={setQuery} className="max-w-72 flex-1" />
        <Select items={FILTERS} value={filter} onValueChange={(next) => next && setFilter(next)}>
          <SelectTrigger aria-label="Show role" className="ms-auto w-32 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p role="status" className="sr-only">
        {needle || filter !== 'all' ? `${shown.length} found` : ''}
      </p>

      <ul ref={list} aria-label="Members" className="sn-cut-y relative isolate m-0 flex list-none flex-col p-0">
        {shown.map((member) => (
          <li
            key={member.id}
            data-id={member.id}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-xl bg-card p-3 text-card-foreground sm:grid-cols-[auto_minmax(0,1fr)_5.5rem_8rem_2rem] sm:px-4"
          >
            <Avatar name={member.name} />
            <div className="grid min-w-0">
              <p className="flex min-w-0 items-center gap-2 font-medium">
                <span className="truncate">{member.name}</span>
                {member.id === YOU ? <Badge>You</Badge> : null}
              </p>
              <p className="truncate text-muted-foreground">{member.email}</p>
            </div>
            <p className="hidden text-muted-foreground sm:block">
              <span className="sr-only">Last here </span>
              {lastSeen(member.seen)}
            </p>
            <div className="max-sm:col-start-2 max-sm:row-start-2">
              {member.role === 'owner' ? (
                <p className="ps-3 text-sm max-sm:ps-0 max-sm:text-muted-foreground">Owner</p>
              ) : (
                <Select items={GIVEN} value={member.role} onValueChange={(next) => next && next !== member.role && setRole(member, next as Role)}>
                  <SelectTrigger size="sm" aria-label={`Role of ${member.name}`} className="w-32 sm:w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GIVEN.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="max-sm:col-start-3 max-sm:row-start-1">
              {member.role === 'owner' ? (
                <span className="block size-8" />
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button variant="ghost" size="icon-sm" data-actions="" aria-label={`Actions for ${member.name}`} className="sn-target text-muted-foreground">
                        <EllipsisIcon aria-hidden="true" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        after.current = member.id;
                        setLeaving(member);
                        setAsking(true);
                      }}
                    >
                      <UserMinusIcon />
                      Remove from team
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </li>
        ))}
      </ul>

      {shown.length ? null : (
        <Empty>
          <EmptyMedia>
            <EmptyArt name="search" />
          </EmptyMedia>
          <EmptyTitle>Nobody matches</EmptyTitle>
          <EmptyDescription>Check the spelling, or look through every role.</EmptyDescription>
          <EmptyActions>
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Show everyone
            </Button>
          </EmptyActions>
        </Empty>
      )}

      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent finalFocus={() => box.current?.querySelector<HTMLElement>(`li[data-id="${after.current}"]:not([data-ghost]) [data-actions]`) ?? true}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {leaving?.name}?</AlertDialogTitle>
            <AlertDialogDescription>They are signed out at once. To let them back in you have to invite them again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep them</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Remove from team
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
