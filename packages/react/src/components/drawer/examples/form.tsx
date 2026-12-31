import { Button } from '@snitt-ui/react/button';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@snitt-ui/react/drawer';
import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function DrawerForm() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary">Add customer</Button>} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Add customer</DrawerTitle>
          <DrawerDescription>They get a receipt by email.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input autoComplete="off" />
            </Field>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input type="email" autoComplete="off" />
            </Field>
          </FieldGroup>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button variant="secondary">Cancel</Button>} />
          <DrawerClose render={<Button>Add customer</Button>} />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
