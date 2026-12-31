import { useState } from 'react';
import { Button } from '@snitt/react/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@snitt/react/dialog';
import { Field, FieldLabel } from '@snitt/react/field';
import { Input } from '@snitt/react/input';

export default function DialogControlled() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setOpen(false);
    }, 1200);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button>New collection</Button>} />
      <DialogContent size="sm">
        <form onSubmit={save}>
          <DialogHeader>
            <DialogTitle>New collection</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input name="name" required defaultValue="Autumn shells" />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" loading={saving} loadingText="Creating…">
              Create collection
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
