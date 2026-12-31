import { SearchIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { Button } from '@snitt-ui/react/button';
import { Kbd } from '@snitt-ui/react/kbd';
import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuToggle,
} from '@snitt-ui/react/navbar';
import { ThemeToggle } from '@snitt-ui/react/theme-provider';
import { LogoMark } from './logo.tsx';
import { useSearch } from './search.tsx';

const SECTIONS = [
  { to: '/components', title: 'Components' },
  { to: '/pieces', title: 'Pieces' },
  { to: '/blocks', title: 'Blocks' },
  { to: '/themes', title: 'Themes' },
  { to: '/motion', title: 'Motion' },
  { to: '/docs/introduction', title: 'Guides', under: '/docs/' },
];

export function SiteHeader() {
  const { pathname } = useLocation();
  const { openSearch } = useSearch();
  const links = SECTIONS.map(({ to, title, under = to }) => (
    <NavbarItem key={to} render={<Link to={to} prefetch="intent" />} isActive={pathname.startsWith(under)}>
      {title}
    </NavbarItem>
  ));
  return (
    <Navbar className="mx-auto max-w-[96rem]">
      <NavbarBrand render={<Link to="/" />} className="group/brand">
        <LogoMark className="size-5" />
        Snitt
      </NavbarBrand>
      <NavbarContent>{links}</NavbarContent>
      <NavbarActions>
        <Button variant="secondary" onClick={openSearch} className="max-sm:hidden">
          <SearchIcon aria-hidden="true" />
          Search
          <Kbd keys="mod+k" className="ms-3" />
        </Button>
        <Button variant="ghost" size="icon" onClick={openSearch} aria-label="Search" className="sm:hidden">
          <SearchIcon aria-hidden="true" />
        </Button>
        <ThemeToggle />
        <NavbarMenuToggle />
      </NavbarActions>
      <NavbarMenu>{links}</NavbarMenu>
    </Navbar>
  );
}
