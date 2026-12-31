'use client';

import { UserPlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { TagsInput } from '@snitt-ui/react/tags-input';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { GIVEN, ROLES, type Role } from './data.ts';

export interface InviteDialogProps {
  variant: 'default' | 'secondary';
  /** Addresses that already have access or an invite. */
  taken: string[];
  /** Stands for your request. The dialog stays until it has answered. */
  onInvite: (emails: string[], role: Role) => Promise<void>;
  /** Called once the dialog has closed after sending. */
  onSent: () => void;
}

export function InviteDialog({ variant, taken, onInvite, onSent }: InviteDialogProps) {
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<Role>('staff');
  const [errors, setErrors] = useState<FormErrors>({});
  const [sending, setSending] = useState(false);
  const sent = useRef(false);

  const send = async () => {
    if (!emails.length) {
      setErrors({ emails: 'Add at least one email address.' });
      return;
    }
    setSending(true);
    await onInvite(emails, role);
    setSending(false);
    sent.current = true;
    setOpen(false);
    onSent();
  };

  const check = (email: string): string | null => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return `Write ${email} as a full address, such as name@nordlund.example.`;
    return taken.includes(email.toLowerCase()) ? `${email} already has access or an invite.` : null;
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setErrors({});
        // Emptied on the way back in, so the addresses stay put while the dialog folds away.
        if (next && sent.current) {
          sent.current = false;
          setEmails([]);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button variant={variant}>
            <ButtonIcon>
              <UserPlusIcon aria-hidden="true" />
            </ButtonIcon>
            Invite people
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite people</DialogTitle>
          <DialogDescription>Each gets a link by email that works for seven days.</DialogDescription>
        </DialogHeader>
        <Form errors={errors} onFormSubmit={send} className="contents">
          <DialogBody>
            <FieldGroup>
              <Field name="emails">
                <FieldLabel>Email addresses</FieldLabel>
                <TagsInput
                  type="email"
                  addOnBlur
                  delimiters={[',', ';', ' ']}
                  placeholder="name@nordlund.example"
                  value={emails}
                  onValueChange={(next) => {
                    setEmails(next);
                    setErrors({});
                  }}
                  validate={check}
                />
                <FieldDescription>Press Enter or type a comma after each one.</FieldDescription>
                <FieldError />
              </Field>
              <Field>
                <FieldLabel nativeLabel={false}>Role</FieldLabel>
                <Select items={GIVEN} value={role} onValueChange={(next) => next && setRole(next as Role)}>
                  <SelectTrigger>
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
                <FieldDescription>{ROLES.find((option) => option.value === role)?.about}</FieldDescription>
              </Field>
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary">Cancel</Button>} />
            <FormSubmit loading={sending}>
              <TextMorph>{emails.length > 1 ? 'Send invites' : 'Send invite'}</TextMorph>
            </FormSubmit>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
