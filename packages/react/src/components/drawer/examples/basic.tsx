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

const lines = [
  ['Fjäll shell jacket, size M', '1 895 kr'],
  ['Merino base layer, size M', '649 kr'],
  ['Wool socks, two pairs', '189 kr'],
] as const;

export default function DrawerBasic() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary">View order 5821</Button>} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Order 5821</DrawerTitle>
          <DrawerDescription>Aksel Berg. Paid, waiting to be packed.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <dl className="grid gap-2">
            {lines.map(([name, price]) => (
              <div key={name} className="flex justify-between gap-4">
                <dt>{name}</dt>
                <dd className="whitespace-nowrap tabular-nums text-muted-foreground">{price}</dd>
              </div>
            ))}
          </dl>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button variant="secondary">Close order</Button>} />
          <Button>Mark as packed</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
