import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@snitt-ui/react/navigation-menu';

export default function NavigationMenuFeatured() {
  return (
    <NavigationMenu aria-label="Shop">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Autumn</NavigationMenuTrigger>
          <NavigationMenuContent className="w-md">
            <div className="grid gap-2 sm:grid-cols-2">
              <NavigationMenuLink href="#autumn" className="justify-end rounded-lg bg-block text-secondary-foreground sm:min-h-32">
                <span className="text-base font-medium">The autumn walk</span>
                <span className="text-muted-foreground">Shells and wool picked by Noor</span>
              </NavigationMenuLink>
              <ul className="m-0 grid list-none content-start gap-0.5 p-0">
                {['Rain jackets', 'Gaiters', 'Head torches'].map((name) => (
                  <li key={name}>
                    <NavigationMenuLink href="#autumn">{name}</NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#repairs">Repairs</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
