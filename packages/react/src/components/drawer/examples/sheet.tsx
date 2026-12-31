import { Button } from '@snitt-ui/react/button';
import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@snitt-ui/react/drawer';
import { Input } from '@snitt-ui/react/input';

export default function DrawerSheet() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary">Edit product</Button>} />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Edit product</SheetTitle>
          <SheetDescription>Changes go live when you save.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue="Fjäll shell jacket" autoComplete="off" />
            </Field>
            <Field>
              <FieldLabel>Price in kronor</FieldLabel>
              <Input inputMode="numeric" defaultValue="1895" autoComplete="off" />
            </Field>
          </FieldGroup>
        </SheetBody>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary">Cancel</Button>} />
          <SheetClose render={<Button>Save product</Button>} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
