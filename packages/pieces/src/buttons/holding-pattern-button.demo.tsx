import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { HoldingPatternButton } from './holding-pattern-button.tsx';

export const meta: PieceMeta = {
  title: 'Holding pattern button',
  summary: 'Sends made without a connection become slips that circle beside the button, and they peel off and land one by one when the line is back.',
  play: 'click',
  mood: 'quiet',
  times: 3,
  tags: ['button', 'send', 'offline', 'queue', 'sync'],
  controls: { label: { type: 'text', value: 'Send report' } },
  height: 240,
};

/** The connection here is made up: it drops when you send and is back a few seconds later. */
export default function Demo({ label = 'Send report' }: { label?: string }) {
  const [drop, setDrop] = useState(0);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (!drop) return;
    const back = setTimeout(() => setOnline(true), 2600);
    return () => clearTimeout(back);
  }, [drop]);
  return (
    <div
      onClickCapture={() => {
        setOnline(false);
        setDrop((count) => count + 1);
      }}
    >
      <HoldingPatternButton online={online}>{label}</HoldingPatternButton>
    </div>
  );
}
