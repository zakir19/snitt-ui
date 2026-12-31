import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@snitt-ui/react/navigation-menu';

const sections = [
  {
    name: 'Shop',
    width: 'w-md',
    columns: 'sm:grid-cols-2',
    links: [
      ['Shell jackets', 'For wind and rain'],
      ['Wool layers', 'Warm when damp'],
      ['Trousers', 'Reinforced at the knee'],
      ['Backpacks', 'From 18 to 60 litres'],
    ],
  },
  {
    name: 'Guides',
    width: 'w-64',
    columns: '',
    links: [
      ['Layering', 'What to wear when'],
      ['Care and washing', 'Keep the water off'],
    ],
  },
  {
    name: 'About',
    width: 'w-80',
    columns: '',
    links: [
      ['Our workshop', 'Repairs in Östersund'],
      ['Materials', 'Where the wool comes from'],
      ['Work with us', 'Open positions'],
    ],
  },
];

export default function NavigationMenuBasic() {
  return (
    <NavigationMenu aria-label="Main">
      <NavigationMenuList>
        {sections.map((section) => (
          <NavigationMenuItem key={section.name}>
            <NavigationMenuTrigger>{section.name}</NavigationMenuTrigger>
            <NavigationMenuContent className={section.width}>
              <ul className={`m-0 grid list-none gap-0.5 p-0 ${section.columns}`}>
                {section.links.map(([title, text]) => (
                  <li key={title}>
                    <NavigationMenuLink href="#shop">
                      <span className="font-medium">{title}</span>
                      <span className="text-muted-foreground">{text}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
