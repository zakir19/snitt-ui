import { MenuIcon } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { LogoMark } from '../ui/logo.tsx';

const LINKS = [
  { to: '/components', title: 'Components' },
  { to: '/pieces', title: 'Pieces' },
  { to: '/blocks', title: 'Screens' },
  { to: '/themes', title: 'Themes' },
  { to: '/docs/introduction', title: 'Guides' },
];

type Tone = 'dark' | 'light';

/** The bar. It takes the tone of what lies under it, and the action joins it once the first one is gone. */
export function Top() {
  const [tone, setTone] = useState<Tone>('dark');
  const [isMoved, setIsMoved] = useState(false);
  const [isPast, setIsPast] = useState(false);
  useEffect(() => {
    const look = (): void => {
      let under: Tone = 'dark';
      for (const element of document.querySelectorAll<HTMLElement>('.hm [data-tone]')) {
        const { top, bottom } = element.getBoundingClientRect();
        if (top <= 32 && bottom > 32) under = element.dataset.tone as Tone;
      }
      setTone(under);
      setIsMoved(scrollY > 8);
      setIsPast(scrollY > 380);
    };
    look();
    addEventListener('scroll', look, { passive: true });
    addEventListener('resize', look);
    return () => {
      removeEventListener('scroll', look);
      removeEventListener('resize', look);
    };
  }, []);
  const linksThat = (onClick?: (event: MouseEvent<HTMLElement>) => void) =>
    LINKS.map(({ to, title }) => (
      <Link key={to} to={to} prefetch="intent" onClick={onClick}>
        {title}
      </Link>
    ));
  return (
    <header className="hm-top" data-bar={tone} data-moved={isMoved || undefined}>
      <div className="hm-wide">
        <Link to="/" className="hm-brand group/brand" aria-label="Snitt, home">
          <LogoMark className="size-6" />
          Snitt
        </Link>
        <nav aria-label="Main" className="hm-links">
          {linksThat()}
        </nav>
        <span className="hm-actions">
          <Link to="/docs/installation" prefetch="intent" className="hm-pill">
            Installation
          </Link>
          <Link to="/components" prefetch="intent" className="hm-pill hm-pill-solid" data-shown={isPast || undefined}>
            Browse
          </Link>
          <button type="button" popoverTarget="hm-menu" className="hm-menu-button" aria-label="Menu">
            <MenuIcon aria-hidden="true" className="size-5" />
          </button>
        </span>
      </div>
      <div id="hm-menu" popover="auto" className="hm-menu">
        <nav aria-label="Menu">{linksThat((event) => event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover())}</nav>
      </div>
    </header>
  );
}
