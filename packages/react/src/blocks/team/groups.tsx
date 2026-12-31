'use client';

import { PlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { Avatar, AvatarGroup, AvatarGroupCount } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { Input } from '@snitt-ui/react/input';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import type { Group, Member } from './data.ts';

export interface GroupsProps {
  groups: Group[];
  members: Member[];
  onChange: (update: (now: Group[]) => Group[]) => void;
}

/** A grey face would be lost on the grey of an open row. */
const ON_GREY = '[&.text-secondary-foreground]:before:bg-card';

/** Up to four faces of a group. The ones who stay move over when somebody joins. */
function Faces({ people }: { people: Member[] }) {
  const list = useListMotion<HTMLDivElement>();
  return (
    <AvatarGroup ref={list} size="sm" aria-hidden="true" className="relative max-sm:hidden">
      {people.slice(0, 4).map((person) => (
        <Avatar key={person.id} name={person.name} className={ON_GREY} />
      ))}
      {people.length > 4 ? <AvatarGroupCount count={people.length - 4} /> : null}
    </AvatarGroup>
  );
}

export function Groups({ groups, members, onChange }: GroupsProps) {
  const [open, setOpen] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const made = useRef(0);

  const add = (values: Record<string, unknown>) => {
    const name = String(values.name ?? '').trim();
    if (!name) return setErrors({ name: 'Give the group a name.' });
    if (groups.some((group) => group.name.toLowerCase() === name.toLowerCase())) return setErrors({ name: 'There is already a group with that name.' });
    const id = `group-${(made.current += 1)}`;
    onChange((now) => [...now, { id, name, about: 'Tick who belongs to it.', members: [] }]);
    setOpen([id]);
    setAdding(false);
  };

  const toggle = (id: string, member: string, inside: boolean) =>
    onChange((now) =>
      now.map((group) =>
        group.id === id ? { ...group, members: inside ? [...group.members, member] : group.members.filter((item) => item !== member) } : group,
      ),
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-muted-foreground">A group gets mail and tasks together. It does not change what anyone may do.</h2>
        <Dialog
          open={adding}
          onOpenChange={(next) => {
            setAdding(next);
            setErrors({});
          }}
        >
          <DialogTrigger
            render={
              <Button variant="secondary" size="sm" className="shrink-0">
                <PlusIcon aria-hidden="true" />
                New group
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New group</DialogTitle>
            </DialogHeader>
            <Form errors={errors} onFormSubmit={add} className="contents">
              <DialogBody>
                <FieldGroup>
                  <Field name="name">
                    <FieldLabel>Group name</FieldLabel>
                    <Input autoComplete="off" onChange={() => setErrors({})} />
                    <FieldError />
                  </Field>
                </FieldGroup>
              </DialogBody>
              <DialogFooter>
                <DialogClose render={<Button variant="secondary">Cancel</Button>} />
                <FormSubmit>Create group</FormSubmit>
              </DialogFooter>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Accordion multiple value={open} onValueChange={(next) => setOpen(next as string[])}>
        {groups.map((group) => {
          const people = members.filter((member) => group.members.includes(member.id));
          return (
            <AccordionItem key={group.id} value={group.id}>
              <AccordionTrigger>
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid min-w-0 flex-1 text-start">
                    <span className="truncate font-medium">{group.name}</span>
                    <span className="truncate font-normal text-muted-foreground">{group.about}</span>
                  </span>
                  <Faces people={people} />
                  <span className="w-20 shrink-0 text-end font-normal text-muted-foreground">
                    <NumberTicker value={people.length} /> {people.length === 1 ? 'person' : 'people'}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ul aria-label={`Who is in ${group.name}`} className="m-0 grid list-none gap-x-4 p-0 sm:grid-cols-2">
                  {members.map((member) => (
                    <li key={member.id}>
                      <label className="flex min-h-10 cursor-pointer items-center gap-3">
                        <Checkbox checked={group.members.includes(member.id)} onCheckedChange={(checked) => toggle(group.id, member.id, checked)} />
                        <Avatar name={member.name} size="sm" aria-hidden="true" className={ON_GREY} />
                        <span className="truncate text-foreground">{member.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
