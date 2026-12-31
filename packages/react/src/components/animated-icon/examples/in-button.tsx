import { useState } from 'react';
import { AnimatedIcon } from '@snitt-ui/react/animated-icon';
import { Button } from '@snitt-ui/react/button';

export default function AnimatedIconInButton() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex gap-3">
      <Button size="icon" variant="secondary" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
        <AnimatedIcon name="menu" active={open} />
      </Button>
      <Button variant="outline" aria-pressed={saved} onClick={() => setSaved(!saved)}>
        <AnimatedIcon name="heart" active={saved} />
        Favourite
      </Button>
    </div>
  );
}
