import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { LinchpinMenu } from './linchpin-menu.tsx';

export const meta: PieceMeta = {
  title: 'Linchpin menu',
  summary: 'The middle bar of the menu is pulled out like a pin, and the two bars it held apart drop into a cross.',
  play: 'click',
  mood: 'quiet',
  tags: ['menu', 'hamburger', 'close', 'icon', 'pin'],
  controls: { size: { type: 'range', min: 32, max: 160, step: 4, value: 128 } },
};

export default function Demo({ size = 128 }: { size?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <LinchpinMenu size={size} onOpenChange={setOpen} />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>{open ? 'Jackets, boots, repairs' : 'Nordlund & Co'}</span>
    </div>
  );
}
