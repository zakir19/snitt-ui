import { Button } from '@snitt-ui/react/button';
import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuToggle,
} from '@snitt-ui/react/navbar';
import { MountainIcon, ShoppingBagIcon } from 'lucide-react';
import { useState, type MouseEvent } from 'react';

const sections = ['Jackets', 'Trousers', 'Base layers', 'Packs'];
const products = ['Shell jacket', 'Down parka', 'Wool base layer', 'Hiking trousers', 'Rain cape', 'Day pack'];

export default function NavbarBasic() {
  const [current, setCurrent] = useState('Jackets');
  const [inCart, setInCart] = useState(0);
  const links = sections.map((name) => (
    <NavbarItem
      key={name}
      href={`#${name.toLowerCase().replace(' ', '-')}`}
      isActive={name === current}
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        setCurrent(name);
      }}
    >
      {name}
    </NavbarItem>
  ));

  return (
    <section aria-label="Shop preview" tabIndex={0} className="h-88 overflow-y-auto rounded-xl bg-background">
      <Navbar>
        <NavbarBrand href="#top">
          <MountainIcon aria-hidden="true" />
          <span className="truncate">Nordlund</span>
        </NavbarBrand>
        <NavbarContent>{links}</NavbarContent>
        <NavbarActions>
          <Button variant="ghost" size="icon" aria-label="Add a jacket to the cart" onClick={() => setInCart(inCart + 1)}>
            <ShoppingBagIcon aria-hidden="true" />
          </Button>
          <NavbarMenuToggle />
        </NavbarActions>
        <NavbarMenu>{links}</NavbarMenu>
      </Navbar>
      <p role="status" className="px-2 pb-2 text-sm text-muted-foreground">
        In your cart: {inCart}
      </p>
      <ul className="grid gap-2 px-2 pb-2">
        {products.map((product) => (
          <li key={product} className="rounded-xl bg-card p-4 text-sm text-card-foreground">
            <p className="font-medium">{product}</p>
            <p className="text-muted-foreground">In stock in Stockholm and Malmö.</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
