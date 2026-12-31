import { PauseIcon, PlayIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@snitt-ui/react/button';

/** Stops everything on the page that moves by itself. Pieces listen for `data-motion`. */
export function PauseButton({ size }: { size?: 'sm' }) {
  const [paused, setPaused] = useState(false);
  // Leaving the gallery starts the rest of the site again.
  useEffect(() => () => void document.documentElement.removeAttribute('data-motion'), []);
  return (
    <Button
      variant="ghost"
      size={size}
      onClick={() => {
        document.documentElement.toggleAttribute('data-motion', !paused);
        if (!paused) document.documentElement.dataset.motion = 'paused';
        setPaused(!paused);
      }}
    >
      {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
      {paused ? 'Play motion' : 'Pause motion'}
    </Button>
  );
}
