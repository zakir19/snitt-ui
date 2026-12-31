import { Button } from '@snitt-ui/react/button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@snitt-ui/react/drawer';

const customers = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek'];
const orders = Array.from({ length: 14 }, (_, index) => ({
  number: 5821 - index,
  customer: customers[index % customers.length],
}));

export default function DrawerSnapPoints() {
  return (
    <Drawer snapPoints={[0.45, 1]}>
      <DrawerTrigger render={<Button variant="secondary">Today’s orders</Button>} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Today’s orders</DrawerTitle>
          <DrawerDescription>Drag the bar up to see them all.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <ul className="grid gap-3">
            {orders.map((order) => (
              <li key={order.number} className="flex justify-between gap-4">
                <span>{order.customer}</span>
                <span className="tabular-nums text-muted-foreground">Order {order.number}</span>
              </li>
            ))}
          </ul>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
