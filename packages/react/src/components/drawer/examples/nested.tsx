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

export default function DrawerNested() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary">Shipping for order 5821</Button>} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Shipping</DrawerTitle>
          <DrawerDescription>Noor Haddad, Storgatan 4, Umeå.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <p>PostNord parcel, delivery in two working days.</p>
        </DrawerBody>
        <DrawerFooter>
          <Drawer>
            <DrawerTrigger render={<Button variant="secondary">Change address</Button>} />
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Change address</DrawerTitle>
                <DrawerDescription>Pick one that Noor has used before.</DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="grid gap-2">
                <DrawerClose render={<Button variant="outline">Storgatan 4, Umeå</Button>} />
                <DrawerClose render={<Button variant="outline">Kungsgatan 12, Luleå</Button>} />
              </DrawerBody>
            </DrawerContent>
          </Drawer>
          <DrawerClose render={<Button>Done</Button>} />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
