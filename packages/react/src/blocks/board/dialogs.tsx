'use client';

import { useState } from 'react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { DatePicker } from '@snitt-ui/react/date-picker';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { addDays } from '@snitt-ui/react/lib/dates';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { Textarea } from '@snitt-ui/react/textarea';
import { TODAY, staff, stages, steps, type Repair } from './data.ts';

const people = staff.map((name) => ({ value: name, label: name }));

function Choice({ label, name, items, value, onValueChange }: {
  label: string;
  name?: string;
  items: { value: string; label: string }[];
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Field name={name}>
      <FieldLabel nativeLabel={false}>{label}</FieldLabel>
      <Select items={items} value={value} defaultValue={value === undefined ? items[0]?.value : undefined} onValueChange={(next) => onValueChange?.(String(next))}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** One repair, to look at and change. Nothing is kept until it is saved. */
export function RepairDetails({ repair, stage, onSave }: { repair: Repair; stage: string; onSave: (repair: Repair, stage: string) => void }) {
  const [draft, setDraft] = useState(repair);
  const [column, setColumn] = useState(stage);
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft, column);
      }}
    >
      <DialogHeader>
        <DialogTitle>{repair.title}</DialogTitle>
        <DialogDescription>
          {repair.item} for {repair.customer}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice label="Stage" items={stages} value={column} onValueChange={setColumn} />
            <Choice label="Assigned to" items={people} value={draft.who} onValueChange={(who) => setDraft({ ...draft, who })} />
          </div>
          <Field>
            <FieldLabel nativeLabel={false}>Due</FieldLabel>
            <DatePicker
              value={draft.due}
              clearable={false}
              defaultMonth={TODAY}
              onValueChange={(due) => due && setDraft({ ...draft, due })}
              className="sm:max-w-56"
            />
          </Field>
          <FieldSet>
            <FieldLegend>Checks</FieldLegend>
            {draft.steps.map((step, index) => (
              <Field key={step.label} orientation="inline">
                <Checkbox
                  checked={step.done}
                  onCheckedChange={(done) =>
                    setDraft({ ...draft, steps: draft.steps.map((other, at) => (at === index ? { ...other, done } : other)) })
                  }
                />
                <FieldLabel>{step.label}</FieldLabel>
              </Field>
            ))}
          </FieldSet>
          <Field>
            <FieldLabel optional>Note</FieldLabel>
            <Textarea value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
          </Field>
        </FieldGroup>
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary">Cancel</Button>} />
        <Button type="submit">Save repair</Button>
      </DialogFooter>
    </form>
  );
}

/** Takes in a new repair. It starts in the first column. */
export function NewRepair({ onAdd }: { onAdd: (repair: Omit<Repair, 'id'>) => void }) {
  return (
    <Form
      className="flex min-h-0 flex-1 flex-col"
      onFormSubmit={async (values) => {
        // Stands in for your own save.
        await new Promise((resolve) => setTimeout(resolve, 500));
        onAdd({
          title: String(values.title),
          item: String(values.item),
          customer: String(values.customer),
          who: String(values.who),
          due: String(values.due || addDays(TODAY, 7)),
          note: '',
          steps: steps(0),
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>New repair</DialogTitle>
        <DialogDescription>It goes to Received, ready for someone to look at.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup>
          <Field name="title">
            <FieldLabel>What needs fixing</FieldLabel>
            <Input required autoComplete="off" placeholder="Replace the zip" />
            <FieldError match="valueMissing">Say what is broken, in a few words.</FieldError>
          </Field>
          <Field name="item">
            <FieldLabel>Item</FieldLabel>
            <Input required autoComplete="off" placeholder="Fjäll shell jacket" />
            <FieldError match="valueMissing">Name the product that came in.</FieldError>
          </Field>
          <Field name="customer">
            <FieldLabel>Customer</FieldLabel>
            <Input required autoComplete="off" />
            <FieldError match="valueMissing">Write whose it is.</FieldError>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice label="Assigned to" name="who" items={people} />
            <Field>
              <FieldLabel nativeLabel={false}>Due</FieldLabel>
              <DatePicker name="due" defaultValue={addDays(TODAY, 7)} min={TODAY} clearable={false} />
            </Field>
          </div>
        </FieldGroup>
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary">Cancel</Button>} />
        <FormSubmit>Add repair</FormSubmit>
      </DialogFooter>
    </Form>
  );
}

export function Person({ name }: { name: string }) {
  return <Avatar name={name} size="xs" />;
}
