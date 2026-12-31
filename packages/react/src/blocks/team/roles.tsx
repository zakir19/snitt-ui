'use client';

import { Fragment, useState } from 'react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { toast } from '@snitt-ui/react/toast';
import { ALLOWED, PERMISSIONS, ROLES, type Member, type Role } from './data.ts';

export interface RolesProps {
  members: Member[];
  onUnsaved: (unsaved: boolean) => void;
}

/** How many ticks differ between what is saved and what is on screen. */
const differences = (saved: Record<string, Role[]>, draft: Record<string, Role[]>): number =>
  Object.keys(draft).reduce(
    (count, id) => count + ROLES.filter(({ value }) => saved[id]?.includes(value) !== draft[id]?.includes(value)).length,
    0,
  );

export function Roles({ members, onUnsaved }: RolesProps) {
  const [saved, setSaved] = useState(ALLOWED);
  const [draft, setDraft] = useState(ALLOWED);
  const changes = differences(saved, draft);

  const update = (next: Record<string, Role[]>, kept = saved) => {
    setDraft(next);
    onUnsaved(differences(kept, next) > 0);
  };

  const tick = (id: string, role: Role, may: boolean) =>
    update({ ...draft, [id]: may ? [...(draft[id] ?? []), role] : (draft[id] ?? []).filter((item) => item !== role) });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <h2 className="sr-only">Roles</h2>
      <div className="rounded-t-xl rounded-b-[3px] bg-card p-3 text-card-foreground sm:p-4">
        <DescriptionList className="@md:grid-cols-[5rem_minmax(0,1fr)]">
          {ROLES.map((role) => (
            <Fragment key={role.value}>
              <DescriptionTerm>{role.label}</DescriptionTerm>
              <DescriptionDetails>{role.about}</DescriptionDetails>
            </Fragment>
          ))}
        </DescriptionList>
      </div>

      <div className="rounded-t-[3px] rounded-b-xl bg-card px-1 pb-1 text-card-foreground sm:px-2">
        <Table>
          <TableCaption className="sr-only">What each role may do</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="px-2">Permission</TableHead>
              {ROLES.map((role) => (
                <TableHead key={role.value} className="w-12 px-0 text-center sm:w-20">
                  <span className="grid justify-items-center">
                    <span className="max-sm:text-xs">{role.label}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      <NumberTicker value={members.filter((member) => member.role === role.value).length} />
                      <span className="sr-only"> people</span>
                    </span>
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {PERMISSIONS.map((group) => (
              <Fragment key={group.area}>
                <TableRow>
                  <TableHead scope="colgroup" colSpan={ROLES.length + 1} className="px-2 pt-5 text-foreground">
                    {group.area}
                  </TableHead>
                </TableRow>
                {group.items.map((permission) => (
                  <TableRow key={permission.id}>
                    <TableHead scope="row" className="px-2 font-normal whitespace-normal text-foreground">
                      {permission.label}
                    </TableHead>
                    {ROLES.map((role) => (
                      <TableCell key={role.value} className="px-0 text-center">
                        <Checkbox
                          aria-label={`${role.label}: ${permission.label}`}
                          checked={role.value === 'owner' || (draft[permission.id]?.includes(role.value) ?? false)}
                          disabled={role.value === 'owner'}
                          onCheckedChange={(checked) => tick(permission.id, role.value, checked)}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      <AutoHeight className="sticky bottom-3 z-10">
        {changes ? (
          <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-popover p-2 ps-4 text-popover-foreground starting:opacity-0 [transition:opacity_160ms]">
            <p role="status" className="me-auto">
              <NumberTicker value={changes} /> {changes === 1 ? 'change' : 'changes'} not saved
            </p>
            <Button variant="ghost" onClick={() => update(saved)}>
              Discard
            </Button>
            <Button
              onClick={() => {
                setSaved(draft);
                update(draft, draft);
                toast.success('Roles saved', { description: 'It applies the next time each person loads a page.' });
              }}
            >
              Save roles
            </Button>
          </div>
        ) : null}
      </AutoHeight>
    </div>
  );
}
