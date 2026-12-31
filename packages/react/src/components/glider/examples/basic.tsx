import { useState } from 'react';
import { Glider } from '@snitt-ui/react/glider';

const PAGES = ['Orders', 'Customers', 'Products', 'Staff'];

export default function GliderBasic() {
  const [current, setCurrent] = useState('Orders');
  return (
    <nav aria-label="Shop" className="relative isolate flex w-fit flex-wrap">
      {PAGES.map((page) => (
        <a
          key={page}
          href={`#${page.toLowerCase()}`}
          aria-current={page === current ? 'page' : undefined}
          onClick={(event) => {
            event.preventDefault();
            setCurrent(page);
          }}
          // It draws its own background until the glider takes over, which is never on the server.
          className="sn-focus relative rounded-loose px-3.5 py-2 text-sm font-medium [:where(:not([data-gliding]))>&]:aria-[current=page]:bg-foreground [:where(:not([data-gliding]))>&]:aria-[current=page]:text-background forced-colors:aria-[current=page]:bg-[Highlight] forced-colors:aria-[current=page]:text-[HighlightText] forced-colors:aria-[current=page]:forced-color-adjust-none"
        >
          {page}
        </a>
      ))}
      <Glider match="[aria-current=page]" invert />
    </nav>
  );
}
