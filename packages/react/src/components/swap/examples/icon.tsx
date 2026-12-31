import { PauseIcon, PlayIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt/react/button';
import { Swap } from '@snitt/react/swap';

export default function SwapIcon() {
  const [playing, setPlaying] = useState(false);
  return (
    <Button size="icon" variant="outline" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>
      <Swap value={playing} effect="pop">
        {playing ? <PauseIcon /> : <PlayIcon />}
      </Swap>
    </Button>
  );
}
