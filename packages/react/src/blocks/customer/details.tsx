'use client';

import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { Editable, EditableActions, EditableArea, EditableError, EditableInput, EditablePreview, EditableTrigger } from '@snitt-ui/react/editable';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { Switch } from '@snitt-ui/react/switch';
import { TagsInput } from '@snitt-ui/react/tags-input';
import { toast } from '@snitt-ui/react/toast';
import { tagIdeas } from './data.ts';

export interface Contact {
  name: string;
  email: string;
  phone: string;
  address: string;
}

/** Stands in for your request. */
const save = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));

const fields = [
  { key: 'name', term: 'Name', type: 'text', autoComplete: 'off' },
  { key: 'email', term: 'Email', type: 'email', autoComplete: 'off' },
  { key: 'phone', term: 'Phone', type: 'tel', autoComplete: 'off' },
  { key: 'address', term: 'Address', type: 'text', autoComplete: 'off' },
] as const;

export function Details({ contact, onChange, tags, onTags }: { contact: Contact; onChange: (next: Partial<Contact>) => void; tags: string[]; onTags: (next: string[]) => void }) {
  return (
    <>
      <section aria-labelledby="contact-title" className="grid min-w-0 content-start gap-4 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6">
        <h2 id="contact-title" className="text-base font-semibold">
          Contact
        </h2>
        <DescriptionList layout="stacked">
          {fields.map(({ key, term, type, autoComplete }) => [
            <DescriptionTerm key={`${key}-term`}>{term}</DescriptionTerm>,
            <DescriptionDetails key={key}>
              <Editable label={term.toLowerCase()} value={contact[key]} onValueChange={(value) => onChange({ [key]: value })} onSave={save}>
                <EditableArea>
                  <EditablePreview />
                  <EditableInput type={type} autoComplete={autoComplete} required />
                </EditableArea>
                <EditableTrigger />
                <EditableActions />
                <EditableError />
              </Editable>
            </DescriptionDetails>,
          ])}
        </DescriptionList>
        <Field orientation="horizontal">
          <FieldLabel>News by email</FieldLabel>
          <FieldDescription>New collections, about once a month.</FieldDescription>
          <Switch defaultChecked onCheckedChange={(on) => toast.success(on ? 'News emails turned on' : 'News emails turned off')} />
        </Field>
      </section>
      <section aria-labelledby="tags-title" className="grid min-w-0 content-start gap-3 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6">
        <h2 id="tags-title" className="text-base font-semibold">
          Tags
        </h2>
        <TagsInput aria-labelledby="tags-title" value={tags} onValueChange={onTags} suggestions={tagIdeas} placeholder="Add a tag" />
      </section>
    </>
  );
}
