import { Button } from '@snitt-ui/react/button';
import { Navbar, NavbarActions, NavbarBrand } from '@snitt-ui/react/navbar';
import { useState } from 'react';

const paragraphs = [
  'Wash a shell jacket at 30 degrees with a detergent made for technical fabric.',
  'Close all zips first, so the teeth do not wear at the membrane.',
  'Rinse twice. Soap left in the fabric stops water from beading.',
  'Tumble dry on low for twenty minutes to wake up the water repellent finish.',
  'When water no longer beads after washing, spray on a new finish.',
  'Store it hanging, never packed tight in its own pocket.',
  'Small holes can be patched at home with the tape in the repair kit.',
  'For a torn seam, bring the jacket to the shop and we will mend it.',
];

export default function NavbarHideOnScroll() {
  const [booked, setBooked] = useState(false);

  return (
    <section aria-label="Care guide" tabIndex={0} className="h-64 overflow-y-auto rounded-xl bg-background">
      <Navbar hideOnScroll>
        <NavbarBrand href="#top">Care guide</NavbarBrand>
        <NavbarActions className="ms-auto">
          <Button size="sm" onClick={() => setBooked(true)}>
            Book a repair
          </Button>
        </NavbarActions>
      </Navbar>
      <div className="grid gap-4 px-5 py-2 text-sm leading-6">
        <p role="status" className="font-medium empty:hidden">
          {booked ? 'Repair booked. The shop will email you a time.' : ''}
        </p>
        {paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </section>
  );
}
