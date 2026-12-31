import { Button } from '@snitt-ui/react/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@snitt-ui/react/dialog';
import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function DialogBasic() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary">Edit customer</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
          <DialogDescription>Changes show up on new orders. Old invoices stay as they are.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue="Maja Lindqvist" autoComplete="off" />
            </Field>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" defaultValue="maja@nordlund.example" autoComplete="off" />
            </Field>
          </FieldGroup>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary">Cancel</Button>} />
          <DialogClose render={<Button>Save customer</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
