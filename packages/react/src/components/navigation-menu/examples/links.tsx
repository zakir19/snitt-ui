import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@snitt-ui/react/navigation-menu';

export default function NavigationMenuLinks() {
  return (
    <NavigationMenu aria-label="Account">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink href="#orders" active>
            Orders
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#returns">Returns</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Settings</NavigationMenuTrigger>
          <NavigationMenuContent className="w-56">
            <ul className="m-0 grid list-none gap-0.5 p-0">
              <li>
                <NavigationMenuLink href="#address">Addresses</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#payment">Payment</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
